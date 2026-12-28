import { useEffect, useRef } from "react";

const COLORS = ["#7C3AED", "#A855F7", "#EC4899"];
const RADIUS = 200;
const rand = (a, b) => a + Math.random() * (b - a);

export default function Sparkles() {
  const ref = useRef(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    let w, h, frame, balls = [], trail = [], mouse = null;
    let last = performance.now();

    const make = (x, y, speed) => {
      const vx = rand(-speed, speed);
      const vy = rand(-speed, speed);
      return {
        x, y, vx, vy, bx: vx, by: vy,
        r: rand(1.5, 3.8),
        color: COLORS[Math.floor(rand(0, COLORS.length))],
        life: 1,
      };
    };

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      balls = Array.from({ length: w < 768 ? 28 : 65 },
        () => make(rand(0, w), rand(0, h), 0.35));
    };

    const move = (e) => {
      if (e.pointerType === "touch") return;
      mouse = { x: e.clientX, y: e.clientY };
      if (trail.length > 100) trail.splice(0, trail.length - 100);
    };
    const leave = () => { mouse = null; };

    // pulls a ball toward the cursor and swirls it; returns closeness 0..1
    const attract = (p, dt) => {
      if (!mouse) return 0;
      const dx = mouse.x - p.x;
      const dy = mouse.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > RADIUS) return 0;
      const f = 1 - d / RADIUS;
      p.vx += ((dx / d) * 0.45 - (dy / d) * 0.3) * f * dt;
      p.vy += ((dy / d) * 0.45 + (dx / d) * 0.3) * f * dt;
      p.vx *= 1 - 0.05 * dt;
      p.vy *= 1 - 0.05 * dt;
      return f;
    };

    const draw = (p, alpha, size) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ctx.shadowColor = p.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
      ctx.fill();
    };

    const loop = (now) => {
      const dt = Math.min((now - last) / 16.7, 3);
      last = now;
      ctx.clearRect(0, 0, w, h);

      balls.forEach((p) => {
        p.vx += (p.bx - p.vx) * 0.02 * dt;
        p.vy += (p.by - p.vy) * 0.02 * dt;
        p.x = (p.x + p.vx * dt + w) % w;
        p.y = (p.y + p.vy * dt + h) % h;
        const d = mouse ? Math.hypot(mouse.x - p.x, mouse.y - p.y) : Infinity;
        const focus = Math.max(0, 1 - d / RADIUS);
        const blur = 1 - focus;
        const size = p.r * (0.9 + blur * 1.3);
        const g = ctx.createRadialGradient(p.x, p.y, size * focus * 0.9,
          p.x, p.y, size);
        g.addColorStop(0, p.color);
        g.addColorStop(1, p.color + "00");
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 0.35 + focus * 0.5;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
        ctx.fill();

        if (focus > 0.4) {
          ctx.globalAlpha = (focus - 0.4) * 0.8;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.5, 0, Math.PI * 2);
          ctx.stroke();
        }
      });

      trail = trail.filter((p) => p.life > 0);
      trail.forEach((p) => {
        attract(p, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        draw(p, Math.max(p.life, 0), p.r);
        p.life -= 0.018 * dt;
      });

      frame = requestAnimationFrame(loop);
    };

    resize();
    frame = requestAnimationFrame(loop);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move);
    document.documentElement.addEventListener("pointerleave", leave);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
    />
  );
}
