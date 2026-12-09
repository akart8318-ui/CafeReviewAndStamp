import {
  SEEDED_HIGHLIGHTS,
  STAMP_CARD_SIZE,
  STAMP_MILESTONES,
} from '../data/cafeData';
import type {
  CustomerPass,
  GuestReview,
  PublicCafeState,
  RewardRedemption,
  StaffConfig,
  StampRequest,
  StampSource,
} from '../types';

const PASSES_KEY = 'globe_cafe_passes_v1';
const ACTIVE_PHONE_KEY = 'globe_cafe_active_phone_v1';
const REVIEWS_KEY = 'globe_cafe_reviews_v1';
const STAFF_KEY = 'globe_cafe_staff_v1';
const REQUESTS_KEY = 'globe_cafe_stamp_requests_v1';
export const SYNC_CHANNEL_NAME = 'globe_cafe_sync_v1';

const DEFAULT_STAFF: StaffConfig = {
  pin: '1969',
  dailyCode: 'BKT69',
};

function notifySync(): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.postMessage({ type: 'sync', ts: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore if BroadcastChannel is unavailable
  }
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    notifySync();
  } catch {
    // Ignore quota / private browsing errors gracefully
  }
}

export function getISTDateKey(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function hasStampedToday(
  pass: CustomerPass | null | undefined,
  today = getISTDateKey()
): boolean {
  if (!pass) return false;
  if (pass.lastStampedDate === today) return true;
  return pass.stamps.some((s) => {
    if (s.dateKey === today) return true;
    return getISTDateKey(new Date(s.stampedAt)) === today;
  });
}

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '').slice(-10);
}

export function generateMemberId(phone: string): string {
  const digits = normalizePhone(phone);
  const tail = digits.slice(-4).padStart(4, '0');
  return `GLB-69-${tail}`;
}

export function generateRewardCode(milestone: number): string {
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `GLB${milestone}-${rand}`;
}

export function computeApprovalCode(requestCode: string, staffPin: string): string {
  const cleanReq = requestCode.replace(/\D/g, '').padStart(4, '0');
  const seed = `${cleanReq}:${staffPin.trim()}:GLOBE1969`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const digits = String(Math.abs(hash) % 10000).padStart(4, '0');
  return `G-${digits}`;
}

export interface GuestTransferPayload {
  name: string;
  phone: string;
  memberId: string;
  cardNumber: number;
  stamps: number;
  lifetime: number;
  reqCode?: string;
  reqNote?: string;
  activeOfferCode?: string;
}

export function buildCounterVerifyUrl(
  pass: CustomerPass,
  pendingRequest: StampRequest | null,
  origin: string
): string {
  const activeOffer = pass.redemptions.find((r) => !r.redeemedAt);
  const payload: GuestTransferPayload = {
    name: pass.name,
    phone: pass.phone,
    memberId: pass.memberId,
    cardNumber: pass.cardNumber,
    stamps: pass.stamps.length,
    lifetime: pass.totalLifetimeStamps,
    reqCode: pendingRequest?.requestCode,
    reqNote: pendingRequest?.note,
    activeOfferCode: activeOffer?.code,
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const encoded = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${origin}/counter?guest=${encoded}`;
}

export function decodeGuestTransferParam(param: string): GuestTransferPayload | null {
  try {
    const b64 = param.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
    const bin = atob(b64 + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as GuestTransferPayload;
    if (!parsed.phone || !parsed.name) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function persistPublicStateToCache(state: PublicCafeState): void {
  try {
    localStorage.setItem(PASSES_KEY, JSON.stringify(state.passes ?? {}));
    localStorage.setItem(REQUESTS_KEY, JSON.stringify(state.stampRequests ?? []));
    localStorage.setItem(
      REVIEWS_KEY,
      JSON.stringify(
        state.reviews?.length ? state.reviews : SEEDED_HIGHLIGHTS
      )
    );
    notifySync();
  } catch {
    // Ignore storage quota errors
  }
}

export interface ApiActionResponse {
  ok: boolean;
  error?: string;
  networkUnavailable?: boolean;
  state?: PublicCafeState;
  staffConfig?: StaffConfig;
  pass?: CustomerPass;
  request?: StampRequest;
  unlocked?: RewardRedemption | null;
}

export async function fetchRemoteCafeState(): Promise<PublicCafeState | null> {
  try {
    const res = await fetch('/api/cafe', { cache: 'no-store' });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    const data = (await res.json()) as { ok?: boolean; state?: PublicCafeState };
    if (data.ok && data.state) {
      persistPublicStateToCache(data.state);
      return data.state;
    }
    return null;
  } catch {
    return null;
  }
}

export async function postRemoteCafeAction(
  body: Record<string, unknown>
): Promise<ApiActionResponse> {
  try {
    const res = await fetch('/api/cafe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      return { ok: false, networkUnavailable: true };
    }
    const data = (await res.json()) as ApiActionResponse;
    if (data.state) {
      persistPublicStateToCache(data.state);
    }
    if (data.staffConfig) {
      safeWrite(STAFF_KEY, data.staffConfig);
    }
    return data;
  } catch {
    return { ok: false, networkUnavailable: true };
  }
}

export function importGuestToCounter(payload: GuestTransferPayload): CustomerPass {
  const phone = normalizePhone(payload.phone);
  const passes = loadAllPasses();
  const existing = passes[phone];
  const now = new Date().toISOString();

  if (existing) {
    if (payload.reqCode) {
      const requests = loadStampRequests();
      const hasReq = requests.some(
        (r) => r.phone === phone && r.requestCode === payload.reqCode
      );
      if (!hasReq) {
        saveStampRequests([
          {
            id: `req-${Date.now()}`,
            requestCode: payload.reqCode,
            phone,
            memberName: payload.name,
            memberId: payload.memberId,
            note: payload.reqNote || 'Counter Visit',
            status: 'pending',
            createdAt: now,
            resolvedAt: null,
          },
          ...requests,
        ]);
      }
    }
    return existing;
  }

  const stampsCount = Math.min(STAMP_CARD_SIZE, Math.max(0, payload.stamps));
  const syntheticStamps = Array.from({ length: stampsCount }).map((_, idx) => ({
    id: `imp-${Date.now()}-${idx}`,
    slotIndex: idx,
    source: 'owner-confirmed' as StampSource,
    note: 'Synced from Guest Pass QR',
    stampedAt: now,
  }));

  const redemptions: RewardRedemption[] = payload.activeOfferCode
    ? [
        {
          id: `rwd-imp-${Date.now()}`,
          milestone: STAMP_CARD_SIZE,
          title: STAMP_MILESTONES[0].reward,
          code: payload.activeOfferCode,
          redeemedAt: null,
          unlockedAt: now,
        },
      ]
    : [];

  const created: CustomerPass = {
    phone,
    name: payload.name,
    memberId: payload.memberId || generateMemberId(phone),
    cardNumber: payload.cardNumber || 1,
    stamps: syntheticStamps,
    totalLifetimeStamps: Math.max(stampsCount, payload.lifetime || 0),
    lastStampedDate: null,
    usedRequestCodes: [],
    redemptions,
    createdAt: now,
    updatedAt: now,
  };

  passes[phone] = created;
  saveAllPasses(passes);

  if (payload.reqCode) {
    const requests = loadStampRequests();
    saveStampRequests([
      {
        id: `req-${Date.now()}`,
        requestCode: payload.reqCode,
        phone,
        memberName: payload.name,
        memberId: created.memberId,
        note: payload.reqNote || 'Counter Visit',
        status: 'pending',
        createdAt: now,
        resolvedAt: null,
      },
      ...requests,
    ]);
  }

  return created;
}

export function loadAllPasses(): Record<string, CustomerPass> {
  return safeRead<Record<string, CustomerPass>>(PASSES_KEY, {});
}

export function saveAllPasses(passes: Record<string, CustomerPass>): void {
  safeWrite(PASSES_KEY, passes);
}

export function getActivePhone(): string {
  return safeRead<string>(ACTIVE_PHONE_KEY, '');
}

export function setActivePhone(phone: string): void {
  safeWrite(ACTIVE_PHONE_KEY, normalizePhone(phone));
}

export function createOrLoadPass(name: string, rawPhone: string): CustomerPass {
  const phone = normalizePhone(rawPhone);
  const passes = loadAllPasses();
  const existing = passes[phone];
  const now = new Date().toISOString();

  if (existing) {
    const updated: CustomerPass = {
      ...existing,
      name: name.trim() || existing.name,
      updatedAt: now,
    };
    passes[phone] = updated;
    saveAllPasses(passes);
    setActivePhone(phone);
    return updated;
  }

  const created: CustomerPass = {
    phone,
    name: name.trim(),
    memberId: generateMemberId(phone),
    cardNumber: 1,
    stamps: [],
    totalLifetimeStamps: 0,
    lastStampedDate: null,
    usedRequestCodes: [],
    redemptions: [],
    createdAt: now,
    updatedAt: now,
  };

  passes[phone] = created;
  saveAllPasses(passes);
  setActivePhone(phone);
  return created;
}

export function addStampToPass(
  phone: string,
  source: StampSource,
  note: string,
  usedRequestCode?: string
): {
  pass: CustomerPass | null;
  newlyUnlocked: RewardRedemption[];
  error?: string;
} {
  const key = normalizePhone(phone);
  const passes = loadAllPasses();
  const current = passes[key];
  if (!current) return { pass: null, newlyUnlocked: [], error: 'Pass not found.' };

  const today = getISTDateKey();
  if (hasStampedToday(current, today)) {
    return {
      pass: current,
      newlyUnlocked: [],
      error:
        'Only 1 stamp is allowed per day for each customer. Next stamp is available tomorrow.',
    };
  }

  const now = new Date().toISOString();
  let nextCardNumber = current.cardNumber;
  let nextStamps = [...current.stamps];
  const nextRedemptions = [...current.redemptions];

  if (nextStamps.length >= STAMP_CARD_SIZE) {
    nextCardNumber += 1;
    nextStamps = [];
  }

  const slotIndex = nextStamps.length;
  nextStamps.push({
    id: `stp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    slotIndex,
    source,
    note,
    stampedAt: now,
    dateKey: today,
  });

  const count = nextStamps.length;
  const newlyUnlocked: RewardRedemption[] = [];

  for (const milestone of STAMP_MILESTONES) {
    if (count === milestone.stampsRequired) {
      const reward: RewardRedemption = {
        id: `rwd-${Date.now()}-${milestone.stampsRequired}`,
        milestone: milestone.stampsRequired,
        title: `${milestone.title} — ${milestone.reward}`,
        code: generateRewardCode(milestone.stampsRequired),
        redeemedAt: null,
        unlockedAt: now,
      };
      nextRedemptions.unshift(reward);
      newlyUnlocked.push(reward);
    }
  }

  const existingUsed = current.usedRequestCodes ?? [];
  const nextUsedCodes =
    usedRequestCode && !existingUsed.includes(usedRequestCode)
      ? [...existingUsed, usedRequestCode]
      : existingUsed;

  const updated: CustomerPass = {
    ...current,
    cardNumber: nextCardNumber,
    stamps: nextStamps,
    totalLifetimeStamps: current.totalLifetimeStamps + 1,
    lastStampedDate: today,
    usedRequestCodes: nextUsedCodes,
    redemptions: nextRedemptions,
    updatedAt: now,
  };

  passes[key] = updated;
  saveAllPasses(passes);
  return { pass: updated, newlyUnlocked };
}

export function loadStampRequests(): StampRequest[] {
  return safeRead<StampRequest[]>(REQUESTS_KEY, []);
}

export function saveStampRequests(requests: StampRequest[]): void {
  safeWrite(REQUESTS_KEY, requests);
}

export function createStampRequest(
  pass: CustomerPass,
  note: string
): { request: StampRequest | null; error?: string } {
  if (hasStampedToday(pass)) {
    return {
      request: null,
      error:
        'You already received your 1 stamp for today. Come back tomorrow for your next stamp!',
    };
  }
  const existing = loadStampRequests();
  const filtered = existing.filter(
    (req) => !(req.phone === pass.phone && req.status === 'pending')
  );
  const requestCode = String(Math.floor(1000 + Math.random() * 9000));
  const created: StampRequest = {
    id: `req-${Date.now()}`,
    requestCode,
    phone: pass.phone,
    memberName: pass.name,
    memberId: pass.memberId,
    note: note.trim() || 'Café Visit',
    status: 'pending',
    createdAt: new Date().toISOString(),
    resolvedAt: null,
  };
  saveStampRequests([created, ...filtered]);
  return { request: created };
}

export function cancelPendingStampRequest(phone: string): StampRequest[] {
  const key = normalizePhone(phone);
  const next = loadStampRequests().filter(
    (req) => !(req.phone === key && req.status === 'pending')
  );
  saveStampRequests(next);
  return next;
}

export function resolveStampRequest(
  requestId: string,
  decision: 'approved' | 'declined'
): { requests: StampRequest[]; resolved: StampRequest | null } {
  const current = loadStampRequests();
  let resolved: StampRequest | null = null;
  const now = new Date().toISOString();

  const next = current.map((req) => {
    if (req.id === requestId && req.status === 'pending') {
      resolved = { ...req, status: decision, resolvedAt: now };
      return resolved;
    }
    return req;
  });

  saveStampRequests(next);
  return { requests: next, resolved };
}

export function markRewardRedeemed(
  phone: string,
  rewardId: string
): CustomerPass | null {
  const key = normalizePhone(phone);
  const passes = loadAllPasses();
  const current = passes[key];
  if (!current) return null;

  const now = new Date().toISOString();
  const updated: CustomerPass = {
    ...current,
    redemptions: current.redemptions.map((r) =>
      r.id === rewardId && !r.redeemedAt ? { ...r, redeemedAt: now } : r
    ),
    updatedAt: now,
  };

  passes[key] = updated;
  saveAllPasses(passes);
  return updated;
}

export function loadReviews(): GuestReview[] {
  return safeRead<GuestReview[]>(REVIEWS_KEY, SEEDED_HIGHLIGHTS);
}

export function saveReview(review: Omit<GuestReview, 'id' | 'createdAt'>): GuestReview[] {
  const current = loadReviews();
  const entry: GuestReview = {
    ...review,
    id: `rev-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...current];
  safeWrite(REVIEWS_KEY, next);
  return next;
}

export function loadStaffConfig(): StaffConfig {
  return safeRead<StaffConfig>(STAFF_KEY, DEFAULT_STAFF);
}

export function saveStaffConfig(config: StaffConfig): void {
  safeWrite(STAFF_KEY, config);
}
