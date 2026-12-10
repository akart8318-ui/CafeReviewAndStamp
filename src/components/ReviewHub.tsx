import { ExternalLink, Sparkles, Star } from 'lucide-react';
import { CAFE_BRAND } from '../data/cafeData';
import { InstagramIcon } from './InstagramIcon';
import SpotlightCard from './reactbits/SpotlightCard/SpotlightCard';

export function ReviewHub() {
  return (
    <section
      id="reviews"
      className="no-print relative border-b border-cream/10 bg-forest py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold-light">
              Share Your Experience
            </p>
            <h2 className="mt-2 font-serif text-3xl tracking-tight text-cream sm:text-5xl">
              Review Globe Bakers &amp; Café
            </h2>
          </div>
          <p className="max-w-md text-sm text-cream/75">
            Loved our freshly baked patties, kulhad chai, or cold coffee? Leave us a quick Google
            review and stay connected on Instagram.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {/* Direct Google Review Card */}
          <SpotlightCard
            theme="dark"
            spotlightColor="rgba(226, 181, 90, 0.25)"
            className="flex flex-col justify-between rounded-3xl border border-cream/15 bg-forest-deep/90 p-6 sm:p-8"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-gold-light">
                  <Star className="h-3.5 w-3.5 fill-gold-light text-gold-light" />
                  Google Reviews
                </span>
                <span className="font-mono text-[11px] text-cream/60">
                  BKT · Est. 1969
                </span>
              </div>

              <h3 className="mt-4 font-serif text-3xl text-cream">
                Rate Your Visit on Google
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-cream/75">
                Every review helps neighbours in Bakshi Ka Talab discover our freshly baked treats
                and heritage hospitality since 1969.
              </p>

              <div className="mt-6 flex items-center gap-1.5 text-gold-light">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star
                    key={idx}
                    className="h-6 w-6 fill-gold-light text-gold-light"
                  />
                ))}
              </div>
            </div>

            <div className="mt-8">
              <a
                href={CAFE_BRAND.googleReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-cream px-6 py-3.5 text-sm font-semibold text-ink shadow-md transition hover:bg-gold-light active:scale-97"
              >
                <Star className="h-4 w-4 fill-forest text-forest" />
                <span>Write a Review on Google</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </SpotlightCard>

          {/* Instagram Community Card */}
          <SpotlightCard
            theme="dark"
            spotlightColor="rgba(226, 181, 90, 0.25)"
            className="flex flex-col justify-between rounded-3xl border border-cream/15 bg-forest-deep/90 p-6 sm:p-8"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-gold-light">
                  <InstagramIcon className="h-3.5 w-3.5" />
                  Instagram Club
                </span>
                <span className="font-mono text-[11px] text-cream/60">
                  {CAFE_BRAND.instagramHandle}
                </span>
              </div>

              <h3 className="mt-4 font-serif text-3xl text-cream">
                Stay Connected with Globe Café BKT
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-cream/75">
                Catch fresh oven drops, seasonal shakes, festive plum cakes, and BKT evening chai
                reels on Instagram.
              </p>

              <div className="mt-5 overflow-hidden rounded-2xl border border-cream/15">
                <img
                  src={CAFE_BRAND.interiorImgSrc}
                  alt="Globe Bakers & Café BKT display and menu"
                  className="h-44 w-full object-cover"
                />
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <a
                href={CAFE_BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-semibold text-ink transition hover:bg-gold-light active:scale-97"
              >
                <InstagramIcon className="h-4 w-4" />
                <span>Follow {CAFE_BRAND.instagramHandle} on Instagram</span>
                <ExternalLink className="h-4 w-4" />
              </a>

              <a
                href={CAFE_BRAND.googleReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full border border-cream/20 bg-cream/5 px-5 py-2.5 text-xs font-medium text-cream/90 transition hover:bg-cream/10"
              >
                <Sparkles className="h-3.5 w-3.5 text-gold-light" />
                <span>Direct Google Review Link</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
}
