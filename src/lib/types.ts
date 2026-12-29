export type CountryCode =
  | "US"
  | "GB"
  | "CA"
  | "AU"
  | "DE"
  | "FR"
  | "ES"
  | "JP"
  | "KR";

export type DurationTier =
  | "all"
  | "shorts"
  | "short_form"
  | "midroll"
  | "documentary";

export type PublishedWindow = "24h" | "7d" | "30d" | "90d" | "180d" | "365d";

export interface MarketConfig {
  code: CountryCode;
  name: string;
  flag: string;
  languageCode: string;
  languageName: string;
  tierLabel: string;
  rpmMultiplier: number;
  curiosityModifiers: string[];
  questionPrefixes: string[];
}

export interface NichePreset {
  id: string;
  name: string;
  viLabel: string;
  baseRpmRange: [number, number];
  defaultDuration: DurationTier;
  facelessFormat: string;
  demonetizationRisk: "low" | "medium" | "high";
  riskNoteVi: string;
  seedsByLanguage: Record<string, string[]>;
  keywordsForDetection: string[];
}

export interface OutlierVideoResult {
  videoId: string;
  title: string;
  description: string;
  tags: string[];
  thumbnailUrl: string;
  publishedAt: string;
  durationSeconds: number;
  durationFormatted: string;
  durationTier: Exclude<DurationTier, "all">;
  views: number;
  likes: number;
  comments: number;
  channelId: string;
  channelTitle: string;
  channelThumbnailUrl: string;
  channelPublishedAt: string;
  channelAgeMonths: number;
  subscribers: number;
  channelTotalVideos: number;
  channelTotalViews: number;
  outlierMultiplier: number; // views / subscribers
  outlierScore: number; // 0-100 composite rank
  viewsPerDay: number;
  viewsPerHour: number;
  detectedNicheId: string;
  detectedNicheVi: string;
  estimatedRpm: number;
  estimatedRevenue: number;
  demonetizationRisk: "low" | "medium" | "high";
  country: CountryCode;
  isMockFallback?: boolean;
}

export interface KeywordSuggestionItem {
  keyword: string;
  sourceType: "seed" | "curiosity_hook" | "question" | "alphabet" | "trends";
  modifierUsed?: string;
  autocompleteRank: number;
  curiosityScore: number; // 0-100 free heuristic score
  wordCount: number;
  estimatedNicheVi: string;
  estimatedRpm: number;
  // Populated after Stage 2 Deep SEO Scan:
  deepScanned?: boolean;
  seoOpportunityScore?: number; // 0-100
  demandScore?: number; // 0-100
  competitionScore?: number; // 0-100 (higher = easier for small channels / survival score)
  avgViewsPerDay?: number;
  medianViews?: number;
  smallChannelRatio?: number; // 0-1 (% channels < 25k subs in top results)
  outlierCountInTop?: number;
  avgSubscribersInTop?: number;
  exactTitleMatchRatio?: number;
  verdict?: "goldmine" | "good" | "competitive" | "saturated";
  topOutlierSample?: OutlierVideoResult[];
}

export interface TrendBreakoutItem {
  id: string;
  title: string;
  approxTraffic: string;
  trafficNumeric: number;
  publishedAt: string;
  country: CountryCode;
  newsHeadline?: string;
  newsSource?: string;
  relatedQueries: string[];
  suggestedFacelessAngles: string[];
  estimatedNicheVi: string;
  estimatedRpm: number;
}

export interface TranscriptSegment {
  startSeconds: number;
  durationSeconds: number;
  text: string;
}

export interface AIStudioAnalysis {
  viSummaryAndCulture: string;
  whyItWentViralVi: string;
  facelessFeasibilityScore: number; // 1-10
  recommendedFacelessFormatVi: string;
  openingHook30sAnalysisVi: string;
  scriptOutlineVi: string[];
  thumbnailFormulaVi: {
    visualPattern: string;
    colorAndContrast: string;
    emotionTrigger: string;
  };
  demonetizationRiskLevel: "low" | "medium" | "high";
  demonetizationWarningVi: string;
  replicatedIdeas: Array<{
    targetLangTitle: string;
    viTitleTranslation: string;
    thumbnailTextTargetLang: string;
    thumbnailConceptVi: string;
  }>;
  generatedBy: "ai" | "heuristic";
  modelUsed?: string;
}

export interface YouTubeApiKeyRecord {
  id: number;
  label: string;
  maskedKey: string;
  quotaUsedToday: number;
  dailyLimit: number;
  quotaDatePt: string;
  status: "active" | "exhausted" | "invalid";
  lastError: string | null;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface AISettingsRecord {
  provider: "gemini" | "openai" | "compatible";
  hasApiKey: boolean;
  maskedKey: string;
  baseUrl: string;
  model: string;
  updatedAt: string | null;
}

export interface ProjectRecord {
  id: number;
  name: string;
  niche: string;
  targetCountry: CountryCode;
  color: string;
  description: string;
  itemCount?: number;
  createdAt: string;
}

export type KanbanStatus = "idea" | "scripting" | "published";

export interface SavedItemRecord {
  id: number;
  projectId: number;
  projectName?: string;
  itemType: "outlier_video" | "keyword";
  titleOrKeyword: string;
  videoId: string | null;
  channelId: string | null;
  channelTitle: string | null;
  thumbnailUrl: string | null;
  country: CountryCode;
  outlierScore: number | null;
  seoScore: number | null;
  views: number | null;
  subscribers: number | null;
  vpd: number | null;
  estimatedRpm: number | null;
  durationSeconds: number | null;
  status: KanbanStatus;
  notes: string;
  aiAnalysis: AIStudioAnalysis | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface WatchlistVideoItem {
  videoId: string;
  title: string;
  publishedAt: string;
  thumbnailUrl: string;
  views: number;
  viewsPerDay: number;
  outlierVsChannelAvg: number;
}

export interface WatchlistChannelRecord {
  id: number;
  channelId: string;
  channelTitle: string;
  thumbnailUrl: string;
  country: CountryCode;
  niche: string;
  subscriberCount: number;
  videoCount: number;
  channelPublishedAt: string | null;
  avgViews: number;
  latestVideos: WatchlistVideoItem[];
  lastCheckedAt: string | null;
  notes: string;
  createdAt: string;
}

export interface SavedPresetRecord {
  id: number;
  name: string;
  module: "outlier" | "keyword";
  filters: Record<string, unknown>;
  createdAt: string;
}
