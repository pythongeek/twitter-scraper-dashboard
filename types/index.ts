export interface Tweet {
  author: string;
  text: string;
  time: string;
  likes: number;
  retweets: number;
  url: string;
  sources: string[];
  sentiment: Sentiment;
  escalate?: boolean;
  escalationReason?: string;
  matchedKeywords?: string[];
  collectedAt: string;
}

export interface Sentiment {
  score: number;
  comparative: number;
  label: 'positive' | 'negative' | 'neutral';
  positiveWords: string[];
  negativeWords: string[];
}

export interface KeywordTrend {
  keyword: string;
  currentHour: number;
  previousHour: number;
  multiplier: number | string;
}

export interface TrendTopic {
  hashtag: string;
  count: number;
  instance: string;
}

export interface SentimentSummary {
  avg: number;
  positive: number;
  negative: number;
  neutral: number;
}

export interface Manifest {
  lastRun: string;
  newTweetsCollected: number;
  totalInArchive: number;
  trending: KeywordTrend[];
  escalations: Escalation[];
  trendingTopics: TrendTopic[];
  sentimentSummary: SentimentSummary;
}

export interface Escalation {
  keyword: string;
  velocity: number;
  multiplier: number;
}

export interface AccountConfig {
  accounts: string[];
  keywords: string[];
  trending: {
    enabled: boolean;
    checkIntervalMinutes: number;
    escalationThreshold: number;
  };
  sentiment: { enabled: boolean; analyzeOnCollect: boolean };
  apify: {
    useApify: boolean;
    apifyTokenEnvVar: string;
    maxResultsPerRun: number;
    maxTweetAgeHours: number;
  };
  nitter: { fallbackInstances: string[] };
}

export type TabId = 'dashboard' | 'tweets' | 'trends' | 'sentiment' | 'accounts' | 'settings';