/**
 * Valtrixa bird icon (cropped transparent PNG from public/logo.png) + white wordmark.
 */
export default function ValtrixaLogo({ className = '', showWordmark = true }) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <img
        src="/logo.png"
        alt="Valtrixa"
        width={519}
        height={344}
        className="h-8 w-auto shrink-0 object-contain"
      />
      {showWordmark && (
        <span className="text-[18px] sm:text-[19px] font-bold tracking-tight text-white leading-none">
          Valtrixa
        </span>
      )}
    </span>
  );
}
