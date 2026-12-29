import type { WatchlistVideoItem } from "./types";

function decodeEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

export async function resolveChannelIdFromInput(
  input: string
): Promise<{ channelId: string; titleHint?: string } | null> {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Direct UC... channel ID
  const directMatch = trimmed.match(/\b(UC[a-zA-Z0-9_-]{22})\b/);
  if (directMatch) {
    return { channelId: directMatch[1] };
  }

  // Handle @username or full YouTube channel URL
  let url = trimmed;
  if (trimmed.startsWith("@")) {
    url = `https://www.youtube.com/${trimmed}`;
  } else if (!trimmed.startsWith("http")) {
    url = `https://www.youtube.com/@${trimmed}`;
  }

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return null;
    const html = await res.text();
    const idMatch =
      html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/) ||
      html.match(/channel_id=(UC[a-zA-Z0-9_-]{22})/) ||
      html.match(/itemprop="identifier"\s+content="(UC[a-zA-Z0-9_-]{22})"/);
    const titleMatch = html.match(/<meta property="og:title" content="([^"]+)"/);

    if (idMatch) {
      return {
        channelId: idMatch[1],
        titleHint: titleMatch ? decodeEntities(titleMatch[1]) : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function scanChannelViaZeroQuotaRss(channelId: string): Promise<{
  channelTitle: string;
  avgViews: number;
  latestVideos: WatchlistVideoItem[];
} | null> {
  try {
    const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(
      channelId
    )}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) return null;
    const xml = await res.text();
    if (!xml.includes("<feed")) return null;

    const feedHeader = xml.split("<entry>")[0] ?? "";
    const channelTitleMatch = feedHeader.match(/<title>([\s\S]*?)<\/title>/);
    const channelTitle = channelTitleMatch
      ? decodeEntities(channelTitleMatch[1])
      : channelId;

    const entryBlocks = xml.split("<entry>").slice(1);
    const rawVideos: Array<{
      videoId: string;
      title: string;
      publishedAt: string;
      thumbnailUrl: string;
      views: number;
      viewsPerDay: number;
    }> = [];

    const nowMs = Date.now();
    for (const raw of entryBlocks) {
      const entry = raw.split("</entry>")[0] ?? raw;
      const vidMatch = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
      const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/);
      const pubMatch = entry.match(/<published>([^<]+)<\/published>/);
      const viewsMatch = entry.match(/<media:statistics\s+views="(\d+)"/);
      const thumbMatch = entry.match(/<media:thumbnail\s+url="([^"]+)"/);

      if (!vidMatch || !titleMatch) continue;
      const videoId = vidMatch[1].trim();
      const publishedAt = pubMatch ? pubMatch[1].trim() : new Date().toISOString();
      const views = viewsMatch ? Number(viewsMatch[1]) : 0;
      const ageDays = Math.max(
        0.25,
        (nowMs - new Date(publishedAt).getTime()) / (1000 * 3600 * 24)
      );

      rawVideos.push({
        videoId,
        title: decodeEntities(titleMatch[1]),
        publishedAt,
        thumbnailUrl:
          thumbMatch?.[1] ?? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        views,
        viewsPerDay: Math.round(views / ageDays),
      });
    }

    const totalViews = rawVideos.reduce((acc, v) => acc + v.views, 0);
    const avgViews =
      rawVideos.length > 0 ? Math.max(1, Math.round(totalViews / rawVideos.length)) : 1;

    const latestVideos: WatchlistVideoItem[] = rawVideos.map((v) => ({
      ...v,
      outlierVsChannelAvg: Math.round((v.views / avgViews) * 10) / 10,
    }));

    return {
      channelTitle,
      avgViews,
      latestVideos,
    };
  } catch {
    return null;
  }
}
