import { recordSearchHistory } from "@/lib/db";
import type { CountryCode } from "@/lib/types";
import { deepAnalyzeKeywordsSeo } from "@/lib/youtube-api";
import { mineAutocompleteKeywords } from "@/lib/youtube-autocomplete";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      mode?: "autocomplete" | "deep_seo";
      seed?: string;
      keywords?: string[];
      country?: CountryCode;
      includeAlphabet?: boolean;
      includeCuriosityHooks?: boolean;
      forceRefresh?: boolean;
    };

    const country = body.country ?? "US";

    if (body.mode === "deep_seo") {
      const keywords = Array.isArray(body.keywords) ? body.keywords : [];
      if (keywords.length === 0) {
        return Response.json(
          { error: "Vui lòng chọn ít nhất 1 từ khóa để phân tích sâu SEO." },
          { status: 400 }
        );
      }

      const deepRes = await deepAnalyzeKeywordsSeo({
        keywords,
        country,
        forceRefresh: body.forceRefresh ?? false,
      });

      return Response.json(deepRes);
    }

    const seed = (body.seed ?? "").trim();
    if (!seed) {
      return Response.json(
        { error: "Vui lòng nhập từ khóa hạt giống (seed keyword)." },
        { status: 400 }
      );
    }

    const mined = await mineAutocompleteKeywords({
      seed,
      country,
      includeAlphabet: body.includeAlphabet ?? true,
      includeCuriosityHooks: body.includeCuriosityHooks ?? true,
      forceRefresh: body.forceRefresh ?? false,
    });

    recordSearchHistory(
      "keyword",
      seed,
      country,
      {
        includeAlphabet: body.includeAlphabet ?? true,
        includeCuriosityHooks: body.includeCuriosityHooks ?? true,
      },
      mined.items.length
    );

    return Response.json(mined);
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error ? err.message : "Lỗi khi đào từ khóa SEO",
      },
      { status: 500 }
    );
  }
}
