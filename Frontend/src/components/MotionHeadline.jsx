import { useEffect, useRef } from "react";

const COPIES = 7;

export default function MotionHeadline({ children }) {
  const wrap = useRef(null);
  const main = useRef(null);
  const ghosts = useRef([]);
  const readout = useRef(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let prev = null, target = 0, len = 0, angle = 0, frame = 0;
    let visible = true, running = false;

    const resetVisuals = () => {
      ghosts.current.forEach((g) => {
        if (!g) return;
        g.style.opacity = 0;
        g.style.transform = "translate(0px, 0px)";
      });
      if (main.current) main.current.style.opacity = 1;
      if (readout.current) readout.current.textContent = "In focus";
    };

    const start = () => {
      if (running || !visible || document.hidden) return;
      running = true;
      frame = requestAnimationFrame(loop);
    };

    const stop = () => {
      if (!running) return;
      running = false;
      cancelAnimationFrame(frame);
    };

    const move = (e) => {
      if (!visible || document.hidden) return;
      if (prev) {
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        const speed = Math.hypot(dx, dy);
        if (speed > 2) {
          angle = Math.atan2(dy, dx);
          target = Math.min(speed * 1.2, 48);
          start();
        }
      }
      prev = { x: e.clientX, y: e.clientY };
    };

    const loop = () => {
      if (!visible || document.hidden) {
        running = false;
        return;
      }

      len += (target - len) * 0.18;
      target *= 0.88;
      const on = len > 0.6;

      if (!on && target < 0.05) {
        len = 0;
        target = 0;
        resetVisuals();
        running = false;
        return;
      }

      ghosts.current.forEach((g, i) => {
        if (!g) return;
        const t = i / (COPIES - 1) - 0.5;
        g.style.opacity = on ? 0.2 : 0;
        g.style.transform =
          `translate(${Math.cos(angle) * len * t}px, ` +
          `${Math.sin(angle) * len * t}px)`;
      });
      if (main.current) {
        main.current.style.opacity = 1 - Math.min(len / 50, 0.75);
      }

      const deg = Math.round((-angle * 180) / Math.PI + 360) % 360;
      if (readout.current) {
        readout.current.textContent = on
          ? `Motion detected: ${deg}° · ${Math.round(len)} px`
          : "In focus";
      }

      frame = requestAnimationFrame(loop);
    };

    const sync = () => {
      if (!visible || document.hidden) {
        stop();
      } else if (len > 0.6 || target > 0.05) {
        start();
      }
    };

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) prev = null;
      sync();
    });

    if (wrap.current) seen.observe(wrap.current);
    window.addEventListener("pointermove", move);
    document.addEventListener("visibilitychange", sync);
    return () => {
      stop();
      seen.disconnect();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <span ref={wrap} className="relative block">
      <span ref={main} className="block">{children}</span>
      {Array.from({ length: COPIES }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          ref={(el) => (ghosts.current[i] = el)}
          className="pointer-events-none absolute inset-0 block opacity-0"
        >
          {children}
        </span>
      ))}
      <span
        ref={readout}
        aria-hidden="true"
        className="mt-3 block font-sans text-xs tracking-widest text-white/50"
      >
        In focus
      </span>
    </span>
  );
}
