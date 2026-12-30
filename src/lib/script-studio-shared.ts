import type { CountryCode } from "./types";

export type ScriptLengthPreset = "shorts_60s" | "midroll_10m" | "docu_18m";

export type VisualStylePreset =
  | "cinematic_realistic"
  | "classical_oil"
  | "dark_sketch"
  | "3d_infographic";

export type ShotTypeCode =
  | "ECU"
  | "CU"
  | "MS"
  | "WS"
  | "EWS"
  | "LOW_ANGLE"
  | "OVERHEAD"
  | "OTS"
  | "POV";

/**
 * 21 YouTube Hook Formulas distilled from Jakeschincariol/youtube-agent-skill (hooks.json)
 */
export interface HookFormulaDef {
  id: string;
  name: string;
  viName: string;
  shapeVi: string;
  patterns: RegExp[];
}

export const YOUTUBE_21_HOOK_FORMULAS: HookFormulaDef[] = [
  {
    id: "the-statistic",
    name: "The Statistic",
    viName: "Con Số Gây Sốc",
    shapeVi: "Nêu thẳng một con số/tỷ lệ khán giả chưa biết, theo sau là hệ quả trực tiếp.",
    patterns: [/\b\d+(\.\d+)?\s?%/i, /\b\d+\s+(out of|in)\s+\d+\b/i, /\b\d{2,}(,\d{3})+\b/],
  },
  {
    id: "contrarian-flip",
    name: "Contrarian Flip",
    viName: "Lật Ngược Niềm Tin Số Đông",
    shapeVi: "Nêu điều 99% mọi người vẫn tin là đúng, rồi bác bỏ thẳng thừng bằng bằng chứng.",
    patterns: [/\beveryone (says|thinks|believes)\b/i, /\bis (actually )?wrong\b/i, /\bnobody (tells|talks about)\b/i, /\bmost people\b/i],
  },
  {
    id: "the-mistake",
    name: "The Mistake",
    viName: "Sai Lầm Chết Người",
    shapeVi: "Chỉ đích danh sai lầm mà người xem hoặc nhân vật chính đang mắc phải.",
    patterns: [/\byou('re| are) (probably |still )?(doing|making)\b/i, /\bthe (mistake|flaw|error)\b/i, /\bstop (doing )?\b/i],
  },
  {
    id: "someone-elses-result",
    name: "Someone Else's Result",
    viName: "Kết Quả Đột Biến Có Thật",
    shapeVi: "Nêu kết quả cụ thể của một nhân vật/tổ chức có tên tuổi, rồi mở bí mật cơ chế.",
    patterns: [/\bwent from .* to\b/i, /\bin (a|one|two|three|\d+) (day|week|month|year)s?\b/i],
  },
  {
    id: "the-reveal",
    name: "The Reveal",
    viName: "Phơiày Bằng Chứng (The Reveal)",
    shapeVi: "Hứa hẹn cho xem một tài liệu/sự thật cụ thể ngay trên màn hình.",
    patterns: [/\bshow you\b/i, /\bhere('s| is) (the|exactly)\b/i, /\bon screen\b/i, /\bdeclassified|leaked|uncovered\b/i],
  },
  {
    id: "the-warning",
    name: "The Warning",
    viName: "Lời Cảnh Báo Khẩn",
    shapeVi: "Chỉ ra cái giá đắt sắp phải trả nếu bỏ qua dấu hiệu đang diễn ra.",
    patterns: [/\bbefore it('s| is) too late\b/i, /\bwarning\b/i, /\babout to (pay|collapse|lose)\b/i],
  },
  {
    id: "the-impossible",
    name: "The Impossible Claim",
    viName: "Nghịch Lý Phi Lý",
    shapeVi: "Nêu một sự thật nghe như vô lý/bất khả thi, rồi chứng minh nó hoàn toàn có thật.",
    patterns: [/\bsounds impossible\b/i, /\bshould not exist\b/i, /\bdefied\b/i, /\bwhile ours crumbles\b/i],
  },
  {
    id: "the-origin",
    name: "The Origin",
    viName: "Nguồn Gốc Bị Che Giấu",
    shapeVi: "Truy ngược một hiện tượng lớn về một điểm khởi phát bất ngờ ít ai ngờ tới.",
    patterns: [/\bactually came from\b/i, /\bbegan with\b/i, /\bstarted in\b/i, /\bsecret origin\b/i],
  },
  {
    id: "the-teardown",
    name: "The Teardown",
    viName: "Giải Phẫu Hồ Sơ (Teardown)",
    shapeVi: "Mổ xẻ công khai hàng loạt dữ kiện thực tế để rút ra quy luật ngầm.",
    patterns: [/\bbroke down\b/i, /\bteardown\b/i, /\banalyzed\b/i, /\bpulled\b/i],
  },
  {
    id: "the-insider",
    name: "The Insider",
    viName: "Góc Nhìn Người Trong Cuộc",
    shapeVi: "Tiết lộ thông tin rò rỉ từ bên trong một hệ thống khép kín.",
    patterns: [/\binside\b/i, /\binsiders\b/i, /\bbehind closed doors\b/i, /\binternal\b/i],
  },
  {
    id: "the-question",
    name: "The Question",
    viName: "Câu Hỏi Nhức Nhối",
    shapeVi: "Đặt đúng câu hỏi khán giả đang trăn trở tìm kiếm nhưng chưa ai trả lời thỏa đáng.",
    patterns: [/^(why|how|what|when|who)\b/i, /\?\s*$/],
  },
  {
    id: "the-before-after",
    name: "Before and After",
    viName: "Tương Phản Trước & Sau",
    shapeVi: "Đặt 2 trạng thái đối lập cạnh nhau chỉ cách nhau một bước ngoặt.",
    patterns: [/\bbefore\b.*\bafter\b/i, /\bused to\b/i, /\bonce\b.*\bnow\b/i],
  },
  {
    id: "the-clock",
    name: "The Clock",
    viName: "Đếm Ngược Thời Gian",
    shapeVi: "Giới hạn khung thời gian nhận giá trị hoặc thời khắc định mệnh.",
    patterns: [/\bin (the next )?\d+ (seconds|minutes|hours)\b/i, /\bwithin \d+\b/i],
  },
  {
    id: "the-receipt",
    name: "The Receipt",
    viName: "Đưa Bằng Chứng Trước, Giải Thích Sau",
    shapeVi: "Đập thẳng hiện vật/kết quả lên khung hình giây đầu tiên rồi mới kể tại sao.",
    patterns: [/\blook at this\b/i, /\bthis document\b/i, /\bthis chart\b/i],
  },
  {
    id: "the-comparison",
    name: "The Comparison",
    viName: "Đặt Lên Bàn Cân",
    shapeVi: "So sánh trực diện hai thực thể để làm bật kẻ chiến thắng bất ngờ.",
    patterns: [/\bwhile\b/i, /\bversus|vs\.?\b/i, /\bcompared to\b/i],
  },
  {
    id: "the-list",
    name: "The List",
    viName: "Danh Sách Đếm Ngược",
    shapeVi: "Nêu con số định lượng rõ ràng ngay dòng mở đầu.",
    patterns: [/\b\d+ (reasons|signs|laws|mistakes|rules|secrets)\b/i],
  },
  {
    id: "the-deadline",
    name: "The Deadline",
    viName: "Cột Mốc Định Mệnh",
    shapeVi: "Một sự kiện/thay đổi lớn gắn chặt với một mốc ngày tháng cụ thể.",
    patterns: [/\bon (january|february|march|april|may|june|july|august|september|october|november|december|\d{4})\b/i],
  },
  {
    id: "the-direct-address",
    name: "The Direct Address",
    viName: "Gọi Thẳng Tên Khán Giả",
    shapeVi: "Chỉ đích danh nhóm người xem mục tiêu ngay trong 6 từ đầu tiên.",
    patterns: [/^if you\b/i, /\byour\b/i],
  },
  {
    id: "the-superlative",
    name: "The Superlative",
    viName: "Kỷ Lục Tuyệt Đối",
    shapeVi: "Điểm nhất/lớn nhất/tệ nhất lịch sử kèm đối chứng cụ thể.",
    patterns: [/\bthe (biggest|worst|fastest|deadliest|richest|only)\b/i],
  },
  {
    id: "i-tried-it",
    name: "I Tried It",
    viName: "Thử Nghiệm Thực Tế",
    shapeVi: "Trải nghiệm đánh đổi bằng chi phí/thời gian thật.",
    patterns: [/\bI (tried|spent|tested)\b/i],
  },
  {
    id: "the-stack",
    name: "The Stack",
    viName: "Sự Kết Hợp Bất Ngờ",
    shapeVi: "Hai yếu tố tưởng không liên quan ghép lại tạo ra kết quả chấn động.",
    patterns: [/\bcombined\b/i, /\btogether\b/i],
  },
];

export interface HookScoreBreakdown {
  verdictScore: number; // 60% mean + 40% weakest axis (hookscore.py formula)
  band: "STRONG" | "WORKABLE" | "REWRITE";
  matchedFormulaName: string;
  matchedFormulaVi: string;
  axes: {
    specificity: number;
    address: number;
    stakes: number;
    curiosity: number;
    brevity: number;
  };
  weakestAxis: string;
  fixAdviceVi: string;
}

export interface ScoredHookCandidate {
  id: string;
  hookTextTargetLang: string;
  hookTextVi: string;
  formulaId: string;
  formulaNameVi: string;
  whyItFitsVi: string;
  score: HookScoreBreakdown;
}

/**
 * TypeScript port of hookscore.py from Jakeschincariol/youtube-agent-skill
 */
const FILLER_WORDS = new Set([
  "basically", "actually", "literally", "just", "really", "very", "kind", "sort",
  "guys", "hey", "welcome", "today", "video", "subscribe", "channel", "hello",
]);

const VAGUE_HYPE_WORDS = new Set([
  "amazing", "incredible", "insane", "crazy", "huge", "massive", "changer",
  "powerful", "ultimate", "revolutionary", "unbelievable",
]);

const FIX_ADVICE_VI: Record<string, string> = {
  SPECIFICITY: "Thay tính từ chung chung bằng 1 con số, tên riêng hoặc mốc năm cụ thể.",
  ADDRESS: "Kéo người xem vào câu chuyện (dùng 'you/your' hoặc tình huống sát sườn ngay câu đầu).",
  STAKES: "Nêu rõ cái giá phải trả, sự sụp đổ hoặc rủi ro nếu bỏ qua chi tiết này.",
  CURIOSITY: "Cắt bỏ vế câu tự giải thích ('because/which means') để giữ nguyên khoảng trống tò mò.",
  BREVITY: "Giữ câu mở đầu đầu tiên gọn 12–26 từ để đọc trọn trong một hơi thở (< 10 giây).",
};

export function scoreHookText(hookText: string): HookScoreBreakdown {
  const clean = hookText.trim();
  const firstSentence = clean.split(/(?<=[.!?])\s+/)[0] || clean;
  const wordTokens = clean.toLowerCase().match(/[a-z0-9'%$.]+/g) ?? [];
  const firstSentenceWords =
    firstSentence.toLowerCase().match(/[a-z0-9'%$.]+/g) ?? [];

  const concreteMatches =
    clean.match(
      /\b(\d[\d,.]*\s?(%|k|m|b|x)?|\$\d[\d,.]*|\d+\s?(second|minute|hour|day|week|month|year|century|centuries)s?)\b/gi
    ) ?? [];
  const vagueCount = wordTokens.filter((w) => VAGUE_HYPE_WORDS.has(w)).length;
  const fillerCount = wordTokens.filter((w) => FILLER_WORDS.has(w)).length;
  const properNouns = clean
    .split(/\s+/)
    .slice(1)
    .filter((w) => /^[A-Z][a-zA-Z]{2,}/.test(w)).length;

  const specificity = Math.max(
    25,
    Math.min(
      100,
      44 +
        concreteMatches.length * 20 +
        Math.min(20, properNouns * 6) -
        vagueCount * 14 -
        fillerCount * 8
    )
  );

  const youMatches =
    clean.match(/\b(you|your|you're|ours|we|us|most people|everyone)\b/gi) ?? [];
  const firstSixHasYou = /\b(you|your|we|our|most people|while our)\b/i.test(
    clean.split(/\s+/).slice(0, 8).join(" ")
  );
  const address = Math.max(
    35,
    Math.min(100, 38 + youMatches.length * 18 + (firstSixHasYou ? 24 : 0))
  );

  const stakeMatches =
    clean.match(
      /\b(lose|lost|waste|fail|broke|cost|risk|before|stop|never|die|died|dead|collapse|crumble|crumbles|destroyed|fatal|brutal|trapped|hidden|vanished)\b/gi
    ) ?? [];
  const stakes = Math.max(
    30,
    Math.min(
      100,
      36 + stakeMatches.length * 22 + (concreteMatches.length > 0 ? 14 : 0)
    )
  );

  const curiosityMatches =
    clean.match(
      /\b(why|how|what|which|until|before|but|yet|nobody|almost|except|reason|defiant|mystery|beneath|secretly|quietly)\b/gi
    ) ?? [];
  const endsQuestion = clean.endsWith("?") ? 16 : 0;
  const selfClosedPenalty = /\b(because|so that|which means)\b/i.test(clean)
    ? -15
    : 0;
  const curiosity = Math.max(
    30,
    Math.min(
      100,
      42 + curiosityMatches.length * 16 + endsQuestion + selfClosedPenalty
    )
  );

  const fLen = firstSentenceWords.length || wordTokens.length;
  let brevity = 100;
  if (fLen >= 9 && fLen <= 26) brevity = 96;
  else if (fLen < 9) brevity = Math.max(45, 96 - (9 - fLen) * 8);
  else brevity = Math.max(42, 96 - (fLen - 26) * 3);

  let bestFormula = YOUTUBE_21_HOOK_FORMULAS[1]; // default Contrarian Flip
  let bestHits = 0;
  for (const f of YOUTUBE_21_HOOK_FORMULAS) {
    const hits = f.patterns.filter((re) => re.test(clean)).length;
    if (hits > bestHits) {
      bestHits = hits;
      bestFormula = f;
    }
  }

  const axisMap: Record<string, number> = {
    SPECIFICITY: specificity,
    ADDRESS: address,
    STAKES: stakes,
    CURIOSITY: curiosity,
    BREVITY: brevity,
  };
  const vals = Object.values(axisMap);
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  let weakestAxis = "SPECIFICITY";
  let minVal = 999;
  for (const [k, v] of Object.entries(axisMap)) {
    if (v < minVal) {
      minVal = v;
      weakestAxis = k;
    }
  }

  // Exact hookscore.py 60% mean + 40% weakest-link formula
  const verdictScore = Math.round(mean * 0.6 + minVal * 0.4);
  const band: HookScoreBreakdown["band"] =
    verdictScore >= 76 ? "STRONG" : verdictScore >= 58 ? "WORKABLE" : "REWRITE";

  return {
    verdictScore,
    band,
    matchedFormulaName: bestFormula.name,
    matchedFormulaVi: bestFormula.viName,
    axes: {
      specificity,
      address,
      stakes,
      curiosity,
      brevity,
    },
    weakestAxis,
    fixAdviceVi: FIX_ADVICE_VI[weakestAxis] ?? FIX_ADVICE_VI.SPECIFICITY,
  };
}

/**
 * Anti-Slop sanitizer from smixs/visual-skills (de-slop.md §3):
 * Strips generic AI booster words that cause plastic/glossy AI look.
 */
const BANNED_SLOP_BOOSTERS =
  /\b(8k|4k|ultra-detailed|hyper-detailed|ultra-realistic|hyper-realistic|photorealistic render|masterpiece|best quality|sharp focus|intricate detail|flawless|stunning|award-winning)\b,?\s*/gi;

export function sanitizeDeSlopPrompt(
  prompt: string,
  keepArtisticPolish = false
): string {
  if (keepArtisticPolish) return prompt.replace(/\s+/g, " ").trim();
  return prompt
    .replace(BANNED_SLOP_BOOSTERS, "")
    .replace(/,\s*,/g, ",")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Shared Visual Consistency Layer (Style DNA) from ai-video-storyboard-skill & art-consistency
 */
export interface VisualConsistencyBible {
  colorPaletteHexAndNames: string;
  captureMediumPipeline: string;
  lightingAndAtmosphere: string;
  lensAndCameraLanguage: string;
  recurringSubjectAnchors: string;
  deSlopNegativeConstraints: string;
}

export interface ScriptSceneItem {
  sceneNumber: number;
  timestamp: string;
  retentionRoleVi: string; // Hook / The Turn (0:15-0:45) / Value Beat / Midpoint Re-Hook / Payoff
  chapterTitleVi: string;
  shotType: ShotTypeCode; // ECU, CU, MS, WS, LOW_ANGLE, OVERHEAD...
  cameraMovement: string; // Static locked-off / Slow dolly-in / Tracking pan / Rack focus
  narrationTargetLang: string;
  narrationVi: string;
  imagePromptEn: string; // Still frame prompt (Nano Banana / ImageFX / Midjourney / Flux)
  videoMotionPromptEn: string; // Multi-shot AI Video prompt (Veo 3.1 / Kling 3.0 / Seedance / Runway)
  motionAndSfxVi: string;
}

export interface GeneratedScriptPackage {
  titleTargetLang: string;
  titleVi: string;
  country: CountryCode;
  lengthPreset: ScriptLengthPreset;
  visualStyle: VisualStylePreset;
  estimatedWordCount: number;
  estimatedDurationVi: string;
  viExecutiveSummary: string;
  hookCandidates: ScoredHookCandidate[]; // Top 2 scored hooks from the 21 formulas!
  visualBible: VisualConsistencyBible; // Locked Style DNA across all shots!
  cleanVoiceoverText: string;
  scenes: ScriptSceneItem[];
  thumbnailAiPromptEn: string;
  thumbnailTextOverlay: string;
  postProductionChecklistVi: string[];
  seoPack: {
    alternativeTitles: string[];
    descriptionWithTimestamps: string;
    tagsCsv: string;
    pinnedCommentTargetLang: string;
  };
  generatedBy: "ai" | "template_fallback";
  modelUsed?: string;
}

export interface ScriptStudioInput {
  titleOrTopic: string;
  country: CountryCode;
  strategyNameVi?: string;
  hook30sHintVi?: string;
  chaptersHintVi?: string[];
  thumbnailTextHint?: string;
  thumbnailVisualHintVi?: string;
  lengthPreset?: ScriptLengthPreset;
  visualStyle?: VisualStylePreset;
  forceRefresh?: boolean;
}

export const SCRIPT_LENGTH_OPTIONS: Array<{
  id: ScriptLengthPreset;
  label: string;
  aspectRatio: "16:9" | "9:16";
  sceneCount: number;
  targetWordsNote: string;
}> = [
  {
    id: "shorts_60s",
    label: "YouTube Shorts (50–60 giây)",
    aspectRatio: "9:16",
    sceneCount: 7,
    targetWordsNote: "~140–170 từ • Nhịp 5-8s/cảnh, khung dọc 9:16",
  },
  {
    id: "midroll_10m",
    label: "Long-form Mid-roll (8–12 phút)",
    aspectRatio: "16:9",
    sceneCount: 12,
    targetWordsNote: "Cấu trúc vượt 3 điểm rớt view + Midpoint Re-hook • 16:9",
  },
  {
    id: "docu_18m",
    label: "Documentary Chuyên sâu (15–20+ phút)",
    aspectRatio: "16:9",
    sceneCount: 16,
    targetWordsNote: "Kể chuyện điện ảnh cày Watch-time & RPM cao • 16:9",
  },
];

export const VISUAL_STYLE_OPTIONS: Array<{
  id: VisualStylePreset;
  label: string;
  isPhotographicDeSlop: boolean;
  defaultBible: VisualConsistencyBible;
  promptSuffixEn: string;
}> = [
  {
    id: "cinematic_realistic",
    label: "Điện ảnh chân thực (De-Slop 35mm Film Scan)",
    isPhotographicDeSlop: true,
    defaultBible: {
      colorPaletteHexAndNames:
        "Deep Obsidian (#0D1117), Warm Tungsten Amber (#D97706), Desaturated Slate (#475569), Muted Parchment (#CBD5E1)",
      captureMediumPipeline:
        "35mm Kodak Vision3 500T colour negative lab scan, authentic film grain, mild highlight halation, soft natural blacks",
      lightingAndAtmosphere:
        "Motivated chiaroscuro side-key lighting at 45 degrees, natural shadow falloff, atmospheric dust motes, low micro-contrast",
      lensAndCameraLanguage:
        "40mm Panavision anamorphic prime lens, shallow depth of field, natural skin/fabric texture with located wear",
      recurringSubjectAnchors:
        "Consistent period-accurate wardrobe creases, weathered surfaces, grounded documentary realism across every frame",
      deSlopNegativeConstraints:
        "NO plastic poreless skin, NO HDR bloom, NO neon oversaturation, NO symmetry idol faces, NO floating text or watermarks",
    },
    promptSuffixEn:
      "shot on 35mm Kodak Vision3 500T colour negative lab scan, 40mm anamorphic prime lens, motivated chiaroscuro side lighting, visible natural film grain, subtle highlight halation, muted documentary color grade, low micro-contrast, authentic surface wear, no HDR bloom, no text",
  },
  {
    id: "classical_oil",
    label: "Tranh sơn dầu cổ điển (Lịch sử / Triết học)",
    isPhotographicDeSlop: false,
    defaultBible: {
      colorPaletteHexAndNames:
        "Burnt Umber (#3E2723), Venetian Gold (#C5A059), Deep Prussian Blue (#1B263B), Raw Linen (#E0D5C1)",
      captureMediumPipeline:
        "18th-century oil on coarse linen canvas, archival museum pigment scan, visible impasto knife & bristle brushwork",
      lightingAndAtmosphere:
        "Rembrandt single-source candle/torch chiaroscuro, dramatic warm-to-cool tonal transition",
      lensAndCameraLanguage:
        "Classical Renaissance 3-point perspective staging, painterly depth cues",
      recurringSubjectAnchors:
        "Consistent classical drapery folds, aged varnish patina, unified oil brushwork density",
      deSlopNegativeConstraints:
        "NO modern digital airbrush, NO anime/cartoon outlines, NO glossy 3D CGI sheen, NO text",
    },
    promptSuffixEn:
      "18th-century classical oil painting on coarse linen canvas, Rembrandt chiaroscuro lighting, visible impasto bristle brushwork and aged varnish patina, Burnt Umber and Venetian Gold palette, archival museum fine art, no modern digital airbrush, no text",
  },
  {
    id: "dark_sketch",
    label: "Minh họa tối giản nền đen (Tâm lý / Stoicism)",
    isPhotographicDeSlop: false,
    defaultBible: {
      colorPaletteHexAndNames:
        "Pure Charcoal Void (#090C10), Ivory Chalk (#F1F5F9), Muted Crimson Accent (#DC2626), Antique Brass (#B45309)",
      captureMediumPipeline:
        "Hand-drawn charcoal and fine etching ink on textured black cotton paper",
      lightingAndAtmosphere:
        "High-contrast rim silhouette emerging from negative dark space, single warm focal accent",
      lensAndCameraLanguage:
        "Symbolic editorial framing, centered geometric balance, generous negative space",
      recurringSubjectAnchors:
        "Consistent cross-hatching stroke weight, faceless shadowed silhouettes, recurring red thread/accent motif",
      deSlopNegativeConstraints:
        "NO cluttered background scenery, NO colorful gradients, NO comic speech bubbles, NO text",
    },
    promptSuffixEn:
      "minimalist psychological etching ink and white charcoal illustration on textured #090C10 black cotton paper, single muted crimson focal accent, symbolic editorial composition, consistent cross-hatching line weight, high contrast negative space, no text",
  },
  {
    id: "3d_infographic",
    label: "Đạo diễn 3D / Địa chính trị / Công nghệ",
    isPhotographicDeSlop: false,
    defaultBible: {
      colorPaletteHexAndNames:
        "Carbon Matte (#0F172A), Telemetry Emerald (#10B981), Tactical Amber (#F59E0B), Cool Titanium (#94A3B8)",
      captureMediumPipeline:
        "Physical miniature tabletop diorama photographed on medium-format macro lens with subtle tilt-shift",
      lightingAndAtmosphere:
        "Dark command-room overhead softbox with rim-lit topographic contours",
      lensAndCameraLanguage:
        "50mm macro tilt-shift perspective, controlled depth of field, clean architectural lines",
      recurringSubjectAnchors:
        "Consistent matte carbon terrain material, unified amber/emerald signal highlights across all scenes",
      deSlopNegativeConstraints:
        "NO unreadable gibberish labels, NO messy sci-fi HUD clutter, NO purple cyberpunk neon",
    },
    promptSuffixEn:
      "tactile dark-studio 3D architectural diorama, matte carbon and brushed titanium materials, subtle emerald and amber rim accents, 50mm tilt-shift macro lens, clean studio softbox lighting, no gibberish text labels",
  },
];
