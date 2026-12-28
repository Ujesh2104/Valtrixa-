import asyncio
import io
import os
import tempfile
from pathlib import Path
from typing import Any

import httpx
from gradio_client import Client, handle_file
from PIL import Image, ImageOps, UnidentifiedImageError

DEFAULT_SPACE = "EniLan/image_Deblur"
DEFAULT_ENDPOINT = "/process"
DEFAULT_MAX_SIDE_PX = 1536
REQUEST_TIMEOUT = 180.0


class RestoreServiceError(Exception):
    def __init__(self, status_code: int, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.message = message


def get_restore_space() -> str:
    return os.getenv("RESTORE_SPACE", "").strip() or DEFAULT_SPACE


def get_max_side_px() -> int:
    raw = os.getenv("RESTORE_MAX_SIDE_PX", "").strip()
    if raw:
        try:
            val = int(raw)
            return max(0, val)
        except ValueError:
            pass
    return DEFAULT_MAX_SIDE_PX


def _prepare_input_image(data: bytes) -> tuple[bytes, tuple[int, int]]:
    try:
        with Image.open(io.BytesIO(data)) as raw:
            transposed = ImageOps.exif_transpose(raw)
            img = transposed.convert("RGB")
            max_side = get_max_side_px()
            if max_side > 0 and max(img.size) > max_side:
                img.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
            target_size = img.size
            buf = io.BytesIO()
            img.save(buf, format="PNG")
            return buf.getvalue(), target_size
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ValueError("Image is unreadable") from exc


def _extract_output_path(result: Any) -> str | None:
    first = result[0] if isinstance(result, (tuple, list)) and result else result
    if isinstance(first, dict):
        path_val = first.get("path")
        return str(path_val) if path_val else None
    if isinstance(first, str) and first.strip():
        return first
    return None


def _classify_space_error(exc: Exception) -> RestoreServiceError:
    if isinstance(exc, RestoreServiceError):
        return exc
    if isinstance(exc, (TimeoutError, asyncio.TimeoutError, httpx.TimeoutException)):
        return RestoreServiceError(504, "Restore request timed out")

    msg = str(exc).lower()
    if any(k in msg for k in ("429", "quota", "zerogpu", "rate limit", "too many requests")):
        return RestoreServiceError(429, "Restore Space quota exceeded. Try again later.")
    if isinstance(exc, httpx.ConnectError) or any(
        k in msg
        for k in (
            "sleep",
            "paused",
            "offline",
            "503",
            "unavailable",
            "building",
            "runtime",
            "could not connect",
            "could not fetch config",
            "404",
        )
    ):
        return RestoreServiceError(503, "Restore Space is asleep or offline")
    return RestoreServiceError(502, "Restore Space failed to process image")


def _call_space_sync(
    space_id: str,
    input_png: bytes,
    target_size: tuple[int, int],
) -> bytes:
    with tempfile.TemporaryDirectory() as tmp_dir:
        input_path = Path(tmp_dir) / "input.png"
        input_path.write_bytes(input_png)

        client = Client(
            space_id,
            token=False,
            verbose=False,
            download_files=tmp_dir,
            httpx_kwargs={"timeout": REQUEST_TIMEOUT},
        )
        result = client.predict(
            image=handle_file(str(input_path)),
            api_name=DEFAULT_ENDPOINT,
        )
        out_path = _extract_output_path(result)
        if not out_path or not Path(out_path).is_file():
            raise RestoreServiceError(502, "Restore Space returned no image")

        try:
            with Image.open(out_path) as restored:
                rgb = restored.convert("RGB")
                if rgb.size != target_size:
                    rgb = rgb.resize(target_size, Image.Resampling.LANCZOS)
                out_buf = io.BytesIO()
                rgb.save(out_buf, format="PNG")
                return out_buf.getvalue()
        except (UnidentifiedImageError, OSError, ValueError) as exc:
            raise RestoreServiceError(502, "Restore Space returned an unreadable image") from exc


async def restore_image(data: bytes) -> bytes:
    prepared_png, target_size = _prepare_input_image(data)
    space_id = get_restore_space()

    try:
        return await asyncio.wait_for(
            asyncio.to_thread(_call_space_sync, space_id, prepared_png, target_size),
            timeout=REQUEST_TIMEOUT,
        )
    except Exception as exc:
        raise _classify_space_error(exc) from exc
