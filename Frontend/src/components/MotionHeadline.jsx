import { useEffect, useRef } from "react";

const COPIES = 7;

export default function MotionHeadline({ children }) {
  const main = useRef(null);
  const ghosts = useRef([]);
  const readout = useRef(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let prev = null, target = 0, len = 0, angle = 0, frame;

    const move = (e) => {
      if (prev) {
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        const speed = Math.hypot(dx, dy);
        if (speed > 2) {
          angle = Math.atan2(dy, dx);
          target = Math.min(speed * 1.2, 48);
        }
      }
      prev = { x: e.clientX, y: e.clientY };
    };

    const loop = () => {
      len += (target - len) * 0.18;
      target *= 0.88;
      const on = len > 0.6;

      ghosts.current.forEach((g, i) => {
        const t = i / (COPIES - 1) - 0.5;
        g.style.opacity = on ? 0.2 : 0;
        g.style.transform =
          `translate(${Math.cos(angle) * len * t}px, ` +
          `${Math.sin(angle) * len * t}px)`;
      });
      main.current.style.opacity = 1 - Math.min(len / 50, 0.75);

      const deg = Math.round((-angle * 180) / Math.PI + 360) % 360;
      readout.current.textContent = on
        ? `Motion detected: ${deg}° · ${Math.round(len)} px`
        : "In focus";

      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);
    window.addEventListener("pointermove", move);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
    };
  }, []);

  return (
    <span className="relative block">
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

