import { ArrowUpRight, Award, Sparkles, Star } from 'lucide-react';
import { InstagramIcon } from './InstagramIcon';
import { CAFE_BRAND } from '../data/cafeData';
import BlurText from './reactbits/BlurText/BlurText';
import CountUp from './reactbits/CountUp/CountUp';
import TiltedCard from './reactbits/TiltedCard/TiltedCard';

interface HeroSectionProps {
  customerStamps: number;
  memberName: string | null;
}

export function HeroSection({ customerStamps, memberName }: HeroSectionProps) {
  return (
    <section
      id="top"
      className="no-print relative overflow-hidden border-b border-cream/10 bg-gradient-to-b from-forest-deep via-forest to-forest-deep"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-20">
        {/* Left editorial column */}
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3.5 py-1.5 text-xs font-medium text-gold-light">
            <span className="h-1.5 w-1.5 rounded-full bg-gold-light" />
            <span className="font-mono uppercase tracking-[0.18em]">
              Since 1969 · Bakshi Ka Talab
            </span>
          </div>

          <h1 className="mt-6 font-serif text-4xl leading-[0.96] tracking-tight text-cream sm:text-6xl lg:text-7xl">
            <BlurText
              text="Baked with Heritage."
              animateBy="words"
              direction="bottom"
              delay={75}
              trigger="load"
              className="block"
            />
            <span className="mt-1 block italic text-gold-light">
              Shared Over Chai.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-cream/78 sm:text-lg">
            Welcome to <strong className="font-semibold text-cream">Globe Bakers &amp; Café</strong>.
            Leave a quick Google review, stay connected with{' '}
            <a
              href={CAFE_BRAND.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-gold/60 underline-offset-4 transition hover:text-gold-light"
            >
              {CAFE_BRAND.instagramHandle}
            </a>
            , and collect stamps on your digital passport for warm patties, kulhad chai, and café treats.
          </p>

          {/* Primary CTAs */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#stamp-club"
              className="group inline-flex items-center gap-2.5 rounded-full bg-cream px-6 py-3 text-sm font-semibold text-ink shadow-md transition hover:bg-gold-light active:scale-97"
            >
              <Award className="h-4 w-4 text-forest" />
              <span>
                {memberName
                  ? `Open ${memberName.split(' ')[0]}’s Stamp Card (${customerStamps}/5)`
                  : 'Open Your Stamp Card'}
              </span>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>

            <a
              href="#reviews"
              className="inline-flex items-center gap-2 rounded-full border border-cream/25 bg-forest-mid/60 px-5 py-3 text-sm font-medium text-cream backdrop-blur-sm transition hover:border-gold/60 hover:bg-forest-mid"
            >
              <Star className="h-4 w-4 fill-gold text-gold" />
              <span>Rate &amp; Review Us</span>
            </a>

            <a
              href={CAFE_BRAND.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit Globe Bakers & Café Instagram"
              className="inline-flex items-center gap-2 rounded-full border border-cream/15 bg-cream/5 px-4 py-3 text-sm font-medium text-cream/90 transition hover:border-cream/35 hover:bg-cream/10"
            >
              <InstagramIcon className="h-4 w-4 text-gold-light" />
              <span>{CAFE_BRAND.instagramHandle}</span>
            </a>
          </div>

          {/* Heritage metrics */}
          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-cream/12 pt-6">
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-cream/55">
                Established
              </dt>
              <dd className="mt-1 font-serif text-3xl text-cream sm:text-4xl">
                <CountUp to={1969} from={1920} duration={1.4} separator="" trigger="load" />
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-cream/55">
                Years in BKT
              </dt>
              <dd className="mt-1 font-serif text-3xl text-gold-light sm:text-4xl">
                <CountUp to={57} from={1} duration={1.4} suffix="+" trigger="load" />
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-cream/55">
                Free Tea / Offer
              </dt>
              <dd className="mt-1 font-serif text-3xl text-cream sm:text-4xl">
                <CountUp to={5} from={0} duration={1} suffix=" Stamps" trigger="load" />
              </dd>
            </div>
          </dl>
        </div>

        {/* Right media column: TiltedCard with real café counter photo + crest */}
        <div className="lg:col-span-5">
          <div className="relative mx-auto max-w-md">
            <TiltedCard
              imageSrc={CAFE_BRAND.counterImgSrc}
              altText="Globe Bakers & Café BKT counter with fluted green paneling and illuminated gold signage"
              captionText="Globe Bakers & Café · BKT"
              containerHeight="440px"
              containerWidth="100%"
              imageHeight="440px"
              imageWidth="100%"
              rotateAmplitude={7}
              scaleOnHover={1.02}
              showTooltip={false}
              glare={0.28}
              glareColor="#E2B55A"
              radius={28}
              displayOverlayContent={true}
              overlayContent={
                <div className="flex h-full w-full flex-col justify-between p-5">
                  <div className="flex items-start justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-cream/25 bg-forest-deep/80 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-cream backdrop-blur-md">
                      <Sparkles className="h-3 w-3 text-gold-light" />
                      BKT Heritage Counter
                    </span>
                    <div className="h-14 w-14 overflow-hidden rounded-full border-2 border-gold bg-cream shadow-lg">
                      <img
                        src={CAFE_BRAND.logoSrc}
                        alt="Globe Bakers & Café Seal"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl border border-cream/20 bg-forest-deep/85 p-4 backdrop-blur-md">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold-light">
                      Self-Service · Fresh Daily
                    </p>
                    <p className="mt-1 font-serif text-xl text-cream">
                      Scan, Review &amp; Earn Free Tea or Café Offers
                    </p>
                    <p className="mt-1 text-xs text-cream/75">
                      Complete 5 stamps to unlock a complimentary tea or special offer.
                    </p>
                  </div>
                </div>
              }
            />
          </div>
        </div>
      </div>
    </section>
  );
}
