import { useEffect, useRef } from "react";

const CORNERS = [
  "left-0 top-0 border-l-2 border-t-2",
  "right-0 top-0 border-r-2 border-t-2",
  "left-0 bottom-0 border-l-2 border-b-2",
  "right-0 bottom-0 border-r-2 border-b-2",
];

export default function FocusCursor() {
  const dot = useRef(null);
  const box = useRef(null);

  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches) return;
    const style = document.createElement("style");
    style.textContent =
      "*{cursor:none!important}input,textarea{cursor:text!important}";
    document.head.appendChild(style);

    let mx = -100, my = -100, el = null, down = false, frame = 0, running = false;
    let x = -100, y = -100, w = 34, h = 34;

    const start = () => {
      if (running || document.hidden) return;
      running = true;
      frame = requestAnimationFrame(loop);
    };

    const stop = () => {
      if (!running) return;
      running = false;
      cancelAnimationFrame(frame);
    };

    const move = (e) => {
      mx = e.clientX;
      my = e.clientY;
      el = e.target.closest("a, button, [role='button']");
      start();
    };
    const press = () => { down = true; start(); };
    const release = () => { down = false; start(); };

    const loop = () => {
      if (document.hidden) {
        running = false;
        return;
      }
      const r = el && el.isConnected && el.getBoundingClientRect();
      const tx = r ? r.left + r.width / 2 : mx;
      const ty = r ? r.top + r.height / 2 : my;
      const tw = r ? r.width + 14 : down ? 22 : 34;
      const th = r ? r.height + 14 : down ? 22 : 34;
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      w += (tw - w) * 0.2;
      h += (th - h) * 0.2;
      if (box.current) {
        box.current.style.width = `${w}px`;
        box.current.style.height = `${h}px`;
        box.current.style.transform =
          `translate(${x - w / 2}px, ${y - h / 2}px)`;
      }
      if (dot.current) {
        dot.current.style.transform =
          `translate(${mx - 3}px, ${my - 3}px)`;
      }

      const settled =
        Math.abs(tx - x) < 0.1 &&
        Math.abs(ty - y) < 0.1 &&
        Math.abs(tw - w) < 0.1 &&
        Math.abs(th - h) < 0.1;

      if (settled && !r) {
        x = tx;
        y = ty;
        w = tw;
        h = th;
        running = false;
        return;
      }

      frame = requestAnimationFrame(loop);
    };

    const sync = () => {
      if (document.hidden) stop();
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    document.addEventListener("visibilitychange", sync);
    return () => {
      stop();
      style.remove();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999]
                    hidden [@media(pointer:fine)]:block">
      <div ref={box} className="absolute left-0 top-0">
        {CORNERS.map((c) => (
          <span key={c}
            className={`absolute h-2.5 w-2.5 border-pink-500 ${c}`} />
        ))}
      </div>
      <div ref={dot}
        className="absolute left-0 top-0 h-1.5 w-1.5 rounded-full
                   bg-violet-400" />
    </div>
  );
}
