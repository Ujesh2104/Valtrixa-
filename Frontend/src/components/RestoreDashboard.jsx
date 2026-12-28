import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Download,
  ImagePlus,
  Loader2,
  Upload,
  Wand2,
} from 'lucide-react';
import { renderRestoredDataUrl } from '../utils/imageBlur';
import CountUpText from './CountUpText';
import DashboardSidebar from './DashboardSidebar';
import SplitCompare from './SplitCompare';

const GRADIENT_BG = 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)';
const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

export default function RestoreDashboard({
  uploadedPhoto,
  uploadError,
  onFileSelected,
  onClearUpload,
  isAnalyzing,
  analysis,
  analysisError,
  isProcessing,
  processResult,
  onRunProcess,
  fileInputRef,
  onBackHome,
  onGoAnalyzer,
  onOpenAssistant,
}) {
  const reduce = useReducedMotion();
  const [isDragOver, setIsDragOver] = useState(false);
  const [restoredUrl, setRestoredUrl] = useState('');
  const [downloadBusy, setDownloadBusy] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  // Reset restored preview when photo changes or clears
  useEffect(() => {
    setRestoredUrl('');
    setDownloadError('');
  }, [uploadedPhoto?.url]);

  const hasPhoto = Boolean(uploadedPhoto?.url);
  const hasScan = hasPhoto && !isAnalyzing && Boolean(analysis);
  const hasRestored = hasPhoto && Boolean(processResult) && Boolean(restoredUrl);

  const canRestore = hasPhoto && !isAnalyzing && !isProcessing;
  const canDownload = hasRestored && !isProcessing && !downloadBusy;

  const handleRestoreClick = async () => {
    if (!canRestore) return;
    setDownloadError('');
    await onRunProcess();
    try {
      const output = await renderRestoredDataUrl(uploadedPhoto.url);
      setRestoredUrl(output);
    } catch (err) {
      setDownloadError(err?.message || 'Could not prepare restored image.');
    }
  };

  const handleDownloadClick = async () => {
    if (!canDownload) return;
    try {
      setDownloadError('');
      setDownloadBusy(true);
      const outputUrl = restoredUrl || (await renderRestoredDataUrl(uploadedPhoto.url));
      const link = document.createElement('a');
      link.href = outputUrl;
      const baseName = (uploadedPhoto.name || 'valtrixa-photo').replace(/\.[^.]+$/, '');
      link.download = `${baseName}-restored.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setDownloadError(err?.message || 'Download failed.');
    } finally {
      setDownloadBusy(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && onFileSelected) {
      onFileSelected(file);
    }
  };

  const cards = [
    {
      label: 'Blur status',
      value: !hasPhoto
        ? '–'
        : isAnalyzing
        ? 'Scanning...'
        : isProcessing
        ? 'Restoring...'
        : hasRestored
        ? 'Restored'
        : 'Detected',
    },
    {
      label: 'Blur type & direction',
      value: hasScan ? `${analysis.motionType} · ${analysis.motionAngle}°` : '–',
    },
    {
      label: 'Severity',
      value: hasScan ? `${analysis.blurScore}/100` : '–',
    },
    {
      label: 'Confidence',
      value: hasScan ? `${processResult?.confidence ?? 92}%` : '–',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      <DashboardSidebar
        activePage="restore"
        onGoRestore={() => {}}
        onGoAnalyzer={onGoAnalyzer}
        onOpenAssistant={onOpenAssistant}
        onBackHome={onBackHome}
        mobileActionLabel="New photo"
        onMobileActionClick={() => fileInputRef.current?.click()}
      />

      {/* Main Content Area */}
      <main className="md:pl-[240px]">
        <div className="mx-auto max-w-[1160px] px-5 py-7 sm:px-8 sm:py-10 lg:px-10">
          {/* Top Header */}
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_OUT_EXPO, delay: 0 }}
            className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111111]">
                  Restore
                </h1>
                <span className="rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-600">
                  Demo result
                </span>
              </div>
              <p className="mt-1 text-sm text-neutral-500">
                Upload a blurred image to detect motion direction and restore clarity.
              </p>
            </div>

            <motion.button
              type="button"
              whileTap={reduce ? undefined : { scale: 0.97 }}
              transition={{ duration: 0.2 }}
              onClick={() => fileInputRef.current?.click()}
              className="hidden sm:inline-flex items-center gap-2 self-start rounded-[16px] border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-[#111111] shadow-[0_6px_18px_-6px_rgba(17,17,17,0.10)] transition-colors hover:bg-neutral-50 cursor-pointer"
            >
              <ImagePlus className="h-4 w-4 text-[#111111]" />
              <span>New photo</span>
            </motion.button>
          </motion.div>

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

          {/* 4 Gradient Metric Cards (2 per row on mobile, 4 per row on desktop) */}
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_OUT_EXPO, delay: 0.08 }}
            className="mt-7 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4"
          >
            {cards.map((card) => (
              <motion.div
                key={card.label}
                data-cursor-card
                whileHover={reduce ? undefined : { y: -4 }}
                transition={{ duration: 0.22 }}
                style={{ background: GRADIENT_BG }}
                className="rounded-[16px] p-4 sm:p-5 text-white shadow-[0_12px_28px_-12px_rgba(17,17,17,0.22)]"
              >
                <p className="text-xs font-medium text-white/85">{card.label}</p>
                <p className="mt-2 text-lg sm:text-xl font-semibold tracking-tight text-white">
                  <CountUpText value={card.value} />
                </p>
              </motion.div>
            ))}
          </motion.div>

          {/* Large White Work Panel */}
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_OUT_EXPO, delay: 0.16 }}
            className="mt-7 rounded-[16px] border border-neutral-200 bg-white p-5 sm:p-7 shadow-[0_14px_34px_-14px_rgba(17,17,17,0.10)]"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-neutral-500">
                  {hasPhoto ? uploadedPhoto.name : 'Workspace'}
                </span>
                <span className="rounded-full border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-600">
                  Demo result
                </span>
              </div>
              {hasPhoto && (
                <motion.button
                  type="button"
                  whileTap={reduce ? undefined : { scale: 0.97 }}
                  transition={{ duration: 0.2 }}
                  onClick={onClearUpload}
                  className="text-xs font-medium text-neutral-500 hover:text-[#111111] cursor-pointer"
                >
                  Clear photo
                </motion.button>
              )}
            </div>

            {uploadError && (
              <p className="mb-4 rounded-[16px] border border-neutral-300 bg-neutral-100 px-4 py-2.5 text-xs font-medium text-[#111111]">
                {uploadError}
              </p>
            )}

            {analysisError && (
              <p className="mb-4 rounded-[16px] border border-neutral-300 bg-neutral-100 px-4 py-2.5 text-xs font-medium text-[#111111]">
                {analysisError}
              </p>
            )}

            {downloadError && (
              <p className="mb-4 rounded-[16px] border border-neutral-300 bg-neutral-100 px-4 py-2.5 text-xs font-medium text-[#111111]">
                {downloadError}
              </p>
            )}

            {/* State 1: Upload Area */}
            {!hasPhoto && (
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
                className={`flex min-h-[340px] sm:min-h-[420px] flex-col items-center justify-center rounded-[16px] border-2 border-dashed px-6 py-12 text-center transition-colors duration-200 cursor-pointer ${
                  isDragOver
                    ? 'border-[#8B5CF6] bg-neutral-50'
                    : 'border-neutral-200 bg-neutral-50/70 hover:border-neutral-300 hover:bg-neutral-50'
                }`}
              >
                <motion.div
                  animate={
                    isDragOver && !reduce
                      ? { scale: 1.12, y: -3, borderColor: '#8B5CF6' }
                      : { scale: 1, y: 0, borderColor: '#E5E5E5' }
                  }
                  transition={{ duration: 0.22 }}
                  className="flex h-12 w-12 items-center justify-center rounded-[16px] border border-neutral-200 bg-white shadow-[0_4px_12px_rgba(17,17,17,0.06)]"
                >
                  <Upload className="h-5 w-5 text-[#111111]" />
                </motion.div>
                <p className="mt-4 text-sm sm:text-base font-semibold text-[#111111]">
                  Drag and drop your photo here
                </p>
                <p className="mt-1 text-xs sm:text-sm text-neutral-500">
                  Or click to browse · JPG, PNG, or WebP (max 10 MB)
                </p>
              </div>
            )}

            {/* State 2: Scanning State */}
            {hasPhoto && isAnalyzing && (
              <div className="relative flex min-h-[340px] sm:min-h-[420px] items-center justify-center overflow-hidden rounded-[16px] border border-neutral-200 bg-neutral-100">
                <img
                  src={uploadedPhoto.url}
                  alt={uploadedPhoto.name}
                  className="max-h-[460px] w-full object-contain opacity-35"
                />
                {!reduce && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ top: '0%' }}
                    animate={{ top: '100%' }}
                    transition={{
                      duration: 0.6,
                      repeat: Infinity,
                      repeatType: 'reverse',
                      ease: 'easeInOut',
                    }}
                    style={{ background: GRADIENT_BG }}
                    className="pointer-events-none absolute inset-x-0 z-10 h-[2px]"
                  />
                )}
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/75 px-4 text-center">
                  <Loader2 className="h-7 w-7 animate-spin text-[#8B5CF6]" />
                  <div>
                    <p className="text-sm font-semibold text-[#111111]">Scanning image...</p>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      Detecting motion blur trajectory and severity
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* State 3: Detected -> Restoring / Before-After Slider */}
            {hasPhoto && !isAnalyzing && (
              <motion.div
                key={hasRestored ? `restored-${uploadedPhoto.url}` : `detected-${uploadedPhoto.url}`}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
                className="relative aspect-[16/10] max-h-[500px] w-full overflow-hidden rounded-[16px] border border-neutral-200 bg-neutral-100"
              >
                {hasRestored ? (
                  <SplitCompare
                    beforeSrc={uploadedPhoto.url}
                    afterSrc={restoredUrl}
                    alt={uploadedPhoto.name}
                    beforeLabel="Before"
                    afterLabel="After"
                    showLabels
                    className="h-full w-full"
                  />
                ) : (
                  <img
                    src={uploadedPhoto.url}
                    alt={uploadedPhoto.name}
                    className="h-full w-full object-cover"
                  />
                )}

                {isProcessing && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-white/80 px-4 text-center">
                    <Loader2 className="h-7 w-7 animate-spin text-[#EC4899]" />
                    <p className="text-sm font-semibold text-[#111111]">
                      Restoring photo sharpness...
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </motion.div>

          {/* Action Buttons Under Panel */}
          <div className="mt-6 flex flex-wrap items-center gap-3.5">
            <motion.button
              type="button"
              whileTap={canRestore && !reduce ? { scale: 0.97 } : undefined}
              transition={{ duration: 0.2 }}
              onClick={handleRestoreClick}
              disabled={!canRestore}
              style={{ background: GRADIENT_BG }}
              className={`inline-flex items-center justify-center gap-2 rounded-[16px] px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgba(17,17,17,0.24)] transition-opacity ${
                canRestore ? 'cursor-pointer hover:opacity-95' : 'cursor-not-allowed opacity-45'
              }`}
            >
              <Wand2 className="h-4 w-4" />
              <span>{isProcessing ? 'Restoring...' : 'Restore photo'}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={canDownload && !reduce ? { scale: 0.97 } : undefined}
              transition={{ duration: 0.2 }}
              onClick={handleDownloadClick}
              disabled={!canDownload}
              className={`inline-flex items-center justify-center gap-2 rounded-[16px] border-[1.5px] border-[#111111] bg-white px-6 py-3 text-sm font-semibold text-[#111111] transition-colors ${
                canDownload
                  ? 'cursor-pointer hover:bg-neutral-50'
                  : 'cursor-not-allowed opacity-35'
              }`}
            >
              <Download className="h-4 w-4" />
              <span>{downloadBusy ? 'Saving...' : 'Download'}</span>
            </motion.button>
          </div>
        </div>
      </main>
    </div>
  );
}
