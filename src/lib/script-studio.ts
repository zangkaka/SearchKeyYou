import { MARKETS } from "./constants";
import { getAISettings, getCachedPayload, setCachedPayload } from "./db";
import {
  SCRIPT_LENGTH_OPTIONS,
  VISUAL_STYLE_OPTIONS,
  type GeneratedScriptPackage,
  type ScriptLengthPreset,
  type ScriptSceneItem,
  type ScriptStudioInput,
  type VisualStylePreset,
} from "./script-studio-shared";

function extractJsonObject(rawText: string): Record<string, unknown> | null {
  const cleaned = rawText
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first === -1 || last === -1 || last <= first) return null;
  try {
    return JSON.parse(cleaned.slice(first, last + 1));
  } catch {
    return null;
  }
}

function buildFallbackScriptPackage(
  input: ScriptStudioInput,
  lengthPreset: ScriptLengthPreset,
  visualStyle: VisualStylePreset
): GeneratedScriptPackage {
  const market = MARKETS[input.country] ?? MARKETS.US;
  const styleCfg =
    VISUAL_STYLE_OPTIONS.find((s) => s.id === visualStyle) ??
    VISUAL_STYLE_OPTIONS[0];
  const lenCfg =
    SCRIPT_LENGTH_OPTIONS.find((l) => l.id === lengthPreset) ??
    SCRIPT_LENGTH_OPTIONS[1];
  const arFlag = `--ar ${lenCfg.aspectRatio}`;
  const topic = input.titleOrTopic.trim();

  const scenes: ScriptSceneItem[] = [
    {
      sceneNumber: 1,
      timestamp: "00:00 - 00:18",
      chapterTitleVi: "Cold Open Hook — Nghịch lý mở đầu",
      narrationTargetLang: `Most people believe they already know the story behind ${topic}. Yet buried beneath the official narrative lies a single overlooked detail that quietly changed everything.`,
      narrationVi: `Hầu hết mọi người tin rằng họ đã biết câu chuyện đằng sau ${topic}. Thế nhưng chôn vùi dưới những gì được kể lại là một chi tiết nhỏ bị bỏ qua đã âm thầm thay đổi tất cả.`,
      imagePromptEn: `Dramatic wide shot representing the hidden mystery of ${topic}, lone silhouette looking at a massive shadowy structure, ${styleCfg.promptSuffixEn} ${arFlag}`,
      motionAndSfxVi: "Zoom chậm vào trung tâm (100% -> 112%) + Tiếng trầm bass drop nhẹ & tiếng tích tắc đồng hồ.",
    },
    {
      sceneNumber: 2,
      timestamp: "00:18 - 00:42",
      chapterTitleVi: "Mở vòng lặp tò mò (Open Loop)",
      narrationTargetLang: `When researchers finally connected the dots, what they uncovered wasn't an accident at all. It was a chain reaction decades in the making—and its consequences are still unfolding right in front of us.`,
      narrationVi: `Khi các nhà nghiên cứu cuối cùng xâu chuỗi lại mọi dữ kiện, thứ họ phát hiện hoàn toàn không phải sự tình cờ. Đó là một phản ứng dây chuyền âm ỉ suốt nhiều thập kỷ.`,
      imagePromptEn: `Close-up of archival documents and glowing red connecting lines on a dark wooden desk illustrating ${topic}, ${styleCfg.promptSuffixEn} ${arFlag}`,
      motionAndSfxVi: "Pan ngang từ trái sang phải + SFX tiếng lật giấy & âm riser chuyển chương.",
    },
    {
      sceneNumber: 3,
      timestamp: "00:42 - 02:30",
      chapterTitleVi: "Chương 1 — Bối cảnh & Khởi nguồn",
      narrationTargetLang: `To understand how we got here, we have to rewind to the exact moment the foundation was laid. Back then, optimism blinded almost everyone in the room to one critical flaw.`,
      narrationVi: `Để hiểu vì sao mọi chuyện đi đến bước này, chúng ta phải quay ngược về đúng khoảnh khắc nền móng đầu tiên được đặt xuống.`,
      imagePromptEn: `Historical atmospheric establishing scene showing the early era and origins of ${topic}, warm golden hour light contrasting deep shadows, ${styleCfg.promptSuffixEn} ${arFlag}`,
      motionAndSfxVi: "Ken Burns zoom out mở rộng không gian + Nhạc nền dark-ambient bắt đầu vào nhịp.",
    },
    {
      sceneNumber: 4,
      timestamp: "02:30 - 05:15",
      chapterTitleVi: "Chương 2 — Bước ngoặt âm thầm (Trước Mid-roll #1)",
      narrationTargetLang: `Everything seemed unstoppable on the surface. Beneath that calm exterior, pressure was building at an alarming rate—waiting for a single spark. And what happened next caught even insiders off guard.`,
      narrationVi: `Bề ngoài mọi thứ tưởng như không thể ngăn cản, nhưng bên dưới lớp vỏ yên ắng đó áp lực đang tích tụ chờ một tia lửa duy nhất.`,
      imagePromptEn: `Symbolic visual of a hairline crack forming across a monumental pillar related to ${topic}, dramatic rim light, tension-filled atmosphere, ${styleCfg.promptSuffixEn} ${arFlag}`,
      motionAndSfxVi: "Rung nhẹ khung hình tinh tế + SFX tiếng nứt vỡ trầm giữ chân trước điểm quảng cáo Mid-roll.",
    },
    {
      sceneNumber: 5,
      timestamp: "05:15 - 08:20",
      chapterTitleVi: "Chương 3 — Sự thật phơi bày & Hệ lụy",
      narrationTargetLang: `Once the first domino fell, there was no turning back. Every attempt to contain the fallout only accelerated the shift, revealing who truly held the leverage behind the scenes.`,
      narrationVi: `Một khi quân domino đầu tiên đổ xuống, không còn đường lui. Mọi nỗ lực che đậy chỉ càng làm lộ rõ ai mới là người nắm quyền kiểm soát thực sự.`,
      imagePromptEn: `Row of dark monolithic dominoes falling in slow motion inside a grand dimly lit hall symbolizing ${topic}, volumetric light rays, ${styleCfg.promptSuffixEn} ${arFlag}`,
      motionAndSfxVi: "Chuyển cảnh cắt nhanh theo nhịp trống trầm + Highlight số liệu quan trọng trên màn hình.",
    },
    {
      sceneNumber: 6,
      timestamp: "08:20 - 10:30",
      chapterTitleVi: "Chương 4 — Bài học & Câu hỏi mở kéo bình luận",
      narrationTargetLang: `Looking back today, the real lesson of ${topic} isn't just about what went wrong—it's how easily the exact same pattern repeats whenever nobody is paying attention. Which brings us to one final question: are we watching history repeat itself right now?`,
      narrationVi: `Nhìn lại hôm nay, bài học thật sự của ${topic} là khuôn mẫu đó dễ dàng lặp lại đến mức nào khi không ai chú ý. Liệu lịch sử có đang lặp lại ngay lúc này?`,
      imagePromptEn: `Epic contemplative final shot overlooking a vast horizon at dusk symbolizing the lasting legacy of ${topic}, cinematic atmosphere, ${styleCfg.promptSuffixEn} ${arFlag}`,
      motionAndSfxVi: "Fade nhạc êm dần + Hiện màn hình End-screen trỏ sang video tiếp theo cùng chủ đề.",
    },
  ];

  const cleanVoiceoverText = scenes
    .map((s) => s.narrationTargetLang)
    .join("\n\n");

  const words = cleanVoiceoverText.split(/\s+/).filter(Boolean).length;
  const thumbOverlay = input.thumbnailTextHint || "THE UNTOLD TRUTH";

  return {
    titleTargetLang: topic,
    titleVi: `Bản kịch bản sản xuất Faceless: ${topic}`,
    country: input.country,
    lengthPreset,
    visualStyle,
    estimatedWordCount: words,
    estimatedDurationVi: lenCfg.label,
    viExecutiveSummary:
      "Kịch bản mở đầu trực diện bằng nghịch lý (Cold Open) trong 18 giây đầu, dẫn dắt theo cấu trúc nhân quả giữ nhịp phẳng qua điểm Mid-roll và kết thúc bằng câu hỏi mở kích thích bình luận.",
    cleanVoiceoverText,
    scenes,
    thumbnailAiPromptEn: `High-CTR YouTube thumbnail background for "${topic}", single intense focal subject on the right third, deep dark slate background on the left leaving clean negative space for bold typography, high contrast rim lighting, ${styleCfg.promptSuffixEn} --ar 16:9`,
    thumbnailTextOverlay: thumbOverlay,
    seoPack: {
      alternativeTitles: [
        topic,
        `Why Nobody Talks About ${topic} (Full Documentary)`,
        `The Hidden Reality Behind ${topic} Explained`,
      ],
      descriptionWithTimestamps: `${topic} — Full Faceless Documentary Breakdown.\n\nChapters:\n${scenes
        .map((s) => `${s.timestamp.split(" - ")[0]} ${s.chapterTitleVi}`)
        .join("\n")}`,
      tagsCsv: `${topic.toLowerCase()}, documentary, untold story, explained, deep dive, faceless documentary, history explained`,
      pinnedCommentTargetLang: `What surprised you the most about ${topic}? Let us know your perspective below 👇`,
    },
    generatedBy: "template_fallback",
  };
}

export async function generateFullScriptAndStoryboard(
  input: ScriptStudioInput
): Promise<GeneratedScriptPackage> {
  const lengthPreset: ScriptLengthPreset =
    input.lengthPreset ?? "midroll_10m";
  const visualStyle: VisualStylePreset =
    input.visualStyle ?? "cinematic_realistic";

  const cacheKey = `script_studio:${input.country}:${lengthPreset}:${visualStyle}:${input.titleOrTopic
    .toLowerCase()
    .slice(0, 100)}`;

  if (!input.forceRefresh) {
    const cached = getCachedPayload<GeneratedScriptPackage>(cacheKey, 0);
    if (cached) return cached;
  }

  const fallback = buildFallbackScriptPackage(
    input,
    lengthPreset,
    visualStyle
  );

  const settings = getAISettings(true);
  if (!settings.hasApiKey || !settings.rawApiKey) {
    return fallback;
  }

  const market = MARKETS[input.country] ?? MARKETS.US;
  const lenCfg =
    SCRIPT_LENGTH_OPTIONS.find((l) => l.id === lengthPreset) ??
    SCRIPT_LENGTH_OPTIONS[1];
  const styleCfg =
    VISUAL_STYLE_OPTIONS.find((s) => s.id === visualStyle) ??
    VISUAL_STYLE_OPTIONS[0];

  const systemPrompt = `Bạn là Biên kịch Trưởng & Đạo diễn Hình ảnh AI cho kênh YouTube Faceless quốc tế đánh thị trường ${market.name} (ngôn ngữ lời thoại: ${market.languageName}).
Nhiệm vụ: Viết trọn bộ KỊCH BẢN LỜI THOẠI SẠCH (để đưa thẳng vào ElevenLabs đọc) VÀ BẢNG PHÂN CẢNH PROMPT TẠO ẢNH AI (bằng tiếng Anh cho Midjourney/ImageFX/Leonardo/Flux) cho chủ đề được giao.

Yêu cầu bắt buộc:
1. Viết đúng ${lenCfg.sceneCount} phân cảnh (scenes) sâu sắc, cuốn hút, giọng kể chuyện bản xứ ${market.languageName} tự nhiên 100% (TUYỆT ĐỐI KHÔNG có câu chào sáo rỗng kiểu "Welcome back to our channel", vào thẳng Cold Open Hook gây tò mò ngay giây 0:00!).
2. Mỗi phân cảnh "narrationTargetLang" phải dày dặn (khoảng ${
    lengthPreset === "shorts_60s"
      ? "20-28 từ/cảnh"
      : lengthPreset === "docu_18m"
        ? "95-130 từ/cảnh"
        : "75-105 từ/cảnh"
  }) để tổng lời thoại đạt độ dài thực chiến tương xứng với ${lenCfg.label}, chỉ chứa lời đọc thuần túy (KHÔNG chèn ngoặc [SFX] hay [Visual] vào trong lời thoại).
3. Mỗi "imagePromptEn" phải viết bằng TIẾNG ANH cực kỳ chi tiết (chủ thể, bối cảnh, góc máy, ánh sáng) và kết thúc bằng chuỗi style đồng nhất: "${styleCfg.promptSuffixEn} --ar ${lenCfg.aspectRatio}".
4. Trả về DUY NHẤT một JSON object hợp lệ theo cấu trúc:
{
  "titleTargetLang": "Tiêu đề chính tối ưu CTR bằng ${market.languageName}",
  "titleVi": "Dịch nghĩa tiêu đề sang tiếng Việt",
  "viExecutiveSummary": "Tóm tắt mạch cảm xúc kịch bản bằng tiếng Việt trong 2-3 câu",
  "thumbnailAiPromptEn": "Prompt tiếng Anh chi tiết để tạo ảnh nền Thumbnail YouTube có chừa khoảng trống đặt chữ --ar 16:9",
  "thumbnailTextOverlay": "2-4 từ in đậm trên Thumbnail bằng ${market.languageName}",
  "scenes": [
    {
      "sceneNumber": 1,
      "timestamp": "00:00 - 00:35",
      "chapterTitleVi": "Tên phân đoạn bằng tiếng Việt",
      "narrationTargetLang": "Lời thoại thuần túy bằng ${market.languageName} để đọc ElevenLabs",
      "narrationVi": "Dịch/tóm tắt ý đoạn lời thoại này bằng tiếng Việt",
      "imagePromptEn": "Detailed English AI image generation prompt ending with style suffix and --ar ${lenCfg.aspectRatio}",
      "motionAndSfxVi": "Gợi ý chuyển động camera (zoom/pan) và âm thanh SFX bằng tiếng Việt"
    }
  ],
  "seoPack": {
    "alternativeTitles": ["Tiêu đề biến thể A (${market.languageName})", "Tiêu đề biến thể B (${market.languageName})", "Tiêu đề biến thể C (${market.languageName})"],
    "descriptionWithTimestamps": "Đoạn mô tả video chuẩn SEO bằng ${market.languageName} kèm danh sách Timestamps 00:00...",
    "tagsCsv": "15-18 từ khóa tags cách nhau bằng dấu phẩy",
    "pinnedCommentTargetLang": "Câu bình luận ghim dưới video bằng ${market.languageName} đặt câu hỏi tranh luận kéo tương tác"
  }
}`;

  const userPrompt = `Hãy sản xuất kịch bản & bảng prompt ảnh AI cho video sau:
- Chủ đề / Tiêu đề gốc: "${input.titleOrTopic}"
- Thị trường đích: ${market.name} (${market.languageName})
- Định dạng độ dài: ${lenCfg.label} (${lenCfg.sceneCount} cảnh)
- Phong cách hình ảnh AI: ${styleCfg.label}
${input.strategyNameVi ? `- Góc tiếp cận chiến lược: ${input.strategyNameVi}` : ""}
${input.hook30sHintVi ? `- Định hướng Hook 30s đầu: ${input.hook30sHintVi}` : ""}
${input.chaptersHintVi?.length ? `- Khung chương gợi ý: ${input.chaptersHintVi.join(" | ")}` : ""}
${input.thumbnailTextHint ? `- Gợi ý chữ Thumbnail: "${input.thumbnailTextHint}" (${input.thumbnailVisualHintVi ?? ""})` : ""}`;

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
            signal: AbortSignal.timeout(24000),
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
              break;
            }
          }
          if (![400, 404, 429, 500, 503].includes(res.status)) {
            throw new Error(`Gemini HTTP ${res.status}`);
          }
        } catch {
          // Try next fast fallback model on timeout or transient error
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
        signal: AbortSignal.timeout(45000),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        rawResponseText = data.choices?.[0]?.message?.content ?? "";
      }
    }

    const parsed = extractJsonObject(rawResponseText);
    if (
      !parsed ||
      !Array.isArray(parsed.scenes) ||
      parsed.scenes.length === 0
    ) {
      return fallback;
    }

    const scenes: ScriptSceneItem[] = parsed.scenes.map(
      (s: Record<string, unknown>, idx: number) => ({
        sceneNumber: Number(s.sceneNumber) || idx + 1,
        timestamp: String(s.timestamp ?? `Cảnh ${idx + 1}`),
        chapterTitleVi: String(s.chapterTitleVi ?? `Phân cảnh ${idx + 1}`),
        narrationTargetLang: String(s.narrationTargetLang ?? "").trim(),
        narrationVi: String(s.narrationVi ?? "").trim(),
        imagePromptEn: String(s.imagePromptEn ?? "").trim(),
        motionAndSfxVi: String(s.motionAndSfxVi ?? "").trim(),
      })
    );

    const cleanVoiceoverText = scenes
      .map((s) => s.narrationTargetLang)
      .filter(Boolean)
      .join("\n\n");

    const wordCount = cleanVoiceoverText.split(/\s+/).filter(Boolean).length;
    const estMinutes = Math.max(0.8, Math.round((wordCount / 145) * 10) / 10);

    const seoRaw =
      parsed.seoPack && typeof parsed.seoPack === "object"
        ? (parsed.seoPack as Record<string, unknown>)
        : {};

    const result: GeneratedScriptPackage = {
      titleTargetLang: String(
        parsed.titleTargetLang ?? fallback.titleTargetLang
      ),
      titleVi: String(parsed.titleVi ?? fallback.titleVi),
      country: input.country,
      lengthPreset,
      visualStyle,
      estimatedWordCount: wordCount,
      estimatedDurationVi:
        lengthPreset === "shorts_60s"
          ? `~${Math.round((wordCount / 155) * 60)} giây (${wordCount} từ)`
          : `~${estMinutes} phút đọc (${wordCount.toLocaleString()} từ)`,
      viExecutiveSummary: String(
        parsed.viExecutiveSummary ?? fallback.viExecutiveSummary
      ),
      cleanVoiceoverText,
      scenes,
      thumbnailAiPromptEn: String(
        parsed.thumbnailAiPromptEn ?? fallback.thumbnailAiPromptEn
      ),
      thumbnailTextOverlay: String(
        parsed.thumbnailTextOverlay ?? fallback.thumbnailTextOverlay
      ),
      seoPack: {
        alternativeTitles: Array.isArray(seoRaw.alternativeTitles)
          ? seoRaw.alternativeTitles.map(String)
          : fallback.seoPack.alternativeTitles,
        descriptionWithTimestamps: String(
          seoRaw.descriptionWithTimestamps ??
            fallback.seoPack.descriptionWithTimestamps
        ),
        tagsCsv: String(seoRaw.tagsCsv ?? fallback.seoPack.tagsCsv),
        pinnedCommentTargetLang: String(
          seoRaw.pinnedCommentTargetLang ??
            fallback.seoPack.pinnedCommentTargetLang
        ),
      },
      generatedBy: "ai",
      modelUsed: actualModelUsed,
    };

    setCachedPayload(cacheKey, "script_studio", result, 72);
    return result;
  } catch {
    return fallback;
  }
}
