export type StampSource =
  | 'owner-confirmed'
  | 'counter'
  | 'daily-code';

export interface StampEntry {
  id: string;
  slotIndex: number;
  source: StampSource;
  note: string;
  stampedAt: string;
  dateKey?: string;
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
  lastStampedDate?: string | null;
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

export interface PublicCafeState {
  passes: Record<string, CustomerPass>;
  stampRequests: StampRequest[];
  reviews: GuestReview[];
}
