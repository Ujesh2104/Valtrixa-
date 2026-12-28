import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  CheckCircle2,
  Download,
  Flame,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { downloadReportPdf } from '../services/api';
import CountUpText from './CountUpText';
import DarkroomStageShell from './DarkroomStageShell';

const SPRING = { type: 'spring', stiffness: 120, damping: 24, mass: 0.9 };
const SCAN_STEPS = [
  'Sampling pixel spread...',
  'Building blur heatmap...',
  'Estimating motion vectors...',
];

export default function DarkroomAnalyzer({
  activePhoto,
  analysis,
  isAnalyzing,
  analysisError,
  onRetryAnalyze,
}) {
  const reduce = useReducedMotion();
  const stageRef = useRef(null);
  const [heatmapOn, setHeatmapOn] = useState(true);
  const [heatmapOpacity, setHeatmapOpacity] = useState(75);
  const [loupe, setLoupe] = useState(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [scanStepIdx, setScanStepIdx] = useState(0);

  useEffect(() => {
    setPdfError('');
    setLoupe(null);
  }, [activePhoto?.id]);

  useEffect(() => {
    if (!isAnalyzing) {
      setScanStepIdx(0);
      return undefined;
    }
    const timer = setInterval(() => {
      setScanStepIdx((i) => (i + 1) % SCAN_STEPS.length);
    }, 350);
    return () => clearInterval(timer);
  }, [isAnalyzing]);

  const handlePointerMove = (e) => {
    if (e.pointerType === 'touch' || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
      setLoupe(null);
      return;
    }
    setLoupe({ x, y, w: rect.width, h: rect.height });
  };

  const handleDownloadPdf = async () => {
    if (isAnalyzing || !analysis || pdfBusy || !activePhoto) return;
    try {
      setPdfError('');
      setPdfBusy(true);
      await downloadReportPdf(
        { ...activePhoto, src: activePhoto.src || activePhoto.url },
        analysis
      );
    } catch (err) {
      setPdfError(err?.message || 'Could not create the PDF. Try again.');
    } finally {
      setPdfBusy(false);
    }
  };

  const zoom = 2.2;
  const cols = analysis?.heatmap?.cols || 12;
  const rows = analysis?.heatmap?.rows || 8;
  const values = analysis?.heatmap?.values || [];
  const isSharp = analysis?.status === 'sharp';

  return (
    <div className="flex flex-1 min-h-0 flex-col gap-3 lg:flex-row">
      {/* Left Viewer Stage with Dynamic Heatmap, Vectors, Magnifier */}
      <DarkroomStageShell photoKey={activePhoto?.id}>
        {analysisError ? (
          <div
            role="alert"
            className="flex max-w-md flex-col items-center gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-5 py-4 text-center text-xs text-rose-200"
          >
            <p>{analysisError}</p>
            {onRetryAnalyze && (
              <button
                type="button"
                onClick={onRetryAnalyze}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-500/30 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retry scan
              </button>
            )}
          </div>
        ) : (
          <div
            ref={stageRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setLoupe(null)}
            className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-[#0A0A0A]"
          >
            <img
              src={activePhoto.url}
              alt={activePhoto.name}
              draggable={false}
              className="h-full w-full object-contain select-none"
            />

            {/* Dynamic Heatmap from analysis.heatmap (fades in like developing print) */}
            {heatmapOn && !isAnalyzing && values.length > 0 && (
              <motion.svg
                key={`heat-${analysis.id}`}
                viewBox={`0 0 ${cols * 20} ${rows * 20}`}
                preserveAspectRatio="none"
                aria-hidden="true"
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                animate={{ opacity: heatmapOpacity / 100, scale: 1 }}
                transition={{
                  duration: reduce ? 0.2 : 0.85,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ mixBlendMode: 'screen' }}
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <defs>
                  <radialGradient id="darkroomHeatHot">
                    <stop offset="0%" stopColor="#EC4899" stopOpacity="0.9" />
                    <stop offset="55%" stopColor="#A855F7" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="darkroomHeatWarm">
                    <stop offset="0%" stopColor="#A855F7" stopOpacity="0.72" />
                    <stop offset="60%" stopColor="#7C3AED" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
                  </radialGradient>
                </defs>
                {values.map((val, idx) => {
                  if (val < 0.14) return null;
                  const col = idx % cols;
                  const row = Math.floor(idx / cols);
                  const cx = (col + 0.5) * 20;
                  const cy = (row + 0.5) * 20;
                  const r = 15 + val * 18;
                  return (
                    <circle
                      key={idx}
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill={
                        val >= 0.62
                          ? 'url(#darkroomHeatHot)'
                          : 'url(#darkroomHeatWarm)'
                      }
                      opacity={Math.min(1, val)}
                    />
                  );
                })}
              </motion.svg>
            )}

            {/* Hover Loupe Magnifier */}
            {loupe && !isAnalyzing && !reduce && (
              <div
                aria-hidden="true"
                style={{
                  left: Math.max(0, Math.min(loupe.w - 136, loupe.x - 68)),
                  top: Math.max(0, Math.min(loupe.h - 136, loupe.y - 68)),
                  width: 136,
                  height: 136,
                  backgroundImage: `url(${activePhoto.url})`,
                  backgroundRepeat: 'no-repeat',
                  backgroundSize: `${loupe.w * zoom}px ${loupe.h * zoom}px`,
                  backgroundPosition: `${-(loupe.x * zoom - 68)}px ${-(
                    loupe.y * zoom -
                    68
                  )}px`,
                }}
                className="pointer-events-none absolute z-30 rounded-full border-2 border-[#EC4899] bg-[#0A0A0A] shadow-2xl"
              />
            )}

            {/* Scanning state with transform scan line + live step text */}
            {isAnalyzing && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 overflow-hidden bg-black/65">
                {!reduce && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ y: -180 }}
                    animate={{ y: 180 }}
                    transition={{
                      duration: 0.9,
                      repeat: Infinity,
                      repeatType: 'reverse',
                      ease: 'easeInOut',
                    }}
                    className="pointer-events-none absolute inset-x-0 z-10 h-[2px] bg-gradient-to-r from-[#7C3AED] to-[#EC4899]"
                  />
                )}
                <Loader2 className="h-6 w-6 animate-spin text-[#7C3AED]" />
                <motion.span
                  key={scanStepIdx}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="text-xs font-medium text-white"
                >
                  {SCAN_STEPS[scanStepIdx]}
                </motion.span>
              </div>
            )}

            <span className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-full border border-white/10 bg-[#0A0A0A]/85 px-2.5 py-0.5 text-[10px] text-zinc-300">
              Hover photo to magnify
            </span>
          </div>
        )}
      </DarkroomStageShell>

      {/* Analyzer Side Panel */}
      <motion.aside
        initial={reduce ? { opacity: 0 } : { opacity: 0, x: 18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ ...SPRING, delay: reduce ? 0 : 0.18 }}
        aria-label="Blur analyzer metrics"
        className="flex w-full shrink-0 flex-col rounded-2xl border border-white/10 bg-[#111114] p-4 sm:p-5 lg:h-full lg:w-[320px] min-h-0 overflow-hidden"
      >
        {/* Fixed Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 pb-3">
          <h2 className="font-serif text-xl leading-tight text-white">
            Optical Readout
          </h2>
          {analysis?.isDemo !== false && (
            <span className="rounded-full border border-white/10 bg-[#0A0A0A] px-2.5 py-0.5 text-[10px] font-medium text-zinc-300">
              Demo result
            </span>
          )}
        </div>

        {/* Scrollable Middle Details */}
        <div className="dark-scrollbar flex-1 min-h-0 space-y-3 overflow-y-auto py-3 pr-1">
          {isSharp && !isAnalyzing && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Photo is already sharp</span>
            </div>
          )}

          {/* Metrics Grid */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-white/10 bg-[#0A0A0A] p-3">
              <p className="text-[10px] uppercase tracking-wider text-zinc-400">
                Score
              </p>
              <p className="mt-1 text-lg font-semibold text-white">
                {isAnalyzing ? '–' : <CountUpText value={analysis?.score ?? '–'} />}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0A0A0A] p-3">
              <p className="text-[10px] uppercase tracking-wider text-zinc-400">
                Angle
              </p>
              <p className="mt-1 text-lg font-semibold text-white">
                {isAnalyzing ? (
                  '–'
                ) : (
                  <CountUpText value={`${analysis?.angle ?? 0}°`} />
                )}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0A0A0A] p-3">
              <p className="text-[10px] uppercase tracking-wider text-zinc-400">
                Length
              </p>
              <p className="mt-1 text-lg font-semibold text-white">
                {isAnalyzing ? (
                  '–'
                ) : (
                  <CountUpText value={`${analysis?.lengthPx ?? 0}px`} />
                )}
              </p>
            </div>
          </div>

          {/* Plain-English Verdict */}
          <div className="rounded-xl border border-white/10 bg-[#0A0A0A] p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Verdict
            </p>
            <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-zinc-200">
              {isAnalyzing
                ? 'Scanning motion vectors...'
                : analysis?.verdict || 'Upload or select a photo to inspect blur.'}
            </p>
          </div>

          {/* Overlays Controls */}
          <div className="space-y-3 rounded-xl border border-white/10 bg-[#0A0A0A] p-3.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                <Flame className="h-3.5 w-3.5 text-[#EC4899]" />
                Heatmap overlay
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={heatmapOn}
                onClick={() => setHeatmapOn((v) => !v)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  heatmapOn
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white'
                    : 'border border-white/10 bg-white/[0.04] text-zinc-400'
                }`}
              >
                {heatmapOn ? 'On' : 'Off'}
              </button>
            </div>

            <label className="block">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Heatmap opacity</span>
                <span className="text-zinc-200">{heatmapOpacity}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                disabled={!heatmapOn}
                value={heatmapOpacity}
                onChange={(e) => setHeatmapOpacity(Number(e.target.value))}
                aria-label="Heatmap opacity"
                className="mt-1.5 h-1 w-full cursor-pointer accent-[#EC4899] disabled:opacity-40"
              />
            </label>
          </div>
        </div>

        {/* Fixed Bottom Action */}
        <div className="shrink-0 border-t border-white/10 pt-3">
          <motion.button
            type="button"
            whileTap={
              !isAnalyzing && analysis && !pdfBusy && !reduce
                ? { scale: 0.97 }
                : undefined
            }
            transition={SPRING}
            disabled={isAnalyzing || !analysis || pdfBusy}
            onClick={handleDownloadPdf}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#EC4899] px-4 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            {pdfBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span>{pdfBusy ? 'Preparing...' : 'Download PDF'}</span>
          </motion.button>

          {pdfError && (
            <p
              role="alert"
              className="mt-2 text-center text-xs font-medium text-rose-300"
            >
              {pdfError}
            </p>
          )}
        </div>
      </motion.aside>
    </div>
  );
}
