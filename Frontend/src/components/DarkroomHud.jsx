import { motion, useReducedMotion } from 'framer-motion';
import CountUpText from './CountUpText';

const SPRING = { type: 'spring', stiffness: 120, damping: 24, mass: 0.9 };

export default function DarkroomHud({
  analysis,
  isProcessing,
  processResult,
  restoreMode,
}) {
  const reduce = useReducedMotion();
  if (!analysis) return null;

  const score = Math.max(0, Math.min(100, analysis.score ?? 0));
  const angle = analysis.angle ?? 0;
  const blurType = analysis.blurType || 'linear';
  const isSharp = analysis.status === 'sharp';
  const segmentsFilled = isSharp
    ? Math.max(1, Math.round(score / 10))
    : Math.max(1, Math.min(10, Math.round(score / 10)));
  const confidencePct = Math.round((analysis.confidence ?? 0.92) * 100);

  const statusText = isProcessing
    ? restoreMode === 'add-blur'
      ? 'Applying blur...'
      : 'Developing...'
    : processResult
    ? processResult.mode === 'add-blur'
      ? 'Blur added'
      : 'Restored'
    : isSharp
    ? 'Already sharp'
    : 'Blur detected';

  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING, delay: reduce ? 0 : 0.06 }}
      aria-label="Camera motion HUD"
      className="grid shrink-0 grid-cols-2 gap-2.5 rounded-2xl border border-white/10 bg-[#111114] px-4 py-2.5 sm:grid-cols-4 sm:gap-4"
    >
      {/* 1. Blur status */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-zinc-400">
            Blur status
          </p>
          <p className="mt-0.5 text-xs sm:text-sm font-semibold text-white">
            {statusText}
          </p>
        </div>
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${
            isSharp
              ? 'bg-emerald-400'
              : processResult
              ? 'bg-[#EC4899]'
              : isProcessing
              ? 'bg-[#7C3AED]'
              : 'bg-zinc-300'
          }`}
        />
      </div>

      {/* 2. Direction with swinging needle */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-zinc-400">
            Direction
          </p>
          <p className="mt-0.5 text-xs sm:text-sm font-semibold capitalize text-white">
            <CountUpText value={`${angle}°`} /> · {blurType}
          </p>
        </div>
        <div
          aria-hidden="true"
          className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#0A0A0A]"
        >
          <motion.div
            initial={false}
            animate={{ rotate: -angle }}
            transition={reduce ? { duration: 0.15 } : SPRING}
            className="flex h-full w-full items-center justify-center"
          >
            <div className="h-[2px] w-5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899]" />
            <span className="-ml-1 h-1.5 w-1.5 rounded-full bg-[#EC4899]" />
          </motion.div>
        </div>
      </div>

      {/* 3. Severity segmented meter (lights segments one by one) */}
      <div className="flex flex-col justify-center sm:border-r sm:border-white/10 sm:pr-4">
        <div className="flex items-center justify-between text-[10px]">
          <span className="uppercase tracking-wider text-zinc-400">Severity</span>
          <span className="font-semibold text-white">
            <CountUpText value={`${score}/100`} />
          </span>
        </div>
        <div
          aria-label={`Blur severity ${score} out of 100`}
          className="mt-1.5 grid grid-cols-10 gap-1"
        >
          {Array.from({ length: 10 }, (_, idx) => {
            const lit = idx < segmentsFilled;
            return (
              <motion.span
                key={`${analysis.id}-${idx}`}
                initial={reduce ? { opacity: lit ? 1 : 0.2 } : { opacity: 0.15, scaleY: 0.6 }}
                animate={{
                  opacity: lit ? 1 : 0.2,
                  scaleY: lit ? 1 : 0.7,
                }}
                transition={{ ...SPRING, delay: reduce ? 0 : idx * 0.04 }}
                className={`h-2 rounded-sm ${
                  lit
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#EC4899]'
                    : 'bg-white/25'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* 4. Confidence */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-zinc-400">
            Confidence
          </p>
          <p className="mt-0.5 text-xs sm:text-sm font-semibold text-white">
            <CountUpText value={`${confidencePct}%`} />
          </p>
        </div>
        {analysis.isDemo && (
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-zinc-300">
            Demo result
          </span>
        )}
      </div>
    </motion.div>
  );
}
