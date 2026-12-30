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
  Award,
  Camera,
  Check,
  CheckSquare,
  Copy,
  Download,
  FileText,
  Film,
  FolderCheck,
  Image as ImageIcon,
  Mic,
  Palette,
  RefreshCw,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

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
type PromptOutputMode = "still_image" | "video_motion";

function exportFullPackageMarkdown(
  pkg: GeneratedScriptPackage,
  activeVoiceover: string
): void {
  const lines: string[] = [
    `# KỊCH BẢN & VISUAL DNA YOUTUBE FACELESS — ${pkg.titleTargetLang}`,
    `- **Dịch tiêu đề**: ${pkg.titleVi}`,
    `- **Thị trường**: ${pkg.country} | **Thời lượng đọc**: ${pkg.estimatedDurationVi}`,
    `- **Chiến lược giữ chân**: ${pkg.viExecutiveSummary}`,
    "",
    "---",
    "## 1. BẢNG CHẤM ĐIỂM 2 HOOK ĐỐI KHÁNG (YT-SCRIPT 21 FORMULAS)",
    ...pkg.hookCandidates.flatMap((h, i) => [
      `### Phương án Hook #${i + 1}: ${h.formulaNameVi} — Điểm HookScore: ${h.score.verdictScore}/100 (${h.score.band})`,
      `- **Lời Hook**: "${h.hookTextTargetLang}"`,
      `- **Dịch Việt**: _${h.hookTextVi}_`,
      `- **5 Trục điểm**: Specificity ${h.score.axes.specificity} | Address ${h.score.axes.address} | Stakes ${h.score.axes.stakes} | Curiosity ${h.score.axes.curiosity} | Brevity ${h.score.axes.brevity}`,
      "",
    ]),
    "---",
    "## 2. LỜI THOẠI SẠCH 100% CHO ELEVENLABS / TTS",
    "",
    activeVoiceover,
    "",
    "---",
    "## 3. VISUAL CONSISTENCY BIBLE (KHÓA ĐỒNG NHẤT HÌNH ẢNH & DE-SLOP)",
    `- **Bảng màu cố định**: ${pkg.visualBible.colorPaletteHexAndNames}`,
    `- **Thiết bị / Chất liệu (Capture Pipeline)**: ${pkg.visualBible.captureMediumPipeline}`,
    `- **Ánh sáng & Không khí**: ${pkg.visualBible.lightingAndAtmosphere}`,
    `- **Ống kính & Ngôn ngữ máy quay**: ${pkg.visualBible.lensAndCameraLanguage}`,
    `- **Chi tiết mỏ neo xuyên suốt**: ${pkg.visualBible.recurringSubjectAnchors}`,
    `- **Ràng buộc loại trừ (De-Slop)**: ${pkg.visualBible.deSlopNegativeConstraints}`,
    "",
    "---",
    "## 4. DANH SÁCH PROMPT TẠO ẢNH AI HÀNG LOẠT (1 DÒNG / CẢNH)",
    "",
    ...pkg.scenes.map((s) => s.imagePromptEn),
    "",
    "---",
    "## 5. DANH SÁCH PROMPT TẠO VIDEO CHUYỂN ĐỘNG (VEO 3.1 / KLING 3.0 / RUNWAY)",
    "",
    ...pkg.scenes.map((s) => s.videoMotionPromptEn),
    "",
    "---",
    "## 6. BẢNG PHÂN CẢNH CHI TIẾT (SHOT-LIST STORYBOARD)",
    "",
    ...pkg.scenes.flatMap((s) => [
      `### Cảnh #${s.sceneNumber} (${s.timestamp}) [${s.shotType} • ${s.cameraMovement}] — ${s.chapterTitleVi}`,
      `- **Vai trò giữ chân**: ${s.retentionRoleVi}`,
      `- **Lời thoại**: ${s.narrationTargetLang}`,
      `- **Nghĩa tiếng Việt**: _${s.narrationVi}_`,
      `- **Prompt Ảnh Tĩnh (De-Slop)**: \`${s.imagePromptEn}\``,
      `- **Prompt Video AI (5s)**: \`${s.videoMotionPromptEn}\``,
      `- **Dựng & SFX**: ${s.motionAndSfxVi}`,
      "",
    ]),
    "---",
    "## 7. THUMBNAIL, CHECKLIST HẬU KỲ & GÓI ĐĂNG YOUTUBE SEO",
    `- **Chữ trên Thumbnail**: "${pkg.thumbnailTextOverlay}"`,
    `- **Prompt tạo ảnh Thumbnail AI**: \`${pkg.thumbnailAiPromptEn}\``,
    "",
    "### Checklist Hậu Kỳ:",
    ...pkg.postProductionChecklistVi.map((c) => `- [ ] ${c}`),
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
    `kich-ban-pro-${slug || "youtube-faceless"}.md`,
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
  const [promptMode, setPromptMode] = useState<PromptOutputMode>("still_image");
  const [selectedHookIdx, setSelectedHookIdx] = useState<number>(0);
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
      setSelectedHookIdx(0);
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
      setPromptMode("still_image");
      setSelectedHookIdx(0);
      setPkg(null);
      void runGenerate(initialLen, initialStyle, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  // Live voiceover text reflecting whichever Hook candidate (#1 or #2) the user activates!
  const activeVoiceoverText = useMemo(() => {
    if (!pkg) return "";
    const chosenHook = pkg.hookCandidates?.[selectedHookIdx];
    if (!chosenHook || pkg.scenes.length === 0) {
      return pkg.cleanVoiceoverText;
    }
    const updatedScenes = pkg.scenes.map((s, idx) =>
      idx === 0 ? chosenHook.hookTextTargetLang : s.narrationTargetLang
    );
    return updatedScenes.filter(Boolean).join("\n\n");
  }, [pkg, selectedHookIdx]);

  if (!request) return null;

  const market = MARKETS[request.country] ?? MARKETS.US;

  const copyToClipboard = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const batchPromptsText = pkg
    ? pkg.scenes
        .map((s) =>
          promptMode === "still_image"
            ? s.imagePromptEn
            : s.videoMotionPromptEn
        )
        .join("\n")
    : "";

  const visualDnaSummaryText = pkg
    ? [
        `Palette: ${pkg.visualBible.colorPaletteHexAndNames}`,
        `Medium: ${pkg.visualBible.captureMediumPipeline}`,
        `Lighting: ${pkg.visualBible.lightingAndAtmosphere}`,
        `Lens: ${pkg.visualBible.lensAndCameraLanguage}`,
        `Anchors: ${pkg.visualBible.recurringSubjectAnchors}`,
        `Constraints: ${pkg.visualBible.deSlopNegativeConstraints}`,
      ].join("\n")
    : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs sm:p-6">
      <div className="flex h-[93vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#11161f] shadow-2xl">
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 bg-[#171e2a] px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#10b981] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                Pro Script &amp; Visual DNA Director ({market.flag} {market.code}{" "}
                • Tích hợp 21 Hook Formulas + De-Slop Visual Skills)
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

        {/* Configuration Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0b0e13] px-5 py-2.5 text-xs">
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
                  Visual DNA: {opt.label}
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
              {loading ? "Đang sản xuất..." : "Tạo lại theo cấu hình"}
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
                        pkg: {
                          ...pkg,
                          cleanVoiceoverText: activeVoiceoverText,
                        },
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
                onClick={() =>
                  exportFullPackageMarkdown(pkg, activeVoiceoverText)
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#171e2a] px-3 py-1.5 font-medium text-white hover:border-white/25"
              >
                <Download className="h-3.5 w-3.5" />
                Tải Hồ Sơ Đạo Diễn (.md)
              </button>
            </div>
          )}
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex overflow-x-auto border-b border-white/10 bg-[#11161f] px-5">
          {[
            {
              id: "voiceover",
              label: "1. Chấm Điểm 21 Hook & Lời Thoại Sạch ElevenLabs",
              icon: Mic,
            },
            {
              id: "storyboard",
              label: `2. Visual DNA & Prompt Ảnh / Video AI (${pkg?.scenes.length ?? 0} cảnh)`,
              icon: ImageIcon,
            },
            {
              id: "seo_pack",
              label: "3. Prompt Thumbnail, Checklist Hậu Kỳ & SEO",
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
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition ${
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

        {/* Main Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex h-full flex-col items-center justify-center space-y-4 text-center">
              <RefreshCw className="h-8 w-8 animate-spin text-[#10b981]" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-white">
                  Đang chấm điểm 2 Hook đối kháng (21 Formulas), khóa bảng màu
                  Visual DNA &amp; viết lời thoại {market.languageName}...
                </p>
                <p className="text-xs text-[#9ba6b8]">
                  Tự động khử từ khóa bóng nhựa AI (De-Slop) và phân bổ góc máy
                  điện ảnh ECU / CU / MS / WS cho từng cảnh.
                </p>
              </div>
            </div>
          ) : errorMsg ? (
            <div className="rounded-xl border border-[#ef4444]/40 bg-[#ef4444]/10 p-4 text-xs text-[#fca5a5]">
              {errorMsg}
            </div>
          ) : pkg ? (
            <>
              {/* TAB 1: SCORED 21-FORMULA HOOKS + CLEAN VOICEOVER */}
              {activeTab === "voiceover" && (
                <div className="space-y-5">
                  {/* Dual Scored Hooks Panel (from youtube-agent-skill / hookscore.py) */}
                  {pkg.hookCandidates && pkg.hookCandidates.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-white uppercase">
                          <Award className="h-4 w-4 text-[#f59e0b]" />
                          <span>
                            2 Phương Án Hook Mở Đầu Đã Chấm Điểm (Thuật Toán
                            HookScore 5 Trục — Bấm Để Đổi Câu Mở Màn)
                          </span>
                        </div>
                        <span className="text-[11px] text-[#9ba6b8]">
                          Công thức: 60% Điểm TB + 40% Trục yếu nhất (chống rò rỉ
                          người xem giây 0:15)
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                        {pkg.hookCandidates.map((h, idx) => {
                          const isSelected = selectedHookIdx === idx;
                          const badgeCls =
                            h.score.band === "STRONG"
                              ? "bg-[#10b981] text-[#04130d]"
                              : h.score.band === "WORKABLE"
                                ? "bg-[#f59e0b] text-[#1a1002]"
                                : "bg-[#ef4444] text-white";

                          return (
                            <div
                              key={h.id}
                              onClick={() => setSelectedHookIdx(idx)}
                              className={`cursor-pointer rounded-xl border p-4 transition space-y-2.5 text-xs ${
                                isSelected
                                  ? "border-[#10b981] bg-[#171e2a]"
                                  : "border-white/10 bg-[#171e2a]/60 hover:border-white/25"
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`metric-mono rounded px-2 py-0.5 text-[11px] font-bold ${badgeCls}`}
                                  >
                                    {h.score.verdictScore}/100 • {h.score.band}
                                  </span>
                                  <span className="font-bold text-[#38bdf8]">
                                    {h.formulaNameVi}
                                  </span>
                                </div>
                                <span
                                  className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                                    isSelected
                                      ? "bg-[#10b981]/20 text-[#10b981]"
                                      : "bg-white/[0.06] text-[#9ba6b8]"
                                  }`}
                                >
                                  {isSelected
                                    ? "✓ ĐANG ÁP DỤNG"
                                    : "Bấm để dùng Hook này"}
                                </span>
                              </div>

                              <p className="text-sm leading-snug font-semibold text-white">
                                &ldquo;{h.hookTextTargetLang}&rdquo;
                              </p>
                              {h.hookTextVi && (
                                <p className="text-[11px] italic text-[#9ba6b8]">
                                  🇻🇳 {h.hookTextVi}
                                </p>
                              )}

                              {/* 5-Axis HookScore Telemetry */}
                              <div className="metric-mono grid grid-cols-5 gap-1.5 rounded-lg bg-[#0b0e13] p-2 text-center text-[10px]">
                                <div>
                                  <div className="text-[#667387]">CỤ THỂ</div>
                                  <div className="font-bold text-white">
                                    {h.score.axes.specificity}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[#667387]">GỌI TÊN</div>
                                  <div className="font-bold text-white">
                                    {h.score.axes.address}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[#667387]">RỦI RO</div>
                                  <div className="font-bold text-[#fcd34d]">
                                    {h.score.axes.stakes}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[#667387]">TÒ MÒ</div>
                                  <div className="font-bold text-[#10b981]">
                                    {h.score.axes.curiosity}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[#667387]">NHỊP THỞ</div>
                                  <div className="font-bold text-[#38bdf8]">
                                    {h.score.axes.brevity}
                                  </div>
                                </div>
                              </div>

                              <div className="text-[11px] text-[#9ba6b8]">
                                💡 <strong>Mẹo tối ưu thêm ({h.score.weakestAxis}):</strong>{" "}
                                {h.score.fixAdviceVi}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Clean Voiceover Header & Copy */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#171e2a] p-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-white">
                        <FileText className="h-4 w-4 text-[#10b981]" />
                        <span>
                          Lời Thoại Sạch 100% Đưa Vào ElevenLabs (
                          {pkg.estimatedDurationVi})
                        </span>
                      </div>
                      <p className="text-xs text-[#9ba6b8]">
                        <strong>Chiến lược giữ chân:</strong>{" "}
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
                            activeVoiceoverText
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
                            activeVoiceoverText,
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
                      {activeVoiceoverText}
                    </pre>
                  </div>
                </div>
              )}

              {/* TAB 2: VISUAL CONSISTENCY BIBLE + DE-SLOP STORYBOARD PROMPTS */}
              {activeTab === "storyboard" && (
                <div className="space-y-4">
                  {/* Visual Consistency Bible Block (art-consistency & visual-skills) */}
                  <div className="rounded-xl border border-[#10b981]/25 bg-[#171e2a] p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-bold text-white uppercase">
                        <Palette className="h-4 w-4 text-[#10b981]" />
                        <span>
                          Visual Consistency Bible — Khóa Đồng Nhất Phong Cách
                          &amp; Chống Bóng Nhựa AI (De-Slop)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void copyToClipboard("visual_dna", visualDnaSummaryText)
                        }
                        className="rounded border border-white/10 bg-[#0b0e13] px-2.5 py-1 text-[11px] font-semibold text-[#10b981] hover:border-white/25"
                      >
                        {copiedKey === "visual_dna"
                          ? "Đã Copy Style DNA!"
                          : "Copy Khối Style DNA"}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
                      <div className="rounded-lg bg-[#0b0e13] p-2.5">
                        <div className="text-[10px] font-bold text-[#38bdf8] uppercase">
                          1. Bảng Màu Khóa Cứng (#HEX)
                        </div>
                        <div className="mt-1 text-[#d0d7e2]">
                          {pkg.visualBible.colorPaletteHexAndNames}
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#0b0e13] p-2.5">
                        <div className="text-[10px] font-bold text-[#10b981] uppercase">
                          2. Capture Pipeline (Thay Từ Rác 8K)
                        </div>
                        <div className="mt-1 text-[#d0d7e2]">
                          {pkg.visualBible.captureMediumPipeline}
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#0b0e13] p-2.5">
                        <div className="text-[10px] font-bold text-[#fcd34d] uppercase">
                          3. Ánh Sáng &amp; Ống Kính
                        </div>
                        <div className="mt-1 text-[#d0d7e2]">
                          {pkg.visualBible.lightingAndAtmosphere} •{" "}
                          {pkg.visualBible.lensAndCameraLanguage}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2 text-[11px] text-[#9ba6b8]">
                      <span>
                        <strong className="text-white">Mỏ neo xuyên suốt:</strong>{" "}
                        {pkg.visualBible.recurringSubjectAnchors}
                      </span>
                      <span className="text-[#fca5a5]">
                        <strong>De-Slop Reject:</strong>{" "}
                        {pkg.visualBible.deSlopNegativeConstraints}
                      </span>
                    </div>
                  </div>

                  {/* Mode Switcher (Still Image vs AI Video Motion) + Batch Copy */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#171e2a] p-3.5">
                    <div className="inline-flex rounded-lg border border-white/10 bg-[#0b0e13] p-1">
                      <button
                        type="button"
                        onClick={() => setPromptMode("still_image")}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                          promptMode === "still_image"
                            ? "bg-[#1f2837] text-white"
                            : "text-[#9ba6b8] hover:text-white"
                        }`}
                      >
                        <ImageIcon className="h-3.5 w-3.5 text-[#10b981]" />
                        Prompt Ảnh Tĩnh (ImageFX / Midjourney / Nano Banana)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPromptMode("video_motion")}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                          promptMode === "video_motion"
                            ? "bg-[#1f2837] text-white"
                            : "text-[#9ba6b8] hover:text-white"
                        }`}
                      >
                        <Film className="h-3.5 w-3.5 text-[#fcd34d]" />
                        Prompt Video AI 5s (Veo 3.1 / Kling 3.0 / Runway)
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        id="copy-batch-image-prompts-btn"
                        type="button"
                        onClick={() =>
                          void copyToClipboard(
                            "batch_prompts",
                            batchPromptsText
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#ef4444] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#dc2626]"
                      >
                        {copiedKey === "batch_prompts" ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Đã Copy Toàn Bộ ({pkg.scenes.length} dòng)!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Batch {pkg.scenes.length}{" "}
                            {promptMode === "still_image"
                              ? "Prompt Ảnh"
                              : "Prompt Video"}
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            promptMode === "still_image"
                              ? "batch-image-prompts.txt"
                              : "batch-video-motion-prompts.txt",
                            batchPromptsText,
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

                  {/* Scene Cards */}
                  <div className="space-y-3">
                    {pkg.scenes.map((scene, idx) => {
                      const activePrompt =
                        promptMode === "still_image"
                          ? scene.imagePromptEn
                          : scene.videoMotionPromptEn;
                      const displayedNarration =
                        idx === 0 && pkg.hookCandidates?.[selectedHookIdx]
                          ? pkg.hookCandidates[selectedHookIdx]
                              .hookTextTargetLang
                          : scene.narrationTargetLang;

                      return (
                        <article
                          key={scene.sceneNumber}
                          className="rounded-xl border border-white/10 bg-[#171e2a] p-4 space-y-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="metric-mono rounded bg-[#ef4444] px-2 py-0.5 font-bold text-white">
                                CẢNH #{scene.sceneNumber}
                              </span>
                              <span className="metric-mono text-[#fcd34d]">
                                {scene.timestamp}
                              </span>
                              <span className="metric-mono inline-flex items-center gap-1 rounded bg-[#38bdf8]/15 px-2 py-0.5 text-[11px] font-bold text-[#38bdf8]">
                                <Camera className="h-3 w-3" />
                                {scene.shotType} • {scene.cameraMovement}
                              </span>
                              <span className="rounded bg-white/[0.06] px-2 py-0.5 text-[11px] text-[#10b981]">
                                {scene.retentionRoleVi}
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
                                  activePrompt
                                )
                              }
                              className="inline-flex items-center gap-1 rounded border border-white/10 bg-[#0b0e13] px-2.5 py-1 text-[11px] font-semibold text-[#10b981] hover:border-white/25"
                            >
                              {copiedKey ===
                              `scene_prompt_${scene.sceneNumber}` ? (
                                <>
                                  <Check className="h-3 w-3" />
                                  Đã chép!
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  Copy Prompt #{scene.sceneNumber}
                                </>
                              )}
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                            <div className="rounded-lg bg-[#0b0e13] p-3 space-y-1.5">
                              <div className="text-[10px] font-bold text-[#667387] uppercase">
                                Lời thoại ({market.languageName}):
                              </div>
                              <p className="leading-relaxed text-[#f3f5f8]">
                                {displayedNarration}
                              </p>
                              {scene.narrationVi && (
                                <p className="border-t border-white/[0.06] pt-1.5 text-[11px] italic text-[#9ba6b8]">
                                  🇻🇳 {scene.narrationVi}
                                </p>
                              )}
                            </div>

                            <div className="rounded-lg border border-[#10b981]/20 bg-[#0b0e13] p-3 space-y-2">
                              <div className="text-[10px] font-bold text-[#10b981] uppercase">
                                {promptMode === "still_image"
                                  ? "De-Slop Still Image Prompt (Đồng nhất Visual DNA):"
                                  : "Cinematic AI Video Shot Prompt (Veo 3.1 / Kling / Runway):"}
                              </div>
                              <p className="metric-mono text-[11px] leading-relaxed text-[#d0d7e2]">
                                {activePrompt}
                              </p>
                              {scene.motionAndSfxVi && (
                                <div className="border-t border-white/[0.06] pt-1.5 text-[11px] text-[#fcd34d]">
                                  🎬 <strong>Nhịp cắt &amp; SFX:</strong>{" "}
                                  {scene.motionAndSfxVi}
                                </div>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: THUMBNAIL, POST-PRODUCTION CHECKLIST & SEO PACK */}
              {activeTab === "seo_pack" && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="space-y-4">
                    <div className="rounded-xl border border-white/10 bg-[#171e2a] p-4 space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-white uppercase">
                          Prompt Tạo Ảnh Thumbnail AI (Khóa Cặp Title + Thumb)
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
                          {copiedKey === "thumb_prompt"
                            ? "Đã chép!"
                            : "Copy Prompt"}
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

                      <div className="space-y-1.5 pt-1">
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
                              onClick={() =>
                                void copyToClipboard(`alt_t_${i}`, t)
                              }
                              className="text-[11px] text-[#38bdf8] hover:underline"
                            >
                              {copiedKey === `alt_t_${i}` ? "Đã chép" : "Copy"}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Post-Production Checklist from ai-video-storyboard-skill */}
                    {pkg.postProductionChecklistVi &&
                      pkg.postProductionChecklistVi.length > 0 && (
                        <div className="rounded-xl border border-white/10 bg-[#171e2a] p-4 space-y-2.5 text-xs">
                          <div className="flex items-center gap-2 font-bold text-white uppercase">
                            <CheckSquare className="h-4 w-4 text-[#10b981]" />
                            <span>Checklist Dựng &amp; Kiểm Duyệt Hậu Kỳ</span>
                          </div>
                          <div className="space-y-1.5">
                            {pkg.postProductionChecklistVi.map((step, idx) => (
                              <div
                                key={idx}
                                className="rounded-lg bg-[#0b0e13] px-3 py-2 text-[#d0d7e2]"
                              >
                                ✓ {step}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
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
                      <pre className="max-h-48 overflow-y-auto rounded-lg bg-[#0b0e13] p-3 font-sans whitespace-pre-wrap text-[#d0d7e2]">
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
                          Bình Luận Ghim Mẫu (1 Ask Duy Nhất Kéo Tương Tác):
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
