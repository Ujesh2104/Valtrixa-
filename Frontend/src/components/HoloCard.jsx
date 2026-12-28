import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { SMOOTH } from "../lib/motion";

export default function HoloCard({ active, children }) {
  const prefersReducedMotion = useReducedMotion();
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const soft = { stiffness: 120, damping: 24 };
  const rotateY = useSpring(useTransform(x, [0, 1], [-12, 12]), soft);
  const rotateX = useSpring(useTransform(y, [0, 1], [10, -10]), soft);
  const px = useTransform(x, (v) => v * 100);
  const py = useTransform(y, (v) => v * 100);
  const shine = useMotionTemplate`radial-gradient(circle at ${px}% ${py}%,
    rgba(255,255,255,0.28), rgba(236,72,153,0.18) 25%,
    rgba(124,58,237,0.14) 45%, transparent 65%)`;

  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width);
    y.set((e.clientY - r.top) / r.height);
  };
  const reset = () => {
    x.set(0.5);
    y.set(0.5);
  };

  return (
    <motion.div
      onPointerMove={active && !prefersReducedMotion ? move : undefined}
      onPointerLeave={reset}
      style={
        prefersReducedMotion
          ? undefined
          : { rotateX, rotateY, transformPerspective: 900 }
      }
      className="relative h-full w-full"
    >
      {children}
      {active && (
        <>
          <motion.div
            style={{ background: shine }}
            className="pointer-events-none absolute inset-0 rounded-3xl"
          />
          {!prefersReducedMotion && (
            <motion.div
              initial={{ opacity: 0.8 }}
              animate={{ opacity: 0 }}
              transition={SMOOTH}
              className="pointer-events-none absolute inset-0 rounded-3xl bg-white"
            />
          )}
        </>
      )}
    </motion.div>
  );
}
