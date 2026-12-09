import { Coffee, QrCode, ShieldCheck, Star } from 'lucide-react';
import { CAFE_BRAND } from '../data/cafeData';

interface NavbarProps {
  activeStamps: number;
  pendingRequestsCount: number;
  onNavigateCounter: () => void;
}

export function Navbar({
  activeStamps,
  pendingRequestsCount,
  onNavigateCounter,
}: NavbarProps) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-cream/10 bg-forest-deep/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <a
          href="#top"
          className="group flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
        >
          <div className="relative h-10 w-10 overflow-hidden rounded-full border border-gold/60 bg-cream shadow-sm transition-transform duration-200 group-hover:scale-105">
            <img
              src={CAFE_BRAND.logoSrc}
              alt="Globe Bakers & Café Est. 1969 crest"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="leading-tight">
            <span className="block font-serif text-lg tracking-tight text-cream sm:text-xl">
              {CAFE_BRAND.name}
            </span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-gold-light">
              {CAFE_BRAND.tagline}
            </span>
          </div>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 rounded-full border border-cream/12 bg-forest/70 p-1 md:flex"
        >
          <a
            href="#reviews"
            className="rounded-full px-4 py-1.5 text-xs font-medium text-cream/80 transition hover:bg-cream/10 hover:text-cream"
          >
            Reviews
          </a>
          <a
            href="#stamp-club"
            className="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-cream/80 transition hover:bg-cream/10 hover:text-cream"
          >
            <span>Stamp Pass</span>
            {activeStamps > 0 && (
              <span className="rounded-full bg-gold/20 px-1.5 py-0.5 font-mono text-[10px] text-gold-light">
                {activeStamps}/5
              </span>
            )}
          </a>
          <a
            href="#cafe-gallery"
            className="rounded-full px-4 py-1.5 text-xs font-medium text-cream/80 transition hover:bg-cream/10 hover:text-cream"
          >
            Our Café
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={CAFE_BRAND.googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-3.5 py-2 text-xs font-medium text-gold-light transition hover:bg-gold/25 sm:inline-flex"
          >
            <Star className="h-3.5 w-3.5 fill-gold text-gold" />
            <span>Google Review</span>
          </a>
          <button
            type="button"
            onClick={onNavigateCounter}
            className="inline-flex items-center gap-1.5 rounded-full bg-cream px-3.5 py-2 text-xs font-semibold text-ink shadow-sm transition hover:bg-cream-dark active:scale-97"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-forest" />
            <span className="hidden sm:inline">Counter Page</span>
            <span className="sm:hidden">Counter</span>
            {pendingRequestsCount > 0 && (
              <span className="rounded-full bg-gold px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink">
                {pendingRequestsCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile quick anchor bar */}
      <div className="flex items-center justify-around border-t border-cream/10 bg-forest-deep/90 px-2 py-2 text-xs md:hidden">
        <a
          href="#reviews"
          className="flex items-center gap-1.5 rounded-full px-3 py-1 text-cream/85 hover:text-gold-light"
        >
          <Star className="h-3.5 w-3.5 text-gold" />
          <span>Review</span>
        </a>
        <a
          href="#stamp-club"
          className="flex items-center gap-1.5 rounded-full px-3 py-1 text-cream/85 hover:text-gold-light"
        >
          <Coffee className="h-3.5 w-3.5 text-gold" />
          <span>Stamp Pass ({activeStamps}/5)</span>
        </a>
        <button
          type="button"
          onClick={onNavigateCounter}
          className="flex items-center gap-1.5 rounded-full px-3 py-1 text-cream/85 hover:text-gold-light"
        >
          <QrCode className="h-3.5 w-3.5 text-gold" />
          <span>Counter</span>
        </button>
      </div>
    </header>
  );
}
