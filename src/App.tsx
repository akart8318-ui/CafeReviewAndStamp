import { useEffect, useState } from 'react';
import { Award, ExternalLink, Star, X } from 'lucide-react';
import { CafeShowcase } from './components/CafeShowcase';
import { CounterPage } from './components/CounterPage';
import { HeroSection } from './components/HeroSection';
import { InstagramIcon } from './components/InstagramIcon';
import { Navbar } from './components/Navbar';
import { ReviewHub } from './components/ReviewHub';
import { StampPassport } from './components/StampPassport';
import Noise from './components/reactbits/Noise/Noise';
import { CAFE_BRAND } from './data/cafeData';
import type {
  CustomerPass,
  GuestReview,
  StaffConfig,
  StampRequest,
  StampSource,
} from './types';
import {
  addStampToPass,
  cancelPendingStampRequest,
  computeApprovalCode,
  createOrLoadPass,
  createStampRequest,
  decodeGuestTransferParam,
  getActivePhone,
  importGuestToCounter,
  loadAllPasses,
  loadReviews,
  loadStaffConfig,
  loadStampRequests,
  markRewardRedeemed,
  resolveStampRequest,
  saveReview,
  saveStaffConfig,
  setActivePhone,
  SYNC_CHANNEL_NAME,
  type GuestTransferPayload,
} from './utils/storage';

function isCounterRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname.toLowerCase().startsWith('/counter');
}

function readInitialStateFromUrl(): {
  isCounter: boolean;
  importedPhone: string | null;
} {
  if (typeof window === 'undefined') {
    return { isCounter: false, importedPhone: null };
  }
  const params = new URLSearchParams(window.location.search);
  const guestParam = params.get('guest');
  if (guestParam) {
    const payload = decodeGuestTransferParam(guestParam);
    if (payload) {
      const imported = importGuestToCounter(payload);
      if (!isCounterRoute()) {
        window.history.replaceState({}, '', `/counter?guest=${guestParam}`);
      }
      return { isCounter: true, importedPhone: imported.phone };
    }
  }
  return { isCounter: isCounterRoute(), importedPhone: null };
}

export default function App() {
  const [initialUrlState] = useState(() => readInitialStateFromUrl());
  const [routeCounter, setRouteCounter] = useState<boolean>(
    initialUrlState.isCounter
  );
  const [importedGuestPhone, setImportedGuestPhone] = useState<string | null>(
    initialUrlState.importedPhone
  );

  const [allPasses, setAllPasses] = useState<Record<string, CustomerPass>>(() =>
    loadAllPasses()
  );
  const [activePhone, setActivePhoneState] = useState<string>(() =>
    getActivePhone()
  );
  const [stampRequests, setStampRequests] = useState<StampRequest[]>(() =>
    loadStampRequests()
  );
  const [reviews, setReviews] = useState<GuestReview[]>(() => loadReviews());
  const [staffConfig, setStaffConfig] = useState<StaffConfig>(() =>
    loadStaffConfig()
  );
  const [justStampedId, setJustStampedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const syncAllFromStorage = () => {
    setAllPasses(loadAllPasses());
    setActivePhoneState(getActivePhone());
    setStampRequests(loadStampRequests());
    setReviews(loadReviews());
    setStaffConfig(loadStaffConfig());
  };

  // Handle browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setRouteCounter(isCounterRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Real-time sync between Customer page (/) and Counter page (/counter) across browser tabs
  useEffect(() => {
    const onStorage = () => syncAllFromStorage();
    window.addEventListener('storage', onStorage);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.onmessage = () => syncAllFromStorage();
    }

    return () => {
      window.removeEventListener('storage', onStorage);
      channel?.close();
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const navigate = (path: '/' | '/counter') => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRouteCounter(path === '/counter');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activePass = activePhone ? allPasses[activePhone] ?? null : null;
  const pendingRequests = stampRequests.filter((r) => r.status === 'pending');
  const activePendingRequest = activePass
    ? stampRequests.find(
        (r) => r.phone === activePass.phone && r.status === 'pending'
      ) ?? null
    : null;
  const lastResolvedRequest = activePass
    ? stampRequests.find(
        (r) => r.phone === activePass.phone && r.status !== 'pending'
      ) ?? null
    : null;

  const refreshPasses = (updated?: CustomerPass | null) => {
    const fresh = loadAllPasses();
    setAllPasses(fresh);
    if (updated) {
      setActivePhoneState(updated.phone);
    }
  };

  const triggerStamp = (
    phone: string,
    source: StampSource,
    note: string,
    usedRequestCode?: string
  ) => {
    const { pass, newlyUnlocked } = addStampToPass(
      phone,
      source,
      note,
      usedRequestCode
    );
    if (!pass) return;

    const latestStamp = pass.stamps[pass.stamps.length - 1];
    if (latestStamp) {
      setJustStampedId(latestStamp.id);
      setTimeout(() => setJustStampedId(null), 1500);
    }

    refreshPasses(pass);

    if (newlyUnlocked.length > 0) {
      setToast(
        `5 Stamps Complete! Free Tea / Offer unlocked (${newlyUnlocked[0].code})`
      );
    } else {
      setToast(
        `Stamp #${pass.stamps.length}/5 marked on ${pass.name.split(' ')[0]}’s Globe Pass!`
      );
    }
  };

  const handleCreateOrLoadPass = (name: string, phone: string) => {
    const pass = createOrLoadPass(name, phone);
    refreshPasses(pass);
    setToast(`Welcome, ${pass.name}! Your 5-Stamp Pass is ready.`);
  };

  const handleSwitchUser = () => {
    setActivePhone('');
    setActivePhoneState('');
  };

  const handleRequestOwnerStamp = (note: string) => {
    if (!activePass) return;
    const req = createStampRequest(activePass, note);
    setStampRequests(loadStampRequests());
    setToast(
      `Stamp request #${req.requestCode} sent! Show Request ID #${req.requestCode} at the Counter.`
    );
  };

  const handleCancelStampRequest = () => {
    if (!activePass) return;
    const next = cancelPendingStampRequest(activePass.phone);
    setStampRequests(next);
  };

  const handleResolveStampRequest = (
    requestId: string,
    decision: 'approved' | 'declined'
  ) => {
    const { requests, resolved } = resolveStampRequest(requestId, decision);
    setStampRequests(requests);
    if (!resolved) return;

    if (decision === 'approved') {
      triggerStamp(
        resolved.phone,
        'owner-confirmed',
        `Owner Confirmed · ${resolved.note}`,
        resolved.requestCode
      );
    } else {
      setToast(`Stamp request #${resolved.requestCode} declined.`);
    }
  };

  const handleConfirmWithOwnerCode = (
    requestCode: string,
    approvalCode: string
  ): { ok: boolean; message: string } => {
    if (!activePass) {
      return { ok: false, message: 'Open your Stamp Pass first.' };
    }
    if (activePass.usedRequestCodes?.includes(requestCode)) {
      return {
        ok: false,
        message: 'This request code was already used for a stamp.',
      };
    }

    const expected = computeApprovalCode(requestCode, staffConfig.pin);
    if (approvalCode.trim().toUpperCase() !== expected) {
      return {
        ok: false,
        message:
          'Owner confirmation code did not match. Ask the counter to check Request #' +
          requestCode +
          '.',
      };
    }

    if (activePendingRequest && activePendingRequest.requestCode === requestCode) {
      const { requests } = resolveStampRequest(activePendingRequest.id, 'approved');
      setStampRequests(requests);
    }

    triggerStamp(
      activePass.phone,
      'owner-confirmed',
      `Owner Confirmed #${requestCode}`,
      requestCode
    );
    return {
      ok: true,
      message: 'Confirmed by owner! 1 stamp has been marked on your card.',
    };
  };

  const handleRedeemDailyCode = (
    rawCode: string
  ): { ok: boolean; message: string } => {
    if (!activePass) {
      return { ok: false, message: 'Open your Stamp Pass first.' };
    }
    const clean = rawCode.trim().toUpperCase();
    if (clean !== staffConfig.dailyCode.toUpperCase()) {
      return {
        ok: false,
        message: 'That code did not match today’s counter code. Check with our barista!',
      };
    }

    triggerStamp(activePass.phone, 'daily-code', `Code ${clean}`);
    return {
      ok: true,
      message: 'Stamped! Enjoy your visit at Globe Bakers & Café.',
    };
  };

  const handleClaimGoogleBonus = () => {
    if (!activePass) {
      setToast('Open your Stamp Card below to claim your +1 Google Review Stamp.');
      return;
    }
    if (activePass.claimedGoogleBonus) return;
    triggerStamp(activePass.phone, 'google-review', 'Google Review Bonus');
  };

  const handleClaimInstagramBonus = () => {
    if (!activePass) {
      setToast('Open your Stamp Card below to claim your +1 Instagram Stamp.');
      return;
    }
    if (activePass.claimedInstagramBonus) return;
    triggerStamp(activePass.phone, 'instagram', 'Instagram Follow Bonus');
  };

  const handleSubmitReview = (
    review: Omit<GuestReview, 'id' | 'createdAt'>
  ) => {
    const updated = saveReview(review);
    setReviews(updated);
  };

  const handleUpdateStaffConfig = (next: StaffConfig) => {
    saveStaffConfig(next);
    setStaffConfig(next);
  };

  const handleStaffStamp = (phone: string, note: string) => {
    triggerStamp(phone, 'owner-confirmed', note);
  };

  const handleRedeemReward = (phone: string, rewardId: string) => {
    const updated = markRewardRedeemed(phone, rewardId);
    if (updated) {
      refreshPasses(updated.phone === activePhone ? updated : null);
      setToast('Free Tea / Offer voucher verified & redeemed!');
    }
  };

  const handleImportGuestPayload = (payload: GuestTransferPayload) => {
    const imported = importGuestToCounter(payload);
    setImportedGuestPhone(imported.phone);
    syncAllFromStorage();
  };

  const jumpToStampPass = () => {
    document.getElementById('stamp-club')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen bg-forest-deep text-cream">
      <Noise opacity={0.035} blendMode="overlay" fixed={true} zIndex={30} />

      {routeCounter ? (
        <CounterPage
          allPasses={allPasses}
          stampRequests={stampRequests}
          reviews={reviews}
          staffConfig={staffConfig}
          importedGuestPhone={importedGuestPhone}
          onNavigateHome={() => navigate('/')}
          onImportGuestPayload={handleImportGuestPayload}
          onUpdateStaffConfig={handleUpdateStaffConfig}
          onResolveStampRequest={handleResolveStampRequest}
          onStaffStamp={handleStaffStamp}
          onRedeemReward={handleRedeemReward}
        />
      ) : (
        <>
          <Navbar
            activeStamps={activePass?.stamps.length ?? 0}
            pendingRequestsCount={pendingRequests.length}
            onNavigateCounter={() => navigate('/counter')}
          />

          <main>
            <HeroSection
              customerStamps={activePass?.stamps.length ?? 0}
              memberName={activePass?.name ?? null}
            />

            <ReviewHub
              reviews={reviews}
              activePass={activePass}
              onSubmitReview={handleSubmitReview}
              onClaimGoogleBonus={handleClaimGoogleBonus}
              onClaimInstagramBonus={handleClaimInstagramBonus}
              onJumpToStampPass={jumpToStampPass}
            />

            <StampPassport
              activePass={activePass}
              pendingRequest={activePendingRequest}
              lastResolvedRequest={lastResolvedRequest}
              dailyCodeHint={staffConfig.dailyCode}
              justStampedId={justStampedId}
              onCreateOrLoadPass={handleCreateOrLoadPass}
              onSwitchUser={handleSwitchUser}
              onRequestOwnerStamp={handleRequestOwnerStamp}
              onCancelStampRequest={handleCancelStampRequest}
              onConfirmWithOwnerCode={handleConfirmWithOwnerCode}
              onRedeemDailyCode={handleRedeemDailyCode}
              onClaimGoogleBonus={handleClaimGoogleBonus}
              onClaimInstagramBonus={handleClaimInstagramBonus}
              onNavigateCounter={() => navigate('/counter')}
            />

            <CafeShowcase />
          </main>

          <footer className="no-print border-t border-cream/10 bg-forest-deep py-10">
            <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
              <div className="flex items-center gap-3.5">
                <img
                  src={CAFE_BRAND.logoSrc}
                  alt="Globe Bakers & Café Logo"
                  className="h-12 w-12 rounded-full border border-gold/60 object-cover"
                />
                <div>
                  <p className="font-serif text-xl text-cream">{CAFE_BRAND.name}</p>
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-gold-light">
                    {CAFE_BRAND.location} · Est. {CAFE_BRAND.established}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <a
                  href={CAFE_BRAND.googleReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 px-4 py-2 text-cream/85 transition hover:border-gold hover:text-gold-light"
                >
                  <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                  <span>Google Review</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href={CAFE_BRAND.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 px-4 py-2 text-cream/85 transition hover:border-gold hover:text-gold-light"
                >
                  <InstagramIcon className="h-3.5 w-3.5 text-gold-light" />
                  <span>{CAFE_BRAND.instagramHandle}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  onClick={() => navigate('/counter')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-gold/10 px-4 py-2 font-medium text-gold-light transition hover:bg-gold/20"
                >
                  <span>Counter Portal</span>
                </button>
              </div>
            </div>
          </footer>
        </>
      )}

      {toast && (
        <div
          role="status"
          className="no-print fixed right-4 bottom-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-gold bg-forest px-4 py-3 text-xs font-medium text-cream shadow-2xl"
        >
          <Award className="h-5 w-5 shrink-0 text-gold-light" />
          <span className="flex-1">{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-cream/60 hover:text-cream"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
