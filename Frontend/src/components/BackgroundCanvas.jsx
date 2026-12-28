import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Fixed background layer rendering:
 * - Faint responsive dot grid on a single canvas
 * - Ambient violet/pink radial glow
 * - Very faint drifting VALTRIXA watermark behind the hero
 */
export default function BackgroundCanvas() {
  const canvasRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const drawGrid = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.clearRect(0, 0, width, height);
      const spacing = width < 640 ? 30 : 38;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';

      for (let x = spacing * 0.5; x < width; x += spacing) {
        for (let y = spacing * 0.5; y < height; y += spacing) {
          ctx.fillRect(x, y, 1.2, 1.2);
        }
      }
    };

    drawGrid();
    window.addEventListener('resize', drawGrid);
    return () => window.removeEventListener('resize', drawGrid);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-x-clip bg-[#0A0A0A]">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

      {/* Subtle violet/pink atmospheric glow behind hero and centerpiece */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-[12%] h-[520px] w-[860px] max-w-[95vw] -translate-x-1/2 rounded-full opacity-45"
        style={{
          background:
            'radial-gradient(circle, rgba(124,58,237,0.34) 0%, rgba(236,72,153,0.16) 40%, rgba(10,10,10,0) 70%)',
        }}
      />

      {/* Very faint drifting VALTRIXA watermark */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-[68px] sm:top-[52px] flex justify-center overflow-x-clip"
      >
        <motion.span
          initial={false}
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  x: [-16, 16, -16],
                  y: [-4, 4, -4],
                }
          }
          transition={{
            duration: 28,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="select-none whitespace-nowrap font-sans text-[19vw] sm:text-[16vw] lg:text-[220px] font-extrabold uppercase tracking-[0.06em] text-white/[0.018] leading-none"
        >
          VALTRIXA
        </motion.span>
      </div>
    </div>
  );
}
