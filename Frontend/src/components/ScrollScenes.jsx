import { useRef } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";

export function HeroExit({ children, side = -1 }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref, offset: ["start 0.2", "end start"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, side * 220]);
  const rotateY = useTransform(scrollYProgress, [0, 1], [0, side * -35]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.82]);
  const opacity = useTransform(scrollYProgress, [0.2, 0.9], [1, 0]);
  return (
    <div ref={ref} style={{ perspective: 1200 }}>
      <motion.div
        style={reduce ? {} : { x, rotateY, scale, opacity }}>
        {children}
      </motion.div>
    </div>
  );
}
