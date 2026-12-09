import {
  SEEDED_HIGHLIGHTS,
  STAMP_CARD_SIZE,
  STAMP_MILESTONES,
} from '../data/cafeData';
import type {
  CustomerPass,
  GuestReview,
  RewardRedemption,
  StaffConfig,
  StampSource,
} from '../types';

const PASSES_KEY = 'globe_cafe_passes_v1';
const ACTIVE_PHONE_KEY = 'globe_cafe_active_phone_v1';
const REVIEWS_KEY = 'globe_cafe_reviews_v1';
const STAFF_KEY = 'globe_cafe_staff_v1';

const DEFAULT_STAFF: StaffConfig = {
  pin: '1969',
  dailyCode: 'BKT69',
};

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
  } catch {
    // Ignore quota / private browsing errors gracefully
  }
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
    claimedGoogleBonus: false,
    claimedInstagramBonus: false,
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
  note: string
): { pass: CustomerPass | null; newlyUnlocked: RewardRedemption[] } {
  const key = normalizePhone(phone);
  const passes = loadAllPasses();
  const current = passes[key];
  if (!current) return { pass: null, newlyUnlocked: [] };

  if (source === 'google-review' && current.claimedGoogleBonus) {
    return { pass: current, newlyUnlocked: [] };
  }
  if (source === 'instagram' && current.claimedInstagramBonus) {
    return { pass: current, newlyUnlocked: [] };
  }

  const now = new Date().toISOString();
  let nextCardNumber = current.cardNumber;
  let nextStamps = [...current.stamps];
  let nextRedemptions = [...current.redemptions];

  // If current card is already full (8/8), start a fresh card cycle while keeping lifetime count & unredeemed rewards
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
  });

  const count = nextStamps.length;
  const newlyUnlocked: RewardRedemption[] = [];

  for (const milestone of STAMP_MILESTONES) {
    if (count === milestone.stampsRequired) {
      const reward: RewardRedemption = {
        id: `rwd-${Date.now()}-${milestone.stampsRequired}`,
        milestone: milestone.stampsRequired,
        title: milestone.reward,
        code: generateRewardCode(milestone.stampsRequired),
        redeemedAt: null,
        unlockedAt: now,
      };
      nextRedemptions.unshift(reward);
      newlyUnlocked.push(reward);
    }
  }

  const updated: CustomerPass = {
    ...current,
    cardNumber: nextCardNumber,
    stamps: nextStamps,
    totalLifetimeStamps: current.totalLifetimeStamps + 1,
    claimedGoogleBonus:
      current.claimedGoogleBonus || source === 'google-review',
    claimedInstagramBonus:
      current.claimedInstagramBonus || source === 'instagram',
    redemptions: nextRedemptions,
    updatedAt: now,
  };

  passes[key] = updated;
  saveAllPasses(passes);
  return { pass: updated, newlyUnlocked };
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
