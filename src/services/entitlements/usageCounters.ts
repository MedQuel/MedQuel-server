import { FreeLimitReachedError } from '../../utils/errors.js';
import { toISTDateKey, getISTWeekStartDateKey } from '../../utils/istDate.js';
import type { UsageQuota, StoredCounter, MeteredFeature } from '../../types/entitlementTypes.js';


const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = (5*60 + 30) * 60*1000;

const PERIOD_KIND: Record<MeteredFeature, 'day' | 'week'> = {
  quiz: 'day',
  challenge: 'week',
};

export interface UsageReservation {
  fieldPath: string;
  value: StoredCounter;
}

export function currentPeriodKey(feature: MeteredFeature, now: Date): string {
  return PERIOD_KIND[feature] === 'day'
    ? toISTDateKey(now)
    : getISTWeekStartDateKey(now);
}

export function nextResetAt(feature: MeteredFeature, now: Date): Date {
  const shifted = new Date(now.getTime() + IST_OFFSET_MS);
  const istMidnightMs = Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate()
  );

  const daysAhead = PERIOD_KIND[feature] === 'day' ? 1 : 8-(shifted.getUTCDay() || 7);

  return new Date(istMidnightMs + daysAhead*DAY_MS - IST_OFFSET_MS);
}

export function readCounter(usage: unknown, feature: MeteredFeature, now: Date): number {
  const raw = (usage as Record<string, Partial<StoredCounter> | undefined> | null | undefined)?.[feature];
  if (!raw || raw.period !== currentPeriodKey(feature, now)) return 0;

  return typeof raw.count === 'number' && raw.count > 0
    ? Math.trunc(raw.count)
    : 0;
}

export function buildQuota(feature: MeteredFeature, limit: number, usage: unknown, now: Date): UsageQuota {
  const used = readCounter(usage, feature, now);

  return {
    limit,
    used,
    remaining: Math.max(0, limit-used),
    resetsAt: nextResetAt(feature, now).toISOString(),
  };
}

export function reserveUsage(args: {
  uid: string;
  usage: unknown;
  feature: MeteredFeature;
  limit: number;
  now: Date;
}): UsageReservation {
  const { uid, usage, feature, limit, now } = args;
  const used = readCounter(usage, feature, now);

  if (used >= limit) {
    console.log(JSON.stringify({
      severity: 'INFO',
      event: 'entitlement_gate',
      kind: 'free_limit_reached',
      feature,
      uid,
    }));
    throw new FreeLimitReachedError(feature, limit, nextResetAt(feature, now));
  }

  return {
    fieldPath: `usage.${feature}`,
    value: { period: currentPeriodKey(feature, now), count: used+1 },
  };
}
