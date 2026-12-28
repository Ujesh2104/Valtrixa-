import { useCallback, useRef, useState } from 'react';
import { ChevronsLeftRight } from 'lucide-react';

/**
 * Draggable before/after image divider.
 * Left side renders motion blur (either a dedicated blurred image or CSS directional blur);
 * right side renders the sharp / processed image.
 */
export default function SplitCompare({
  beforeSrc,
  afterSrc,
  alt = 'Comparison preview',
  initialPosition = 50,
  blurPx = 4.5,
  blurAngle = 24,
  showLabels = false,
  beforeLabel = 'Before',
  afterLabel = 'After',
  className = '',
  onDragStart,
  onDragEnd,
}) {
  const containerRef = useRef(null);
  const [position, setPosition] = useState(initialPosition);
  const [dragging, setDragging] = useState(false);

  const updateFromClientX = useCallback((clientX) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(4, Math.min(96, pct)));
  }, []);

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragging(true);
    if (onDragStart) onDragStart();
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    if (onDragEnd) onDragEnd();
  };

  const rad = (blurAngle * Math.PI) / 180;
  const ghostX = Math.round(Math.cos(rad) * Math.min(10, blurPx * 1.4));
  const ghostY = Math.round(Math.sin(rad) * Math.min(10, blurPx * 1.4));

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative select-none overflow-hidden touch-none cursor-ew-resize ${className}`}
    >
      {/* Sharp / After base layer */}
      <img
        src={afterSrc}
        alt={alt}
        draggable={false}
        className="block h-full w-full object-cover"
      />

      {/* Blurred / Before clipped left layer */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        {beforeSrc ? (
          <img
            src={beforeSrc}
            alt=""
            draggable={false}
            className="block h-full w-full object-cover"
          />
        ) : (
          <div className="relative h-full w-full">
            <img
              src={afterSrc}
              alt=""
              draggable={false}
              style={{
                filter: `blur(${blurPx}px)`,
                transform: 'scale(1.04)',
              }}
              className="block h-full w-full object-cover"
            />
            <img
              src={afterSrc}
              alt=""
              draggable={false}
              style={{
                filter: `blur(${Math.max(1.5, blurPx * 0.75)}px)`,
                transform: `translate(${ghostX}px, ${ghostY}px) scale(1.04)`,
                opacity: 0.42,
              }}
              className="absolute inset-0 block h-full w-full object-cover"
            />
          </div>
        )}
      </div>

      {/* Optional Before / After badges */}
      {showLabels && (
        <>
          <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-md border border-white/15 bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur-md">
            {beforeLabel}
          </span>
          <span className="pointer-events-none absolute right-2.5 top-2.5 rounded-md border border-white/15 bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur-md">
            {afterLabel}
          </span>
        </>
      )}

      {/* Divider line & circular drag handle */}
      <div
        className="pointer-events-none absolute inset-y-0 z-10 w-[2px] -translate-x-1/2 bg-white/90 shadow-[0_0_12px_rgba(255,255,255,0.65)]"
        style={{ left: `${position}%` }}
      >
        <div
          role="slider"
          aria-label="Before and after blur comparison"
          aria-valuemin={4}
          aria-valuemax={96}
          aria-valuenow={Math.round(position)}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setPosition((p) => Math.max(4, p - 4));
            if (e.key === 'ArrowRight') setPosition((p) => Math.min(96, p + 4));
          }}
          className="pointer-events-auto absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-white text-[#0A0A0A] shadow-[0_4px_18px_rgba(0,0,0,0.55)] transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EC4899]"
        >
          <ChevronsLeftRight className="h-4 w-4" strokeWidth={2.3} />
        </div>
      </div>
    </div>
  );
}
