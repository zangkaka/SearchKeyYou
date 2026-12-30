"use client";

import { MARKETS } from "@/lib/constants";
import { downloadTextFile } from "@/lib/formatters";
import {
  SCRIPT_LENGTH_OPTIONS,
  VISUAL_STYLE_OPTIONS,
  type GeneratedScriptPackage,
  type ScriptLengthPreset,
  type ScriptStudioInput,
  type VisualStylePreset,
} from "@/lib/script-studio-shared";
import type { ProjectRecord } from "@/lib/types";
import {
  Check,
  Copy,
  Download,
  FileText,
  FolderCheck,
  Image as ImageIcon,
  Mic,
  RefreshCw,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

interface ScriptStudioModalProps {
  request: ScriptStudioInput | null;
  projects: ProjectRecord[];
  onClose: () => void;
  onSaveScriptToProject: (params: {
    projectId: number;
    pkg: GeneratedScriptPackage;
  }) => Promise<void>;
}

type StudioTab = "voiceover" | "storyboard" | "seo_pack";

function exportFullPackageMarkdown(pkg: GeneratedScriptPackage): void {
  const lines: string[] = [
    `# KỊCH BẢN SẢN XUẤT YOUTUBE FACELESS — ${pkg.titleTargetLang}`,
    `- **Dịch tiêu đề**: ${pkg.titleVi}`,
    `- **Thị trường**: ${pkg.country} | **Thời lượng đọc**: ${pkg.estimatedDurationVi}`,
    `- **Tóm tắt mạch truyện**: ${pkg.viExecutiveSummary}`,
    "",
    "---",
    "## 1. LỜI THOẠI SẠCH CHO ELEVENLABS / TTS",
    "",
    pkg.cleanVoiceoverText,
    "",
    "---",
    "## 2. DANH SÁCH PROMPT TẠO ẢNH AI HÀNG LOẠT (1 DÒNG / CẢNH)",
    "",
    ...pkg.scenes.map((s) => s.imagePromptEn),
    "",
    "---",
    "## 3. BẢNG PHÂN CẢNH CHI TIẾT (STORYBOARD)",
    "",
    ...pkg.scenes.flatMap((s) => [
      `### Cảnh #${s.sceneNumber} (${s.timestamp}) — ${s.chapterTitleVi}`,
      `- **Lời thoại gốc**: ${s.narrationTargetLang}`,
      `- **Nghĩa tiếng Việt**: _${s.narrationVi}_`,
      `- **Prompt Ảnh AI**: \`${s.imagePromptEn}\``,
      `- **Chuyển động & SFX**: ${s.motionAndSfxVi}`,
      "",
    ]),
    "---",
    "## 4. THUMBNAIL & GÓI ĐĂNG YOUTUBE CHUẨN SEO",
    `- **Chữ trên Thumbnail**: "${pkg.thumbnailTextOverlay}"`,
    `- **Prompt tạo ảnh Thumbnail AI**: \`${pkg.thumbnailAiPromptEn}\``,
    `- **Tiêu đề thay thế A/B Test**:\n${pkg.seoPack.alternativeTitles.map((t) => `  - ${t}`).join("\n")}`,
    "",
    "### Mô tả Video kèm Timestamps:",
    pkg.seoPack.descriptionWithTimestamps,
    "",
    "### Tags (CSV):",
    pkg.seoPack.tagsCsv,
    "",
    "### Bình luận ghim (Pinned Comment):",
    pkg.seoPack.pinnedCommentTargetLang,
  ];

  const slug = pkg.titleTargetLang
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);

  downloadTextFile(
    `kich-ban-${slug || "youtube-faceless"}.md`,
    lines.join("\n"),
    "text/markdown;charset=utf-8;"
  );
}

export default function ScriptStudioModal({
  request,
  projects,
  onClose,
  onSaveScriptToProject,
}: ScriptStudioModalProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>("voiceover");
  const [lengthPreset, setLengthPreset] =
    useState<ScriptLengthPreset>("midroll_10m");
  const [visualStyle, setVisualStyle] = useState<VisualStylePreset>(
    "cinematic_realistic"
  );
  const [loading, setLoading] = useState(false);
  const [pkg, setPkg] = useState<GeneratedScriptPackage | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<number>(
    projects[0]?.id ?? 1
  );

  useEffect(() => {
    if (
      projects.length > 0 &&
      !projects.some((p) => p.id === selectedProjectId)
    ) {
      setSelectedProjectId(projects[0].id);
    }
  }, [projects, selectedProjectId]);

  const runGenerate = async (
    overrideLength?: ScriptLengthPreset,
    overrideStyle?: VisualStylePreset,
    forceRefresh = false
  ) => {
    if (!request) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/script-studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...request,
          lengthPreset: overrideLength ?? lengthPreset,
          visualStyle: overrideStyle ?? visualStyle,
          forceRefresh,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể sinh kịch bản lúc này");
      }
      setPkg(data as GeneratedScriptPackage);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Đã có lỗi xảy ra khi viết kịch bản"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (request) {
      const initialLen = request.lengthPreset ?? "midroll_10m";
      const initialStyle = request.visualStyle ?? "cinematic_realistic";
      setLengthPreset(initialLen);
      setVisualStyle(initialStyle);
      setActiveTab("voiceover");
      setPkg(null);
      void runGenerate(initialLen, initialStyle, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  if (!request) return null;

  const market = MARKETS[request.country] ?? MARKETS.US;

  const copyToClipboard = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const batchImagePromptsText = pkg
    ? pkg.scenes.map((s) => s.imagePromptEn).join("\n")
    : "";

  const numberedImagePromptsText = pkg
    ? pkg.scenes
        .map(
          (s) =>
            `[Scene ${s.sceneNumber} | ${s.timestamp}]\n${s.imagePromptEn}`
        )
        .join("\n\n")
    : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs sm:p-6">
      <div className="flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#11161f] shadow-2xl">
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 bg-[#171e2a] px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#10b981] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                Phòng Biên Kịch AI &amp; Storyboard Tạo Ảnh ({market.flag}{" "}
                {market.name} • {market.languageName})
              </span>
              {pkg && (
                <span className="metric-mono rounded bg-white/10 px-2 py-0.5 text-[10px] text-[#38bdf8]">
                  {pkg.generatedBy === "ai"
                    ? `AI: ${pkg.modelUsed}`
                    : "Bản khung mẫu"}
                </span>
              )}
            </div>
            <h2 className="mt-1 line-clamp-1 text-base font-bold text-white">
              {pkg?.titleTargetLang ?? request.titleOrTopic}
            </h2>
            {pkg?.titleVi && (
              <p className="text-xs text-[#9ba6b8]">🇻🇳 {pkg.titleVi}</p>
            )}
          </div>

          <button
            id="close-script-studio-btn"
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-[#11161f] p-1.5 text-[#9ba6b8] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Configuration Bar: Length + Visual Style + Regenerate + Save/Export */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0b0e13] px-5 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <select
              id="script-length-select"
              value={lengthPreset}
              onChange={(e) =>
                setLengthPreset(e.target.value as ScriptLengthPreset)
              }
              className="rounded-lg border border-white/10 bg-[#171e2a] px-2.5 py-1.5 text-xs text-white"
            >
              {SCRIPT_LENGTH_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              id="script-style-select"
              value={visualStyle}
              onChange={(e) =>
                setVisualStyle(e.target.value as VisualStylePreset)
              }
              className="rounded-lg border border-white/10 bg-[#171e2a] px-2.5 py-1.5 text-xs text-white"
            >
              {VISUAL_STYLE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  Style ảnh: {opt.label}
                </option>
              ))}
            </select>

            <button
              id="regenerate-script-btn"
              type="button"
              disabled={loading}
              onClick={() => void runGenerate(lengthPreset, visualStyle, true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ef4444] px-3 py-1.5 font-semibold text-white hover:bg-[#dc2626] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              {loading ? "Đang viết..." : "Viết theo cấu hình này"}
            </button>
          </div>

          {pkg && !loading && (
            <div className="flex flex-wrap items-center gap-2">
              {projects.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <select
                    value={selectedProjectId}
                    onChange={(e) =>
                      setSelectedProjectId(Number(e.target.value))
                    }
                    className="rounded-lg border border-white/10 bg-[#171e2a] px-2 py-1.5 text-xs text-white"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      void onSaveScriptToProject({
                        projectId: selectedProjectId,
                        pkg,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#10b981] px-3 py-1.5 font-bold text-[#04130d] hover:bg-[#34d399]"
                  >
                    <FolderCheck className="h-3.5 w-3.5" />
                    Lưu vào cột &ldquo;Đang làm&rdquo;
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => exportFullPackageMarkdown(pkg)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#171e2a] px-3 py-1.5 font-medium text-white hover:border-white/25"
              >
                <Download className="h-3.5 w-3.5" />
                Tải trọn bộ (.md)
              </button>
            </div>
          )}
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex border-b border-white/10 bg-[#11161f] px-5">
          {[
            {
              id: "voiceover",
              label: "1. Lời Thoại Sạch (Đưa vào ElevenLabs)",
              icon: Mic,
            },
            {
              id: "storyboard",
              label: `2. Phân Cảnh & Prompt Tạo Ảnh AI (${pkg?.scenes.length ?? 0} cảnh)`,
              icon: ImageIcon,
            },
            {
              id: "seo_pack",
              label: "3. Prompt Thumbnail & Gói Đăng YouTube SEO",
              icon: UploadCloud,
            },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                id={`script-tab-${t.id}`}
                type="button"
                onClick={() => setActiveTab(t.id as StudioTab)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition ${
                  active
                    ? "border-[#10b981] text-white"
                    : "border-transparent text-[#9ba6b8] hover:text-white"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${
                    active ? "text-[#10b981]" : "text-[#667387]"
                  }`}
                />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex h-full flex-col items-center justify-center space-y-4 text-center">
              <RefreshCw className="h-8 w-8 animate-spin text-[#10b981]" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-white">
                  AI đang viết full lời thoại {market.languageName} &amp; thiết
                  kế danh sách Prompt ảnh từng cảnh...
                </p>
                <p className="text-xs text-[#9ba6b8]">
                  Quá trình này mất khoảng 8–20 giây để đảm bảo lời thoại sạch,
                  có chiều sâu và đồng nhất phong cách hình ảnh.
                </p>
              </div>
            </div>
          ) : errorMsg ? (
            <div className="rounded-xl border border-[#ef4444]/40 bg-[#ef4444]/10 p-4 text-xs text-[#fca5a5]">
              {errorMsg}
            </div>
          ) : pkg ? (
            <>
              {/* TAB 1: CLEAN VOICEOVER FOR ELEVENLABS */}
              {activeTab === "voiceover" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#171e2a] p-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-white">
                        <FileText className="h-4 w-4 text-[#10b981]" />
                        <span>
                          Bản Lời Thoại Sạch 100% ({pkg.estimatedDurationVi})
                        </span>
                      </div>
                      <p className="text-xs text-[#9ba6b8]">
                        <strong>Tóm tắt duyệt nhanh:</strong>{" "}
                        {pkg.viExecutiveSummary}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        id="copy-clean-voiceover-btn"
                        type="button"
                        onClick={() =>
                          void copyToClipboard(
                            "voiceover_all",
                            pkg.cleanVoiceoverText
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#10b981] px-4 py-2 text-xs font-bold text-[#04130d] hover:bg-[#34d399]"
                      >
                        {copiedKey === "voiceover_all" ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Đã Copy Lời Thoại Sạch!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Lời Thoại Dán ElevenLabs
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            "elevenlabs-voiceover.txt",
                            pkg.cleanVoiceoverText,
                            "text/plain;charset=utf-8;"
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#11161f] px-3 py-2 text-xs font-medium text-white hover:border-white/25"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Tải .txt
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#0b0e13] p-5">
                    <pre className="font-sans text-sm leading-7 whitespace-pre-wrap text-[#e2e8f0]">
                      {pkg.cleanVoiceoverText}
                    </pre>
                  </div>
                </div>
              )}

              {/* TAB 2: SCENE-BY-SCENE AI IMAGE PROMPTS */}
              {activeTab === "storyboard" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#171e2a] p-4">
                    <div>
                      <h3 className="text-xs font-bold text-white">
                        Danh Sách {pkg.scenes.length} Prompt Tạo Ảnh AI Đồng Nhất
                        Phong Cách
                      </h3>
                      <p className="mt-0.5 text-xs text-[#9ba6b8]">
                        Dùng trực tiếp cho{" "}
                        <strong className="text-white">
                          Google ImageFX, Midjourney, Leonardo AI, Ideogram hoặc
                           tools tạo ảnh hàng loạt (Auto Whisk / Batch)
                        </strong>
                        .
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        id="copy-batch-image-prompts-btn"
                        type="button"
                        onClick={() =>
                          void copyToClipboard(
                            "batch_prompts",
                            batchImagePromptsText
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#ef4444] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#dc2626]"
                      >
                        {copiedKey === "batch_prompts" ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Đã Copy (1 dòng = 1 ảnh)!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Batch (1 dòng / prompt)
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            "ai-image-prompts.txt",
                            numberedImagePromptsText,
                            "text/plain;charset=utf-8;"
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#11161f] px-3 py-2 text-xs font-medium text-white hover:border-white/25"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Tải danh sách Prompt (.txt)
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {pkg.scenes.map((scene) => (
                      <article
                        key={scene.sceneNumber}
                        className="rounded-xl border border-white/10 bg-[#171e2a] p-4 space-y-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="metric-mono rounded bg-[#ef4444] px-2 py-0.5 font-bold text-white">
                              CẢNH #{scene.sceneNumber}
                            </span>
                            <span className="metric-mono text-[#fcd34d]">
                              {scene.timestamp}
                            </span>
                            <span className="font-bold text-white">
                              — {scene.chapterTitleVi}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              void copyToClipboard(
                                `scene_prompt_${scene.sceneNumber}`,
                                scene.imagePromptEn
                              )
                            }
                            className="inline-flex items-center gap-1 rounded border border-white/10 bg-[#0b0e13] px-2.5 py-1 text-[11px] font-semibold text-[#10b981] hover:border-white/25"
                          >
                            {copiedKey ===
                            `scene_prompt_${scene.sceneNumber}` ? (
                              <>
                                <Check className="h-3 w-3" />
                                Đã chép Prompt Ảnh
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy Prompt Ảnh #{scene.sceneNumber}
                              </>
                            )}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                          {/* Left: Voiceover + Vietnamese translation */}
                          <div className="rounded-lg bg-[#0b0e13] p-3 space-y-1.5">
                            <div className="text-[10px] font-bold text-[#667387] uppercase">
                              Lời thoại ({market.languageName}):
                            </div>
                            <p className="leading-relaxed text-[#f3f5f8]">
                              {scene.narrationTargetLang}
                            </p>
                            {scene.narrationVi && (
                              <p className="border-t border-white/[0.06] pt-1.5 text-[11px] italic text-[#9ba6b8]">
                                🇻🇳 {scene.narrationVi}
                              </p>
                            )}
                          </div>

                          {/* Right: English AI Image Prompt + Motion/SFX */}
                          <div className="rounded-lg border border-[#10b981]/20 bg-[#0b0e13] p-3 space-y-2">
                            <div className="text-[10px] font-bold text-[#10b981] uppercase">
                              AI Image Prompt (Midjourney / ImageFX / Leonardo):
                            </div>
                            <p className="metric-mono text-[11px] leading-relaxed text-[#d0d7e2]">
                              {scene.imagePromptEn}
                            </p>
                            {scene.motionAndSfxVi && (
                              <div className="border-t border-white/[0.06] pt-1.5 text-[11px] text-[#fcd34d]">
                                🎬 <strong>Dựng &amp; SFX:</strong>{" "}
                                {scene.motionAndSfxVi}
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: THUMBNAIL AI PROMPT & YOUTUBE UPLOAD SEO PACK */}
              {activeTab === "seo_pack" && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {/* Thumbnail AI Prompt */}
                  <div className="rounded-xl border border-white/10 bg-[#171e2a] p-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-white uppercase">
                        Prompt Tạo Ảnh Thumbnail AI (Ideogram / Midjourney)
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          void copyToClipboard(
                            "thumb_prompt",
                            pkg.thumbnailAiPromptEn
                          )
                        }
                        className="rounded border border-white/10 bg-[#0b0e13] px-2.5 py-1 text-[11px] font-semibold text-[#10b981]"
                      >
                        {copiedKey === "thumb_prompt" ? "Đã chép!" : "Copy Prompt"}
                      </button>
                    </div>
                    <div className="rounded-lg bg-[#0b0e13] p-3">
                      <span className="metric-mono rounded bg-[#f59e0b]/20 px-2 py-0.5 text-[11px] font-bold text-[#fcd34d]">
                        CHỮ CHÈN TRÊN ẢNH: &ldquo;{pkg.thumbnailTextOverlay}&rdquo;
                      </span>
                      <p className="metric-mono mt-2 leading-relaxed text-[#d0d7e2]">
                        {pkg.thumbnailAiPromptEn}
                      </p>
                    </div>

                    <div className="space-y-1.5 pt-2">
                      <div className="font-bold text-white">
                        3 Biến thể Tiêu đề để A/B Test trên YouTube Studio:
                      </div>
                      {pkg.seoPack.alternativeTitles.map((t, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between gap-2 rounded bg-[#0b0e13] px-3 py-2 text-[#f3f5f8]"
                        >
                          <span>
                            {i + 1}. {t}
                          </span>
                          <button
                            type="button"
                            onClick={() => void copyToClipboard(`alt_t_${i}`, t)}
                            className="text-[11px] text-[#38bdf8] hover:underline"
                          >
                            {copiedKey === `alt_t_${i}` ? "Đã chép" : "Copy"}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* SEO Description, Tags & Pinned Comment */}
                  <div className="rounded-xl border border-white/10 bg-[#171e2a] p-4 space-y-3 text-xs">
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-bold text-white">
                          Mô Tả Video Chuẩn SEO (Kèm Timestamps):
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void copyToClipboard(
                              "seo_desc",
                              pkg.seoPack.descriptionWithTimestamps
                            )
                          }
                          className="text-[11px] font-semibold text-[#10b981] hover:underline"
                        >
                          {copiedKey === "seo_desc" ? "Đã chép!" : "Copy Mô tả"}
                        </button>
                      </div>
                      <pre className="max-h-44 overflow-y-auto rounded-lg bg-[#0b0e13] p-3 font-sans whitespace-pre-wrap text-[#d0d7e2]">
                        {pkg.seoPack.descriptionWithTimestamps}
                      </pre>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-bold text-white">
                          Bộ Từ Khóa Tags (Dán thẳng ô Tags YouTube):
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void copyToClipboard(
                              "seo_tags",
                              pkg.seoPack.tagsCsv
                            )
                          }
                          className="text-[11px] font-semibold text-[#10b981] hover:underline"
                        >
                          {copiedKey === "seo_tags" ? "Đã chép!" : "Copy Tags"}
                        </button>
                      </div>
                      <div className="rounded-lg bg-[#0b0e13] p-3 text-[#9ba6b8]">
                        {pkg.seoPack.tagsCsv}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-bold text-white">
                          Bình Luận Ghim Mẫu (Kéo Comment tăng đề xuất):
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void copyToClipboard(
                              "seo_pin",
                              pkg.seoPack.pinnedCommentTargetLang
                            )
                          }
                          className="text-[11px] font-semibold text-[#10b981] hover:underline"
                        >
                          {copiedKey === "seo_pin" ? "Đã chép!" : "Copy"}
                        </button>
                      </div>
                      <div className="rounded-lg bg-[#0b0e13] p-3 italic text-[#e2e8f0]">
                        &ldquo;{pkg.seoPack.pinnedCommentTargetLang}&rdquo;
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
