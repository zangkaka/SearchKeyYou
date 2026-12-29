import { detectNicheAndRpm, MARKETS } from "./constants";
import { getCachedPayload, setCachedPayload } from "./db";
import type { CountryCode, TrendBreakoutItem } from "./types";

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .trim();
}

function extractTag(xmlBlock: string, tagName: string): string {
  const regex = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const match = xmlBlock.match(regex);
  return match ? decodeXmlEntities(match[1]) : "";
}

function parseTrafficToNumber(traffic: string): number {
  const cleaned = traffic.replace(/[^0-9KMkm.]/g, "").toUpperCase();
  const num = parseFloat(cleaned) || 1000;
  if (cleaned.includes("M")) return num * 1_000_000;
  if (cleaned.includes("K")) return num * 1_000;
  return num;
}

function buildFacelessAngles(topic: string, country: CountryCode): string[] {
  const lang = MARKETS[country]?.languageCode ?? "en";
  if (lang === "de") {
    return [
      `Warum ${topic} gerade alles verändert`,
      `Die dunkle Wahrheit hinter ${topic} (Doku)`,
      `Aufstieg und Fall: Die Geschichte von ${topic}`,
    ];
  }
  if (lang === "fr") {
    return [
      `Pourquoi ${topic} change tout en ce moment`,
      `L'histoire secrète derrière ${topic}`,
      `${topic} expliqué : Ce que personne ne vous dit`,
    ];
  }
  if (lang === "es") {
    return [
      `Por qué todo el mundo habla de ${topic}`,
      `La historia oculta detrás de ${topic} (Documental)`,
      `Qué pasó realmente con ${topic}`,
    ];
  }
  if (lang === "ja") {
    return [
      `【ゆっくり解説】${topic}の裏に隠された真実`,
      `なぜ今「${topic}」が話題なのか？徹底解説`,
      `${topic}の歴史と衝撃の舞台裏`,
    ];
  }
  if (lang === "ko") {
    return [
      `${topic} 뒤에 숨겨진 충격적인 진실 (다큐)`,
      `왜 지금 모두가 ${topic}에 주목하는가`,
      `아무도 몰랐던 ${topic} 비하인드 스토리`,
    ];
  }
  return [
    `Why ${topic} Changes Everything (Explained)`,
    `The Untold Story Behind ${topic}`,
    `What Nobody Is Telling You About ${topic}`,
  ];
}

export async function fetchGoogleTrendsBreakouts(
  country: CountryCode,
  forceRefresh = false
): Promise<{ items: TrendBreakoutItem[]; cached: boolean; isFallback: boolean }> {
  const cacheKey = `trends_rss:${country}`;
  if (!forceRefresh) {
    const cached = getCachedPayload<TrendBreakoutItem[]>(cacheKey, 0);
    if (cached && cached.length > 0) {
      return { items: cached, cached: true, isFallback: false };
    }
  }

  const urls = [
    `https://trends.google.com/trending/rss?geo=${country}`,
    `https://trends.google.com/trends/trendingsearches/daily/rss?geo=${country}`,
  ];

  let xml = "";
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept: "application/rss+xml, application/xml, text/xml, */*",
        },
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const text = await res.text();
        if (text.includes("<item>")) {
          xml = text;
          break;
        }
      }
    } catch {
      // Try next endpoint
    }
  }

  if (xml) {
    const itemBlocks = xml.split(/<item>/i).slice(1);
    const items: TrendBreakoutItem[] = itemBlocks
      .map((rawBlock, index) => {
        const block = rawBlock.split(/<\/item>/i)[0] ?? rawBlock;
        const title = extractTag(block, "title");
        if (!title) return null;

        const approxTraffic =
          extractTag(block, "ht:approx_traffic") || "10K+";
        const pubDate =
          extractTag(block, "pubDate") || new Date().toISOString();
        const newsHeadline = extractTag(block, "ht:news_item_title");
        const newsSource = extractTag(block, "ht:news_item_source");
        const description = extractTag(block, "description");
        const relatedQueries = description
          ? description
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 5)
          : [];

        const niche = detectNicheAndRpm(
          `${title} ${newsHeadline}`,
          country,
          600
        );

        return {
          id: `${country}-${index}-${title.toLowerCase().replace(/\s+/g, "-")}`,
          title,
          approxTraffic,
          trafficNumeric: parseTrafficToNumber(approxTraffic),
          publishedAt: pubDate,
          country,
          newsHeadline: newsHeadline || undefined,
          newsSource: newsSource || undefined,
          relatedQueries,
          suggestedFacelessAngles: buildFacelessAngles(title, country),
          estimatedNicheVi: niche.nicheVi,
          estimatedRpm: niche.estimatedRpm,
        } as TrendBreakoutItem;
      })
      .filter((x): x is TrendBreakoutItem => x !== null);

    if (items.length > 0) {
      items.sort((a, b) => b.trafficNumeric - a.trafficNumeric);
      setCachedPayload(cacheKey, "trends", items, 2); // 2h TTL for live trends
      return { items, cached: false, isFallback: false };
    }
  }

  // Fallback curated rising Faceless topics if RSS feed is unavailable
  const fallbackTopics = [
    { title: "AI Agents Economy", traffic: "200K+", news: "Autonomous AI agents reshaping SaaS & white-collar workflows" },
    { title: "Silver Squeeze & Gold Reserve", traffic: "100K+", news: "Central banks record gold & commodities accumulation" },
    { title: "Dead Internet Theory", traffic: "50K+", news: "Why synthetic traffic now dominates major social platforms" },
    { title: "Longevity Autophagy Study", traffic: "50K+", news: "New clinical insights on cellular renewal after age 55" },
    { title: "Arctic Trade Chokepoint", traffic: "20K+", news: "Melting northern shipping routes trigger geopolitical race" },
    { title: "Roman Concrete Mystery", traffic: "20K+", news: "Self-healing ancient engineering outlasting modern bridges" },
  ];

  const fallbackItems: TrendBreakoutItem[] = fallbackTopics.map((f, idx) => {
    const niche = detectNicheAndRpm(`${f.title} ${f.news}`, country, 660);
    return {
      id: `fallback-${country}-${idx}`,
      title: f.title,
      approxTraffic: f.traffic,
      trafficNumeric: parseTrafficToNumber(f.traffic),
      publishedAt: new Date().toISOString(),
      country,
      newsHeadline: f.news,
      newsSource: "Trend Monitor",
      relatedQueries: [],
      suggestedFacelessAngles: buildFacelessAngles(f.title, country),
      estimatedNicheVi: niche.nicheVi,
      estimatedRpm: niche.estimatedRpm,
    };
  });

  return { items: fallbackItems, cached: false, isFallback: true };
}
