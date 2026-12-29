import { detectNicheAndRpm, MARKETS } from "./constants";
import { getCachedPayload, setCachedPayload } from "./db";
import type { CountryCode, KeywordSuggestionItem } from "./types";

const HIGH_CURIOSITY_PATTERNS = [
  /\b(why|how|secret|untold|dark|truth|hidden|mystery|collapse|rise and fall|explained|documentary|nobody|terrifying|forgotten|psychology|trap|scandal|iceberg)\b/i,
  /\b(warum|wie|dunkle|wahrheit|geheime|doku|erklärt|aufstieg und fall)\b/i,
  /\b(pourquoi|comment|vérité|secrète|documentaire|chute)\b/i,
  /\b(por qué|cómo|verdad|secreta|documental|caída)\b/i,
  /(なぜ|ゆっくり解説|闇|真実|歴史|末路|理由|衝撃)/,
  /(왜|진실|충격|역사|이유|다큐|몰락)/,
];

async function fetchSingleSuggest(
  query: string,
  hl: string,
  gl: string
): Promise<string[]> {
  try {
    const url = `https://suggestqueries-clients6.youtube.com/complete/search?client=firefox&ds=yt&hl=${encodeURIComponent(
      hl
    )}&gl=${encodeURIComponent(gl)}&q=${encodeURIComponent(query)}`;

    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "application/json, text/plain, */*",
      },
      signal: AbortSignal.timeout(4500),
    });

    if (!res.ok) return [];
    const text = await res.text();
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed) && Array.isArray(parsed[1])) {
      return parsed[1]
        .filter((item: unknown) => typeof item === "string")
        .map((s: string) => s.trim())
        .filter(Boolean);
    }
    return [];
  } catch {
    return [];
  }
}

export async function mineAutocompleteKeywords(options: {
  seed: string;
  country: CountryCode;
  includeAlphabet?: boolean;
  includeCuriosityHooks?: boolean;
  forceRefresh?: boolean;
}): Promise<{
  items: KeywordSuggestionItem[];
  cached: boolean;
}> {
  const seed = options.seed.trim();
  const country = options.country;
  const includeAlphabet = options.includeAlphabet ?? true;
  const includeCuriosityHooks = options.includeCuriosityHooks ?? true;

  const cacheKey = `autocomplete:${country}:${seed.toLowerCase()}:${includeAlphabet}:${includeCuriosityHooks}`;
  if (!options.forceRefresh) {
    const cached = getCachedPayload<KeywordSuggestionItem[]>(cacheKey, 0);
    if (cached && cached.length > 0) {
      return { items: cached, cached: true };
    }
  }

  const market = MARKETS[country] ?? MARKETS.US;
  const hl = market.languageCode;
  const gl = market.code;

  interface ProbeTask {
    probeQuery: string;
    sourceType: KeywordSuggestionItem["sourceType"];
    modifierUsed?: string;
  }

  const probes: ProbeTask[] = [{ probeQuery: seed, sourceType: "seed" }];

  if (includeCuriosityHooks) {
    for (const mod of market.curiosityModifiers.slice(0, 7)) {
      probes.push({
        probeQuery: `${seed} ${mod}`,
        sourceType: "curiosity_hook",
        modifierUsed: mod,
      });
    }
    for (const qPre of market.questionPrefixes.slice(0, 5)) {
      probes.push({
        probeQuery: `${qPre} ${seed}`,
        sourceType: "question",
        modifierUsed: qPre,
      });
    }
  }

  if (includeAlphabet) {
    // High-yield alphabet subset for fast 0-quota mining (16 top letters)
    const letters = "abcdefghijklmnoprstw".split("");
    for (const letter of letters) {
      probes.push({
        probeQuery: `${seed} ${letter}`,
        sourceType: "alphabet",
        modifierUsed: letter.toUpperCase(),
      });
    }
  }

  // Execute in controlled batches of 10 to stay fast and polite
  const seen = new Map<
    string,
    {
      keyword: string;
      sourceType: KeywordSuggestionItem["sourceType"];
      modifierUsed?: string;
      bestRank: number;
      hitCount: number;
    }
  >();

  const batchSize = 10;
  for (let i = 0; i < probes.length; i += batchSize) {
    const slice = probes.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      slice.map(async (p) => ({
        probe: p,
        suggestions: await fetchSingleSuggest(p.probeQuery, hl, gl),
      }))
    );

    for (const { probe, suggestions } of batchResults) {
      suggestions.forEach((kw, idx) => {
        const norm = kw.toLowerCase();
        const existing = seen.get(norm);
        if (!existing) {
          seen.set(norm, {
            keyword: kw,
            sourceType: probe.sourceType,
            modifierUsed: probe.modifierUsed,
            bestRank: idx + 1,
            hitCount: 1,
          });
        } else {
          existing.hitCount += 1;
          if (idx + 1 < existing.bestRank) {
            existing.bestRank = idx + 1;
          }
          if (
            existing.sourceType === "alphabet" &&
            (probe.sourceType === "curiosity_hook" ||
              probe.sourceType === "question")
          ) {
            existing.sourceType = probe.sourceType;
            existing.modifierUsed = probe.modifierUsed;
          }
        }
      });
    }
  }

  // Fallback synthetic suggestions if outbound autocomplete is unreachable
  if (seen.size === 0) {
    const fallbacks = [
      seed,
      ...market.curiosityModifiers.slice(0, 6).map((m) => `${seed} ${m}`),
      ...market.questionPrefixes.slice(0, 4).map((p) => `${p} ${seed}`),
    ];
    fallbacks.forEach((kw, idx) => {
      seen.set(kw.toLowerCase(), {
        keyword: kw,
        sourceType: idx === 0 ? "seed" : "curiosity_hook",
        bestRank: (idx % 5) + 1,
        hitCount: 1,
      });
    });
  }

  const items: KeywordSuggestionItem[] = [];
  for (const entry of seen.values()) {
    const words = entry.keyword.trim().split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const nicheInfo = detectNicheAndRpm(entry.keyword, country, 660);

    // Score curiosity & Faceless potential (0-100)
    let score = 45;
    // Rank bonus (rank 1 = +18, rank 10 = +2)
    score += Math.max(2, 20 - entry.bestRank * 2);
    // Multi-probe overlap bonus
    score += Math.min(14, (entry.hitCount - 1) * 5);
    // Sweet-spot long-tail storytelling word count (4-8 words)
    if (wordCount >= 4 && wordCount <= 8) score += 12;
    else if (wordCount === 3 || wordCount > 8) score += 6;
    // Curiosity / storytelling hook bonus
    if (entry.sourceType === "curiosity_hook" || entry.sourceType === "question") {
      score += 8;
    }
    if (HIGH_CURIOSITY_PATTERNS.some((re) => re.test(entry.keyword))) {
      score += 10;
    }
    // High RPM bonus
    if (nicheInfo.estimatedRpm >= 13) score += 5;

    items.push({
      keyword: entry.keyword,
      sourceType: entry.sourceType,
      modifierUsed: entry.modifierUsed,
      autocompleteRank: entry.bestRank,
      curiosityScore: Math.min(99, Math.max(20, Math.round(score))),
      wordCount,
      estimatedNicheVi: nicheInfo.nicheVi,
      estimatedRpm: nicheInfo.estimatedRpm,
    });
  }

  items.sort((a, b) => b.curiosityScore - a.curiosityScore);
  const topItems = items.slice(0, 140);
  setCachedPayload(cacheKey, "autocomplete", topItems, 12);

  return { items: topItems, cached: false };
}
