export const analyticsTypeDefs = `#graphql
  type SubjectPerformance {
    subject: String!
    accuracy: Float!
    totalAttempted: Int!
    totalCorrect: Int!
  }
  type HeatmapEntry {
    date: String!
    questionsAttempted: Int!
    minutesStudied: Float!
  }
  type RecentAttempt {
    sessionId: ID!
    title: String!
    subject: String!
    quizType: QuizType!
    scorePercent: Float!
    correctCount: Int!
    totalQuestions: Int!
    timeTaken: Int!
    passed: Boolean!
    completedAt: String!
  }

  enum InsightKind { improving declining weak_topic rushing consistency careless }
  type TopicInsight {
    subject: String!
    topic: String!
    attempted: Int!
    correct: Int!
    accuracy: Float!
  }
  type SubjectTrend {
    subject: String!
    attemptedThisWeek: Int!
    accuracyThisWeek: Float!
    accuracyLastWeek: Float
    delta: Float
  }
  type DifficultyStat {
    difficulty: QuizDifficulty!
    attempted: Int!
    correct: Int!
    accuracy: Float!
    avgSecs: Float
  }
  type TimeInsights {
    timedAnswers: Int!
    avgSecsPerQuestion: Float!
    rushedWrong: Int!
    slowAnswers: Int!
  }
  type WeeklySummary {
    weekStart: String!
    questionsAttempted: Int!
    accuracy: Float
    accuracyDelta: Float
    activeDays: Int!
  }
  type InsightHighlight {
    kind: InsightKind!
    subject: String
    topic: String
    value: Float!
  }

  type DeepInsights {
    topicsTracked: Int!
    weakTopics: [TopicInsight!]!
    strongTopics: [TopicInsight!]!
    subjectTrends: [SubjectTrend!]!
    difficultyBreakdown: [DifficultyStat!]!
    timeInsights: TimeInsights
    weeklySummary: WeeklySummary!
    highlights: [InsightHighlight!]!
  }

  type AnalyticsData {
    overallAccuracy: Float!
    avgScore: Float!
    bestSubject: String
    weakSubject: String
    subjectPerformance: [SubjectPerformance!]!
    heatmap: [HeatmapEntry!]!
    recentAttempts: [RecentAttempt!]!
    isLimited: Boolean!
    insights: DeepInsights
  }

  extend type Query {
    getAnalytics: AnalyticsData!
  }
`;
