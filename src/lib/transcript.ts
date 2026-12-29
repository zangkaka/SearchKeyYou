import { getCachedPayload, setCachedPayload } from "./db";
import type { TranscriptSegment } from "./types";

function decodeHtml(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/\n+/g, " ")
    .trim();
}

export interface VideoScrapedExtras {
  videoId: string;
  hiddenTags: string[];
  shortDescription: string;
  openingHook30s: string;
  fullTranscriptText: string;
  segments: TranscriptSegment[];
  language?: string;
}

export async function fetchVideoTranscriptAndHiddenTags(
  videoId: string
): Promise<VideoScrapedExtras> {
  const cacheKey = `transcript_extras:${videoId}`;
  const cached = getCachedPayload<VideoScrapedExtras>(cacheKey, 0);
  if (cached) return cached;

  const emptyResult: VideoScrapedExtras = {
    videoId,
    hiddenTags: [],
    shortDescription: "",
    openingHook30s: "",
    fullTranscriptText: "",
    segments: [],
  };

  try {
    const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(
      videoId
    )}&hl=en`;
    const res = await fetch(watchUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return emptyResult;
    const html = await res.text();

    // 1. Extract hidden video keywords/tags from ytInitialPlayerResponse
    let hiddenTags: string[] = [];
    const keywordsJsonMatch = html.match(/"keywords":(\[[^\]]*\])/);
    if (keywordsJsonMatch) {
      try {
        const parsed = JSON.parse(keywordsJsonMatch[1]);
        if (Array.isArray(parsed)) {
          hiddenTags = parsed.map(String).slice(0, 35);
        }
      } catch {
        // Fallback to meta tag
      }
    }
    if (hiddenTags.length === 0) {
      const metaKw = html.match(/<meta name="keywords" content="([^"]+)"/);
      if (metaKw) {
        hiddenTags = metaKw[1]
          .split(",")
          .map((t) => decodeHtml(t))
          .filter(Boolean);
      }
    }

    // 2. Extract shortDescription if present
    let shortDescription = "";
    const descMatch = html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/);
    if (descMatch) {
      try {
        shortDescription = JSON.parse(`"${descMatch[1]}"`).slice(0, 1500);
      } catch {
        shortDescription = descMatch[1].slice(0, 1000);
      }
    }

    // 3. Extract captionTracks baseUrl
    let segments: TranscriptSegment[] = [];
    let detectedLang: string | undefined;
    const captionMatch = html.match(/"captionTracks":(\[[\s\S]*?\])\s*,\s*"audioTracks"/);
    if (captionMatch) {
      try {
        const tracks = JSON.parse(captionMatch[1]) as Array<{
          baseUrl: string;
          languageCode: string;
        }>;
        const preferred =
          tracks.find((t) => t.languageCode.startsWith("en")) ?? tracks[0];
        if (preferred?.baseUrl) {
          detectedLang = preferred.languageCode;
          const captionRes = await fetch(`${preferred.baseUrl}&fmt=json3`, {
            headers: {
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            },
            signal: AbortSignal.timeout(6000),
          });
          if (captionRes.ok) {
            const capText = await captionRes.text();
            if (capText.trim().startsWith("{")) {
              const json3 = JSON.parse(capText) as {
                events?: Array<{
                  tStartMs?: number;
                  dDurationMs?: number;
                  segs?: Array<{ utf8?: string }>;
                }>;
              };
              for (const ev of json3.events ?? []) {
                if (!ev.segs) continue;
                const line = ev.segs
                  .map((s) => s.utf8 ?? "")
                  .join("")
                  .replace(/\s+/g, " ")
                  .trim();
                if (line) {
                  segments.push({
                    startSeconds: Math.round((ev.tStartMs ?? 0) / 1000),
                    durationSeconds: Math.round((ev.dDurationMs ?? 2000) / 1000),
                    text: line,
                  });
                }
              }
            } else {
              // XML fallback
              const textMatches = capText.matchAll(
                /<text start="([\d.]+)"(?: dur="([\d.]+)")?[^>]*>([\s\S]*?)<\/text>/g
              );
              for (const m of textMatches) {
                const line = decodeHtml(m[3]);
                if (line) {
                  segments.push({
                    startSeconds: Math.round(parseFloat(m[1]) || 0),
                    durationSeconds: Math.round(parseFloat(m[2] || "2")),
                    text: line,
                  });
                }
              }
            }
          }
        }
      } catch {
        // Ignore caption parse errors
      }
    }

    const openingHook30s = segments
      .filter((s) => s.startSeconds <= 40)
      .map((s) => s.text)
      .join(" ")
      .slice(0, 900);

    const fullTranscriptText = segments
      .map((s) => s.text)
      .join(" ")
      .slice(0, 12000);

    const result: VideoScrapedExtras = {
      videoId,
      hiddenTags,
      shortDescription,
      openingHook30s,
      fullTranscriptText,
      segments: segments.slice(0, 250),
      language: detectedLang,
    };

    setCachedPayload(cacheKey, "transcript", result, 48);
    return result;
  } catch {
    return emptyResult;
  }
}
