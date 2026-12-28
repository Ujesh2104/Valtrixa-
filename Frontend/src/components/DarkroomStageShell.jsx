import { useEffect, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { HOVER, SOFT_SPRING } from '../lib/motion';

const POINTER_SPRING = { type: 'spring', stiffness: 120, damping: 24, mass: 0.9 };

/**
 * Viewfinder frame with cursor-reactive tilted corner brackets and a crisp
 * aperture close/reopen transition whenever a new photo ID is loaded.
 */
export default function DarkroomStageShell({ photoKey, children }) {
  const reduce = useReducedMotion();
  const [shutterClosed, setShutterClosed] = useState(false);
  const [photoReady, setPhotoReady] = useState(true);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [2.5, -2.5]), POINTER_SPRING);
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-2.5, 2.5]), POINTER_SPRING);
  const tx = useSpring(useTransform(mx, [-0.5, 0.5], [-6, 6]), POINTER_SPRING);
  const ty = useSpring(useTransform(my, [-0.5, 0.5], [-6, 6]), POINTER_SPRING);

  useEffect(() => {
    if (!photoKey || reduce) {
      setShutterClosed(false);
      setPhotoReady(true);
      return undefined;
    }

    setPhotoReady(false);
    setShutterClosed(true);
    const t1 = setTimeout(() => {
      setShutterClosed(false);
      setPhotoReady(true);
    }, 220);

    return () => clearTimeout(t1);
  }, [photoKey, reduce]);

  const handlePointerMove = (e) => {
    if (e.pointerType === 'touch' || reduce) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ perspective: 1000 }}
      className="relative flex flex-1 min-h-[260px] items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#111114] p-3 sm:p-4"
    >
      {/* Interactive viewfinder corners following the cursor */}
      <motion.div
        aria-hidden="true"
        style={
          reduce
            ? undefined
            : { x: tx, y: ty, rotateX: rx, rotateY: ry, transformPerspective: 1000 }
        }
        className="pointer-events-none absolute inset-3 z-20"
      >
        <span className="absolute left-0 top-0 h-5 w-5 rounded-tl-sm border-l-2 border-t-2 border-white/35" />
        <span className="absolute right-0 top-0 h-5 w-5 rounded-tr-sm border-r-2 border-t-2 border-white/35" />
        <span className="absolute bottom-0 left-0 h-5 w-5 rounded-bl-sm border-b-2 border-l-2 border-white/35" />
        <span className="absolute bottom-0 right-0 h-5 w-5 rounded-br-sm border-b-2 border-r-2 border-white/35" />
      </motion.div>

      {/* Photo Stage Content (appears cleanly as aperture opens) */}
      <motion.div
        initial={false}
        animate={
          reduce
            ? { opacity: 1 }
            : { opacity: photoReady ? 1 : 0, scale: photoReady ? 1 : 0.97 }
        }
        transition={SOFT_SPRING}
        className="relative flex h-full w-full items-center justify-center"
      >
        {children}
      </motion.div>

      {/* Aperture Close -> Open Shutter Overlay */}
      {!reduce && (
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{
            opacity: shutterClosed ? 1 : 0,
            scale: shutterClosed ? 0.88 : 1.15,
          }}
          transition={HOVER}
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-[#0A0A0A]/90"
        >
          <svg viewBox="-60 -60 120 120" className="h-28 w-28">
            <circle
              cx="0"
              cy="0"
              r="50"
              fill="#111114"
              stroke="#EC4899"
              strokeWidth="1.5"
              strokeOpacity="0.65"
            />
          </svg>
        </motion.div>
      )}
    </div>
  );
}
