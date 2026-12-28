import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  CheckCircle2,
  Download,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
  Wand2,
} from 'lucide-react';
import {
  renderDirectionalBlurDataUrl,
  renderRestoredDataUrl,
} from '../utils/imageBlur';
import { SMOOTH, SOFT_SPRING } from '../lib/motion';
import DarkroomStageShell from './DarkroomStageShell';
const SCAN_STEPS = [
  'Reading exposure & edge contrast...',
  'Mapping blur heatmap grid...',
  'Estimating motion blur kernel...',
];

export default function DarkroomRestore({
  activePhoto,
  mode,
  onModeChange,
  blurAngle,
  onBlurAngleChange,
  blurLength,
  onBlurLengthChange,
  isAnalyzing,
  analysisError,
  analysis,
  isProcessing,
  processError,
  processResult,
  processedUrl,
  onRunProcess,
  onRetryAnalyze,
}) {
  const reduce = useReducedMotion();
  const [previewBlurUrl, setPreviewBlurUrl] = useState('');
  const [downloadBusy, setDownloadBusy] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const [scanStepIdx, setScanStepIdx] = useState(0);

  useEffect(() => {
    setDownloadError('');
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

  useEffect(() => {
    let cancelled = false;
    if (!activePhoto?.url || mode !== 'add-blur') {
      setPreviewBlurUrl('');
      return undefined;
    }
    renderDirectionalBlurDataUrl(activePhoto.url, blurLength, blurAngle)
      .then((url) => {
        if (!cancelled) setPreviewBlurUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPreviewBlurUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [activePhoto?.url, mode, blurLength, blurAngle]);

  const demoTag = analysis?.isDemo ? 'Demo result' : '';
  const restoredSrc = processedUrl || analysis?.restoredUrl || '';

  const isSharpPhoto = analysis?.status === 'sharp';
  const hasResult = Boolean(processResult);
  const isRestoreMode = mode === 'restore';
  const hasRestoredOutput = isRestoreMode
    ? Boolean(restoredSrc)
    : Boolean(processedUrl || previewBlurUrl);

  const handleDownload = async () => {
    if (!hasResult || !hasRestoredOutput || downloadBusy) return;
    try {
      setDownloadError('');
      setDownloadBusy(true);
      const outputUrl =
        processedUrl && processedUrl.startsWith('blob:')
          ? processedUrl
          : processResult.mode === 'add-blur'
          ? await renderDirectionalBlurDataUrl(
              activePhoto.url,
              blurLength,
              blurAngle,
              demoTag
            )
          : await renderRestoredDataUrl(restoredSrc, demoTag);

      const link = document.createElement('a');
      link.href = outputUrl;
      const base = (activePhoto.name || 'valtrixa-photo').replace(/\.[^.]+$/, '');
      link.download = `${base}-${
        processResult.mode === 'add-blur' ? 'blurred' : 'restored'
      }${demoTag ? '-demo' : ''}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setDownloadError(err?.message || 'Could not export image.');
    } finally {
      setDownloadBusy(false);
    }
  };

  const canProcess =
    !isAnalyzing &&
    !isProcessing &&
    Boolean(activePhoto?.url) &&
    !(isRestoreMode && isSharpPhoto);
  const canDownload =
    hasResult && hasRestoredOutput && !isProcessing && !downloadBusy;

  return (
    <div className="flex flex-1 min-h-0 flex-col gap-3">
      {/* Stage Canvas inside interactive viewfinder shell */}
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
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-[#0A0A0A]">
            {isAnalyzing ? (
              <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
                <img
                  src={activePhoto.url}
                  alt={activePhoto.name}
                  className="max-h-full max-w-full object-contain opacity-45"
                />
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
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55">
                  <Loader2 className="h-6 w-6 animate-spin text-[#EC4899]" />
                  <motion.p
                    key={scanStepIdx}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="text-xs font-medium text-white"
                  >
                    {SCAN_STEPS[scanStepIdx]}
                  </motion.p>
                </div>
              </div>
            ) : isProcessing ? (
              <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
                <motion.img
                  src={restoredSrc || activePhoto.url}
                  alt={activePhoto.name}
                  initial={reduce ? { opacity: 0.5 } : { opacity: 0.16, scale: 0.985 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={SMOOTH}
                  className="max-h-full max-w-full object-contain"
                />
                {!reduce && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ y: -180 }}
                    animate={{ y: 180 }}
                    transition={SMOOTH}
                    className="pointer-events-none absolute inset-x-0 z-10 h-[2px] bg-gradient-to-r from-[#7C3AED] to-[#EC4899]"
                  />
                )}
                <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0A0A0A]/90 px-3.5 py-1.5 text-xs font-medium text-white">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#7C3AED]" />
                  <span>
                    {mode === 'add-blur'
                      ? 'Applying motion blur...'
                      : 'Developing in darkroom...'}
                  </span>
                </div>
              </div>
            ) : hasResult ? (
              isRestoreMode && !restoredSrc ? (
                <div className="flex max-w-sm flex-col items-center gap-2 rounded-2xl border border-white/10 bg-[#111114] px-6 py-5 text-center">
                  <p className="text-sm font-semibold text-white">
                    Restoration needs the backend (coming soon)
                  </p>
                  <p className="text-xs text-zinc-400">
                    Connect FastAPI to restore uploaded photos, or switch to a sample photo to view the demo result.
                  </p>
                </div>
              ) : (
                <motion.img
                  src={
                    isRestoreMode
                      ? restoredSrc
                      : processedUrl || previewBlurUrl || activePhoto.url
                  }
                  alt={
                    isRestoreMode
                      ? `Restored ${activePhoto.name}`
                      : `Blurred ${activePhoto.name}`
                  }
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={SOFT_SPRING}
                  className="h-full w-full object-contain"
                />
              )
            ) : (
              <div className="relative flex h-full w-full items-center justify-center">
                <img
                  src={
                    mode === 'add-blur'
                      ? previewBlurUrl || activePhoto.url
                      : activePhoto.url
                  }
                  alt={activePhoto.name}
                  className="h-full w-full object-contain"
                />
                {isSharpPhoto && isRestoreMode && (
                  <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-[#0A0A0A]/90 px-3.5 py-1 text-xs font-medium text-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Photo is already sharp</span>
                  </div>
                )}
              </div>
            )}

            {Boolean(analysis?.isDemo) && (
              <span className="pointer-events-none absolute bottom-3 right-3 z-20 rounded-full border border-white/10 bg-[#0A0A0A]/80 px-2.5 py-0.5 text-[10px] font-medium text-zinc-300">
                Demo result
              </span>
            )}
          </div>
        )}
      </DarkroomStageShell>

      {/* Controls Strip Outside Photo */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#111114] px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Restore / Add blur mode toggle */}
          <div
            role="group"
            aria-label="Darkroom mode"
            className="inline-flex rounded-xl border border-white/10 bg-[#0A0A0A] p-1"
          >
            {[
              { id: 'restore', label: 'Restore' },
              { id: 'add-blur', label: 'Add blur' },
            ].map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onModeChange(item.id)}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Angle & Length sliders when in Add blur mode */}
          {mode === 'add-blur' && (
            <div className="flex flex-wrap items-center gap-4 border-l border-white/10 pl-3">
              <label className="flex items-center gap-2 text-xs text-zinc-300">
                <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-400" />
                <span>Angle</span>
                <input
                  type="range"
                  min={0}
                  max={180}
                  value={blurAngle}
                  onChange={(e) => onBlurAngleChange(Number(e.target.value))}
                  aria-label="Motion blur angle"
                  className="h-1 w-24 cursor-pointer accent-[#7C3AED]"
                />
                <span className="w-8 text-right font-medium text-white">
                  {blurAngle}°
                </span>
              </label>

              <label className="flex items-center gap-2 text-xs text-zinc-300">
                <span>Length</span>
                <input
                  type="range"
                  min={4}
                  max={48}
                  value={blurLength}
                  onChange={(e) => onBlurLengthChange(Number(e.target.value))}
                  aria-label="Motion blur length in pixels"
                  className="h-1 w-24 cursor-pointer accent-[#EC4899]"
                />
                <span className="w-10 text-right font-medium text-white">
                  {blurLength}px
                </span>
              </label>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(processError || downloadError) && (
            <span role="alert" className="text-xs text-rose-300">
              {processError || downloadError}
            </span>
          )}

          <motion.button
            type="button"
            whileTap={canProcess && !reduce ? { scale: 0.97 } : undefined}
            transition={SOFT_SPRING}
            disabled={!canProcess}
            onClick={onRunProcess}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#EC4899] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            {isProcessing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Wand2 className="h-3.5 w-3.5" />
            )}
            <span>
              {mode === 'add-blur'
                ? 'Apply blur'
                : isSharpPhoto
                ? 'Already sharp'
                : 'Restore photo'}
            </span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={canDownload && !reduce ? { scale: 0.97 } : undefined}
            transition={SOFT_SPRING}
            disabled={!canDownload}
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:border-white/30 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            {downloadBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span>Download</span>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
