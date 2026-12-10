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
  fetchRemoteCafeState,
  getActivePhone,
  importGuestToCounter,
  loadAllPasses,
  loadReviews,
  loadStaffConfig,
  loadStampRequests,
  markRewardRedeemed,
  postRemoteCafeAction,
  resolveStampRequest,
  saveStaffConfig,
  setActivePhone,
  SYNC_CHANNEL_NAME,
  type GuestTransferPayload,
} from './utils/storage';

const SESSION_UNLOCK_KEY = 'globe_counter_unlocked_v1';
const SESSION_PIN_KEY = 'globe_counter_pin_v1';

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

  const [counterUnlocked, setCounterUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_UNLOCK_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [counterPin, setCounterPin] = useState<string>(() => {
    try {
      return sessionStorage.getItem(SESSION_PIN_KEY) || '';
    } catch {
      return '';
    }
  });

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

  const syncAllFromLocal = () => {
    setAllPasses(loadAllPasses());
    setActivePhoneState(getActivePhone());
    setStampRequests(loadStampRequests());
    setReviews(loadReviews());
    setStaffConfig(loadStaffConfig());
  };

  // Fetch latest shared cross-device state on load
  useEffect(() => {
    let cancelled = false;
    fetchRemoteCafeState().then((remote) => {
      if (!cancelled && remote) {
        setAllPasses(remote.passes);
        setStampRequests(remote.stampRequests);
        setReviews(remote.reviews);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Poll shared state every 5s when Counter is open or customer has a pending request
  const activePass = activePhone ? allPasses[activePhone] ?? null : null;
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

  useEffect(() => {
    const shouldPoll = (routeCounter && counterUnlocked) || Boolean(activePendingRequest);
    if (!shouldPoll) return;
    const id = setInterval(async () => {
      const remote = await fetchRemoteCafeState();
      if (remote) {
        setAllPasses(remote.passes);
        setStampRequests(remote.stampRequests);
        setReviews(remote.reviews);
      }
    }, 5000);
    return () => clearInterval(id);
  }, [routeCounter, counterUnlocked, activePendingRequest]);

  // Browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setRouteCounter(isCounterRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Real-time same-device sync across browser tabs
  useEffect(() => {
    const onStorage = () => syncAllFromLocal();
    window.addEventListener('storage', onStorage);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.onmessage = () => syncAllFromLocal();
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

  const applyServerState = (
    res: Awaited<ReturnType<typeof postRemoteCafeAction>>
  ) => {
    if (res.state) {
      setAllPasses(res.state.passes);
      setStampRequests(res.state.stampRequests);
      setReviews(res.state.reviews);
    }
    if (res.staffConfig) {
      setStaffConfig(res.staffConfig);
    }
  };

  const celebrateStamp = (
    pass: CustomerPass,
    unlockedTitle?: string | null
  ) => {
    const latestStamp = pass.stamps[pass.stamps.length - 1];
    if (latestStamp) {
      setJustStampedId(latestStamp.id);
      setTimeout(() => setJustStampedId(null), 1500);
    }
    if (unlockedTitle) {
      setToast(`5 Stamps Complete! ${unlockedTitle}`);
    } else {
      setToast(
        `Stamp #${pass.stamps.length}/5 marked on ${pass.name.split(' ')[0]}’s Globe Pass!`
      );
    }
  };

  const handleCreateOrLoadPass = async (name: string, phone: string) => {
    const remote = await postRemoteCafeAction({
      action: 'upsertPass',
      name,
      phone,
    });
    if (remote.ok && remote.pass) {
      applyServerState(remote);
      setActivePhone(remote.pass.phone);
      setActivePhoneState(remote.pass.phone);
      setToast(`Welcome, ${remote.pass.name}! Your 5-Stamp Pass is synced.`);
      return;
    }

    const pass = createOrLoadPass(name, phone);
    syncAllFromLocal();
    setToast(`Welcome, ${pass.name}! Your 5-Stamp Pass is ready.`);
  };

  const handleSwitchUser = () => {
    setActivePhone('');
    setActivePhoneState('');
  };

  const handleRequestOwnerStamp = async (
    note: string
  ): Promise<{ ok: boolean; message?: string }> => {
    if (!activePass) return { ok: false, message: 'Open your Stamp Pass first.' };

    const remote = await postRemoteCafeAction({
      action: 'requestStamp',
      phone: activePass.phone,
      note,
    });
    if (!remote.networkUnavailable) {
      if (!remote.ok || !remote.request) {
        return {
          ok: false,
          message: remote.error || 'Could not request stamp right now.',
        };
      }
      applyServerState(remote);
      setToast(
        `Stamp request #${remote.request.requestCode} sent! Show it at the Counter.`
      );
      return { ok: true };
    }

    const local = createStampRequest(activePass, note);
    if (!local.request) {
      return { ok: false, message: local.error };
    }
    setStampRequests(loadStampRequests());
    setToast(
      `Stamp request #${local.request.requestCode} sent! Show it at the Counter.`
    );
    return { ok: true };
  };

  const handleCancelStampRequest = async () => {
    if (!activePass) return;
    const remote = await postRemoteCafeAction({
      action: 'cancelRequest',
      phone: activePass.phone,
    });
    if (!remote.networkUnavailable && remote.ok) {
      applyServerState(remote);
      return;
    }
    const next = cancelPendingStampRequest(activePass.phone);
    setStampRequests(next);
  };

  const handleUnlockCounter = async (
    pin: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const remote = await postRemoteCafeAction({
      action: 'unlockCounter',
      pin,
    });
    if (!remote.networkUnavailable) {
      if (!remote.ok) {
        return { ok: false, error: remote.error || 'Incorrect PIN.' };
      }
      applyServerState(remote);
      setCounterUnlocked(true);
      setCounterPin(pin.trim());
      try {
        sessionStorage.setItem(SESSION_UNLOCK_KEY, '1');
        sessionStorage.setItem(SESSION_PIN_KEY, pin.trim());
      } catch {
        // ignore
      }
      return { ok: true };
    }

    if (pin.trim() === staffConfig.pin) {
      setCounterUnlocked(true);
      setCounterPin(pin.trim());
      try {
        sessionStorage.setItem(SESSION_UNLOCK_KEY, '1');
        sessionStorage.setItem(SESSION_PIN_KEY, pin.trim());
      } catch {
        // ignore
      }
      return { ok: true };
    }
    return { ok: false, error: 'Incorrect PIN. Try 1969.' };
  };

  const handleLockCounter = () => {
    setCounterUnlocked(false);
    setCounterPin('');
    try {
      sessionStorage.removeItem(SESSION_UNLOCK_KEY);
      sessionStorage.removeItem(SESSION_PIN_KEY);
    } catch {
      // ignore
    }
  };

  const handleResolveStampRequest = async (
    requestId: string,
    decision: 'approved' | 'declined'
  ) => {
    const remote = await postRemoteCafeAction({
      action: 'resolveRequest',
      pin: counterPin || staffConfig.pin,
      requestId,
      decision,
    });
    if (!remote.networkUnavailable) {
      if (!remote.ok) {
        setToast(remote.error || 'Could not update request.');
        return;
      }
      applyServerState(remote);
      if (decision === 'approved') {
        const req = remote.state?.stampRequests.find((r) => r.id === requestId);
        const pass = req ? remote.state?.passes[req.phone] : undefined;
        if (pass) {
          celebrateStamp(
            pass,
            remote.unlocked ? `Free Tea / Offer unlocked (${remote.unlocked.code})` : null
          );
        }
      } else {
        setToast('Stamp request declined.');
      }
      return;
    }

    const { requests, resolved } = resolveStampRequest(requestId, decision);
    setStampRequests(requests);
    if (!resolved) return;

    if (decision === 'approved') {
      const res = addStampToPass(
        resolved.phone,
        'owner-confirmed',
        `Owner Confirmed · ${resolved.note}`,
        resolved.requestCode
      );
      if (res.error || !res.pass) {
        setToast(res.error || 'Could not stamp pass.');
        return;
      }
      syncAllFromLocal();
      celebrateStamp(
        res.pass,
        res.newlyUnlocked[0]
          ? `Free Tea / Offer unlocked (${res.newlyUnlocked[0].code})`
          : null
      );
    } else {
      setToast(`Stamp request #${resolved.requestCode} declined.`);
    }
  };

  const handleConfirmWithOwnerCode = async (
    requestCode: string,
    approvalCode: string
  ): Promise<{ ok: boolean; message: string }> => {
    if (!activePass) {
      return { ok: false, message: 'Open your Stamp Pass first.' };
    }

    const remote = await postRemoteCafeAction({
      action: 'confirmWithApprovalCode',
      phone: activePass.phone,
      requestCode,
      approvalCode,
    });
    if (!remote.networkUnavailable) {
      if (!remote.ok) {
        return {
          ok: false,
          message: remote.error || 'Confirmation failed.',
        };
      }
      applyServerState(remote);
      const updated = remote.state?.passes[activePass.phone];
      if (updated) {
        celebrateStamp(
          updated,
          remote.unlocked ? `Free Tea / Offer unlocked (${remote.unlocked.code})` : null
        );
      }
      return {
        ok: true,
        message: 'Confirmed by owner! Today’s 1 stamp has been marked.',
      };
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
        message: `Owner confirmation code did not match Request #${requestCode}.`,
      };
    }

    const res = addStampToPass(
      activePass.phone,
      'owner-confirmed',
      `Owner Confirmed #${requestCode}`,
      requestCode
    );
    if (res.error || !res.pass) {
      return { ok: false, message: res.error || 'Only 1 stamp allowed per day.' };
    }
    if (activePendingRequest && activePendingRequest.requestCode === requestCode) {
      resolveStampRequest(activePendingRequest.id, 'approved');
    }
    syncAllFromLocal();
    celebrateStamp(
      res.pass,
      res.newlyUnlocked[0]
        ? `Free Tea / Offer unlocked (${res.newlyUnlocked[0].code})`
        : null
    );
    return {
      ok: true,
      message: 'Confirmed by owner! Today’s 1 stamp has been marked.',
    };
  };

  const handleRedeemDailyCode = async (
    rawCode: string
  ): Promise<{ ok: boolean; message: string }> => {
    if (!activePass) {
      return { ok: false, message: 'Open your Stamp Pass first.' };
    }

    const remote = await postRemoteCafeAction({
      action: 'redeemDailyCode',
      phone: activePass.phone,
      code: rawCode,
    });
    if (!remote.networkUnavailable) {
      if (!remote.ok) {
        return { ok: false, message: remote.error || 'Could not apply code.' };
      }
      applyServerState(remote);
      const updated = remote.state?.passes[activePass.phone];
      if (updated) {
        celebrateStamp(
          updated,
          remote.unlocked ? `Free Tea / Offer unlocked (${remote.unlocked.code})` : null
        );
      }
      return {
        ok: true,
        message: 'Today’s 1 stamp marked! Enjoy your visit at Globe Bakers & Café.',
      };
    }

    const clean = rawCode.trim().toUpperCase();
    if (clean !== staffConfig.dailyCode.toUpperCase()) {
      return {
        ok: false,
        message: 'That code did not match today’s counter code. Check with our barista!',
      };
    }

    const res = addStampToPass(activePass.phone, 'daily-code', `Code ${clean}`);
    if (res.error || !res.pass) {
      return { ok: false, message: res.error || 'Only 1 stamp allowed per day.' };
    }
    syncAllFromLocal();
    celebrateStamp(
      res.pass,
      res.newlyUnlocked[0]
        ? `Free Tea / Offer unlocked (${res.newlyUnlocked[0].code})`
        : null
    );
    return {
      ok: true,
      message: 'Today’s 1 stamp marked! Enjoy your visit at Globe Bakers & Café.',
    };
  };

  const handleRotateDailyCode = async () => {
    const remote = await postRemoteCafeAction({
      action: 'rotateDailyCode',
      pin: counterPin || staffConfig.pin,
    });
    if (!remote.networkUnavailable && remote.ok) {
      applyServerState(remote);
      return;
    }
    const suffix = Math.floor(100 + Math.random() * 900);
    const next = { ...staffConfig, dailyCode: `GLB${suffix}` };
    saveStaffConfig(next);
    setStaffConfig(next);
  };

  const handleStaffStamp = async (phone: string, note: string) => {
    const remote = await postRemoteCafeAction({
      action: 'staffStamp',
      pin: counterPin || staffConfig.pin,
      phone,
      note,
    });
    if (!remote.networkUnavailable) {
      if (!remote.ok) {
        setToast(remote.error || 'Only 1 stamp allowed per day.');
        return;
      }
      applyServerState(remote);
      const updated = remote.state?.passes[phone];
      if (updated) {
        celebrateStamp(
          updated,
          remote.unlocked ? `Free Tea / Offer unlocked (${remote.unlocked.code})` : null
        );
      }
      return;
    }

    const res = addStampToPass(phone, 'owner-confirmed' as StampSource, note);
    if (res.error || !res.pass) {
      setToast(res.error || 'Only 1 stamp allowed per day.');
      return;
    }
    syncAllFromLocal();
    celebrateStamp(
      res.pass,
      res.newlyUnlocked[0]
        ? `Free Tea / Offer unlocked (${res.newlyUnlocked[0].code})`
        : null
    );
  };

  const handleRedeemReward = async (phone: string, rewardId: string) => {
    const remote = await postRemoteCafeAction({
      action: 'redeemReward',
      pin: counterPin || staffConfig.pin,
      phone,
      rewardId,
    });
    if (!remote.networkUnavailable) {
      if (remote.ok) {
        applyServerState(remote);
        setToast('Free Tea / Offer voucher verified & redeemed!');
      }
      return;
    }

    const updated = markRewardRedeemed(phone, rewardId);
    if (updated) {
      syncAllFromLocal();
      setToast('Free Tea / Offer voucher verified & redeemed!');
    }
  };

  const handleImportGuestPayload = async (payload: GuestTransferPayload) => {
    const remote = await postRemoteCafeAction({
      action: 'upsertPass',
      name: payload.name,
      phone: payload.phone,
    });
    if (!remote.networkUnavailable && remote.ok && remote.pass) {
      applyServerState(remote);
      setImportedGuestPhone(remote.pass.phone);
      return;
    }

    const imported = importGuestToCounter(payload);
    setImportedGuestPhone(imported.phone);
    syncAllFromLocal();
  };

  const handleScanGuestQr = async (
    payload: GuestTransferPayload
  ): Promise<{ ok: boolean; message: string; phone?: string }> => {
    const remote = await postRemoteCafeAction({
      action: 'scanGuestQr',
      pin: counterPin || staffConfig.pin,
      name: payload.name,
      phone: payload.phone,
      reqCode: payload.reqCode,
    });
    if (!remote.networkUnavailable) {
      applyServerState(remote);
      const syncedPhone = remote.pass?.phone || payload.phone;
      setImportedGuestPhone(syncedPhone);
      if (!remote.ok) {
        const msg = remote.error || 'Only 1 stamp is allowed per day.';
        setToast(msg);
        return { ok: false, message: msg, phone: syncedPhone };
      }
      if (remote.pass) {
        celebrateStamp(
          remote.pass,
          remote.unlocked ? `Free Tea / Offer unlocked (${remote.unlocked.code})` : null
        );
      }
      return {
        ok: true,
        message: `Scanned & stamped ${payload.name} (+91 ${syncedPhone})!`,
        phone: syncedPhone,
      };
    }

    const imported = importGuestToCounter(payload);
    setImportedGuestPhone(imported.phone);
    const res = addStampToPass(
      imported.phone,
      'owner-confirmed',
      'Counter QR Scanned',
      payload.reqCode
    );
    syncAllFromLocal();
    if (res.error || !res.pass) {
      const msg = res.error || 'Only 1 stamp is allowed per day.';
      setToast(msg);
      return { ok: false, message: msg, phone: imported.phone };
    }
    celebrateStamp(
      res.pass,
      res.newlyUnlocked[0]
        ? `Free Tea / Offer unlocked (${res.newlyUnlocked[0].code})`
        : null
    );
    return {
      ok: true,
      message: `Scanned & stamped ${res.pass.name} (+91 ${res.pass.phone})!`,
      phone: res.pass.phone,
    };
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
          unlocked={counterUnlocked}
          activePin={counterPin}
          importedGuestPhone={importedGuestPhone}
          onUnlockCounter={handleUnlockCounter}
          onLockCounter={handleLockCounter}
          onNavigateHome={() => navigate('/')}
          onImportGuestPayload={handleImportGuestPayload}
          onScanGuestQr={handleScanGuestQr}
          onRotateDailyCode={handleRotateDailyCode}
          onResolveStampRequest={handleResolveStampRequest}
          onStaffStamp={handleStaffStamp}
          onRedeemReward={handleRedeemReward}
        />
      ) : (
        <>
          <Navbar activeStamps={activePass?.stamps.length ?? 0} />

          <main>
            <HeroSection
              customerStamps={activePass?.stamps.length ?? 0}
              memberName={activePass?.name ?? null}
            />

            <StampPassport
              activePass={activePass}
              pendingRequest={activePendingRequest}
              lastResolvedRequest={lastResolvedRequest}
              justStampedId={justStampedId}
              onCreateOrLoadPass={handleCreateOrLoadPass}
              onSwitchUser={handleSwitchUser}
              onRequestOwnerStamp={handleRequestOwnerStamp}
              onCancelStampRequest={handleCancelStampRequest}
              onConfirmWithOwnerCode={handleConfirmWithOwnerCode}
              onRedeemDailyCode={handleRedeemDailyCode}
            />

            <ReviewHub />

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
