import type { Firestore } from 'firebase-admin/firestore';

import type { EntitlementConfig } from '../../types/entitlementTypes.js';


const CONFIG_CACHE_TTL_MS = 10 * 60*1000;
const ERROR_RETRY_MS = 30*1000;
const MAX_LIMIT = 1000;
const MAX_EP_MULTIPLIER = 5;

export const DEFAULT_ENTITLEMENT_CONFIG: EntitlementConfig = {
  freeQuizzesPerDay: 5,
  freeChallengesPerWeek: 5,
  premiumEpMultiplier: 2,
};

let cached: { config: EntitlementConfig; expiresAt: number } | null = null;
let inFlight: Promise<EntitlementConfig> | null = null;

function sanitizeLimit(raw: unknown, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 0 || raw > MAX_LIMIT) {
    return fallback;
  }

  return raw;
}

function sanitizeMultiplier(raw: unknown, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 1 || raw > MAX_EP_MULTIPLIER) {
    return fallback;
  }

  return raw;
}

export async function getEntitlementConfig(db: Firestore): Promise<EntitlementConfig> {
  if (cached && cached.expiresAt > Date.now()) return cached.config;
  if (inFlight) return inFlight;

  inFlight = (async (): Promise<EntitlementConfig> => {
    try {
      const snap = await db.collection('appConfig').doc('entitlements').get();
      const data = snap.data() ?? {};

      const config: EntitlementConfig = {
        freeQuizzesPerDay: sanitizeLimit(
          data.freeQuizzesPerDay,
          DEFAULT_ENTITLEMENT_CONFIG.freeQuizzesPerDay
        ),
        freeChallengesPerWeek: sanitizeLimit(
          data.freeChallengesPerWeek,
          DEFAULT_ENTITLEMENT_CONFIG.freeChallengesPerWeek
        ),
        premiumEpMultiplier: sanitizeMultiplier(
          data.premiumEpMultiplier,
          DEFAULT_ENTITLEMENT_CONFIG.premiumEpMultiplier
        ),
      };
      cached = { config, expiresAt: Date.now()+CONFIG_CACHE_TTL_MS };

      return config;
    } catch (err) {
      console.error('[entitlements] Failed to load appConfig/entitlements, using stale/default limits:', err);

      const fallback = cached?.config ?? DEFAULT_ENTITLEMENT_CONFIG;
      cached = { config: fallback, expiresAt: Date.now()+ERROR_RETRY_MS };

      return fallback;
    }
  })().finally(() => {
    inFlight = null;
  });

  return inFlight;
}
