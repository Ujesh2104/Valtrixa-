import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useSpring, useTransform,
         useMotionValue, useReducedMotion } from "framer-motion";

const N = 7;

function shape(open, w, h) {
  const D = Math.hypot(w, h) / 2;
  const r = open * D * 1.15;
  const turn = (1 - open) * 0.9;
  const V = Array.from({ length: N }, (_, i) => {
    const a = turn + (i * 2 * Math.PI) / N;
    return [w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)];
  });
  const clip = `polygon(${V.map(([x, y]) => `${x}px ${y}px`).join(",")})`;
  const lines = V.map(([x, y], i) => {
    const d = turn + ((2 * i + 1) * Math.PI) / N + Math.PI / 2;
    return `M${x} ${y}l${Math.cos(d) * D * 3} ${Math.sin(d) * D * 3}`;
  }).join("");
  return { clip, lines };
}

export default function ScrollPop({ count, children }) {
  const ref = useRef(null);
  const card = useRef(null);
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(0);
  const w = useMotionValue(0);
  const h = useMotionValue(0);

  const { scrollYProgress } = useScroll({
    target: ref, offset: ["start end", "end start"] });
  const p = useSpring(scrollYProgress,
    { stiffness: 60, damping: 24, restDelta: 0.0005 });
  const at = [0.2, 0.47, 0.58, 0.85];
  const open = useTransform(p, at, [0, 1, 1, 0]);
  const scale = useTransform(p, at, [0.75, 1, 1, 0.9]);
  const y = useTransform(p, at, [80, 0, 0, -30]);
  const rotateX = useTransform(p, at, [14, 0, 0, -8]);

  const clipPath = useTransform([open, w, h], ([o, W, H]) =>
    reduce || !W ? "none" : shape(o, W, H).clip);
  const d = useTransform([open, w, h], ([o, W, H]) => shape(o, W, H).lines);

  useEffect(() => {
    const watch = new ResizeObserver(() => {
      w.set(card.current.offsetWidth);
      h.set(card.current.offsetHeight);
    });
    watch.observe(card.current);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (count < 2) return;
    const t = setTimeout(() => setShown((shown + 1) % count), 4500);
    return () => clearTimeout(t);
  }, [shown, count]);

  const lines = reduce ? null : (
    <svg aria-hidden="true" style={{ position: "absolute", inset: 0,
      width: "100%", height: "100%", pointerEvents: "none" }}>
      <motion.path d={d} fill="none" stroke="#ffffffd9" strokeWidth="1.5" />
    </svg>
  );

  return (
    <div ref={ref} style={{ height: "calc(100vh - 135px)" }}>
      <motion.div ref={card} style={{ height: "100%", borderRadius: 24,
        ...(reduce ? {} : { scale, y, rotateX, transformPerspective: 1200 }) }}>
        {children({ clipPath, lines, shown, setShown })}
      </motion.div>
    </div>
  );
}
