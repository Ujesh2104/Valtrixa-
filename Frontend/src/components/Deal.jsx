import { motion, useReducedMotion } from "framer-motion";

const spring = { type: "spring", stiffness: 120, damping: 18, mass: 0.9 };

export default function Deal({ children, from = 1, delay = 0 }) {
  if (useReducedMotion()) return children;
  return (
    <motion.div initial="hidden" whileInView="show"
      viewport={{ once: false, amount: 0.15 }}
      style={{ perspective: 1200 }}>
      <motion.div
        variants={{
          hidden: { opacity: 0, y: 110, x: from * 60, rotate: from * 7,
                    rotateX: 25, scale: 0.88 },
          show: { opacity: 1, y: 0, x: 0, rotate: 0, rotateX: 0,
                  scale: 1, transition: { ...spring, delay } },
        }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export function PopWords({ text }) {
  if (useReducedMotion()) return text;
  return (
    <motion.span initial="hidden" whileInView="show"
      viewport={{ once: false, amount: 0.6 }}
      transition={{ staggerChildren: 0.07 }}>
      {text.split(" ").map((word, i) => (
        <motion.span key={i} className="mr-[0.25em] inline-block"
          variants={{
            hidden: { opacity: 0, y: 30, rotate: 8, scale: 0.7 },
            show: { opacity: 1, y: 0, rotate: 0, scale: 1,
                    transition: spring },
          }}>
          {word}
        </motion.span>
      ))}
    </motion.span>
  );
}
