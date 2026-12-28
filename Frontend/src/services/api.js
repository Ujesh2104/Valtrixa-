// Mock API service layer for Valtrixa.
// All endpoints return structured "Demo data" so a FastAPI backend can replace them cleanly later.
// No API keys are stored or used in the frontend.

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const DEMO_BADGE = 'Demo data';
const RENDER_WAKE_TIMEOUT_MS = 90000;

function getApiBaseUrl() {
  const raw = String(import.meta.env.VITE_API_URL || '').trim();
  if (!raw) return '';
  const withProto = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  return withProto.replace(/\/+$/, '');
}

export const CAROUSEL_SAMPLES = [
  {
    id: 'runner',
    title: 'Sprint Track',
    category: 'Sports',
    image: '/samples/runner.jpg',
    blurScore: 78,
    motionAngle: 12,
    motionType: 'Linear',
    motionLengthPx: 22,
    exposure: '1/30s',
    cameraShake: 'Panning',
    heatmapCenter: { x: 48, y: 46 },
  },
  {
    id: 'cyclist',
    title: 'Road Peloton',
    category: 'Cycling',
    image: '/samples/cyclist.jpg',
    blurScore: 81,
    motionAngle: 6,
    motionType: 'Panning',
    motionLengthPx: 26,
    exposure: '1/25s',
    cameraShake: 'Subject Motion',
    heatmapCenter: { x: 52, y: 48 },
  },
  {
    id: 'kingfisher',
    title: 'Kingfisher Flight',
    category: 'Wildlife',
    image: '/samples/kingfisher.jpg',
    blurScore: 84,
    motionAngle: 32,
    motionType: 'Linear',
    motionLengthPx: 28,
    exposure: '1/20s',
    cameraShake: 'Handheld',
    heatmapCenter: { x: 44, y: 50 },
  },
  {
    id: 'deer',
    title: 'Forest Roe Deer',
    category: 'Nature',
    image: '/samples/deer.jpg',
    blurScore: 72,
    motionAngle: 18,
    motionType: 'Radial',
    motionLengthPx: 18,
    exposure: '1/40s',
    cameraShake: 'Low-light Shake',
    heatmapCenter: { x: 46, y: 52 },
  },
  {
    id: 'street',
    title: 'Parisian Avenue',
    category: 'Street',
    image: '/samples/street.jpg',
    blurScore: 76,
    motionAngle: 14,
    motionType: 'Linear',
    motionLengthPx: 21,
    exposure: '1/15s',
    cameraShake: 'Handheld',
    heatmapCenter: { x: 50, y: 60 },
  },
];

/**
 * Analyze blur characteristics of an uploaded file or sample metadata.
 * Replace body with `fetch('/api/analyze', ...)` when FastAPI is connected.
 */
export async function analyzeBlur({ fileName = 'Uploaded photo', fileSize = 0 } = {}) {
  await sleep(650);

  if (!fileName) {
    throw new Error('Please choose an image to analyze.');
  }

  const seed = Array.from(fileName).reduce((acc, ch) => acc + ch.charCodeAt(0), fileSize % 97);
  const blurScore = 62 + (seed % 32); // 62 - 93
  const motionAngle = (seed * 7) % 180;
  const motionLengthPx = 14 + (seed % 22);
  const exposureOptions = ['1/15s', '1/20s', '1/25s', '1/30s'];
  const shakeOptions = ['Handheld', 'Panning', 'Low-light Shake', 'Subject Motion'];

  return {
    isDemo: true,
    label: DEMO_BADGE,
    fileName,
    blurScore,
    motionAngle,
    motionType: motionLengthPx > 24 ? 'Linear' : 'Panning',
    motionLengthPx,
    exposure: exposureOptions[seed % exposureOptions.length],
    cameraShake: shakeOptions[seed % shakeOptions.length],
    severitySeries: [18, 34, 58, 79, blurScore, Math.max(28, blurScore - 22), 24],
    vectorFlow: [
      { x: 12, y: 42 },
      { x: 28, y: 36 },
      { x: 48, y: 52 },
      { x: 70, y: 32 },
      { x: 88, y: 45 },
    ],
    heatmapZones: [
      { x: 42, y: 48, radius: 30, intensity: 0.85 },
      { x: 64, y: 38, radius: 22, intensity: 0.6 },
      { x: 28, y: 58, radius: 18, intensity: 0.45 },
    ],
  };
}

async function extractApiError(res, fallback) {
  try {
    const data = await res.json();
    if (typeof data?.error === 'string' && data.error.trim()) {
      return data.error.trim();
    }
    if (typeof data?.detail === 'string' && data.detail.trim()) {
      return data.detail.trim();
    }
  } catch {
    // ignore JSON parse failure
  }
  return fallback;
}

/**
 * Simulate or run directional motion blur addition via POST /api/blur.
 */
export async function addBlurImage(file, angle = 32, length = 24) {
  const base = getApiBaseUrl();
  if (base) {
    if (!file) {
      throw new Error('Please choose an image first.');
    }
    const clampedLength = Math.max(3, Math.min(60, Math.round(Number(length) || 24)));
    const clampedAngle = Math.max(0, Math.min(180, Number(angle) || 0));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), RENDER_WAKE_TIMEOUT_MS);
    try {
      const form = new FormData();
      form.append('image', file);
      form.append('angle', String(clampedAngle));
      form.append('length', String(clampedLength));

      const res = await fetch(`${base}/api/blur`, {
        method: 'POST',
        body: form,
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(
          await extractApiError(res, `Blur failed (${res.status}). Please try again.`)
        );
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      return {
        isDemo: false,
        label: '',
        mode: 'add-blur',
        progress: 100,
        appliedLength: clampedLength,
        appliedAngle: clampedAngle,
        url,
        blob,
        summary: `Applied ${clampedLength}px directional motion blur at ${clampedAngle}°.`,
      };
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new Error('Blur request timed out. Please try again.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  return processBlurOperation({ mode: 'add-blur', length, angle });
}

/**
 * Mock fallback blur/restore operation used only when VITE_API_URL is unset.
 */
export async function processBlurOperation({
  mode = 'restore',
  length = 24,
  angle = 32,
} = {}) {
  await sleep(800);

  return {
    isDemo: true,
    label: DEMO_BADGE,
    mode,
    progress: 84,
    appliedLength: length,
    appliedAngle: angle,
    confidence: mode === 'restore' ? 92 : 96,
    summary:
      mode === 'restore'
        ? `Estimated ${length}px kernel deconvolved along ${angle}° trajectory.`
        : `Simulated ${length}px directional motion blur at ${angle}°.`,
  };
}

/**
 * Restore a blurred photo via POST /api/restore (NAFNet) when VITE_API_URL is set,
 * or mock fallback when unset.
 */
export async function restoreImage(file, { length = 24, angle = 32 } = {}) {
  const base = getApiBaseUrl();
  if (base) {
    if (!file) {
      throw new Error('Please choose an image to restore.');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 185000);
    try {
      const form = new FormData();
      form.append('image', file);

      const res = await fetch(`${base}/api/restore`, {
        method: 'POST',
        body: form,
        signal: controller.signal,
      });

      if (!res.ok) {
        const statusFallbacks = {
          429: 'Restore quota exceeded. Please try again later.',
          502: 'Restore Space failed to process image.',
          503: 'Restore Space is currently asleep or offline.',
          504: 'Restore request timed out. Please try again.',
        };
        throw new Error(
          await extractApiError(
            res,
            statusFallbacks[res.status] || `Restore failed (${res.status}).`
          )
        );
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      return {
        isDemo: false,
        label: '',
        mode: 'restore',
        progress: 100,
        fileName: file.name || 'photo.png',
        url,
        blob,
        restoredLabel: 'Restored via NAFNet',
        summary: 'Motion blur restored cleanly.',
      };
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new Error('Restore request timed out after 180s. Please try again.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  const result = await processBlurOperation({ mode: 'restore', length, angle });
  return {
    ...result,
    fileName: file?.name || 'uploaded-photo.jpg',
    restoredLabel: 'Restored preview ready',
  };
}

function normalizeAssistantAnalysis(analysis) {
  if (!analysis || typeof analysis !== 'object') return null;
  const out = {};
  if (analysis.status !== undefined) out.status = analysis.status;
  if (analysis.score !== undefined || analysis.blurScore !== undefined) {
    out.score = analysis.score ?? analysis.blurScore;
  }
  if (analysis.angle !== undefined || analysis.motionAngle !== undefined) {
    out.angle = analysis.angle ?? analysis.motionAngle;
  }
  if (analysis.lengthPx !== undefined || analysis.motionLengthPx !== undefined) {
    out.lengthPx = analysis.lengthPx ?? analysis.motionLengthPx;
  }
  if (analysis.confidence !== undefined) out.confidence = analysis.confidence;
  if (analysis.blurType !== undefined || analysis.cameraShake !== undefined) {
    out.blurType = analysis.blurType ?? analysis.cameraShake;
  }
  if (analysis.verdict !== undefined) out.verdict = analysis.verdict;
  return Object.keys(out).length ? out : null;
}

/**
 * Send a chat message (+ optional history, photo File, and precomputed analysis)
 * to `${VITE_API_URL}/api/chat` when configured; otherwise return mock reply.
 */
export async function askAssistant(
  question,
  analysis,
  { history = [], image = null } = {}
) {
  const base = getApiBaseUrl();
  if (base) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), RENDER_WAKE_TIMEOUT_MS);
    try {
      const form = new FormData();
      form.append('message', String(question || '').trim());

      const cleanHistory = (Array.isArray(history) ? history : [])
        .filter(
          (m) =>
            m &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof (m.content ?? m.text) === 'string' &&
            (m.content ?? m.text).trim()
        )
        .slice(-10)
        .map((m) => ({
          role: m.role,
          content: String(m.content ?? m.text).trim(),
        }));
      if (cleanHistory.length > 0) {
        form.append('history', JSON.stringify(cleanHistory));
      }

      if (image instanceof Blob) {
        form.append('image', image, image.name || 'photo.jpg');
      }

      const normAnalysis = normalizeAssistantAnalysis(analysis);
      if (normAnalysis) {
        form.append('analysis', JSON.stringify(normAnalysis));
      }

      const res = await fetch(`${base}/api/chat`, {
        method: 'POST',
        body: form,
        signal: controller.signal,
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          data?.error || `Assistant error (${res.status}). Please try again.`
        );
      }

      const replyText = data?.reply || '';
      return {
        isDemo: Boolean(data?.isDemo),
        label: data?.isDemo ? DEMO_BADGE : 'Live AI',
        reply: replyText,
        answer: replyText,
        analysis: data?.analysis ?? null,
      };
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new Error('Assistant request timed out. Please try again.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  await sleep(500);
  const q = (question || '').trim().toLowerCase();

  const score = analysis?.score ?? analysis?.blurScore ?? 84;
  const angle = analysis?.angle ?? analysis?.motionAngle ?? 32;
  const length = analysis?.lengthPx ?? analysis?.motionLengthPx ?? 28;
  const blurType = analysis?.blurType ?? analysis?.cameraShake ?? 'handheld';
  const isSharp = analysis?.status === 'sharp';

  let answer = '';

  if (isSharp) {
    answer = `This photo looks already sharp (blur score ${score}/100, ~${length}px variance). No deblurring is needed unless you want to simulate artistic motion in Add blur mode.`;
  } else if (q.includes('why') || q.includes('blurry')) {
    answer = `Detected a ${length}px directional streak oriented at ${angle}° (${blurType}). During exposure, relative motion shifted edge pixels along that vector, reducing micro-contrast.`;
  } else if (q.includes('score') || q.includes('mean')) {
    const tier = score >= 80 ? 'high' : score >= 65 ? 'moderate-to-high' : 'mild';
    answer = `A Blur Score of ${score}/100 indicates ${tier} motion blur severity. Higher scores mean stronger directional smearing — ideal for directional deconvolution near ${angle}°.`;
  } else if (q.includes('panning')) {
    answer = `Panning blur preserves subject velocity while streaking the background along ${angle}°. Switch to Restore with kernel length ~${length}px to crisp up edges without oversharpening.`;
  } else {
    answer = `For this frame (${score}/100 blur score, ${length}px at ${angle}°), Valtrixa estimates a ${blurType} blur profile. Toggle the heatmap and vector arrows in Analyzer to inspect the blurred regions before running Restore.`;
  }

  return {
    isDemo: true,
    label: DEMO_BADGE,
    reply: answer,
    answer,
  };
}

function buildMockHeatmapAndVectors(seed, status, angle) {
  const cols = 12;
  const rows = 8;

  if (status === 'sharp') {
    return {
      heatmap: {
        cols,
        rows,
        values: Array.from({ length: cols * rows }, (_, idx) =>
          Number((0.04 + ((seed + idx * 7) % 8) * 0.01).toFixed(2))
        ),
      },
      vectors: [
        { x: 0.35, y: 0.45, angle, magnitude: 0.14 },
        { x: 0.62, y: 0.52, angle: (angle + 12) % 180, magnitude: 0.12 },
      ],
    };
  }

  // Two distinct focal clusters seeded per photo so heatmap & arrows vary authentically
  const cx1 = 0.28 + ((seed % 45) / 100);
  const cy1 = 0.3 + (((seed * 3) % 40) / 100);
  const cx2 = 0.32 + (((seed * 7) % 42) / 100);
  const cy2 = 0.34 + (((seed * 5) % 36) / 100);

  const values = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const nx = (c + 0.5) / cols;
      const ny = (r + 0.5) / rows;
      const d1 = Math.hypot((nx - cx1) * 1.15, ny - cy1);
      const d2 = Math.hypot((nx - cx2) * 1.2, ny - cy2);
      const glow1 = Math.max(0, 1 - d1 / 0.42);
      const glow2 = Math.max(0, 0.8 - d2 / 0.38);
      const v = Math.min(1, Math.max(0.06, Math.max(glow1, glow2)));
      values.push(Number(v.toFixed(2)));
    }
  }

  const vectors = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const val = values[r * cols + c];
      if (val >= 0.38 && (r + c + seed) % 2 === 0) {
        const jitter = ((r * 13 + c * 7 + seed) % 15) - 7;
        vectors.push({
          x: Number(((c + 0.5) / cols).toFixed(2)),
          y: Number(((r + 0.5) / rows).toFixed(2)),
          angle: Math.max(0, Math.min(180, angle + jitter)),
          magnitude: Number(Math.min(1, Math.max(0.25, val)).toFixed(2)),
        });
      }
    }
  }

  return { heatmap: { cols, rows, values }, vectors };
}

/**
 * Single analysis endpoint for The Darkroom.
 * Posts the uploaded file as "image" to `${VITE_API_URL}/api/analyze` when configured;
 * otherwise returns structured mock data in the exact backend schema.
 */
export async function analyzePhoto(file) {
  if (!file) {
    throw new Error('Please choose an image to analyze.');
  }

  const base = getApiBaseUrl();
  if (base) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), RENDER_WAKE_TIMEOUT_MS);
    try {
      const form = new FormData();
      form.append('image', file);

      const res = await fetch(`${base}/api/analyze`, {
        method: 'POST',
        body: form,
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(
          await extractApiError(
            res,
            `Server error (${res.status}). Could not analyze photo.`
          )
        );
      }

      const data = await res.json();
      return {
        ...data,
        isDemo: Boolean(data.isDemo),
      };
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new Error('Analysis timed out. Please try again.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  await sleep(950);

  const name = file.name || 'photo.jpg';
  const size = file.size || 0;
  const lower = name.toLowerCase();

  if (lower.includes('timeout')) {
    throw new Error('Analysis timed out. Please try again.');
  }
  if (lower.includes('error')) {
    throw new Error('Server error while analyzing image. Please retry.');
  }

  const samplePreset = CAROUSEL_SAMPLES.find(
    (s) => lower.includes(s.id) || lower === s.title.toLowerCase()
  );

  const seed = Array.from(name).reduce(
    (acc, ch) => acc + ch.charCodeAt(0) * 3,
    size % 131
  );

  const isSharp = lower.includes('sharp') || (!samplePreset && seed % 11 === 0);
  const status = isSharp ? 'sharp' : 'blurred';

  const blurTypes = ['linear', 'panning', 'shake'];
  const blurType = samplePreset
    ? samplePreset.motionType.toLowerCase().includes('pan')
      ? 'panning'
      : samplePreset.cameraShake.toLowerCase().includes('shake')
      ? 'shake'
      : 'linear'
    : blurTypes[seed % blurTypes.length];

  const score = isSharp
    ? 8 + (seed % 9)
    : samplePreset
    ? samplePreset.blurScore
    : 58 + (seed % 34);
  const angle = isSharp
    ? 0
    : samplePreset
    ? samplePreset.motionAngle
    : (seed * 7) % 180;
  const lengthPx = isSharp
    ? 2
    : samplePreset
    ? samplePreset.motionLengthPx
    : 14 + (seed % 24);
  const confidence = isSharp
    ? 0.96
    : Number((0.84 + ((seed % 13) / 100)).toFixed(2));

  const { heatmap, vectors } = buildMockHeatmapAndVectors(seed, status, angle);

  const verdict = isSharp
    ? 'Photo is already sharp — negligible motion blur detected.'
    : blurType === 'panning'
    ? `Moderate-to-strong panning streak at ${angle}° (~${lengthPx}px) across tracking regions; ideal for directional recovery.`
    : blurType === 'shake'
    ? `Multi-axis handheld shake (~${lengthPx}px around ${angle}°) softened fine contrast across the frame.`
    : `Clear linear motion blur oriented at ${angle}° (~${lengthPx}px travel); edges perpendicular to the blur remain sharp.`;

  const restoredUrl =
    !isSharp && samplePreset ? samplePreset.image : isSharp && samplePreset ? samplePreset.image : '';

  return {
    id: `ana-${Date.now()}-${seed % 1000}`,
    status,
    score,
    angle,
    lengthPx,
    confidence,
    blurType,
    heatmap,
    vectors,
    restoredUrl,
    verdict,
    isDemo: true,
  };
}

export async function downloadReportPdf(photo, analysis) {
  const base = getApiBaseUrl();
  if (!base) throw new Error("PDF download needs the backend (coming soon).");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RENDER_WAKE_TIMEOUT_MS);
  try {
    const fileOrBlob =
      photo?.file instanceof Blob
        ? photo.file
        : await (await fetch(photo.src || photo.url)).blob();
    const form = new FormData();
    form.append("image", fileOrBlob, photo?.name || "photo.jpg");
    form.append("analysis", JSON.stringify(analysis));

    const res = await fetch(`${base}/api/report`, {
      method: "POST",
      body: form,
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(
        await extractApiError(res, "Could not create the PDF. Try again.")
      );
    }

    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = "valtrixa-report.pdf";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new Error("PDF export timed out. Please try again.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
