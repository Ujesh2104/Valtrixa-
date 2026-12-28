import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { SMOOTH } from '../lib/motion';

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
          transition={SMOOTH}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0A0A0A]"
          aria-hidden="true"
        >
          <motion.div
            initial={{ opacity: 0.25, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={SMOOTH}
            className="flex flex-col items-center gap-4"
          >
            <img
              src="/logo.png"
              alt="Valtrixa"
              width={519}
              height={344}
              className="h-14 w-auto object-contain drop-shadow-[0_0_28px_rgba(168,85,247,0.45)]"
            />
            <motion.span
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SMOOTH, delay: 0.28 }}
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
