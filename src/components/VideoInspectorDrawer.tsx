"use client";

import { MARKETS } from "@/lib/constants";
import {
  buildMasterScriptPrompt,
  formatCompactNumber,
} from "@/lib/formatters";
import type {
  AIStudioAnalysis,
  CountryCode,
  KeywordSuggestionItem,
  OutlierVideoResult,
  ProjectRecord,
} from "@/lib/types";
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  FileText,
  FolderPlus,
  Image as ImageIcon,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  Wand2,
  X,
} from "lucide-react";
import type { ScriptStudioInput } from "@/lib/script-studio-shared";
import { useEffect, useState } from "react";

export interface InspectTarget {
  type: "video" | "keyword";
  video?: OutlierVideoResult;
  keyword?: KeywordSuggestionItem;
  country: CountryCode;
}

interface VideoInspectorDrawerProps {
  target: InspectTarget | null;
  projects: ProjectRecord[];
  onClose: () => void;
  onSaveWithAnalysis: (
    target: InspectTarget,
    projectId: number,
    aiAnalysis: AIStudioAnalysis | null
  ) => Promise<void>;
  onSearchTag: (tag: string) => void;
  onOpenScriptStudio: (req: ScriptStudioInput) => void;
}

export default function VideoInspectorDrawer({
  target,
  projects,
  onClose,
  onSaveWithAnalysis,
  onSearchTag,
  onOpenScriptStudio,
}: VideoInspectorDrawerProps) {
  const [loading, setLoading] = useState(false);
  const [hiddenTags, setHiddenTags] = useState<string[]>([]);
  const [openingHook30s, setOpeningHook30s] = useState<string>("");
  const [fullTranscript, setFullTranscript] = useState<string>("");
  const [aiAnalysis, setAiAnalysis] = useState<AIStudioAnalysis | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<number>(
    projects[0]?.id ?? 1
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showFullTranscript, setShowFullTranscript] = useState(false);

  useEffect(() => {
    if (projects.length > 0 && !projects.some((p) => p.id === selectedProjectId)) {
      setSelectedProjectId(projects[0].id);
    }
  }, [projects, selectedProjectId]);

  const fetchIntel = async (forceRefresh = false) => {
    if (!target) return;
    setLoading(true);
    try {
      const titleOrKeyword =
        target.type === "video"
          ? target.video?.title ?? ""
          : target.keyword?.keyword ?? "";

      const res = await fetch("/api/video-intel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoId:
            target.type === "video" && !target.video?.isMockFallback
              ? target.video?.videoId
              : undefined,
          titleOrKeyword,
          country: target.country,
          description: target.video?.description,
          tags: target.video?.tags ?? [],
          outlierMultiplier: target.video?.outlierMultiplier,
          views: target.video?.views,
          subscribers: target.video?.subscribers,
          durationSeconds: target.video?.durationSeconds,
          includeAi: true,
          forceRefresh,
        }),
      });
      const data = await res.json();
      setHiddenTags(data.extras?.hiddenTags ?? target.video?.tags ?? []);
      setOpeningHook30s(data.extras?.openingHook30s ?? "");
      setFullTranscript(data.extras?.fullTranscriptText ?? "");
      setAiAnalysis(data.aiAnalysis ?? null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (target) {
      setHiddenTags(target.video?.tags ?? []);
      setOpeningHook30s("");
      setFullTranscript("");
      setAiAnalysis(null);
      setShowFullTranscript(false);
      void fetchIntel(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  if (!target) return null;

  const market = MARKETS[target.country] ?? MARKETS.US;
  const titleText =
    target.type === "video"
      ? target.video?.title ?? ""
      : target.keyword?.keyword ?? "";

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-white/10 bg-[#11161f] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 bg-[#171e2a] px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-[#10b981] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                Bóc tách chuyên sâu &amp; AI Faceless Studio ({market.flag}{" "}
                {market.code})
              </span>
            </div>
            <h2 className="mt-1 line-clamp-2 text-base font-bold text-[#f3f5f8]">
              {titleText}
            </h2>
          </div>
          <button
            id="close-inspector-btn"
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-[#11161f] p-1.5 text-[#9ba6b8] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Video Snapshot if inspecting an Outlier Video */}
          {target.type === "video" && target.video && (
            <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#171e2a] p-3.5 sm:flex-row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={target.video.thumbnailUrl}
                alt={target.video.title}
                className="aspect-video w-full rounded-lg object-cover sm:w-48"
              />
              <div className="flex flex-1 flex-col justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="metric-mono rounded bg-[#10b981] px-2 py-0.5 font-bold text-[#04130d]">
                    {target.video.outlierMultiplier}x OUTLIER
                  </span>
                  <span className="metric-mono rounded bg-white/10 px-2 py-0.5 text-[#38bdf8]">
                    Kênh {target.video.channelAgeMonths} tháng
                  </span>
                  <span className="metric-mono rounded bg-white/10 px-2 py-0.5 text-[#10b981]">
                    ~${target.video.estimatedRpm} RPM
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px] text-[#9ba6b8]">
                  <div>
                    Views:{" "}
                    <strong className="metric-mono text-white">
                      {formatCompactNumber(target.video.views)}
                    </strong>
                  </div>
                  <div>
                    Sub:{" "}
                    <strong className="metric-mono text-[#38bdf8]">
                      {formatCompactNumber(target.video.subscribers)}
                    </strong>
                  </div>
                  <div>
                    Tốc độ:{" "}
                    <strong className="metric-mono text-[#fcd34d]">
                      {formatCompactNumber(target.video.viewsPerDay)}/ngày
                    </strong>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[#9ba6b8]">
                    Kênh: <strong className="text-white">{target.video.channelTitle}</strong>
                  </span>
                  <a
                    href={`https://www.youtube.com/watch?v=${target.video.videoId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#ef4444] hover:underline"
                  >
                    Xem video gốc
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Save & Master AI Prompt Action Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0b0e13] p-3">
            <div className="flex items-center gap-2">
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(Number(e.target.value))}
                className="rounded-lg border border-white/10 bg-[#171e2a] px-2.5 py-1.5 text-xs text-white"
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
                  void onSaveWithAnalysis(target, selectedProjectId, aiAnalysis)
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#10b981] px-3 py-1.5 text-xs font-bold text-[#04130d] hover:bg-[#34d399]"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                Lưu kèm AI Insight
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onOpenScriptStudio({
                    titleOrTopic:
                      aiAnalysis?.replicatedIdeas?.[0]?.targetLangTitle ??
                      titleText,
                    country: target.country,
                    hook30sHintVi:
                      aiAnalysis?.openingHook30sAnalysisVi || openingHook30s,
                    chaptersHintVi: aiAnalysis?.scriptOutlineVi,
                    thumbnailTextHint:
                      aiAnalysis?.replicatedIdeas?.[0]?.thumbnailTextTargetLang,
                    thumbnailVisualHintVi:
                      aiAnalysis?.replicatedIdeas?.[0]?.thumbnailConceptVi,
                    lengthPreset:
                      target.video && target.video.durationSeconds <= 180
                        ? "shorts_60s"
                        : target.video && target.video.durationSeconds > 1200
                          ? "docu_18m"
                          : "midroll_10m",
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#ef4444] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#dc2626]"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Viết Full Kịch Bản &amp; Prompt Ảnh
              </button>

              <button
                type="button"
                onClick={() =>
                  void copyText(
                    "master_prompt",
                    buildMasterScriptPrompt({
                      titleOrKeyword: titleText,
                      country: target.country,
                      openingHook30s,
                      aiAnalysis,
                      targetMinutes: target.video
                        ? Math.max(
                            8,
                            Math.round(target.video.durationSeconds / 60)
                          )
                        : 12,
                    })
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#171e2a] px-2.5 py-1.5 text-xs font-medium text-[#d0d7e2] hover:text-white"
              >
                {copiedKey === "master_prompt" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#10b981]" />
                    Đã Copy Prompt!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Prompt
                  </>
                )}
              </button>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#171e2a] p-6 text-center">
              <RefreshCw className="mx-auto h-6 w-6 animate-spin text-[#ef4444]" />
              <p className="text-xs font-medium text-[#d0d7e2]">
                Đang trích xuất Tags ẩn, Phụ đề (Transcript) và chạy AI Faceless
                Studio...
              </p>
            </div>
          ) : (
            <>
              {/* AI Faceless Studio Analysis */}
              {aiAnalysis && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#9ba6b8] uppercase">
                      Báo cáo AI Faceless Studio (
                      {aiAnalysis.generatedBy === "ai"
                        ? `Model: ${aiAnalysis.modelUsed}`
                        : "Chế độ Heuristic nhanh — Thêm Gemini/OpenAI Key ở Settings để phân tích sâu LLM"}
                      )
                    </span>
                    <button
                      type="button"
                      onClick={() => void fetchIntel(true)}
                      className="inline-flex items-center gap-1 text-xs text-[#9ba6b8] hover:text-white"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Phân tích lại
                    </button>
                  </div>

                  {/* Feasibility + Risk Banner */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-white/10 bg-[#171e2a] p-3.5">
                      <div className="text-[11px] text-[#9ba6b8]">
                        Độ dễ sản xuất Faceless / AI
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="metric-mono text-2xl font-bold text-[#10b981]">
                          {aiAnalysis.facelessFeasibilityScore}/10
                        </span>
                        <span className="text-xs text-[#d0d7e2]">
                          Khả thi cao
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#9ba6b8]">
                        {aiAnalysis.recommendedFacelessFormatVi}
                      </p>
                    </div>

                    <div
                      className={`rounded-xl border p-3.5 ${
                        aiAnalysis.demonetizationRiskLevel === "high"
                          ? "border-[#ef4444]/40 bg-[#ef4444]/10"
                          : aiAnalysis.demonetizationRiskLevel === "medium"
                            ? "border-[#f59e0b]/35 bg-[#f59e0b]/10"
                            : "border-[#10b981]/30 bg-[#10b981]/10"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        {aiAnalysis.demonetizationRiskLevel === "high" ? (
                          <>
                            <ShieldAlert className="h-4 w-4 text-[#ef4444]" />
                            <span className="text-[#fca5a5]">
                              Rủi ro Vàng tiền / Bản quyền: CAO
                            </span>
                          </>
                        ) : aiAnalysis.demonetizationRiskLevel === "medium" ? (
                          <>
                            <AlertTriangle className="h-4 w-4 text-[#f59e0b]" />
                            <span className="text-[#fcd34d]">
                              Lưu ý Nguyên tắc cộng đồng: VỪA
                            </span>
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="h-4 w-4 text-[#10b981]" />
                            <span className="text-[#6ee7b7]">
                              An toàn AdSense (Brand-Safe)
                            </span>
                          </>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs text-[#e2e8f0]">
                        {aiAnalysis.demonetizationWarningVi}
                      </p>
                    </div>
                  </div>

                  {/* Vietnamese Cultural Explanation & Viral Psychology */}
                  <div className="rounded-xl border border-white/10 bg-[#171e2a] p-4 space-y-2.5 text-xs">
                    <div>
                      <div className="font-semibold text-[#38bdf8]">
                        Giải mã chủ đề &amp; Văn hóa khán giả {market.name}:
                      </div>
                      <p className="mt-1 leading-relaxed text-[#d0d7e2]">
                        {aiAnalysis.viSummaryAndCulture}
                      </p>
                    </div>
                    <div className="border-t border-white/[0.06] pt-2.5">
                      <div className="font-semibold text-[#fcd34d]">
                        Tại sao công thức này nổ view:
                      </div>
                      <p className="mt-1 leading-relaxed text-[#d0d7e2]">
                        {aiAnalysis.whyItWentViralVi}
                      </p>
                    </div>
                  </div>

                  {/* 5 Replicated Bilingual Titles + Thumbnail Text */}
                  <div className="rounded-xl border border-white/10 bg-[#171e2a] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold tracking-wide text-[#f3f5f8] uppercase">
                        5 Phương án Nhân Bản Tiêu Đề &amp; Thumbnail ({market.languageName} + Dịch Việt)
                      </h3>
                    </div>
                    <div className="space-y-2.5">
                      {aiAnalysis.replicatedIdeas.map((idea, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-white/[0.07] bg-[#0b0e13] p-3 space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-sm font-bold text-white">
                              {idx + 1}. {idea.targetLangTitle}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void copyText(
                                  `idea_${idx}`,
                                  `${idea.targetLangTitle}\nThumbnail Text: ${idea.thumbnailTextTargetLang}`
                                )
                              }
                              className="shrink-0 rounded border border-white/10 bg-[#171e2a] px-2 py-1 text-[11px] text-[#9ba6b8] hover:text-white"
                            >
                              {copiedKey === `idea_${idx}` ? "Đã chép" : "Copy"}
                            </button>
                          </div>
                          <div className="text-xs text-[#9ba6b8]">
                            🇻🇳 <em>{idea.viTitleTranslation}</em>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                            <span className="metric-mono rounded bg-[#f59e0b]/20 px-2 py-0.5 font-bold text-[#fcd34d]">
                              CHỮ THUMBNAIL: &ldquo;{idea.thumbnailTextTargetLang}&rdquo;
                            </span>
                            <span className="text-[#9ba6b8]">
                              {idea.thumbnailConceptVi}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Thumbnail Formula Breakdown */}
                  <div className="rounded-xl border border-white/10 bg-[#171e2a] p-4 space-y-2 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-[#f3f5f8]">
                      <ImageIcon className="h-3.5 w-3.5 text-[#ef4444]" />
                      <span>Công thức Thiết kế Thumbnail Học Từ Đối Thủ</span>
                    </div>
                    <ul className="space-y-1.5 text-[#d0d7e2]">
                      <li>
                        • <strong>Bố cục thị giác:</strong>{" "}
                        {aiAnalysis.thumbnailFormulaVi.visualPattern}
                      </li>
                      <li>
                        • <strong>Màu sắc &amp; Tương phản:</strong>{" "}
                        {aiAnalysis.thumbnailFormulaVi.colorAndContrast}
                      </li>
                      <li>
                        • <strong>Đòn bẩy cảm xúc CTR:</strong>{" "}
                        {aiAnalysis.thumbnailFormulaVi.emotionTrigger}
                      </li>
                    </ul>
                  </div>

                  {/* 30s Opening Hook & Script Structure */}
                  <div className="rounded-xl border border-white/10 bg-[#171e2a] p-4 space-y-3 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-[#f3f5f8]">
                      <FileText className="h-3.5 w-3.5 text-[#10b981]" />
                      <span>Bóc Tách 30 Giây Hook Mở Đầu &amp; Dàn Ý Giữ Chân</span>
                    </div>
                    {openingHook30s && (
                      <div className="rounded-lg border border-[#10b981]/25 bg-[#0b0e13] p-3">
                        <div className="mb-1 text-[11px] font-semibold text-[#10b981]">
                          Nguyên văn 30-40s đầu từ Phụ đề (Transcript) video gốc:
                        </div>
                        <p className="italic leading-relaxed text-[#e2e8f0]">
                          &ldquo;{openingHook30s}&rdquo;
                        </p>
                      </div>
                    )}
                    <p className="leading-relaxed text-[#d0d7e2]">
                      {aiAnalysis.openingHook30sAnalysisVi}
                    </p>
                    <div className="space-y-1.5 border-t border-white/[0.06] pt-2.5">
                      <div className="font-semibold text-[#9ba6b8]">
                        Khung kịch bản chuẩn tối ưu Mid-roll Ads:
                      </div>
                      {aiAnalysis.scriptOutlineVi.map((step, i) => (
                        <div
                          key={i}
                          className="rounded bg-[#0b0e13] px-2.5 py-1.5 text-[#d0d7e2]"
                        >
                          {step}
                        </div>
                      ))}
                    </div>

                    {fullTranscript && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setShowFullTranscript(!showFullTranscript)
                          }
                          className="font-semibold text-[#38bdf8] hover:underline"
                        >
                          {showFullTranscript
                            ? "Thu gọn toàn bộ Transcript"
                            : `Xem toàn bộ Phụ đề gốc (${fullTranscript.length.toLocaleString()} ký tự)`}
                        </button>
                        {showFullTranscript && (
                          <div className="mt-2 max-h-56 overflow-y-auto rounded-lg bg-[#0b0e13] p-3 leading-relaxed text-[#9ba6b8]">
                            {fullTranscript}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Hidden Video Tags */}
              <div className="rounded-xl border border-white/10 bg-[#171e2a] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#f3f5f8]">
                    <Tag className="h-3.5 w-3.5 text-[#38bdf8]" />
                    <span>Tags Ẩn Trích Xuất Từ Video ({hiddenTags.length})</span>
                  </div>
                  {hiddenTags.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        void copyText("all_tags", hiddenTags.join(", "))
                      }
                      className="text-[11px] font-medium text-[#38bdf8] hover:underline"
                    >
                      {copiedKey === "all_tags"
                        ? "Đã copy toàn bộ Tags!"
                        : "Copy tất cả Tags"}
                    </button>
                  )}
                </div>

                {hiddenTags.length === 0 ? (
                  <p className="text-xs text-[#667387]">
                    Video này không gắn thẻ tags ẩn (hoặc đang xem từ khóa đơn lẻ).
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {hiddenTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSearchTag(tag);
                        }}
                        title="Bấm để quét Outlier theo tag này"
                        className="rounded-md border border-white/10 bg-[#0b0e13] px-2.5 py-1 text-xs text-[#d0d7e2] transition hover:border-[#ef4444] hover:text-white"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
