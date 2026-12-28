import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  Camera,
  Download,
  Droplets,
  Flame,
  Loader2,
  MessageSquare,
  RotateCcw,
  ScanSearch,
  Send,
  SlidersHorizontal,
  Timer,
  Upload,
  Wand2,
} from 'lucide-react';
import { DEMO_BADGE } from '../services/api';
import { renderDirectionalBlurDataUrl, renderRestoredDataUrl } from '../utils/imageBlur';
import SplitCompare from './SplitCompare';

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];
const SPRING_TRANSITION = {
  type: 'spring',
  stiffness: 120,
  damping: 24,
  mass: 0.9,
};

const QUICK_ACTIONS = [
  'Why is my image blurry?',
  'What does this score mean?',
  'Back to panning blur',
];

export function BlurRestoreControls({
  activeImageSrc,
  activeImageName,
  uploadError,
  onFileSelected,
  onClearUpload,
  isCustomUpload,
  mode,
  onModeChange,
  blurLength,
  onBlurLengthChange,
  blurAngle,
  onBlurAngleChange,
  isProcessing,
  processResult,
  onRunProcess,
  fileInputRef,
  staticProgress = false,
  className = '',
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [deconvIntensity, setDeconvIntensity] = useState(78);
  const [previewBlurUrl, setPreviewBlurUrl] = useState('');
  const [downloadBusy, setDownloadBusy] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    if (!activeImageSrc) {
      setPreviewBlurUrl('');
      return undefined;
    }

    renderDirectionalBlurDataUrl(activeImageSrc, blurLength, blurAngle)
      .then((url) => {
        if (!cancelled) setPreviewBlurUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPreviewBlurUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [activeImageSrc, blurLength, blurAngle]);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && onFileSelected) {
      onFileSelected(file);
    }
  };

  const handleDownload = async () => {
    if (!activeImageSrc) return;
    try {
      setDownloadError('');
      setDownloadBusy(true);
      const outputUrl =
        mode === 'add-blur'
          ? await renderDirectionalBlurDataUrl(activeImageSrc, blurLength, blurAngle)
          : await renderRestoredDataUrl(activeImageSrc);

      const link = document.createElement('a');
      link.href = outputUrl;
      const baseName = (activeImageName || 'valtrixa-photo').replace(/\.[^.]+$/, '');
      link.download = `${baseName}-${mode === 'add-blur' ? 'blurred' : 'restored'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setDownloadError(err?.message || 'Download failed.');
    } finally {
      setDownloadBusy(false);
    }
  };

  const progressPct = processResult?.progress ?? (mode === 'restore' ? 84 : 100);

  return (
    <div className={`flex flex-col ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-violet-500/30 bg-violet-500/15 text-violet-300">
            <Droplets className="h-4 w-4" />
          </span>
          <h2 className="font-sans text-base font-semibold text-white">Blur &amp; Restore</h2>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium text-zinc-300">
          {DEMO_BADGE}
        </span>
      </div>

      {/* Mode Toggle: Restore vs Add blur */}
      <div className="mt-3.5 grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-[#0A0A0C] p-1">
        <button
          type="button"
          onClick={() => onModeChange('restore')}
          className={`rounded-lg py-1.5 text-xs font-medium cursor-pointer ${
            mode === 'restore'
              ? 'bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white shadow-sm'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          Restore
        </button>
        <button
          type="button"
          onClick={() => onModeChange('add-blur')}
          className={`rounded-lg py-1.5 text-xs font-medium cursor-pointer ${
            mode === 'add-blur'
              ? 'bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white shadow-sm'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          Add blur
        </button>
      </div>

      {/* Drag & drop upload bar */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`mt-3 flex items-center justify-between gap-2 rounded-xl border border-dashed px-3 py-2 text-xs cursor-pointer ${
          isDragOver
            ? 'border-[#EC4899] bg-[#EC4899]/10 text-white'
            : 'border-white/15 bg-white/[0.02] text-zinc-400 hover:border-violet-400/50 hover:text-zinc-200'
        }`}
      >
        <span className="flex items-center gap-2 truncate">
          <Upload className="h-3.5 w-3.5 shrink-0 text-violet-400" />
          <span className="truncate">
            {isCustomUpload ? activeImageName : 'Drop JPG, PNG, WebP (max 10 MB)'}
          </span>
        </span>
        {isCustomUpload ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClearUpload();
            }}
            aria-label="Reset to sample photo"
            className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] text-zinc-300 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        ) : (
          <span className="shrink-0 font-medium text-violet-300">Browse</span>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFileSelected(file);
            e.target.value = '';
          }}
          className="hidden"
        />
      </div>

      {uploadError && (
        <p className="mt-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-300">
          {uploadError}
        </p>
      )}

      {/* Before / After comparison preview */}
      <div className="mt-3 relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-[#0A0A0D]">
        {activeImageSrc ? (
          <SplitCompare
            beforeSrc={mode === 'add-blur' ? activeImageSrc : previewBlurUrl || undefined}
            afterSrc={mode === 'add-blur' ? previewBlurUrl || activeImageSrc : activeImageSrc}
            alt="Before and after comparison"
            beforeLabel="Before"
            afterLabel="After"
            showLabels
            blurPx={Math.max(3, blurLength / 5)}
            blurAngle={blurAngle}
            className="h-full w-full"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-zinc-500">
            <Upload className="h-5 w-5" />
            <span>Upload an image to begin</span>
          </div>
        )}

        {isProcessing && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-black/70 backdrop-blur-sm">
            <Loader2 className="h-6 w-6 animate-spin text-[#EC4899]" />
            <span className="text-xs font-medium text-zinc-200">
              {mode === 'restore' ? 'Restoring focus...' : 'Simulating motion blur...'}
            </span>
          </div>
        )}
      </div>

      {/* Progress Bar */}
      <div className="mt-3.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-zinc-400">Progress</span>
          <span className="font-semibold text-white">{progressPct}%</span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          {staticProgress ? (
            <div
              style={{ width: `${progressPct}%` }}
              className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899]"
            />
          ) : (
            <motion.div
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={SPRING_TRANSITION}
              className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899]"
            />
          )}
        </div>
      </div>

      {/* Sliders */}
      <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {mode === 'restore' && (
          <label className="block">
            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <span>Deconvolution</span>
              <span className="text-zinc-200">{deconvIntensity}%</span>
            </div>
            <input
              type="range"
              min={20}
              max={100}
              value={deconvIntensity}
              onChange={(e) => setDeconvIntensity(Number(e.target.value))}
              className="mt-1 h-1 w-full cursor-pointer accent-[#A855F7]"
            />
          </label>
        )}

        <label className="block">
          <div className="flex items-center justify-between text-[10px] text-zinc-400">
            <span>Motion Angle</span>
            <span className="text-zinc-200">{blurAngle}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={180}
            value={blurAngle}
            onChange={(e) => onBlurAngleChange(Number(e.target.value))}
            className="mt-1 h-1 w-full cursor-pointer accent-[#A855F7]"
          />
        </label>

        <label className={`block ${mode === 'add-blur' ? 'sm:col-span-2' : ''}`}>
          <div className="flex items-center justify-between text-[10px] text-zinc-400">
            <span>{mode === 'add-blur' ? 'Blur Length' : 'Kernel Size'}</span>
            <span className="text-zinc-200">{blurLength}px</span>
          </div>
          <input
            type="range"
            min={4}
            max={48}
            value={blurLength}
            onChange={(e) => onBlurLengthChange(Number(e.target.value))}
            className="mt-1 h-1 w-full cursor-pointer accent-[#EC4899]"
          />
        </label>
      </div>

      {downloadError && (
        <p className="mt-2 text-[11px] text-rose-300">{downloadError}</p>
      )}

      {/* Action buttons */}
      <div className="mt-auto pt-4 flex items-center gap-2">
        <button
          type="button"
          disabled={!activeImageSrc || isProcessing}
          onClick={onRunProcess}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#EC4899] px-3 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(168,85,247,0.3)] hover:opacity-95 disabled:opacity-50 cursor-pointer"
        >
          <Wand2 className="h-3.5 w-3.5" />
          {mode === 'restore' ? 'Run Restore' : 'Apply Blur'}
        </button>
        <button
          type="button"
          disabled={!activeImageSrc || downloadBusy}
          onClick={handleDownload}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-white hover:border-violet-400/50 hover:bg-white/[0.08] disabled:opacity-50 cursor-pointer"
        >
          {downloadBusy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          Download
        </button>
      </div>
    </div>
  );
}

export default function FeaturePanels({
  activeImageSrc,
  activeImageName,
  uploadError,
  onFileSelected,
  onClearUpload,
  isCustomUpload,
  mode,
  onModeChange,
  blurLength,
  onBlurLengthChange,
  blurAngle,
  onBlurAngleChange,
  isProcessing,
  processResult,
  onRunProcess,
  analysis,
  isAnalyzing,
  analysisError,
  messages,
  isReplying,
  onSendMessage,
  fileInputRef,
}) {
  const prefersReducedMotion = useReducedMotion();
  const [heatmapOn, setHeatmapOn] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const chatScrollRef = useRef(null);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isReplying]);

  const handleChatSubmit = (e) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || isReplying) return;
    setChatInput('');
    onSendMessage(trimmed);
  };

  const panelMotionProps = (delay = 0) => ({
    initial: prefersReducedMotion ? false : { opacity: 0, y: 24, filter: 'blur(8px)' },
    whileInView: { opacity: 1, y: 0, filter: 'blur(0px)' },
    viewport: { once: true, amount: 0.12 },
    transition: { duration: 0.65, delay: prefersReducedMotion ? 0 : delay, ease: EASE_OUT_EXPO },
  });

  const severityPoints = analysis?.severitySeries || [18, 36, 62, 84, 74, 48, 26];
  const severityPath = severityPoints
    .map((val, idx) => {
      const x = (idx / (severityPoints.length - 1)) * 120;
      const y = 46 - (val / 100) * 38;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  const severityArea = `${severityPath} L 120 48 L 0 48 Z`;

  const vectorPoints = analysis?.vectorFlow || [
    { x: 10, y: 38 },
    { x: 35, y: 26 },
    { x: 60, y: 34 },
    { x: 85, y: 18 },
    { x: 112, y: 24 },
  ];
  const vectorPath = vectorPoints
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
    .join(' ');

  return (
    <section
      aria-label="Valtrixa feature panels"
      className="relative z-20 mx-auto w-full max-w-[1280px] px-5 py-[120px] sm:px-8"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* ==================== PANEL 1: BLUR & RESTORE ==================== */}
        <motion.article
          id="restore"
          {...panelMotionProps(0)}
          className="flex flex-col rounded-2xl border border-white/10 bg-[#111115]/85 p-5 backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.55)] transition-colors hover:border-white/20"
        >
          <BlurRestoreControls
            activeImageSrc={activeImageSrc}
            activeImageName={activeImageName}
            uploadError={uploadError}
            onFileSelected={onFileSelected}
            onClearUpload={onClearUpload}
            isCustomUpload={isCustomUpload}
            mode={mode}
            onModeChange={onModeChange}
            blurLength={blurLength}
            onBlurLengthChange={onBlurLengthChange}
            blurAngle={blurAngle}
            onBlurAngleChange={onBlurAngleChange}
            isProcessing={isProcessing}
            processResult={processResult}
            onRunProcess={onRunProcess}
            fileInputRef={fileInputRef}
            className="flex-1"
          />
        </motion.article>

        {/* ==================== PANEL 2: BLUR ANALYZER ==================== */}
        <motion.article
          id="analyzer"
          {...panelMotionProps(0.08)}
          className="flex flex-col rounded-2xl border border-white/10 bg-[#111115]/85 p-5 backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.55)] transition-colors hover:border-white/20"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-fuchsia-500/30 bg-fuchsia-500/15 text-fuchsia-300">
                <ScanSearch className="h-4 w-4" />
              </span>
              <h2 className="font-sans text-base font-semibold text-white">Blur Analyzer</h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setHeatmapOn((prev) => !prev)}
                aria-pressed={heatmapOn}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                  heatmapOn
                    ? 'border-[#EC4899]/50 bg-[#EC4899]/15 text-pink-200'
                    : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'
                }`}
              >
                <Flame className="h-3 w-3" />
                Heatmap {heatmapOn ? 'On' : 'Off'}
              </button>
              <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                {DEMO_BADGE}
              </span>
            </div>
          </div>

          {analysisError ? (
            <div className="mt-4 flex-1 flex flex-col items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-center text-xs text-rose-200">
              {analysisError}
            </div>
          ) : (
            <>
              {/* Split Grid: Image + Vector/Heatmap Overlay | Vector Flow & Blur Severity */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
                {/* Left: Heatmap + Vector Grid Preview */}
                <div className="relative aspect-[4/3] sm:aspect-auto sm:col-span-7 overflow-hidden rounded-xl border border-white/10 bg-[#0A0A0D]">
                  {activeImageSrc ? (
                    <>
                      <img
                        src={activeImageSrc}
                        alt="Blur analyzer heatmap view"
                        className="h-full w-full object-cover"
                        style={{ filter: 'blur(1.8px)' }}
                      />

                      {/* Heatmap overlay of blurred areas */}
                      {heatmapOn && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                          style={{
                            background: `
                              radial-gradient(circle at 46% 48%, rgba(236,72,153,0.58) 0%, rgba(168,85,247,0.34) 28%, transparent 58%),
                              radial-gradient(circle at 66% 38%, rgba(124,58,237,0.48) 0%, transparent 44%),
                              radial-gradient(circle at 28% 60%, rgba(236,72,153,0.34) 0%, transparent 38%)
                            `,
                            mixBlendMode: 'screen',
                          }}
                        />
                      )}

                      {/* Motion vector field arrows */}
                      <svg
                        viewBox="0 0 180 135"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
                      >
                        {[24, 52, 80, 108].map((y) =>
                          [24, 60, 96, 132].map((x) => {
                            const angle = ((analysis?.motionAngle ?? 32) * Math.PI) / 180;
                            const len = 10;
                            const x2 = x + Math.cos(angle) * len;
                            const y2 = y - Math.sin(angle) * len;
                            return (
                              <g key={`${x}-${y}`} stroke="rgba(255,255,255,0.65)" strokeWidth="1">
                                <line x1={x} y1={y} x2={x2} y2={y2} />
                                <circle cx={x2} cy={y2} r="1.2" fill="#EC4899" stroke="none" />
                              </g>
                            );
                          })
                        )}
                      </svg>
                    </>
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                      No image loaded
                    </div>
                  )}

                  {isAnalyzing && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/70 backdrop-blur-sm">
                      <Loader2 className="h-5 w-5 animate-spin text-violet-400" />
                      <span className="text-[11px] text-zinc-200">Analyzing blur...</span>
                    </div>
                  )}
                </div>

                {/* Right: Vector Flow & Blur Severity Sparklines */}
                <div className="flex flex-col justify-between gap-2.5 sm:col-span-5">
                  <div className="rounded-xl border border-white/10 bg-[#0B0B0F] p-2.5">
                    <div className="flex items-center justify-between text-[10px] font-medium text-zinc-400">
                      <span>Vector Flow</span>
                      <span className="text-violet-300">
                        {analysis?.motionAngle ?? 32}°
                      </span>
                    </div>
                    <svg viewBox="0 0 120 48" className="mt-1.5 h-10 w-full overflow-visible">
                      <path
                        d={vectorPath}
                        fill="none"
                        stroke="url(#vectorFlowGrad)"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      {vectorPoints.map((pt, idx) => (
                        <circle
                          key={idx}
                          cx={pt.x}
                          cy={pt.y}
                          r="2.2"
                          fill={idx === vectorPoints.length - 1 ? '#EC4899' : '#A855F7'}
                        />
                      ))}
                      <defs>
                        <linearGradient id="vectorFlowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#7C3AED" />
                          <stop offset="100%" stopColor="#EC4899" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#0B0B0F] p-2.5">
                    <div className="flex items-center justify-between text-[10px] font-medium text-zinc-400">
                      <span>Blur Severity</span>
                      <span className="text-pink-300 font-semibold">
                        {analysis?.blurScore ?? 84}/100
                      </span>
                    </div>
                    <svg viewBox="0 0 120 48" className="mt-1.5 h-10 w-full">
                      <defs>
                        <linearGradient id="severityFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#EC4899" stopOpacity="0.45" />
                          <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path d={severityArea} fill="url(#severityFill)" />
                      <path
                        d={severityPath}
                        fill="none"
                        stroke="#EC4899"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Score + Direction + Length Pill Strip */}
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-[#0B0B0F] p-2.5">
                <div>
                  <span className="block text-[10px] text-zinc-400">Blur Score</span>
                  <span className="mt-0.5 block text-sm font-bold text-white">
                    {analysis?.blurScore ?? 84}
                    <span className="text-[11px] font-normal text-zinc-400">/100</span>
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-zinc-400">Direction</span>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-sm font-bold text-white">
                    <ArrowUpRight
                      className="h-3.5 w-3.5 text-[#EC4899]"
                      style={{ transform: `rotate(${45 - (analysis?.motionAngle ?? 32)}deg)` }}
                    />
                    {analysis?.motionAngle ?? 32}°
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-zinc-400">Blur Length</span>
                  <span className="mt-0.5 block text-sm font-bold text-white">
                    {analysis?.motionLengthPx ?? 28}px
                  </span>
                </div>
              </div>

              {/* Bottom Telemetry Row matching mockup */}
              <div className="mt-auto pt-4 grid grid-cols-3 gap-2 border-t border-white/10 text-[11px]">
                <div className="flex items-center gap-1.5 text-zinc-300">
                  <Timer className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  <div className="leading-tight">
                    <span className="block text-[10px] text-zinc-500">Exposure</span>
                    <span className="font-semibold text-white">{analysis?.exposure ?? '1/20s'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-zinc-300">
                  <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  <div className="leading-tight">
                    <span className="block text-[10px] text-zinc-500">Est. Motion</span>
                    <span className="font-semibold text-white">
                      {analysis?.motionLengthPx ?? 28}px
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-zinc-300">
                  <Camera className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  <div className="leading-tight truncate">
                    <span className="block text-[10px] text-zinc-500">Camera Shake</span>
                    <span className="font-semibold text-white truncate">
                      {analysis?.cameraShake ?? 'Handheld'}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </motion.article>

        {/* ==================== PANEL 3: AI ASSISTANT ==================== */}
        <motion.article
          id="assistant"
          {...panelMotionProps(0.16)}
          className="flex flex-col rounded-2xl border border-white/10 bg-[#111115]/85 p-5 backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.55)] transition-colors hover:border-white/20"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-pink-500/30 bg-pink-500/15 text-pink-300">
                <MessageSquare className="h-4 w-4" />
              </span>
              <h2 className="font-sans text-base font-semibold text-white">AI Assistant</h2>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium text-zinc-300">
              {DEMO_BADGE}
            </span>
          </div>

          {/* Chat Thread */}
          <div
            ref={chatScrollRef}
            className="mt-4 flex-1 min-h-[185px] max-h-[225px] space-y-2.5 overflow-y-auto rounded-xl border border-white/10 bg-[#0B0B0F] p-3"
          >
            {messages.length === 0 ? (
              <div className="flex h-full items-center justify-center text-center text-xs text-zinc-500">
                Ask anything about your image&apos;s blur score or motion trajectory.
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white shadow-sm'
                        : 'border border-white/10 bg-white/[0.05] text-zinc-200'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))
            )}

            {isReplying && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-zinc-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-400" />
                  Thinking...
                </div>
              </div>
            )}
          </div>

          {/* Input Form */}
          <form onSubmit={handleChatSubmit} className="mt-3">
            <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#0B0B0F] px-3 py-2 focus-within:border-violet-500/60">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder='Ask Assistant: "How can I fix panning blur?"'
                className="w-full bg-transparent text-xs text-white placeholder:text-zinc-500 outline-none"
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || isReplying}
                aria-label="Send message to AI Assistant"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white transition-opacity hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>

          {/* Quick Actions matching mockup & user corrected labels */}
          <div className="mt-3">
            <span className="block text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Quick Actions
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {QUICK_ACTIONS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isReplying}
                  onClick={() => onSendMessage(prompt)}
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-300 transition-colors hover:border-violet-400/50 hover:bg-white/[0.07] hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </motion.article>
      </div>
    </section>
  );
}
