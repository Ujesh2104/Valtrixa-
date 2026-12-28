import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

/**
 * Intro preloader: bird logo enters motion-blurred, snaps into crisp focus,
 * and smoothly fades out. Respects prefers-reduced-motion.
 */
export default function Preloader() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => !prefersReducedMotion);

  useEffect(() => {
    if (prefersReducedMotion) {
      setVisible(false);
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 1150);

    return () => window.clearTimeout(timer);
  }, [prefersReducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="valtrixa-preloader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0A0A0A]"
          aria-hidden="true"
        >
          <motion.div
            initial={{ opacity: 0.25, scale: 0.92, filter: 'blur(18px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            transition={{ duration: 0.75, ease: EASE_OUT_EXPO }}
            className="flex flex-col items-center gap-4"
          >
            <img
              src="/logo.png"
              alt="Valtrixa"
              className="h-14 w-auto object-contain drop-shadow-[0_0_28px_rgba(168,85,247,0.45)]"
            />
            <motion.span
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28, duration: 0.45, ease: EASE_OUT_EXPO }}
              className="text-xs font-medium uppercase tracking-[0.28em] text-zinc-400"
            >
              Bringing Motion Into Focus
            </motion.span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
