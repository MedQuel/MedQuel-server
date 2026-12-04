export type PremiumFeature =
  | 'premium_question_bank'
  | 'premium_contest'
  | 'ai_study_plan'
  | 'deep_analytics'
  | 'personalized_recommendations'
  | 'early_access';

export type MeteredFeature = 'quiz' | 'challenge';

export interface EntitlementConfig {
  freeQuizzesPerDay: number;
  freeChallengesPerWeek: number;
  premiumEpMultiplier: number;
}

export interface StoredCounter {
  period: string;
  count: number;
}
export interface UsageQuota {
  limit: number;
  used: number;
  remaining: number;
  resetsAt: string;
}

export interface EntitlementFeatures {
  premiumQuestionBank: boolean;
  premiumContests: boolean;
  aiStudyPlan: boolean;
  doubleEp: boolean;
  deepAnalytics: boolean;
  personalizedRecommendations: boolean;
  earlyAccess: boolean;
  prioritySupport: boolean;
}

export interface Entitlements {
  isPremium: boolean;
  features: EntitlementFeatures;
  quizzes: UsageQuota | null;
  challenges: UsageQuota | null;
}
