import { motion, useReducedMotion } from 'framer-motion';
import { Upload } from 'lucide-react';
import { CAROUSEL_SAMPLES } from '../services/api';
import CardDeck from './CardDeck';
import MotionHeadline from './MotionHeadline';
import { HeroExit } from './ScrollScenes';

const SPRING_TRANSITION = {
  type: 'spring',
  stiffness: 120,
  damping: 24,
  mass: 0.9,
};

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

const HEADLINE_WORDS = [
  { text: 'Every', italicGradient: false, lineBreakAfter: false },
  { text: 'Moment,', italicGradient: false, lineBreakAfter: true },
  { text: 'Back', italicGradient: true, lineBreakAfter: false },
  { text: 'in', italicGradient: true, lineBreakAfter: false },
  { text: 'Focus', italicGradient: true, lineBreakAfter: false },
];

export default function Hero({ onRestoreClick, onWatchDemoClick }) {
  const prefersReducedMotion = useReducedMotion();

  const renderCard = (photo) => (
    <div className="h-full w-full overflow-hidden rounded-3xl border border-white/10 bg-[#111115] shadow-[0_24px_48px_-20px_rgba(0,0,0,0.7)]">
      <img
        src={photo.image}
        alt={photo.title}
        draggable={false}
        className="h-full w-full object-cover"
      />
    </div>
  );

  return (
    <section
      id="top"
      className="relative z-20 flex min-h-[100svh] sm:min-h-screen items-center pt-[140px] pb-[80px]"
    >
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8">
        <div className="flex flex-col gap-12 lg:grid lg:grid-cols-[45fr_55fr] lg:items-center lg:gap-[80px]">
          {/* Left column (45% on desktop): left-aligned headline, readout, subtext, CTAs */}
          <div className="min-w-0 w-full text-left">
          <HeroExit side={-1}>
          <h1 className="font-serif text-[38px] leading-[1.03] tracking-[-0.02em] text-white sm:text-5xl lg:text-[62px] xl:text-[72px]">
            <MotionHeadline>
              {HEADLINE_WORDS.map((word, idx) => (
                <span key={word.text} className="inline">
                  <motion.span
                    initial={
                      prefersReducedMotion
                        ? false
                        : { opacity: 0, y: 14, filter: 'blur(12px)' }
                    }
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    transition={{
                      duration: 0.65,
                      delay: prefersReducedMotion ? 0 : 0.12 + idx * 0.085,
                      ease: EASE_OUT_EXPO,
                    }}
                    className={`inline-block mr-[0.22em] ${
                      word.italicGradient
                        ? 'italic bg-gradient-to-r from-[#7C3AED] via-[#A855F7] to-[#EC4899] bg-clip-text text-transparent pr-1'
                        : 'text-white'
                    }`}
                  >
                    {word.text}
                  </motion.span>
                  {word.lineBreakAfter && <br className="hidden sm:inline" />}
                </span>
              ))}
            </MotionHeadline>
          </h1>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.6, delay: prefersReducedMotion ? 0 : 0.48, ease: EASE_OUT_EXPO }}
            className="mt-4 max-w-md text-sm text-zinc-400 sm:text-base leading-relaxed"
          >
            AI-powered motion deblurring, trajectory analysis, and optical restoration in real time.
          </motion.p>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_TRANSITION, delay: prefersReducedMotion ? 0 : 0.56 }}
            className="mt-6 flex flex-wrap items-center justify-start gap-4 sm:gap-6"
          >
            <motion.button
              type="button"
              onClick={onRestoreClick}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.03, y: -1 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
              transition={SPRING_TRANSITION}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899] px-6 py-3 text-sm sm:text-[15px] font-semibold text-white shadow-[0_0_28px_rgba(168,85,247,0.42)] transition-shadow duration-300 hover:shadow-[0_0_40px_rgba(236,72,153,0.55)] cursor-pointer"
            >
              <Upload className="h-4 w-4" strokeWidth={2.2} />
              Get Started
            </motion.button>

            <a
              href="#analyzer"
              onClick={(e) => {
                if (onWatchDemoClick) {
                  e.preventDefault();
                  onWatchDemoClick();
                }
              }}
              className="inline-flex items-center justify-center rounded-full px-2 py-2 text-sm sm:text-[15px] font-medium text-white/90 transition-colors duration-200 hover:text-white"
            >
              Watch Demo
            </a>
          </motion.div>
          </HeroExit>
        </div>

          {/* Right column (55% on desktop): playing-card deck */}
          <div className="min-w-0 w-full">
            <HeroExit side={1}>
              <CardDeck items={CAROUSEL_SAMPLES} renderCard={renderCard} />
            </HeroExit>
          </div>
        </div>
      </div>
    </section>
  );
}
