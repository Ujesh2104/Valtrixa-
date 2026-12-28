# Valtrixa

AI-powered motion blur detection, analysis, simulation, restoration, and photography coaching.

## Architecture

* **`Frontend/`** — React 19, Vite 6, Tailwind CSS v4, Framer Motion, Lenis (`Vercel` / `Netlify` ready via [vercel.json](Frontend/vercel.json) & [_redirects](Frontend/public/_redirects)).
* **`backend-py/`** — Python 3.12 FastAPI service providing:
  * `GET /api/health` — service health check
  * `POST /api/analyze` — FFT cepstrum motion-blur score, angle, pixel length, confidence, and spatial blur heatmap (`OpenCV` + `NumPy`)
  * `POST /api/blur` — directional linear motion blur simulation (`cv2.filter2D`)
  * `POST /api/restore` — motion deblurring via Gradio Space (`RESTORE_SPACE`, default `EniLan/image_Deblur` NAFNet)
  * `POST /api/chat` — photography assistant powered by Groq (`GROQ_TEXT_MODEL` / `GROQ_VISION_MODEL`)
  * `POST /api/report` — single-page branded A4 PDF diagnostic report (`ReportLab`)

## Local Setup

### 1. Backend (`backend-py/`)

```powershell
cd backend-py
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# Add your GROQ_API_KEY in backend-py/.env
uvicorn main:app --reload --port 8080
```

Run backend tests:

```powershell
pytest -v backend-py/test_main.py
```

### 2. Frontend (`Frontend/`)

```powershell
cd Frontend
npm install
copy .env.example .env
# Set VITE_API_URL=http://localhost:8080 in Frontend/.env (leave unset for offline demo mode)
npm run dev
```

Build for production:

```powershell
cd Frontend
npm run build
```

## Deployment

### Backend (Render Blueprint)

1. Push this repository to GitHub and create a new **Web Service** or **Blueprint** using [render.yaml](render.yaml) (`rootDir: backend-py`, start command `uvicorn main:app --host 0.0.0.0 --port $PORT`).
2. Set `GROQ_API_KEY` in the Render dashboard environment variables.
3. After deploying the frontend, update `CORS_ORIGINS` on Render to include your deployed frontend origin (comma-separated, e.g. `https://your-app.vercel.app,http://localhost:5173`).

### Frontend (Vercel / Netlify)

1. Import the repository and set the **Root Directory** to `Frontend`.
2. Build command: `npm run build` · Output directory: `dist`.
3. Add environment variable `VITE_API_URL` pointing to your deployed backend URL (for example `https://valtrixa-backend.onrender.com`).
4. Client-side routing (`/restore`, `/analyzer`, `/assistant`) is preconfigured via [Frontend/vercel.json](Frontend/vercel.json) and [Frontend/public/_redirects](Frontend/public/_redirects).

> Never commit `.env`, `.venv/`, or API keys.
