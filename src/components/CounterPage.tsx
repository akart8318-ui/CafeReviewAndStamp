import { useMemo, useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Coffee,
  Gift,
  KeyRound,
  Lock,
  MessageSquare,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Stamp,
  Ticket,
  Users,
  XCircle,
} from 'lucide-react';
import { CAFE_BRAND, STAMP_CARD_SIZE } from '../data/cafeData';
import type {
  CustomerPass,
  GuestReview,
  StaffConfig,
  StampRequest,
} from '../types';
import {
  computeApprovalCode,
  decodeGuestTransferParam,
  type GuestTransferPayload,
} from '../utils/storage';

interface CounterPageProps {
  allPasses: Record<string, CustomerPass>;
  stampRequests: StampRequest[];
  reviews: GuestReview[];
  staffConfig: StaffConfig;
  importedGuestPhone: string | null;
  onNavigateHome: () => void;
  onImportGuestPayload: (payload: GuestTransferPayload) => void;
  onUpdateStaffConfig: (next: StaffConfig) => void;
  onResolveStampRequest: (
    requestId: string,
    decision: 'approved' | 'declined'
  ) => void;
  onStaffStamp: (phone: string, note: string) => void;
  onRedeemReward: (phone: string, rewardId: string) => void;
}

const SESSION_UNLOCK_KEY = 'globe_counter_unlocked_v1';

export function CounterPage({
  allPasses,
  stampRequests,
  reviews,
  staffConfig,
  importedGuestPhone,
  onNavigateHome,
  onImportGuestPayload,
  onUpdateStaffConfig,
  onResolveStampRequest,
  onStaffStamp,
  onRedeemReward,
}: CounterPageProps) {
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_UNLOCK_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const [tab, setTab] = useState<'customers' | 'requests' | 'feedback' | 'standee'>(
    'customers'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'offer-ready' | 'pending'>(
    'all'
  );
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);
  const [guestReqInput, setGuestReqInput] = useState('');

  const passList = useMemo(
    () =>
      Object.values(allPasses).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt)
      ),
    [allPasses]
  );

  const pendingRequests = useMemo(
    () => stampRequests.filter((r) => r.status === 'pending'),
    [stampRequests]
  );

  const privateNotes = useMemo(
    () => reviews.filter((r) => r.type === 'private-feedback'),
    [reviews]
  );

  const totalOffersReady = useMemo(
    () =>
      passList.reduce(
        (sum, p) => sum + p.redemptions.filter((r) => !r.redeemedAt).length,
        0
      ),
    [passList]
  );

  const totalStampsIssued = useMemo(
    () => passList.reduce((sum, p) => sum + p.totalLifetimeStamps, 0),
    [passList]
  );

  const filteredPasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return passList.filter((p) => {
      if (
        filterMode === 'offer-ready' &&
        !p.redemptions.some((r) => !r.redeemedAt)
      ) {
        return false;
      }
      if (
        filterMode === 'pending' &&
        !pendingRequests.some((r) => r.phone === p.phone)
      ) {
        return false;
      }
      if (!q) return true;
      const hasVoucher = p.redemptions.some((r) =>
        r.code.toLowerCase().includes(q)
      );
      return (
        p.name.toLowerCase().includes(q) ||
        p.phone.includes(q) ||
        p.memberId.toLowerCase().includes(q) ||
        hasVoucher
      );
    });
  }, [passList, searchQuery, filterMode, pendingRequests]);

  const highlightedGuest = importedGuestPhone
    ? allPasses[importedGuestPhone] ?? null
    : null;

  const cleanGuestReq = guestReqInput.replace(/\D/g, '');
  const generatedApprovalCode =
    cleanGuestReq.length === 4
      ? computeApprovalCode(cleanGuestReq, staffConfig.pin)
      : null;

  const siteUrl =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://globecafebkt.vercel.app';

  const handlePinSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === staffConfig.pin) {
      setUnlocked(true);
      setPinError(false);
      setPinInput('');
      try {
        sessionStorage.setItem(SESSION_UNLOCK_KEY, '1');
      } catch {
        // ignore
      }
    } else {
      setPinError(true);
    }
  };

  const handleLock = () => {
    setUnlocked(false);
    try {
      sessionStorage.removeItem(SESSION_UNLOCK_KEY);
    } catch {
      // ignore
    }
  };

  const handleRotateCode = () => {
    const suffix = Math.floor(100 + Math.random() * 900);
    onUpdateStaffConfig({
      ...staffConfig,
      dailyCode: `GLB${suffix}`,
    });
  };

  const handleVerifyLookup = (e: FormEvent) => {
    e.preventDefault();
    const raw = verifyInput.trim();
    if (!raw) return;

    // 1. Check if pasted a Counter QR URL (?guest=...)
    const guestMatch = /[?&]guest=([^&]+)/.exec(raw);
    if (guestMatch) {
      const payload = decodeGuestTransferParam(decodeURIComponent(guestMatch[1]));
      if (payload) {
        onImportGuestPayload(payload);
        setSearchQuery(payload.phone);
        setVerifyFeedback(
          `Verified & synced ${payload.name} (${payload.memberId}) from QR link.`
        );
        setVerifyInput('');
        return;
      }
    }

    // 2. Check if matching a 4-digit Request ID
    const reqHit = pendingRequests.find((r) => r.requestCode === raw.replace('#', ''));
    if (reqHit) {
      setSearchQuery(reqHit.phone);
      setTab('requests');
      setVerifyFeedback(
        `Found pending Request #${reqHit.requestCode} for ${reqHit.memberName}.`
      );
      return;
    }

    // 3. Check if matching a voucher code or phone/memberId
    const upper = raw.toUpperCase();
    const voucherOwner = passList.find((p) =>
      p.redemptions.some((r) => r.code.toUpperCase() === upper)
    );
    if (voucherOwner) {
      setSearchQuery(upper);
      setTab('customers');
      setVerifyFeedback(
        `Voucher ${upper} verified for ${voucherOwner.name} (+91 ${voucherOwner.phone}).`
      );
      return;
    }

    setSearchQuery(raw);
    setTab('customers');
    setVerifyFeedback(`Filtered customer directory for "${raw}".`);
  };

  return (
    <div className="min-h-screen bg-forest-deep text-cream">
      {/* Counter Top Bar */}
      <header className="no-print sticky top-0 z-40 border-b border-cream/12 bg-forest-deep/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src={CAFE_BRAND.logoSrc}
              alt="Globe Bakers & Café Crest"
              className="h-10 w-10 rounded-full border border-gold/70 object-cover"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-xl text-cream">
                  {CAFE_BRAND.name}
                </span>
                <span className="rounded-full border border-gold/40 bg-gold/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-gold-light">
                  Counter Portal
                </span>
              </div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-cream/60">
                Customer Data, Stamp Confirmation &amp; 5-Stamp Tea Offer Verification
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 bg-cream/5 px-4 py-2 text-xs font-medium text-cream transition hover:bg-cream/15"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Customer Page</span>
            </button>
            {unlocked && (
              <button
                type="button"
                onClick={handleLock}
                className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-3.5 py-2 text-xs font-medium text-gold-light transition hover:bg-gold/25"
              >
                <Lock className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Lock</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {!unlocked ? (
          <div className="mx-auto max-w-md rounded-3xl border border-gold/40 bg-forest p-8 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold/20 text-gold-light">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <h1 className="mt-4 font-serif text-3xl text-cream">
              Counter Staff Verification
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-cream/75">
              Enter your Café Counter PIN to view customer data, confirm visit stamps, and
              verify 5-stamp tea &amp; offer vouchers.
            </p>
            <p className="mt-2 font-mono text-xs text-gold-light">
              Default PIN: <code className="rounded bg-cream/10 px-2 py-0.5">1969</code>
            </p>

            <form onSubmit={handlePinSubmit} className="mt-6 space-y-4">
              <input
                type="password"
                inputMode="numeric"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="••••"
                className="w-full rounded-2xl border border-cream/20 bg-forest-deep px-4 py-3 text-center font-mono text-xl tracking-[0.45em] text-cream focus:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              />
              {pinError && (
                <p className="text-xs font-medium text-red-300">
                  Incorrect PIN. Try 1969.
                </p>
              )}
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gold px-6 py-3 text-sm font-semibold text-ink transition hover:bg-gold-light"
              >
                <KeyRound className="h-4 w-4" />
                <span>Open Counter Dashboard</span>
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Highlighted Guest Imported via QR Scan */}
            {highlightedGuest && (
              <div className="no-print rounded-3xl border-2 border-gold bg-cream p-5 text-ink shadow-xl sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-forest text-gold-light">
                      <QrCode className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-forest">
                        Verified from Customer QR · {highlightedGuest.memberId}
                      </span>
                      <h2 className="font-serif text-2xl text-ink">
                        {highlightedGuest.name} (+91 {highlightedGuest.phone})
                      </h2>
                      <p className="text-xs text-ink/70">
                        Card #{highlightedGuest.cardNumber} ·{' '}
                        <strong>
                          {highlightedGuest.stamps.length}/{STAMP_CARD_SIZE} stamps
                        </strong>{' '}
                        · {highlightedGuest.totalLifetimeStamps} lifetime stamps
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onStaffStamp(
                          highlightedGuest.phone,
                          'Counter QR Verified'
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-cream hover:bg-forest-mid"
                    >
                      <Stamp className="h-3.5 w-3.5 text-gold-light" />
                      <span>Mark +1 Stamp</span>
                    </button>
                    {highlightedGuest.redemptions
                      .filter((r) => !r.redeemedAt)
                      .map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() =>
                            onRedeemReward(highlightedGuest.phone, r.id)
                          }
                          className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-ink hover:bg-gold-light"
                        >
                          <Gift className="h-3.5 w-3.5" />
                          <span>Verify &amp; Redeem {r.code}</span>
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* Live Counter Metrics */}
            <div className="no-print grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-cream/12 bg-forest p-4">
                <div className="flex items-center justify-between text-gold-light">
                  <span className="font-mono text-[10px] uppercase tracking-wider">
                    Customers
                  </span>
                  <Users className="h-4 w-4" />
                </div>
                <p className="mt-2 font-serif text-3xl text-cream">
                  {passList.length}
                </p>
              </div>
              <div className="rounded-2xl border border-cream/12 bg-forest p-4">
                <div className="flex items-center justify-between text-gold-light">
                  <span className="font-mono text-[10px] uppercase tracking-wider">
                    Pending Stamps
                  </span>
                  <Stamp className="h-4 w-4" />
                </div>
                <p className="mt-2 font-serif text-3xl text-gold-light">
                  {pendingRequests.length}
                </p>
              </div>
              <div className="rounded-2xl border border-cream/12 bg-forest p-4">
                <div className="flex items-center justify-between text-gold-light">
                  <span className="font-mono text-[10px] uppercase tracking-wider">
                    Tea / Offers Ready
                  </span>
                  <Gift className="h-4 w-4" />
                </div>
                <p className="mt-2 font-serif text-3xl text-cream">
                  {totalOffersReady}
                </p>
              </div>
              <div className="rounded-2xl border border-cream/12 bg-forest p-4">
                <div className="flex items-center justify-between text-gold-light">
                  <span className="font-mono text-[10px] uppercase tracking-wider">
                    Total Stamps Given
                  </span>
                  <Coffee className="h-4 w-4" />
                </div>
                <p className="mt-2 font-serif text-3xl text-cream">
                  {totalStampsIssued}
                </p>
              </div>
            </div>

            {/* Quick Verification Bar */}
            <form
              onSubmit={handleVerifyLookup}
              className="no-print rounded-3xl border border-gold/35 bg-forest p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex-1">
                  <label
                    htmlFor="counter-verify-input"
                    className="block font-mono text-[11px] uppercase tracking-wider text-gold-light"
                  >
                    Quick Customer / Voucher / QR Verification
                  </label>
                  <input
                    id="counter-verify-input"
                    type="text"
                    value={verifyInput}
                    onChange={(e) => setVerifyInput(e.target.value)}
                    placeholder="Paste Guest QR link, Voucher Code (GLB5-XXXX), Phone, or Request ID (#4821)"
                    className="mt-1.5 w-full rounded-xl border border-cream/20 bg-forest-deep px-4 py-2.5 text-sm text-cream placeholder:text-cream/40 focus:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                  />
                </div>
                <button
                  type="submit"
                  className="mt-auto inline-flex items-center justify-center gap-2 rounded-full bg-gold px-6 py-2.5 text-xs font-semibold text-ink transition hover:bg-gold-light"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Verify Data</span>
                </button>
              </div>
              {verifyFeedback && (
                <p className="mt-2.5 text-xs font-medium text-gold-light">
                  {verifyFeedback}
                </p>
              )}
            </form>

            {/* Navigation Tabs */}
            <div className="no-print flex flex-wrap gap-2 border-b border-cream/12 pb-4">
              <button
                type="button"
                onClick={() => setTab('customers')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  tab === 'customers'
                    ? 'bg-cream text-ink'
                    : 'bg-forest text-cream/80 hover:bg-forest-mid'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>Customer Data ({passList.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('requests')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  tab === 'requests'
                    ? 'bg-cream text-ink'
                    : 'bg-forest text-cream/80 hover:bg-forest-mid'
                }`}
              >
                <Stamp className="h-3.5 w-3.5" />
                <span>
                  Stamp Confirmations
                  {pendingRequests.length > 0 ? ` (${pendingRequests.length})` : ''}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTab('feedback')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  tab === 'feedback'
                    ? 'bg-cream text-ink'
                    : 'bg-forest text-cream/80 hover:bg-forest-mid'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Owner Inbox ({privateNotes.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('standee')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  tab === 'standee'
                    ? 'bg-cream text-ink'
                    : 'bg-forest text-cream/80 hover:bg-forest-mid'
                }`}
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Printable Counter QR</span>
              </button>
            </div>

            {/* TAB 1: Customer Data & Verification */}
            {tab === 'customers' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative min-w-[240px] flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-cream/45" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by customer name, mobile, member ID, or voucher code..."
                      className="w-full rounded-xl border border-cream/20 bg-forest py-2.5 pr-4 pl-10 text-xs text-cream placeholder:text-cream/40 focus:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {(
                      [
                        ['all', 'All Guests'],
                        ['offer-ready', 'Tea / Offer Ready'],
                        ['pending', 'Pending Stamp'],
                      ] as const
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setFilterMode(mode)}
                        className={`rounded-full border px-3.5 py-1.5 font-medium transition ${
                          filterMode === mode
                            ? 'border-gold bg-gold/20 text-gold-light'
                            : 'border-cream/15 bg-forest text-cream/75 hover:border-cream/35'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredPasses.length === 0 ? (
                  <div className="rounded-3xl border border-cream/12 bg-forest p-8 text-center">
                    <Users className="mx-auto h-10 w-10 text-cream/35" />
                    <p className="mt-3 text-sm text-cream/80">
                      No matching customer passes found on this counter device yet.
                    </p>
                    <p className="mt-1 text-xs text-cream/55">
                      Customers appear here as soon as they activate their 5-Stamp Pass on this
                      device or you scan their Counter QR.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {filteredPasses.map((p) => {
                      const unredeemed = p.redemptions.filter((r) => !r.redeemedAt);
                      const redeemed = p.redemptions.filter((r) => Boolean(r.redeemedAt));
                      const pendingReq = pendingRequests.find(
                        (r) => r.phone === p.phone
                      );

                      return (
                        <article
                          key={p.phone}
                          className="rounded-3xl border border-cream/15 bg-forest p-5 sm:p-6"
                        >
                          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[11px] text-gold-light">
                                  {p.memberId}
                                </span>
                                <span className="font-mono text-[11px] text-cream/50">
                                  · Card #{p.cardNumber}
                                </span>
                                {pendingReq && (
                                  <span className="rounded-full bg-gold/20 px-2.5 py-0.5 font-mono text-[10px] text-gold-light">
                                    Pending #{pendingReq.requestCode}
                                  </span>
                                )}
                                {unredeemed.length > 0 && (
                                  <span className="rounded-full bg-gold px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ink">
                                    Free Tea / Offer Ready!
                                  </span>
                                )}
                              </div>
                              <h3 className="mt-1 font-serif text-2xl text-cream">
                                {p.name}
                              </h3>
                              <p className="font-mono text-xs text-cream/70">
                                +91 {p.phone} · {p.totalLifetimeStamps} lifetime stamps · Last
                                active{' '}
                                {new Date(p.updatedAt).toLocaleString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </p>
                            </div>

                            {/* 5-dot stamp progress + Counter actions */}
                            <div className="flex flex-wrap items-center gap-3">
                              <div className="flex items-center gap-1.5 rounded-full border border-cream/15 bg-forest-deep px-3 py-1.5">
                                {Array.from({ length: STAMP_CARD_SIZE }).map((_, idx) => (
                                  <span
                                    key={idx}
                                    className={`h-3 w-3 rounded-full border ${
                                      idx < p.stamps.length
                                        ? 'border-gold bg-gold'
                                        : 'border-cream/30 bg-transparent'
                                    }`}
                                  />
                                ))}
                                <span className="ml-1.5 font-mono text-xs text-cream">
                                  {p.stamps.length}/{STAMP_CARD_SIZE}
                                </span>
                              </div>

                              {pendingReq ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onResolveStampRequest(pendingReq.id, 'approved')
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-ink transition hover:bg-gold-light"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  <span>Confirm Req #{pendingReq.requestCode} (+1)</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onStaffStamp(p.phone, 'Counter Verified Visit')
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-full bg-cream px-4 py-2 text-xs font-semibold text-ink transition hover:bg-gold-light"
                                >
                                  <Stamp className="h-3.5 w-3.5 text-forest" />
                                  <span>Verify +1 Stamp</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Vouchers / Offers row */}
                          {(unredeemed.length > 0 || redeemed.length > 0) && (
                            <div className="mt-4 grid gap-2.5 border-t border-cream/10 pt-4 sm:grid-cols-2">
                              {unredeemed.map((r) => (
                                <div
                                  key={r.id}
                                  className="flex items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-forest-deep px-4 py-2.5 text-xs"
                                >
                                  <div>
                                    <p className="font-semibold text-cream">{r.title}</p>
                                    <p className="font-mono text-[11px] text-gold-light">
                                      Code: <strong>{r.code}</strong>
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => onRedeemReward(p.phone, r.id)}
                                    className="inline-flex items-center gap-1 rounded-full bg-gold px-3.5 py-1.5 text-[11px] font-semibold text-ink hover:bg-gold-light"
                                  >
                                    <Ticket className="h-3.5 w-3.5" />
                                    <span>Verify &amp; Redeem</span>
                                  </button>
                                </div>
                              ))}
                              {redeemed.map((r) => (
                                <div
                                  key={r.id}
                                  className="flex items-center justify-between gap-3 rounded-2xl border border-cream/10 bg-forest-deep/60 px-4 py-2.5 text-xs text-cream/65"
                                >
                                  <div>
                                    <p className="font-medium">{r.title}</p>
                                    <p className="font-mono text-[10px]">
                                      {r.code} · Redeemed{' '}
                                      {r.redeemedAt
                                        ? new Date(r.redeemedAt).toLocaleDateString('en-IN')
                                        : ''}
                                    </p>
                                  </div>
                                  <CheckCircle2 className="h-4 w-4 text-sage-light" />
                                </div>
                              ))}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: Pending Stamp Confirmations & Daily Code */}
            {tab === 'requests' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-7">
                  <div className="rounded-3xl border-2 border-gold/45 bg-forest p-6">
                    <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-gold-light">
                      Pending Customer Stamp Requests ({pendingRequests.length})
                    </h2>
                    {pendingRequests.length === 0 ? (
                      <p className="mt-3 text-xs text-cream/70">
                        No pending requests right now. When a customer taps “Request 1 Stamp
                        from Owner”, it appears here in real time.
                      </p>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {pendingRequests.map((req) => (
                          <div
                            key={req.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-forest-deep p-4"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="rounded bg-gold/20 px-2 py-0.5 font-mono text-xs font-bold text-gold-light">
                                  #{req.requestCode}
                                </span>
                                <p className="text-sm font-semibold text-cream">
                                  {req.memberName}
                                </p>
                              </div>
                              <p className="mt-1 text-xs text-cream/75">
                                Order: {req.note} · +91 {req.phone} ({req.memberId})
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onResolveStampRequest(req.id, 'approved')}
                                className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-ink hover:bg-gold-light"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>Confirm +1 Stamp</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onResolveStampRequest(req.id, 'declined')}
                                className="inline-flex items-center gap-1 rounded-full border border-cream/20 px-3 py-2 text-xs text-cream/75 hover:bg-red-950/50 hover:text-red-200"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Decline</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4 lg:col-span-5">
                  <div className="rounded-3xl border border-cream/15 bg-forest p-6">
                    <p className="font-mono text-xs uppercase tracking-[0.16em] text-gold-light">
                      Two-Phone Stamp Confirmation
                    </p>
                    <p className="mt-1.5 text-xs text-cream/75">
                      Customer requesting from their own mobile? Type their 4-digit Request ID
                      to get their one-time confirmation code:
                    </p>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={guestReqInput}
                      onChange={(e) => setGuestReqInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="4-digit Request ID (e.g. 4821)"
                      className="mt-3 w-full rounded-xl border border-cream/20 bg-forest-deep px-4 py-2.5 font-mono text-sm tracking-widest text-cream placeholder:text-cream/35 focus:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                    />
                    {generatedApprovalCode && (
                      <div className="mt-3 rounded-2xl border border-gold bg-gold/20 p-3 text-center">
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-gold-light">
                          Give Confirmation Code to Guest
                        </span>
                        <span className="font-mono text-2xl font-bold tracking-widest text-cream">
                          {generatedApprovalCode}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-4 rounded-3xl border border-cream/15 bg-forest p-6">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-gold-light">
                        Today’s Counter Visit Code
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-cream">
                        {staffConfig.dailyCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRotateCode}
                      className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 bg-cream/10 px-4 py-2 text-xs font-medium text-cream hover:bg-cream/20"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Rotate</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Owner Feedback Inbox */}
            {tab === 'feedback' && (
              <div className="space-y-3">
                {privateNotes.length === 0 ? (
                  <p className="rounded-3xl border border-cream/12 bg-forest p-6 text-sm text-cream/70">
                    No private feedback notes yet. Guests rating 1–3 stars can optionally send
                    direct notes here for quick resolution.
                  </p>
                ) : (
                  privateNotes.map((note) => (
                    <div
                      key={note.id}
                      className="rounded-2xl border border-cream/15 bg-forest p-5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-cream">{note.author}</span>
                        <span className="font-mono text-gold-light">
                          {note.rating}/5 Stars
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-cream/85">{note.message}</p>
                      <p className="mt-2 font-mono text-[10px] text-cream/50">
                        {new Date(note.createdAt).toLocaleString('en-IN')}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 4: Printable Standee */}
            {tab === 'standee' && (
              <div className="space-y-4">
                <div className="print-only-standee mx-auto max-w-sm rounded-3xl border-2 border-gold bg-cream p-6 text-center text-ink">
                  <img
                    src={CAFE_BRAND.logoSrc}
                    alt="Globe Bakers & Café Logo"
                    className="mx-auto h-16 w-16 rounded-full border-2 border-gold object-cover"
                  />
                  <h3 className="mt-3 font-serif text-3xl text-ink">
                    {CAFE_BRAND.name}
                  </h3>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-forest">
                    {CAFE_BRAND.tagline}
                  </p>

                  <p className="mt-3 text-xs font-medium text-ink/80">
                    Scan to Review Us on Google, Follow {CAFE_BRAND.instagramHandle} &amp;
                    Collect 5 Stamps for Free Kulhad Tea or a Café Offer!
                  </p>

                  <div className="mx-auto mt-4 inline-block rounded-2xl border border-forest/20 bg-white p-3">
                    <QRCodeSVG
                      value={siteUrl}
                      size={172}
                      bgColor="#FFFFFF"
                      fgColor="#173329"
                      level="H"
                    />
                  </div>

                  <p className="mt-3 font-mono text-[11px] text-forest">
                    Today’s Counter Code: <strong>{staffConfig.dailyCode}</strong>
                  </p>
                </div>

                <div className="no-print flex justify-center">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-sm font-semibold text-ink transition hover:bg-gold-light"
                  >
                    <Printer className="h-4 w-4" />
                    <span>Print Counter QR Standee</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
