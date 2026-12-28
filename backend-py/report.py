from __future__ import annotations

import io
import math
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from PIL import Image, ImageOps, UnidentifiedImageError
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph

BASE_DIR = Path(__file__).resolve().parent
FONTS_DIR = BASE_DIR / "fonts"
LOGO_PATH = BASE_DIR.parent / "Frontend" / "public" / "logo.png"

# Exact palette from Frontend/index.html & Darkroom components
BG_DARK = colors.HexColor("#0A0A0A")
GRAD_PURPLE = colors.HexColor("#7C3AED")
GRAD_MID = colors.HexColor("#A855F7")
GRAD_PINK = colors.HexColor("#EC4899")
BG_WHITE = colors.HexColor("#FFFFFF")
CARD_BG = colors.HexColor("#FAFAFA")
PHOTO_BG = colors.HexColor("#F8F8FA")
BORDER_SUBTLE = colors.HexColor("#E4E4E7")
TEXT_PRIMARY = colors.HexColor("#0A0A0A")
TEXT_BODY = colors.HexColor("#27272A")
TEXT_MUTED = colors.HexColor("#52525B")
TEXT_LIGHT = colors.HexColor("#71717A")
TEXT_HEADER_MUTED = colors.HexColor("#A1A1AA")

SHARP_BG = colors.HexColor("#ECFDF5")
SHARP_DOT = colors.HexColor("#10B981")
SHARP_TEXT = colors.HexColor("#065F46")
BLUR_BG = colors.HexColor("#FDF2F8")
BLUR_DOT = colors.HexColor("#EC4899")
BLUR_TEXT = colors.HexColor("#831843")
NEUTRAL_BG = colors.HexColor("#F4F4F5")
NEUTRAL_TEXT = colors.HexColor("#52525B")

FONT_SERIF = "InstrumentSerif"
FONT_SERIF_ITALIC = "InstrumentSerifItalic"
FONT_SANS = "PlusJakartaSans"
FONT_SANS_SEMI = "PlusJakartaSansSemiBold"
FONT_SANS_BOLD = "PlusJakartaSansBold"

_FONTS_REGISTERED = False


def _ensure_fonts() -> None:
    global _FONTS_REGISTERED
    if _FONTS_REGISTERED:
        return
    mapping = {
        FONT_SERIF: "InstrumentSerif-Regular.ttf",
        FONT_SERIF_ITALIC: "InstrumentSerif-Italic.ttf",
        FONT_SANS: "PlusJakartaSans-Regular.ttf",
        FONT_SANS_SEMI: "PlusJakartaSans-SemiBold.ttf",
        FONT_SANS_BOLD: "PlusJakartaSans-Bold.ttf",
    }
    for alias, fname in mapping.items():
        font_file = FONTS_DIR / fname
        if not font_file.is_file():
            raise RuntimeError(f"Missing required font file: {font_file}")
        pdfmetrics.registerFont(TTFont(alias, str(font_file)))
    _FONTS_REGISTERED = True


def _is_number(val: Any) -> bool:
    return isinstance(val, (int, float)) and not isinstance(val, bool) and math.isfinite(float(val))


def _format_score(val: Any) -> str:
    return f"{round(float(val))}/100" if _is_number(val) else "Not available"


def _format_angle(val: Any) -> str:
    return f"{round(float(val))}°" if _is_number(val) else "Not available"


def _format_length(val: Any) -> str:
    return f"{round(float(val))} px" if _is_number(val) else "Not available"


def _format_confidence(val: Any) -> str:
    if not _is_number(val):
        return "Not available"
    num = float(val)
    pct = num * 100 if 0 <= num <= 1 else num
    return f"{round(max(0.0, min(100.0, pct)))}%"


def _format_blur_type(val: Any) -> str:
    if isinstance(val, str) and val.strip():
        return val.strip().capitalize()
    return "Not available"


def _format_verdict(val: Any) -> str:
    if isinstance(val, str) and val.strip():
        return val.strip()
    return "Not available"


def _status_badge_style(status: Any) -> tuple[str, colors.Color, colors.Color, colors.Color]:
    if isinstance(status, str):
        norm = status.strip().lower()
        if norm == "sharp":
            return ("Already sharp", SHARP_BG, SHARP_DOT, SHARP_TEXT)
        if norm == "blurred":
            return ("Blur detected", BLUR_BG, BLUR_DOT, BLUR_TEXT)
    return ("Not available", NEUTRAL_BG, TEXT_LIGHT, NEUTRAL_TEXT)


def _prepare_photo(image_bytes: bytes) -> tuple[bytes, tuple[int, int]]:
    try:
        with Image.open(io.BytesIO(image_bytes)) as raw:
            transposed = ImageOps.exif_transpose(raw)
            rgb = transposed.convert("RGB")
            if max(rgb.size) > 1600:
                rgb.thumbnail((1600, 1600), Image.Resampling.LANCZOS)
            out = io.BytesIO()
            rgb.save(out, format="JPEG", quality=90, optimize=True)
            return out.getvalue(), rgb.size
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ValueError("Image is unreadable") from exc


def _draw_gradient_bar(c: canvas.Canvas, x: float, y: float, w: float, h: float) -> None:
    half = w / 2.0
    c.saveState()
    p1 = c.beginPath()
    p1.rect(x, y, half + 0.5, h)
    c.clipPath(p1, stroke=0)
    c.linearGradient(x, y, x + half, y, (GRAD_PURPLE, GRAD_MID), extend=False)
    c.restoreState()

    c.saveState()
    p2 = c.beginPath()
    p2.rect(x + half, y, half, h)
    c.clipPath(p2, stroke=0)
    c.linearGradient(x + half, y, x + w, y, (GRAD_MID, GRAD_PINK), extend=False)
    c.restoreState()


def build_report_pdf(
    image_bytes: bytes,
    analysis: dict[str, Any],
    generated_at: datetime | None = None,
) -> bytes:
    if not isinstance(analysis, dict):
        raise ValueError("analysis must be a JSON object")

    _ensure_fonts()
    prepared_jpg, (img_w, img_h) = _prepare_photo(image_bytes)

    page_w, page_h = A4
    margin = 44.0
    content_w = page_w - 2 * margin
    now = generated_at or datetime.now(timezone.utc)
    ts_str = now.astimezone(timezone.utc).strftime("%d %b %Y, %H:%M UTC")

    pdf_buf = io.BytesIO()
    c = canvas.Canvas(pdf_buf, pagesize=A4)
    c.setTitle("Valtrixa — Motion Blur Analysis Report")
    c.setAuthor("Valtrixa")

    # White body canvas
    c.setFillColor(BG_WHITE)
    c.rect(0, 0, page_w, page_h, stroke=0, fill=1)

    # 1. Near-black Header Band (#0A0A0A) + 3pt Purple-to-Pink Gradient Line
    header_h = 84.0
    grad_h = 3.0
    header_y = page_h - header_h
    c.setFillColor(BG_DARK)
    c.rect(0, header_y, page_w, header_h, stroke=0, fill=1)
    _draw_gradient_bar(c, 0, header_y - grad_h, page_w, grad_h)

    # Left: Bird Logo + "Valtrixa" wordmark
    logo_x = margin
    if LOGO_PATH.is_file():
        with Image.open(LOGO_PATH) as lim:
            lw, lh = lim.size
        target_lh = 24.0
        target_lw = target_lh * (lw / lh)
        c.drawImage(
            ImageReader(str(LOGO_PATH)),
            logo_x,
            header_y + (header_h - target_lh) / 2.0,
            width=target_lw,
            height=target_lh,
            mask="auto",
        )
        word_x = logo_x + target_lw + 9.0
    else:
        word_x = logo_x

    c.setFillColor(BG_WHITE)
    c.setFont(FONT_SANS_BOLD, 16)
    c.drawString(word_x, header_y + header_h / 2.0 - 5.5, "Valtrixa")

    # Right: Serif Display Report Title + Timestamp
    c.setFillColor(BG_WHITE)
    c.setFont(FONT_SERIF, 21)
    c.drawRightString(page_w - margin, header_y + 47.0, "Motion Blur Analysis Report")
    c.setFillColor(TEXT_HEADER_MUTED)
    c.setFont(FONT_SANS, 8.5)
    c.drawRightString(page_w - margin, header_y + 27.0, f"Generated {ts_str}")

    # 2. Compute Footer, Metrics Grid, and Summary sizes first so Page 1 NEVER overflows
    footer_top_y = 52.0
    metrics_gap = 12.0
    card_h = 62.0
    metrics_h = card_h * 2 + metrics_gap
    metrics_y = footer_top_y + 18.0  # bottom of 2x2 grid

    verdict_text = _format_verdict(analysis.get("verdict"))
    verdict_style = ParagraphStyle(
        "VerdictBody",
        fontName=FONT_SANS,
        fontSize=9.5,
        leading=14.0,
        textColor=TEXT_BODY,
    )
    summary_inner_w = content_w - 32.0
    verdict_para = Paragraph(
        verdict_text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"),
        verdict_style,
    )
    _, verdict_h = verdict_para.wrap(summary_inner_w, 240.0)
    summary_header_h = 48.0
    summary_h = max(92.0, summary_header_h + verdict_h + 18.0)

    gap_between_sections = 18.0
    summary_bottom_y = metrics_y + metrics_h + gap_between_sections
    summary_top_y = summary_bottom_y + summary_h

    # Remaining vertical slot for Photo Frame (between gradient line bottom and Summary top)
    photo_area_top = header_y - grad_h - 22.0
    photo_area_bottom = summary_top_y + gap_between_sections
    photo_box_h = max(140.0, photo_area_top - photo_area_bottom)

    # 3. Large Centred Photo Frame (EXIF-corrected, aspect ratio preserved)
    c.setFillColor(PHOTO_BG)
    c.setStrokeColor(BORDER_SUBTLE)
    c.setLineWidth(0.75)
    c.roundRect(margin, photo_area_bottom, content_w, photo_box_h, 12.0, stroke=1, fill=1)

    pad = 10.0
    avail_w = content_w - 2 * pad
    avail_h = photo_box_h - 2 * pad
    scale = min(avail_w / img_w, avail_h / img_h)
    draw_w = img_w * scale
    draw_h = img_h * scale
    draw_x = margin + (content_w - draw_w) / 2.0
    draw_y = photo_area_bottom + (photo_box_h - draw_h) / 2.0
    c.drawImage(
        ImageReader(io.BytesIO(prepared_jpg)),
        draw_x,
        draw_y,
        width=draw_w,
        height=draw_h,
    )

    # 4. Summary Card: Status Badge, Score, and Verdict
    c.setFillColor(CARD_BG)
    c.setStrokeColor(BORDER_SUBTLE)
    c.setLineWidth(0.75)
    c.roundRect(margin, summary_bottom_y, content_w, summary_h, 12.0, stroke=1, fill=1)

    sx = margin + 16.0
    badge_label, badge_bg, badge_dot, badge_fg = _status_badge_style(analysis.get("status"))
    c.setFont(FONT_SANS_SEMI, 8.5)
    badge_text_w = pdfmetrics.stringWidth(badge_label, FONT_SANS_SEMI, 8.5)
    badge_w = badge_text_w + 26.0
    badge_h = 20.0
    badge_y = summary_top_y - 30.0
    c.setFillColor(badge_bg)
    c.setStrokeColor(badge_dot)
    c.setLineWidth(0.6)
    c.roundRect(sx, badge_y, badge_w, badge_h, 10.0, stroke=1, fill=1)
    c.setFillColor(badge_dot)
    c.circle(sx + 10.0, badge_y + badge_h / 2.0, 2.5, stroke=0, fill=1)
    c.setFillColor(badge_fg)
    c.drawString(sx + 17.0, badge_y + 6.8, badge_label)

    # Score readout (top-right inside Summary card)
    score_str = _format_score(analysis.get("score"))
    c.setFillColor(TEXT_MUTED)
    c.setFont(FONT_SANS_SEMI, 8.0)
    c.drawRightString(margin + content_w - 16.0, summary_top_y - 20.0, "BLUR SCORE")
    c.setFillColor(TEXT_PRIMARY)
    c.setFont(FONT_SERIF, 24)
    c.drawRightString(margin + content_w - 16.0, summary_top_y - 43.0, score_str)

    # Verdict heading + wrapped Paragraph
    c.setFillColor(TEXT_MUTED)
    c.setFont(FONT_SANS_SEMI, 8.0)
    c.drawString(sx, summary_top_y - 46.0, "VERDICT")
    verdict_para.drawOn(c, sx, summary_top_y - 52.0 - verdict_h)

    # 5. Metrics 2x2 Grid
    card_w = (content_w - metrics_gap) / 2.0
    metrics_items = [
        ("Motion Angle", _format_angle(analysis.get("angle"))),
        ("Blur length, px", _format_length(analysis.get("lengthPx"))),
        ("Confidence", _format_confidence(analysis.get("confidence"))),
        ("Blur Type", _format_blur_type(analysis.get("blurType"))),
    ]

    val_style = ParagraphStyle(
        "MetricValue",
        fontName=FONT_SANS_BOLD,
        fontSize=15,
        leading=18,
        textColor=TEXT_PRIMARY,
    )
    for idx, (label, value) in enumerate(metrics_items):
        row = idx // 2
        col = idx % 2
        mx = margin + col * (card_w + metrics_gap)
        my = metrics_y + (1 - row) * (card_h + metrics_gap)

        c.setFillColor(CARD_BG)
        c.setStrokeColor(BORDER_SUBTLE)
        c.setLineWidth(0.75)
        c.roundRect(mx, my, card_w, card_h, 10.0, stroke=1, fill=1)

        c.setFillColor(TEXT_MUTED)
        c.setFont(FONT_SANS_SEMI, 8.5)
        c.drawString(mx + 14.0, my + card_h - 20.0, label.upper())

        vp = Paragraph(
            str(value).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"),
            val_style,
        )
        _, vh = vp.wrap(card_w - 28.0, 26.0)
        vp.drawOn(c, mx + 14.0, my + 14.0 + max(0.0, (20.0 - vh) / 2.0))

    # 6. Footer
    c.setStrokeColor(BORDER_SUBTLE)
    c.setLineWidth(0.6)
    c.line(margin, footer_top_y, page_w - margin, footer_top_y)
    c.setFillColor(TEXT_MUTED)
    c.setFont(FONT_SANS_SEMI, 8.5)
    c.drawString(margin, 32.0, "Generated by Valtrixa")
    c.setFillColor(TEXT_LIGHT)
    c.setFont(FONT_SANS, 8.0)
    c.drawRightString(page_w - margin, 32.0, "Motion Blur Analysis Report · Page 1 of 1")

    c.showPage()
    c.save()
    return pdf_buf.getvalue()
