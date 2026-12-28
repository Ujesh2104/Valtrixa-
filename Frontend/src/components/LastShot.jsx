import { useEffect, useRef, useState } from "react";

const COLORS = ["#7C3AED", "#A855F7", "#D946EF", "#EC4899"];
const clamp = (v) => Math.max(0, Math.min(1, v));

export default function LastShot({ onTry }) {
  const section = useRef(null), canvas = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const c = canvas.current, ctx = c.getContext("2d");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w, h, dots = [], mouse = null, frame = 0, visible = false, running = false, alive = true, built = false, isReady = false;

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = c.clientWidth;
      h = c.clientHeight;
      if (!w || !h) return;
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const o = off.getContext("2d");
      let size = w * 0.22;
      o.font = `800 ${size}px 'Plus Jakarta Sans', sans-serif`;
      size *= Math.min(1, (w * 0.9) / o.measureText("VALTRIXA").width);
      o.font = `800 ${size}px 'Plus Jakarta Sans', sans-serif`;
      o.textAlign = "center";
      o.textBaseline = "middle";
      o.fillText("VALTRIXA", w / 2, h / 2);

      const data = o.getImageData(0, 0, w, h).data;
      const gap = w < 640 ? 4 : 8;
      dots = [];
      for (let y = 0; y < h; y += gap)
        for (let x = 0; x < w; x += gap)
          if (data[(y * w + x) * 4 + 3] > 128)
            dots.push({
              x, y, sx: Math.random() * w, sy: Math.random() * h,
              ox: 0, oy: 0, delay: (x / w) * 0.3,
              color: Math.min(3, Math.floor((x / w) * 4)),
              phase: Math.random() * 6.28,
            });
      built = true;
    };

    const draw = (time) => {
      if (!running || !visible || document.hidden) {
        running = false;
        return;
      }
      const box = section.current.getBoundingClientRect();
      const p = still ? 1
        : clamp((window.innerHeight - box.top) / box.height);
      const nextReady = p > 0.92;
      if (nextReady !== isReady) {
        isReady = nextReady;
        setReady(nextReady);
      }
      const rect = c.getBoundingClientRect();
      ctx.clearRect(0, 0, w, h);
      const paths = COLORS.map(() => new Path2D());

      dots.forEach((d) => {
        const t = clamp((p * 1.2 - d.delay) / 0.75);
        const e = 1 - Math.pow(1 - t, 3);
        let x = d.sx + (d.x - d.sx) * e;
        let y = d.sy + (d.y - d.sy) * e;
        x += Math.sin(time / 700 + d.phase) * (1 - e) * 14;
        let px = 0, py = 0;
        if (mouse && !still) {
          const dx = x - (mouse.x - rect.left);
          const dy = y - (mouse.y - rect.top);
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 100) {
            px = (dx / dist) * (100 - dist);
            py = (dy / dist) * (100 - dist);
          }
        }
        d.ox += (px - d.ox) * 0.12;
        d.oy += (py - d.oy) * 0.12;
        const r = w < 640 ? 1.4 : 2.6;
        const path = paths[d.color];
        path.moveTo(x + d.ox + r, y + d.oy);
        path.arc(x + d.ox, y + d.oy, r, 0, 6.29);
      });

      paths.forEach((path, i) => {
        ctx.fillStyle = COLORS[i];
        ctx.fill(path);
      });

      frame = requestAnimationFrame(draw);
    };

    const sync = () => {
      const shouldRun = built && visible && !document.hidden;
      if (shouldRun && !running) {
        running = true;
        frame = requestAnimationFrame(draw);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(frame);
      }
    };

    const move = (e) => (mouse = { x: e.clientX, y: e.clientY });
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });

    document.fonts.ready.then(() => {
      if (!alive) return;
      build();
      seen.observe(section.current);
      sync();
    });
    window.addEventListener("resize", build);
    window.addEventListener("pointermove", move);
    document.addEventListener("visibilitychange", sync);
    return () => {
      alive = false;
      running = false;
      cancelAnimationFrame(frame);
      seen.disconnect();
      window.removeEventListener("resize", build);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <section ref={section}
      className="relative flex h-screen flex-col items-center
                 justify-center text-center">
      <canvas ref={canvas} role="img" aria-label="Valtrixa"
              className="h-[45vh] w-full" />
      <div className={`transition-[opacity,transform] duration-700 ${ready
        ? "translate-y-0 opacity-100"
        : "pointer-events-none translate-y-8 opacity-0"}`}>
        <p className="font-['Instrument_Serif'] text-4xl italic
                      text-white">
          Your moment is waiting.
        </p>
        <button onClick={onTry}
          className="mt-6 rounded-full bg-gradient-to-r from-violet-600
                     to-pink-500 px-8 py-3 font-semibold text-white">
          Try your photo
        </button>
      </div>
    </section>
  );
}
