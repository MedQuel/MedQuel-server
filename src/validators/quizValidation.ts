import { GraphQLError } from 'graphql';
import { MAX_QUESTION_COUNT } from '../utils/limits.js';
import { VALID_SPECIALTIES } from './onboardingValidation.js';


const MIN_QUESTION_COUNT = 2;
const MAX_SUBJECT_LENGTH = 60;
const MAX_TOPIC_LENGTH = 80;
const MIN_TIME_LIMIT_SECS = 60;
const MAX_TIME_LIMIT_SECS = 3600;

export const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type ValidDifficulty = (typeof VALID_DIFFICULTIES)[number];

export const CONTEST_QUIZ_TYPES = ['contest', 'daily'] as const;
export const PRACTICE_QUIZ_TYPES = ['practice', 'subject'] as const;
export const CHALLENGE_QUIZ_TYPES = ['challenge'] as const;
export const VALID_QUIZ_TYPES = [
  ...CONTEST_QUIZ_TYPES,
  ...PRACTICE_QUIZ_TYPES,
  ...CHALLENGE_QUIZ_TYPES,
] as const;
export type ValidQuizType = (typeof VALID_QUIZ_TYPES)[number];

export interface StartQuizSessionInput {
  subject?: string | null;
  difficulty?: string | null;
  questionCount?: number | null;
  topic?: string | null;
  timeLimitSecs?: number | null;
  quizType: string;
  contestId?: string | null;
  challengeId?: string | null;
}
export type ValidatedStartQuizSession = {
  mode: 'contest';
  quizType: 'contest' | 'daily';
  contestId: string;
} | {
  mode: 'challenge';
  quizType: 'challenge';
  challengeId: string;
} | {
  mode: 'practice';
  quizType: 'practice' | 'subject';
  subject: string;
  difficulty: ValidDifficulty;
  questionCount: number;
  topic: string | null;
  timeLimitSecs: number | null;
};

function badInput(message: string): never {
  throw new GraphQLError(message, { extensions: { code: 'BAD_USER_INPUT' } });
}


export function validateStartQuizSessionInput(input: StartQuizSessionInput): ValidatedStartQuizSession {
  const quizType = input.quizType?.toLowerCase();
  if (!VALID_QUIZ_TYPES.includes(quizType as ValidQuizType)) {
    badInput(`quizType must be one of ${VALID_QUIZ_TYPES.join('/')}, got "${input.quizType}".`);
  }

  const isContestMode = (CONTEST_QUIZ_TYPES as readonly string[]).includes(quizType);
  const isChallengeMode = (CHALLENGE_QUIZ_TYPES as readonly string[]).includes(quizType);

  if (isChallengeMode) {
    const challengeId = input.challengeId?.trim();
    if (!challengeId) badInput('challengeId is required when quizType is "challenge".');

    if (input.subject || input.difficulty || input.questionCount || input.topic || input.timeLimitSecs || input.contestId) {
      badInput('subject/difficulty/questionCount/topic/timeLimitSecs/contestId must not be sent when quizType is "challenge", these are determined by the challenge.');
    }

    return {
      mode: 'challenge',
      quizType: 'challenge',
      challengeId: challengeId!,
    };
  }

  if (isContestMode) {
    const contestId = input.contestId?.trim();
    if (!contestId) badInput(`contestId is required when quizType is "${quizType}".`);

    if (input.subject || input.difficulty || input.questionCount || input.topic || input.timeLimitSecs || input.challengeId) {
      badInput('subject/difficulty/questionCount/topic/timeLimitSecs/challengeId must not be sent when quizType is "contest" or "daily", these are determined by the contest.');
    }

    return {
      mode: 'contest',
      quizType: quizType as 'contest' | 'daily',
      contestId: contestId!,
    };
  }

  if (input.contestId) {
    badInput('contestId must not be provided unless quizType is "contest" or "daily".');
  }
  if (input.challengeId) {
    badInput('challengeId must not be provided unless quizType is "challenge".');
  }

  const subject = input.subject?.trim();
  if (!subject) badInput('subject is required.');
  if (subject!.length > MAX_SUBJECT_LENGTH) badInput('subject is too long.');
  if (!VALID_SPECIALTIES.includes(subject as never)) badInput(`Unknown subject "${subject}".`);

  const difficulty = input.difficulty?.toLowerCase();
  if (!VALID_DIFFICULTIES.includes(difficulty as ValidDifficulty)) {
    badInput(`difficulty must be one of easy/medium/hard, got "${input.difficulty}".`);
  }

  const questionCount = Math.trunc(input.questionCount ?? NaN);
  if (!Number.isFinite(questionCount) || questionCount < MIN_QUESTION_COUNT || questionCount > MAX_QUESTION_COUNT) {
    badInput(`questionCount must be between ${MIN_QUESTION_COUNT} and ${MAX_QUESTION_COUNT}, got "${input.questionCount}".`);
  }

  let topic: string | null = null;
  if (input.topic !== undefined && input.topic !== null) {
    const trimmedTopic = input.topic.trim();
    if (trimmedTopic.length > 0) {
      if (trimmedTopic.length > MAX_TOPIC_LENGTH) badInput('topic is too long.');
      topic = trimmedTopic;
    }
  }

  let timeLimitSecs: number | null = null;
  if (input.timeLimitSecs !== undefined && input.timeLimitSecs !== null) {
    const parsed = Math.trunc(input.timeLimitSecs);
    if (!Number.isFinite(parsed) || parsed < MIN_TIME_LIMIT_SECS || parsed > MAX_TIME_LIMIT_SECS) {
      badInput(`timeLimitSecs must be between ${MIN_TIME_LIMIT_SECS} and ${MAX_TIME_LIMIT_SECS} (1 min-1 hrs), got "${input.timeLimitSecs}".`);
    }
    timeLimitSecs = parsed;
  }

  return {
    mode: 'practice',
    quizType: quizType as 'practice' | 'subject',
    subject: subject!,
    topic,
    difficulty: difficulty as ValidDifficulty,
    questionCount,
    timeLimitSecs,
  };
}

export function validateGetTopicsForSubjectInput(subject: string): string {
  const trimmed = subject?.trim();
  if (!trimmed) badInput('subject is required.');
  if (trimmed!.length > MAX_SUBJECT_LENGTH) badInput('subject is too long.');
  if (!VALID_SPECIALTIES.includes(trimmed as never)) badInput(`Unknown subject "${trimmed}".`);

  return trimmed!;
}


const VALID_OPTIONS = ['A', 'B', 'C', 'D'];
export interface QuizAnswerInput {
  questionId: string;
  selectedOption?: string | null;
  timeSpentSecs?: number | null;
}
export interface SubmitQuizSessionInput {
  sessionId: string;
  answers: QuizAnswerInput[];
}
export interface ValidatedAnswer {
  questionId: string;
  selectedOption: 'A' | 'B' | 'C' | 'D' | null;
  timeSpentSecs: number | null;
}
export interface ValidatedSubmitQuizSession {
  sessionId: string;
  answers: ValidatedAnswer[];
}

export function validateSubmitQuizSessionInput(input: SubmitQuizSessionInput): ValidatedSubmitQuizSession {
  const sessionId = input.sessionId?.trim();
  if (!sessionId) {
    throw new GraphQLError('sessionId is required.', {
      extensions: { code: 'BAD_USER_INPUT' },
    });
  }

  if (!Array.isArray(input.answers) || input.answers.length === 0) {
    throw new GraphQLError('answers must be a non-empty array.', {
      extensions: { code: 'BAD_USER_INPUT' },
    });
  }

  const seenQuestionIds = new Set<string>();
  const answers: ValidatedAnswer[] = input.answers.map((answer, i) => {
    const questionId = answer.questionId?.trim();
    if (!questionId) {
      throw new GraphQLError(`answers[${i}].questionId is required.`, {
        extensions: { code: 'BAD_USER_INPUT' },
      });
    }
    if (seenQuestionIds.has(questionId)) {
      throw new GraphQLError(`answers[${i}].questionId "${questionId}" is duplicated.`, {
        extensions: { code: 'BAD_USER_INPUT' },
      });
    }
    seenQuestionIds.add(questionId);

    let selectedOption: 'A' | 'B' | 'C' | 'D' | null = null;
    if (answer.selectedOption !== undefined && answer.selectedOption !== null) {
      const normalized = answer.selectedOption.trim().toUpperCase();
      if (normalized !== '') {
        if (!VALID_OPTIONS.includes(normalized)) {
          throw new GraphQLError(`answers[${i}].selectedOption must be one of A/B/C/D, got "${answer.selectedOption}".`, {
            extensions: { code: 'BAD_USER_INPUT' },
          });
        }
        selectedOption = normalized as 'A' | 'B' | 'C' | 'D';
      }
    }

    const rawTime = answer.timeSpentSecs;
    const timeSpentSecs = typeof rawTime === 'number' && Number.isFinite(rawTime)
      ? Math.min(Math.max(Math.round(rawTime), 0), 600)
      : null;

    return { questionId, selectedOption, timeSpentSecs };
  });

  return { sessionId, answers };
}
