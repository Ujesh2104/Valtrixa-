import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useLenis } from 'lenis/react';
import { Menu, X } from 'lucide-react';
import ValtrixaLogo from './ValtrixaLogo';

const NAV_LINKS = [
  { label: 'Restore', href: '#focus-report', action: 'report' },
  { label: 'Analyzer', href: '#focus-report', action: 'report' },
  { label: 'Assistant', href: '#assistant', action: 'assistant' },
];

const SPRING_TRANSITION = {
  type: 'spring',
  stiffness: 120,
  damping: 24,
  mass: 0.9,
};

export default function Navbar({ onSignInClick, onReportClick, onAssistantClick }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hovered, setHovered] = useState(null);
  const [fresh, setFresh] = useState(true);
  const prefersReducedMotion = useReducedMotion();
  const lenis = useLenis();

  const handleNavClick = (e, item) => {
    e.preventDefault();
    setMobileOpen(false);
    if (item.action === 'assistant') {
      if (onAssistantClick) onAssistantClick();
      return;
    }
    if (lenis) {
      lenis.scrollTo('#focus-report');
      return;
    }
    if (onReportClick) {
      onReportClick();
      return;
    }
    document.getElementById('focus-report')?.scrollIntoView({ behavior: 'auto', block: 'start' });
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 w-full pt-4 sm:pt-5">
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8">
        <motion.nav
          initial={prefersReducedMotion ? false : { opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_TRANSITION}
          aria-label="Primary navigation"
          className="w-full rounded-2xl border border-white/10 bg-[#121216]/80 px-4 py-2.5 sm:px-5 sm:py-3 shadow-[0_10px_36px_rgba(0,0,0,0.55)] backdrop-blur-xl"
        >
        <div className="flex items-center justify-between gap-4">
          <a
            href="#top"
            onClick={(e) => {
              if (lenis) {
                e.preventDefault();
                lenis.scrollTo(0);
              }
            }}
            className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500"
          >
            <ValtrixaLogo />
          </a>

          {/* Desktop links */}
          <div
            className="hidden md:flex items-center gap-8"
            onMouseLeave={() => setHovered(null)}
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => handleNavClick(e, item)}
                onMouseEnter={() => {
                  setFresh(hovered === null);
                  setHovered(item.label);
                }}
                onFocus={() => {
                  setFresh(hovered === null);
                  setHovered(item.label);
                }}
                onBlur={() => setHovered(null)}
                className="relative py-1 text-sm font-medium text-zinc-300 transition-colors duration-200 hover:text-white"
              >
                {item.label}
                {hovered === item.label && (
                  <motion.span
                    layoutId="nav-line"
                    className="absolute -bottom-1 left-1/4 right-1/4 h-[1.5px] rounded-full bg-gradient-to-r from-violet-600 to-pink-500"
                    style={{ originX: 0 }}
                    initial={fresh ? { scaleX: 0 } : false}
                    animate={{ scaleX: 1 }}
                    transition={{
                      scaleX: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
                      layout: { type: 'spring', stiffness: 120, damping: 24, mass: 0.9 },
                    }}
                  />
                )}
              </a>
            ))}
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2.5">
            <motion.button
              type="button"
              onClick={onSignInClick}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
              transition={SPRING_TRANSITION}
              className="hidden sm:inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] px-4 py-1.5 text-sm font-medium text-white transition-colors duration-200 hover:border-violet-400/60 hover:bg-white/[0.08] cursor-pointer"
            >
              Get Started
            </motion.button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-200 transition-colors hover:bg-white/[0.08] md:hidden cursor-pointer"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden md:hidden"
            >
              <div className="mt-3 flex flex-col gap-1 border-t border-white/10 pt-3">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white"
                  >
                    {item.label}
                  </a>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    if (onSignInClick) onSignInClick();
                  }}
                  className="mt-1.5 inline-flex w-full items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] px-4 py-2 text-sm font-medium text-white transition-colors hover:border-violet-400/60 hover:bg-white/[0.09] sm:hidden cursor-pointer"
                >
                  Get Started
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        </motion.nav>
      </div>
    </header>
  );
}
