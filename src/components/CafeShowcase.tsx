import { Coffee, Cookie, ExternalLink, MapPin, Sparkles } from 'lucide-react';
import { InstagramIcon } from './InstagramIcon';
import { CAFE_BRAND, CAFE_FAVORITES } from '../data/cafeData';
import SpotlightCard from './reactbits/SpotlightCard/SpotlightCard';

export function CafeShowcase() {
  return (
    <section
      id="cafe-gallery"
      className="no-print border-t border-cream/10 bg-forest-deep py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold-light">
              Inside Our BKT Counter
            </p>
            <h2 className="mt-2 font-serif text-3xl tracking-tight text-cream sm:text-5xl">
              Fresh Out of the Oven Since 1969
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={CAFE_BRAND.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/15 px-4 py-2 text-xs font-medium text-gold-light transition hover:bg-gold/25"
            >
              <InstagramIcon className="h-3.5 w-3.5" />
              <span>Follow {CAFE_BRAND.instagramHandle}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={CAFE_BRAND.googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-cream/20 bg-cream/5 px-4 py-2 text-xs font-medium text-cream transition hover:bg-cream/10"
            >
              <MapPin className="h-3.5 w-3.5 text-gold-light" />
              <span>Find Us on Google</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {/* Real café photography grid */}
        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <div className="group relative overflow-hidden rounded-3xl border border-cream/15 bg-forest lg:col-span-7">
            <img
              src={CAFE_BRAND.interiorImgSrc}
              alt="Globe Bakers & Café BKT interior with veg and non-veg patty warmers, menu board, and snack shelves"
              className="h-72 w-full object-cover sm:h-96"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-forest-deep/95 via-forest-deep/65 to-transparent p-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-gold-light">
                <Sparkles className="h-3 w-3" />
                Hot Patties · Cakes · Kulhad Chai
              </span>
              <p className="mt-2 font-serif text-2xl text-cream">
                Dedicated Veg &amp; Non-Veg Warmers, Fresh Bakery Shelves &amp; Live Beverage Bar
              </p>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-3xl border border-cream/15 bg-forest lg:col-span-5">
            <img
              src={CAFE_BRAND.counterImgSrc}
              alt="Globe Bakers & Café BKT front counter with brass oval sign"
              className="h-72 w-full object-cover sm:h-96"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-forest-deep/95 via-forest-deep/65 to-transparent p-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cream/15 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-cream">
                <Coffee className="h-3 w-3 text-gold-light" />
                Self-Service Heritage Counter
              </span>
              <p className="mt-2 font-serif text-2xl text-cream">
                Show Your Digital Stamp Pass at Billing to Earn &amp; Redeem
              </p>
            </div>
          </div>
        </div>

        {/* Real menu highlights */}
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {CAFE_FAVORITES.map((group) => (
            <SpotlightCard
              key={group.category}
              theme="dark"
              spotlightColor="rgba(201, 151, 62, 0.22)"
              className="rounded-3xl border border-cream/12 bg-forest/80 p-6"
            >
              <div className="flex items-center gap-2.5 text-gold-light">
                <Cookie className="h-4 w-4" />
                <h3 className="font-mono text-xs uppercase tracking-[0.16em]">
                  {group.category}
                </h3>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-cream/85">
                {group.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-center justify-between border-b border-cream/8 pb-2 last:border-none last:pb-0"
                  >
                    <span>{item}</span>
                    <span className="font-mono text-[10px] text-gold-light/80">BKT</span>
                  </li>
                ))}
              </ul>
            </SpotlightCard>
          ))}
        </div>
      </div>
    </section>
  );
}
