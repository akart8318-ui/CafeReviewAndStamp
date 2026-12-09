import { useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  CheckCircle2,
  KeyRound,
  MessageSquare,
  Printer,
  RefreshCw,
  ShieldCheck,
  Stamp,
  Ticket,
  X,
  XCircle,
} from 'lucide-react';
import { CAFE_BRAND } from '../data/cafeData';
import type {
  CustomerPass,
  GuestReview,
  StaffConfig,
  StampRequest,
} from '../types';
import { computeApprovalCode } from '../utils/storage';

interface BaristaModalProps {
  open: boolean;
  onClose: () => void;
  allPasses: Record<string, CustomerPass>;
  activePass: CustomerPass | null;
  stampRequests: StampRequest[];
  reviews: GuestReview[];
  staffConfig: StaffConfig;
  onUpdateStaffConfig: (next: StaffConfig) => void;
  onResolveStampRequest: (
    requestId: string,
    decision: 'approved' | 'declined'
  ) => void;
  onStaffStamp: (phone: string, note: string) => void;
  onRedeemReward: (phone: string, rewardId: string) => void;
}

export function BaristaModal({
  open,
  onClose,
  allPasses,
  activePass,
  stampRequests,
  reviews,
  staffConfig,
  onUpdateStaffConfig,
  onResolveStampRequest,
  onStaffStamp,
  onRedeemReward,
}: BaristaModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [tab, setTab] = useState<'counter' | 'feedback' | 'standee'>('counter');
  const [orderNote, setOrderNote] = useState('Counter Order');
  const [selectedPhone, setSelectedPhone] = useState<string>(
    activePass?.phone ?? ''
  );
  const [guestReqInput, setGuestReqInput] = useState('');

  if (!open) return null;

  const passList = Object.values(allPasses).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
  const targetPhone = selectedPhone || activePass?.phone || passList[0]?.phone || '';
  const targetPass = targetPhone ? allPasses[targetPhone] ?? null : null;
  const privateNotes = reviews.filter((r) => r.type === 'private-feedback');
  const pendingRequests = stampRequests.filter((r) => r.status === 'pending');

  const cleanGuestReq = guestReqInput.replace(/\D/g, '');
  const generatedApprovalCode =
    cleanGuestReq.length === 4
      ? computeApprovalCode(cleanGuestReq, staffConfig.pin)
      : null;

  const siteUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://globecafebkt.in';

  const handlePinSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === staffConfig.pin) {
      setUnlocked(true);
      setPinError(false);
      setPinInput('');
    } else {
      setPinError(true);
    }
  };

  const handleRotateCode = () => {
    const suffix = Math.floor(100 + Math.random() * 900);
    onUpdateStaffConfig({
      ...staffConfig,
      dailyCode: `GLB${suffix}`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Barista Counter Control"
    >
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-gold/40 bg-forest-deep p-6 text-cream shadow-2xl sm:p-8">
        <div className="no-print flex items-center justify-between gap-4 border-b border-cream/12 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold/20 text-gold-light">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-2xl text-cream">
                Barista Counter Desk
              </h2>
              <p className="font-mono text-[11px] uppercase tracking-wider text-cream/60">
                Globe Bakers &amp; Café · Owner Confirmation &amp; Controls
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Barista Counter Desk"
            className="rounded-full border border-cream/15 p-2 text-cream/70 transition hover:bg-cream/10 hover:text-cream"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!unlocked ? (
          <form onSubmit={handlePinSubmit} className="mx-auto max-w-sm py-8 text-center">
            <KeyRound className="mx-auto h-10 w-10 text-gold-light" />
            <h3 className="mt-3 font-serif text-2xl text-cream">
              Enter Owner / Staff PIN
            </h3>
            <p className="mt-1 text-xs text-cream/70">
              Default Café PIN:{' '}
              <code className="rounded bg-cream/10 px-1.5 py-0.5 font-mono text-gold-light">
                1969
              </code>{' '}
              (the year Globe started!)
            </p>
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="••••"
              className="mt-5 w-full rounded-2xl border border-cream/20 bg-forest px-4 py-3 text-center font-mono text-lg tracking-[0.4em] text-cream focus:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            />
            {pinError && (
              <p className="mt-2 text-xs text-red-300">
                Incorrect PIN. Try 1969.
              </p>
            )}
            <button
              type="submit"
              className="mt-5 w-full rounded-full bg-gold px-6 py-3 text-sm font-semibold text-ink transition hover:bg-gold-light"
            >
              Unlock Counter Desk
            </button>
          </form>
        ) : (
          <div className="mt-5">
            {/* Tabs */}
            <div className="no-print flex flex-wrap gap-2 border-b border-cream/12 pb-4">
              <button
                type="button"
                onClick={() => setTab('counter')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
                  tab === 'counter'
                    ? 'bg-cream text-ink'
                    : 'bg-forest text-cream/80 hover:bg-forest-mid'
                }`}
              >
                <Stamp className="h-3.5 w-3.5" />
                <span>
                  Confirm Stamps
                  {pendingRequests.length > 0 ? ` (${pendingRequests.length})` : ''}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTab('feedback')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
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
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
                  tab === 'standee'
                    ? 'bg-cream text-ink'
                    : 'bg-forest text-cream/80 hover:bg-forest-mid'
                }`}
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Counter QR Standee</span>
              </button>
            </div>

            {tab === 'counter' && (
              <div className="mt-5 space-y-5">
                {/* A. Pending Stamp Requests Queue (Same-Device / Counter Tablet) */}
                <div className="rounded-2xl border-2 border-gold/45 bg-forest p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-gold-light">
                      Customer Stamp Requests ({pendingRequests.length})
                    </h3>
                    <span className="font-mono text-[10px] text-cream/60">
                      Confirm to mark 1 stamp
                    </span>
                  </div>

                  {pendingRequests.length === 0 ? (
                    <p className="mt-2.5 text-xs text-cream/65">
                      No pending requests on this device right now. When a customer taps
                      “Request 1 Stamp from Owner”, it will appear here for confirmation.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {pendingRequests.map((req) => (
                        <div
                          key={req.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/30 bg-forest-deep px-4 py-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-gold/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-gold-light">
                                #{req.requestCode}
                              </span>
                              <p className="text-sm font-semibold text-cream">
                                {req.memberName}
                              </p>
                              <span className="font-mono text-[11px] text-cream/55">
                                ({req.memberId})
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-cream/75">
                              Order: {req.note} · +91 {req.phone}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onResolveStampRequest(req.id, 'approved')}
                              className="inline-flex items-center gap-1.5 rounded-full bg-gold px-3.5 py-1.5 text-xs font-semibold text-ink transition hover:bg-gold-light"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Confirm +1 Stamp</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onResolveStampRequest(req.id, 'declined')}
                              className="inline-flex items-center gap-1 rounded-full border border-cream/20 px-3 py-1.5 text-xs text-cream/75 transition hover:bg-red-950/50 hover:text-red-200"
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

                {/* B. Two-Phone Confirmation Code Generator */}
                <div className="rounded-2xl border border-cream/15 bg-forest p-4 sm:p-5">
                  <p className="font-mono text-xs uppercase tracking-[0.16em] text-gold-light">
                    Confirm a Customer’s Phone (2-Device Verification)
                  </p>
                  <p className="mt-1 text-xs text-cream/70">
                    If the customer requested a stamp on their own mobile, enter the 4-digit
                    Request ID shown on their screen to generate their one-time confirmation code:
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={guestReqInput}
                      onChange={(e) => setGuestReqInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="4-digit Request ID (e.g. 4821)"
                      className="min-w-0 flex-1 rounded-xl border border-cream/20 bg-forest-deep px-3.5 py-2.5 font-mono text-sm tracking-widest text-cream placeholder:text-cream/35 focus:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                    />
                    {generatedApprovalCode ? (
                      <div className="rounded-xl border border-gold bg-gold/20 px-4 py-2 text-center">
                        <span className="block font-mono text-[9px] uppercase tracking-wider text-gold-light">
                          Give Code to Guest
                        </span>
                        <span className="font-mono text-lg font-bold tracking-widest text-cream">
                          {generatedApprovalCode}
                        </span>
                      </div>
                    ) : (
                      <span className="font-mono text-[11px] text-cream/45">
                        Enter 4 digits
                      </span>
                    )}
                  </div>
                </div>

                {/* Daily Visit Code Box */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cream/15 bg-forest p-4">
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
                    <span>Rotate Code</span>
                  </button>
                </div>

                {/* Direct Member Stamp & Reward Redemption */}
                {passList.length === 0 ? (
                  <p className="rounded-2xl border border-cream/10 bg-forest/50 p-5 text-sm text-cream/70">
                    No customer stamp passes registered on this device yet.
                  </p>
                ) : (
                  <div className="space-y-4 rounded-2xl border border-cream/12 bg-forest p-5">
                    <div>
                      <label
                        htmlFor="staff-select-member"
                        className="block font-mono text-[11px] uppercase tracking-wider text-cream/70"
                      >
                        Direct Stamp / Redeem for Registered Customer ({passList.length})
                      </label>
                      <select
                        id="staff-select-member"
                        value={targetPhone}
                        onChange={(e) => setSelectedPhone(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-cream/20 bg-forest-deep px-3.5 py-2.5 text-sm text-cream focus:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                      >
                        {passList.map((p) => (
                          <option key={p.phone} value={p.phone}>
                            {p.name} · +91 {p.phone} ({p.stamps.length}/8 stamps)
                          </option>
                        ))}
                      </select>
                    </div>

                    {targetPass && (
                      <>
                        <div className="flex flex-wrap items-end gap-3">
                          <div className="flex-1">
                            <label
                              htmlFor="staff-order-note"
                              className="block font-mono text-[11px] uppercase tracking-wider text-cream/70"
                            >
                              Stamp Note (Optional)
                            </label>
                            <input
                              id="staff-order-note"
                              type="text"
                              value={orderNote}
                              onChange={(e) => setOrderNote(e.target.value)}
                              className="mt-1.5 w-full rounded-xl border border-cream/20 bg-forest-deep px-3.5 py-2 text-sm text-cream focus:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onStaffStamp(targetPass.phone, orderNote || 'Counter Visit')
                            }
                            className="inline-flex items-center gap-2 rounded-xl bg-cream px-5 py-2.5 text-xs font-semibold text-ink transition hover:bg-gold-light"
                          >
                            <Stamp className="h-4 w-4" />
                            <span>Give +1 Direct Stamp</span>
                          </button>
                        </div>

                        {/* Pending Rewards to Redeem */}
                        <div className="border-t border-cream/10 pt-4">
                          <p className="font-mono text-[11px] uppercase tracking-wider text-gold-light">
                            Customer Reward Vouchers
                          </p>
                          {targetPass.redemptions.length === 0 ? (
                            <p className="mt-2 text-xs text-cream/60">
                              No rewards unlocked yet (first reward unlocks at 3 stamps).
                            </p>
                          ) : (
                            <div className="mt-2.5 space-y-2">
                              {targetPass.redemptions.map((r) => (
                                <div
                                  key={r.id}
                                  className="flex items-center justify-between gap-3 rounded-xl border border-cream/12 bg-forest-deep px-3.5 py-2.5 text-xs"
                                >
                                  <div>
                                    <p className="font-semibold text-cream">{r.title}</p>
                                    <p className="font-mono text-[11px] text-cream/60">
                                      Code: {r.code}
                                    </p>
                                  </div>
                                  {r.redeemedAt ? (
                                    <span className="inline-flex items-center gap-1 text-sage-light">
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      Redeemed
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => onRedeemReward(targetPass.phone, r.id)}
                                      className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1 font-semibold text-ink hover:bg-gold-light"
                                    >
                                      <Ticket className="h-3 w-3" />
                                      Mark Redeemed
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === 'feedback' && (
              <div className="mt-5 space-y-3">
                {privateNotes.length === 0 ? (
                  <p className="rounded-2xl border border-cream/12 bg-forest p-5 text-sm text-cream/70">
                    No private feedback notes yet. Guests rating 1–3 stars can optionally send
                    direct notes here so you can resolve issues quickly.
                  </p>
                ) : (
                  privateNotes.map((note) => (
                    <div
                      key={note.id}
                      className="rounded-2xl border border-cream/15 bg-forest p-4"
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
              <div className="mt-5 space-y-4">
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
                    Collect Free Chai &amp; Pattie Stamps!
                  </p>

                  <div className="mx-auto mt-4 inline-block rounded-2xl border border-forest/20 bg-white p-3">
                    <QRCodeSVG
                      value={siteUrl}
                      size={168}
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
      </div>
    </div>
  );
}
