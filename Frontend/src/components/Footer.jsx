import Deal from './Deal';
import ValtrixaLogo from './ValtrixaLogo';

const FOOTER_LINKS = [
  { label: 'Product', href: '#restore' },
  { label: 'Security', href: '#analyzer' },
  { label: 'Documentation', href: '#demo' },
  { label: 'API', href: '#assistant' },
];

export default function Footer() {
  return (
    <Deal from={1}>
      <footer className="relative z-20 border-t border-white/10 bg-[#0A0A0A]/80 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col items-center justify-between gap-6 px-5 py-[64px] sm:flex-row sm:px-8">
          <a href="#top" aria-label="Valtrixa home">
            <ValtrixaLogo />
          </a>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-6 text-xs sm:text-sm text-zinc-400">
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="transition-colors duration-200 hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <p className="text-xs text-zinc-500">
            © 2026 Valtrixa. All rights reserved.
          </p>
        </div>
      </footer>
    </Deal>
  );
}
