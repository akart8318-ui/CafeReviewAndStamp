import { useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  Copy,
  Gift,
  KeyRound,
  LogOut,
  ShieldCheck,
  Sparkles,
  Stamp,
  Star,
  Ticket,
  XCircle,
} from 'lucide-react';
import { InstagramIcon } from './InstagramIcon';
import {
  CAFE_BRAND,
  STAMP_CARD_SIZE,
  STAMP_MILESTONES,
} from '../data/cafeData';
import type { CustomerPass, StampEntry, StampRequest } from '../types';
import { buildCounterVerifyUrl } from '../utils/storage';
import ClickSpark from './reactbits/ClickSpark/ClickSpark';

interface StampPassportProps {
  activePass: CustomerPass | null;
  pendingRequest: StampRequest | null;
  lastResolvedRequest: StampRequest | null;
  dailyCodeHint: string;
  justStampedId: string | null;
  onCreateOrLoadPass: (name: string, phone: string) => void;
  onSwitchUser: () => void;
  onRequestOwnerStamp: (note: string) => void;
  onCancelStampRequest: () => void;
  onConfirmWithOwnerCode: (
    requestCode: string,
    approvalCode: string
  ) => { ok: boolean; message: string };
  onRedeemDailyCode: (code: string) => { ok: boolean; message: string };
  onClaimGoogleBonus: () => void;
  onClaimInstagramBonus: () => void;
  onNavigateCounter: () => void;
}

const SOURCE_LABELS: Record<StampEntry['source'], string> = {
  'owner-confirmed': 'Owner Confirmed',
  counter: 'Counter Visit',
  'daily-code': 'Visit Code',
  'google-review': 'Google Review',
  instagram: 'Instagram Club',
};

export function StampPassport({
  activePass,
  pendingRequest,
  lastResolvedRequest,
  justStampedId,
  onCreateOrLoadPass,
  onSwitchUser,
  onRequestOwnerStamp,
  onCancelStampRequest,
  onConfirmWithOwnerCode,
  onRedeemDailyCode,
  onClaimGoogleBonus,
  onClaimInstagramBonus,
  onNavigateCounter,
}: StampPassportProps) {
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [orderNote, setOrderNote] = useState('');
  const [approvalCodeInput, setApprovalCodeInput] = useState('');
  const [approvalFeedback, setApprovalFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [visitCode, setVisitCode] = useState('');
  const [codeFeedback, setCodeFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [copiedQrLink, setCopiedQrLink] = useState(false);

  const handleJoin = (e: FormEvent) => {
    e.preventDefault();
    const digits = phoneInput.replace(/\D/g, '');
    if (!nameInput.trim()) {
      setFormError('Please enter your name for your Globe Stamp Card.');
      return;
    }
    if (digits.length < 10) {
      setFormError('Please enter a 10-digit mobile number to save your stamps.');
      return;
    }
    setFormError(null);
    onCreateOrLoadPass(nameInput, digits);
    setNameInput('');
    setPhoneInput('');
  };

  const handleRequestSubmit = (e: FormEvent) => {
    e.preventDefault();
    setApprovalFeedback(null);
    onRequestOwnerStamp(orderNote);
    setOrderNote('');
  };

  const handleApprovalSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!pendingRequest || !approvalCodeInput.trim()) return;
    const res = onConfirmWithOwnerCode(
      pendingRequest.requestCode,
      approvalCodeInput
    );
    setApprovalFeedback(res);
    if (res.ok) {
      setApprovalCodeInput('');
    }
  };

  const handleCodeSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!visitCode.trim()) return;
    const res = onRedeemDailyCode(visitCode);
    setCodeFeedback(res);
    if (res.ok) setVisitCode('');
  };

  const stampCount = activePass?.stamps.length ?? 0;
  const activeRewards =
    activePass?.redemptions.filter((r) => !r.redeemedAt) ?? [];

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://globecafebkt.vercel.app';
  const passVerifyUrl = activePass
    ? buildCounterVerifyUrl(activePass, pendingRequest, origin)
    : '';

  const handleCopyVerifyLink = async () => {
    if (!passVerifyUrl) return;
    try {
      await navigator.clipboard.writeText(passVerifyUrl);
      setCopiedQrLink(true);
      setTimeout(() => setCopiedQrLink(false), 2200);
    } catch {
      setCopiedQrLink(false);
    }
  };

  const primaryMilestone = STAMP_MILESTONES[0];
  const offerUnlocked = stampCount >= STAMP_CARD_SIZE || activeRewards.length > 0;

  return (
    <section
      id="stamp-club"
      className="no-print relative border-b border-cream/10 bg-forest-deep py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold-light">
              Globe Loyalty Club · Est. 1969
            </p>
            <h2 className="mt-2 font-serif text-3xl tracking-tight text-cream sm:text-5xl">
              5-Stamp Tea &amp; Offer Passport
            </h2>
          </div>
          <p className="max-w-md text-sm text-cream/75">
            Collect 5 stamps after owner confirmation at the counter and unlock a{' '}
            <strong className="text-cream">complimentary Kulhad Tea or Special Café Offer</strong>.
          </p>
        </div>

        {/* 5-Stamp Offer Highlight Banner */}
        <div
          className={`mt-8 flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${
            offerUnlocked
              ? 'border-gold bg-gold/15 text-cream'
              : 'border-cream/15 bg-forest/70 text-cream/90'
          }`}
        >
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gold/20 text-gold-light">
              <Gift className="h-5 w-5" />
            </div>
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-gold-light">
                {primaryMilestone.badge} · Complete 5 Stamps
              </span>
              <h3 className="mt-0.5 font-serif text-2xl text-cream">
                {primaryMilestone.title}
              </h3>
              <p className="text-xs text-cream/75">{primaryMilestone.reward}</p>
            </div>
          </div>
          <div className="shrink-0">
            {offerUnlocked ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 font-mono text-xs font-semibold text-ink">
                <CheckCircle2 className="h-4 w-4" />
                Offer Unlocked — Show at Counter
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-full border border-cream/20 bg-forest-deep px-4 py-2 font-mono text-xs text-cream/85">
                {STAMP_CARD_SIZE - stampCount} more stamp
                {STAMP_CARD_SIZE - stampCount === 1 ? '' : 's'} to Free Tea / Offer
              </span>
            )}
          </div>
        </div>

        {/* Main Passport Area */}
        <div className="mt-8">
          {!activePass ? (
            <div className="grid items-center gap-8 rounded-3xl border border-gold/30 bg-cream p-6 text-ink shadow-2xl sm:p-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <div className="flex items-center gap-3">
                  <img
                    src={CAFE_BRAND.logoSrc}
                    alt="Globe Bakers & Café Logo"
                    className="h-14 w-14 rounded-full border border-gold object-cover"
                  />
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-forest">
                      5-Stamp Digital Card
                    </span>
                    <h3 className="font-serif text-3xl text-ink">
                      Join the Globe Regulars Club
                    </h3>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-ink/75">
                  Enter your name and mobile number to activate your{' '}
                  <strong>5-Stamp Heritage Passport</strong>. Complete 5 stamps to claim your
                  complimentary Kulhad Tea or special café offer at the counter.
                </p>

                <ul className="mt-5 space-y-2.5 text-sm text-ink/85">
                  <li className="flex items-center gap-2.5">
                    <Stamp className="h-4 w-4 text-gold" />
                    <span>1 stamp marked after owner confirmation at counter</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Sparkles className="h-4 w-4 text-gold" />
                    <span>+1 instant bonus stamp for posting a Google Review</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <InstagramIcon className="h-4 w-4 text-gold" />
                    <span>+1 instant bonus stamp for following {CAFE_BRAND.instagramHandle}</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Gift className="h-4 w-4 text-gold" />
                    <span>On 5th stamp: Free Kulhad Tea or Special Café Offer!</span>
                  </li>
                </ul>
              </div>

              <form
                onSubmit={handleJoin}
                className="rounded-2xl border border-forest/15 bg-cream-dark/70 p-6 lg:col-span-6"
              >
                <h4 className="font-serif text-2xl text-ink">
                  Activate or Open Your Pass
                </h4>
                <div className="mt-4 space-y-4">
                  <div>
                    <label
                      htmlFor="pass-name"
                      className="block font-mono text-[11px] uppercase tracking-wider text-forest"
                    >
                      Full Name
                    </label>
                    <input
                      id="pass-name"
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="e.g. Kabir Srivastava"
                      className="mt-1.5 w-full rounded-xl border border-forest/20 bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:border-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pass-phone"
                      className="block font-mono text-[11px] uppercase tracking-wider text-forest"
                    >
                      Mobile Number (10 digits)
                    </label>
                    <input
                      id="pass-phone"
                      type="tel"
                      inputMode="numeric"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="mt-1.5 w-full rounded-xl border border-forest/20 bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:border-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                    />
                  </div>
                </div>

                {formError && (
                  <p className="mt-3 text-xs font-medium text-red-700">{formError}</p>
                )}

                <button
                  type="submit"
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream shadow-md transition hover:bg-forest-mid active:scale-97"
                >
                  <Award className="h-4 w-4 text-gold-light" />
                  <span>Open My 5-Stamp Pass</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Physical Heritage Stamp Card UI */}
              <div className="lg:col-span-8">
                <ClickSpark
                  sparkColor={['#173329', '#C9973E', '#E2B55A']}
                  sparkSize={12}
                  sparkRadius={24}
                  sparkCount={10}
                  duration={450}
                  className="block"
                >
                  <div className="relative overflow-hidden rounded-3xl border-2 border-gold/60 bg-cream p-6 text-ink shadow-2xl sm:p-8">
                    {/* Card Header */}
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-forest/15 pb-5">
                      <div className="flex items-center gap-3.5">
                        <img
                          src={CAFE_BRAND.logoSrc}
                          alt="Globe Bakers & Café Crest"
                          className="h-14 w-14 rounded-full border-2 border-gold object-cover shadow-sm"
                        />
                        <div>
                          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-forest">
                            Card #{activePass.cardNumber} · {activePass.memberId}
                          </span>
                          <h3 className="font-serif text-3xl text-ink">
                            {activePass.name}
                          </h3>
                          <p className="font-mono text-xs text-ink/65">
                            +91 {activePass.phone} · {activePass.totalLifetimeStamps} lifetime stamps
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex flex-col items-center gap-1">
                          <div
                            title="Scan at counter to open & verify customer data"
                            className="rounded-xl border border-forest/15 bg-white p-2 shadow-sm"
                          >
                            <QRCodeSVG
                              value={passVerifyUrl}
                              size={70}
                              bgColor="#FFFFFF"
                              fgColor="#173329"
                              level="M"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={handleCopyVerifyLink}
                            className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-forest hover:underline"
                          >
                            {copiedQrLink ? (
                              <>
                                <Check className="h-2.5 w-2.5" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-2.5 w-2.5" />
                                <span>Counter QR</span>
                              </>
                            )}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={onSwitchUser}
                          title="Switch guest pass"
                          className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-cream-dark px-3 py-1.5 text-xs font-medium text-forest transition hover:bg-forest hover:text-cream"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Switch</span>
                        </button>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-5 flex items-center justify-between text-xs font-medium text-forest">
                      <span>
                        Card Progress: <strong>{stampCount}</strong> of {STAMP_CARD_SIZE} Stamps
                      </span>
                      <span className="font-mono text-[11px]">
                        {Math.round((stampCount / STAMP_CARD_SIZE) * 100)}%
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-forest/12">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-forest via-sage to-gold transition-[width] duration-500"
                        style={{
                          width: `${Math.min(100, (stampCount / STAMP_CARD_SIZE) * 100)}%`,
                        }}
                      />
                    </div>

                    {/* 5 Circular Ink Stamp Slots */}
                    <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-5 sm:gap-3.5">
                      {Array.from({ length: STAMP_CARD_SIZE }).map((_, idx) => {
                        const stamp = activePass.stamps[idx];
                        const isFinal = idx + 1 === STAMP_CARD_SIZE;
                        const isNew = stamp && stamp.id === justStampedId;

                        return (
                          <div
                            key={idx}
                            className={`relative flex min-h-[138px] flex-col items-center justify-center rounded-2xl border-2 p-3 text-center transition ${
                              stamp
                                ? 'border-forest/45 bg-cream-dark/75'
                                : isFinal
                                ? 'border-dashed border-gold bg-gold/10'
                                : 'border-dashed border-forest/20 bg-white/55'
                            }`}
                          >
                            {isFinal && (
                              <span
                                className={`absolute -top-2.5 rounded-full px-2.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider ${
                                  stamp
                                    ? 'bg-gold text-ink'
                                    : 'border border-gold bg-cream text-forest'
                                }`}
                              >
                                Free Tea / Offer
                              </span>
                            )}

                            {stamp ? (
                              <div
                                className={`flex flex-col items-center ${
                                  isNew ? 'animate-stamp-land' : '-rotate-6'
                                }`}
                              >
                                <div className="relative flex h-16 w-16 items-center justify-center rounded-full border-2 border-forest bg-forest/10 p-1 shadow-inner">
                                  <img
                                    src={CAFE_BRAND.logoSrc}
                                    alt="Globe Stamp Seal"
                                    className="h-full w-full rounded-full object-cover opacity-90"
                                  />
                                </div>
                                <span className="mt-1.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-forest">
                                  {SOURCE_LABELS[stamp.source]}
                                </span>
                                <span className="font-mono text-[9px] text-ink/55">
                                  {new Date(stamp.stampedAt).toLocaleDateString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                  })}
                                </span>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center text-ink/45">
                                {isFinal ? (
                                  <Gift className="h-6 w-6 text-gold" />
                                ) : (
                                  <Coffee className="h-6 w-6 stroke-[1.5]" />
                                )}
                                <span className="mt-1.5 font-mono text-xs font-medium text-ink/70">
                                  Stamp #{idx + 1}
                                </span>
                                {isFinal && (
                                  <span className="mt-0.5 text-[10px] font-medium text-forest">
                                    Tea / Offer
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Active Reward Vouchers */}
                    {activeRewards.length > 0 && (
                      <div className="mt-6 rounded-2xl border-2 border-gold bg-gold/20 p-4">
                        <div className="flex items-center gap-2 text-forest">
                          <Ticket className="h-4 w-4 text-gold" />
                          <h4 className="font-mono text-xs font-semibold uppercase tracking-wider">
                            5-Stamp Tea / Offer Ready to Redeem ({activeRewards.length})
                          </h4>
                        </div>
                        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                          {activeRewards.map((rwd) => (
                            <div
                              key={rwd.id}
                              className="flex items-center justify-between gap-3 rounded-xl border border-forest/15 bg-white px-3.5 py-2.5"
                            >
                              <div>
                                <p className="text-xs font-semibold text-ink">
                                  {rwd.title}
                                </p>
                                <p className="font-mono text-[11px] text-forest">
                                  Voucher: <strong>{rwd.code}</strong>
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={onNavigateCounter}
                                className="rounded-full bg-forest px-3 py-1 text-[11px] font-medium text-cream hover:bg-forest-mid"
                              >
                                Counter Verify
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </ClickSpark>
              </div>

              {/* Right Column: Earn Stamps Actions */}
              <div className="flex flex-col gap-4 lg:col-span-4">
                {/* 1. Primary Flow: Customer Request -> Owner Confirmation -> 1 Stamp */}
                <div className="rounded-3xl border-2 border-gold/55 bg-forest p-6 shadow-lg">
                  <div className="flex items-center justify-between gap-2 text-gold-light">
                    <span className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em]">
                      <Stamp className="h-4 w-4" />
                      1 · Visit Stamp Request
                    </span>
                    {pendingRequest && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-gold/20 px-2.5 py-0.5 font-mono text-[10px] text-gold-light">
                        <Clock className="h-3 w-3" />
                        Pending
                      </span>
                    )}
                  </div>

                  {!pendingRequest ? (
                    <form onSubmit={handleRequestSubmit} className="mt-3 space-y-3">
                      <p className="text-xs leading-relaxed text-cream/80">
                        At the café? Send a stamp request and get confirmation from the owner on
                        the Counter Page to mark <strong>+1 stamp</strong>.
                      </p>

                      {lastResolvedRequest && (
                        <div
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                            lastResolvedRequest.status === 'approved'
                              ? 'border-gold/40 bg-gold/15 text-gold-light'
                              : 'border-red-400/35 bg-red-950/40 text-red-200'
                          }`}
                        >
                          {lastResolvedRequest.status === 'approved' ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                          ) : (
                            <XCircle className="h-4 w-4 shrink-0" />
                          )}
                          <span>
                            {lastResolvedRequest.status === 'approved'
                              ? `Request #${lastResolvedRequest.requestCode} confirmed by counter — 1 stamp marked!`
                              : `Request #${lastResolvedRequest.requestCode} was declined at counter.`}
                          </span>
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="visit-order-note"
                          className="block font-mono text-[10px] uppercase tracking-wider text-cream/65"
                        >
                          Order / Table Note (Optional)
                        </label>
                        <input
                          id="visit-order-note"
                          type="text"
                          value={orderNote}
                          onChange={(e) => setOrderNote(e.target.value)}
                          placeholder="e.g. Kulhad Chai & Paneer Pattie"
                          className="mt-1 w-full rounded-xl border border-cream/20 bg-forest-deep px-3.5 py-2 text-xs text-cream placeholder:text-cream/35 focus:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                        />
                      </div>

                      <button
                        type="submit"
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-gold px-4 py-2.5 text-xs font-semibold text-ink shadow-md transition hover:bg-gold-light active:scale-97"
                      >
                        <Stamp className="h-4 w-4" />
                        <span>Request 1 Stamp from Owner</span>
                      </button>
                    </form>
                  ) : (
                    <div className="mt-3 space-y-3.5">
                      <div className="rounded-2xl border border-gold/40 bg-forest-deep p-3.5 text-center">
                        <p className="font-mono text-[10px] uppercase tracking-widest text-gold-light">
                          Show Request ID or QR to Counter
                        </p>
                        <p className="mt-1 font-mono text-3xl font-bold tracking-[0.2em] text-cream">
                          #{pendingRequest.requestCode}
                        </p>
                        <p className="mt-1 text-[11px] text-cream/65">
                          Order: {pendingRequest.note}
                        </p>
                      </div>

                      <form onSubmit={handleApprovalSubmit} className="space-y-2">
                        <label
                          htmlFor="owner-approval-code"
                          className="block font-mono text-[10px] uppercase tracking-wider text-cream/70"
                        >
                          Enter Counter Confirmation Code
                        </label>
                        <div className="flex gap-2">
                          <input
                            id="owner-approval-code"
                            type="text"
                            value={approvalCodeInput}
                            onChange={(e) =>
                              setApprovalCodeInput(e.target.value.toUpperCase())
                            }
                            placeholder="G-XXXX"
                            className="min-w-0 flex-1 rounded-xl border border-cream/20 bg-forest-deep px-3 py-2 font-mono text-xs uppercase tracking-widest text-cream placeholder:text-cream/35 focus:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                          />
                          <button
                            type="submit"
                            className="rounded-xl bg-cream px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-gold-light"
                          >
                            Confirm
                          </button>
                        </div>
                        {approvalFeedback && (
                          <p
                            className={`text-[11px] font-medium ${
                              approvalFeedback.ok ? 'text-gold-light' : 'text-red-300'
                            }`}
                          >
                            {approvalFeedback.message}
                          </p>
                        )}
                      </form>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={onNavigateCounter}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-gold/45 bg-gold/15 px-3 py-2 text-[11px] font-semibold text-gold-light transition hover:bg-gold/25"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Open Counter Page</span>
                        </button>
                        <button
                          type="button"
                          onClick={onCancelStampRequest}
                          className="rounded-full border border-cream/20 px-3 py-2 text-[11px] text-cream/70 transition hover:bg-cream/10 hover:text-cream"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Social & Review Bonus Stamps */}
                <div className="rounded-3xl border border-cream/15 bg-forest p-5">
                  <p className="font-mono text-xs uppercase tracking-[0.16em] text-gold-light">
                    2 · Instant Bonus Stamps
                  </p>
                  <div className="mt-3 space-y-2.5">
                    <button
                      type="button"
                      disabled={activePass.claimedGoogleBonus}
                      onClick={() => {
                        onClaimGoogleBonus();
                        window.open(
                          CAFE_BRAND.googleReviewUrl,
                          '_blank',
                          'noopener,noreferrer'
                        );
                      }}
                      className={`flex w-full items-center justify-between rounded-2xl border px-4 py-2.5 text-left text-xs font-medium transition ${
                        activePass.claimedGoogleBonus
                          ? 'border-gold/30 bg-gold/10 text-cream/65'
                          : 'border-cream/20 bg-forest-deep text-cream hover:border-gold'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Star className="h-4 w-4 fill-gold text-gold" />
                        <span>Google Review Bonus</span>
                      </span>
                      <span className="font-mono text-[11px] text-gold-light">
                        {activePass.claimedGoogleBonus ? 'Claimed ✓' : '+1 Stamp'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={activePass.claimedInstagramBonus}
                      onClick={() => {
                        onClaimInstagramBonus();
                        window.open(
                          CAFE_BRAND.instagramUrl,
                          '_blank',
                          'noopener,noreferrer'
                        );
                      }}
                      className={`flex w-full items-center justify-between rounded-2xl border px-4 py-2.5 text-left text-xs font-medium transition ${
                        activePass.claimedInstagramBonus
                          ? 'border-gold/30 bg-gold/10 text-cream/65'
                          : 'border-cream/20 bg-forest-deep text-cream hover:border-gold'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <InstagramIcon className="h-4 w-4 text-gold-light" />
                        <span>Follow {CAFE_BRAND.instagramHandle}</span>
                      </span>
                      <span className="font-mono text-[11px] text-gold-light">
                        {activePass.claimedInstagramBonus ? 'Claimed ✓' : '+1 Stamp'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* 3. Daily Counter Visit Code */}
                <form
                  onSubmit={handleCodeSubmit}
                  className="rounded-3xl border border-cream/15 bg-forest p-5"
                >
                  <div className="flex items-center gap-2 text-gold-light">
                    <KeyRound className="h-4 w-4" />
                    <h3 className="font-mono text-xs uppercase tracking-[0.16em]">
                      3 · Today’s Counter Code
                    </h3>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={visitCode}
                      onChange={(e) => setVisitCode(e.target.value.toUpperCase())}
                      placeholder="e.g. BKT69"
                      className="min-w-0 flex-1 rounded-xl border border-cream/20 bg-forest-deep px-3.5 py-2 font-mono text-xs uppercase tracking-widest text-cream placeholder:text-cream/35 focus:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-cream/15 px-4 py-2 text-xs font-semibold text-cream transition hover:bg-gold hover:text-ink"
                    >
                      Apply
                    </button>
                  </div>
                  {codeFeedback && (
                    <p
                      className={`mt-2 text-xs font-medium ${
                        codeFeedback.ok ? 'text-gold-light' : 'text-red-300'
                      }`}
                    >
                      {codeFeedback.message}
                    </p>
                  )}
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
