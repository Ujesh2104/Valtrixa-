import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ImagePlus, X } from 'lucide-react';
import Deal from './Deal';
import { BlurRestoreControls } from './FeaturePanels';
import FocusReel from './FocusReel';

// Add or reorder Blur Story slides here
export const BLUR_STORIES = [
  {
    id: 'runner',
    number: '001',
    image: '/samples/runner.jpg',
    title: 'The Sprinter',
    line: 'Too fast for the shutter. Not too fast for Valtrixa.',
  },
  {
    id: 'kingfisher',
    number: '002',
    image: '/samples/kingfisher.jpg',
    title: 'The Wingbeat',
    line: 'Gone in a blink. Back in focus.',
  },
  {
    id: 'cyclist',
    number: '003',
    image: '/samples/cyclist.jpg',
    title: 'The Breakaway',
    line: "He didn't slow down. The blur had to.",
  },
  {
    id: 'deer',
    number: '004',
    image: '/samples/deer.jpg',
    title: 'The Woodland Leap',
    line: 'Fleeting forest light, stabilized in one frame.',
  },
  {
    id: 'street',
    number: '005',
    image: '/samples/street.jpg',
    title: 'The Avenue Rush',
    line: 'City motion calmed without losing the atmosphere.',
  },
];

export default function FocusReport({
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
  processError,
  processResult,
  onRunProcess,
  analysis,
  isAnalyzing,
  analysisError,
  fileInputRef,
  modalOpen,
  onModalOpenChange,
}) {
  const stories = isCustomUpload
    ? [
        {
          src: activeImageSrc,
          number: '#001',
          title: (activeImageName || 'Your Blur Story').replace(/\.[^.]+$/, ''),
          line: 'Caught a moment that slipped? Give it a second shot.',
        },
      ]
    : BLUR_STORIES.map((story) => ({
        src: story.image,
        number: `#${story.number}`,
        title: story.title,
        line: story.line,
      }));

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onModalOpenChange(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen, onModalOpenChange]);

  return (
    <section
      id="focus-report"
      aria-label="Blur Story Film Reel"
      className="relative z-20 w-full py-[120px] overflow-x-clip"
    >
      <FocusReel items={stories} />

      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        {analysisError && (
          <p className="mx-auto mt-4 max-w-md rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-center text-xs text-rose-200">
            {analysisError}
          </p>
        )}

        {/* Below the poster: #BlurChallenge CTA */}
        <Deal from={-1}>
          <div className="mt-10 flex flex-col items-center gap-5 text-center">
            <p className="text-sm text-zinc-300 sm:text-base">
              Think your photo is blurrier? Take the{' '}
              <span className="bg-gradient-to-r from-[#7C3AED] to-[#EC4899] bg-clip-text font-semibold text-transparent">
                #BlurChallenge
              </span>
            </p>

            <button
              type="button"
              onClick={() => onModalOpenChange(true)}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-[0_0_24px_rgba(168,85,247,0.38)] hover:opacity-95 cursor-pointer"
            >
              <ImagePlus className="h-4 w-4" />
              Try your photo
            </button>
          </div>
        </Deal>
      </div>

      {/* Modal: rendered via React portal */}
      {modalOpen &&
        createPortal(
          <div
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label="Blur and Restore controls"
            onClick={() => onModalOpenChange(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          >
            <div
              data-lenis-prevent
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/15 bg-[#111115] p-5 sm:p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
            >
              <button
                type="button"
                onClick={() => onModalOpenChange(false)}
                aria-label="Close modal"
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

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
                processError={processError}
                processResult={processResult}
                onRunProcess={onRunProcess}
                isDemo={Boolean(analysis?.isDemo)}
                fileInputRef={fileInputRef}
                staticProgress
              />
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
