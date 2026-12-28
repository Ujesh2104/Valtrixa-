import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function NavLogo({ route, src }) {
  const last = useRef(route);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (last.current === route) return;
    last.current = route;
    setShow(true);
    const id = setTimeout(() => setShow(false), 1000);
    return () => clearTimeout(id);
  }, [route]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          exit={{ opacity: 0 }} transition={{ duration: 0.35 }}
          className="pointer-events-none fixed inset-0 z-[9001] flex
                     items-center justify-center bg-[#0A0A0A]">
          <motion.img src={src} alt=""
            initial={{ scale: 0.7, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="h-24 w-24 object-contain" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
