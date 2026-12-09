import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  MessageSquareHeart,
  Send,
  Sparkles,
  Star,
} from 'lucide-react';
import { InstagramIcon } from './InstagramIcon';
import { CAFE_BRAND, REVIEW_QUICK_TAGS } from '../data/cafeData';
import type { CustomerPass, GuestReview } from '../types';
import ClickSpark from './reactbits/ClickSpark/ClickSpark';
import SpotlightCard from './reactbits/SpotlightCard/SpotlightCard';

interface ReviewHubProps {
  reviews: GuestReview[];
  activePass: CustomerPass | null;
  onSubmitReview: (review: Omit<GuestReview, 'id' | 'createdAt'>) => void;
  onClaimGoogleBonus: () => void;
  onClaimInstagramBonus: () => void;
  onJumpToStampPass: () => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Needs Care — tell us how we can fix it',
  2: 'Fair — we’d love to make your next cup better',
  3: 'Good — share what stood out or what to improve',
  4: 'Loved It — warm & memorable!',
  5: 'Unforgettable — BKT Heritage Excellence Since 1969!',
};

export function ReviewHub({
  reviews,
  activePass,
  onSubmitReview,
  onClaimGoogleBonus,
  onClaimInstagramBonus,
  onJumpToStampPass,
}: ReviewHubProps) {
  const [rating, setRating] = useState<number>(5);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([
    'Kulhad Tea & Coffee',
    'Fresh Hot Patties',
  ]);
  const [author, setAuthor] = useState<string>(activePass?.name ?? '');
  const [message, setMessage] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const effectiveStar = hoveredStar ?? rating;
  const publicReviews = reviews.filter((r) => r.type === 'public-praise').slice(0, 6);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag].slice(0, 4)
    );
  };

  const buildReviewText = () => {
    const clean = message.trim();
    if (clean) return clean;
    if (selectedTags.length > 0) {
      return `Loved the ${selectedTags.join(', ')} at Globe Bakers & Café, BKT! Always fresh and welcoming since 1969.`;
    }
    return 'Warm hospitality and fresh bakery treats at Globe Bakers & Café, BKT!';
  };

  const handleCopyText = async () => {
    const text = buildReviewText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleGoogleReviewLaunch = async () => {
    const text = buildReviewText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {
      // Clipboard might be blocked on non-HTTPS; still proceed
    }

    onSubmitReview({
      author: author.trim() || activePass?.name || 'BKT Guest',
      rating,
      tags: selectedTags,
      message: text,
      type: 'public-praise',
      sentToGoogle: true,
    });

    if (activePass && !activePass.claimedGoogleBonus) {
      onClaimGoogleBonus();
      setStatusBanner(
        'Review copied & saved! Google Review opened — +1 Google Review Stamp added to your pass.'
      );
    } else if (!activePass) {
      setStatusBanner(
        'Review text copied & Google Review opened! Create your Stamp Pass below to collect your bonus stamp.'
      );
    } else {
      setStatusBanner('Review copied & Google Review opened — thank you for supporting BKT since 1969!');
    }

    window.open(CAFE_BRAND.googleReviewUrl, '_blank', 'noopener,noreferrer');
  };

  const handlePrivateNote = () => {
    const text = message.trim();
    if (!text) {
      setStatusBanner('Please write a short note first so our counter manager knows what happened.');
      return;
    }

    onSubmitReview({
      author: author.trim() || activePass?.name || 'Anonymous Guest',
      rating,
      tags: selectedTags,
      message: text,
      type: 'private-feedback',
      sentToGoogle: false,
    });

    setMessage('');
    setStatusBanner(
      'Thank you! Your direct note has been logged for our café manager in Barista Counter.'
    );
  };

  const handleInstagramConnect = () => {
    if (activePass && !activePass.claimedInstagramBonus) {
      onClaimInstagramBonus();
      setStatusBanner(
        'Opening @globe__cafe_bkt on Instagram — +1 Instagram Follow Stamp added to your pass!'
      );
    }
    window.open(CAFE_BRAND.instagramUrl, '_blank', 'noopener,noreferrer');
  };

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
            Every star helps neighbours in Bakshi Ka Talab discover our freshly baked patties, chai,
            and heritage craft — and earns you a bonus stamp.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          {/* Left: Interactive Google Review & Feedback Composer */}
          <div className="lg:col-span-7">
            <ClickSpark
              sparkColor={['#E2B55A', '#FAF5E6', '#C9973E']}
              sparkSize={12}
              sparkRadius={22}
              sparkCount={9}
              duration={450}
              className="block h-full"
            >
              <div className="h-full rounded-3xl border border-cream/15 bg-forest-deep/90 p-6 shadow-xl sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xs uppercase tracking-[0.16em] text-gold-light">
                    Step 1 · Tap Your Rating
                  </span>
                  <span className="rounded-full border border-cream/15 bg-cream/5 px-3 py-1 font-mono text-[11px] text-cream/80">
                    {rating} / 5 Stars
                  </span>
                </div>

                {/* Star selector */}
                <div
                  className="mt-4 flex items-center gap-2 sm:gap-3"
                  role="radiogroup"
                  aria-label="Rate your visit out of 5 stars"
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = star <= effectiveStar;
                    return (
                      <button
                        key={star}
                        type="button"
                        role="radio"
                        aria-checked={rating === star}
                        aria-label={`${star} star${star > 1 ? 's' : ''}`}
                        onMouseEnter={() => setHoveredStar(star)}
                        onMouseLeave={() => setHoveredStar(null)}
                        onClick={() => setRating(star)}
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition duration-150 active:scale-95 sm:h-14 sm:w-14 ${
                          active
                            ? 'border-gold bg-gold/20 text-gold-light shadow-[0_0_20px_rgba(201,151,62,0.2)]'
                            : 'border-cream/15 bg-forest/70 text-cream/35 hover:border-cream/30 hover:text-cream/70'
                        }`}
                      >
                        <Star
                          className={`h-6 w-6 sm:h-7 sm:w-7 ${
                            active ? 'fill-gold-light text-gold-light' : ''
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-sm font-medium text-gold-light">
                  {RATING_LABELS[effectiveStar]}
                </p>

                {/* Quick tags */}
                <div className="mt-6">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-cream/60">
                    What did you enjoy today? (Pick up to 4)
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {REVIEW_QUICK_TAGS.map((tag) => {
                      const picked = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                            picked
                              ? 'border-gold bg-gold/20 text-cream'
                              : 'border-cream/15 bg-forest/50 text-cream/70 hover:border-cream/35 hover:text-cream'
                          }`}
                        >
                          {picked ? '✓ ' : '+ '}
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Name & Message */}
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="review-author"
                      className="block font-mono text-[11px] uppercase tracking-[0.16em] text-cream/65"
                    >
                      Your Name
                    </label>
                    <input
                      id="review-author"
                      type="text"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="e.g. Ananya Sharma"
                      className="mt-1.5 w-full rounded-2xl border border-cream/15 bg-forest/80 px-4 py-2.5 text-sm text-cream placeholder:text-cream/40 focus:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="review-message"
                        className="block font-mono text-[11px] uppercase tracking-[0.16em] text-cream/65"
                      >
                        Your Review / Note
                      </label>
                      <button
                        type="button"
                        onClick={handleCopyText}
                        className="inline-flex items-center gap-1 text-xs text-gold-light hover:underline"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy draft</span>
                          </>
                        )}
                      </button>
                    </div>
                    <textarea
                      id="review-message"
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={buildReviewText()}
                      className="mt-1.5 w-full rounded-2xl border border-cream/15 bg-forest/80 px-4 py-3 text-sm text-cream placeholder:text-cream/45 focus:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                    />
                  </div>
                </div>

                {/* Action buttons — transparent Google review + helpful private note for <= 3 stars */}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleGoogleReviewLaunch}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-cream px-6 py-3 text-sm font-semibold text-ink shadow-md transition hover:bg-gold-light active:scale-97 sm:flex-none"
                  >
                    <Star className="h-4 w-4 fill-forest text-forest" />
                    <span>
                      {rating >= 4
                        ? 'Copy Praise & Open Google Review'
                        : 'Post on Google Review'}
                    </span>
                    <ExternalLink className="h-4 w-4" />
                  </button>

                  {rating <= 3 && (
                    <button
                      type="button"
                      onClick={handlePrivateNote}
                      className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold/15 px-5 py-3 text-sm font-medium text-gold-light transition hover:bg-gold/25"
                    >
                      <Send className="h-4 w-4" />
                      <span>Send Private Note to Owner</span>
                    </button>
                  )}
                </div>

                {statusBanner && (
                  <div
                    role="status"
                    className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold/35 bg-gold/10 px-4 py-3 text-xs text-cream"
                  >
                    <span>{statusBanner}</span>
                    {!activePass && (
                      <button
                        type="button"
                        onClick={onJumpToStampPass}
                        className="font-semibold text-gold-light underline underline-offset-4"
                      >
                        Create Stamp Pass →
                      </button>
                    )}
                  </div>
                )}
              </div>
            </ClickSpark>
          </div>

          {/* Right: Instagram Community Card + Stamp Incentive */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            <SpotlightCard
              theme="dark"
              spotlightColor="rgba(226, 181, 90, 0.25)"
              className="flex flex-1 flex-col justify-between rounded-3xl border border-cream/15 bg-forest-deep/90 p-6 sm:p-7"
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
                <button
                  type="button"
                  onClick={handleInstagramConnect}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-semibold text-ink transition hover:bg-gold-light active:scale-97"
                >
                  <InstagramIcon className="h-4 w-4" />
                  <span>
                    {activePass?.claimedInstagramBonus
                      ? `Visit ${CAFE_BRAND.instagramHandle} on Instagram`
                      : `Follow ${CAFE_BRAND.instagramHandle} (+1 Bonus Stamp)`}
                  </span>
                  <ExternalLink className="h-4 w-4" />
                </button>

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

        {/* Community Love Wall */}
        <div className="mt-12">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-cream/85">
              <MessageSquareHeart className="h-4 w-4 text-gold-light" />
              <h3 className="font-mono text-xs uppercase tracking-[0.18em]">
                BKT Guest Highlights &amp; Recent Reviews
              </h3>
            </div>
            <span className="font-mono text-[11px] text-cream/50">
              {publicReviews.length} showcased
            </span>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {publicReviews.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-cream/12 bg-forest-deep/70 p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-gold-light">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-3.5 w-3.5 ${
                            idx < item.rating ? 'fill-gold-light text-gold-light' : 'text-cream/20'
                          }`}
                        />
                      ))}
                    </div>
                    {item.sentToGoogle && (
                      <span className="font-mono text-[10px] uppercase tracking-wider text-sage-light">
                        Google Ready
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-cream/85">
                    “{item.message}”
                  </p>
                </div>

                <div className="mt-4 border-t border-cream/10 pt-3">
                  <p className="text-xs font-semibold text-cream">{item.author}</p>
                  {item.tags.length > 0 && (
                    <p className="mt-1 text-[11px] text-cream/55">
                      {item.tags.slice(0, 2).join(' · ')}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
