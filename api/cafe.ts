import { get, put } from '@vercel/blob';
import type { IncomingMessage, ServerResponse } from 'node:http';

const DB_PATH = 'globe-cafe-db.json';
const STAMP_CARD_SIZE = 5;
const OFFER_TITLE =
  'Free Kulhad Tea or Special Café Offer — Complimentary Kulhad Tea, Classic Bun Makkhan, or ₹50 Off Any Bakery Treat';

interface StampEntry {
  id: string;
  slotIndex: number;
  source: 'owner-confirmed' | 'counter' | 'daily-code';
  note: string;
  stampedAt: string;
  dateKey?: string;
}

interface RewardRedemption {
  id: string;
  milestone: number;
  title: string;
  code: string;
  redeemedAt: string | null;
  unlockedAt: string;
}

interface StampRequest {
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

interface CustomerPass {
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

interface GuestReview {
  id: string;
  author: string;
  rating: number;
  tags: string[];
  message: string;
  type: 'public-praise' | 'private-feedback';
  createdAt: string;
  sentToGoogle: boolean;
}

interface CafeDB {
  passes: Record<string, CustomerPass>;
  stampRequests: StampRequest[];
  reviews: GuestReview[];
  staffConfig: {
    pin: string;
    dailyCode: string;
  };
}

const SEEDED_HIGHLIGHTS: GuestReview[] = [
  {
    id: 'seed-1',
    author: 'Aarav Verma',
    rating: 5,
    tags: ['Kulhad Tea & Coffee', 'Fresh Hot Patties'],
    message:
      'Growing up around BKT, Globe Bakers has been our go-to evening spot. The hot paneer patties and kulhad chai never miss.',
    type: 'public-praise',
    createdAt: '2026-11-18T17:30:00.000Z',
    sentToGoogle: true,
  },
  {
    id: 'seed-2',
    author: 'Priya Singh',
    rating: 5,
    tags: ['Warm Ambience', 'Cold Coffee & Shakes'],
    message:
      'Love the revamped sage-green counter and warm lighting! Cold coffee with ice cream and dry fruit cake slice is our weekend ritual.',
    type: 'public-praise',
    createdAt: '2026-11-29T19:15:00.000Z',
    sentToGoogle: true,
  },
  {
    id: 'seed-3',
    author: 'Rohan Mishra',
    rating: 5,
    tags: ['Classic Bun Makkhan', 'Heritage Taste Since 1969'],
    message:
      'That Est. 1969 warmth shows in every bite. Crisp grill bun makkhan and friendly counter service every single time.',
    type: 'public-praise',
    createdAt: '2026-12-04T11:20:00.000Z',
    sentToGoogle: true,
  },
];

function createDefaultDb(): CafeDB {
  return {
    passes: {},
    stampRequests: [],
    reviews: SEEDED_HIGHLIGHTS,
    staffConfig: {
      pin: '1969',
      dailyCode: 'BKT69',
    },
  };
}

function getISTDateKey(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function hasStampedToday(pass: CustomerPass, today = getISTDateKey()): boolean {
  if (pass.lastStampedDate === today) return true;
  return pass.stamps.some((s) => {
    if (s.dateKey === today) return true;
    return getISTDateKey(new Date(s.stampedAt)) === today;
  });
}

function normalizePhone(phone: string): string {
  return String(phone || '').replace(/\D/g, '').slice(-10);
}

function generateMemberId(phone: string): string {
  const tail = normalizePhone(phone).slice(-4).padStart(4, '0');
  return `GLB-69-${tail}`;
}

function generateRewardCode(): string {
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `GLB5-${rand}`;
}

function computeApprovalCode(requestCode: string, staffPin: string): string {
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

function applyOneDailyStamp(
  pass: CustomerPass,
  source: StampEntry['source'],
  note: string,
  usedRequestCode?: string
): { pass: CustomerPass; error?: string; unlocked?: RewardRedemption } {
  const today = getISTDateKey();
  if (hasStampedToday(pass, today)) {
    return {
      pass,
      error:
        'Only 1 stamp is allowed per day for each customer. Next stamp is available tomorrow.',
    };
  }

  const now = new Date().toISOString();
  let nextCardNumber = pass.cardNumber;
  let nextStamps = [...pass.stamps];
  const nextRedemptions = [...pass.redemptions];

  if (nextStamps.length >= STAMP_CARD_SIZE) {
    nextCardNumber += 1;
    nextStamps = [];
  }

  nextStamps.push({
    id: `stp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    slotIndex: nextStamps.length,
    source,
    note,
    stampedAt: now,
    dateKey: today,
  });

  let unlocked: RewardRedemption | undefined;
  if (nextStamps.length === STAMP_CARD_SIZE) {
    unlocked = {
      id: `rwd-${Date.now()}-5`,
      milestone: STAMP_CARD_SIZE,
      title: OFFER_TITLE,
      code: generateRewardCode(),
      redeemedAt: null,
      unlockedAt: now,
    };
    nextRedemptions.unshift(unlocked);
  }

  const existingUsed = pass.usedRequestCodes ?? [];
  const nextUsed =
    usedRequestCode && !existingUsed.includes(usedRequestCode)
      ? [...existingUsed, usedRequestCode]
      : existingUsed;

  return {
    pass: {
      ...pass,
      cardNumber: nextCardNumber,
      stamps: nextStamps,
      totalLifetimeStamps: pass.totalLifetimeStamps + 1,
      lastStampedDate: today,
      usedRequestCodes: nextUsed,
      redemptions: nextRedemptions,
      updatedAt: now,
    },
    unlocked,
  };
}

async function readDb(): Promise<CafeDB> {
  const result = await get(DB_PATH, { access: 'private', useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) {
    return createDefaultDb();
  }
  const text = await new Response(result.stream).text();
  try {
    const parsed = JSON.parse(text) as Partial<CafeDB>;
    return {
      passes: parsed.passes ?? {},
      stampRequests: parsed.stampRequests ?? [],
      reviews: parsed.reviews?.length ? parsed.reviews : SEEDED_HIGHLIGHTS,
      staffConfig: parsed.staffConfig ?? { pin: '1969', dailyCode: 'BKT69' },
    };
  } catch {
    return createDefaultDb();
  }
}

async function writeDb(db: CafeDB): Promise<void> {
  await put(DB_PATH, JSON.stringify(db), {
    access: 'private',
    contentType: 'application/json',
    allowOverwrite: true,
    addRandomSuffix: false,
    cacheControlMaxAge: 60,
  });
}

function publicSnapshot(db: CafeDB) {
  return {
    passes: db.passes,
    stampRequests: db.stampRequests,
    reviews: db.reviews,
  };
}

async function readJsonBody(req: IncomingMessage & { body?: unknown }): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

function sendJson(res: ServerResponse, status: number, data: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
) {
  try {
    if (req.method === 'GET') {
      const db = await readDb();
      return sendJson(res, 200, { ok: true, state: publicSnapshot(db) });
    }

    if (req.method !== 'POST') {
      return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    }

    const body = await readJsonBody(req);
    const action = String(body.action || '');

    const db = await readDb();
    const now = new Date().toISOString();
    const today = getISTDateKey();

    if (action === 'unlockCounter') {
      const pin = String(body.pin || '').trim();
      if (pin !== db.staffConfig.pin) {
        return sendJson(res, 401, { ok: false, error: 'Incorrect PIN.' });
      }
      return sendJson(res, 200, {
        ok: true,
        state: publicSnapshot(db),
        staffConfig: db.staffConfig,
      });
    }

    const message = 'Updated';
    let extra: Record<string, unknown> = {};

      if (action === 'upsertPass') {
        const phone = normalizePhone(String(body.phone || ''));
        const name = String(body.name || '').trim();
        if (phone.length < 10) {
          return sendJson(res, 400, {
            ok: false,
            error: 'Valid 10-digit mobile number required.',
          });
        }
        const existing = db.passes[phone];
        const pass: CustomerPass = existing
          ? {
              ...existing,
              name: name || existing.name,
              updatedAt: now,
            }
          : {
              phone,
              name: name || 'Globe Guest',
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
        db.passes[phone] = pass;
        extra = { pass };
      } else if (action === 'requestStamp') {
        const phone = normalizePhone(String(body.phone || ''));
        const pass = db.passes[phone];
        if (!pass) {
          return sendJson(res, 404, { ok: false, error: 'Pass not found.' });
        }
        if (hasStampedToday(pass, today)) {
          return sendJson(res, 409, {
            ok: false,
            error:
              'You already received your 1 stamp for today. Come back tomorrow for your next stamp!',
          });
        }
        const filtered = db.stampRequests.filter(
          (r) => !(r.phone === phone && r.status === 'pending')
        );
        const requestCode = String(Math.floor(1000 + Math.random() * 9000));
        const reqObj: StampRequest = {
          id: `req-${Date.now()}`,
          requestCode,
          phone,
          memberName: pass.name,
          memberId: pass.memberId,
          note: String(body.note || '').trim() || 'Café Visit',
          status: 'pending',
          createdAt: now,
          resolvedAt: null,
        };
        db.stampRequests = [reqObj, ...filtered];
        extra = { request: reqObj };
      } else if (action === 'cancelRequest') {
        const phone = normalizePhone(String(body.phone || ''));
        db.stampRequests = db.stampRequests.filter(
          (r) => !(r.phone === phone && r.status === 'pending')
        );
      } else if (action === 'resolveRequest') {
        const pin = String(body.pin || '').trim();
        if (pin !== db.staffConfig.pin) {
          return sendJson(res, 401, { ok: false, error: 'Unauthorized PIN.' });
        }
        const requestId = String(body.requestId || '');
        const decision = body.decision === 'declined' ? 'declined' : 'approved';
        const target = db.stampRequests.find(
          (r) => r.id === requestId && r.status === 'pending'
        );
        if (!target) {
          return sendJson(res, 404, {
            ok: false,
            error: 'Pending request not found.',
          });
        }
        if (decision === 'approved') {
          const pass = db.passes[target.phone];
          if (!pass) {
            return sendJson(res, 404, { ok: false, error: 'Customer pass missing.' });
          }
          const result = applyOneDailyStamp(
            pass,
            'owner-confirmed',
            `Owner Confirmed · ${target.note}`,
            target.requestCode
          );
          if (result.error) {
            return sendJson(res, 409, { ok: false, error: result.error });
          }
          db.passes[target.phone] = result.pass;
          extra = { unlocked: result.unlocked ?? null };
        }
        db.stampRequests = db.stampRequests.map((r) =>
          r.id === requestId ? { ...r, status: decision, resolvedAt: now } : r
        );
      } else if (action === 'confirmWithApprovalCode') {
        const phone = normalizePhone(String(body.phone || ''));
        const requestCode = String(body.requestCode || '').trim();
        const approvalCode = String(body.approvalCode || '').trim().toUpperCase();
        const pass = db.passes[phone];
        if (!pass) {
          return sendJson(res, 404, { ok: false, error: 'Pass not found.' });
        }
        if (pass.usedRequestCodes?.includes(requestCode)) {
          return sendJson(res, 409, {
            ok: false,
            error: 'This request code was already used.',
          });
        }
        const expected = computeApprovalCode(requestCode, db.staffConfig.pin);
        if (approvalCode !== expected) {
          return sendJson(res, 400, {
            ok: false,
            error: `Owner confirmation code did not match Request #${requestCode}.`,
          });
        }
        const result = applyOneDailyStamp(
          pass,
          'owner-confirmed',
          `Owner Confirmed #${requestCode}`,
          requestCode
        );
        if (result.error) {
          return sendJson(res, 409, { ok: false, error: result.error });
        }
        db.passes[phone] = result.pass;
        db.stampRequests = db.stampRequests.map((r) =>
          r.phone === phone && r.requestCode === requestCode && r.status === 'pending'
            ? { ...r, status: 'approved', resolvedAt: now }
            : r
        );
        extra = { unlocked: result.unlocked ?? null };
      } else if (action === 'redeemDailyCode') {
        const phone = normalizePhone(String(body.phone || ''));
        const code = String(body.code || '').trim().toUpperCase();
        const pass = db.passes[phone];
        if (!pass) {
          return sendJson(res, 404, { ok: false, error: 'Pass not found.' });
        }
        if (code !== db.staffConfig.dailyCode.toUpperCase()) {
          return sendJson(res, 400, {
            ok: false,
            error: 'That code did not match today’s counter code.',
          });
        }
        const result = applyOneDailyStamp(pass, 'daily-code', `Code ${code}`);
        if (result.error) {
          return sendJson(res, 409, { ok: false, error: result.error });
        }
        db.passes[phone] = result.pass;
        extra = { unlocked: result.unlocked ?? null };
      } else if (action === 'staffStamp') {
        const pin = String(body.pin || '').trim();
        if (pin !== db.staffConfig.pin) {
          return sendJson(res, 401, { ok: false, error: 'Unauthorized PIN.' });
        }
        const phone = normalizePhone(String(body.phone || ''));
        const pass = db.passes[phone];
        if (!pass) {
          return sendJson(res, 404, { ok: false, error: 'Pass not found.' });
        }
        const result = applyOneDailyStamp(
          pass,
          'owner-confirmed',
          String(body.note || 'Counter Verified Visit')
        );
        if (result.error) {
          return sendJson(res, 409, { ok: false, error: result.error });
        }
        db.passes[phone] = result.pass;
        extra = { unlocked: result.unlocked ?? null };
      } else if (action === 'scanGuestQr') {
        const pin = String(body.pin || '').trim();
        if (pin !== db.staffConfig.pin) {
          return sendJson(res, 401, { ok: false, error: 'Unauthorized PIN.' });
        }
        const phone = normalizePhone(String(body.phone || ''));
        const name = String(body.name || '').trim();
        const reqCode = String(body.reqCode || '').trim() || undefined;
        if (phone.length < 10) {
          return sendJson(res, 400, {
            ok: false,
            error: 'Invalid customer QR: missing mobile number.',
          });
        }
        const pass: CustomerPass = db.passes[phone] ?? {
          phone,
          name: name || 'Globe Guest',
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
        const result = applyOneDailyStamp(
          pass,
          'owner-confirmed',
          'Counter QR Scanned',
          reqCode
        );
        if (result.error) {
          // Ensure guest pass is still saved even if today's 1-stamp limit was reached
          db.passes[phone] = pass;
          await writeDb(db);
          return sendJson(res, 409, {
            ok: false,
            error: result.error,
            state: publicSnapshot(db),
            pass,
          });
        }
        db.passes[phone] = result.pass;
        db.stampRequests = db.stampRequests.map((r) =>
          r.phone === phone && r.status === 'pending'
            ? { ...r, status: 'approved', resolvedAt: now }
            : r
        );
        extra = { pass: result.pass, unlocked: result.unlocked ?? null };
      } else if (action === 'redeemReward') {
        const pin = String(body.pin || '').trim();
        if (pin !== db.staffConfig.pin) {
          return sendJson(res, 401, { ok: false, error: 'Unauthorized PIN.' });
        }
        const phone = normalizePhone(String(body.phone || ''));
        const rewardId = String(body.rewardId || '');
        const pass = db.passes[phone];
        if (!pass) {
          return sendJson(res, 404, { ok: false, error: 'Pass not found.' });
        }
        db.passes[phone] = {
          ...pass,
          redemptions: pass.redemptions.map((r) =>
            r.id === rewardId && !r.redeemedAt ? { ...r, redeemedAt: now } : r
          ),
          updatedAt: now,
        };
      } else if (action === 'rotateDailyCode') {
        const pin = String(body.pin || '').trim();
        if (pin !== db.staffConfig.pin) {
          return sendJson(res, 401, { ok: false, error: 'Unauthorized PIN.' });
        }
        const suffix = Math.floor(100 + Math.random() * 900);
        db.staffConfig = { ...db.staffConfig, dailyCode: `GLB${suffix}` };
        extra = { staffConfig: db.staffConfig };
      } else if (action === 'submitReview') {
        const review: GuestReview = {
          id: `rev-${Date.now()}`,
          author: String(body.author || 'BKT Guest').trim() || 'BKT Guest',
          rating: Math.min(5, Math.max(1, Number(body.rating) || 5)),
          tags: Array.isArray(body.tags) ? body.tags.map(String).slice(0, 4) : [],
          message: String(body.message || '').trim(),
          type:
            body.type === 'private-feedback' ? 'private-feedback' : 'public-praise',
          createdAt: now,
          sentToGoogle: Boolean(body.sentToGoogle),
        };
        if (!review.message) {
          return sendJson(res, 400, {
            ok: false,
            error: 'Review message required.',
          });
        }
        db.reviews = [review, ...db.reviews].slice(0, 100);
        extra = { review };
      } else {
        return sendJson(res, 400, { ok: false, error: 'Unknown action.' });
      }

    await writeDb(db);
    return sendJson(res, 200, {
      ok: true,
      message,
      state: publicSnapshot(db),
      ...extra,
    });
  } catch (err) {
    return sendJson(res, 500, {
      ok: false,
      error: err instanceof Error ? err.message : 'Server error',
    });
  }
}
