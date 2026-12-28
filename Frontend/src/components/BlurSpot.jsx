import { useState } from "react";

export default function BlurSpot({ active, children }) {
  const [spot, setSpot] = useState(null);

  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setSpot({ x: e.clientX - r.left, y: e.clientY - r.top });
  };

  const mask = spot &&
    `radial-gradient(circle 110px at ${spot.x}px ${spot.y}px,` +
    " black 55%, transparent 100%)";

  return (
    <div
      className="relative h-full w-full"
      onPointerMove={active ? move : undefined}
      onPointerLeave={() => setSpot(null)}
    >
      {children}
      {active && spot && (
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden
                     rounded-3xl"
          style={{ maskImage: mask, WebkitMaskImage: mask }}
        >
          <div className="h-full w-full" style={{ filter: "blur(12px)" }}>
            {children}
          </div>
        </div>
      )}
    </div>
  );
}
