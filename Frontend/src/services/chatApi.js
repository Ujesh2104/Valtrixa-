// Mock AI chat service for Valtrixa Assistant.
// Keep SYSTEM_PROMPT here for the backend LLM integration; never store API keys in the frontend.

export const SYSTEM_PROMPT =
  'You help photographers prevent, analyse and restore motion blur. Cover shutter speed, stabilisation, panning and camera settings. Politely decline unrelated questions.';

export const DEMO_REPLY_LABEL = 'Demo reply';

const IN_SCOPE_KEYWORDS = [
  'blur',
  'blurry',
  'blurred',
  'motion',
  'shutter',
  'speed',
  'stabilis',
  'stabiliz',
  'ibis',
  'ois',
  'vr',
  'panning',
  'pan',
  'camera',
  'lens',
  'focal',
  'iso',
  'aperture',
  'tripod',
  'monopod',
  'handheld',
  'shake',
  'focus',
  'sharp',
  'sharpness',
  'deblur',
  'restore',
  'restoration',
  'analy',
  'photo',
  'picture',
  'image',
  'shot',
  'exposure',
  'burst',
  'tracking',
  'autofocus',
  'gimbal',
];

/**
 * Send conversation history and optional photo analysis/restoration summary.
 * Replace body with `fetch('/api/chat', ...)` using SYSTEM_PROMPT when connecting a backend.
 */
export async function sendMessage(history = [], photo = null) {
  await new Promise((resolve) => setTimeout(resolve, 1000));

  const lastUserMsg = [...history].reverse().find((m) => m.role === 'user');
  const raw = (lastUserMsg?.text || '').trim();
  const q = raw.toLowerCase();

  if (photo && !raw) {
    return {
      isDemo: true,
      label: DEMO_REPLY_LABEL,
      reply: `I analyzed "${photo.fileName}" (${photo.blurScore}/100 ${photo.blurType?.toLowerCase()}, ${photo.directionDeg}° · ${photo.lengthPx}px) and generated a restored preview. You can inspect the regional breakdown in Analyzer or refine it in Restore.`,
    };
  }

  const isInScope =
    Boolean(photo) || IN_SCOPE_KEYWORDS.some((kw) => q.includes(kw));

  if (!isInScope) {
    return {
      isDemo: true,
      label: DEMO_REPLY_LABEL,
      reply:
        "I'm focused specifically on helping photographers prevent, analyse, and restore motion blur. Feel free to ask about shutter speed, stabilisation, panning technique, camera settings, or attach a blurred photo to inspect.",
    };
  }

  let reply = '';

  if (photo) {
    reply = `For "${photo.fileName}", Valtrixa detected ${photo.blurScore}/100 severity (${photo.lengthPx}px along ${photo.directionDeg}°). To fix shots like this, run Restore to deconvolve that vector—or next time raise your shutter speed toward 1/250s+ and brace your stance.`;
  } else if (q.includes('prevent') && q.includes('blur')) {
    reply =
      'To prevent motion blur: 1) Match shutter speed to subject speed (1/250s+ for walkers/cyclists, 1/1000s+ for sports), 2) Follow the reciprocal rule handheld (at least 1 / (2 × focal length)), 3) Turn on lens/in-body stabilisation (OIS/IBIS), and 4) Gently squeeze the shutter or use a 2s timer / tripod in dim light.';
  } else if (q.includes('shutter')) {
    reply =
      'Quick shutter speed guide: Stationary handheld subjects need ~1/(2× focal length) (e.g. 1/100s on a 50mm lens); walking people need 1/250s; running or cycling needs 1/500s–1/1000s; fast birds or sports need 1/1600s+. If light is low, raise ISO before dropping shutter speed.';
  } else if (q.includes('fix') || q.includes('restore')) {
    reply =
      'Attach your blurred photo below or open the Restore dashboard. Valtrixa estimates the motion blur direction and streak length first, then applies directional restoration to bring edges back into focus without losing natural grain.';
  } else if (q.includes('analy')) {
    reply =
      'Attach a JPG, PNG, or WEBP photo (up to 10MB) right below using the paperclip button! I will measure blur severity, motion angle, streak length, and give you direct shortcuts to open it in Analyzer or Restore.';
  } else if (q.includes('pan')) {
    reply =
      'For clean panning shots, start at 1/60s–1/125s, switch AF to continuous tracking (AI Servo / AF-C), keep your elbows tucked, and rotate from your hips to match the subject’s speed smoothly through and past the shutter click.';
  } else if (q.includes('stabilis') || q.includes('stabiliz')) {
    reply =
      'Optical (OIS) and in-body (IBIS) stabilisation compensate for handheld shake—great for slow shutter speeds on still scenes—but they cannot freeze moving subjects. Switch IS to Mode 2 (if available) when panning so horizontal tracking stays smooth.';
  } else {
    reply =
      'Higher shutter speed freezes motion best, stabilisation counters camera shake on static subjects, and directional restoration in Valtrixa can recover mild-to-moderate streaks. Attach a photo below if you want a full blur check.';
  }

  return {
    isDemo: true,
    label: DEMO_REPLY_LABEL,
    reply,
  };
}
