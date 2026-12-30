import { MARKETS } from "./constants";
import { getAISettings, getCachedPayload, setCachedPayload } from "./db";
import {
  buildInstantSmartStrategy,
  type StrategyRequestInput,
  type VideoDirectionPlan,
  type VideoStrategyResponse,
} from "./video-strategy-shared";

export type {
  StrategyRequestInput,
  VideoDirectionPlan,
  VideoStrategyResponse,
};

function extractJsonObj(rawText: string): Record<string, unknown> | null {
  const cleaned = rawText
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

export async function generateVideoStrategy(
  input: StrategyRequestInput
): Promise<VideoStrategyResponse> {
  const instant = buildInstantSmartStrategy(input);
  if (!input.useAi) {
    return instant;
  }

  const topSig = [
    ...(input.outliers ?? []).slice(0, 4).map((o) => o.title.slice(0, 30)),
    ...(input.keywords ?? []).slice(0, 4).map((k) => k.keyword.slice(0, 30)),
  ].join("|");
  const cacheKey = `vid_strategy_ai:${input.country}:${input.query.toLowerCase()}:${topSig.slice(0, 100)}`;

  if (!input.forceRefresh) {
    const cached = getCachedPayload<VideoStrategyResponse>(cacheKey, 0);
    if (cached) return cached;
  }

  const settings = getAISettings(true);
  if (!settings.hasApiKey || !settings.rawApiKey) {
    return instant;
  }

  const market = MARKETS[input.country] ?? MARKETS.US;
  const outlierContext =
    input.outliers && input.outliers.length > 0
      ? input.outliers
          .slice(0, 6)
          .map(
            (v, i) =>
              `${i + 1}. "${v.title}" (${v.outlierMultiplier}x Outlier, ${v.views} views, ${v.subscribers} subs, kênh ${v.channelAgeMonths} tháng, ${Math.round(v.durationSeconds / 60)} phút)`
          )
          .join("\n")
      : "Không có dữ liệu video.";

  const keywordContext =
    input.keywords && input.keywords.length > 0
      ? input.keywords
          .slice(0, 8)
          .map(
            (k, i) =>
              `${i + 1}. "${k.keyword}" (Curiosity: ${k.curiosityScore}, SEO: ${k.seoOpportunityScore ?? "N/A"}, RPM ~$${k.estimatedRpm})`
          )
          .join("\n")
      : "Không có danh sách từ khóa phụ.";

  const systemPrompt = `Bạn là Giám đốc Sản xuất Kênh YouTube Faceless quốc tế (chuyên tư vấn hướng làm video thực chiến cho creator Việt Nam đánh thị trường ${market.name} - ngôn ngữ ${market.languageName}).
Dựa trên kết quả tìm kiếm thực tế vừa thu được, hãy thiết kế 3 HƯỚNG LÀM VIDEO (Video Production Directions) cụ thể, khác biệt nhau và dễ triển khai bằng AI/Faceless nhất.
Trả về DUY NHẤT một JSON hợp lệ theo cấu trúc:
{
  "marketInsightVi": "Nhận định ngắn gọn về tệp khán giả & mức RPM của kết quả này tại ${market.name}",
  "winningPatternSummaryVi": "Đúc kết điểm chung giúp các kết quả top đầu nổ view (thời lượng, tâm lý tiêu đề, khoảng trống ngách)",
  "recommendedUploadCadenceVi": "Lời khuyên tần suất đăng & phối hợp Long-form/Shorts cho ngách này",
  "directions": [
    {
      "id": "ai-dir-1",
      "angleBadgeVi": "Hướng 1 • Bắt sóng công thức nổ view",
      "strategyNameVi": "Tên hướng tiếp cận bằng tiếng Việt",
      "whyThisWorksVi": "Lý do hướng này dễ cắn đề xuất cho kênh mới",
      "suggestedTitleTargetLang": "Tiêu đề hấp dẫn chuẩn bản xứ viết bằng ${market.languageName}",
      "suggestedTitleVi": "Dịch nghĩa tiêu đề sang tiếng Việt",
      "thumbnailTextTargetLang": "2-4 từ cực gắt trên Thumbnail bằng ${market.languageName}",
      "thumbnailVisualGuideVi": "Mô tả chi tiết bố cục, hình ảnh, màu sắc Thumbnail bằng tiếng Việt",
      "targetDurationVi": "Thời lượng vàng đề xuất (VD: 11 - 14 phút bật 2 Mid-roll Ads)",
      "estimatedRpm": 12.5,
      "hook30sScriptVi": "Kịch bản chi tiết 30 giây mở đầu (giải thích từng câu dẫn và hình ảnh đi kèm bằng tiếng Việt)",
      "chaptersVi": ["Chương 1...", "Chương 2...", "Chương 3...", "Chương 4...", "Chương 5..."],
      "productionWorkflowVi": {
        "visualStyle": "Cách tạo hình ảnh/footage Faceless cụ thể (AI image prompt style, B-roll, chart, map...)",
        "voiceAndPacing": "Tông giọng AI Voiceover, tốc độ đọc và nhạc nền phù hợp",
        "editingRetentionTip": "Mẹo dựng giữ chân khán giả (AVD) không rời mắt"
      }
    }
  ]
}
Bắt buộc mảng "directions" có đúng 3 hướng làm video khác nhau (Hướng 1: Ăn theo công thức đang viral nhất, Hướng 2: Khai thác góc khuất/nghịch lý ít cạnh tranh, Hướng 3: Video dài cày Watchtime/RPM cao kèm phễu Shorts).`;

  const userPrompt = `Từ khóa tìm kiếm: "${input.query}" | Thị trường: ${market.name} (${market.languageName})
Kết quả Video Outlier nổi bật vừa quét được:
${outlierContext}

Kết quả Từ khóa SEO mở rộng:
${keywordContext}`;

  try {
    let rawResponseText = "";
    let actualModelUsed = settings.model;

    if (settings.provider === "gemini") {
      const requestedModel =
        !settings.model ||
        settings.model === "gemini-2.5-flash" ||
        settings.model === "gemini-flash-latest"
          ? "gemini-3-flash-preview"
          : settings.model;
      const modelsToTry = Array.from(
        new Set([
          requestedModel,
          "gemini-3-flash-preview",
          "gemini-flash-lite-latest",
        ])
      );

      for (const candidateModel of modelsToTry) {
        const isLite = candidateModel.includes("lite");
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          candidateModel
        )}:generateContent?key=${encodeURIComponent(settings.rawApiKey)}`;

        try {
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [{ role: "user", parts: [{ text: userPrompt }] }],
              generationConfig: {
                temperature: 0.72,
                responseMimeType: "application/json",
                ...(!isLite ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
              },
            }),
            signal: AbortSignal.timeout(16000),
          });

          if (res.ok) {
            const data = (await res.json()) as {
              candidates?: Array<{
                content?: {
                  parts?: Array<{ text?: string; thought?: boolean }>;
                };
              }>;
            };
            const parts = data.candidates?.[0]?.content?.parts ?? [];
            rawResponseText = parts
              .filter((p) => !p.thought && typeof p.text === "string")
              .map((p) => p.text)
              .join("\n");
            actualModelUsed = candidateModel;
            if (rawResponseText.trim()) break;
          }
          if (![400, 404, 429, 500, 503].includes(res.status)) {
            throw new Error(`Gemini HTTP ${res.status}`);
          }
        } catch {
          // Try next fast fallback model
        }
      }
    } else {
      const baseUrl =
        settings.provider === "openai"
          ? "https://api.openai.com/v1"
          : (settings.baseUrl || "https://openrouter.ai/api/v1").replace(
              /\/+$/,
              ""
            );
      const model =
        settings.model ||
        (settings.provider === "openai" ? "gpt-4o-mini" : "deepseek/deepseek-chat");

      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${settings.rawApiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.72,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(26000),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        rawResponseText = data.choices?.[0]?.message?.content ?? "";
      }
    }

    const parsed = extractJsonObj(rawResponseText);
    if (
      !parsed ||
      !Array.isArray(parsed.directions) ||
      parsed.directions.length === 0
    ) {
      return instant;
    }

    const aiDirections: VideoDirectionPlan[] = parsed.directions
      .slice(0, 3)
      .map((d: Record<string, unknown>, idx: number) => {
        const fb = instant.directions[idx] ?? instant.directions[0];
        const wf =
          d.productionWorkflowVi && typeof d.productionWorkflowVi === "object"
            ? (d.productionWorkflowVi as Record<string, unknown>)
            : {};
        return {
          id: String(d.id ?? `ai-dir-${idx + 1}`),
          angleBadgeVi: String(d.angleBadgeVi ?? fb.angleBadgeVi),
          strategyNameVi: String(d.strategyNameVi ?? fb.strategyNameVi),
          whyThisWorksVi: String(d.whyThisWorksVi ?? fb.whyThisWorksVi),
          suggestedTitleTargetLang: String(
            d.suggestedTitleTargetLang ?? fb.suggestedTitleTargetLang
          ),
          suggestedTitleVi: String(d.suggestedTitleVi ?? fb.suggestedTitleVi),
          thumbnailTextTargetLang: String(
            d.thumbnailTextTargetLang ?? fb.thumbnailTextTargetLang
          ),
          thumbnailVisualGuideVi: String(
            d.thumbnailVisualGuideVi ?? fb.thumbnailVisualGuideVi
          ),
          targetDurationVi: String(d.targetDurationVi ?? fb.targetDurationVi),
          estimatedRpm: Number(d.estimatedRpm) || fb.estimatedRpm,
          hook30sScriptVi: String(d.hook30sScriptVi ?? fb.hook30sScriptVi),
          chaptersVi: Array.isArray(d.chaptersVi)
            ? d.chaptersVi.map(String)
            : fb.chaptersVi,
          productionWorkflowVi: {
            visualStyle: String(
              wf.visualStyle ?? fb.productionWorkflowVi.visualStyle
            ),
            voiceAndPacing: String(
              wf.voiceAndPacing ?? fb.productionWorkflowVi.voiceAndPacing
            ),
            editingRetentionTip: String(
              wf.editingRetentionTip ??
                fb.productionWorkflowVi.editingRetentionTip
            ),
          },
        };
      });

    const response: VideoStrategyResponse = {
      query: input.query,
      country: input.country,
      marketInsightVi: String(parsed.marketInsightVi ?? instant.marketInsightVi),
      winningPatternSummaryVi: String(
        parsed.winningPatternSummaryVi ?? instant.winningPatternSummaryVi
      ),
      recommendedUploadCadenceVi: String(
        parsed.recommendedUploadCadenceVi ?? instant.recommendedUploadCadenceVi
      ),
      directions: aiDirections,
      generatedBy: "ai",
      modelUsed: actualModelUsed,
    };

    setCachedPayload(cacheKey, "video_strategy", response, 48);
    return response;
  } catch {
    return instant;
  }
}
