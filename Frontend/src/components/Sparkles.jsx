import { useEffect, useRef } from "react";

const COLORS = ["#7C3AED", "#A855F7", "#EC4899"];
const RADIUS = 200;
const SPRITE_SIZE = 64;
const MAX_BALLS = 40;
const rand = (a, b) => a + Math.random() * (b - a);

function buildSprites() {
  return COLORS.map((color) => {
    const off = document.createElement("canvas");
    off.width = SPRITE_SIZE;
    off.height = SPRITE_SIZE;
    const o = off.getContext("2d");
    const c = SPRITE_SIZE / 2;
    const g = o.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, color);
    g.addColorStop(0.45, color + "aa");
    g.addColorStop(1, color + "00");
    o.fillStyle = g;
    o.beginPath();
    o.arc(c, c, c, 0, Math.PI * 2);
    o.fill();
    return { color, canvas: off };
  });
}

export default function Sparkles() {
  const ref = useRef(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const sprites = buildSprites();
    let w = 0, h = 0, frame = 0, balls = [], mouse = null;
    let last = performance.now();
    let visible = true;
    let running = false;

    const make = (x, y, speed) => {
      const vx = rand(-speed, speed);
      const vy = rand(-speed, speed);
      return {
        x, y, vx, vy, bx: vx, by: vy,
        r: rand(1.5, 3.8),
        sprite: sprites[Math.floor(rand(0, sprites.length))],
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(MAX_BALLS, w < 768 ? 24 : 40);
      balls = Array.from({ length: count },
        () => make(rand(0, w), rand(0, h), 0.35));
    };

    const move = (e) => {
      if (e.pointerType === "touch") return;
      mouse = { x: e.clientX, y: e.clientY };
    };
    const leave = () => { mouse = null; };

    const loop = (now) => {
      if (!running) return;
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
        const drawR = size * 1.4;

        ctx.globalAlpha = 0.38 + focus * 0.52;
        ctx.drawImage(
          p.sprite.canvas,
          p.x - drawR,
          p.y - drawR,
          drawR * 2,
          drawR * 2
        );

        if (focus > 0.4) {
          ctx.globalAlpha = (focus - 0.4) * 0.8;
          ctx.strokeStyle = p.sprite.color;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.5, 0, Math.PI * 2);
          ctx.stroke();
        }
      });

      frame = requestAnimationFrame(loop);
    };

    const sync = () => {
      const shouldRun = visible && !document.hidden;
      if (shouldRun && !running) {
        running = true;
        last = performance.now();
        frame = requestAnimationFrame(loop);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(frame);
      }
    };

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });

    resize();
    seen.observe(canvas);
    sync();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move);
    document.addEventListener("visibilitychange", sync);
    document.documentElement.addEventListener("pointerleave", leave);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      seen.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", sync);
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
