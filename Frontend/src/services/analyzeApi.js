// Mock analysis service for Valtrixa Analyzer.
// Returns structured "Demo result" metrics after a 2-second delay so a real AI backend can replace it cleanly later.

export const ANALYZE_DEMO_LABEL = 'Demo result';

/**
 * Analyze an uploaded File object for motion blur direction, severity, regions, and capture tips.
 * Replace body with `fetch('/api/analyze', ...)` when connecting a FastAPI backend.
 */
export async function analyzeImage(file) {
  await new Promise((resolve) => setTimeout(resolve, 2000));

  if (!file) {
    throw new Error('Please upload an image to analyze.');
  }

  const name = file.name || 'uploaded-photo.jpg';
  const size = file.size || 0;
  const seed = Array.from(name).reduce((acc, ch) => acc + ch.charCodeAt(0), size % 101);

  const blurScore = 54 + (seed % 38); // 54 - 91
  const directionDeg = (seed * 11) % 360;
  const lengthPx = 12 + (seed % 24);
  const confidence = 86 + (seed % 11); // 86 - 96

  const blurTypes = [
    'Linear motion blur',
    'Panning motion blur',
    'Handheld camera shake',
  ];
  const blurType = blurTypes[seed % blurTypes.length];

  const isCameraShake = seed % 2 === 0;
  const likelyCause = isCameraShake
    ? {
        primary: 'Camera shake',
        detail:
          'Frame-wide directional streaking indicates slight hand movement while the shutter was open.',
      }
    : {
        primary: 'Subject movement',
        detail:
          'Primary foreground edges show directional smearing relative to a steadier background plane.',
      };

  const clampPct = (v) => Math.max(15, Math.min(95, v));
  const regions = [
    { label: 'Center subject', sharpness: clampPct(100 - blurScore + 12) },
    { label: 'Foreground edges', sharpness: clampPct(100 - blurScore + 4) },
    { label: 'Midground detail', sharpness: clampPct(100 - blurScore + 18) },
    { label: 'Background corners', sharpness: clampPct(100 - blurScore - 6) },
  ];

  return {
    isDemo: true,
    label: ANALYZE_DEMO_LABEL,
    fileName: name,
    blurScore,
    blurType,
    directionDeg,
    lengthPx,
    confidence,
    summary: `This photo shows a ${blurScore}/100 ${blurType.toLowerCase()} measuring about ${lengthPx}px along a ${directionDeg}° trajectory. Edge contrast drops along that vector while perpendicular details remain partially intact.`,
    likelyCause,
    regions,
    howToFix: `Run Valtrixa Restore with directional deconvolution aligned near ${directionDeg}° and a ${lengthPx}px kernel estimate to collapse smeared highlights back onto crisp subject edges.`,
    howToAvoidNextTime: {
      shutterSpeed:
        'Use a faster shutter speed (at least 1/250s for moving subjects, or 1/(2 × focal length) handheld) to freeze pixel travel.',
      stabilisation:
        'Enable lens or in-body optical stabilisation (OIS/IBIS), tuck elbows close, or brace against a solid surface before pressing the shutter.',
      panning:
        'Match the subject’s horizontal speed smoothly before and through exposure at 1/60s–1/125s so the subject stays sharp while only the background streaks.',
    },
  };
}
