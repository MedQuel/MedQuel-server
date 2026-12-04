import { MIN_ATTEMPTS_FOR_SUBJECT_HIGHLIGHT, computeSubjectPerformance } from './analyticsService.js';


export function weakestSubjects(userData: FirebaseFirestore.DocumentData): string[] {
  return computeSubjectPerformance(userData.stats?.subjectStats ?? {})
    .filter((s) => s.totalAttempted >= MIN_ATTEMPTS_FOR_SUBJECT_HIGHLIGHT)
    .reverse()
    .map((s) => s.subject);
}

export function buildWeakRank(userData: FirebaseFirestore.DocumentData): Map<string, number> {
  return new Map(weakestSubjects(userData).map((subject, index) => [subject, index]));
}

export function rankByWeakSubjects<T extends { subject: string }>(
  items: T[],
  weakRank: Map<string, number>
): T[] {
  if (weakRank.size === 0) return items;

  return items
    .map((item, index) => ({
      item,
      index,
      rank: weakRank.get(item.subject) ?? weakRank.size,
    }))
    .sort((a, b) => a.rank-b.rank || a.index-b.index)
    .map((entry) => entry.item);
}
