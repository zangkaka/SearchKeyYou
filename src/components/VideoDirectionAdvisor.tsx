"use client";

import { MARKETS } from "@/lib/constants";
import type {
  CountryCode,
  KeywordSuggestionItem,
  OutlierVideoResult,
  ProjectRecord,
} from "@/lib/types";
import type { ScriptStudioInput } from "@/lib/script-studio-shared";
import {
  buildInstantSmartStrategy,
  type VideoDirectionPlan,
  type VideoStrategyResponse,
} from "@/lib/video-strategy-shared";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Clock,
  Copy,
  Film,
  FolderPlus,
  Image as ImageIcon,
  Lightbulb,
  Mic,
  RefreshCw,
  Sparkles,
  Wand2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

interface VideoDirectionAdvisorProps {
  query: string;
  country: CountryCode;
  outliers?: OutlierVideoResult[];
  keywords?: KeywordSuggestionItem[];
  projects: ProjectRecord[];
  onSaveDirectionToProject: (params: {
    projectId: number;
    title: string;
    estimatedRpm: number;
    notes: string;
    country: CountryCode;
  }) => Promise<void>;
  onOpenScriptStudio: (req: ScriptStudioInput) => void;
}

function buildDirectionScriptPrompt(
  plan: VideoDirectionPlan,
  country: CountryCode
): string {
  const market = MARKETS[country] ?? MARKETS.US;
  return `Act as a world-class YouTube Faceless Documentary Scriptwriter for the ${market.name} (${market.languageName}) market.

VIDEO PRODUCTION BLUEPRINT:
- Strategy Angle: ${plan.strategyNameVi}
- Working Title (${market.languageName}): "${plan.suggestedTitleTargetLang}"
- Thumbnail Text: "${plan.thumbnailTextTargetLang}" (${plan.thumbnailVisualGuideVi})
- Target Duration: ${plan.targetDurationVi}
- Visual & Editing Style: ${plan.productionWorkflowVi.visualStyle} | ${plan.productionWorkflowVi.voiceAndPacing}

OPENING 30-SECOND HOOK DIRECTION:
${plan.hook30sScriptVi}

CHAPTER OUTLINE TO WRITE IN FULL:
${plan.chaptersVi.map((c) => `- ${c}`).join("\n")}

INSTRUCTIONS:
1. Write the complete, word-for-word spoken voiceover script in natural, engaging ${market.languageName} (no cliché intros like "Welcome back to our channel").
2. Insert [VISUAL / B-ROLL CUE] notes every 3-4 sentences matching the visual style above.
3. Add smooth open-loop transitions right before mid-roll ad breaks so viewer retention stays flat.
4. At the end, include a short Vietnamese producer checklist (Title variants, SEO Description, and 15 YouTube tags).`;
}

export default function VideoDirectionAdvisor({
  query,
  country,
  outliers,
  keywords,
  projects,
  onSaveDirectionToProject,
  onOpenScriptStudio,
}: VideoDirectionAdvisorProps) {
  const [expanded, setExpanded] = useState(true);
  const [openWorkflowIds, setOpenWorkflowIds] = useState<Set<string>>(
    new Set(["dir-proven-clone", "ai-dir-1"])
  );
  const [aiStrategy, setAiStrategy] = useState<VideoStrategyResponse | null>(
    null
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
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

  // Reset AI override when search query/country changes so instant blueprint reflects new results immediately
  const resultSignature = `${country}:${query}:${outliers?.[0]?.videoId ?? ""}:${keywords?.[0]?.keyword ?? ""}`;
  useEffect(() => {
    setAiStrategy(null);
  }, [resultSignature]);

  const instantStrategy = useMemo(() => {
    return buildInstantSmartStrategy({
      query,
      country,
      outliers,
      keywords,
    });
  }, [query, country, outliers, keywords]);

  const activeStrategy = aiStrategy ?? instantStrategy;
  const market = MARKETS[country] ?? MARKETS.US;

  const hasResults =
    (outliers && outliers.length > 0) || (keywords && keywords.length > 0);
  if (!hasResults) return null;

  const requestDeepAiDirections = async (forceRefresh = false) => {
    setAiLoading(true);
    setExpanded(true);
    try {
      const res = await fetch("/api/video-strategy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          country,
          outliers: (outliers ?? []).slice(0, 6).map((o) => ({
            title: o.title,
            outlierMultiplier: o.outlierMultiplier,
            views: o.views,
            subscribers: o.subscribers,
            durationSeconds: o.durationSeconds,
            channelAgeMonths: o.channelAgeMonths,
            estimatedRpm: o.estimatedRpm,
            viewsPerDay: o.viewsPerDay,
          })),
          keywords: (keywords ?? []).slice(0, 8).map((k) => ({
            keyword: k.keyword,
            curiosityScore: k.curiosityScore,
            seoOpportunityScore: k.seoOpportunityScore,
            avgViewsPerDay: k.avgViewsPerDay,
            smallChannelRatio: k.smallChannelRatio,
            estimatedRpm: k.estimatedRpm,
          })),
          useAi: true,
          forceRefresh,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as VideoStrategyResponse;
        setAiStrategy(data);
        if (data.directions[0]) {
          setOpenWorkflowIds(new Set([data.directions[0].id]));
        }
      }
    } finally {
      setAiLoading(false);
    }
  };

  const toggleWorkflow = (id: string) => {
    setOpenWorkflowIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section
      id="video-direction-advisor"
      className="studio-surface overflow-hidden rounded-xl"
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#171e2a] px-4 py-3.5">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#10b981]/15 text-[#10b981]">
            <Clapperboard className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-[#f3f5f8]">
                Gợi Ý 3 Hướng Làm Video Từ Kết Quả &ldquo;{query}&rdquo;
              </h2>
              <span className="metric-mono rounded bg-[#10b981]/15 px-2 py-0.5 text-[10px] font-bold text-[#10b981]">
                {activeStrategy.generatedBy === "ai"
                  ? `AI ${activeStrategy.modelUsed ?? "Gemini"}`
                  : `Đúc kết tức thì • ${market.flag} ${market.code}`}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#9ba6b8]">
              {activeStrategy.winningPatternSummaryVi}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="generate-ai-video-directions-btn"
            type="button"
            disabled={aiLoading}
            onClick={() =>
              void requestDeepAiDirections(activeStrategy.generatedBy === "ai")
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#10b981] px-3.5 py-2 text-xs font-bold text-[#04130d] transition hover:bg-[#34d399] disabled:opacity-50"
          >
            {aiLoading ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                AI đang thiết kế kịch bản...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                {activeStrategy.generatedBy === "ai"
                  ? "Tạo 3 hướng AI mới"
                  : "AI Thiết Kế Sâu Theo Kết Quả Này"}
              </>
            )}
          </button>

          <button
            id="toggle-direction-advisor-btn"
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#11161f] px-2.5 py-2 text-xs font-medium text-[#9ba6b8] hover:text-white"
          >
            {expanded ? (
              <>
                <span>Thu gọn</span>
                <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                <span>Mở gợi ý</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="p-4 space-y-4">
          {/* Market & Cadence Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#0b0e13]/80 px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-[#d0d7e2]">
              <Lightbulb className="h-3.5 w-3.5 shrink-0 text-[#fcd34d]" />
              <span>{activeStrategy.recommendedUploadCadenceVi}</span>
            </div>
            {projects.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#9ba6b8]">Kênh đích:</span>
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(Number(e.target.value))}
                  className="rounded border border-white/10 bg-[#171e2a] px-2 py-1 text-xs text-white"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* 3 Actionable Video Production Direction Cards */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            {activeStrategy.directions.map((plan, index) => {
              const isOpen = openWorkflowIds.has(plan.id);
              const badgeColor =
                index === 0
                  ? "bg-[#10b981]/15 text-[#10b981]"
                  : index === 1
                    ? "bg-[#f59e0b]/15 text-[#fcd34d]"
                    : "bg-[#38bdf8]/15 text-[#38bdf8]";

              return (
                <article
                  key={plan.id}
                  className="studio-card flex flex-col justify-between rounded-xl p-4 space-y-3.5"
                >
                  <div className="space-y-3">
                    {/* Top Badge & RPM */}
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${badgeColor}`}
                      >
                        {plan.angleBadgeVi}
                      </span>
                      <span className="metric-mono text-xs font-bold text-[#10b981]">
                        ~${plan.estimatedRpm} RPM
                      </span>
                    </div>

                    {/* Strategy Name & Rationale */}
                    <div>
                      <h3 className="text-sm font-bold text-[#f3f5f8]">
                        {plan.strategyNameVi}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#9ba6b8]">
                        {plan.whyThisWorksVi}
                      </p>
                    </div>

                    {/* Suggested Bilingual Title Box */}
                    <div className="rounded-lg border border-white/[0.07] bg-[#0b0e13] p-3 space-y-1">
                      <div className="text-[10px] font-semibold text-[#667387] uppercase">
                        Tiêu đề đề xuất ({market.languageName}):
                      </div>
                      <div className="text-xs leading-snug font-bold text-white">
                        &ldquo;{plan.suggestedTitleTargetLang}&rdquo;
                      </div>
                      <div className="text-[11px] text-[#9ba6b8]">
                        🇻🇳 <em>{plan.suggestedTitleVi}</em>
                      </div>
                    </div>

                    {/* Thumbnail Concept */}
                    <div className="rounded-lg border border-white/[0.06] bg-[#11161f] p-3 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#d0d7e2]">
                          <ImageIcon className="h-3.5 w-3.5 text-[#ef4444]" />
                          Ý tưởng Thumbnail:
                        </span>
                        <span className="metric-mono rounded bg-[#f59e0b]/20 px-2 py-0.5 text-[11px] font-bold text-[#fcd34d]">
                          &ldquo;{plan.thumbnailTextTargetLang}&rdquo;
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-[#9ba6b8]">
                        {plan.thumbnailVisualGuideVi}
                      </p>
                    </div>

                    {/* Duration & 30s Opening Hook */}
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#38bdf8]">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Thời lượng vàng: {plan.targetDurationVi}</span>
                      </div>
                      <div className="rounded-lg border border-white/[0.06] bg-[#0b0e13]/70 p-2.5">
                        <div className="mb-1 text-[11px] font-semibold text-[#10b981]">
                          Kịch bản Hook 30 giây mở đầu:
                        </div>
                        <p className="text-[11px] leading-relaxed text-[#d0d7e2]">
                          {plan.hook30sScriptVi}
                        </p>
                      </div>
                    </div>

                    {/* Collapsible 5 Chapters & Faceless Production Workflow */}
                    <div className="border-t border-white/[0.06] pt-2">
                      <button
                        type="button"
                        onClick={() => toggleWorkflow(plan.id)}
                        className="flex w-full items-center justify-between text-left text-xs font-semibold text-[#d0d7e2] hover:text-white"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Film className="h-3.5 w-3.5 text-[#ef4444]" />
                          Khung 5 chương &amp; Cách dựng Faceless
                        </span>
                        {isOpen ? (
                          <ChevronUp className="h-3.5 w-3.5 text-[#9ba6b8]" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-[#9ba6b8]" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="mt-2.5 space-y-2.5 text-[11px]">
                          <div className="space-y-1">
                            {plan.chaptersVi.map((ch, idx) => (
                              <div
                                key={idx}
                                className="rounded bg-[#0b0e13] px-2.5 py-1.5 text-[#d0d7e2]"
                              >
                                {ch}
                              </div>
                            ))}
                          </div>

                          <div className="rounded-lg border border-white/[0.06] bg-[#11161f] p-2.5 space-y-1.5 text-[#9ba6b8]">
                            <div>
                              <strong className="text-[#f3f5f8]">
                                • Hình ảnh / Footage:
                              </strong>{" "}
                              {plan.productionWorkflowVi.visualStyle}
                            </div>
                            <div className="flex items-start gap-1">
                              <Mic className="mt-0.5 h-3 w-3 shrink-0 text-[#10b981]" />
                              <span>
                                <strong className="text-[#f3f5f8]">
                                  Voice &amp; Nhạc:
                                </strong>{" "}
                                {plan.productionWorkflowVi.voiceAndPacing}
                              </span>
                            </div>
                            <div>
                              <strong className="text-[#fcd34d]">
                                • Mẹo giữ chân (AVD):
                              </strong>{" "}
                              {plan.productionWorkflowVi.editingRetentionTip}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer: In-App Full Script & Storyboard + Copy Prompt + Save Direction */}
                  <div className="space-y-2 border-t border-white/[0.06] pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenScriptStudio({
                          titleOrTopic: plan.suggestedTitleTargetLang,
                          country,
                          strategyNameVi: plan.strategyNameVi,
                          hook30sHintVi: plan.hook30sScriptVi,
                          chaptersHintVi: plan.chaptersVi,
                          thumbnailTextHint: plan.thumbnailTextTargetLang,
                          thumbnailVisualHintVi: plan.thumbnailVisualGuideVi,
                          lengthPreset: plan.targetDurationVi.includes("20")
                            ? "docu_18m"
                            : "midroll_10m",
                        })
                      }
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#ef4444] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#dc2626]"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      Viết Full Kịch Bản &amp; Xuất Prompt Ảnh AI
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(
                            buildDirectionScriptPrompt(plan, country)
                          );
                          setCopiedId(plan.id);
                          setTimeout(() => setCopiedId(null), 1800);
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#11161f] px-3 py-1.5 text-xs font-medium text-[#d0d7e2] transition hover:border-white/25 hover:text-white"
                      >
                        {copiedId === plan.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#10b981]" />
                            Đã chép Prompt!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Prompt ngoài
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          const notes = [
                            `[Chiến lược]: ${plan.strategyNameVi}`,
                            `[Dịch tiêu đề]: ${plan.suggestedTitleVi}`,
                            `[Chữ Thumbnail]: "${plan.thumbnailTextTargetLang}" — ${plan.thumbnailVisualGuideVi}`,
                            `[Thời lượng]: ${plan.targetDurationVi}`,
                            `[Hook 30s]: ${plan.hook30sScriptVi}`,
                            `[Dàn ý]: ${plan.chaptersVi.join(" | ")}`,
                          ].join("\n");
                          await onSaveDirectionToProject({
                            projectId: selectedProjectId,
                            title: plan.suggestedTitleTargetLang,
                            estimatedRpm: plan.estimatedRpm,
                            notes,
                            country,
                          });
                        }}
                        title="Lưu hướng làm video này vào bảng Quản Lý Kênh"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#11161f] px-3 py-1.5 text-xs font-semibold text-[#10b981] transition hover:border-white/25"
                      >
                        <FolderPlus className="h-3.5 w-3.5" />
                        Lưu Kênh
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
