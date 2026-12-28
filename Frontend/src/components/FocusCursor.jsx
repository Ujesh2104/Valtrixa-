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

    let mx = -100, my = -100, el = null, down = false, frame;
    let x = -100, y = -100, w = 34, h = 34;

    const move = (e) => {
      mx = e.clientX;
      my = e.clientY;
      el = e.target.closest("a, button, [role='button']");
    };
    const press = () => (down = true);
    const release = () => (down = false);

    const loop = () => {
      const r = el && el.isConnected && el.getBoundingClientRect();
      const tx = r ? r.left + r.width / 2 : mx;
      const ty = r ? r.top + r.height / 2 : my;
      const tw = r ? r.width + 14 : down ? 22 : 34;
      const th = r ? r.height + 14 : down ? 22 : 34;
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      w += (tw - w) * 0.2;
      h += (th - h) * 0.2;
      box.current.style.width = `${w}px`;
      box.current.style.height = `${h}px`;
      box.current.style.transform =
        `translate(${x - w / 2}px, ${y - h / 2}px)`;
      dot.current.style.transform =
        `translate(${mx - 3}px, ${my - 3}px)`;
      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    return () => {
      cancelAnimationFrame(frame);
      style.remove();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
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
