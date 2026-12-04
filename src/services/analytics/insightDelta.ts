import type { QuestionGradeResult } from '../gradingService.js';
import type { ValidatedAnswer } from '../../validators/quizValidation.js';


const SLOW_SECS = 90;
const RUSHED_SECS = 8;

export interface InsightDelta {
  topics: Array<{ topic: string; attempted: number; correct: number }>;
  difficulty: Record<string, { attempted: number; correct: number; timed: number; secs: number }>;
  timed: { answers: number; secs: number; rushedWrong: number; slow: number };
}

export function buildInsightDelta(
  questionMeta: Record<string, { t: string; d: string }> | undefined,
  results: QuestionGradeResult[],
  answers: ValidatedAnswer[]
): InsightDelta | null {
  if (!questionMeta) return null;

  const timeById = new Map(answers.map((a) => [a.questionId, a.timeSpentSecs]));
  const topics = new Map<string, { topic: string; attempted: number; correct: number }>();
  const difficulty: InsightDelta['difficulty'] = {};
  const timed = { answers: 0, secs: 0, rushedWrong: 0, slow: 0 };

  for (const r of results) {
    if (r.selectedOption === null) continue;
    const meta = questionMeta[r.questionId];
    if (!meta) continue;

    const t = topics.get(meta.t) ?? { topic: meta.t, attempted: 0, correct: 0 };
    t.attempted += 1;
    if (r.isCorrect) t.correct += 1;
    topics.set(meta.t, t);

    const d = (difficulty[meta.d] ??= { attempted: 0, correct: 0, timed: 0, secs: 0 });
    d.attempted += 1;
    if (r.isCorrect) d.correct += 1;

    const secs = timeById.get(r.questionId);
    if (typeof secs === 'number') {
      d.timed += 1;
      d.secs += secs;
      timed.answers += 1;
      timed.secs += secs;
      if (!r.isCorrect && secs < RUSHED_SECS) timed.rushedWrong += 1;
      if (secs >= SLOW_SECS) timed.slow += 1;
    }
  }

  if (topics.size === 0) return null;
  return { topics: [...topics.values()], difficulty, timed };
}
