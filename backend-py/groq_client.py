import base64
import io
import os
import re
from typing import Any

import httpx
from PIL import Image, ImageOps, UnidentifiedImageError

GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODELS_URL = "https://api.groq.com/openai/v1/models"
DEFAULT_TEXT_MODEL = "openai/gpt-oss-120b"
DEFAULT_VISION_MODEL = "qwen/qwen3.8-27b"
REQUEST_TIMEOUT = 30.0
MAX_VISION_SIDE_PX = 1024
MAX_VISION_B64_BYTES = int(3.5 * 1024 * 1024)

SYSTEM_PROMPT = (
    "You help photographers prevent, analyse and restore motion blur. "
    "Cover shutter speed, stabilisation, panning and camera settings. "
    "Politely decline unrelated topics. Keep answers short. "
    "Never invent blur scores, angles, or pixel lengths that were not provided."
)

VISION_PROMPT = (
    "Describe only what is visible in the photo (subject, scene, lighting) and "
    "the likely photographic cause of any motion or softness. Never invent or "
    "estimate any angle, pixel length, or blur score numbers. Keep it brief."
)

_THINK_RE = re.compile(r"<think>.*?</think>\s*", flags=re.DOTALL | re.IGNORECASE)
_METRIC_ONLY_RE = re.compile(
    r"^\s*(what does (this|the) score mean|explain (the |this )?(score|angle|length|confidence)|"
    r"what is my (blur )?(score|angle|length))\??\s*$",
    flags=re.IGNORECASE,
)


class GroqServiceError(Exception):
    def __init__(self, status_code: int, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.message = message


def get_api_key() -> str:
    return os.getenv("GROQ_API_KEY", "").strip()


def get_models() -> tuple[str, str]:
    text_model = (
        os.getenv("GROQ_TEXT_MODEL", "").strip()
        or os.getenv("GROQ_MODEL", "").strip()
        or DEFAULT_TEXT_MODEL
    )
    vision_model = os.getenv("GROQ_VISION_MODEL", "").strip() or DEFAULT_VISION_MODEL
    return text_model, vision_model


def _require_api_key() -> str:
    api_key = get_api_key()
    if not api_key:
        raise GroqServiceError(503, "GROQ_API_KEY is not configured")
    return api_key


def _strip_reasoning(text: str) -> str:
    cleaned = _THINK_RE.sub("", text).strip()
    return cleaned


def _needs_vision(message: str, has_image: bool) -> bool:
    if not has_image:
        return False
    return not bool(_METRIC_ONLY_RE.match(message or ""))


def _prepare_vision_image(data: bytes) -> tuple[str, str]:
    try:
        with Image.open(io.BytesIO(data)) as raw:
            transposed = ImageOps.exif_transpose(raw)
            img = transposed.convert("RGB")
            max_side = MAX_VISION_SIDE_PX
            for quality in (88, 75, 62):
                work = img.copy()
                if max(work.size) > max_side:
                    work.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
                buf = io.BytesIO()
                work.save(buf, format="JPEG", quality=quality, optimize=True)
                b64 = base64.b64encode(buf.getvalue()).decode("ascii")
                if len(b64) <= MAX_VISION_B64_BYTES:
                    return "image/jpeg", b64
                max_side = max(512, max_side // 2)
            return "image/jpeg", b64
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ValueError("Image is unreadable") from exc


async def _post_completion(
    client: httpx.AsyncClient,
    api_key: str,
    payload: dict[str, Any],
) -> str:
    try:
        res = await client.post(
            GROQ_CHAT_URL,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json=payload,
        )
    except httpx.TimeoutException as exc:
        raise GroqServiceError(504, "AI request timed out") from exc
    except httpx.HTTPError as exc:
        raise GroqServiceError(502, "AI service request failed") from exc

    if res.status_code == 429:
        raise GroqServiceError(429, "AI rate limit exceeded. Please try again.")
    if res.status_code >= 400:
        raise GroqServiceError(502, f"AI service error ({res.status_code})")

    try:
        body = res.json()
        content = body["choices"][0]["message"]["content"]
    except (ValueError, KeyError, IndexError, TypeError) as exc:
        raise GroqServiceError(502, "Invalid response from AI service") from exc

    if not isinstance(content, str):
        raise GroqServiceError(502, "Empty response from AI service")
    cleaned = _strip_reasoning(content)
    if not cleaned:
        raise GroqServiceError(502, "Empty response from AI service")
    return cleaned


async def check_models(
    transport: httpx.AsyncBaseTransport | None = None,
) -> dict[str, Any]:
    api_key = _require_api_key()
    text_model, vision_model = get_models()
    async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT, transport=transport) as client:
        try:
            res = await client.get(
                GROQ_MODELS_URL,
                headers={"Authorization": f"Bearer {api_key}"},
            )
        except httpx.TimeoutException as exc:
            raise GroqServiceError(504, "AI model check timed out") from exc
        except httpx.HTTPError as exc:
            raise GroqServiceError(502, "Failed to query AI models") from exc

    if res.status_code == 429:
        raise GroqServiceError(429, "AI rate limit exceeded. Please try again.")
    if res.status_code >= 400:
        raise GroqServiceError(502, f"AI model check error ({res.status_code})")

    try:
        available = [item["id"] for item in res.json().get("data", []) if "id" in item]
    except (ValueError, TypeError) as exc:
        raise GroqServiceError(502, "Invalid models response from AI service") from exc

    available_set = set(available)
    return {
        "text_model": text_model,
        "text_available": text_model in available_set,
        "vision_model": vision_model,
        "vision_available": vision_model in available_set,
        "models": sorted(available),
    }


def _format_analysis_context(
    analysis: dict[str, Any], vision_summary: str | None
) -> str:
    conf = analysis.get("confidence")
    conf_str = f"{float(conf):.2f}" if isinstance(conf, (int, float)) else "unknown"
    parts = [
        "Measured blur analysis (authoritative numbers — do not alter or invent others): "
        f"status={analysis.get('status')}, "
        f"score={analysis.get('score')}/100, "
        f"angle={analysis.get('angle')}°, "
        f"lengthPx={analysis.get('lengthPx')}px, "
        f"confidence={conf_str}, "
        f"blurType={analysis.get('blurType')}, "
        f"verdict=\"{analysis.get('verdict')}\"."
    ]
    if vision_summary:
        parts.append(f"Visual observation from image: {vision_summary}")
    return "\n".join(parts)


async def generate_chat_reply(
    message: str,
    history: list[dict[str, str]] | None = None,
    image_bytes: bytes | None = None,
    analysis: dict[str, Any] | None = None,
    transport: httpx.AsyncBaseTransport | None = None,
) -> str:
    api_key = _require_api_key()
    text_model, vision_model = get_models()

    use_vision = _needs_vision(message, image_bytes is not None)
    prepared_vision: tuple[str, str] | None = None
    if use_vision and image_bytes is not None:
        prepared_vision = _prepare_vision_image(image_bytes)

    async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT, transport=transport) as client:
        vision_summary: str | None = None
        if prepared_vision is not None:
            mime, b64 = prepared_vision
            vision_payload = {
                "model": vision_model,
                "messages": [
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": VISION_PROMPT},
                            {
                                "type": "image_url",
                                "image_url": {"url": f"data:{mime};base64,{b64}"},
                            },
                        ],
                    }
                ],
                "reasoning_format": "hidden",
                "temperature": 0.2,
                "max_tokens": 600,
            }
            try:
                vision_summary = await _post_completion(client, api_key, vision_payload)
            except GroqServiceError:
                vision_summary = None

        messages: list[dict[str, str]] = [{"role": "system", "content": SYSTEM_PROMPT}]
        if analysis is not None:
            messages.append(
                {
                    "role": "system",
                    "content": _format_analysis_context(analysis, vision_summary),
                }
            )
        elif vision_summary:
            messages.append(
                {
                    "role": "system",
                    "content": f"Visual observation from image: {vision_summary}",
                }
            )
        if history:
            messages.extend(history)
        messages.append({"role": "user", "content": message})

        text_payload = {
            "model": text_model,
            "messages": messages,
            "reasoning_format": "hidden",
            "temperature": 0.4,
            "max_tokens": 800,
        }
        return await _post_completion(client, api_key, text_payload)
