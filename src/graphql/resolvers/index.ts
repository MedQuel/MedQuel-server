import { getHomeDataResolver } from './home.js';
import { getAnalyticsResolver } from './analytics.js';
import { getLeaderboardResolver } from './leaderboard.js';
import { getAchievementsResolver } from './achievements.js';
import { completeOnboardingResolver } from './onboarding.js';
import { deleteMyAccountResolver } from './accountDeletion.js';
import { getContestsResolver, getContestResolver } from './contest.js';
import { getChallengeResolver, getChallengesResolver } from './challenge.js';
import { getTopPerformersResolver, joinContestResolver } from './contest.js';
import { initiatePaymentResolver, verifyPaymentResolver } from './payment.js';
import { updateNotifPrefsResolver, updateQuizPrefsResolver } from './user.js';
import { getTopicsForSubjectResolver, getQuizSessionResolver } from './quiz.js';
import { startQuizSessionResolver, submitQuizSessionResolver } from './quiz.js';
import { createChallengeResolver, respondChallengeResolver } from './challenge.js';
import { removeFriendResolver, getPendingFriendRequestsResolver } from './friends.js';
import { sendFriendRequestResolver, respondFriendRequestResolver } from './friends.js';
import { initiatePlayPurchaseResolver, verifyPlayPurchaseResolver } from './payment.js';
import { meResolver, updateProfileResolver, userEntitlementsResolver } from './user.js';
import { registerDeviceTokenResolver, unregisterDeviceTokenResolver } from './notification.js';
import { getUserProfileResolver, searchUsersResolver, getFriendsResolver } from './friends.js';
import { getNotificationsResolver, getUnreadNotificationCountResolver } from './notification.js';
import { getPendingPremiumRewardResolver, acknowledgePremiumRewardResolver } from './payment.js';
import { markNotificationReadResolver, markAllNotificationsReadResolver } from './notification.js';
import { getPlansResolver, getPaymentStatusResolver, getPremiumStatusResolver } from './payment.js';
import { getStudyPlanResolver, generateStudyPlanResolver, markStudySessionCompleteResolver } from './studyPlan.js';


export const resolvers = {
  Query: {
    me: meResolver,
    getPlans: getPlansResolver,
    getPremiumStatus: getPremiumStatusResolver,
    getPaymentStatus: getPaymentStatusResolver,
    getPendingPremiumReward: getPendingPremiumRewardResolver,
    getHomeData: getHomeDataResolver,
    getTopicsForSubject: getTopicsForSubjectResolver,
    getFriends: getFriendsResolver,
    getUserProfile: getUserProfileResolver,
    searchUsers: searchUsersResolver,
    getPendingFriendRequests: getPendingFriendRequestsResolver,
    getQuizSession: getQuizSessionResolver,
    getContests: getContestsResolver,
    getContest: getContestResolver,
    getChallenge: getChallengeResolver,
    getChallenges: getChallengesResolver,
    getLeaderboard: getLeaderboardResolver,
    getAnalytics: getAnalyticsResolver,
    getAchievements: getAchievementsResolver,
    getStudyPlan: getStudyPlanResolver,
    getNotifications: getNotificationsResolver,
    getUnreadNotificationCount: getUnreadNotificationCountResolver,
  },
  Mutation: {
    completeOnboarding: completeOnboardingResolver,
    deleteMyAccount: deleteMyAccountResolver,
    initiatePayment: initiatePaymentResolver,
    verifyPayment: verifyPaymentResolver,
    initiatePlayPurchase: initiatePlayPurchaseResolver,
    verifyPlayPurchase: verifyPlayPurchaseResolver,
    acknowledgePremiumReward: acknowledgePremiumRewardResolver,
    updateProfile: updateProfileResolver,
    updateQuizPrefs: updateQuizPrefsResolver,
    updateNotifPrefs: updateNotifPrefsResolver,
    sendFriendRequest: sendFriendRequestResolver,
    respondFriendRequest: respondFriendRequestResolver,
    removeFriend: removeFriendResolver,
    joinContest: joinContestResolver,
    startQuizSession: startQuizSessionResolver,
    submitQuizSession: submitQuizSessionResolver,
    createChallenge: createChallengeResolver,
    respondChallenge: respondChallengeResolver,
    generateStudyPlan: generateStudyPlanResolver,
    markStudySessionComplete: markStudySessionCompleteResolver,
    markNotificationRead: markNotificationReadResolver,
    markAllNotificationsRead: markAllNotificationsReadResolver,
    registerDeviceToken: registerDeviceTokenResolver,
    unregisterDeviceToken: unregisterDeviceTokenResolver,
  },
  User: {
    entitlements: userEntitlementsResolver,
  },
  Contest: {
    topPerformers: getTopPerformersResolver,
  }
};
