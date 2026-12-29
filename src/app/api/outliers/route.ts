import { recordSearchHistory } from "@/lib/db";
import type { CountryCode, DurationTier, PublishedWindow } from "@/lib/types";
import { searchOutlierVideos } from "@/lib/youtube-api";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      query?: string;
      country?: CountryCode;
      durationTier?: DurationTier;
      publishedWindow?: PublishedWindow;
      maxSubscribers?: number;
      maxChannelAgeMonths?: number;
      minOutlierMultiplier?: number;
      maxResults?: number;
      forceRefresh?: boolean;
    };

    const query = (body.query ?? "").trim();
    if (!query) {
      return Response.json(
        { error: "Vui lòng nhập từ khóa hoặc chọn ngách để quét Outlier." },
        { status: 400 }
      );
    }

    const country = body.country ?? "US";
    const res = await searchOutlierVideos({
      query,
      country,
      durationTier: body.durationTier ?? "all",
      publishedWindow: body.publishedWindow ?? "30d",
      maxSubscribers: body.maxSubscribers,
      maxChannelAgeMonths: body.maxChannelAgeMonths,
      minOutlierMultiplier: body.minOutlierMultiplier,
      maxResults: body.maxResults ?? 35,
      forceRefresh: body.forceRefresh ?? false,
    });

    recordSearchHistory(
      "outlier",
      query,
      country,
      {
        durationTier: body.durationTier ?? "all",
        publishedWindow: body.publishedWindow ?? "30d",
        maxSubscribers: body.maxSubscribers,
        maxChannelAgeMonths: body.maxChannelAgeMonths,
        minOutlierMultiplier: body.minOutlierMultiplier,
      },
      res.items.length
    );

    return Response.json(res);
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error ? err.message : "Lỗi không xác định khi quét Outlier",
      },
      { status: 500 }
    );
  }
}
