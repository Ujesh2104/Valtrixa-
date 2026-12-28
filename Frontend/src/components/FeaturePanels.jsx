import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Download,
  Droplets,
  Loader2,
  RotateCcw,
  Upload,
  Wand2,
} from 'lucide-react';
import { DEMO_BADGE } from '../services/api';
import { SOFT_SPRING } from '../lib/motion';
import { renderDirectionalBlurDataUrl, renderRestoredDataUrl } from '../utils/imageBlur';
import SplitCompare from './SplitCompare';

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
  processError = '',
  processResult,
  onRunProcess,
  isDemo = true,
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
    if (!activeImageSrc || downloadBusy) return;
    try {
      setDownloadError('');
      setDownloadBusy(true);
      const outputUrl =
        processResult?.url && processResult.url.startsWith('blob:')
          ? processResult.url
          : mode === 'add-blur'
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
        {isDemo && (
          <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium text-zinc-300">
            {DEMO_BADGE}
          </span>
        )}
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
            beforeSrc={
              mode === 'add-blur'
                ? activeImageSrc
                : processResult?.url || previewBlurUrl || undefined
            }
            afterSrc={
              mode === 'add-blur'
                ? processResult?.url || previewBlurUrl || activeImageSrc
                : processResult?.url || activeImageSrc
            }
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
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-black/85">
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
              transition={SOFT_SPRING}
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

      {(processError || downloadError) && (
        <p role="alert" className="mt-2 text-[11px] text-rose-300">
          {processError || downloadError}
        </p>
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
