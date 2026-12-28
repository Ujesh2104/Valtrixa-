import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { SMOOTH } from "../lib/motion";
import ReelStage from "./ReelStage";

const holes = { backgroundImage: "repeating-linear-gradient(90deg," +
  "rgba(255,255,255,.3) 0 12px,transparent 12px 26px)" };

export default function FocusReel({ items }) {
  const list = items.length < 5 ? [...items, ...items] : items;
  const n = list.length;
  const sectionRef = useRef(null);
  const frames = useRef([]), shades = useRef([]), photos = useRef([]);
  const pos = useRef(0), target = useRef(null), paused = useRef(false);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    let frame = 0;
    let visible = false;
    let running = false;
    let lastTime = performance.now();

    const renderFrames = () => {
      list.forEach((_, i) => {
        const el = frames.current[i];
        if (!el) return;
        const d = ((((i - pos.current + n / 2) % n) + n) % n) - n / 2;
        const a = Math.abs(d), c = Math.max(-1.6, Math.min(1.6, d));
        el.style.transform = `translateX(${d * 86}%) ` +
          `translateZ(${-Math.min(a, 2) * 220}px) rotateY(${-c * 30}deg)`;
        el.style.opacity = Math.max(0, Math.min(1, (n / 2 - a) * 1.5));
        el.style.zIndex = 100 - Math.round(a * 10);
        if (shades.current[i]) {
          shades.current[i].style.opacity = Math.min(a, 1) * 0.65;
        }
        if (photos.current[i]) {
          photos.current[i].style.transform =
            `scale(${1.12 - Math.min(a, 1) * 0.12})`;
        }
      });
      const now = ((Math.round(pos.current) % n) + n) % n;
      if (now !== activeRef.current) {
        activeRef.current = now;
        setActive(now);
      }
    };

    const tick = (nowTime) => {
      if (!running) return;
      const dt = Math.min(nowTime - lastTime, 50) / 1000;
      lastTime = nowTime;

      if (target.current !== null) {
        pos.current += (target.current - pos.current) * Math.min(dt * 5, 1);
        if (Math.abs(target.current - pos.current) < 0.002) {
          pos.current = target.current;
          target.current = null;
        }
      } else if (!paused.current && !reduce) {
        pos.current += dt * 0.22;
      }

      renderFrames();
      frame = requestAnimationFrame(tick);
    };

    const sync = () => {
      const shouldRun = visible && !document.hidden;
      if (shouldRun && !running) {
        running = true;
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(frame);
      }
    };

    const seen = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { rootMargin: "120px" }
    );

    renderFrames();
    if (sectionRef.current) seen.observe(sectionRef.current);
    document.addEventListener("visibilitychange", sync);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      seen.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [n, reduce]);

  const focus = (i) => {
    const d = ((((i - pos.current + n / 2) % n) + n) % n) - n / 2;
    target.current = Math.round(pos.current + d);
  };
  const story = list[active];

  return (
    <section ref={sectionRef} className="overflow-x-clip py-28 text-center text-white">
      <h2 className="font-['Instrument_Serif'] text-5xl md:text-6xl">
        Every blur has a story.
      </h2>
      <ReelStage active={active} total={n}>
      <div className="relative mx-auto mt-14 aspect-[16/10]
                      w-[min(680px,78vw)]"
        style={{ perspective: 1400 }}
        onPointerEnter={(e) =>
          e.pointerType === "mouse" && (paused.current = true)}
        onPointerLeave={() => (paused.current = false)}>
        {list.map((it, i) => (
          <div key={i} role="button" aria-label={it.title}
            ref={(el) => (frames.current[i] = el)}
            onClick={() => focus(i)}
            className="absolute inset-0 flex flex-col rounded-2xl border
                       border-white/10 bg-black p-2">
            <div className="h-3 film-holes" style={holes} />
            <div className="relative my-2 flex-1 overflow-hidden
                            rounded-lg">
              <img
                ref={(el) => (photos.current[i] = el)}
                src={it.src}
                alt={it.title}
                width={1344}
                height={756}
                loading="lazy"
                decoding="async"
                draggable="false"
                className="h-full w-full object-cover"
              />
              <div ref={(el) => (shades.current[i] = el)}
                className="absolute inset-0 bg-black" />
            </div>
            <div className="h-3 film-holes" style={holes} />
          </div>
        ))}
        <motion.div key={active}
          initial={{ scale: 1.08, opacity: 0.3 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={SMOOTH}
          className="pointer-events-none absolute -inset-4 z-[200]">
          {["left-0 top-0 border-l-2 border-t-2",
            "right-0 top-0 border-r-2 border-t-2",
            "left-0 bottom-0 border-l-2 border-b-2",
            "right-0 bottom-0 border-r-2 border-b-2"].map((c) => (
            <span key={c}
              className={`absolute h-8 w-8 border-pink-500 ${c}`} />
          ))}
        </motion.div>
      </div>
      </ReelStage>
      <div className="mt-12 min-h-[150px] px-5">
        <AnimatePresence mode="wait">
          <motion.div key={active}
            initial={{ opacity: 0, y: 24, letterSpacing: "0.08em" }}
            animate={{ opacity: 1, y: 0, letterSpacing: "0em" }}
            exit={{ opacity: 0, y: -16 }}
            transition={SMOOTH}>
            <p className="text-xs tracking-[0.35em] text-pink-400">
              BLUR STORY {story.number}
            </p>
            <h3 className="font-['Instrument_Serif'] text-5xl italic">
              {story.title}
            </h3>
            <p className="mt-1 text-white/60">{story.line}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
