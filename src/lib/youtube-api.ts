import {
  classifyDurationTier,
  detectNicheAndRpm,
  formatDuration,
  MARKETS,
} from "./constants";
import {
  getActiveYouTubeKeysForPool,
  getCachedPayload,
  markKeyError,
  recordKeyQuotaUsage,
  setCachedPayload,
} from "./db";
import type {
  CountryCode,
  DurationTier,
  KeywordSuggestionItem,
  OutlierVideoResult,
  PublishedWindow,
} from "./types";

function parseIso8601Duration(iso: string): number {
  if (!iso) return 0;
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || "0", 10);
  const minutes = parseInt(match[2] || "0", 10);
  const seconds = parseInt(match[3] || "0", 10);
  return hours * 3600 + minutes * 60 + seconds;
}

function getPublishedAfterIso(window: PublishedWindow): string {
  const daysMap: Record<PublishedWindow, number> = {
    "24h": 1,
    "7d": 7,
    "30d": 30,
    "90d": 90,
    "180d": 180,
    "365d": 365,
  };
  const ms = (daysMap[window] ?? 30) * 24 * 3600 * 1000;
  return new Date(Date.now() - ms).toISOString();
}

function computeCompositeOutlierScore(params: {
  outlierMultiplier: number;
  viewsPerDay: number;
  channelAgeMonths: number;
  subscribers: number;
  estimatedRpm: number;
}): number {
  // 1. Multiplier score (0-42 pts): 3x -> ~18, 10x -> ~30, 30x+ -> 42
  const multScore = Math.min(
    42,
    Math.max(0, Math.log10(Math.max(1, params.outlierMultiplier * 2)) * 22)
  );
  // 2. Velocity VPD score (0-28 pts)
  const vpdScore = Math.min(
    28,
    Math.max(0, Math.log10(Math.max(10, params.viewsPerDay)) * 7)
  );
  // 3. Young & Small channel bonus (0-20 pts)
  let channelBonus = 4;
  if (params.channelAgeMonths <= 3) channelBonus += 10;
  else if (params.channelAgeMonths <= 6) channelBonus += 8;
  else if (params.channelAgeMonths <= 12) channelBonus += 6;
  else if (params.channelAgeMonths <= 24) channelBonus += 3;

  if (params.subscribers <= 5000) channelBonus += 6;
  else if (params.subscribers <= 20000) channelBonus += 4;
  else if (params.subscribers <= 50000) channelBonus += 2;

  // 4. High RPM bonus (0-10 pts)
  const rpmBonus = Math.min(10, Math.round(params.estimatedRpm / 2));

  return Math.min(
    99,
    Math.max(15, Math.round(multScore + vpdScore + channelBonus + rpmBonus))
  );
}

/**
 * Executes a YouTube Data API v3 GET call with automatic key rotation across the SQLite pool.
 */
async function callYouTubeApiWithRotation<T>(
  endpoint: string,
  params: Record<string, string>,
  quotaCost: number
): Promise<{ data: T; keyIdUsed: number }> {
  const pool = getActiveYouTubeKeysForPool();
  if (pool.length === 0) {
    throw new Error("NO_ACTIVE_YOUTUBE_API_KEY");
  }

  let lastErr = "Không có YouTube API Key khả dụng";

  for (const keyItem of pool) {
    const searchParams = new URLSearchParams({
      ...params,
      key: keyItem.apiKey,
    });
    const url = `https://www.googleapis.com/youtube/v3/${endpoint}?${searchParams.toString()}`;

    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(10000),
      });

      if (res.ok) {
        const json = (await res.json()) as T;
        recordKeyQuotaUsage(keyItem.id, quotaCost);
        return { data: json, keyIdUsed: keyItem.id };
      }

      const errBody = await res.text();
      lastErr = `HTTP ${res.status}: ${errBody.slice(0, 180)}`;

      if (
        res.status === 403 &&
        /quotaExceeded|dailyLimitExceeded|rateLimitExceeded/i.test(errBody)
      ) {
        markKeyError(
          keyItem.id,
          "exhausted",
          "Hết hạn mức 10,000 quota trong ngày (tự động đổi sang Key tiếp theo)"
        );
        continue; // Auto-rotate to next key!
      }

      if (
        res.status === 400 &&
        /API_KEY_INVALID|keyInvalid/i.test(errBody)
      ) {
        markKeyError(keyItem.id, "invalid", "API Key không hợp lệ");
        continue; // Try next key
      }

      throw new Error(lastErr);
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
      if (lastErr === "NO_ACTIVE_YOUTUBE_API_KEY") throw err;
    }
  }

  throw new Error(`ALL_KEYS_FAILED: ${lastErr}`);
}

/**
 * Generates realistic showcase / fallback Outlier results clearly flagged with `isMockFallback: true`
 * when the user has not entered any YouTube Data API v3 key yet, so they can immediately test
 * every filter, 1of10 card, AI Faceless Studio, Kanban save, and Watchlist workflow.
 */
function buildShowcaseFallbackOutliers(
  query: string,
  country: CountryCode,
  durationTier: DurationTier
): OutlierVideoResult[] {
  const cleanQuery = query.trim() || "untold history documentary";
  const templates = [
    {
      id: "dQw4w9WgXcQ",
      title: `Why Nobody Talks About The Dark Truth of ${cleanQuery} (Full Documentary)`,
      dur: durationTier === "shorts" ? 58 : durationTier === "short_form" ? 390 : 1340,
      views: 342000,
      subs: 4850,
      ageDays: 9,
      chAgeMonths: 2.4,
      channel: "Chronicle Vault",
      channelId: "UC_demo_chronicle_vault01",
      tags: [cleanQuery, "untold story", "documentary", "faceless history", "explained"],
    },
    {
      id: "M7lc1UVf-VE",
      title: `How A Quiet Mistake in ${cleanQuery} Cost $4.2 Billion Overnight`,
      dur: durationTier === "shorts" ? 54 : 890,
      views: 198500,
      subs: 7200,
      ageDays: 6,
      chAgeMonths: 3.8,
      channel: "Capital Autopsy",
      channelId: "UC_demo_capital_autopsy02",
      tags: [cleanQuery, "rise and fall", "business documentary", "economy explained"],
    },
    {
      id: "aqz-KE-bpKQ",
      title: `The Forgotten Psychology Behind ${cleanQuery} That Changed Everything`,
      dur: durationTier === "shorts" ? 59 : 715,
      views: 129400,
      subs: 3100,
      ageDays: 12,
      chAgeMonths: 1.7,
      channel: "Shadow Mind Archives",
      channelId: "UC_demo_shadow_mind_03",
      tags: [cleanQuery, "psychology", "carl jung", "stoicism", "human nature"],
    },
    {
      id: "jNQXAC9IVRw",
      title: `What Really Happened To ${cleanQuery}? (20 Minutes To Fall Asleep To)`,
      dur: durationTier === "shorts" ? 49 : 1680,
      views: 264000,
      subs: 11400,
      ageDays: 15,
      chAgeMonths: 5.1,
      channel: "Midnight Atlas",
      channelId: "UC_demo_midnight_atlas04",
      tags: [cleanQuery, "sleep documentary", "deep dive", "mystery"],
    },
    {
      id: "9bZkp7q19f0",
      title: `7 Hidden Signs of ${cleanQuery} Most People Realize Too Late`,
      dur: durationTier === "shorts" ? 56 : 640,
      views: 87600,
      subs: 1950,
      ageDays: 4,
      chAgeMonths: 1.2,
      channel: "Longevity Signal",
      channelId: "UC_demo_longevity_sig05",
      tags: [cleanQuery, "science explained", "habits", "us audience"],
    },
    {
      id: "3JZ_D3ELwOQ",
      title: `The Trillion-Dollar Geography Problem Stopping ${cleanQuery}`,
      dur: durationTier === "shorts" ? 52 : 980,
      views: 156000,
      subs: 9300,
      ageDays: 8,
      chAgeMonths: 4.5,
      channel: "GeoFrontline",
      channelId: "UC_demo_geofrontline_06",
      tags: [cleanQuery, "geopolitics", "maps explained", "mega projects"],
    },
  ];

  return templates.map((t) => {
    const tier = classifyDurationTier(t.dur);
    const niche = detectNicheAndRpm(t.title, country, t.dur);
    const vpd = Math.round(t.views / t.ageDays);
    const vph = Math.max(1, Math.round(vpd / 24));
    const mult = Math.round((t.views / t.subs) * 10) / 10;
    const estRevenue = Math.round((t.views / 1000) * niche.estimatedRpm);
    const pubDate = new Date(
      Date.now() - t.ageDays * 24 * 3600 * 1000
    ).toISOString();
    const chPubDate = new Date(
      Date.now() - t.chAgeMonths * 30 * 24 * 3600 * 1000
    ).toISOString();

    return {
      videoId: t.id,
      title: t.title,
      description: `Bản dữ liệu mô phỏng (Demo Mode do chưa nhập YouTube Data API v3 Key trong mục Settings). Chủ đề: ${cleanQuery}. Thêm API Key miễn phí để quét trực tiếp video thực tế từ YouTube ${country}.`,
      tags: t.tags,
      thumbnailUrl: `https://i.ytimg.com/vi/${t.id}/hqdefault.jpg`,
      publishedAt: pubDate,
      durationSeconds: t.dur,
      durationFormatted: formatDuration(t.dur),
      durationTier: tier,
      views: t.views,
      likes: Math.round(t.views * 0.042),
      comments: Math.round(t.views * 0.0035),
      channelId: t.channelId,
      channelTitle: t.channel,
      channelThumbnailUrl: "",
      channelPublishedAt: chPubDate,
      channelAgeMonths: t.chAgeMonths,
      subscribers: t.subs,
      channelTotalVideos: Math.max(6, Math.round(t.chAgeMonths * 7)),
      channelTotalViews: Math.round(t.views * 1.6),
      outlierMultiplier: mult,
      outlierScore: computeCompositeOutlierScore({
        outlierMultiplier: mult,
        viewsPerDay: vpd,
        channelAgeMonths: t.chAgeMonths,
        subscribers: t.subs,
        estimatedRpm: niche.estimatedRpm,
      }),
      viewsPerDay: vpd,
      viewsPerHour: vph,
      detectedNicheId: niche.nicheId,
      detectedNicheVi: niche.nicheVi,
      estimatedRpm: niche.estimatedRpm,
      estimatedRevenue: estRevenue,
      demonetizationRisk: niche.demonetizationRisk,
      country,
      isMockFallback: true,
    };
  });
}

export interface OutlierSearchParams {
  query: string;
  country: CountryCode;
  durationTier?: DurationTier;
  publishedWindow?: PublishedWindow;
  maxSubscribers?: number;
  maxChannelAgeMonths?: number;
  minOutlierMultiplier?: number;
  maxResults?: number;
  forceRefresh?: boolean;
}

export async function searchOutlierVideos(params: OutlierSearchParams): Promise<{
  items: OutlierVideoResult[];
  cached: boolean;
  quotaUsed: number;
  usingDemoFallback: boolean;
  noticeVi?: string;
}> {
  const query = params.query.trim();
  const country = params.country || "US";
  const durationTier = params.durationTier || "all";
  const publishedWindow = params.publishedWindow || "30d";
  const maxSubscribers = params.maxSubscribers ?? 100_000;
  const maxChannelAgeMonths = params.maxChannelAgeMonths ?? 36;
  const minOutlierMultiplier = params.minOutlierMultiplier ?? 1.5;
  const maxResults = Math.min(50, params.maxResults ?? 35);

  const rawCacheKey = `yt_outliers_raw:${country}:${query.toLowerCase()}:${durationTier}:${publishedWindow}:${maxResults}`;

  let baseItems: OutlierVideoResult[] | null = null;
  let cached = false;
  let quotaUsed = 0;
  let usingDemoFallback = false;
  let noticeVi: string | undefined;

  if (!params.forceRefresh) {
    baseItems = getCachedPayload<OutlierVideoResult[]>(rawCacheKey, 102);
    if (baseItems) {
      cached = true;
    }
  }

  if (!baseItems) {
    const market = MARKETS[country] ?? MARKETS.US;
    // Map durationTier to YouTube API videoDuration hint to maximize relevant hits
    let apiVideoDuration = "any";
    if (durationTier === "shorts") apiVideoDuration = "short"; // < 4 min
    else if (durationTier === "documentary") apiVideoDuration = "long"; // > 20 min
    else if (durationTier === "midroll") apiVideoDuration = "medium"; // 4-20 min

    try {
      interface YTSearchResp {
        items?: Array<{ id?: { videoId?: string } }>;
      }
      const searchRes = await callYouTubeApiWithRotation<YTSearchResp>(
        "search",
        {
          part: "id",
          type: "video",
          q: query,
          regionCode: country,
          relevanceLanguage: market.languageCode,
          publishedAfter: getPublishedAfterIso(publishedWindow),
          videoDuration: apiVideoDuration,
          maxResults: String(maxResults),
          order: "relevance",
        },
        100
      );
      quotaUsed += 100;

      const videoIds = Array.from(
        new Set(
          (searchRes.data.items ?? [])
            .map((i) => i.id?.videoId)
            .filter((x): x is string => Boolean(x))
        )
      );

      if (videoIds.length === 0) {
        baseItems = [];
      } else {
        interface YTVideosResp {
          items?: Array<{
            id: string;
            snippet: {
              title: string;
              description: string;
              publishedAt: string;
              channelId: string;
              channelTitle: string;
              tags?: string[];
              thumbnails?: {
                maxres?: { url: string };
                high?: { url: string };
                medium?: { url: string };
              };
            };
            contentDetails: { duration: string };
            statistics: {
              viewCount?: string;
              likeCount?: string;
              commentCount?: string;
            };
          }>;
        }

        const videosRes = await callYouTubeApiWithRotation<YTVideosResp>(
          "videos",
          {
            part: "snippet,contentDetails,statistics",
            id: videoIds.join(","),
          },
          1
        );
        quotaUsed += 1;

        const videoList = videosRes.data.items ?? [];
        const channelIds = Array.from(
          new Set(videoList.map((v) => v.snippet.channelId).filter(Boolean))
        );

        interface YTChannelsResp {
          items?: Array<{
            id: string;
            snippet: {
              title: string;
              publishedAt: string;
              thumbnails?: { default?: { url: string }; medium?: { url: string } };
            };
            statistics: {
              subscriberCount?: string;
              videoCount?: string;
              viewCount?: string;
            };
          }>;
        }

        const channelMap = new Map<
          string,
          NonNullable<YTChannelsResp["items"]>[number]
        >();
        if (channelIds.length > 0) {
          const chRes = await callYouTubeApiWithRotation<YTChannelsResp>(
            "channels",
            {
              part: "snippet,statistics",
              id: channelIds.join(","),
            },
            1
          );
          quotaUsed += 1;
          for (const ch of chRes.data.items ?? []) {
            channelMap.set(ch.id, ch);
          }
        }

        const nowMs = Date.now();
        baseItems = videoList.map((v) => {
          const ch = channelMap.get(v.snippet.channelId);
          const durationSeconds = parseIso8601Duration(
            v.contentDetails.duration
          );
          const tier = classifyDurationTier(durationSeconds);
          const views = Number(v.statistics.viewCount ?? 0);
          const likes = Number(v.statistics.likeCount ?? 0);
          const comments = Number(v.statistics.commentCount ?? 0);
          const subscribers = Math.max(
            1,
            Number(ch?.statistics.subscriberCount ?? 100)
          );
          const chPublished =
            ch?.snippet.publishedAt ?? new Date().toISOString();
          const channelAgeMonths =
            Math.round(
              (Math.max(1, nowMs - new Date(chPublished).getTime()) /
                (1000 * 3600 * 24 * 30.4375)) *
                10
            ) / 10;

          const videoAgeHours = Math.max(
            1,
            (nowMs - new Date(v.snippet.publishedAt).getTime()) / (1000 * 3600)
          );
          const viewsPerHour = Math.round((views / videoAgeHours) * 10) / 10;
          const viewsPerDay = Math.round(viewsPerHour * 24);
          const outlierMultiplier =
            Math.round((views / Math.max(subscribers, 50)) * 10) / 10;

          const niche = detectNicheAndRpm(
            `${v.snippet.title} ${(v.snippet.tags ?? []).join(" ")}`,
            country,
            durationSeconds
          );
          const estimatedRevenue = Math.round(
            (views / 1000) * niche.estimatedRpm
          );

          const thumb =
            v.snippet.thumbnails?.high?.url ||
            v.snippet.thumbnails?.maxres?.url ||
            v.snippet.thumbnails?.medium?.url ||
            `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;

          return {
            videoId: v.id,
            title: v.snippet.title,
            description: v.snippet.description,
            tags: v.snippet.tags ?? [],
            thumbnailUrl: thumb,
            publishedAt: v.snippet.publishedAt,
            durationSeconds,
            durationFormatted: formatDuration(durationSeconds),
            durationTier: tier,
            views,
            likes,
            comments,
            channelId: v.snippet.channelId,
            channelTitle: v.snippet.channelTitle,
            channelThumbnailUrl:
              ch?.snippet.thumbnails?.medium?.url ||
              ch?.snippet.thumbnails?.default?.url ||
              "",
            channelPublishedAt: chPublished,
            channelAgeMonths,
            subscribers,
            channelTotalVideos: Number(ch?.statistics.videoCount ?? 0),
            channelTotalViews: Number(ch?.statistics.viewCount ?? 0),
            outlierMultiplier,
            outlierScore: computeCompositeOutlierScore({
              outlierMultiplier,
              viewsPerDay,
              channelAgeMonths,
              subscribers,
              estimatedRpm: niche.estimatedRpm,
            }),
            viewsPerDay,
            viewsPerHour,
            detectedNicheId: niche.nicheId,
            detectedNicheVi: niche.nicheVi,
            estimatedRpm: niche.estimatedRpm,
            estimatedRevenue,
            demonetizationRisk: niche.demonetizationRisk,
            country,
          };
        });

        setCachedPayload(rawCacheKey, "outlier", baseItems, 24);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      usingDemoFallback = true;
      baseItems = buildShowcaseFallbackOutliers(query, country, durationTier);
      if (msg.includes("NO_ACTIVE_YOUTUBE_API_KEY")) {
        noticeVi =
          "Đang hiển thị dữ liệu Demo mô phỏng vì bạn chưa thêm YouTube Data API v3 Key. Vào tab Cài đặt (Settings) để dán API Key miễn phí và quét dữ liệu YouTube thời gian thực!";
      } else {
        noticeVi = `Không gọi được YouTube API (${msg}). Đang hiển thị chế độ Demo dự phòng — vui lòng kiểm tra lại trạng thái API Key trong Settings.`;
      }
    }
  }

  // Apply client-adjustable outlier & duration filters
  const filtered = (baseItems ?? []).filter((item) => {
    if (item.isMockFallback) return true;
    if (durationTier !== "all" && item.durationTier !== durationTier) {
      return false;
    }
    if (maxSubscribers > 0 && item.subscribers > maxSubscribers) {
      return false;
    }
    if (
      maxChannelAgeMonths > 0 &&
      maxChannelAgeMonths < 120 &&
      item.channelAgeMonths > maxChannelAgeMonths
    ) {
      return false;
    }
    if (item.outlierMultiplier < minOutlierMultiplier) {
      return false;
    }
    return true;
  });

  filtered.sort((a, b) => b.outlierScore - a.outlierScore);

  return {
    items: filtered,
    cached,
    quotaUsed,
    usingDemoFallback,
    noticeVi,
  };
}

/**
 * Stage 2 Deep SEO Opportunity Analyzer for user-selected keywords (with 24h SQLite cache).
 */
export async function deepAnalyzeKeywordsSeo(params: {
  keywords: string[];
  country: CountryCode;
  forceRefresh?: boolean;
}): Promise<{
  results: Record<string, Partial<KeywordSuggestionItem>>;
  totalQuotaUsed: number;
  cachedCount: number;
  usingDemoFallback: boolean;
}> {
  const results: Record<string, Partial<KeywordSuggestionItem>> = {};
  let totalQuotaUsed = 0;
  let cachedCount = 0;
  let usingDemoFallback = false;

  for (const rawKw of params.keywords.slice(0, 12)) {
    const kw = rawKw.trim();
    if (!kw) continue;

    const seoCacheKey = `seo_deep:${params.country}:${kw.toLowerCase()}`;
    if (!params.forceRefresh) {
      const hit = getCachedPayload<Partial<KeywordSuggestionItem>>(
        seoCacheKey,
        102
      );
      if (hit) {
        results[kw] = hit;
        cachedCount += 1;
        continue;
      }
    }

    const scan = await searchOutlierVideos({
      query: kw,
      country: params.country,
      publishedWindow: "180d",
      maxSubscribers: 50_000_000, // don't pre-filter subs so we measure true SERP competition
      maxChannelAgeMonths: 999,
      minOutlierMultiplier: 0,
      maxResults: 20,
      forceRefresh: params.forceRefresh,
    });

    totalQuotaUsed += scan.quotaUsed;
    if (scan.usingDemoFallback) usingDemoFallback = true;

    const vids = scan.items;
    if (vids.length === 0) {
      results[kw] = {
        deepScanned: true,
        seoOpportunityScore: 50,
        demandScore: 30,
        competitionScore: 70,
        avgViewsPerDay: 0,
        smallChannelRatio: 0.5,
        verdict: "good",
      };
      continue;
    }

    const vpds = vids.map((v) => v.viewsPerDay).sort((a, b) => a - b);
    const viewsSorted = vids.map((v) => v.views).sort((a, b) => a - b);
    const avgVpd = Math.round(
      vpds.reduce((a, b) => a + b, 0) / Math.max(1, vpds.length)
    );
    const medianViews = viewsSorted[Math.floor(viewsSorted.length / 2)] ?? 0;

    const smallChannels = vids.filter((v) => v.subscribers < 25_000).length;
    const smallChannelRatio =
      Math.round((smallChannels / vids.length) * 100) / 100;

    const outliersInTop = vids.filter((v) => v.outlierMultiplier >= 3).length;
    const avgSubs = Math.round(
      vids.reduce((acc, v) => acc + v.subscribers, 0) / vids.length
    );

    const kwLower = kw.toLowerCase();
    const exactTitleMatches = vids.filter((v) =>
      v.title.toLowerCase().includes(kwLower)
    ).length;
    const exactTitleMatchRatio =
      Math.round((exactTitleMatches / vids.length) * 100) / 100;

    // Demand Score (0-100) based on average VPD & median views
    const demandScore = Math.min(
      98,
      Math.max(
        18,
        Math.round(
          Math.log10(Math.max(10, avgVpd)) * 21 +
            Math.log10(Math.max(100, medianViews)) * 6
        )
      )
    );

    // Small-Channel Survival Score (0-100, higher = easier to break in!)
    const survivalRaw =
      smallChannelRatio * 48 +
      Math.min(1, outliersInTop / 5) * 28 +
      (1 - exactTitleMatchRatio) * 14 +
      (avgSubs < 50_000 ? 10 : avgSubs < 200_000 ? 5 : 0);
    const competitionScore = Math.min(98, Math.max(12, Math.round(survivalRaw)));

    const seoOpportunityScore = Math.round(
      demandScore * 0.52 + competitionScore * 0.48
    );

    let verdict: KeywordSuggestionItem["verdict"] = "competitive";
    if (seoOpportunityScore >= 72) verdict = "goldmine";
    else if (seoOpportunityScore >= 55) verdict = "good";
    else if (seoOpportunityScore < 38) verdict = "saturated";

    const payload: Partial<KeywordSuggestionItem> = {
      deepScanned: true,
      seoOpportunityScore,
      demandScore,
      competitionScore,
      avgViewsPerDay: avgVpd,
      medianViews,
      smallChannelRatio,
      outlierCountInTop: outliersInTop,
      avgSubscribersInTop: avgSubs,
      exactTitleMatchRatio,
      verdict,
      topOutlierSample: vids.slice(0, 3),
    };

    if (!scan.usingDemoFallback) {
      setCachedPayload(seoCacheKey, "keyword_seo", payload, 24);
    }
    results[kw] = payload;
  }

  return {
    results,
    totalQuotaUsed,
    cachedCount,
    usingDemoFallback,
  };
}

/**
 * Optional 1-quota channel metadata enrichment for Watchlist when an API key exists.
 */
export async function enrichChannelMetadata1Quota(channelId: string): Promise<{
  channelTitle?: string;
  thumbnailUrl?: string;
  subscriberCount?: number;
  videoCount?: number;
  channelPublishedAt?: string;
} | null> {
  try {
    interface YTChResp {
      items?: Array<{
        snippet: {
          title: string;
          publishedAt: string;
          thumbnails?: { medium?: { url: string }; default?: { url: string } };
        };
        statistics: {
          subscriberCount?: string;
          videoCount?: string;
        };
      }>;
    }
    const res = await callYouTubeApiWithRotation<YTChResp>(
      "channels",
      {
        part: "snippet,statistics",
        id: channelId,
      },
      1
    );
    const ch = res.data.items?.[0];
    if (!ch) return null;
    return {
      channelTitle: ch.snippet.title,
      thumbnailUrl:
        ch.snippet.thumbnails?.medium?.url ??
        ch.snippet.thumbnails?.default?.url,
      subscriberCount: Number(ch.statistics.subscriberCount ?? 0),
      videoCount: Number(ch.statistics.videoCount ?? 0),
      channelPublishedAt: ch.snippet.publishedAt,
    };
  } catch {
    return null;
  }
}
