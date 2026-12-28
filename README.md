# Valtrixa

<p align="left">
  <strong>AI Motion Blur Detection, Simulation, Restoration &amp; Photography Assistant</strong>
</p>

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

Valtrixa is a full-stack web application built for photographers to inspect motion blur, simulate directional motion, restore soft or blurred shots, chat with a vision-enabled photography assistant, and export a single-page A4 diagnostic PDF report.

---

## Key Capabilities

* **Interactive Landing Showcase (`/`)** — Playable hero card deck, scroll-driven Polaroid memory reveal, continuous `FocusReel` gallery, feature overview, interactive `#BlurChallenge` preview modal, and floating AI Assistant.
* **The Darkroom (`/restore`, `/analyzer`, `/assistant`)**:
  * **Restore & Add Blur:** Drag-and-drop image upload (`JPG`, `PNG`, `WebP`, up to `10 MB`) or built-in sample shots, `Restore` mode via Hugging Face NAFNet (`POST /api/restore`), `Add blur` directional kernel generator (`POST /api/blur`), and lossless PNG export.
  * **Analyzer:** OpenCV/NumPy spectral analysis (`POST /api/analyze`) computing blur status, severity score (`0–100`), motion angle (`0–180°`), streak length (`px`), confidence, and an interactive `8×6` spatial heatmap with hover loupe magnifier.
  * **AI Assistant:** Contextual photography coach (`POST /api/chat`) backed by Groq (`openai/gpt-oss-120b` + `qwen/qwen3.8-27b` vision) that grounds advice in measured blur metrics and keeps up to 10 conversation turns.
  * **Branded PDF Report:** Single-page A4 diagnostic PDF (`POST /api/report`) generated with ReportLab, embedding `Instrument Serif` and `Plus Jakarta Sans` typography alongside the photo, status badge, metrics grid, and verdict.
  * **Contact Sheet:** In-memory session film strip for switching between uploaded and sample photos without losing per-photo state.

> **Note on Restoration Limits:** The hosted deblurring Space (`EniLan/image_Deblur`, NAFNet-GoPro) targets mild-to-moderate directional motion blur. Severe camera shake, extreme low-light noise, or out-of-focus blur may not fully recover.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, Framer Motion 12, Lenis, Lucide React |
| **Backend API** | Python 3.12, FastAPI, Uvicorn, Pydantic, `python-multipart`, `python-dotenv` |
| **Computer Vision** | `opencv-python-headless`, NumPy (Laplacian variance + FFT cepstrum analysis & `filter2D` blur) |
| **AI & Restoration** | Groq Chat Completions (`httpx`), Hugging Face Gradio Space (`gradio_client`), Pillow |
| **PDF Generation** | ReportLab (embedded `Instrument Serif` & `Plus Jakarta Sans` TTF fonts) |
| **Testing** | Pytest (31 API & validation tests), Vite production build |

---

## Project Structure

```text
.
├── Frontend/
│   ├── public/
│   │   ├── _redirects            # SPA routing fallback (Netlify / Render Static)
│   │   ├── logo.png / favicon.png
│   │   └── samples/              # Built-in sample photography
│   ├── src/
│   │   ├── components/           # Landing sections, Darkroom workspace, HUD, Analyzer, Assistant
│   │   ├── lib/motion.js         # Shared Framer Motion easing & spring presets
│   │   ├── services/api.js       # Backend client + offline demo fallback (when VITE_API_URL unset)
│   │   └── App.jsx
│   ├── .env.example
│   ├── package.json
│   └── vercel.json               # SPA rewrite rules for Vercel
├── backend-py/
│   ├── fonts/                    # Instrument Serif & Plus Jakarta Sans TTF fonts + OFL licenses
│   ├── analyzer.py               # Blur severity, FFT angle/length detection, spatial heatmap
│   ├── blur.py                   # Directional motion blur synthesis
│   ├── groq_client.py            # Text + vision Groq integration
│   ├── restore_client.py         # EXIF normalization & Hugging Face Gradio Space client
│   ├── report.py                 # Single-page A4 PDF report builder
│   ├── main.py                   # FastAPI routes, validation, CORS & error handlers
│   ├── test_main.py              # Automated backend test suite
│   ├── requirements.txt
│   └── .env.example
├── render.yaml                   # Render Web Service deployment blueprint
└── README.md
```

---

## API Reference

All API errors return a consistent JSON structure (`{"error": "..."}`) across `413` (`> 10 MB`), `415` (unsupported file signature), `422` (validation / unreadable image), `429`, `502`, `503`, `504`, and `500`.

| Method | Endpoint | Purpose | Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Service banner & health pointer | `application/json` |
| `GET` | `/api/health` | Health check (`{"status": "ok"}`) | `application/json` |
| `POST` | `/api/analyze` | Detect blur status, score, angle, length, confidence & heatmap (`image`) | `application/json` |
| `POST` | `/api/blur` | Apply linear motion blur (`image`, `angle: 0–180`, `length: 3–60`) | `image/png` |
| `POST` | `/api/restore` | Deblur photo via `RESTORE_SPACE` (`image`) | `image/png` |
| `POST` | `/api/chat` | Photography Q&A with optional photo & analysis JSON (`message`, `history`, `image`, `analysis`) | `application/json` |
| `POST` | `/api/report` | Generate branded A4 diagnostic PDF (`image`, `analysis`) | `application/pdf` |

---

## Local Development

### Prerequisites

* **Node.js** 18+ and `npm`
* **Python** 3.12+
* A **Groq API key** for live `/api/chat` responses

### 1. Start the Backend (`backend-py/`)

```powershell
cd backend-py
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# Add your GROQ_API_KEY inside backend-py/.env
uvicorn main:app --reload --port 8080
```

Run the backend test suite:

```powershell
.\backend-py\.venv\Scripts\python.exe -m pytest -v backend-py\test_main.py
```

### 2. Start the Frontend (`Frontend/`)

```powershell
cd Frontend
npm install
copy .env.example .env
# Set VITE_API_URL=http://localhost:8080 (or omit VITE_API_URL for offline demo mode)
npm run dev
```

Create a production bundle:

```powershell
cd Frontend
npm run build
```

---

## Environment Variables

### Backend (`backend-py/.env`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `GROQ_API_KEY` | — | **Required for `/api/chat`.** Server-side Groq API key (never exposed to frontend). |
| `GROQ_TEXT_MODEL` | `openai/gpt-oss-120b` | Text model for photography advice and metric interpretation. |
| `GROQ_VISION_MODEL` | `qwen/qwen3.8-27b` | Vision model used when describing attached photos. |
| `RESTORE_SPACE` | `EniLan/image_Deblur` | Hugging Face Gradio Space ID used by `/api/restore`. |
| `RESTORE_MAX_SIDE_PX` | `1536` | Max longest side before restoration (`0` preserves full resolution). |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed frontend origins. |
| `CORS_ORIGIN_REGEX` | `^https://.*\.(vercel\.app\|netlify\.app\|onrender\.com\|pages\.dev)$` | Regex for preview/hosted frontend origins. |

### Frontend (`Frontend/.env`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | *(unset)* | Backend base URL (e.g. `https://valtrixa-backend.onrender.com`). Leave unset for offline demo mode. |

---

## Deployment

### Backend — Render (`render.yaml`)

1. Connect this repository in Render as a **Blueprint** or **Web Service** (`rootDir: backend-py`).
2. Render automatically configures `pip install -r requirements.txt`, `uvicorn main:app --host 0.0.0.0 --port $PORT`, and `/api/health`.
3. Add `GROQ_API_KEY` in Render **Environment Variables**.
4. If using a custom domain for the frontend, add it to `CORS_ORIGINS` on Render.

### Frontend — Vercel

1. Import the repository in Vercel and set **Root Directory** to `Frontend`.
2. Build Command: `npm run build` · Output Directory: `dist`.
3. Add `VITE_API_URL` pointing to your deployed Render URL (e.g. `https://valtrixa-backend.onrender.com`).
4. Client-side routes (`/restore`, `/analyzer`, `/assistant`) are handled by [Frontend/vercel.json](Frontend/vercel.json).

---

## Security Notes

* Never commit `.env`, `.venv/`, `node_modules/`, or API keys.
* All third-party AI keys stay strictly on the FastAPI server (`backend-py/`).

---

## License

Built for Valtrixa. Embedded fonts in `backend-py/fonts/` are licensed under the SIL Open Font License (`OFL`).
