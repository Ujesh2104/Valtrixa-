import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ImagePlus,
  Menu,
  MessageSquare,
  ScanSearch,
  Wand2,
  X,
} from 'lucide-react';
import ValtrixaLogo from './ValtrixaLogo';

const GRADIENT_BG = 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)';

function SidebarContent({
  activePage,
  onGoRestore,
  onGoAnalyzer,
  onOpenAssistant,
  onBackHome,
  showClose = false,
  onClose,
  layoutPrefix = 'desktop',
}) {
  const reduce = useReducedMotion();

  const navItems = [
    {
      id: 'restore',
      label: 'Restore',
      icon: Wand2,
      onClick: () => {
        onClose?.();
        if (activePage !== 'restore') onGoRestore();
      },
    },
    {
      id: 'analyzer',
      label: 'Analyzer',
      icon: ScanSearch,
      onClick: () => {
        onClose?.();
        if (activePage !== 'analyzer') onGoAnalyzer();
      },
    },
    {
      id: 'assistant',
      label: 'Assistant',
      icon: MessageSquare,
      onClick: () => {
        onClose?.();
        if (activePage !== 'assistant') onOpenAssistant();
      },
    },
  ];

  return (
    <div className="flex h-full flex-col bg-black px-5 py-6 text-white">
      <div className="flex items-center justify-between gap-2 px-1">
        <motion.button
          type="button"
          whileTap={reduce ? undefined : { scale: 0.97 }}
          transition={{ duration: 0.2 }}
          onClick={() => {
            onClose?.();
            onBackHome();
          }}
          className="text-left cursor-pointer"
          aria-label="Valtrixa home"
        >
          <ValtrixaLogo />
        </motion.button>
        {showClose && (
          <motion.button
            type="button"
            whileTap={reduce ? undefined : { scale: 0.97 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-label="Close sidebar menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-800 text-neutral-300 hover:bg-neutral-900 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </motion.button>
        )}
      </div>

      <nav aria-label="Dashboard navigation" className="mt-8 flex flex-col gap-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.id === activePage;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={reduce ? undefined : { scale: 0.97 }}
              transition={{ duration: 0.2 }}
              onClick={item.onClick}
              className={`relative flex w-full items-center gap-3 rounded-[16px] px-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-white'
                  : 'text-neutral-300 hover:bg-neutral-900 hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={`dashboard-active-${layoutPrefix}`}
                  style={{ background: GRADIENT_BG }}
                  transition={{
                    duration: reduce ? 0.2 : 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute inset-0 rounded-[16px]"
                />
              )}
              <Icon className="relative z-10 h-4 w-4 shrink-0" />
              <span className="relative z-10">{item.label}</span>
            </motion.button>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-neutral-900 pt-6">
        <motion.button
          type="button"
          whileTap={reduce ? undefined : { scale: 0.97 }}
          transition={{ duration: 0.2 }}
          onClick={() => {
            onClose?.();
            onBackHome();
          }}
          className="flex w-full items-center gap-3 rounded-[16px] border border-neutral-800 bg-neutral-950 px-4 py-3 text-sm font-medium text-neutral-200 transition-colors hover:border-neutral-700 hover:bg-neutral-900 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span>Back to Home</span>
        </motion.button>
      </div>
    </div>
  );
}

export default function DashboardSidebar({
  activePage,
  onGoRestore,
  onGoAnalyzer,
  onOpenAssistant,
  onBackHome,
  mobileActionLabel,
  onMobileActionClick,
}) {
  const reduce = useReducedMotion();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      {/* Fixed Left Sidebar (240px on md+) */}
      <aside className="hidden bg-black md:fixed md:inset-y-0 md:left-0 md:z-30 md:block md:w-[240px]">
        <SidebarContent
          activePage={activePage}
          onGoRestore={onGoRestore}
          onGoAnalyzer={onGoAnalyzer}
          onOpenAssistant={onOpenAssistant}
          onBackHome={onBackHome}
          layoutPrefix="desktop"
        />
      </aside>

      {/* Mobile Header Bar */}
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 md:hidden">
        <div className="flex items-center gap-3">
          <motion.button
            type="button"
            whileTap={reduce ? undefined : { scale: 0.97 }}
            transition={{ duration: 0.2 }}
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="flex h-9 w-9 items-center justify-center rounded-[16px] border border-neutral-200 bg-white text-[#111111] shadow-[0_2px_8px_rgba(17,17,17,0.06)] cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </motion.button>
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="Valtrixa" className="h-6 w-auto object-contain" />
            <span className="text-base font-bold tracking-tight text-[#111111]">Valtrixa</span>
          </div>
        </div>
        <motion.button
          type="button"
          whileTap={reduce ? undefined : { scale: 0.97 }}
          transition={{ duration: 0.2 }}
          onClick={onMobileActionClick}
          className="inline-flex items-center gap-1.5 rounded-[16px] border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-[#111111] shadow-[0_2px_8px_rgba(17,17,17,0.06)] cursor-pointer"
        >
          <ImagePlus className="h-3.5 w-3.5" />
          <span>{mobileActionLabel}</span>
        </motion.button>
      </div>

      {/* Mobile Slide-in Sidebar Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/45"
          />
          <aside className="relative z-10 h-full w-[240px] bg-black shadow-[0_20px_48px_rgba(0,0,0,0.35)]">
            <SidebarContent
              activePage={activePage}
              onGoRestore={onGoRestore}
              onGoAnalyzer={onGoAnalyzer}
              onOpenAssistant={onOpenAssistant}
              onBackHome={onBackHome}
              showClose
              onClose={() => setDrawerOpen(false)}
              layoutPrefix="mobile"
            />
          </aside>
        </div>
      )}
    </>
  );
}
