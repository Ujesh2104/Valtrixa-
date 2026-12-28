# Valtrixa (Frontend Only)

An AI motion blur detection, analysis, and optical restoration web application.

> **Important Note:** This repository contains **only the frontend**. All motion blur scores, heatmaps, restored sample previews, PDF report triggers, and assistant responses are **demo data** generated in the browser — the AI backend is not built yet.

## Features

- **Landing Page (`/`)**: Interactive card deck hero, scroll-driven Polaroid memory reveal, `FocusReel` showcase, feature overview accordion, and particle canvas typography.
- **The Darkroom (`/restore`, `/analyzer`, `/assistant`)**:
  - **Restore**: Drag-and-drop image upload (`JPG`, `PNG`, `WebP`, max 10 MB) or built-in sample photos, `Restore` and `Add blur` modes with angle/length sliders, scan-line developing animation, and PNG export (`Download`).
  - **Analyzer**: Camera motion HUD (`Blur status`, direction needle, severity meter, confidence), dynamic radial blur heatmap with opacity slider, hover loupe magnifier, plain-English verdict, and backend-ready PDF export trigger.
  - **Assistant**: Slide-in right panel contextualized to the current photo with suggested photography questions.
  - **Contact Sheet**: In-memory session film strip for switching between or removing loaded photos.

## Tech Stack

- **React 19** + **Vite 6**
- **Tailwind CSS v4**
- **Framer Motion**
- **Lenis**
- **Lucide React**

## How to Run

```bash
cd Frontend
npm install
npm run dev
```

To create a production build:

```bash
cd Frontend
npm run build
```

When a backend is built later, configure `VITE_API_URL` in a local `.env` / `.env.local` file (never commit `.env` or API keys) so `Frontend/src/services/api.js` posts to `/api/analyze` and `/api/report`.
