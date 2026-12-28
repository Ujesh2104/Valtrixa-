import json
import logging
import math
import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response

import analyzer
import blur
import groq_client
import report
import restore_client

load_dotenv(Path(__file__).with_name(".env"))

logger = logging.getLogger("valtrixa.backend")
MAX_IMAGE_BYTES = 10 * 1024 * 1024
MAX_MESSAGE_CHARS = 2000
MAX_HISTORY_ITEMS = 10

def _get_cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
    origins = [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]
    return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]


def _get_cors_origin_regex() -> str | None:
    regex = os.getenv(
        "CORS_ORIGIN_REGEX",
        r"^https://.*\.(vercel\.app|netlify\.app|onrender\.com|pages\.dev)$",
    ).strip()
    return regex or None


app = FastAPI(title="Valtrixa Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_cors_origins(),
    allow_origin_regex=_get_cors_origin_regex(),
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"error": str(exc.detail)})


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    _request: Request, _exc: RequestValidationError
) -> JSONResponse:
    return JSONResponse(status_code=422, content={"error": "Invalid request"})


@app.exception_handler(Exception)
async def unexpected_exception_handler(
    _request: Request, exc: Exception
) -> JSONResponse:
    logger.exception("Unexpected error", exc_info=exc)
    return JSONResponse(status_code=500, content={"error": "Something went wrong"})


def _has_supported_signature(header: bytes) -> bool:
    if len(header) < 12:
        return False
    return (
        header.startswith(b"\xff\xd8\xff")
        or header.startswith(b"\x89PNG")
        or (header.startswith(b"RIFF") and header[8:12] == b"WEBP")
    )


async def _read_valid_image(image: UploadFile) -> bytes:
    chunks: list[bytes] = []
    total = 0
    while chunk := await image.read(1024 * 1024):
        total += len(chunk)
        if total > MAX_IMAGE_BYTES:
            raise HTTPException(status_code=413, detail="File is larger than 10 MB")
        chunks.append(chunk)

    data = b"".join(chunks)
    if not _has_supported_signature(data[:12]):
        raise HTTPException(status_code=415, detail="Only JPG, PNG or WEBP")
    return data


def _parse_history(raw_history: str | None) -> list[dict[str, str]]:
    if not raw_history or not raw_history.strip():
        return []
    try:
        parsed = json.loads(raw_history)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="history must be valid JSON") from exc

    if not isinstance(parsed, list):
        raise HTTPException(status_code=422, detail="history must be a JSON list")

    cleaned: list[dict[str, str]] = []
    for item in parsed:
        if not isinstance(item, dict):
            continue
        role = item.get("role")
        content = item.get("content")
        if role in ("user", "assistant") and isinstance(content, str):
            text = content.strip()
            if text:
                cleaned.append({"role": role, "content": text})
    return cleaned[-MAX_HISTORY_ITEMS:]


def _parse_analysis(raw_analysis: str | None) -> dict[str, Any] | None:
    if not raw_analysis or not raw_analysis.strip():
        return None
    try:
        parsed = json.loads(raw_analysis)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="analysis must be valid JSON") from exc

    if not isinstance(parsed, dict):
        raise HTTPException(status_code=422, detail="analysis must be a JSON object")
    return parsed


@app.get("/")
def root() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "Valtrixa Backend",
        "health": "/api/health",
    }


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/analyze")
async def analyze_image(image: UploadFile = File(...)) -> dict:
    data = await _read_valid_image(image)
    try:
        return analyzer.analyze(data)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/blur")
async def blur_image(
    image: UploadFile = File(...),
    angle: float = Form(...),
    length: int = Form(...),
) -> Response:
    if not math.isfinite(angle) or angle < 0 or angle > 180:
        raise HTTPException(status_code=422, detail="Angle must be between 0 and 180")
    if length < 3 or length > 60:
        raise HTTPException(status_code=422, detail="Length must be between 3 and 60")

    data = await _read_valid_image(image)
    try:
        png_bytes = blur.add_blur(data, angle, length)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return Response(content=png_bytes, media_type="image/png")


@app.post("/api/chat")
async def chat_endpoint(
    message: str = Form(...),
    history: str | None = Form(None),
    image: UploadFile | None = File(None),
    analysis: str | None = Form(None),
) -> dict[str, Any]:
    cleaned_message = message.strip()
    if not cleaned_message:
        raise HTTPException(status_code=422, detail="message is required")
    if len(cleaned_message) > MAX_MESSAGE_CHARS:
        raise HTTPException(
            status_code=422,
            detail=f"message must be at most {MAX_MESSAGE_CHARS} characters",
        )

    cleaned_history = _parse_history(history)
    analysis_result = _parse_analysis(analysis)

    image_bytes: bytes | None = None
    if image is not None:
        image_bytes = await _read_valid_image(image)
        if analysis_result is None:
            try:
                analysis_result = analyzer.analyze(image_bytes)
            except ValueError as exc:
                raise HTTPException(status_code=422, detail=str(exc)) from exc

    try:
        reply = await groq_client.generate_chat_reply(
            message=cleaned_message,
            history=cleaned_history,
            image_bytes=image_bytes,
            analysis=analysis_result,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except groq_client.GroqServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return {
        "reply": reply,
        "analysis": analysis_result,
        "isDemo": False,
    }


@app.post("/api/restore")
async def restore_endpoint(image: UploadFile = File(...)) -> Response:
    data = await _read_valid_image(image)
    try:
        png_bytes = await restore_client.restore_image(data)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except restore_client.RestoreServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    return Response(content=png_bytes, media_type="image/png")


@app.post("/api/report")
async def report_endpoint(
    image: UploadFile = File(...),
    analysis: str = Form(...),
) -> Response:
    parsed_analysis = _parse_analysis(analysis)
    if parsed_analysis is None:
        raise HTTPException(status_code=422, detail="analysis is required")

    data = await _read_valid_image(image)
    try:
        pdf_bytes = report.build_report_pdf(data, parsed_analysis)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": 'attachment; filename="valtrixa-report.pdf"'
        },
    )
