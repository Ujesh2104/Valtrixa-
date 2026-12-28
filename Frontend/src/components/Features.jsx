import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Plus } from 'lucide-react';
import Deal, { PopWords } from './Deal';

const EASE = [0.22, 1, 0.36, 1];

const ITEMS = [
  {
    number: '01',
    title: 'Rescue the shot you thought was gone',
    answer: 'Upload a shaky photo and bring back its details.',
  },
  {
    number: '02',
    title: 'Add motion, on purpose',
    answer: 'Turn a still frame into a speed shot with your own angle and strength.',
  },
  {
    number: '03',
    title: 'Find out what went wrong',
    answer: 'See which way the blur moved and how strong it is.',
  },
  {
    number: '04',
    title: 'Ask your photo assistant',
    answer: 'Get simple answers about why your picture blurred.',
  },
  {
    number: '05',
    title: 'Take the #BlurChallenge',
    answer: 'Bring your blurriest photo and put Valtrixa to the test.',
  },
];

export default function Features() {
  const prefersReducedMotion = useReducedMotion();
  const [openIndex, setOpenIndex] = useState(null);
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const toggleRow = (idx) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section
      aria-label="What can Valtrixa do?"
      className="relative z-20 mx-auto w-full max-w-[1280px] px-5 pb-[120px] sm:px-8"
    >
      <div className="mx-auto max-w-[860px]">
        {/* Header */}
        <div className="mb-12 text-center">
          <h2 className="font-serif text-4xl tracking-tight text-white sm:text-5xl">
            <PopWords text="What can Valtrixa do?" />
          </h2>
          <Deal from={1}>
            <p className="mt-3 text-sm text-zinc-400 sm:text-base">
              Five ways to give a blurry moment another chance.
            </p>
            <p className="mt-2 text-xs text-zinc-500">
              Preview: results shown are demo data.
            </p>
          </Deal>
        </div>

        {/* Accordion rows */}
        <div
          className="border-b border-white/10"
          onPointerLeave={() => setHoveredIndex(null)}
        >
          {ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            const isHovered = hoveredIndex === idx;
            const shouldBlurOther =
              !prefersReducedMotion && hoveredIndex !== null && !isHovered;
            const panelId = `feature-panel-${item.number}`;

            return (
              <Deal
                key={item.number}
                from={idx % 2 === 0 ? -1 : 1}
                delay={idx * 0.08}
              >
                <motion.div
                  onPointerEnter={(e) => {
                  if (
                    !prefersReducedMotion &&
                    e.pointerType === 'mouse' &&
                    typeof window !== 'undefined' &&
                    window.innerWidth >= 768
                  ) {
                    setHoveredIndex(idx);
                  }
                }}
                onPointerLeave={() => setHoveredIndex(null)}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        filter: shouldBlurOther ? 'blur(3px)' : 'blur(0px)',
                        opacity: shouldBlurOther ? 0.4 : 1,
                        x: isHovered ? 8 : 0,
                      }
                }
                transition={{ duration: 0.35, ease: EASE }}
                className="relative border-t border-white/10"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleRow(idx)}
                  className="flex w-full items-center justify-between gap-4 py-6 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400"
                >
                  <div className="flex items-baseline gap-4 sm:gap-6">
                    <span className="shrink-0 bg-gradient-to-r from-[#7C3AED] to-[#EC4899] bg-clip-text text-sm sm:text-base font-semibold tracking-wider text-transparent">
                      {item.number}
                    </span>
                    <span className="text-lg sm:text-2xl font-medium tracking-tight text-white">
                      {item.title}
                    </span>
                  </div>

                  <motion.span
                    animate={{ rotate: isOpen ? 45 : 0 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { duration: 0.35, ease: EASE }
                    }
                    className="shrink-0 text-zinc-400"
                    aria-hidden="true"
                  >
                    <Plus className="h-5 w-5" />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { height: 0, opacity: 0 }
                      }
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { height: 0, opacity: 0 }
                      }
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.45, ease: EASE }
                      }
                      className="overflow-hidden"
                    >
                      <p className="pb-6 pl-9 sm:pl-12 pr-8 text-sm sm:text-base leading-relaxed text-zinc-300">
                        {item.answer.split(' ').map((word, wordIdx) => (
                          <motion.span
                            key={`${item.number}-${wordIdx}`}
                            initial={
                              prefersReducedMotion
                                ? false
                                : { opacity: 0, filter: 'blur(14px)', y: 6 }
                            }
                            animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                            transition={
                              prefersReducedMotion
                                ? { duration: 0 }
                                : {
                                    duration: 0.45,
                                    delay: wordIdx * 0.035,
                                    ease: EASE,
                                  }
                            }
                            className="inline-block mr-[0.28em]"
                          >
                            {word}
                          </motion.span>
                        ))}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={prefersReducedMotion ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { scaleX: 0 }
                      }
                      style={{ originX: 0 }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.5, ease: EASE }
                      }
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-[#7C3AED] to-[#EC4899]"
                    />
                  )}
                </AnimatePresence>
                </motion.div>
              </Deal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
