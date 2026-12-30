import { MARKETS } from "./constants";
import { getAISettings, getCachedPayload, setCachedPayload } from "./db";
import {
  sanitizeDeSlopPrompt,
  scoreHookText,
  SCRIPT_LENGTH_OPTIONS,
  VISUAL_STYLE_OPTIONS,
  YOUTUBE_21_HOOK_FORMULAS,
  type GeneratedScriptPackage,
  type ScoredHookCandidate,
  type ScriptLengthPreset,
  type ScriptSceneItem,
  type ScriptStudioInput,
  type ShotTypeCode,
  type VisualConsistencyBible,
  type VisualStylePreset,
} from "./script-studio-shared";

const VALID_SHOT_TYPES = new Set<ShotTypeCode>([
  "ECU",
  "CU",
  "MS",
  "WS",
  "EWS",
  "LOW_ANGLE",
  "OVERHEAD",
  "OTS",
  "POV",
]);

function normalizeShotType(raw: unknown, idx: number): ShotTypeCode {
  const upper = String(raw ?? "")
    .toUpperCase()
    .replace(/[^A-Z_]/g, "") as ShotTypeCode;
  if (VALID_SHOT_TYPES.has(upper)) return upper;
  const cycle: ShotTypeCode[] = [
    "ECU",
    "WS",
    "MS",
    "CU",
    "LOW_ANGLE",
    "OVERHEAD",
    "OTS",
  ];
  return cycle[idx % cycle.length];
}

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
  const styleCfg =
    VISUAL_STYLE_OPTIONS.find((s) => s.id === visualStyle) ??
    VISUAL_STYLE_OPTIONS[0];
  const lenCfg =
    SCRIPT_LENGTH_OPTIONS.find((l) => l.id === lengthPreset) ??
    SCRIPT_LENGTH_OPTIONS[1];
  const arFlag = `--ar ${lenCfg.aspectRatio}`;
  const topic = input.titleOrTopic.trim();

  const hook1Text = `94% of people think they know what caused ${topic}, yet one declassified 3-page memo proves your textbook missed the fatal mistake.`;
  const hook2Text = `Everyone blames bad luck for ${topic}—until you look closely at what quietly happened 48 hours before the collapse.`;

  const hookCandidates: ScoredHookCandidate[] = [
    {
      id: "hook-1",
      hookTextTargetLang: hook1Text,
      hookTextVi: `94% mọi người nghĩ họ đã biết nguyên nhân của ${topic}, nhưng một bản ghi nhớ 3 trang vừa giải mật chứng minh sách giáo khoa đã bỏ sót sai lầm chí mạng này.`,
      formulaId: "the-statistic",
      formulaNameVi: "Con Số Gây Sốc + Bằng Chứng (The Statistic)",
      whyItFitsVi:
        "Mở đầu bằng con số cụ thể (94%, 3-page memo) kết hợp phủ định hiểu biết thông thường, khóa chặt người xem qua vách đá 15 giây đầu.",
      score: scoreHookText(hook1Text),
    },
    {
      id: "hook-2",
      hookTextTargetLang: hook2Text,
      hookTextVi: `Ai cũng đổ lỗi cho vận rủi trong vụ ${topic}—cho tới khi bạn nhìn kỹ điều âm thầm diễn ra đúng 48 giờ trước cú sụp đổ.`,
      formulaId: "contrarian-flip",
      formulaNameVi: "Lật Ngược Niềm Tin Số Đông (Contrarian Flip)",
      whyItFitsVi:
        "Tạo khoảng trống thời gian '48 giờ trước cú sụp đổ' buộc khán giả phải xem tiếp Chương 1 để tìm lời giải.",
      score: scoreHookText(hook2Text),
    },
  ].sort((a, b) => b.score.verdictScore - a.score.verdictScore);

  const scenes: ScriptSceneItem[] = [
    {
      sceneNumber: 1,
      timestamp: "00:00 - 00:15",
      retentionRoleVi: "Cold Open Hook (Vượt vách đá 15s đầu)",
      chapterTitleVi: "Nghịch lý & Bằng chứng mở màn",
      shotType: "ECU",
      cameraMovement: "Slow dolly-in",
      narrationTargetLang: hookCandidates[0].hookTextTargetLang,
      narrationVi: hookCandidates[0].hookTextVi,
      imagePromptEn: sanitizeDeSlopPrompt(
        `Extreme close-up (ECU) of an aged archival 3-page typed memo resting on a dark oak table, red ink underline visible on one middle line, ${styleCfg.promptSuffixEn} ${arFlag}`,
        !styleCfg.isPhotographicDeSlop
      ),
      videoMotionPromptEn: `Extreme close-up (ECU), slow dolly-in over an aged 3-page archival memo on a dark oak desk under warm side-key tungsten light, dust motes drifting in shadow, 5s duration, ${lenCfg.aspectRatio}, cinematic 1080p, synchronized audio`,
      motionAndSfxVi:
        "ECU Dolly-in chậm (100% -> 110%) + Tiếng sột soạt giấy cũ & âm trầm Sub-bass drop.",
    },
    {
      sceneNumber: 2,
      timestamp: "00:15 - 00:45",
      retentionRoleVi: "The Turn (Chuyển trục 0:15-0:45 — Không chào hỏi)",
      chapterTitleVi: "Đặt cược & Mở vòng lặp chính",
      shotType: "WS",
      cameraMovement: "Tracking lateral pan",
      narrationTargetLang: `In the next few minutes, we are tracing the exact chain reaction behind ${topic} from the first overlooked warning sign to the final point of no return.`,
      narrationVi: `Trong vài phút tới, chúng ta sẽ lần theo chính xác chuỗi phản ứng dây chuyền đằng sau ${topic} từ tín hiệu cảnh báo bị phớt lờ đầu tiên đến điểm không thể cứu vãn.`,
      imagePromptEn: sanitizeDeSlopPrompt(
        `Wide establishing shot (WS) illustrating the scale and environment of ${topic}, lone figure framed in the lower right third against towering architecture in deep shadow, ${styleCfg.promptSuffixEn} ${arFlag}`,
        !styleCfg.isPhotographicDeSlop
      ),
      videoMotionPromptEn: `Wide establishing shot (WS), smooth lateral tracking pan across shadowy monumental architecture representing ${topic}, motivated side rim light, 5s duration, ${lenCfg.aspectRatio}, cinematic 1080p, synchronized audio`,
      motionAndSfxVi:
        "WS Pan ngang chậm mở rộng bối cảnh + Nhạc nền dark-ambient bắt đầu vào nhịp.",
    },
    {
      sceneNumber: 3,
      timestamp: "00:45 - 03:00",
      retentionRoleVi: "Value Beat #1 (Khởi nguồn)",
      chapterTitleVi: "Thời kỳ hoàng kim & Vết nứt ngầm",
      shotType: "MS",
      cameraMovement: "Locked-off static",
      narrationTargetLang: `At the beginning, everything on the surface projected unshakable confidence. Yet inside the inner circle, two conflicting numbers were already signaling trouble.`,
      narrationVi: `Ban đầu bề ngoài mọi thứ đều toát lên sự tự tin tuyệt đối, nhưng bên trong nội bộ hai con số mâu thuẫn đã bắt đầu báo hiệu rắc rối.`,
      imagePromptEn: sanitizeDeSlopPrompt(
        `Medium shot (MS) of a dimly lit boardroom table with leather ledgers and brass lamp casting warm amber pools across creased papers related to ${topic}, ${styleCfg.promptSuffixEn} ${arFlag}`,
        !styleCfg.isPhotographicDeSlop
      ),
      videoMotionPromptEn: `Medium shot (MS), locked-off camera, dimly lit study table with brass lamp flickering softly over open ledgers, deep chiaroscuro shadows, 5s duration, ${lenCfg.aspectRatio}, cinematic 1080p, synchronized audio`,
      motionAndSfxVi:
        "Pattern Interrupt: Highlight con số mâu thuẫn trên màn hình kèm tiếng tick nhẹ.",
    },
    {
      sceneNumber: 4,
      timestamp: "03:00 - 06:00",
      retentionRoleVi: "Midpoint Re-Hook (Giữ chân điểm giữa & trước Mid-roll)",
      chapterTitleVi: "Bước ngoặt định mệnh không ai lường trước",
      shotType: "LOW_ANGLE",
      cameraMovement: "Slow push-in",
      narrationTargetLang: `But here is the twist almost every retelling leaves out. What looked like a routine decision at midnight quietly locked every exit door before sunrise.`,
      narrationVi: `Nhưng đây mới là cú ngoặt mà hầu hết các bài phân tích đều bỏ sót: một quyết định tưởng như thủ tục lúc nửa đêm đã âm thầm khóa chặt mọi lối thoát trước bình minh.`,
      imagePromptEn: sanitizeDeSlopPrompt(
        `Dramatic low-angle shot looking up at heavy iron doors closing in a dimly lit corridor symbolizing the turning point of ${topic}, warm rim light slicing through darkness, ${styleCfg.promptSuffixEn} ${arFlag}`,
        !styleCfg.isPhotographicDeSlop
      ),
      videoMotionPromptEn: `Low-angle shot, slow push-in toward heavy corridor doors casting a narrowing slit of warm tungsten light across stone floor, 5s duration, ${lenCfg.aspectRatio}, cinematic 1080p, synchronized audio`,
      motionAndSfxVi:
        "Re-Hook giữ chân trước quảng cáo Mid-roll: đổi tông nhạc căng hơn + tiếng vang trầm.",
    },
    {
      sceneNumber: 5,
      timestamp: "06:00 - 09:30",
      retentionRoleVi: "The Payoff (Giải mã trọn vẹn lời hứa ở Hook)",
      chapterTitleVi: "Sự thật phơi bày & Hệ lụy dây chuyền",
      shotType: "OVERHEAD",
      cameraMovement: "Crane down",
      narrationTargetLang: `Now look back at that three-page memo we opened with. Line by line, the chain reaction played out exactly as warned, reshaping the landscape for good.`,
      narrationVi: `Giờ hãy nhìn lại bản ghi nhớ 3 trang ở đầu video: từng dòng một, phản ứng dây chuyền đã diễn ra chính xác như cảnh báo.`,
      imagePromptEn: sanitizeDeSlopPrompt(
        `Overhead bird's-eye shot of scattered archival photographs, maps, and the 3-page red-underlined memo arranged on dark slate surface illustrating ${topic}, ${styleCfg.promptSuffixEn} ${arFlag}`,
        !styleCfg.isPhotographicDeSlop
      ),
      videoMotionPromptEn: `Overhead bird's-eye view, slow crane down toward archival maps and red-underlined memo on dark slate desk, warm directional key light, 5s duration, ${lenCfg.aspectRatio}, cinematic 1080p, synchronized audio`,
      motionAndSfxVi:
        "Quay lại đúng hình ảnh hiện vật ở Cảnh #1 (Visual Callback) tạo cảm giác thỏa mãn trọn vẹn.",
    },
    {
      sceneNumber: 6,
      timestamp: "09:30 - Kết",
      retentionRoleVi: "Seamless Close (1 lời kêu gọi duy nhất)",
      chapterTitleVi: "Dư âm & Cầu nối sang video kế tiếp",
      shotType: "EWS",
      cameraMovement: "Slow pull-back",
      narrationTargetLang: `The real question left behind by ${topic} isn't whether it could have been stopped—it's where the exact same blind spot is hiding today.`,
      narrationVi: `Câu hỏi thực sự mà ${topic} để lại không phải là liệu nó có thể ngăn chặn hay không—mà là điểm mù y hệt đó đang ẩn náu ở đâu ngay hôm nay.`,
      imagePromptEn: sanitizeDeSlopPrompt(
        `Extreme wide shot (EWS) overlooking a quiet twilight horizon related to ${topic}, muted atmospheric haze, contemplative documentary framing, ${styleCfg.promptSuffixEn} ${arFlag}`,
        !styleCfg.isPhotographicDeSlop
      ),
      videoMotionPromptEn: `Extreme wide shot (EWS), slow pull-back across a quiet twilight horizon with atmospheric haze and warm distant lights, 6s duration, ${lenCfg.aspectRatio}, cinematic 1080p, synchronized audio`,
      motionAndSfxVi:
        "Không nói 'In conclusion' (tránh tụt view cuối bài) — nối thẳng sang End-screen video liên quan.",
    },
  ];

  const cleanVoiceoverText = scenes
    .map((s) => s.narrationTargetLang)
    .join("\n\n");
  const words = cleanVoiceoverText.split(/\s+/).filter(Boolean).length;

  return {
    titleTargetLang: topic,
    titleVi: `Kịch bản chuẩn Retention & Visual DNA: ${topic}`,
    country: input.country,
    lengthPreset,
    visualStyle,
    estimatedWordCount: words,
    estimatedDurationVi: lenCfg.label,
    viExecutiveSummary:
      "Áp dụng quy trình yt-script (2 Hook chấm điểm đối kháng, The Turn 0:15 không chào hỏi, Midpoint Re-hook) kết hợp Visual Consistency Bible khóa bảng màu & góc máy điện ảnh xuyên suốt.",
    hookCandidates,
    visualBible: styleCfg.defaultBible,
    cleanVoiceoverText,
    scenes,
    thumbnailAiPromptEn: sanitizeDeSlopPrompt(
      `Medium close-up (CU) YouTube thumbnail composition for "${topic}", intense focal subject positioned on the right third under dramatic side rim light, clean dark #0D1117 negative space on the left for bold 3-word typography, ${styleCfg.promptSuffixEn} --ar 16:9`,
      !styleCfg.isPhotographicDeSlop
    ),
    thumbnailTextOverlay: input.thumbnailTextHint || "THE 3-PAGE MEMO",
    postProductionChecklistVi: [
      `Tạo ${scenes.length} ảnh/clip đồng nhất theo khối Visual DNA (giữ nguyên bảng màu & hậu tố ống kính).`,
      "Đọc thử (Read-aloud pass) hoặc tạo file Voiceover trên ElevenLabs, cắt sạch khoảng nghỉ > 0.4s.",
      "Đổi góc máy (ECU -> WS -> MS -> Low Angle) mỗi 4–8 giây trong 60 giây đầu như cột Shot Type chỉ định.",
      "Tuyệt đối không chèn intro logo kênh trước giây 0:45; đặt Mid-roll Ad ngay sau cảnh Midpoint Re-Hook.",
    ],
    seoPack: {
      alternativeTitles: [
        topic,
        `The Overlooked Detail Behind ${topic} Nobody Talks About`,
        `What Really Happened Before ${topic} (Full Documentary)`,
      ],
      descriptionWithTimestamps: `${topic}\n\nChapters:\n${scenes
        .map((s) => `${s.timestamp.split(" - ")[0]} ${s.chapterTitleVi}`)
        .join("\n")}`,
      tagsCsv: `${topic.toLowerCase()}, documentary, untold story, explained, deep dive, history documentary`,
      pinnedCommentTargetLang: `Which turning point in ${topic} surprised you the most? Share your take below 👇`,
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

  const cacheKey = `script_studio_v2:${input.country}:${lengthPreset}:${visualStyle}:${input.titleOrTopic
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

  const topFormulaList = YOUTUBE_21_HOOK_FORMULAS.slice(0, 12)
    .map((f) => `- ${f.id} (${f.name}): ${f.shapeVi}`)
    .join("\n");

  const systemPrompt = `Bạn là Tổ hợp 3 Chuyên gia Đỉnh cao (tích hợp từ youtube-agent-skill, smixs/visual-skills và ai-video-storyboard-skill):
1) BIÊN KỊCH YOUTUBE RETENTION (yt-script):
   - Sáng tác 2 phương án HOOK MỞ ĐẦU khác nhau dựa trên 21 công thức Hook kinh điển:
${topFormulaList}
   - Quy tắc sống còn: Câu đầu tiên (9-24 từ) phải có con số/tên riêng/cái giá phải trả (SPECIFICITY + STAKES + CURIOSITY), KHÔNG đóng vòng lặp bằng "because/which means", TUYỆT ĐỐI CẤM câu chào "Welcome back / Hey guys / In today's video".
   - Cấu trúc vượt 3 vách đá tụt view:
     * Cảnh 1 (0:00-0:15): Cold Open Hook (dùng Hook mạnh nhất).
     * Cảnh 2 (0:15-0:45): The Turn — Nói thẳng hành trình video trong 1 câu sắc lẹm và bắt đầu ngay.
     * Thân bài: Mỗi cảnh 1 ý rõ ràng; ở điểm giữa video bắt buộc có 1 cảnh "Midpoint Re-Hook" nâng mức độ kịch tính trước quảng cáo Mid-roll.
     * Kết bài: Cấm nói "In conclusion / Tóm lại", nối mượt sang câu hỏi mở duy nhất.
   - Viết đúng ${lenCfg.sceneCount} cảnh, mỗi cảnh "narrationTargetLang" dài ${
     lengthPreset === "shorts_60s"
       ? "20-28 từ"
       : lengthPreset === "docu_18m"
         ? "90-125 từ"
         : "70-100 từ"
   } bằng ngôn ngữ bản xứ ${market.languageName} tự nhiên, sạch 100% để dán vào ElevenLabs.

2) ĐẠO DIỄN STORYBOARD & ART CONSISTENCY (ai-video-storyboard-skill & art-consistency):
   - Khóa một khối "visualBible" (Bảng màu mã Hex cụ thể, Thiết bị/Chất liệu ghi hình, Ánh sáng, Ống kính, Chi tiết mỏ neo xuyên suốt, Ràng buộc loại trừ) trước khi viết cảnh.
   - Đa dạng hóa góc máy điện ảnh giữa các cảnh liên tiếp: dùng chuẩn mã "ECU" (đặc tả), "CU" (cận), "MS" (trung), "WS" (toàn), "EWS" (đại cảnh), "LOW_ANGLE", "OVERHEAD", "OTS", "POV" + chuyển động máy cụ thể ("Slow dolly-in", "Locked-off static", "Lateral tracking", "Crane down", "Rack focus").

3) CHỐNG NHỰA AI — DE-SLOP DISCIPLINE (smixs/visual-skills):
   - TUYỆT ĐỐI CẤM các từ rác làm ảnh bị bóng nhựa AI: "8K, 4K, ultra-detailed, hyper-realistic, masterpiece, best quality, stunning, flawless, sharp focus".
   - Thay bằng mô tả vật lý cụ thể (concrete subjects, located micro-imperfections như nếp nhăn vải, vết xước gỗ, hạt film, bụi sáng) và luôn gắn hậu tố đồng nhất Visual DNA: "${styleCfg.promptSuffixEn} --ar ${lenCfg.aspectRatio}" vào cuối mỗi "imagePromptEn".
   - Đồng thời tạo "videoMotionPromptEn" (cho Veo 3.1 / Kling 3.0 / Seedance / Runway) nêu rõ góc máy + chuyển động + hành động + ánh sáng + "5s duration, ${lenCfg.aspectRatio}, cinematic 1080p, synchronized audio".

Trả về DUY NHẤT một JSON hợp lệ:
{
  "titleTargetLang": "Tiêu đề chính tối ưu CTR (${market.languageName})",
  "titleVi": "Dịch nghĩa tiêu đề tiếng Việt",
  "viExecutiveSummary": "Tóm tắt chiến lược giữ chân & ngôn ngữ hình ảnh bằng tiếng Việt",
  "hookCandidates": [
    {
      "id": "hook-1",
      "hookTextTargetLang": "Lời mở đầu Hook 1 (15 giây đầu) bằng ${market.languageName}",
      "hookTextVi": "Dịch nghĩa tiếng Việt",
      "formulaId": "the-statistic",
      "formulaNameVi": "Tên công thức Hook bằng tiếng Việt",
      "whyItFitsVi": "Giải thích ngắn vì sao công thức này hợp với chủ đề"
    },
    {
      "id": "hook-2",
      "hookTextTargetLang": "Lời mở đầu Hook 2 (phương án A/B đối kháng) bằng ${market.languageName}",
      "hookTextVi": "Dịch nghĩa tiếng Việt",
      "formulaId": "contrarian-flip",
      "formulaNameVi": "Tên công thức Hook 2 bằng tiếng Việt",
      "whyItFitsVi": "Giải thích ngắn vì sao công thức này hợp"
    }
  ],
  "visualBible": {
    "colorPaletteHexAndNames": "3-4 màu chủ đạo kèm mã #HEX cụ thể cho chủ đề này",
    "captureMediumPipeline": "Chất liệu/thiết bị ghi hình thực tế (không dùng từ chung chung)",
    "lightingAndAtmosphere": "Thiết kế nguồn sáng & bầu không khí cố định xuyên suốt",
    "lensAndCameraLanguage": "Tiêu cự ống kính & độ sâu trường ảnh",
    "recurringSubjectAnchors": "Các chi tiết mỏ neo (trang phục, vật thể, bề mặt) giữ đồng nhất giữa các cảnh",
    "deSlopNegativeConstraints": "Những yếu tố cấm xuất hiện để chống lệch tông / bóng nhựa AI"
  },
  "thumbnailAiPromptEn": "Concrete English thumbnail background prompt with clear negative space for text, ending with --ar 16:9",
  "thumbnailTextOverlay": "2-4 từ cực bén trên Thumbnail (${market.languageName})",
  "postProductionChecklistVi": ["Bước hậu kỳ 1...", "Bước hậu kỳ 2...", "Bước hậu kỳ 3...", "Bước hậu kỳ 4..."],
  "scenes": [
    {
      "sceneNumber": 1,
      "timestamp": "00:00 - 00:15",
      "retentionRoleVi": "Cold Open Hook / The Turn / Value Beat / Midpoint Re-Hook / Payoff",
      "chapterTitleVi": "Tên cảnh tiếng Việt",
      "shotType": "ECU",
      "cameraMovement": "Slow dolly-in",
      "narrationTargetLang": "Lời thoại sạch (${market.languageName}) khớp độ dài yêu cầu",
      "narrationVi": "Tóm tắt/dịch ý sang tiếng Việt",
      "imagePromptEn": "Concrete de-slopped English still image prompt with shared visual palette/lighting + style suffix + --ar ${lenCfg.aspectRatio}",
      "videoMotionPromptEn": "Concrete English AI video prompt (Veo/Kling/Runway) ending with 5s duration, ${lenCfg.aspectRatio}, cinematic 1080p, synchronized audio",
      "motionAndSfxVi": "Hướng dẫn dựng, nhịp cắt và SFX bằng tiếng Việt"
    }
  ],
  "seoPack": {
    "alternativeTitles": ["Title A", "Title B", "Title C"],
    "descriptionWithTimestamps": "Mô tả chuẩn SEO kèm Timestamps",
    "tagsCsv": "tag1, tag2, tag3...",
    "pinnedCommentTargetLang": "Câu hỏi ghim bình luận (${market.languageName})"
  }
}`;

  const userPrompt = `Sản xuất trọn bộ Kịch bản + 2 Hook đối kháng + Visual DNA Storyboard cho:
- Chủ đề / Tiêu đề: "${input.titleOrTopic}"
- Thị trường: ${market.name} (${market.languageName})
- Độ dài: ${lenCfg.label} (Đúng ${lenCfg.sceneCount} cảnh)
- Hệ Visual DNA gốc: ${styleCfg.label} (${styleCfg.defaultBible.captureMediumPipeline})
${input.strategyNameVi ? `- Chiến lược hướng đi: ${input.strategyNameVi}` : ""}
${input.hook30sHintVi ? `- Gợi ý Hook ban đầu: ${input.hook30sHintVi}` : ""}
${input.chaptersHintVi?.length ? `- Các chương dự kiến: ${input.chaptersHintVi.join(" | ")}` : ""}
${input.thumbnailTextHint ? `- Chữ Thumbnail gợi ý: "${input.thumbnailTextHint}"` : ""}`;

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
                temperature: 0.7,
                responseMimeType: "application/json",
                ...(!isLite ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
              },
            }),
            signal: AbortSignal.timeout(28000),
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
          temperature: 0.7,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(35000),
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

    // Score & rank hookCandidates with hookscore.py port!
    const rawHooks = Array.isArray(parsed.hookCandidates)
      ? parsed.hookCandidates
      : [];
    const hookCandidates: ScoredHookCandidate[] =
      rawHooks.length > 0
        ? rawHooks
            .slice(0, 3)
            .map((h: Record<string, unknown>, idx: number) => {
              const textTarget = String(
                h.hookTextTargetLang ??
                  fallback.hookCandidates[0].hookTextTargetLang
              ).trim();
              const computedScore = scoreHookText(textTarget);
              return {
                id: String(h.id ?? `hook-${idx + 1}`),
                hookTextTargetLang: textTarget,
                hookTextVi: String(h.hookTextVi ?? "").trim(),
                formulaId: String(h.formulaId ?? "contrarian-flip"),
                formulaNameVi: String(
                  h.formulaNameVi || computedScore.matchedFormulaVi
                ),
                whyItFitsVi: String(h.whyItFitsVi ?? ""),
                score: computedScore,
              };
            })
            .sort((a, b) => b.score.verdictScore - a.score.verdictScore)
        : fallback.hookCandidates;

    const vbRaw =
      parsed.visualBible && typeof parsed.visualBible === "object"
        ? (parsed.visualBible as Record<string, unknown>)
        : {};
    const visualBible: VisualConsistencyBible = {
      colorPaletteHexAndNames: String(
        vbRaw.colorPaletteHexAndNames ??
          styleCfg.defaultBible.colorPaletteHexAndNames
      ),
      captureMediumPipeline: String(
        vbRaw.captureMediumPipeline ??
          styleCfg.defaultBible.captureMediumPipeline
      ),
      lightingAndAtmosphere: String(
        vbRaw.lightingAndAtmosphere ??
          styleCfg.defaultBible.lightingAndAtmosphere
      ),
      lensAndCameraLanguage: String(
        vbRaw.lensAndCameraLanguage ??
          styleCfg.defaultBible.lensAndCameraLanguage
      ),
      recurringSubjectAnchors: String(
        vbRaw.recurringSubjectAnchors ??
          styleCfg.defaultBible.recurringSubjectAnchors
      ),
      deSlopNegativeConstraints: String(
        vbRaw.deSlopNegativeConstraints ??
          styleCfg.defaultBible.deSlopNegativeConstraints
      ),
    };

    const keepPolish = !styleCfg.isPhotographicDeSlop;
    const scenes: ScriptSceneItem[] = parsed.scenes.map(
      (s: Record<string, unknown>, idx: number) => {
        const shotType = normalizeShotType(s.shotType, idx);
        const rawImg = String(s.imagePromptEn ?? "").trim();
        const cleanedImg = sanitizeDeSlopPrompt(rawImg, keepPolish);
        const rawVid = String(s.videoMotionPromptEn ?? "").trim();
        const cleanedVid = rawVid
          ? sanitizeDeSlopPrompt(rawVid, keepPolish)
          : `${shotType}, ${String(s.cameraMovement ?? "slow dolly-in")}, ${cleanedImg.replace(/--ar\s+\S+/g, "").trim()}, 5s duration, ${lenCfg.aspectRatio}, cinematic 1080p, synchronized audio`;

        return {
          sceneNumber: Number(s.sceneNumber) || idx + 1,
          timestamp: String(s.timestamp ?? `Cảnh ${idx + 1}`),
          retentionRoleVi: String(
            s.retentionRoleVi ??
              (idx === 0
                ? "Cold Open Hook"
                : idx === 1
                  ? "The Turn (0:15-0:45)"
                  : "Value Beat")
          ),
          chapterTitleVi: String(s.chapterTitleVi ?? `Phân cảnh ${idx + 1}`),
          shotType,
          cameraMovement: String(s.cameraMovement ?? "Slow dolly-in"),
          narrationTargetLang: String(s.narrationTargetLang ?? "").trim(),
          narrationVi: String(s.narrationVi ?? "").trim(),
          imagePromptEn: cleanedImg,
          videoMotionPromptEn: cleanedVid,
          motionAndSfxVi: String(s.motionAndSfxVi ?? "").trim(),
        };
      }
    );

    const cleanVoiceoverText = scenes
      .map((s) => s.narrationTargetLang)
      .filter(Boolean)
      .join("\n\n");

    const wordCount = cleanVoiceoverText.split(/\s+/).filter(Boolean).length;
    const estMinutes = Math.max(0.8, Math.round((wordCount / 150) * 10) / 10);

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
          ? `~${Math.round((wordCount / 150) * 60)} giây (${wordCount} từ @ 150wpm)`
          : `~${estMinutes} phút đọc (${wordCount.toLocaleString()} từ @ 150wpm)`,
      viExecutiveSummary: String(
        parsed.viExecutiveSummary ?? fallback.viExecutiveSummary
      ),
      hookCandidates,
      visualBible,
      cleanVoiceoverText,
      scenes,
      thumbnailAiPromptEn: sanitizeDeSlopPrompt(
        String(parsed.thumbnailAiPromptEn ?? fallback.thumbnailAiPromptEn),
        keepPolish
      ),
      thumbnailTextOverlay: String(
        parsed.thumbnailTextOverlay ?? fallback.thumbnailTextOverlay
      ),
      postProductionChecklistVi:
        Array.isArray(parsed.postProductionChecklistVi) &&
        parsed.postProductionChecklistVi.length > 0
          ? parsed.postProductionChecklistVi.map(String)
          : fallback.postProductionChecklistVi,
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
