import { useEffect } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { SOFT_SPRING } from '../lib/motion';
import { CAROUSEL_SAMPLES } from '../services/api';
const BLADE_COUNT = 7;
const LENS_R = 96;

const SAMPLE_IDS = ['kingfisher', 'cyclist', 'runner'];
const SAMPLE_CHOICES = SAMPLE_IDS.map((id) =>
  CAROUSEL_SAMPLES.find((s) => s.id === id)
).filter(Boolean);

function buildIrisBladePath(index, openAmount) {
  const r = 10 + openAmount * 58;
  const twist = (1 - openAmount) * 0.85;
  const vertex = (k) => {
    const angle = twist + (k * 2 * Math.PI) / BLADE_COUNT;
    return [r * Math.cos(angle), r * Math.sin(angle)];
  };
  const edge = (k) => {
    const v = vertex(k);
    const prev = vertex((k - 1 + BLADE_COUNT) % BLADE_COUNT);
    const len = Math.hypot(v[0] - prev[0], v[1] - prev[1]) || 1;
    const ux = (v[0] - prev[0]) / len;
    const uy = (v[1] - prev[1]) / len;
    const b = v[0] * ux + v[1] * uy;
    const t = -b + Math.sqrt(Math.max(0, b * b - r * r + LENS_R * LENS_R));
    return [v[0] + ux * t, v[1] + uy * t];
  };
  const v0 = vertex(index);
  const v1 = vertex((index + 1) % BLADE_COUNT);
  const e0 = edge(index);
  const e1 = edge((index + 1) % BLADE_COUNT);
  return `M ${v0[0].toFixed(2)} ${v0[1].toFixed(2)} L ${e0[0].toFixed(2)} ${e0[1].toFixed(2)} A ${LENS_R} ${LENS_R} 0 0 1 ${e1[0].toFixed(2)} ${e1[1].toFixed(2)} L ${v1[0].toFixed(2)} ${v1[1].toFixed(2)} Z`;
}

function IrisBlade({ index, openSpring }) {
  const d = useTransform(openSpring, (val) => buildIrisBladePath(index, val));
  return (
    <motion.path
      d={d}
      fill="url(#darkroomBladeGrad)"
      stroke="rgba(255,255,255,0.22)"
      strokeWidth="0.8"
    />
  );
}

function CameraLensSvg({ isOpen, reduce }) {
  const target = useMotionValue(isOpen ? 0.88 : 0.28);
  const openSpring = useSpring(target, SOFT_SPRING);

  useEffect(() => {
    target.set(isOpen ? 0.88 : 0.28);
  }, [isOpen, target]);

  return (
    <svg
      viewBox="-110 -110 220 220"
      aria-hidden="true"
      className="h-28 w-28 sm:h-36 sm:w-36 select-none shrink-0"
    >
      <defs>
        <linearGradient id="darkroomBladeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1b1b21" />
          <stop offset="100%" stopColor="#0d0d10" />
        </linearGradient>
        <linearGradient id="darkroomRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
        <clipPath id="darkroomLensClip">
          <circle cx="0" cy="0" r={LENS_R} />
        </clipPath>
      </defs>

      <circle
        cx="0"
        cy="0"
        r="105"
        fill="#0d0d10"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1.2"
      />
      <circle
        cx="0"
        cy="0"
        r="100"
        fill="none"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="3"
        strokeDasharray="2 6"
      />

      <g clipPath="url(#darkroomLensClip)">
        <circle cx="0" cy="0" r={LENS_R} fill="#07070a" />
        <circle
          cx="0"
          cy="0"
          r="56"
          fill="none"
          stroke="url(#darkroomRingGrad)"
          strokeOpacity={isOpen ? 0.55 : 0.22}
          strokeWidth="1.5"
        />
        <ellipse
          cx="-24"
          cy="-26"
          rx="22"
          ry="11"
          fill="rgba(255,255,255,0.06)"
          transform="rotate(-32 -24 -26)"
        />
        {reduce
          ? Array.from({ length: BLADE_COUNT }, (_, i) => (
              <path
                key={i}
                d={buildIrisBladePath(i, isOpen ? 0.88 : 0.28)}
                fill="url(#darkroomBladeGrad)"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="0.8"
              />
            ))
          : Array.from({ length: BLADE_COUNT }, (_, i) => (
              <IrisBlade key={i} index={i} openSpring={openSpring} />
            ))}
      </g>

      <circle
        cx="0"
        cy="0"
        r={LENS_R}
        fill="none"
        stroke={isOpen ? 'url(#darkroomRingGrad)' : 'rgba(255,255,255,0.18)'}
        strokeWidth={isOpen ? '2' : '1.2'}
      />
    </svg>
  );
}

export default function DarkroomLens({
  restoreMode,
  onRestoreModeChange,
  isDragOver,
  onPickFile,
  onSelectSample,
  uploadError,
}) {
  const reduce = useReducedMotion();

  return (
    <div className="flex w-full max-w-xl flex-col items-center text-center">
      {/* Mode toggle above the lens */}
      <div
        role="group"
        aria-label="Choose mode before uploading"
        className="mb-4 inline-flex rounded-full border border-white/10 bg-[#0A0A0A] p-1"
      >
        {[
          { id: 'restore', label: 'Restore a blurred photo' },
          { id: 'add-blur', label: 'Add motion blur' },
        ].map((opt) => {
          const active = restoreMode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onRestoreModeChange(opt.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Click / Enter drop lens trigger */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Drop a blurry photo or press Enter to open file picker"
        onClick={onPickFile}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onPickFile();
          }
        }}
        className="flex flex-col items-center rounded-2xl px-4 py-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EC4899]"
      >
        <CameraLensSvg isOpen={isDragOver} reduce={reduce} />

        <h2 className="mt-3 font-serif text-3xl sm:text-4xl tracking-tight text-white">
          Drop a blurry photo
        </h2>
        <p className="mt-1.5 max-w-md text-xs sm:text-sm text-zinc-400">
          We&apos;ll find the motion blur and bring the moment back.
        </p>
        <p className="mt-1 text-[11px] text-zinc-500">
          Click or press Enter · JPG, PNG, WebP up to 10 MB
        </p>
      </div>

      {uploadError && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-200"
        >
          {uploadError}
        </p>
      )}

      {/* Three quick sample photos */}
      <div className="mt-4 w-full">
        <p className="text-xs font-medium text-zinc-400">No photo? Try one</p>
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2.5">
          {SAMPLE_CHOICES.map((sample) => (
            <motion.button
              key={sample.id}
              type="button"
              whileTap={reduce ? undefined : { scale: 0.97 }}
              transition={SOFT_SPRING}
              onClick={() => onSelectSample(sample)}
              className="group flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#0A0A0A] p-1.5 pr-3 text-left transition-colors hover:border-[#EC4899]/50 hover:bg-white/[0.04] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EC4899]"
            >
              <img
                src={sample.image}
                alt={sample.title}
                width={1344}
                height={756}
                loading="lazy"
                decoding="async"
                className="h-9 w-12 rounded-lg object-cover"
              />
              <div>
                <p className="text-xs font-medium text-white group-hover:text-pink-200">
                  {sample.title}
                </p>
                <p className="text-[10px] text-zinc-500">{sample.blurScore}/100 blur</p>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Small steps indicator */}
      <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.22em] text-zinc-500">
        Upload → Analyze → Restore
      </p>
    </div>
  );
}
