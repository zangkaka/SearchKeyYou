import { detectNicheAndRpm, MARKETS, NICHE_PRESETS } from "./constants";
import { getAISettings, getCachedPayload, setCachedPayload } from "./db";
import type { AIStudioAnalysis, CountryCode } from "./types";

export interface AnalyzeTargetInput {
  titleOrKeyword: string;
  country: CountryCode;
  description?: string;
  tags?: string[];
  openingHook30s?: string;
  transcriptExcerpt?: string;
  outlierMultiplier?: number;
  views?: number;
  subscribers?: number;
  durationSeconds?: number;
  forceRefresh?: boolean;
}

function buildHeuristicFallbackAnalysis(
  input: AnalyzeTargetInput
): AIStudioAnalysis {
  const market = MARKETS[input.country] ?? MARKETS.US;
  const niche = detectNicheAndRpm(
    `${input.titleOrKeyword} ${(input.tags ?? []).join(" ")}`,
    input.country,
    input.durationSeconds ?? 720
  );
  const matchedPreset = NICHE_PRESETS.find((p) => p.id === niche.nicheId);

  const hasNumbers = /\d+/.test(input.titleOrKeyword);
  const hasQuestion = /\?|\b(why|how|what|who|warum|pourquoi|por qué|なぜ|왜)\b/i.test(
    input.titleOrKeyword
  );

  const riskNote =
    niche.demonetizationRisk === "high"
      ? "Chủ đề có yếu tố nhạy cảm (tội phạm/bạo lực/bi kịch). Tuyệt đối không dùng từ ngữ máu me ở tiêu đề và 45 giây đầu tiên; thêm cảnh báo tư liệu giáo dục để tránh vàng tiền (Limited Ads)."
      : niche.demonetizationRisk === "medium"
        ? matchedPreset?.riskNoteVi ??
          "Lưu ý giữ giọng điệu phân tích trung lập, dẫn nguồn báo chí/khoa học để đảm bảo an toàn AdSense Âu-Mỹ."
        : matchedPreset?.riskNoteVi ??
          "Chủ đề an toàn thương hiệu (Brand-safe), rất hút quảng cáo CPM cao tại thị trường Tier-1.";

  const baseTopic = input.titleOrKeyword
    .replace(/\([^)]*\)/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .trim();

  const lang = market.languageCode;
  const replicatedIdeas =
    lang === "de"
      ? [
          {
            targetLangTitle: `Warum niemand über ${baseTopic} spricht (Die ganze Wahrheit)`,
            viTitleTranslation: `Tại sao không ai nói về ${baseTopic} (Toàn bộ sự thật)`,
            thumbnailTextTargetLang: "DAS GEHEIMNIS",
            thumbnailConceptVi:
              "Chân dung/đối tượng chính bên phải độ tương phản cao, nền tối, chữ vàng lớn 2 từ bên trái + mũi tên đỏ chỉ chi tiết ẩn.",
          },
          {
            targetLangTitle: `Aufstieg und Fall: Was wirklich mit ${baseTopic} geschah`,
            viTitleTranslation: `Trỗi dậy và Sụp đổ: Điều gì thực sự đã xảy ra với ${baseTopic}`,
            thumbnailTextTargetLang: "ALLES VERLOREN",
            thumbnailConceptVi:
              "Chia đôi khung hình Trước (rực rỡ) / Sau (tối đen trắng), biểu đồ lao dốc màu đỏ.",
          },
          {
            targetLangTitle: `7 düstere Fakten über ${baseTopic}, die man dir verschweigt`,
            viTitleTranslation: `7 sự thật tăm tối về ${baseTopic} mà người ta giấu bạn`,
            thumbnailTextTargetLang: "99% WISSEN ES NICHT",
            thumbnailConceptVi:
              "Tài liệu bị làm mờ một dòng chữ với kính lúp phóng to điểm mấu chốt.",
          },
        ]
      : lang === "ja"
        ? [
            {
              targetLangTitle: `【ゆっくり解説】誰も語らない「${baseTopic}」の闇と衝撃の真実`,
              viTitleTranslation: `[Giải thích chi tiết] Bóng tối và sự thật gây sốc đằng sau "${baseTopic}" không ai kể`,
              thumbnailTextTargetLang: "衝撃の真実",
              thumbnailConceptVi:
                "Bố cục đặc trưng Nhật Bản: Ảnh tư liệu trung tâm + viền chữ lớn màu Đỏ/Vàng tương phản cực mạnh.",
            },
            {
              targetLangTitle: `なぜ「${baseTopic}」は崩壊したのか？歴史から消された理由`,
              viTitleTranslation: `Tại sao "${baseTopic}" sụp đổ? Lý do bị xóa khỏi lịch sử`,
              thumbnailTextTargetLang: "消された歴史",
              thumbnailConceptVi:
                "Nền đen cổ điển, nhân vật/biểu tượng bị gạch đỏ kèm dấu hỏi chấm lớn.",
            },
          ]
        : [
            {
              targetLangTitle: `Why Nobody Talks About ${baseTopic} (The Untold Story)`,
              viTitleTranslation: `Tại sao không ai nhắc tới ${baseTopic} (Câu chuyện chưa từng kể)`,
              thumbnailTextTargetLang: "NOBODY KNEW THIS",
              thumbnailConceptVi:
                "Một chủ thể trung tâm sắc nét trên nền tối sâu, 3 từ chữ trắng/vàng in đậm góc trái tạo khoảng trống tò mò (Curiosity Gap).",
            },
            {
              targetLangTitle: `The Quiet Collapse Behind ${baseTopic} Explained`,
              viTitleTranslation: `Sự sụp đổ âm thầm đằng sau ${baseTopic} được giải mã`,
              thumbnailTextTargetLang: "IT'S HAPPENING",
              thumbnailConceptVi:
                "Biểu đồ hoặc bản đồ 3D phát sáng vùng tâm điểm màu đỏ cam trên nền xanh đen điện ảnh.",
            },
            {
              targetLangTitle: `How One Hidden Mistake Changed ${baseTopic} Forever`,
              viTitleTranslation: `Một sai lầm ẩn giấu đã thay đổi ${baseTopic} mãi mãi như thế nào`,
              thumbnailTextTargetLang: "1 FATAL FLAW",
              thumbnailConceptVi:
                "Cận cảnh chi tiết nhỏ được khoanh tròn đỏ kèm ánh sáng tương phản mạnh, không nhồi quá 3 chữ.",
            },
            {
              targetLangTitle: `What Really Happened To ${baseTopic}? (Full Documentary)`,
              viTitleTranslation: `Điều gì thực sự đã xảy ra với ${baseTopic}? (Phim tài liệu đầy đủ)`,
              thumbnailTextTargetLang: "THE DARK TRUTH",
              thumbnailConceptVi:
                "Phong cách phim tài liệu Netflix: ảnh tư liệu film-grain, ánh sáng viền ấm, chữ serif trang trọng.",
            },
            {
              targetLangTitle: `7 Disturbing Realities of ${baseTopic} You Never Noticed`,
              viTitleTranslation: `7 thực tế đáng kinh ngạc về ${baseTopic} mà bạn chưa từng để ý`,
              thumbnailTextTargetLang: "LOOK CLOSER",
              thumbnailConceptVi:
                "Hiệu ứng trước/sau hoặc chi tiết phóng đại gây bất ngờ ngay trong 0.5 giây lướt trang chủ.",
            },
          ];

  return {
    viSummaryAndCulture: `Chủ đề "${input.titleOrKeyword}" thuộc nhóm ngách [${niche.nicheVi}] tại thị trường ${market.name} (${market.languageName}). Khán giả ${market.code} đặc biệt chuộng lối kể chuyện phân tích chiều sâu (video essay / documentary) giải thích nguyên nhân gốc rễ thay vì tin tức bề nổi.`,
    whyItWentViralVi: `Tiêu đề đánh trúng khoảng trống tò mò (${hasQuestion ? "câu hỏi mở kích thích não bộ tìm câu trả lời" : "tuyên bố gây tò mò"}) ${hasNumbers ? "kết hợp con số cụ thể tạo độ tin cậy" : "kết hợp góc nhìn bí mật ít người biết"}${input.outlierMultiplier ? `, giúp video đạt hệ số nổ view ${input.outlierMultiplier}x so với lượng sub kênh` : ""}.`,
    facelessFeasibilityScore: 9,
    recommendedFacelessFormatVi:
      matchedPreset?.facelessFormat ??
      "Kể chuyện Faceless bằng AI Voiceover tự nhiên (ElevenLabs) + Ảnh minh họa AI / Tư liệu B-roll chuyển động chậm + Nhạc nền ambient giữ chân người xem > 8 phút.",
    openingHook30sAnalysisVi: input.openingHook30s
      ? `Bóc tách Hook 30s gốc từ phụ đề: "${input.openingHook30s.slice(0, 260)}..." -> Video vào thẳng nghịch lý ngay câu đầu tiên mà không chào hỏi dài dòng, đặt ra câu hỏi lớn khiến khán giả phải xem tiếp để biết kết cục.`
      : "Công thức Hook 30s đề xuất: (0-8s) Nêu một sự thật gây sốc hoặc nghịch lý trái ngược suy nghĩ số đông -> (8-20s) Chứng minh tầm quan trọng/quy mô vấn đề -> (20-30s) Mở vòng lặp tò mò (Open Loop) hứa hẹn tiết lộ nguyên nhân thật sự ở phần giữa video.",
    scriptOutlineVi: [
      "00:00 - 00:40 | The Cold Open Hook: Nêu nghịch lý lớn nhất, tuyệt đối không giới thiệu tên kênh.",
      "00:40 - 03:00 | Context & Stakes: Bối cảnh lịch sử/thực trạng dễ hiểu để khán giả chưa biết gì vẫn cuốn theo.",
      "03:00 - 06:30 | The Turning Point: Điểm bùng phát hoặc sai lầm bước ngoặt ít ai để ý (điểm đặt Mid-roll Ad #1).",
      "06:30 - 10:30 | Deep Analysis & Evidence: Dẫn chứng số liệu, câu chuyện nhân vật cụ thể giữ retention phẳng.",
      "10:30 - Kết | The Aftermath & Open Question: Bài học đắt giá + câu hỏi mở kích thích bình luận tăng đề xuất.",
    ],
    thumbnailFormulaVi: {
      visualPattern:
        "1 tiêu điểm duy nhất chiếm 60% khung hình (Rule of Thirds), loại bỏ chi tiết thừa gây rối trên màn hình điện thoại.",
      colorAndContrast:
        "Nền tối trầm (than chì / xanh đêm) làm nổi bật chủ thể sáng ấm và chữ Trắng/Vàng/Đỏ tương phản cao.",
      emotionTrigger:
        "Gợi cảm giác 'Bí mật vừa bị phơi bày' — chữ trên ảnh BỔ TRỢ tiêu đề chứ không lặp lại nguyên văn tiêu đề.",
    },
    demonetizationRiskLevel: niche.demonetizationRisk,
    demonetizationWarningVi: riskNote,
    replicatedIdeas,
    generatedBy: "heuristic",
  };
}

function extractJsonObject(rawText: string): Record<string, unknown> | null {
  const cleaned = rawText
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }
  try {
    return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
  } catch {
    return null;
  }
}

export async function runAIFacelessStudio(
  input: AnalyzeTargetInput
): Promise<AIStudioAnalysis> {
  const cacheKey = `ai_studio:${input.country}:${input.titleOrKeyword.toLowerCase().slice(0, 120)}`;
  if (!input.forceRefresh) {
    const cached = getCachedPayload<AIStudioAnalysis>(cacheKey, 0);
    if (cached) return cached;
  }

  const settings = getAISettings(true);
  if (!settings.hasApiKey || !settings.rawApiKey) {
    return buildHeuristicFallbackAnalysis(input);
  }

  const market = MARKETS[input.country] ?? MARKETS.US;
  const systemPrompt = `Bạn là chuyên gia chiến lược YouTube Faceless quốc tế (chuyên xây kênh US/UK/EU/JP RPM cao cho creator Việt Nam).
Trả về DUY NHẤT một JSON object hợp lệ (không markdown ngoài JSON) theo đúng cấu trúc:
{
  "viSummaryAndCulture": "Giải thích ý nghĩa chủ đề & bối cảnh tâm lý/văn hóa khán giả ${market.name} bằng tiếng Việt",
  "whyItWentViralVi": "Phân tích sâu công thức tâm lý khiến tiêu đề/chủ đề này nổ view",
  "facelessFeasibilityScore": 9,
  "recommendedFacelessFormatVi": "Định dạng sản xuất Faceless/AI tối ưu nhất (hình ảnh, voice, nhịp dựng)",
  "openingHook30sAnalysisVi": "Bóc tách 30s Hook mở đầu từ phụ đề gốc (hoặc viết mẫu 30s hook cực cuốn nếu không có phụ đề)",
  "scriptOutlineVi": ["Phần 1...", "Phần 2...", "Phần 3...", "Phần 4...", "Phần 5..."],
  "thumbnailFormulaVi": {
    "visualPattern": "Bố cục chủ thể trên Thumbnail",
    "colorAndContrast": "Phối màu & độ tương phản",
    "emotionTrigger": "Cảm xúc kích thích click (CTR)"
  },
  "demonetizationRiskLevel": "low",
  "demonetizationWarningVi": "Cảnh báo rủi ro bản quyền hoặc vàng tiền YouTube và cách lách an toàn",
  "replicatedIdeas": [
    {
      "targetLangTitle": "Tiêu đề biến tấu viết bằng ngôn ngữ ${market.languageName}",
      "viTitleTranslation": "Dịch nghĩa tiếng Việt chuẩn xác",
      "thumbnailTextTargetLang": "2-4 từ in trên Thumbnail bằng ${market.languageName}",
      "thumbnailConceptVi": "Mô tả hình ảnh Thumbnail bằng tiếng Việt"
    }
  ]
}
Yêu cầu: replicatedIdeas có đúng 5 phương án xuất sắc, tự nhiên như người bản xứ ${market.name}, không copy y hệt tiêu đề gốc.`;

  const userPrompt = `Phân tích Video/Từ khóa YouTube sau cho thị trường ${market.name} (${market.languageName}):
- Tiêu đề / Từ khóa: ${input.titleOrKeyword}
- Hệ số Outlier: ${input.outlierMultiplier ? `${input.outlierMultiplier}x (Views: ${input.views}, Subs: ${input.subscribers})` : "Chưa rõ"}
- Thời lượng: ${input.durationSeconds ? `${Math.round(input.durationSeconds / 60)} phút` : "8-15 phút"}
- Tags ẩn: ${(input.tags ?? []).slice(0, 20).join(", ") || "Không có"}
- Hook 30s đầu (từ Transcript): ${input.openingHook30s || "Không có phụ đề"}
- Trích đoạn nội dung/mô tả: ${(input.transcriptExcerpt || input.description || "").slice(0, 1800)}`;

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

      let geminiOk = false;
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
                temperature: 0.7,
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
            if (rawResponseText.trim()) {
              actualModelUsed = candidateModel;
              geminiOk = true;
              break;
            }
          }
          if (![400, 404, 429, 500, 503].includes(res.status)) {
            throw new Error(`Gemini HTTP ${res.status}`);
          }
        } catch {
          // Try next fast fallback model
        }
      }
      if (!geminiOk) {
        throw new Error("Gemini model unavailable");
      }
    } else {
      // OpenAI or OpenAI-compatible (OpenRouter, DeepSeek, Ollama, Groq...)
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
          temperature: 0.7,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(25000),
      });

      if (!res.ok) {
        throw new Error(`AI Provider HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      rawResponseText = data.choices?.[0]?.message?.content ?? "";
    }

    const parsed = extractJsonObject(rawResponseText);
    if (!parsed) throw new Error("Invalid AI JSON");

    const fallback = buildHeuristicFallbackAnalysis(input);
    const analysis: AIStudioAnalysis = {
      viSummaryAndCulture: String(
        parsed.viSummaryAndCulture ?? fallback.viSummaryAndCulture
      ),
      whyItWentViralVi: String(
        parsed.whyItWentViralVi ?? fallback.whyItWentViralVi
      ),
      facelessFeasibilityScore: Math.min(
        10,
        Math.max(
          1,
          Number(parsed.facelessFeasibilityScore) ||
            fallback.facelessFeasibilityScore
        )
      ),
      recommendedFacelessFormatVi: String(
        parsed.recommendedFacelessFormatVi ??
          fallback.recommendedFacelessFormatVi
      ),
      openingHook30sAnalysisVi: String(
        parsed.openingHook30sAnalysisVi ?? fallback.openingHook30sAnalysisVi
      ),
      scriptOutlineVi: Array.isArray(parsed.scriptOutlineVi)
        ? parsed.scriptOutlineVi.map(String)
        : fallback.scriptOutlineVi,
      thumbnailFormulaVi:
        parsed.thumbnailFormulaVi &&
        typeof parsed.thumbnailFormulaVi === "object"
          ? {
              visualPattern: String(
                (parsed.thumbnailFormulaVi as Record<string, unknown>)
                  .visualPattern ?? fallback.thumbnailFormulaVi.visualPattern
              ),
              colorAndContrast: String(
                (parsed.thumbnailFormulaVi as Record<string, unknown>)
                  .colorAndContrast ??
                  fallback.thumbnailFormulaVi.colorAndContrast
              ),
              emotionTrigger: String(
                (parsed.thumbnailFormulaVi as Record<string, unknown>)
                  .emotionTrigger ?? fallback.thumbnailFormulaVi.emotionTrigger
              ),
            }
          : fallback.thumbnailFormulaVi,
      demonetizationRiskLevel: ["low", "medium", "high"].includes(
        String(parsed.demonetizationRiskLevel)
      )
        ? (String(parsed.demonetizationRiskLevel) as "low" | "medium" | "high")
        : fallback.demonetizationRiskLevel,
      demonetizationWarningVi: String(
        parsed.demonetizationWarningVi ?? fallback.demonetizationWarningVi
      ),
      replicatedIdeas:
        Array.isArray(parsed.replicatedIdeas) &&
        parsed.replicatedIdeas.length > 0
          ? parsed.replicatedIdeas.map((item: Record<string, unknown>) => ({
              targetLangTitle: String(item.targetLangTitle ?? ""),
              viTitleTranslation: String(item.viTitleTranslation ?? ""),
              thumbnailTextTargetLang: String(
                item.thumbnailTextTargetLang ?? ""
              ),
              thumbnailConceptVi: String(item.thumbnailConceptVi ?? ""),
            }))
          : fallback.replicatedIdeas,
      generatedBy: "ai",
      modelUsed: actualModelUsed,
    };

    setCachedPayload(cacheKey, "ai_analysis", analysis, 72);
    return analysis;
  } catch {
    return buildHeuristicFallbackAnalysis(input);
  }
}
