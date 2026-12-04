import { Timestamp } from 'firebase-admin/firestore';

import type { GraphQLContext } from '../context.js';
import { isPremiumActive } from '../../utils/premium.js';
import { AuthenticationError } from '../../utils/errors.js';
import { startQuizSession } from '../../services/quizService.js';
import { validateStartQuizSessionInput } from '../../validators/quizValidation.js';
import { buildWeakRank, rankByWeakSubjects } from '../../services/recommendationService.js';
import { getContest, getContests, assertContestExists } from '../../services/contestService.js';
import { getPersonalizedContests, type GetContestsFilter } from '../../services/contestService.js';


export async function getContestResolver(_parent: unknown, args: { contestId: string }, context: GraphQLContext) {
  if (!context.user) throw new AuthenticationError();
  return getContest(args.contestId, context.db);
}

export async function getContestsResolver(
  _parent: unknown,
  args: { filter?: GetContestsFilter & { personalized?: boolean } },
  context: GraphQLContext
) {
  if (!context.user) throw new AuthenticationError();

  const { personalized, ...filter } = args.filter ?? {};
  if (!personalized) return getContests(filter, context.db);

  const userDoc = await context.db.collection('users').doc(context.user.uid).get();
  const userData = userDoc.data();
  const focusSubjects: string[] = userData?.contentScope === 'focused' ? (userData?.focusSubjects ?? []) : [];

  const result = (!filter.subject && focusSubjects.length > 0)
    ? await getPersonalizedContests(filter, focusSubjects, context.db)
    : await getContests(filter, context.db);

  if (userData && isPremiumActive(userData)) {
    return { ...result, contests: rankByWeakSubjects(result.contests, buildWeakRank(userData)) };
  }

  return result;
}

export async function getTopPerformersResolver(parent: { contestId: string }, _args: unknown, context: GraphQLContext) {
  if (!context.user) throw new AuthenticationError();

  const snap = await context.db
    .collection('contests')
    .doc(parent.contestId)
    .collection('leaderboard')
    .orderBy('score', 'desc')
    .limit(3)
    .get();

  return snap.docs.map((doc, index) => {
    const data = doc.data();
    return {
      userId: data.userId,
      displayName: data.displayName ?? 'Unknown',
      photoURL: data.photoURL ?? null,
      score: data.score ?? 0,
      rank: index + 1,
      completedAt: (data.completedAt as Timestamp).toDate().toISOString(),
    };
  });
}

export async function joinContestResolver(_parent: unknown, args: { contestId: string }, context: GraphQLContext) {
  if (!context.user) throw new AuthenticationError();

  const { contestType } = await assertContestExists(args.contestId, context.db);
  const quizType = contestType === 'daily' ? 'daily' : 'contest';

  const validated = validateStartQuizSessionInput({
    quizType,
    contestId: args.contestId,
  });

  return startQuizSession(validated, context);
}
