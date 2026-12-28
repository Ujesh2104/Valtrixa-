import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import BlurSpot from "./BlurSpot";
import HoloCard from "./HoloCard";

const FAN_EASE = [0.65, 0, 0.35, 1];

export default function CardDeck({ items, renderCard }) {
  const reduce = useReducedMotion();
  const [front, setFront] = useState(0);
  const [anim, setAnim] = useState(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  const prevFrontRef = useRef(0);
  const animatingRef = useRef(false);
  const timersRef = useRef([]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const prevFront = prevFrontRef.current;
  useEffect(() => {
    prevFrontRef.current = front;
  }, [front]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    };
  }, []);

  const n = items.length;
  const half = Math.floor(n / 2);
  const deg = isMobile ? 5 : 8;

  const dealFront = () => {
    if (animatingRef.current || n < 2) return;
    animatingRef.current = true;
    const outId = front;

    if (reduce) {
      setFront((f) => (f + 1) % n);
      animatingRef.current = false;
      return;
    }

    setAnim({ id: outId, step: "out" });

    const t1 = setTimeout(() => {
      setFront((f) => (f + 1) % n);
      setAnim({ id: outId, step: "back" });

      const t2 = setTimeout(() => {
        setAnim(null);
        animatingRef.current = false;
      }, 450);
      timersRef.current.push(t2);
    }, 350);
    timersRef.current.push(t1);
  };

  return (
    <div className="w-full">
      <div className="relative mx-auto aspect-[8/5] w-[72vw] max-w-full sm:w-[min(60vw,720px)]">
        {/* Feathered backdrop inside this component to hide background dots directly behind the deck */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-6 -top-10 -bottom-6"
          style={{
            zIndex: 0,
            background:
              "radial-gradient(ellipse at center, #0A0A0A 48%, rgba(10,10,10,0.85) 66%, transparent 82%)",
          }}
        />

        {/* Soft ambient light behind the whole deck, under its bottom half */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[10%] left-1/2 h-[45%] w-[80%] -translate-x-1/2"
          style={{
            zIndex: 0,
            background:
              "radial-gradient(ellipse at center, rgba(139,92,246,0.18), transparent 70%)",
          }}
        />

        {items.map((item, i) => {
          const pos = ((i - front + n + half) % n) - half;
          const prevPos = ((i - prevFront + n + half) % n) - half;
          const wrapping = Math.abs(pos - prevPos) > 2;
          const top = pos === 0;
          const isFlyingOut = anim?.id === i && anim.step === "out";
          const isReturningBack = anim?.id === i && anim.step === "back";

          let zIndex = wrapping ? 6 : 10 - Math.abs(pos);
          if (isFlyingOut) zIndex = 12;
          else if (isReturningBack) zIndex = 5;

          const brightness = isFlyingOut ? 1 : 1 - Math.abs(pos) * 0.22;
          const duration =
            anim?.step === "out" ? 0.35 : anim?.step === "back" ? 0.45 : 0.8;

          return (
            <motion.div
              key={i}
              role={top ? "button" : undefined}
              tabIndex={top ? 0 : -1}
              aria-label={top ? "Show next photo card" : undefined}
              onClick={() => top && dealFront()}
              onKeyDown={(e) => {
                if (top && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  dealFront();
                }
              }}
              className={`absolute inset-0 rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400 ${
                top ? "cursor-pointer" : "cursor-default"
              }`}
              style={{
                zIndex,
                transformOrigin: "50% 220%",
              }}
              initial={false}
              animate={{
                x: isFlyingOut ? "75%" : "0%",
                rotate: isFlyingOut ? 14 : pos * deg,
                filter: `brightness(${brightness})`,
              }}
              transition={reduce ? { duration: 0 } : { duration, ease: FAN_EASE }}
            >
              <HoloCard active={top}>
                <BlurSpot active={top}>{renderCard(item)}</BlurSpot>
              </HoloCard>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
