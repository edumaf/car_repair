// Free-tier limits, enforced on the server (CLAUDE.md §9, §10). Pure TS so it can be unit-tested with fakes;
// the Postgres store and the RevenueCat check are wired in `quotaRuntime.ts`.
//
// Free, every calendar month (owner, 2026-12-24): 10 AI photo checks (one car) and 10 VIN photos. Listing screenshots: Premium.
// Premium: fair-use ceilings (60 photo checks / day, 30 listing screenshots / day) stop scripts or shared accounts
// from running up AI costs. Vehicle reports are free and unlimited (cached, no AI).
//
// A paying user must never be blocked by an outage: if the database can't be reached, Premium requests are allowed and the
// problem is logged. Free AI checks wait instead ('busy'): uncounted, they'd have no limit at all.
// If RevenueCat doesn't say who has paid, everybody gets Premium's limits, but under the ceiling of the free checks: asking
// it too often makes it refuse (HTTP 429), and that must not switch the ceiling off.

export type Check = 'photo_checks' | 'vin_reads' | 'listing_checks';
export const FREE_PER_MONTH: Record<Check, number> = { photo_checks: 10, vin_reads: 10, listing_checks: 0 };
export const PREMIUM_PER_DAY: Record<Check, number> = { photo_checks: 60, vin_reads: 60, listing_checks: 30 };
/** All free users together: a ceiling for the bill if someone makes accounts by the thousand (secret FREE_AI_CHECKS_PER_DAY). */
export const FREE_AI_CHECKS_PER_DAY = 1000;

/** The secret as a number. 0 switches the free AI checks off; anything that isn't a number leaves the default. */
export function freeCeiling(secret: string | undefined): number {
  const s = secret?.trim();
  return s && /^\d+$/.test(s) ? Number(s) : FREE_AI_CHECKS_PER_DAY;
}

/** 'ok': counted. 'limit': this user is at the limit. 'busy': all free users together are. */
export type Counted = 'ok' | 'limit' | 'busy';

export type QuotaStore = {
  /** `day`: the user's calendar day; the free counters are kept for its month. `unsure`: maybe Premium, RevenueCat didn't say. */
  consume(userId: string, day: string, check: Check, premium: boolean, unsure?: boolean): Promise<Counted>;
  refund(userId: string, day: string, check: Check, premium: boolean): Promise<void>;
  /** `freePhotoChecks`: used this month. */
  status(userId: string, day: string): Promise<{ photoChecksToday: number; freePhotoChecks: number; listingChecksToday: number }>;
  /** Deletes every server row for the user and the anonymous account itself. */
  deleteUser(userId: string): Promise<void>;
};

export type PremiumInfo = { active: boolean; /** End of the user's 30-day pass(es), epoch ms. */ passExpiresAt: number | null };
/** The user's Premium state, or null when it couldn't be checked (treated as Premium so payers are never blocked). */
export type PremiumCheck = (userId: string) => Promise<PremiumInfo | null>;

export type Gate =
  | { allowed: false; reason: 'paywall' | 'daily_limit' | 'monthly_limit' | 'busy' }
  | { allowed: true; refund: () => Promise<void> };

export type QuotaStatus = {
  premium: boolean;
  pass_expires_at: number | null;
  day: string;
  free_photo_checks_used: number;
  free_photo_checks_limit: number;
  photo_checks_today: number;
};

export type Quota = {
  beginPhotoCheck(userId: string, day: string): Promise<Gate>;
  beginListingCheck(userId: string, day: string): Promise<Gate>;
  beginVinRead(userId: string, day: string): Promise<Gate>;
  status(userId: string, day: string): Promise<QuotaStatus>;
  deleteData(userId: string): Promise<void>;
};

const noop = () => Promise.resolve();
const allowed = (): Gate => ({ allowed: true, refund: noop });

/** For handler tests: everything allowed, nothing counted. */
export const allowAllQuota: Quota = {
  beginPhotoCheck: () => Promise.resolve(allowed()),
  beginListingCheck: () => Promise.resolve(allowed()),
  beginVinRead: () => Promise.resolve(allowed()),
  status: (_u, day) =>
    Promise.resolve({
      premium: false,
      pass_expires_at: null,
      day,
      free_photo_checks_used: 0,
      free_photo_checks_limit: FREE_PER_MONTH.photo_checks,
      photo_checks_today: 0,
    }),
  deleteData: noop,
};

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** The app sends its local calendar day; anything more than a day away from the server's UTC date is ignored. */
export function resolveDay(localDay: unknown, now: Date): string {
  const utc = now.toISOString().slice(0, 10);
  if (typeof localDay !== 'string' || !DAY_RE.test(localDay)) return utc;
  const diff = Math.abs(Date.parse(`${localDay}T00:00:00Z`) - Date.parse(`${utc}T00:00:00Z`));
  return Number.isFinite(diff) && diff <= 86_400_000 ? localDay : utc;
}

export function makeQuota(opts: {
  store: QuotaStore;
  isPremium: PremiumCheck;
  testUserIds?: ReadonlySet<string>;
  log: (fields: Record<string, unknown>) => void;
}): Quota {
  const { store, log } = opts;
  const info = async (userId: string): Promise<PremiumInfo & { unknown?: boolean }> => {
    if (opts.testUserIds?.has(userId)) return { active: true, passExpiresAt: null };
    const p = await opts.isPremium(userId);
    if (p === null) log({ quota: 'premium_check_failed' });
    return p ?? { active: true, passExpiresAt: null, unknown: true };
  };
  const failed = (op: string, e: unknown) => log({ quota: 'store_failed', op, detail: String(e).slice(0, 200) });
  const whenDown = (op: string, e: unknown, isPremium: boolean): Gate => {
    failed(op, e);
    return isPremium ? allowed() : { allowed: false, reason: 'busy' };
  };

  /** `atLimit`: what a free user who has used up the month is told. */
  const begin = async (
    userId: string,
    day: string,
    check: Check,
    { active: isPremium, unknown: unsure = false }: PremiumInfo & { unknown?: boolean },
    atLimit: 'paywall' | 'monthly_limit',
  ): Promise<Gate> => {
    try {
      const counted = await store.consume(userId, day, check, isPremium, unsure);
      if (counted === 'ok')
        return { allowed: true, refund: () => store.refund(userId, day, check, isPremium).catch((e) => failed(`refund_${check}`, e)) };
      return { allowed: false, reason: counted === 'busy' ? 'busy' : isPremium ? 'daily_limit' : atLimit };
    } catch (e) {
      return whenDown(`consume_${check}`, e, isPremium && !unsure);
    }
  };

  return {
    beginPhotoCheck: async (userId, day) => begin(userId, day, 'photo_checks', await info(userId), 'paywall'),

    async beginListingCheck(userId, day) {
      const p = await info(userId);
      return p.active ? begin(userId, day, 'listing_checks', p, 'paywall') : { allowed: false, reason: 'paywall' };
    },

    // Typing or scanning the VIN is always free, so the end of the free photos isn't a paywall.
    beginVinRead: async (userId, day) => begin(userId, day, 'vin_reads', await info(userId), 'monthly_limit'),

    async status(userId, day) {
      const p = await info(userId);
      let s = { photoChecksToday: 0, freePhotoChecks: 0, listingChecksToday: 0 };
      try {
        s = await store.status(userId, day);
      } catch (e) {
        failed('status', e);
      }
      return {
        // An unknown state is reported as not Premium: the app keeps its own (RevenueCat SDK) view.
        premium: p.active && !p.unknown,
        pass_expires_at: p.passExpiresAt,
        day,
        free_photo_checks_used: s.freePhotoChecks,
        free_photo_checks_limit: FREE_PER_MONTH.photo_checks,
        photo_checks_today: s.photoChecksToday,
      };
    },

    deleteData: (userId) => store.deleteUser(userId),
  };
}
