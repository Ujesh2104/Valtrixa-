import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { CAROUSEL_SAMPLES, DEMO_BADGE } from '../services/api';
import SplitCompare from './SplitCompare';

const SPRING_TRANSITION = {
  type: 'spring',
  stiffness: 120,
  damping: 24,
  mass: 0.9,
};

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

function getCyclicOffset(index, activeIndex, total) {
  let diff = (index - activeIndex) % total;
  if (diff > Math.floor(total / 2)) diff -= total;
  if (diff < -Math.floor(total / 2)) diff += total;
  return diff;
}

export default function PhotoCarousel({ activeSampleId, onSelectSample }) {
  const prefersReducedMotion = useReducedMotion();
  const initialIdx = Math.max(
    0,
    CAROUSEL_SAMPLES.findIndex((s) => s.id === (activeSampleId || 'kingfisher'))
  );
  const [activeIdx, setActiveIdx] = useState(initialIdx);
  const [paused, setPaused] = useState(false);
  const [isDraggingDivider, setIsDraggingDivider] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Sync outward when active slide changes
  useEffect(() => {
    const current = CAROUSEL_SAMPLES[activeIdx];
    if (current && onSelectSample) {
      onSelectSample(current);
    }
  }, [activeIdx]);

  // Endless auto-slide unless hovered, dragging divider, or reduced motion
  useEffect(() => {
    if (prefersReducedMotion || paused || isDraggingDivider) return undefined;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % CAROUSEL_SAMPLES.length);
    }, 4800);
    return () => window.clearInterval(id);
  }, [prefersReducedMotion, paused, isDraggingDivider]);

  const isPhone = viewportWidth < 640;
  const isTablet = viewportWidth >= 640 && viewportWidth < 1024;
  const xStep = isPhone ? 230 : isTablet ? 310 : 395;

  const stepBy = (delta) => {
    setActiveIdx((prev) => (prev + delta + CAROUSEL_SAMPLES.length) % CAROUSEL_SAMPLES.length);
  };

  return (
    <section
      id="demo"
      aria-label="Motion blur showcase carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative z-20 mx-auto w-full max-w-[1440px] px-2 pt-2 pb-12 sm:px-6 sm:pb-16"
    >
      {/* Carousel Stage */}
      <div className="relative flex h-[270px] sm:h-[340px] lg:h-[370px] items-center justify-center overflow-x-clip">
        {CAROUSEL_SAMPLES.map((item, idx) => {
          const offset = getCyclicOffset(idx, activeIdx, CAROUSEL_SAMPLES.length);
          const isCenter = offset === 0;
          const absOffset = Math.abs(offset);

          const scale = isCenter ? 1 : absOffset === 1 ? (isPhone ? 0.78 : 0.8) : 0.68;
          const opacity = isCenter ? 1 : absOffset === 1 ? (isPhone ? 0.45 : 0.72) : isPhone ? 0 : 0.42;
          const x = offset * xStep + (offset > 0 ? (isCenter ? 0 : 28) : offset < 0 ? -28 : 0);
          const zIndex = isCenter ? 30 : 20 - absOffset * 5;

          const cardWidthClass = isCenter
            ? 'w-[86vw] max-w-[530px] sm:w-[460px] lg:w-[530px]'
            : 'w-[72vw] max-w-[340px] sm:w-[300px] lg:w-[340px]';

          return (
            <motion.div
              key={item.id}
              initial={false}
              animate={{
                x,
                scale,
                opacity,
                y: isCenter ? 0 : 8,
              }}
              transition={prefersReducedMotion ? { duration: 0.15 } : SPRING_TRANSITION}
              style={{ zIndex }}
              onClick={() => {
                if (!isCenter) setActiveIdx(idx);
              }}
              className={`absolute ${cardWidthClass} aspect-[16/10] ${
                isCenter ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              {/* Gentle vertical float on center card */}
              <motion.div
                animate={
                  isCenter && !prefersReducedMotion && !isDraggingDivider
                    ? { y: [0, -5, 0] }
                    : { y: 0 }
                }
                transition={{
                  duration: 5.5,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className={`relative h-full w-full rounded-2xl sm:rounded-3xl border transition-shadow duration-500 ${
                  isCenter
                    ? 'border-white/25 shadow-[0_0_55px_rgba(124,58,237,0.34),0_0_100px_rgba(236,72,153,0.18)]'
                    : 'border-white/10 shadow-[0_18px_40px_rgba(0,0,0,0.65)]'
                }`}
              >
                <SplitCompare
                  afterSrc={item.image}
                  alt={`${item.title} blur restoration comparison`}
                  initialPosition={isCenter ? 48 : 50}
                  blurPx={Math.max(3.5, item.motionLengthPx / 5)}
                  blurAngle={item.motionAngle}
                  showLabels={isCenter}
                  className="h-full w-full rounded-2xl sm:rounded-3xl"
                  onDragStart={() => setIsDraggingDivider(true)}
                  onDragEnd={() => setIsDraggingDivider(false)}
                />

                {/* Center card overlays: vector flow lines + Blur score + Motion direction */}
                {isCenter && (
                  <>
                    {/* Subtle trajectory vector overlays matching mockup */}
                    <svg
                      viewBox="0 0 530 330"
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full opacity-65"
                    >
                      <g stroke="rgba(255,255,255,0.5)" strokeWidth="1.2" fill="none">
                        <line x1="36" y1="224" x2="88" y2="224" />
                        <polyline points="82,220 89,224 82,228" />
                        <line x1="32" y1="238" x2="78" y2="238" />
                        <polyline points="72,234 79,238 72,242" />
                        <line x1="42" y1="252" x2="94" y2="252" />
                        <polyline points="88,248 95,252 88,256" />
                      </g>

                      <g stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" fill="none">
                        <line x1="368" y1="158" x2="432" y2="158" />
                        <line x1="400" y1="126" x2="400" y2="190" />
                        <line x1="400" y1="158" x2="436" y2="132" stroke="#EC4899" strokeWidth="1.8" />
                        <polyline points="428,131 437,131 434,140" stroke="#EC4899" strokeWidth="1.8" />
                      </g>
                    </svg>

                    {/* Top-right Blur score badge */}
                    <motion.div
                      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
                      className="pointer-events-none absolute right-3 top-3 sm:right-4 sm:top-4 flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#121216]/80 px-3 py-2 backdrop-blur-xl shadow-lg"
                    >
                      <div className="relative flex h-9 w-9 items-center justify-center">
                        <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90">
                          <circle
                            cx="18"
                            cy="18"
                            r="14"
                            fill="none"
                            stroke="rgba(255,255,255,0.12)"
                            strokeWidth="3.2"
                          />
                          <circle
                            cx="18"
                            cy="18"
                            r="14"
                            fill="none"
                            stroke="url(#blurScoreGrad)"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                            strokeDasharray={`${(item.blurScore / 100) * 88} 88`}
                          />
                          <defs>
                            <linearGradient id="blurScoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#7C3AED" />
                              <stop offset="100%" stopColor="#EC4899" />
                            </linearGradient>
                          </defs>
                        </svg>
                      </div>
                      <div className="text-left leading-tight">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-medium text-zinc-400">
                            Blur score:
                          </span>
                          <span className="rounded bg-white/10 px-1 py-0.5 text-[9px] font-medium text-zinc-300">
                            {DEMO_BADGE}
                          </span>
                        </div>
                        <div className="text-sm sm:text-base font-bold text-white">
                          {item.blurScore}%
                        </div>
                      </div>
                    </motion.div>

                    {/* Bottom-right Motion direction badge */}
                    <motion.div
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
                      className="pointer-events-none absolute bottom-3 right-3 sm:bottom-4 sm:right-4 flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#121216]/80 px-3 py-2 backdrop-blur-xl shadow-lg"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-white">
                        <ArrowUpRight
                          className="h-4 w-4"
                          style={{ transform: `rotate(${45 - item.motionAngle}deg)` }}
                        />
                      </span>
                      <div className="text-left leading-tight">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-medium text-zinc-400">
                            Motion direction:
                          </span>
                          <span className="rounded bg-white/10 px-1 py-0.5 text-[9px] font-medium text-zinc-300">
                            {DEMO_BADGE}
                          </span>
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-white">
                          {item.motionAngle}° / {item.motionType}
                        </div>
                      </div>
                    </motion.div>
                  </>
                )}
              </motion.div>
            </motion.div>
          );
        })}
      </div>

      {/* Carousel Controls & Subject Pills */}
      <div className="mt-4 flex items-center justify-center gap-3 px-4">
        <button
          type="button"
          onClick={() => stepBy(-1)}
          aria-label="Previous sample photo"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300 transition-colors hover:border-violet-400/50 hover:text-white cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {CAROUSEL_SAMPLES.map((sample, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-all duration-200 cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white shadow-[0_0_16px_rgba(168,85,247,0.4)]'
                    : 'border border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white'
                }`}
              >
                {sample.title}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => stepBy(1)}
          aria-label="Next sample photo"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300 transition-colors hover:border-violet-400/50 hover:text-white cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
