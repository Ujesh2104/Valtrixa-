import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export default function PageTransition({
  routeKey,
  transitioningRef,
  onRouteRevealed,
  children,
}) {
  const reduce = useReducedMotion();
  const [displayedKey, setDisplayedKey] = useState(routeKey);
  const [phase, setPhase] = useState("idle"); // "idle" | "in" | "out"

  const savedChildrenRef = useRef(children);
  const latestChildrenRef = useRef(children);
  const latestRouteKeyRef = useRef(routeKey);
  const displayedKeyRef = useRef(routeKey);
  const runningRef = useRef(false);
  const timersRef = useRef([]);
  const onRevealedRef = useRef(onRouteRevealed);

  latestChildrenRef.current = children;
  latestRouteKeyRef.current = routeKey;
  onRevealedRef.current = onRouteRevealed;

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (routeKey === displayedKeyRef.current || runningRef.current) return;

    runningRef.current = true;
    if (transitioningRef) transitioningRef.current = true;
    setPhase("in");

    const swapDelay = reduce ? 100 : 730;
    const endDelay = reduce ? 200 : 1080;

    const t1 = setTimeout(() => {
      const targetKey = latestRouteKeyRef.current;
      displayedKeyRef.current = targetKey;
      savedChildrenRef.current = latestChildrenRef.current;
      setDisplayedKey(targetKey);
      onRevealedRef.current?.(targetKey);
      setPhase("out");
    }, swapDelay);

    const t2 = setTimeout(() => {
      setPhase("idle");
      runningRef.current = false;
      if (transitioningRef) transitioningRef.current = false;

      if (latestRouteKeyRef.current !== displayedKeyRef.current) {
        const finalKey = latestRouteKeyRef.current;
        displayedKeyRef.current = finalKey;
        savedChildrenRef.current = latestChildrenRef.current;
        setDisplayedKey(finalKey);
        onRevealedRef.current?.(finalKey);
      }
    }, endDelay);

    timersRef.current.push(t1, t2);
  }, [routeKey, reduce, transitioningRef]);

  // Only show live children when idle on the current displayed route;
  // while fading in, keep previous route visible behind overlay to prevent flash.
  const canUpdateLive = phase !== "in" && routeKey === displayedKey;
  if (canUpdateLive) {
    savedChildrenRef.current = children;
  }

  const content = canUpdateLive ? children : savedChildrenRef.current;

  return (
    <>
      {content}

      {phase !== "idle" && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-auto"
        >
          {/* Full-screen black overlay */}
          <motion.div
            className="absolute inset-0 bg-black"
            initial={{ opacity: 0 }}
            animate={{ opacity: phase === "out" ? 0 : 1 }}
            transition={{
              duration: reduce ? 0.1 : phase === "out" ? 0.35 : 0.2,
              ease: "easeInOut",
            }}
          />

          {/* Bird + wordmark animation (skipped in reduced motion) */}
          {!reduce && (
            <div className="relative z-10 flex flex-col items-center justify-center gap-3">
              <motion.img
                src="/logo.png"
                alt=""
                draggable={false}
                className="h-14 w-auto object-contain"
                initial={{ x: -120, scale: 0.7, opacity: 0 }}
                animate={
                  phase === "out"
                    ? { x: 120, scale: 0.85, opacity: 0 }
                    : { x: 0, scale: 1, opacity: 1 }
                }
                transition={{
                  duration: phase === "out" ? 0.35 : 0.45,
                  ease: phase === "out" ? "easeIn" : "easeOut",
                }}
              />
              <motion.span
                className="text-xl font-bold tracking-tight text-white select-none"
                initial={{ opacity: 0 }}
                animate={{ opacity: phase === "out" ? 0 : 1 }}
                transition={{
                  duration: phase === "out" ? 0.28 : 0.3,
                  delay: phase === "out" ? 0 : 0.18,
                  ease: "easeOut",
                }}
              >
                Valtrixa
              </motion.span>
            </div>
          )}
        </div>
      )}
    </>
  );
}
