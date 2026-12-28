import { motion, useMotionValue, useSpring, useTransform,
         useReducedMotion } from "framer-motion";

export default function ReelStage({ active, total, children }) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0), my = useMotionValue(0);
  const soft = { stiffness: 90, damping: 20 };
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-7, 7]), soft);
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [6, -6]), soft);
  if (reduce) return children;

  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 90, scale: 0.85 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: false, amount: 0.3 }}
      transition={{ type: "spring", stiffness: 90, damping: 18 }}>
      <motion.div onPointerMove={move}
        onPointerLeave={() => { mx.set(0); my.set(0); }}
        style={{ rotateX, rotateY, transformPerspective: 1400 }}>
        <motion.div animate={{ y: [0, -10, 0] }}
          transition={{ duration: 5, repeat: Infinity,
                        ease: "easeInOut" }}
          className="relative">
          {children}
          <div className="pointer-events-none absolute left-1/2 top-14
               bottom-0 z-[210] w-[min(680px,78vw)] -translate-x-1/2
               overflow-hidden rounded-2xl">
            <motion.div key={"flash" + active}
              initial={{ opacity: 0.55 }} animate={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="absolute inset-0 bg-white" />
            <motion.div key={"scan" + active}
              initial={{ x: "-10%" }} animate={{ x: "1100%" }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0 w-[10%]
                bg-gradient-to-r from-transparent via-pink-500/50
                to-transparent" />
          </div>
          <div className="mt-6 flex justify-center gap-3 text-xs
                          tracking-[0.3em] text-white/50">
            <motion.span animate={{ opacity: [1, 0.2, 1] }}
              transition={{ duration: 1.4, repeat: Infinity }}
              className="text-pink-500">● REC</motion.span>
            <span>{active + 1} / {total}</span>
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
