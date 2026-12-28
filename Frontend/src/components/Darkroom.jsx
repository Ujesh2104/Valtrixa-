import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Home,
  ImagePlus,
  MessageSquare,
  ScanSearch,
  Wand2,
  X,
} from 'lucide-react';
import { SMOOTH, SOFT_SPRING } from '../lib/motion';
import DarkroomAnalyzer from './DarkroomAnalyzer';
import DarkroomAssistant from './DarkroomAssistant';
import DarkroomHud from './DarkroomHud';
import DarkroomLens from './DarkroomLens';
import DarkroomRestore from './DarkroomRestore';
const SPROCKET_STYLE = {
  backgroundImage:
    'repeating-linear-gradient(90deg, rgba(255,255,255,0.22) 0 6px, transparent 6px 14px)',
};

const RAIL_MODES = [
  { id: 'restore', label: 'Restore', icon: Wand2 },
  { id: 'analyzer', label: 'Analyzer', icon: ScanSearch },
  { id: 'assistant', label: 'Assistant', icon: MessageSquare },
];

const PAGE_TITLES = {
  restore: 'Restore',
  analyzer: 'Analyzer',
  assistant: 'Assistant',
};

export default function Darkroom({
  activeStage = 'restore',
  assistantOpen = false,
  onSelectStage,
  onToggleAssistant,
  onCloseAssistant,
  onBackHome,
  sessionPhotos,
  activePhoto,
  onSelectSessionPhoto,
  onRemoveSessionPhoto,
  uploadError,
  onFileSelected,
  onSelectSample,
  restoreMode,
  onRestoreModeChange,
  blurAngle,
  onBlurAngleChange,
  blurLength,
  onBlurLengthChange,
  onRunProcess,
  onRetryAnalyze,
  onSendMessage,
  assistantMessages = [],
  assistantIsReplying = false,
  assistantError = '',
  assistantIsDemo = true,
  fileInputRef,
}) {
  const reduce = useReducedMotion();
  const [isDragOver, setIsDragOver] = useState(false);

  const activeRailId = assistantOpen ? 'assistant' : activeStage;

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && onFileSelected) {
      onFileSelected(file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragOver(false);
    }
  };

  const openFilePicker = () => {
    fileInputRef?.current?.click();
  };

  const handleRailClick = (id) => {
    if (id === 'assistant') {
      onToggleAssistant();
    } else {
      onSelectStage(id);
    }
  };

  const showDemoTag = activePhoto?.analysis
    ? Boolean(activePhoto.analysis.isDemo)
    : !import.meta.env.VITE_API_URL;

  return (
    <div className="flex min-h-[100svh] flex-col bg-[#0A0A0A] pb-[72px] font-sans text-white overflow-x-clip md:h-screen md:overflow-hidden md:pb-0 md:pl-[72px]">
      {/* Desktop 72px Left Icon Rail */}
      <motion.aside
        initial={reduce ? { opacity: 0 } : { opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ ...SMOOTH, delay: 0 }}
        aria-label="The Darkroom navigation"
        className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-[72px] md:flex-col md:items-center md:justify-between md:border-r md:border-white/10 md:bg-[#111114] md:py-5"
      >
        <div className="flex flex-col items-center gap-6">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="Valtrixa Home"
            className="group relative flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] transition-colors hover:border-white/25 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EC4899]"
          >
            <img src="/logo.png" alt="Valtrixa" width={519} height={344} className="h-7 w-auto object-contain" />
            <span
              role="tooltip"
              className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-[#111114] px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
            >
              Valtrixa
            </span>
          </button>

          <nav className="flex flex-col items-center gap-2.5" aria-label="Darkroom tools">
            {RAIL_MODES.map((item) => {
              const Icon = item.icon;
              const active = activeRailId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleRailClick(item.id)}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative flex h-11 w-11 items-center justify-center rounded-xl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EC4899] ${
                    active ? 'text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="darkroom-rail-marker"
                      transition={reduce ? { duration: 0.15 } : SOFT_SPRING}
                      className="absolute inset-0 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#EC4899]"
                    />
                  )}
                  <Icon className="relative z-10 h-5 w-5" />
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-40 -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-[#111114] px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          aria-label="Back to Home"
          className="group relative flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-zinc-400 transition-colors hover:border-white/25 hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EC4899]"
        >
          <Home className="h-5 w-5" />
          <span
            role="tooltip"
            className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-40 -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-[#111114] px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            Home
          </span>
        </button>
      </motion.aside>

      {/* Mobile Bottom Bar */}
      <nav
        aria-label="Darkroom mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-white/10 bg-[#111114] px-2 py-2 md:hidden"
      >
        {RAIL_MODES.map((item) => {
          const Icon = item.icon;
          const active = activeRailId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleRailClick(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center gap-1 rounded-xl px-4 py-1.5 text-[11px] font-medium cursor-pointer ${
                active ? 'text-white' : 'text-zinc-400'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="darkroom-mobile-marker"
                  transition={reduce ? { duration: 0.15 } : SOFT_SPRING}
                  className="absolute inset-x-2 top-0 h-[2px] rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899]"
                />
              )}
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={onBackHome}
          className="flex flex-col items-center gap-1 rounded-xl px-4 py-1.5 text-[11px] font-medium text-zinc-400 hover:text-white cursor-pointer"
        >
          <Home className="h-4 w-4" />
          <span>Home</span>
        </button>
      </nav>

      {/* Slim Top Bar */}
      <motion.header
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SMOOTH, delay: reduce ? 0 : 0.1 }}
        className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#0A0A0A] px-4 py-2.5 sm:px-6"
      >
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="" width={519} height={344} className="h-6 w-auto object-contain md:hidden" />
          <h1 className="font-serif text-2xl sm:text-[26px] leading-none tracking-tight text-white">
            {PAGE_TITLES[activeRailId] || 'Restore'}
          </h1>
          {showDemoTag && (
            <span className="rounded-full border border-white/10 bg-[#111114] px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
              Demo result
            </span>
          )}
        </div>

        <motion.button
          type="button"
          whileTap={reduce ? undefined : { scale: 0.97 }}
          transition={SOFT_SPRING}
          onClick={openFilePicker}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#111114] px-3.5 py-1.5 text-xs sm:text-sm font-medium text-white transition-colors hover:border-white/25 hover:bg-white/[0.06] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EC4899]"
        >
          <ImagePlus className="h-4 w-4 text-zinc-300" />
          <span>New photo</span>
        </motion.button>
      </motion.header>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && onFileSelected) onFileSelected(file);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Main Darkroom Content (fits 100vh on desktop) */}
      <main className="flex flex-1 min-h-0 flex-col gap-3 p-3 sm:p-4">
        <div className="flex flex-1 min-h-0 flex-col gap-3 lg:flex-row">
          {/* Primary Left/Center Stage */}
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SMOOTH, delay: reduce ? 0 : 0.2 }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className="flex flex-1 min-w-0 min-h-0 flex-col gap-3"
          >
            {!activePhoto ? (
              <div
                className={`relative flex flex-1 min-h-[380px] flex-col items-center justify-center overflow-hidden rounded-2xl border bg-[#111114] p-4 sm:p-6 transition-colors ${
                  isDragOver ? 'border-[#EC4899]/70' : 'border-white/10'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-4 top-4 z-10 h-6 w-6 rounded-tl-sm border-l-2 border-t-2 border-white/30"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-4 top-4 z-10 h-6 w-6 rounded-tr-sm border-r-2 border-t-2 border-white/30"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-4 left-4 z-10 h-6 w-6 rounded-bl-sm border-b-2 border-l-2 border-white/30"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-4 right-4 z-10 h-6 w-6 rounded-br-sm border-b-2 border-r-2 border-white/30"
                />

                <DarkroomLens
                  restoreMode={restoreMode}
                  onRestoreModeChange={onRestoreModeChange}
                  isDragOver={isDragOver}
                  onPickFile={openFilePicker}
                  onSelectSample={onSelectSample}
                  uploadError={uploadError}
                />
              </div>
            ) : (
              <>
                {uploadError && (
                  <p
                    role="alert"
                    className="shrink-0 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-200"
                  >
                    {uploadError}
                  </p>
                )}

                {/* HUD Strip Outside Photo (hidden while initial scan runs) */}
                {!activePhoto.isAnalyzing && activePhoto.analysis && (
                  <DarkroomHud
                    analysis={activePhoto.analysis}
                    isProcessing={activePhoto.isProcessing}
                    processResult={activePhoto.processResult}
                    restoreMode={restoreMode}
                  />
                )}

                {/* Active Stage Workspace with cross-fade on mode switch */}
                <AnimatePresence mode="wait" initial={false}>
                  {activeStage === 'analyzer' ? (
                    <motion.div
                      key="stage-analyzer"
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      transition={SOFT_SPRING}
                      className="flex flex-1 min-h-0 flex-col"
                    >
                      <DarkroomAnalyzer
                        activePhoto={activePhoto}
                        analysis={activePhoto.analysis}
                        isAnalyzing={activePhoto.isAnalyzing}
                        analysisError={activePhoto.analysisError}
                        onRetryAnalyze={() => onRetryAnalyze(activePhoto.id)}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="stage-restore"
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      transition={SOFT_SPRING}
                      className="flex flex-1 min-h-0 flex-col"
                    >
                      <DarkroomRestore
                        activePhoto={activePhoto}
                        mode={restoreMode}
                        onModeChange={onRestoreModeChange}
                        blurAngle={blurAngle}
                        onBlurAngleChange={onBlurAngleChange}
                        blurLength={blurLength}
                        onBlurLengthChange={onBlurLengthChange}
                        isAnalyzing={activePhoto.isAnalyzing}
                        analysisError={activePhoto.analysisError}
                        analysis={activePhoto.analysis}
                        isProcessing={activePhoto.isProcessing}
                        processError={activePhoto.processError}
                        processResult={activePhoto.processResult}
                        processedUrl={activePhoto.processedUrl}
                        onRunProcess={onRunProcess}
                        onRetryAnalyze={() => onRetryAnalyze(activePhoto.id)}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}
          </motion.div>

          {/* Right Sliding Assistant Panel (shrinks stage side-by-side on desktop) */}
          <AnimatePresence initial={false}>
            {assistantOpen && (
              <DarkroomAssistant
                activePhoto={activePhoto}
                analysis={activePhoto?.analysis}
                messages={activePhoto ? activePhoto.messages || [] : assistantMessages}
                isReplying={
                  activePhoto ? Boolean(activePhoto.isReplying) : Boolean(assistantIsReplying)
                }
                error={activePhoto ? activePhoto.chatError || '' : assistantError}
                isDemo={
                  activePhoto
                    ? Boolean(activePhoto.analysis?.isDemo) && assistantIsDemo
                    : assistantIsDemo
                }
                onSendMessage={onSendMessage}
                onClose={onCloseAssistant}
              />
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Film-Strip Contact Sheet */}
        {sessionPhotos.length > 0 && (
          <section
            aria-label="Session contact sheet"
            className="shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#111114] px-3 py-1.5"
          >
            <div className="h-1.5 w-full opacity-60" style={SPROCKET_STYLE} />
            <div className="dark-scrollbar flex items-center gap-2.5 overflow-x-auto py-2">
              <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500 pr-1">
                Contact Sheet
              </span>
              <AnimatePresence initial={false}>
                {sessionPhotos.map((item, idx) => {
                  const isActive = item.id === activePhoto?.id;
                  return (
                    <motion.div
                      key={item.id}
                      layout={!reduce}
                      initial={
                        reduce
                          ? { opacity: 0 }
                          : { opacity: 0, x: 28, scale: 0.92 }
                      }
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={
                        reduce
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.85 }
                      }
                      transition={SOFT_SPRING}
                      className={`group relative flex shrink-0 items-center gap-2 rounded-xl border p-1 pr-7 transition-colors ${
                        isActive
                          ? 'border-[#EC4899] bg-[#0A0A0A]'
                          : 'border-white/10 bg-[#0A0A0A]/60 hover:border-white/25'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectSessionPhoto(item.id)}
                        className="flex items-center gap-2 text-left cursor-pointer"
                      >
                        <img
                          src={item.url}
                          alt={item.name}
                          width={1344}
                          height={756}
                          loading="lazy"
                          decoding="async"
                          className="h-9 w-12 rounded-lg object-cover"
                        />
                        <div className="max-w-[100px]">
                          <p className="text-[10px] text-zinc-500">
                            #{String(idx + 1).padStart(2, '0')}
                          </p>
                          <p className="truncate text-xs font-medium text-white">
                            {item.name}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveSessionPhoto(item.id)}
                        aria-label={`Remove ${item.name} from contact sheet`}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
            <div className="h-1.5 w-full opacity-60" style={SPROCKET_STYLE} />
          </section>
        )}
      </main>
    </div>
  );
}
