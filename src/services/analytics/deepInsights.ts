import { getISTWeekStartDateKey, toISTDateKey } from '../../utils/istDate.js';


const MIN_TOPIC_ATTEMPTS = 3;
const MIN_STRONG_ATTEMPTS = 5;
const MIN_WEEK_ATTEMPTS = 5;
const MIN_TIMED_ANSWERS = 10;
const MASTERY_ACCURACY = 70;
const WEAK_TOPICS_LIMIT = 8;
const STRONG_TOPICS_LIMIT = 5;
const TREND_LIMIT = 6;
const MAX_HIGHLIGHTS = 4;
const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

type Counter = {
  attempted?: number;
  correct?: number;
  secs?: number;
  timed?: number;
};

export interface TopicInsightDTO {
  subject: string;
  topic: string;
  attempted: number;
  correct: number;
  accuracy: number;
}
export interface SubjectTrendDTO {
  subject: string;
  attemptedThisWeek: number;
  accuracyThisWeek: number;
  accuracyLastWeek: number | null;
  delta: number | null;
}
export interface DifficultyStatDTO {
  difficulty: string;
  attempted: number;
  correct: number;
  accuracy: number;
  avgSecs: number | null;
}
export interface TimeInsightsDTO {
  timedAnswers: number;
  avgSecsPerQuestion: number;
  rushedWrong: number;
  slowAnswers: number;
}
export interface WeeklySummaryDTO {
  weekStart: string;
  questionsAttempted: number;
  accuracy: number | null;
  accuracyDelta: number | null;
  activeDays: number;
}
export interface InsightHighlightDTO {
  kind: 'improving' | 'declining' | 'weak_topic' | 'rushing' | 'consistency' | 'careless';
  subject: string | null;
  topic: string | null;
  value: number;
}

export interface DeepInsightsDTO {
  topicsTracked: number;
  weakTopics: TopicInsightDTO[];
  strongTopics: TopicInsightDTO[];
  subjectTrends: SubjectTrendDTO[];
  difficultyBreakdown: DifficultyStatDTO[];
  timeInsights: TimeInsightsDTO | null;
  weeklySummary: WeeklySummaryDTO;
  highlights: InsightHighlightDTO[];
}

const num = (v: unknown): number => typeof v === 'number' && Number.isFinite(v) ? v : 0;
const pct = (correct: number, attempted: number): number => attempted > 0 ? Math.round((correct/attempted)*10000) / 100 : 0;
const round1 = (v: number): number => Math.round(v*10) / 10;

function addDays(dateKey: string, days: number): string {
  return toISTDateKey(new Date(Date.parse(`${dateKey}T00:00:00Z`) + days*86_400_000));
}


export function buildDeepInsights(
  summary: FirebaseFirestore.DocumentData | undefined,
  heatmap: Array<{ date: string; questionsAttempted: number }>,
  now: Date
): DeepInsightsDTO {
  const thisWeekKey = getISTWeekStartDateKey(now);
  const lastWeekKey = addDays(thisWeekKey, -7);

  const allTopics = Object.values(
    (summary?.topics ?? {}) as Record<string, { subject: string; topic: string } & Counter>
  );
  const rated: TopicInsightDTO[] = allTopics
    .filter((t) => num(t.attempted) >= MIN_TOPIC_ATTEMPTS)
    .map((t) => ({
      subject: t.subject,
      topic: t.topic,
      attempted: num(t.attempted),
      correct: num(t.correct),
      accuracy: pct(num(t.correct), num(t.attempted)),
    }));
  const weakTopics = rated
    .filter((t) => t.accuracy < MASTERY_ACCURACY)
    .sort((a, b) => a.accuracy-b.accuracy || b.attempted-a.attempted)
    .slice(0, WEAK_TOPICS_LIMIT);
  const strongTopics = rated
    .filter((t) => t.accuracy >= MASTERY_ACCURACY && t.attempted >= MIN_STRONG_ATTEMPTS)
    .sort((a, b) => b.accuracy-a.accuracy || b.attempted-a.attempted)
    .slice(0, STRONG_TOPICS_LIMIT);

  const weeks = (summary?.weeks ?? {}) as Record<string, Record<string, { subject?: string } & Counter>>;
  const thisWeek = weeks[thisWeekKey] ?? {};
  const lastWeek = weeks[lastWeekKey] ?? {};

  const subjectTrends: SubjectTrendDTO[] = Object.entries(thisWeek)
    .filter(([key, v]) => key !== '_all' && v.subject)
    .map(([key, v]) => {
      const attempted = num(v.attempted);
      const prev = lastWeek[key];
      const prevAttempted = num(prev?.attempted);
      const accuracyThisWeek = pct(num(v.correct), attempted);
      const comparable = attempted >= MIN_WEEK_ATTEMPTS && prevAttempted >= MIN_WEEK_ATTEMPTS;
      const accuracyLastWeek = comparable ? pct(num(prev?.correct), prevAttempted) : null;

      return {
        subject: v.subject!,
        attemptedThisWeek: attempted,
        accuracyThisWeek,
        accuracyLastWeek,
        delta: accuracyLastWeek === null
          ? null
          : round1(accuracyThisWeek - accuracyLastWeek),
      };
    })
    .sort(
      (a, b) => Math.abs(b.delta ?? 0) - Math.abs(a.delta ?? 0) || b.attemptedThisWeek-a.attemptedThisWeek
    )
    .slice(0, TREND_LIMIT);

  const diffDoc = (summary?.difficulty ?? {}) as Record<string, Counter>;
  const difficultyBreakdown: DifficultyStatDTO[] = DIFFICULTIES
    .filter((d) => num(diffDoc[d]?.attempted) > 0)
    .map((d) => ({
      difficulty: d,
      attempted: num(diffDoc[d]!.attempted),
      correct: num(diffDoc[d]!.correct),
      accuracy: pct(num(diffDoc[d]!.correct), num(diffDoc[d]!.attempted)),
      avgSecs: num(diffDoc[d]!.timed) > 0
        ? round1(num(diffDoc[d]!.secs) / num(diffDoc[d]!.timed))
        : null,
    }));

  const time = (summary?.time ?? {}) as {
    answers?: number;
    secs?: number;
    rushedWrong?: number;
    slow?: number;
  };
  const timeInsights: TimeInsightsDTO | null = num(time.answers) >= MIN_TIMED_ANSWERS
    ? {
        timedAnswers: num(time.answers),
        avgSecsPerQuestion: round1(num(time.secs) / num(time.answers)),
        rushedWrong: num(time.rushedWrong),
        slowAnswers: num(time.slow),
      }
    : null;

  const all = thisWeek._all;
  const prevAll = lastWeek._all;
  const weekAttempted = num(all?.attempted);
  const accuracy = weekAttempted > 0 ? pct(num(all?.correct), weekAttempted) : null;
  const comparable = weekAttempted >= MIN_WEEK_ATTEMPTS && num(prevAll?.attempted) >= MIN_WEEK_ATTEMPTS;

  const weeklySummary: WeeklySummaryDTO = {
    weekStart: thisWeekKey,
    questionsAttempted: weekAttempted,
    accuracy,
    accuracyDelta: comparable && accuracy !== null
      ? round1(accuracy - pct(num(prevAll?.correct), num(prevAll?.attempted)))
      : null,
    activeDays: heatmap.filter(
      (h) => h.date >= thisWeekKey && h.questionsAttempted > 0
    ).length,
  };

  const highlights: InsightHighlightDTO[] = [];
  const improving = subjectTrends
    .filter((t) => (t.delta ?? 0) >= 5)
    .sort((a, b) => b.delta! - a.delta!)[0];
  const declining = subjectTrends
    .filter((t) => (t.delta ?? 0) <= -5)
    .sort((a, b) => a.delta! - b.delta!)[0];

  if (improving) {
    highlights.push({
      kind: 'improving',
      subject: improving.subject,
      topic: null,
      value: improving.delta!,
    });
  }
  if (declining) {
    highlights.push({
      kind: 'declining',
      subject: declining.subject,
      topic: null,
      value: declining.delta!,
    });
  }

  const weakest = weakTopics.find((t) => t.attempted >= MIN_WEEK_ATTEMPTS);
  if (weakest) {
    highlights.push({
      kind: 'weak_topic',
      subject: weakest.subject,
      topic: weakest.topic,
      value: weakest.accuracy,
    });
  }

  const easyRow = difficultyBreakdown.find((r) => r.difficulty === 'easy');
  const harderRow = [...difficultyBreakdown]
    .reverse()
    .find((r) => r.difficulty !== 'easy' && r.attempted >= 10 && easyRow && r.accuracy-easyRow.accuracy >= 10);
  if (easyRow && easyRow.attempted >= 10 && harderRow) {
    highlights.push({
      kind: 'careless',
      subject: null,
      topic: null,
      value: round1(harderRow.accuracy - easyRow.accuracy),
    });
  }

  if (timeInsights && timeInsights.rushedWrong >= 5) {
    highlights.push({
      kind: 'rushing',
      subject: null,
      topic: null,
      value: timeInsights.rushedWrong,
    });
  }
  if (weeklySummary.activeDays >= 5) {
    highlights.push({
      kind: 'consistency',
      subject: null,
      topic: null,
      value: weeklySummary.activeDays,
    });
  }

  return {
    topicsTracked: allTopics.length,
    weakTopics,
    strongTopics,
    subjectTrends,
    difficultyBreakdown,
    timeInsights,
    weeklySummary,
    highlights: highlights.slice(0, MAX_HIGHLIGHTS),
  };
}
