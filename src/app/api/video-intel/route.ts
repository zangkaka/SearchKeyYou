import { runAIFacelessStudio } from "@/lib/ai-service";
import { fetchVideoTranscriptAndHiddenTags } from "@/lib/transcript";
import type { CountryCode } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      videoId?: string;
      titleOrKeyword: string;
      country?: CountryCode;
      description?: string;
      tags?: string[];
      outlierMultiplier?: number;
      views?: number;
      subscribers?: number;
      durationSeconds?: number;
      includeAi?: boolean;
      forceRefresh?: boolean;
    };

    const country = body.country ?? "US";
    const extras = body.videoId
      ? await fetchVideoTranscriptAndHiddenTags(body.videoId)
      : {
          videoId: "",
          hiddenTags: [],
          shortDescription: "",
          openingHook30s: "",
          fullTranscriptText: "",
          segments: [],
        };

    const mergedTags = Array.from(
      new Set([...(body.tags ?? []), ...extras.hiddenTags])
    );

    const aiAnalysis =
      body.includeAi !== false
        ? await runAIFacelessStudio({
            titleOrKeyword: body.titleOrKeyword,
            country,
            description: body.description || extras.shortDescription,
            tags: mergedTags,
            openingHook30s: extras.openingHook30s,
            transcriptExcerpt: extras.fullTranscriptText.slice(0, 2200),
            outlierMultiplier: body.outlierMultiplier,
            views: body.views,
            subscribers: body.subscribers,
            durationSeconds: body.durationSeconds,
            forceRefresh: body.forceRefresh ?? false,
          })
        : null;

    return Response.json({
      extras: {
        ...extras,
        hiddenTags: mergedTags,
      },
      aiAnalysis,
    });
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Lỗi khi bóc tách dữ liệu chuyên sâu",
      },
      { status: 500 }
    );
  }
}
