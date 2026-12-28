import { useRef } from "react";
import { motion, useScroll, useSpring, useTransform,
         useReducedMotion } from "framer-motion";

const START = [[-34, -22, -28], [30, -26, 22],
               [-26, 24, 18], [33, 20, -24]];
const face = { backfaceVisibility: "hidden",
               WebkitBackfaceVisibility: "hidden" };

function CameraBack() {
  return (
    <svg viewBox="0 0 200 240" className="h-full w-full" aria-hidden="true">
      <rect width="200" height="240" rx="8" fill="#121214" />
      <rect x="1" y="1" width="198" height="238" rx="7" fill="none"
        stroke="#ffffff" strokeOpacity="0.14" />
      <rect y="34" width="200" height="1" fill="#fff" opacity="0.12" />
      <rect x="18" y="14" width="30" height="10" rx="3" fill="#2a2a2e" />
      <rect x="150" y="10" width="32" height="18" rx="3" fill="#d9d9de" />
      <circle cx="100" cy="128" r="66" fill="#1b1b1f" stroke="#8d8d95"
        strokeWidth="3" />
      <circle cx="100" cy="128" r="56" fill="none" stroke="#fff"
        strokeOpacity="0.25" strokeWidth="6" strokeDasharray="2 5" />
      <circle cx="100" cy="128" r="42" fill="#07070a" stroke="#3a3a42"
        strokeWidth="5" />
      <circle cx="100" cy="128" r="24" fill="#121a33" />
      <circle cx="100" cy="128" r="11" fill="#05050a" />
      <ellipse cx="87" cy="114" rx="11" ry="6" fill="#fff" opacity="0.35"
        transform="rotate(-35 87 114)" />
      <circle cx="112" cy="140" r="3" fill="#fff" opacity="0.3" />
      <circle cx="172" cy="52" r="4" fill="#EC4899" />
      <text x="100" y="222" textAnchor="middle" fill="#fff"
        opacity="0.6" fontSize="10" letterSpacing="5">VALTRIXA</text>
    </svg>
  );
}

function Print({ item, i, p }) {
  const small = window.innerWidth < 640;
  const endX = small ? (i % 2 ? 23 : -23) : (i - 1.5) * 22;
  const endY = small ? (i < 2 ? -14 : 14) : i % 2 ? 3 : -3;
  const [sx, sy, sr] = START[i];
  const t = [0.05 + i * 0.05, 0.5 + i * 0.05];
  const x = useTransform(p, t, [`${sx}vw`, `${endX}vw`]);
  const y = useTransform(p, t, [`${sy}vh`, `${endY}vh`]);
  const rotate = useTransform(p, t, [sr, i % 2 ? 3 : -3]);
  const rotateY = useTransform(p, t, [180, 0]);
  const dark = useTransform(p, [0.6 + i * 0.05, 0.8 + i * 0.05], [0.95, 0]);

  return (
    <motion.div style={{ x, y, rotate }}
      className="absolute w-[42vw] sm:w-[19vw]">
      <motion.div style={{ rotateY, transformStyle: "preserve-3d",
                           transformPerspective: 1000 }}
        className="relative">
        <div style={face} className="rounded-md bg-[#f5f2ec] p-3 pb-4
                                     shadow-2xl">
          <div className="relative aspect-square overflow-hidden">
            <img src={item.src} alt={item.title}
                 width={1344} height={756}
                 loading="lazy" decoding="async"
                 className="h-full w-full object-cover" />
            <motion.div style={{ opacity: dark }}
              className="absolute inset-0 bg-[#1a120f]" />
          </div>
          <p className="mt-3 text-center font-['Instrument_Serif']
                        text-xl italic text-neutral-900">
            {item.title}
          </p>
        </div>
        <div style={{ ...face, transform: "rotateY(180deg)" }}
          className="absolute inset-0 overflow-hidden rounded-md shadow-2xl">
          <CameraBack />
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function Polaroids({ items }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref, offset: ["start start", "end end"] });
  const spring = useSpring(scrollYProgress,
    { stiffness: 90, damping: 26, restDelta: 0.001 });
  const done = useTransform(spring, () => 1);
  const p = reduce ? done : spring;

  return (
    <section ref={ref} className="relative h-[260vh]">
      <div className="sticky top-0 flex h-screen items-center
                      justify-center overflow-hidden">
        <h2 className="absolute top-[18vh] font-['Instrument_Serif']
                       text-5xl text-white md:text-6xl">
          Watch memories develop.
        </h2>
        {items.map((item, i) => (
          <Print key={i} item={item} i={i} p={p} />
        ))}
      </div>
    </section>
  );
}
