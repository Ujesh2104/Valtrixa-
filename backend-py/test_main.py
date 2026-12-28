import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient

import analyzer
import main

client = TestClient(main.app)


def _make_textured_image(width: int = 512, height: int = 512) -> np.ndarray:
    y, x = np.mgrid[0:height, 0:width]
    img = (60 + 30 * np.sin(x / 40.0) * np.cos(y / 40.0)).astype(np.uint8)
    for step in range(48, width - 48, 64):
        cv2.line(img, (step, 48), (step, height - 48), 210, 2)
    cv2.circle(img, (width // 2, height // 2), 90, 220, 2)
    return img


def _encode(img: np.ndarray, ext: str = ".png") -> bytes:
    ok, buf = cv2.imencode(ext, img)
    assert ok
    return buf.tobytes()


def test_root_and_health():
    root_res = client.get("/")
    assert root_res.status_code == 200
    assert root_res.json()["status"] == "ok"
    assert root_res.json()["health"] == "/api/health"


def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_cors_allows_frontend_origin():
    res = client.get("/api/health", headers={"Origin": "http://localhost:5173"})
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "http://localhost:5173"

    preflight = client.options(
        "/api/analyze",
        headers={
            "Origin": "https://valtrixa-preview.vercel.app",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert preflight.status_code == 200
    assert (
        preflight.headers.get("access-control-allow-origin")
        == "https://valtrixa-preview.vercel.app"
    )


def test_get_cors_origins_parses_comma_separated_env(monkeypatch):
    monkeypatch.setenv(
        "CORS_ORIGINS",
        " https://valtrixa.vercel.app/ , http://localhost:5173 ",
    )
    assert main._get_cors_origins() == [
        "https://valtrixa.vercel.app",
        "http://localhost:5173",
    ]


def test_analyze_valid_sharp_and_blurred_images():
    sharp_img = _make_textured_image()
    sharp_res = client.post(
        "/api/analyze",
        files={"image": ("sharp.png", _encode(sharp_img, ".png"), "image/png")},
    )
    assert sharp_res.status_code == 200
    payload = sharp_res.json()
    assert payload["status"] == "sharp"
    assert payload["blurType"] == "linear"
    assert payload["heatmap"]["cols"] == 8
    assert payload["heatmap"]["rows"] == 6
    assert len(payload["heatmap"]["values"]) == 48

    # Synthetic 15px horizontal blur -> status should report blurred
    kernel = np.zeros((15, 15), dtype=np.float32)
    kernel[7, :] = 1.0 / 15.0
    blurred_img = cv2.filter2D(sharp_img, -1, kernel)
    blurred_res = client.post(
        "/api/analyze",
        files={"image": ("blur.jpg", _encode(blurred_img, ".jpg"), "image/jpeg")},
    )
    assert blurred_res.status_code == 200
    blur_payload = blurred_res.json()
    assert blur_payload["status"] == "blurred"
    assert blur_payload["angle"] == 0
    assert blur_payload["lengthPx"] == 15


def test_analyze_rejects_oversized_file_413():
    oversized = b"\xff\xd8\xff" + (b"\x00" * (10 * 1024 * 1024))
    res = client.post(
        "/api/analyze",
        files={"image": ("huge.jpg", oversized, "image/jpeg")},
    )
    assert res.status_code == 413
    assert res.json() == {"error": "File is larger than 10 MB"}


def test_analyze_rejects_invalid_signature_415():
    res = client.post(
        "/api/analyze",
        files={"image": ("fake.jpg", b"not-an-image-at-all", "image/jpeg")},
    )
    assert res.status_code == 415
    assert res.json() == {"error": "Only JPG, PNG or WEBP"}


def test_analyze_rejects_unreadable_or_small_image_422():
    corrupt_jpg = client.post(
        "/api/analyze",
        files={"image": ("corrupt.jpg", b"\xff\xd8\xff\xe0corrupt-bytes", "image/jpeg")},
    )
    assert corrupt_jpg.status_code == 422
    assert "error" in corrupt_jpg.json()

    too_small = _encode(_make_textured_image(64, 64), ".png")
    small_res = client.post(
        "/api/analyze",
        files={"image": ("tiny.png", too_small, "image/png")},
    )
    assert small_res.status_code == 422
    assert "error" in small_res.json()


def test_analyze_unexpected_error_returns_500_json(monkeypatch):
    def boom(_data: bytes):
        raise RuntimeError("boom")

    monkeypatch.setattr(main.analyzer, "analyze", boom)
    err_client = TestClient(main.app, raise_server_exceptions=False)
    valid_png = _encode(_make_textured_image(), ".png")
    res = err_client.post(
        "/api/analyze",
        files={"image": ("photo.png", valid_png, "image/png")},
    )
    assert res.status_code == 500
    assert res.json() == {"error": "Something went wrong"}


def test_blur_returns_png_with_same_dimensions():
    src_img = _make_textured_image(320, 240)
    res = client.post(
        "/api/blur",
        files={"image": ("input.jpg", _encode(src_img, ".jpg"), "image/jpeg")},
        data={"angle": "30", "length": "15"},
    )
    assert res.status_code == 200
    assert res.headers["content-type"].startswith("image/png")
    assert res.content.startswith(b"\x89PNG")

    decoded = cv2.imdecode(np.frombuffer(res.content, np.uint8), cv2.IMREAD_COLOR)
    assert decoded is not None
    assert decoded.shape[:2] == (240, 320)


@pytest.mark.parametrize(
    ("angle", "length"),
    [
        ("-1", "10"),
        ("181", "10"),
        ("nan", "10"),
        ("abc", "10"),
        ("45", "2"),
        ("45", "61"),
        ("45", "10.5"),
    ],
)
def test_blur_rejects_invalid_angle_or_length_422(angle: str, length: str):
    valid_png = _encode(_make_textured_image(128, 128), ".png")
    res = client.post(
        "/api/blur",
        files={"image": ("photo.png", valid_png, "image/png")},
        data={"angle": angle, "length": length},
    )
    assert res.status_code == 422
    assert "error" in res.json()


def test_blur_rejects_oversized_and_bad_signature():
    oversized = b"\xff\xd8\xff" + (b"\x00" * (10 * 1024 * 1024))
    res_big = client.post(
        "/api/blur",
        files={"image": ("huge.jpg", oversized, "image/jpeg")},
        data={"angle": "0", "length": "10"},
    )
    assert res_big.status_code == 413
    assert res_big.json() == {"error": "File is larger than 10 MB"}

    res_bad = client.post(
        "/api/blur",
        files={"image": ("fake.png", b"not-an-image-at-all", "image/png")},
        data={"angle": "0", "length": "10"},
    )
    assert res_bad.status_code == 415
    assert res_bad.json() == {"error": "Only JPG, PNG or WEBP"}


@pytest.mark.parametrize("expected_angle", [30, 90])
def test_blur_noise_detected_by_motion_within_tolerance(expected_angle: int):
    rng = np.random.default_rng(7)
    noise = rng.integers(0, 256, size=(256, 256, 3), dtype=np.uint8)

    res = client.post(
        "/api/blur",
        files={"image": ("noise.png", _encode(noise, ".png"), "image/png")},
        data={"angle": str(expected_angle), "length": "20"},
    )
    assert res.status_code == 200

    blurred_gray = cv2.imdecode(
        np.frombuffer(res.content, np.uint8), cv2.IMREAD_GRAYSCALE
    )
    assert blurred_gray is not None

    detected_angle, detected_length, _conf = analyzer.motion(blurred_gray)
    angle_diff = abs(((detected_angle - expected_angle + 90) % 180) - 90)
    assert angle_diff <= 5
    assert abs(detected_length - 20) <= 3


def test_chat_text_success_and_history_filtering(monkeypatch):
    import json
    import groq_client

    captured = {}

    async def fake_generate(message, history=None, image_bytes=None, analysis=None, **_kwargs):
        captured["message"] = message
        captured["history"] = history
        captured["image_bytes"] = image_bytes
        captured["analysis"] = analysis
        return "Use 1/500s or faster to freeze motion."

    monkeypatch.setattr(groq_client, "generate_chat_reply", fake_generate)

    raw_history = [
        {"role": "system", "content": "ignore me"},
        *[{"role": "user" if i % 2 == 0 else "assistant", "content": f"turn {i}"} for i in range(12)],
    ]
    res = client.post(
        "/api/chat",
        data={
            "message": "  What shutter speed freezes a runner?  ",
            "history": json.dumps(raw_history),
        },
    )
    assert res.status_code == 200
    assert res.json() == {
        "reply": "Use 1/500s or faster to freeze motion.",
        "analysis": None,
        "isDemo": False,
    }
    assert captured["message"] == "What shutter speed freezes a runner?"
    assert len(captured["history"]) == 10
    assert captured["history"][0] == {"role": "user", "content": "turn 2"}
    assert captured["history"][-1] == {"role": "assistant", "content": "turn 11"}
    assert captured["image_bytes"] is None
    assert captured["analysis"] is None


def test_chat_with_image_runs_analyze_and_vision_and_survives_vision_failure(monkeypatch):
    import json
    import httpx
    import groq_client

    monkeypatch.setenv("GROQ_API_KEY", "test-placeholder-key")
    seen_models = []
    seen_payloads = []

    def handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content.decode("utf-8"))
        seen_models.append(body["model"])
        seen_payloads.append(body)
        if body["model"] == groq_client.DEFAULT_VISION_MODEL:
            return httpx.Response(500, json={"error": "vision temporary outage"})
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": "Shot is sharp; keep shutter >= 1/250s."}}]},
        )

    transport = httpx.MockTransport(handler)
    orig_generate = groq_client.generate_chat_reply

    async def patched_generate(**kwargs):
        return await orig_generate(**kwargs, transport=transport)

    monkeypatch.setattr(groq_client, "generate_chat_reply", patched_generate)

    img_bytes = _encode(_make_textured_image(), ".png")
    res = client.post(
        "/api/chat",
        data={"message": "Check my photo"},
        files={"image": ("shot.png", img_bytes, "image/png")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["reply"] == "Shot is sharp; keep shutter >= 1/250s."
    assert body["isDemo"] is False
    assert body["analysis"] is not None
    assert body["analysis"]["status"] == "sharp"
    assert seen_models == [groq_client.DEFAULT_VISION_MODEL, groq_client.DEFAULT_TEXT_MODEL]
    text_messages = seen_payloads[1]["messages"]
    assert text_messages[0]["content"] == groq_client.SYSTEM_PROMPT
    assert f"score={body['analysis']['score']}/100" in text_messages[1]["content"]


def test_chat_image_vision_and_text_both_succeed(monkeypatch):
    import json
    import httpx
    import groq_client

    monkeypatch.setenv("GROQ_API_KEY", "test-placeholder-key")
    seen_payloads = []

    def handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content.decode("utf-8"))
        seen_payloads.append(body)
        if body["model"] == groq_client.DEFAULT_VISION_MODEL:
            return httpx.Response(
                200,
                json={"choices": [{"message": {"content": "A cyclist moving across pavement."}}]},
            )
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": "Pan smoothly at 1/500s."}}]},
        )

    transport = httpx.MockTransport(handler)
    orig_generate = groq_client.generate_chat_reply

    async def patched_generate(**kwargs):
        return await orig_generate(**kwargs, transport=transport)

    monkeypatch.setattr(groq_client, "generate_chat_reply", patched_generate)

    img_bytes = _encode(_make_textured_image(), ".png")
    res = client.post(
        "/api/chat",
        data={"message": "How do I shoot this?"},
        files={"image": ("shot.png", img_bytes, "image/png")},
    )
    assert res.status_code == 200
    assert res.json()["reply"] == "Pan smoothly at 1/500s."
    assert "A cyclist moving across pavement." in seen_payloads[1]["messages"][1]["content"]


def test_chat_validation_and_error_mappings(monkeypatch):
    import httpx
    import groq_client

    empty_res = client.post("/api/chat", data={"message": "   "})
    assert empty_res.status_code == 422
    assert "error" in empty_res.json()

    long_res = client.post("/api/chat", data={"message": "a" * 2001})
    assert long_res.status_code == 422
    assert "error" in long_res.json()

    bad_hist = client.post("/api/chat", data={"message": "hi", "history": "{bad"})
    assert bad_hist.status_code == 422
    assert "error" in bad_hist.json()

    bad_img = client.post(
        "/api/chat",
        data={"message": "hi"},
        files={"image": ("bad.jpg", b"not-an-image", "image/jpeg")},
    )
    assert bad_img.status_code == 415
    assert bad_img.json() == {"error": "Only JPG, PNG or WEBP"}

    # Missing key -> 503
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    res_503 = client.post("/api/chat", data={"message": "What shutter speed?"})
    assert res_503.status_code == 503
    assert "error" in res_503.json()

    # Mocked Groq errors: 429, timeout -> 504, 5xx -> 502
    monkeypatch.setenv("GROQ_API_KEY", "test-placeholder-key")
    orig_generate = groq_client.generate_chat_reply

    def run_with_transport(transport):
        async def _patched(**kwargs):
            return await orig_generate(**kwargs, transport=transport)

        monkeypatch.setattr(groq_client, "generate_chat_reply", _patched)
        return client.post("/api/chat", data={"message": "What shutter speed?"})

    res_429 = run_with_transport(
        httpx.MockTransport(lambda _r: httpx.Response(429, json={"error": "rate limit"}))
    )
    assert res_429.status_code == 429
    assert "error" in res_429.json()

    def raise_timeout(_r):
        raise httpx.ReadTimeout("timed out")

    res_504 = run_with_transport(httpx.MockTransport(raise_timeout))
    assert res_504.status_code == 504
    assert "error" in res_504.json()

    res_502 = run_with_transport(
        httpx.MockTransport(lambda _r: httpx.Response(502, json={"error": "bad gateway"}))
    )
    assert res_502.status_code == 502
    assert "error" in res_502.json()


def test_restore_applies_exif_resizes_calls_without_token_and_cleans_temp(monkeypatch):
    import io
    from pathlib import Path
    from PIL import Image
    import restore_client

    # Build a 2400x1200 JPG with EXIF Orientation=6 (90 deg CW rotation -> 1200x2400,
    # then shrunk longest side to default 1536 -> 768x1536). A <=1536px image keeps native size.
    raw_buf = io.BytesIO()
    base = Image.new("RGB", (2400, 1200), (40, 120, 200))
    exif = Image.Exif()
    exif[0x0112] = 6
    base.save(raw_buf, format="JPEG", exif=exif.tobytes())

    observed = {}

    class FakeClient:
        def __init__(self, src, **kwargs):
            observed["src"] = src
            observed["token"] = kwargs.get("token")
            observed["download_files"] = kwargs.get("download_files")
            observed["timeout"] = (kwargs.get("httpx_kwargs") or {}).get("timeout")

        def predict(self, *, image, api_name):
            observed["api_name"] = api_name
            in_path = Path(image["path"]) if isinstance(image, dict) else Path(str(image))
            observed["input_exists_during_call"] = in_path.is_file()
            with Image.open(in_path) as im:
                observed["sent_size"] = im.size
            out_path = Path(observed["download_files"]) / "restored.png"
            Image.new("RGB", observed["sent_size"], (220, 240, 255)).save(out_path, format="PNG")
            return (str(out_path), str(out_path))

    monkeypatch.setenv("HF_TOKEN", "should-never-be-sent")
    monkeypatch.setenv("RESTORE_SPACE", "EniLan/image_Deblur")
    monkeypatch.setattr(restore_client, "Client", FakeClient)
    monkeypatch.setattr(restore_client, "handle_file", lambda p: {"path": p})

    res = client.post(
        "/api/restore",
        files={"image": ("rotated.jpg", raw_buf.getvalue(), "image/jpeg")},
    )
    assert res.status_code == 200
    assert res.headers["content-type"].startswith("image/png")
    assert res.content.startswith(b"\x89PNG")
    assert observed["src"] == "EniLan/image_Deblur"
    assert observed["token"] is False
    assert observed["api_name"] == "/process"
    assert observed["timeout"] == 180.0
    assert observed["input_exists_during_call"] is True
    assert observed["sent_size"] == (768, 1536)
    assert not Path(observed["download_files"]).exists()

    with Image.open(io.BytesIO(res.content)) as out_im:
        assert out_im.size == (768, 1536)

    # Confirm 1344x756 image is no longer unnecessarily downscaled to 1024px
    hd_buf = io.BytesIO()
    Image.new("RGB", (1344, 756), (90, 140, 200)).save(hd_buf, format="JPEG")
    res_hd = client.post(
        "/api/restore",
        files={"image": ("hd.jpg", hd_buf.getvalue(), "image/jpeg")},
    )
    assert res_hd.status_code == 200
    assert observed["sent_size"] == (1344, 756)


def test_restore_validation_and_error_mappings(monkeypatch):
    import restore_client

    oversized = b"\xff\xd8\xff" + (b"\x00" * (10 * 1024 * 1024))
    res_413 = client.post(
        "/api/restore",
        files={"image": ("big.jpg", oversized, "image/jpeg")},
    )
    assert res_413.status_code == 413
    assert "error" in res_413.json()

    res_415 = client.post(
        "/api/restore",
        files={"image": ("bad.jpg", b"not-an-image", "image/jpeg")},
    )
    assert res_415.status_code == 415
    assert res_415.json() == {"error": "Only JPG, PNG or WEBP"}

    res_422 = client.post(
        "/api/restore",
        files={"image": ("corrupt.jpg", b"\xff\xd8\xff\xe0corrupt-bytes", "image/jpeg")},
    )
    assert res_422.status_code == 422
    assert "error" in res_422.json()

    valid_png = _encode(_make_textured_image(160, 160), ".png")

    for err, expected_code in [
        (RuntimeError("You have exceeded your GPU quota (429)"), 429),
        (RuntimeError("Space is sleeping and unavailable (503)"), 503),
        (TimeoutError("timed out"), 504),
        (RuntimeError("unexpected crash"), 502),
    ]:
        class BrokenClient:
            def __init__(self, *args, **kwargs):
                raise err

        monkeypatch.setattr(restore_client, "Client", BrokenClient)
        r = client.post(
            "/api/restore",
            files={"image": ("photo.png", valid_png, "image/png")},
        )
        assert r.status_code == expected_code
        assert "error" in r.json()


def test_chat_with_analysis_json_uses_text_model_only_and_hides_reasoning(monkeypatch):
    import json
    import httpx
    import groq_client

    monkeypatch.setenv("GROQ_API_KEY", "test-placeholder-key")
    seen_payloads = []

    def handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content.decode("utf-8"))
        seen_payloads.append(body)
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": "<think>internal chain of thought</think>\nTry 1/500s or faster."
                        }
                    }
                ]
            },
        )

    transport = httpx.MockTransport(handler)
    orig_generate = groq_client.generate_chat_reply

    async def patched_generate(**kwargs):
        return await orig_generate(**kwargs, transport=transport)

    monkeypatch.setattr(groq_client, "generate_chat_reply", patched_generate)

    ana = {
        "status": "blurred",
        "score": 82,
        "angle": 18,
        "lengthPx": 24,
        "confidence": 0.91,
        "blurType": "linear",
        "verdict": "This photo looks blurred.",
    }
    res = client.post(
        "/api/chat",
        data={
            "message": "What shutter speed should I switch to?",
            "analysis": json.dumps(ana),
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["reply"] == "Try 1/500s or faster."
    assert "<think>" not in body["reply"]
    assert body["analysis"] == ana
    assert body["isDemo"] is False
    assert len(seen_payloads) == 1
    assert seen_payloads[0]["model"] == groq_client.DEFAULT_TEXT_MODEL
    assert seen_payloads[0]["reasoning_format"] == "hidden"
    assert "score=82/100" in seen_payloads[0]["messages"][1]["content"]


def test_chat_metric_only_question_skips_vision_and_oversized_photo_is_downscaled(monkeypatch):
    import base64
    import io
    import json
    import httpx
    from PIL import Image
    import groq_client

    monkeypatch.setenv("GROQ_API_KEY", "test-placeholder-key")
    seen_payloads = []

    def handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content.decode("utf-8"))
        seen_payloads.append(body)
        if body["model"] == groq_client.DEFAULT_VISION_MODEL:
            return httpx.Response(
                200,
                json={"choices": [{"message": {"content": "A runner moving right."}}]},
            )
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": "Raise shutter speed above 1/500s."}}]},
        )

    transport = httpx.MockTransport(handler)
    orig_generate = groq_client.generate_chat_reply

    async def patched_generate(**kwargs):
        return await orig_generate(**kwargs, transport=transport)

    monkeypatch.setattr(groq_client, "generate_chat_reply", patched_generate)

    # 1) Metric-only question with photo attached -> text model only
    small_png = _encode(_make_textured_image(256, 256), ".png")
    res_metric = client.post(
        "/api/chat",
        data={"message": "What does this score mean?"},
        files={"image": ("shot.png", small_png, "image/png")},
    )
    assert res_metric.status_code == 200
    assert [p["model"] for p in seen_payloads] == [groq_client.DEFAULT_TEXT_MODEL]

    # 2) Large 1800x1200 image with visual question -> downscaled <= 1024px for vision
    seen_payloads.clear()
    big_img = Image.new("RGB", (1800, 1200), (60, 90, 140))
    big_buf = io.BytesIO()
    big_img.save(big_buf, format="PNG")
    res_vis = client.post(
        "/api/chat",
        data={"message": "Why is this photo blurry?"},
        files={"image": ("big.png", big_buf.getvalue(), "image/png")},
    )
    assert res_vis.status_code == 200
    assert [p["model"] for p in seen_payloads] == [
        groq_client.DEFAULT_VISION_MODEL,
        groq_client.DEFAULT_TEXT_MODEL,
    ]
    data_url = seen_payloads[0]["messages"][0]["content"][1]["image_url"]["url"]
    b64_part = data_url.split(",", 1)[1]
    assert len(b64_part) <= groq_client.MAX_VISION_B64_BYTES
    with Image.open(io.BytesIO(base64.b64decode(b64_part))) as sent_im:
        assert max(sent_im.size) == 1024


def test_chat_invalid_analysis_json_returns_422():
    res_bad = client.post("/api/chat", data={"message": "hi", "analysis": "{bad"})
    assert res_bad.status_code == 422
    assert "error" in res_bad.json()

    res_arr = client.post("/api/chat", data={"message": "hi", "analysis": "[]"})
    assert res_arr.status_code == 422
    assert "error" in res_arr.json()


def test_report_returns_valid_single_page_pdf_and_handles_missing_fields():
    import json
    from PIL import Image
    import io

    buf = io.BytesIO()
    Image.new("RGB", (640, 360), (90, 140, 210)).save(buf, format="JPEG")
    ana = {
        "id": "rep-1",
        "status": "blurred",
        "score": 81,
        "angle": 24,
        "lengthPx": 19,
        "confidence": 0.93,
        "blurType": "linear",
        "verdict": "Noticeable directional motion blur across the foreground subject.",
    }
    res = client.post(
        "/api/report",
        files={"image": ("photo.jpg", buf.getvalue(), "image/jpeg")},
        data={"analysis": json.dumps(ana)},
    )
    assert res.status_code == 200
    assert res.headers["content-type"].startswith("application/pdf")
    assert 'filename="valtrixa-report.pdf"' in res.headers.get("content-disposition", "")
    assert res.content.startswith(b"%PDF-")
    # Confirm single-page report and embedded text markers (reportlab emits /Type /Page per page)
    assert res.content.count(b"/Type /Page\n") == 1 or res.content.count(b"/Count 1") >= 1

    # Missing analysis fields -> "Not available" fallback, still valid 200 PDF
    empty_res = client.post(
        "/api/report",
        files={"image": ("photo.jpg", buf.getvalue(), "image/jpeg")},
        data={"analysis": "{}"},
    )
    assert empty_res.status_code == 200
    assert empty_res.content.startswith(b"%PDF-")


def test_report_validation_errors():
    valid_png = _encode(_make_textured_image(160, 160), ".png")

    bad_json = client.post(
        "/api/report",
        files={"image": ("photo.png", valid_png, "image/png")},
        data={"analysis": "{bad"},
    )
    assert bad_json.status_code == 422
    assert "error" in bad_json.json()

    non_obj = client.post(
        "/api/report",
        files={"image": ("photo.png", valid_png, "image/png")},
        data={"analysis": "[]"},
    )
    assert non_obj.status_code == 422
    assert "error" in non_obj.json()

    bad_sig = client.post(
        "/api/report",
        files={"image": ("bad.jpg", b"not-an-image", "image/jpeg")},
        data={"analysis": "{}"},
    )
    assert bad_sig.status_code == 415
    assert bad_sig.json() == {"error": "Only JPG, PNG or WEBP"}

    corrupt = client.post(
        "/api/report",
        files={"image": ("corrupt.jpg", b"\xff\xd8\xff\xe0corrupt-bytes", "image/jpeg")},
        data={"analysis": "{}"},
    )
    assert corrupt.status_code == 422
    assert "error" in corrupt.json()

    oversized = b"\xff\xd8\xff" + (b"\x00" * (10 * 1024 * 1024))
    too_big = client.post(
        "/api/report",
        files={"image": ("huge.jpg", oversized, "image/jpeg")},
        data={"analysis": "{}"},
    )
    assert too_big.status_code == 413
    assert too_big.json() == {"error": "File is larger than 10 MB"}
