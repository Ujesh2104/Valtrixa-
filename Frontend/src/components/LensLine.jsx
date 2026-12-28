import { motion, useScroll, useSpring, useTransform,
         useVelocity } from "framer-motion";

export default function LensLine({ src }) {
  const { scrollYProgress } = useScroll();
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 26 });
  const top = useTransform(p, (v) => `${v * 100}%`);
  const speed = useVelocity(p);
  const turn = useSpring(useTransform(speed, (v) => (v < -0.01 ? -90 : 90)),
    { stiffness: 120, damping: 18 });
  const stop = useTransform(p, (v) => "f/" +
    ["1.4", "2", "2.8", "4", "5.6", "8", "11", "16"][
      Math.max(0, Math.min(7, Math.floor(v * 8)))]);
  const ticks = { backgroundImage: "repeating-linear-gradient(180deg," +
    "rgba(255,255,255,.22) 0 1px,transparent 1px 14px)" };

  return (
    <div aria-hidden="true" className="pointer-events-none fixed bottom-16
         left-6 top-32 z-40 hidden w-3 xl:block">
      <div className="absolute inset-0" style={ticks} />
      <motion.div style={{ scaleY: p }} className="absolute inset-y-0
        left-0 w-[2px] origin-top bg-gradient-to-b from-violet-600
        to-pink-500" />
      <motion.div style={{ top }} className="absolute left-0">
        <motion.img
          src={src}
          alt=""
          width={519}
          height={344}
          loading="lazy"
          decoding="async"
          style={{ rotate: turn }}
          className="-ml-3 -mt-3 h-6 w-6 object-contain"
        />
        <motion.span className="absolute left-5 top-[-6px] text-[10px]
          text-pink-400">{stop}</motion.span>
      </motion.div>
    </div>
  );
}
