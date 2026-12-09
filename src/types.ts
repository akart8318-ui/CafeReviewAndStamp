export type StampSource =
  | 'owner-confirmed'
  | 'counter'
  | 'daily-code'
  | 'google-review'
  | 'instagram';

export interface StampEntry {
  id: string;
  slotIndex: number;
  source: StampSource;
  note: string;
  stampedAt: string;
}

export interface RewardRedemption {
  id: string;
  milestone: number;
  title: string;
  code: string;
  redeemedAt: string | null;
  unlockedAt: string;
}

export interface StampRequest {
  id: string;
  requestCode: string;
  phone: string;
  memberName: string;
  memberId: string;
  note: string;
  status: 'pending' | 'approved' | 'declined';
  createdAt: string;
  resolvedAt: string | null;
}

export interface CustomerPass {
  phone: string;
  name: string;
  memberId: string;
  cardNumber: number;
  stamps: StampEntry[];
  totalLifetimeStamps: number;
  claimedGoogleBonus: boolean;
  claimedInstagramBonus: boolean;
  usedRequestCodes?: string[];
  redemptions: RewardRedemption[];
  createdAt: string;
  updatedAt: string;
}

export interface GuestReview {
  id: string;
  author: string;
  rating: number;
  tags: string[];
  message: string;
  type: 'public-praise' | 'private-feedback';
  createdAt: string;
  sentToGoogle: boolean;
}

export interface StaffConfig {
  pin: string;
  dailyCode: string;
}
