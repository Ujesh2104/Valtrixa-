import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  Download,
  ImagePlus,
  Loader2,
  Upload,
  Wand2,
} from 'lucide-react';
import { ANALYZE_DEMO_LABEL, analyzeImage } from '../services/analyzeApi';
import { downloadReportPdf } from '../services/api';
import CountUpText from './CountUpText';
import DashboardSidebar from './DashboardSidebar';

const GRADIENT_BG = 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)';
const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export default function AnalyzerDashboard({
  uploadedPhoto,
  initialReport = null,
  onSyncUploadedPhoto,
  onGoRestore,
  onOpenAssistant,
  onBackHome,
}) {
  const reduce = useReducedMotion();
  const inputRef = useRef(null);
  const [photo, setPhoto] = useState(() => uploadedPhoto || null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [report, setReport] = useState(() => initialReport || null);
  const [scanError, setScanError] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState('');

  // Keep synced when photo or shared report arrives from another page or is cleared
  useEffect(() => {
    if (!uploadedPhoto) {
      setPhoto(null);
      setReport(null);
      return;
    }
    if (uploadedPhoto.url !== photo?.url) {
      setPhoto(uploadedPhoto);
    }
    if (initialReport && initialReport.fileName === uploadedPhoto.name) {
      setReport(initialReport);
    }
  }, [uploadedPhoto?.url, initialReport]);

  const handleFile = async (file) => {
    setUploadError('');
    setScanError('');
    setPdfError('');

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setUploadError('Unsupported format. Please upload a JPG, PNG, or WEBP image.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setUploadError('File exceeds 10MB limit. Please choose a smaller image.');
      return;
    }

    const url = URL.createObjectURL(file);
    const nextPhoto = { url, name: file.name, size: file.size };
    setPhoto(nextPhoto);
    setReport(null);
    setIsScanning(true);

    try {
      const result = await analyzeImage(file);
      setReport(result);
      onSyncUploadedPhoto?.(nextPhoto, result);
    } catch (err) {
      setScanError(err?.message || 'Failed to analyze image.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleClear = () => {
    setPhoto(null);
    setReport(null);
    setUploadError('');
    setScanError('');
    setPdfError('');
    onSyncUploadedPhoto?.(null, null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  };

  const handleDownloadPdf = async () => {
    if (!report || !photo?.url) return;
    try {
      setPdfError('');
      setPdfBusy(true);
      await downloadReportPdf({ ...photo, src: photo.url }, report);
    } catch (err) {
      setPdfError(err?.message || 'Could not create the PDF. Try again.');
    } finally {
      setPdfBusy(false);
    }
  };

  const handleRestoreThisPhoto = () => {
    if (!photo) return;
    onGoRestore(photo, report);
  };

  const hasPhoto = Boolean(photo?.url);
  const hasReport = hasPhoto && !isScanning && Boolean(report);

  const cards = [
    {
      label: 'Blur score',
      value: isScanning ? 'Scanning...' : hasReport ? `${report.blurScore}/100` : '–',
    },
    {
      label: 'Blur type',
      value: isScanning ? 'Scanning...' : hasReport ? report.blurType : '–',
    },
    {
      label: 'Direction & length',
      value: isScanning
        ? 'Scanning...'
        : hasReport
        ? `${report.directionDeg}° · ${report.lengthPx}px`
        : '–',
    },
    {
      label: 'Confidence',
      value: isScanning ? 'Scanning...' : hasReport ? `${report.confidence}%` : '–',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      <DashboardSidebar
        activePage="analyzer"
        onGoRestore={() => onGoRestore()}
        onGoAnalyzer={() => {}}
        onOpenAssistant={onOpenAssistant}
        onBackHome={onBackHome}
        mobileActionLabel="New analysis"
        onMobileActionClick={() => inputRef.current?.click()}
      />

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
                  Analyzer
                </h1>
                <span className="rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-600">
                  {ANALYZE_DEMO_LABEL}
                </span>
              </div>
              <p className="mt-1 text-sm text-neutral-500">
                Measure motion blur direction, severity, and sharpness across every region.
              </p>
            </div>

            <motion.button
              type="button"
              whileTap={reduce ? undefined : { scale: 0.97 }}
              transition={{ duration: 0.2 }}
              onClick={() => inputRef.current?.click()}
              className="hidden sm:inline-flex items-center gap-2 self-start rounded-[16px] border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-[#111111] shadow-[0_6px_18px_-6px_rgba(17,17,17,0.10)] transition-colors hover:bg-neutral-50 cursor-pointer"
            >
              <ImagePlus className="h-4 w-4 text-[#111111]" />
              <span>New analysis</span>
            </motion.button>
          </motion.div>

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
              e.target.value = '';
            }}
            className="hidden"
          />

          {/* 4 Gradient Cards */}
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
                <p className="mt-2 truncate text-lg sm:text-xl font-semibold tracking-tight text-white">
                  <CountUpText value={card.value} />
                </p>
              </motion.div>
            ))}
          </motion.div>

          {/* White Work Panel */}
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_OUT_EXPO, delay: 0.16 }}
            className="mt-7 rounded-[16px] border border-neutral-200 bg-white p-5 sm:p-7 shadow-[0_14px_34px_-14px_rgba(17,17,17,0.10)]"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-neutral-500">
                  {hasPhoto ? photo.name : 'Workspace'}
                </span>
                <span className="rounded-full border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-600">
                  {ANALYZE_DEMO_LABEL}
                </span>
              </div>
              {hasPhoto && (
                <motion.button
                  type="button"
                  whileTap={reduce ? undefined : { scale: 0.97 }}
                  transition={{ duration: 0.2 }}
                  onClick={handleClear}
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

            {scanError && (
              <p className="mb-4 rounded-[16px] border border-neutral-300 bg-neutral-100 px-4 py-2.5 text-xs font-medium text-[#111111]">
                {scanError}
              </p>
            )}

            {pdfError && (
              <p className="mb-4 rounded-[16px] border border-neutral-300 bg-neutral-100 px-4 py-2.5 text-xs font-medium text-[#111111]">
                {pdfError}
              </p>
            )}

            {/* State 1: Upload */}
            {!hasPhoto && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    inputRef.current?.click();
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
                  Or click to browse · JPG, PNG, WEBP (max 10MB)
                </p>
              </div>
            )}

            {/* State 2: Scanning */}
            {hasPhoto && isScanning && (
              <div className="relative flex min-h-[340px] sm:min-h-[420px] items-center justify-center overflow-hidden rounded-[16px] border border-neutral-200 bg-neutral-100">
                <img
                  src={photo.url}
                  alt={photo.name}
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
                      Computing motion vector, regional sharpness, and capture tips
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* State 3: Report */}
            {hasReport && (
              <motion.div
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
                className="space-y-6"
              >
                {/* Photo with Direction Arrow Overlay */}
                <div className="relative aspect-[16/10] max-h-[460px] w-full overflow-hidden rounded-[16px] border border-neutral-200 bg-neutral-100">
                  <img
                    src={photo.url}
                    alt={photo.name}
                    className="h-full w-full object-cover"
                  />

                  {/* Center directional arrow vector overlay */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15">
                    <div
                      className="flex items-center justify-center"
                      style={{ transform: `rotate(${report.directionDeg}deg)` }}
                    >
                      <svg
                        width="180"
                        height="48"
                        viewBox="0 0 180 48"
                        fill="none"
                        aria-hidden="true"
                      >
                        <defs>
                          <linearGradient id="dirArrow" x1="0" y1="0" x2="180" y2="0" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#8B5CF6" />
                            <stop offset="100%" stopColor="#EC4899" />
                          </linearGradient>
                        </defs>
                        <line
                          x1="14"
                          y1="24"
                          x2="152"
                          y2="24"
                          stroke="url(#dirArrow)"
                          strokeWidth="4.5"
                          strokeLinecap="round"
                        />
                        <polyline
                          points="136,11 158,24 136,37"
                          fill="none"
                          stroke="#EC4899"
                          strokeWidth="4.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </div>

                  {/* Direction pill */}
                  <div className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-[16px] bg-black/80 px-3 py-1.5 text-xs font-medium text-white">
                    <Compass className="h-3.5 w-3.5 text-[#EC4899]" />
                    <span>
                      Motion direction: {report.directionDeg}° · {report.lengthPx}px
                    </span>
                  </div>
                </div>

                {/* Plain-language Summary & Likely Cause */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-[16px] border border-neutral-200 bg-neutral-50/50 p-5">
                    <h2 className="text-sm font-semibold text-[#111111]">Summary</h2>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                      {report.summary}
                    </p>
                  </div>

                  <div className="rounded-[16px] border border-neutral-200 bg-neutral-50/50 p-5">
                    <h2 className="text-sm font-semibold text-[#111111]">Likely cause</h2>
                    <p className="mt-2 inline-block rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-semibold text-[#111111]">
                      {report.likelyCause.primary}
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
                      {report.likelyCause.detail}
                    </p>
                  </div>
                </div>

                {/* Sharpness by Region (CSS Horizontal Bars) */}
                <div className="rounded-[16px] border border-neutral-200 bg-white p-5">
                  <h2 className="text-sm font-semibold text-[#111111]">Sharpness by region</h2>
                  <div className="mt-4 space-y-3.5">
                    {report.regions.map((region, idx) => (
                      <div key={region.label}>
                        <div className="flex items-center justify-between text-xs font-medium">
                          <span className="text-[#111111]">{region.label}</span>
                          <span className="text-neutral-500">{region.sharpness}%</span>
                        </div>
                        <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-neutral-100">
                          <motion.div
                            className="h-full rounded-full"
                            initial={{ width: reduce ? `${region.sharpness}%` : '0%' }}
                            animate={{ width: `${region.sharpness}%` }}
                            transition={{
                              duration: reduce ? 0.2 : 0.5,
                              delay: reduce ? 0 : idx * 0.06,
                              ease: EASE_OUT_EXPO,
                            }}
                            style={{ background: GRADIENT_BG }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* How to Fix + How to Avoid Next Time */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-[16px] border border-neutral-200 bg-neutral-50/50 p-5">
                    <h2 className="text-sm font-semibold text-[#111111]">How to fix this photo</h2>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                      {report.howToFix}
                    </p>
                  </div>

                  <div className="rounded-[16px] border border-neutral-200 bg-neutral-50/50 p-5">
                    <h2 className="text-sm font-semibold text-[#111111]">
                      How to avoid it next time
                    </h2>
                    <ul className="mt-2.5 space-y-2 text-sm text-neutral-600">
                      <li>
                        <span className="font-semibold text-[#111111]">Shutter speed: </span>
                        {report.howToAvoidNextTime.shutterSpeed}
                      </li>
                      <li>
                        <span className="font-semibold text-[#111111]">Stabilisation: </span>
                        {report.howToAvoidNextTime.stabilisation}
                      </li>
                      <li>
                        <span className="font-semibold text-[#111111]">Panning: </span>
                        {report.howToAvoidNextTime.panning}
                      </li>
                    </ul>
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* Action Buttons Below Panel */}
          <div className="mt-6 flex flex-wrap items-center gap-3.5">
            <motion.button
              type="button"
              whileTap={hasReport && !pdfBusy && !reduce ? { scale: 0.97 } : undefined}
              transition={{ duration: 0.2 }}
              onClick={handleDownloadPdf}
              disabled={!hasReport || pdfBusy}
              style={{ background: GRADIENT_BG }}
              className={`inline-flex items-center justify-center gap-2 rounded-[16px] px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgba(17,17,17,0.24)] transition-opacity ${
                hasReport && !pdfBusy
                  ? 'cursor-pointer hover:opacity-95'
                  : 'cursor-not-allowed opacity-45'
              }`}
            >
              <Download className="h-4 w-4" />
              <span>{pdfBusy ? 'Building PDF...' : 'Download PDF'}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={hasReport && !reduce ? { scale: 0.97 } : undefined}
              transition={{ duration: 0.2 }}
              onClick={handleRestoreThisPhoto}
              disabled={!hasReport}
              className={`inline-flex items-center justify-center gap-2 rounded-[16px] border-[1.5px] border-[#111111] bg-white px-6 py-3 text-sm font-semibold text-[#111111] transition-colors ${
                hasReport ? 'cursor-pointer hover:bg-neutral-50' : 'cursor-not-allowed opacity-35'
              }`}
            >
              <Wand2 className="h-4 w-4" />
              <span>Restore this photo</span>
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </div>
        </div>
      </main>
    </div>
  );
}
