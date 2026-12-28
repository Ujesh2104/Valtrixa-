import { useEffect, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { SMOOTH } from "../lib/motion";

/**
 * Counts up numeric tokens inside a metric string (e.g. "78/100", "92%", "28° · 22px")
 * when results arrive. With prefers-reduced-motion on, displays the final value immediately.
 */
export default function CountUpText({ value }) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const str = String(value ?? "");
    const matches = [...str.matchAll(/\d+/g)];

    if (reduce || matches.length === 0) {
      setDisplay(str);
      return undefined;
    }

    const targets = matches.map((m) => Number(m[0]));
    const controls = animate(0, 1, {
      ...SMOOTH,
      onUpdate: (progress) => {
        let idx = 0;
        const next = str.replace(/\d+/g, () => {
          const val = Math.round(targets[idx] * progress);
          idx += 1;
          return String(val);
        });
        setDisplay(next);
      },
    });

    return () => controls.stop();
  }, [value, reduce]);

  return <>{display}</>;
}
