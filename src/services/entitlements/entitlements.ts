import { buildQuota } from './usageCounters.js';
import { isPremiumActive } from '../../utils/premium.js';
import { PremiumRequiredError } from '../../utils/errors.js';
import type { Entitlements, PremiumFeature, EntitlementConfig } from '../../types/entitlementTypes.js';


export function buildEntitlements(
  input: { isPremium: boolean; usage: unknown },
  config: EntitlementConfig,
  now: Date = new Date()
): Entitlements {
  const { isPremium, usage } = input;

  return {
    isPremium,
    features: {
      premiumQuestionBank: isPremium,
      premiumContests: isPremium,
      aiStudyPlan: isPremium,
      doubleEp: isPremium,
      deepAnalytics: isPremium,
      personalizedRecommendations: isPremium,
      earlyAccess: isPremium,
      prioritySupport: isPremium,
    },
    quizzes: isPremium ? null : buildQuota('quiz', config.freeQuizzesPerDay, usage, now),
    challenges: isPremium ? null : buildQuota('challenge', config.freeChallengesPerWeek, usage, now),
  };
}

export function buildEntitlementsFromUserDoc(
  userData: FirebaseFirestore.DocumentData | undefined,
  config: EntitlementConfig,
  now: Date = new Date()
): Entitlements {
  return buildEntitlements(
    { isPremium: isPremiumActive(userData, now.getTime()), usage: userData?.usage },
    config,
    now
  );
}

export function assertPremium(isPremium: boolean, feature: PremiumFeature, uid: string): void {
  if (isPremium) return;

  console.log(JSON.stringify({
    severity: 'INFO',
    event: 'entitlement_gate',
    kind: 'premium_required',
    feature,
    uid,
  }));
  throw new PremiumRequiredError(feature);
}
