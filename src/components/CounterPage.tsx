import { useMemo, useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  CalendarCheck,
  Camera,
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
import { QrScannerPanel } from './QrScannerPanel';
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
  hasStampedToday,
  type GuestTransferPayload,
} from '../utils/storage';

interface CounterPageProps {
  allPasses: Record<string, CustomerPass>;
  stampRequests: StampRequest[];
  reviews: GuestReview[];
  staffConfig: StaffConfig;
  unlocked: boolean;
  activePin: string;
  importedGuestPhone: string | null;
  onUnlockCounter: (pin: string) => Promise<{ ok: boolean; error?: string }>;
  onLockCounter: () => void;
  onNavigateHome: () => void;
  onImportGuestPayload: (payload: GuestTransferPayload) => Promise<void>;
  onScanGuestQr: (
    payload: GuestTransferPayload
  ) => Promise<{ ok: boolean; message: string; phone?: string }>;
  onRotateDailyCode: () => Promise<void>;
  onResolveStampRequest: (
    requestId: string,
    decision: 'approved' | 'declined'
  ) => Promise<void>;
  onStaffStamp: (phone: string, note: string) => Promise<void>;
  onRedeemReward: (phone: string, rewardId: string) => Promise<void>;
}

export function CounterPage({
  allPasses,
  stampRequests,
  reviews,
  staffConfig,
  unlocked,
  activePin,
  importedGuestPhone,
  onUnlockCounter,
  onLockCounter,
  onNavigateHome,
  onImportGuestPayload,
  onScanGuestQr,
  onRotateDailyCode,
  onResolveStampRequest,
  onStaffStamp,
  onRedeemReward,
}: CounterPageProps) {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  const [tab, setTab] = useState<'customers' | 'requests' | 'feedback' | 'standee'>(
    'customers'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'offer-ready' | 'pending'>(
    'all'
  );
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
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
      ? computeApprovalCode(cleanGuestReq, activePin || staffConfig.pin)
      : null;

  const siteUrl =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://globe-bakers-cafe-bkt.vercel.app';

  const handlePinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setUnlocking(true);
    setPinError(null);
    const res = await onUnlockCounter(pinInput);
    setUnlocking(false);
    if (res.ok) {
      setPinInput('');
    } else {
      setPinError(res.error || 'Incorrect PIN. Try 1969.');
    }
  };

  const handleVerifyLookup = async (e: FormEvent) => {
    e.preventDefault();
    const raw = verifyInput.trim();
    if (!raw) return;

    const guestMatch = /[?&]guest=([^&]+)/.exec(raw);
    if (guestMatch) {
      const payload = decodeGuestTransferParam(decodeURIComponent(guestMatch[1]));
      if (payload) {
        await onImportGuestPayload(payload);
        setSearchQuery(payload.phone);
        setVerifyFeedback(
          `Verified & synced ${payload.name} (${payload.memberId}) from QR link.`
        );
        setVerifyInput('');
        return;
      }
    }

    const reqHit = pendingRequests.find((r) => r.requestCode === raw.replace('#', ''));
    if (reqHit) {
      setSearchQuery(reqHit.phone);
      setTab('requests');
      setVerifyFeedback(
        `Found pending Request #${reqHit.requestCode} for ${reqHit.memberName}.`
      );
      return;
    }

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

  const handleCameraQrDecoded = async (decodedText: string) => {
    setScannerOpen(false);
    const trimmed = decodedText.trim();
    const guestMatch = /[?&]guest=([^&]+)/.exec(trimmed);
    const paramToken = guestMatch ? decodeURIComponent(guestMatch[1]) : trimmed;
    const payload = decodeGuestTransferParam(paramToken);

    if (payload) {
      const res = await onScanGuestQr(payload);
      setSearchQuery(payload.phone);
      setTab('customers');
      setVerifyFeedback(res.message);
      return;
    }

    // Fallback: if QR contains raw phone number or member ID
    const digits = trimmed.replace(/\D/g, '').slice(-10);
    if (digits.length === 10 && allPasses[digits]) {
      await onStaffStamp(digits, 'Counter QR Scanned');
      setSearchQuery(digits);
      setTab('customers');
      setVerifyFeedback(`QR matched ${allPasses[digits].name} (+91 ${digits}).`);
      return;
    }

    setVerifyFeedback('Scanned QR is not a valid Globe Counter Pass.');
  };

  return (
    <div className="min-h-screen bg-forest-deep text-cream">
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
                Cross-Device Customer Data · 1 Stamp/Day · 5-Stamp Offer Verification
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {typeof window !== 'undefined' &&
              !window.matchMedia('(display-mode: standalone)').matches && (
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 bg-cream/5 px-4 py-2 text-xs font-medium text-cream transition hover:bg-cream/15"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Customer Page</span>
                </button>
              )}
            {unlocked && (
              <button
                type="button"
                onClick={onLockCounter}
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
              Enter your Café Counter PIN to view synced customer data across all devices,
              confirm daily visit stamps (max 1/day), and redeem 5-stamp tea offers.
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
                <p className="text-xs font-medium text-red-300">{pinError}</p>
              )}
              <button
                type="submit"
                disabled={unlocking}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gold px-6 py-3 text-sm font-semibold text-ink transition hover:bg-gold-light disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                <span>{unlocking ? 'Verifying...' : 'Open Counter Dashboard'}</span>
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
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
                    {hasStampedToday(highlightedGuest) ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/30 bg-forest/10 px-4 py-2 text-xs font-semibold text-forest">
                        <CalendarCheck className="h-3.5 w-3.5" />
                        <span>1 Stamp Done Today</span>
                      </span>
                    ) : (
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
                    )}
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

            <div className="no-print space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-gold/45 bg-forest p-5">
                <div>
                  <h2 className="font-serif text-2xl text-cream">
                    Scan Customer QR to Mark Stamp
                  </h2>
                  <p className="text-xs text-cream/75">
                    Scan the QR code on the customer’s Stamp Pass to load their card and mark +1
                    stamp (1 stamp/day limit).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setScannerOpen((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-3 text-xs font-semibold text-ink shadow-md transition hover:bg-gold-light active:scale-97"
                >
                  <Camera className="h-4 w-4" />
                  <span>{scannerOpen ? 'Close Scanner' : 'Scan Customer QR'}</span>
                </button>
              </div>

              {scannerOpen && (
                <QrScannerPanel
                  onDecodedText={(text) => {
                    void handleCameraQrDecoded(text);
                  }}
                  onClose={() => setScannerOpen(false)}
                />
              )}
            </div>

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
                      No matching customer passes found yet.
                    </p>
                    <p className="mt-1 text-xs text-cream/55">
                      Customers synced from any phone or QR code appear here automatically.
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
                      const stampedToday = hasStampedToday(p);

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
                                {stampedToday && (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-sage/50 bg-sage/20 px-2.5 py-0.5 font-mono text-[10px] text-cream">
                                    <CalendarCheck className="h-3 w-3 text-gold-light" />
                                    1/1 Today
                                  </span>
                                )}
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

                              {stampedToday ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 bg-forest-deep px-4 py-2 text-xs text-cream/65">
                                  <CheckCircle2 className="h-3.5 w-3.5 text-gold-light" />
                                  <span>Stamped Today</span>
                                </span>
                              ) : pendingReq ? (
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

            {tab === 'requests' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-7">
                  <div className="rounded-3xl border-2 border-gold/45 bg-forest p-6">
                    <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-gold-light">
                      Pending Customer Stamp Requests ({pendingRequests.length})
                    </h2>
                    {pendingRequests.length === 0 ? (
                      <p className="mt-3 text-xs text-cream/70">
                        No pending requests right now. When a customer taps “Request Today’s 1
                        Stamp” on any phone, it syncs here automatically.
                      </p>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {pendingRequests.map((req) => {
                          const pass = allPasses[req.phone];
                          const stampedToday = hasStampedToday(pass);
                          return (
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
                                {stampedToday ? (
                                  <span className="rounded-full border border-cream/20 px-3 py-1.5 font-mono text-[11px] text-cream/65">
                                    Already stamped today
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onResolveStampRequest(req.id, 'approved')
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-ink hover:bg-gold-light"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Confirm +1 Stamp</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    onResolveStampRequest(req.id, 'declined')
                                  }
                                  className="inline-flex items-center gap-1 rounded-full border border-cream/20 px-3 py-2 text-xs text-cream/75 hover:bg-red-950/50 hover:text-red-200"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  <span>Decline</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4 lg:col-span-5">
                  <div className="rounded-3xl border border-cream/15 bg-forest p-6">
                    <p className="font-mono text-xs uppercase tracking-[0.16em] text-gold-light">
                      Two-Phone Confirmation Code
                    </p>
                    <p className="mt-1.5 text-xs text-cream/75">
                      Type the guest’s 4-digit Request ID to generate their one-time
                      confirmation code:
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
                      onClick={onRotateDailyCode}
                      className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 bg-cream/10 px-4 py-2 text-xs font-medium text-cream hover:bg-cream/20"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Rotate</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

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
                    Collect 5 Stamps (1/day) for Free Kulhad Tea or a Café Offer!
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
