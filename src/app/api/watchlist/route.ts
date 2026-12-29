import {
  deleteWatchlistChannel,
  listWatchlistChannels,
  upsertWatchlistChannel,
} from "@/lib/db";
import type { CountryCode } from "@/lib/types";
import { enrichChannelMetadata1Quota } from "@/lib/youtube-api";
import {
  resolveChannelIdFromInput,
  scanChannelViaZeroQuotaRss,
} from "@/lib/youtube-rss";
import { connection } from "next/server";

export async function GET() {
  await connection();
  return Response.json({ channels: listWatchlistChannels() });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action: "add" | "refresh_one" | "refresh_all";
      channelInput?: string;
      channelId?: string;
      channelTitle?: string;
      thumbnailUrl?: string;
      country?: CountryCode;
      niche?: string;
      subscriberCount?: number;
      channelPublishedAt?: string;
      notes?: string;
    };

    if (body.action === "refresh_all") {
      const current = listWatchlistChannels();
      for (const ch of current) {
        if (ch.channelId.startsWith("UC_demo_")) continue;
        const rss = await scanChannelViaZeroQuotaRss(ch.channelId);
        const enriched = await enrichChannelMetadata1Quota(ch.channelId);
        if (rss || enriched) {
          upsertWatchlistChannel({
            channelId: ch.channelId,
            channelTitle:
              enriched?.channelTitle ?? rss?.channelTitle ?? ch.channelTitle,
            thumbnailUrl: enriched?.thumbnailUrl ?? ch.thumbnailUrl,
            country: ch.country,
            niche: ch.niche,
            subscriberCount: enriched?.subscriberCount ?? ch.subscriberCount,
            videoCount: enriched?.videoCount ?? ch.videoCount,
            channelPublishedAt:
              enriched?.channelPublishedAt ?? ch.channelPublishedAt,
            avgViews: rss?.avgViews ?? ch.avgViews,
            latestVideos: rss?.latestVideos ?? ch.latestVideos,
            notes: ch.notes,
          });
        }
      }
      return Response.json({ channels: listWatchlistChannels() });
    }

    if (body.action === "refresh_one" && body.channelId) {
      const existing = listWatchlistChannels().find(
        (c) => c.channelId === body.channelId
      );
      if (existing && !existing.channelId.startsWith("UC_demo_")) {
        const rss = await scanChannelViaZeroQuotaRss(existing.channelId);
        const enriched = await enrichChannelMetadata1Quota(existing.channelId);
        upsertWatchlistChannel({
          channelId: existing.channelId,
          channelTitle:
            enriched?.channelTitle ??
            rss?.channelTitle ??
            existing.channelTitle,
          thumbnailUrl: enriched?.thumbnailUrl ?? existing.thumbnailUrl,
          country: existing.country,
          niche: existing.niche,
          subscriberCount:
            enriched?.subscriberCount ?? existing.subscriberCount,
          videoCount: enriched?.videoCount ?? existing.videoCount,
          channelPublishedAt:
            enriched?.channelPublishedAt ?? existing.channelPublishedAt,
          avgViews: rss?.avgViews ?? existing.avgViews,
          latestVideos: rss?.latestVideos ?? existing.latestVideos,
          notes: existing.notes,
        });
      }
      return Response.json({ channels: listWatchlistChannels() });
    }

    // Add channel to Watchlist (either from Outlier card or manual @handle / URL / UC... ID)
    let targetChannelId = body.channelId?.trim() ?? "";
    let titleHint = body.channelTitle?.trim();

    if (!targetChannelId && body.channelInput) {
      const resolved = await resolveChannelIdFromInput(body.channelInput);
      if (!resolved) {
        return Response.json(
          {
            error:
              "Không tìm thấy Channel ID (UC...) từ đường dẫn/@handle này. Hãy nhập đúng Channel ID dạng UC... hoặc URL kênh YouTube.",
          },
          { status: 400 }
        );
      }
      targetChannelId = resolved.channelId;
      titleHint = titleHint || resolved.titleHint;
    }

    if (!targetChannelId) {
      return Response.json(
        { error: "Thiếu Channel ID hoặc đường dẫn kênh" },
        { status: 400 }
      );
    }

    const isDemo = targetChannelId.startsWith("UC_demo_");
    const rss = isDemo
      ? null
      : await scanChannelViaZeroQuotaRss(targetChannelId);
    const enriched = isDemo
      ? null
      : await enrichChannelMetadata1Quota(targetChannelId);

    const record = upsertWatchlistChannel({
      channelId: targetChannelId,
      channelTitle:
        enriched?.channelTitle ??
        rss?.channelTitle ??
        titleHint ??
        targetChannelId,
      thumbnailUrl: enriched?.thumbnailUrl ?? body.thumbnailUrl ?? "",
      country: body.country ?? "US",
      niche: body.niche ?? "",
      subscriberCount: enriched?.subscriberCount ?? body.subscriberCount ?? 0,
      videoCount: enriched?.videoCount ?? 0,
      channelPublishedAt:
        enriched?.channelPublishedAt ?? body.channelPublishedAt ?? null,
      avgViews: rss?.avgViews ?? 0,
      latestVideos: rss?.latestVideos ?? [],
      notes: body.notes ?? "",
    });

    return Response.json({
      channel: record,
      channels: listWatchlistChannels(),
    });
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error ? err.message : "Lỗi khi cập nhật Channel Watchlist",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (id) {
    deleteWatchlistChannel(id);
  }
  return Response.json({ channels: listWatchlistChannels() });
}
