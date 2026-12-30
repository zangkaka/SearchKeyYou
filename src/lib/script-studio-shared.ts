import type { CountryCode } from "./types";

export type ScriptLengthPreset = "shorts_60s" | "midroll_10m" | "docu_18m";

export type VisualStylePreset =
  | "cinematic_realistic"
  | "classical_oil"
  | "dark_sketch"
  | "3d_infographic";

export interface ScriptSceneItem {
  sceneNumber: number;
  timestamp: string;
  chapterTitleVi: string;
  narrationTargetLang: string;
  narrationVi: string;
  imagePromptEn: string;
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
  cleanVoiceoverText: string;
  scenes: ScriptSceneItem[];
  thumbnailAiPromptEn: string;
  thumbnailTextOverlay: string;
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
    targetWordsNote: "~140–170 từ • Tốc độ nhanh, khung dọc 9:16",
  },
  {
    id: "midroll_10m",
    label: "Long-form Mid-roll (8–12 phút)",
    aspectRatio: "16:9",
    sceneCount: 12,
    targetWordsNote: "Bố cục 5 chương bật quảng cáo giữa video • Khung ngang 16:9",
  },
  {
    id: "docu_18m",
    label: "Documentary Chuyên sâu (15–20+ phút)",
    aspectRatio: "16:9",
    sceneCount: 16,
    targetWordsNote: "Kể chuyện chiều sâu cày Watch-time & RPM cao • Khung ngang 16:9",
  },
];

export const VISUAL_STYLE_OPTIONS: Array<{
  id: VisualStylePreset;
  label: string;
  promptSuffixEn: string;
}> = [
  {
    id: "cinematic_realistic",
    label: "Điện ảnh chân thực (Netflix Documentary)",
    promptSuffixEn:
      "cinematic documentary still, 35mm anamorphic lens, dramatic chiaroscuro lighting, rich film grain, moody dark color grading, ultra-detailed, photorealistic, no text, no watermark",
  },
  {
    id: "classical_oil",
    label: "Tranh sơn dầu cổ điển (Lịch sử / Triết học)",
    promptSuffixEn:
      "masterpiece classical 18th-century oil painting style, Rembrandt dramatic lighting, rich canvas brushstroke texture, museum fine art aesthetic, atmospheric depth, no text",
  },
  {
    id: "dark_sketch",
    label: "Minh họa tối giản nền đen (Tâm lý / Stoicism)",
    promptSuffixEn:
      "minimalist psychological ink and charcoal illustration on deep obsidian dark background, subtle warm gold accent glow, symbolic editorial art, high contrast, clean composition, no text",
  },
  {
    id: "3d_infographic",
    label: "Đồ họa 3D / Địa chính trị / Công nghệ",
    promptSuffixEn:
      "sleek 3D Unreal Engine 5 editorial render, dark studio lighting, glowing telemetry accents, isometric depth of field, ultra-crisp modern documentary visual, no text",
  },
];
