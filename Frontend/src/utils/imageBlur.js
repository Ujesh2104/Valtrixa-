/**
 * Client-side canvas utilities for directional motion blur simulation
 * and sharpening preview, enabling real image downloads in demo mode.
 */

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image for processing.'));
    img.src = src;
  });
}

function drawDemoWatermark(ctx, width, height, label) {
  if (!label) return;
  const fontSize = Math.max(12, Math.round(Math.min(width, height) * 0.022));
  ctx.save();
  ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  const padX = Math.round(fontSize * 0.85);
  const boxH = Math.round(fontSize * 1.8);
  const textW = Math.ceil(ctx.measureText(label).width);
  const boxW = textW + padX * 2;
  const x = width - boxW - Math.round(fontSize * 0.9);
  const y = height - boxH - Math.round(fontSize * 0.9);

  ctx.fillStyle = 'rgba(10, 10, 10, 0.78)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, boxH / 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + padX, y + boxH / 2);
  ctx.restore();
}

/**
 * Generates a directional motion-blurred data URL via multi-pass offset blending.
 */
export async function renderDirectionalBlurDataUrl(
  src,
  lengthPx = 24,
  angleDeg = 32,
  watermarkText = ''
) {
  const img = await loadImage(src);
  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;

  const rad = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const steps = Math.max(5, Math.min(19, Math.round(lengthPx / 2.2)));
  const half = (steps - 1) / 2;

  ctx.clearRect(0, 0, width, height);
  ctx.globalAlpha = 1 / steps;

  for (let i = 0; i < steps; i += 1) {
    const offset = ((i - half) / Math.max(1, half)) * (lengthPx * 0.55);
    ctx.drawImage(img, dx * offset, dy * offset, width, height);
  }

  ctx.globalAlpha = 1;
  drawDemoWatermark(ctx, width, height, watermarkText);
  return canvas.toDataURL('image/png');
}

/**
 * Generates a subtly enhanced/sharpened restored data URL for download.
 */
export async function renderRestoredDataUrl(src, watermarkText = '') {
  const img = await loadImage(src);
  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;

  ctx.filter = 'contrast(1.06) saturate(1.04)';
  ctx.drawImage(img, 0, 0, width, height);
  ctx.filter = 'none';
  drawDemoWatermark(ctx, width, height, watermarkText);
  return canvas.toDataURL('image/png');
}
