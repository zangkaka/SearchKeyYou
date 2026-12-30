"use client";

import { MARKETS } from "@/lib/constants";
import { exportKeywordsToCsv, formatCompactNumber } from "@/lib/formatters";
import type {
  CountryCode,
  KeywordSuggestionItem,
  ProjectRecord,
} from "@/lib/types";
import {
  CheckSquare,
  Compass,
  Download,
  FolderPlus,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Zap,
} from "lucide-react";
import type { ScriptStudioInput } from "@/lib/script-studio-shared";
import { useEffect, useMemo, useState } from "react";
import VideoDirectionAdvisor from "./VideoDirectionAdvisor";

interface KeywordExplorerTabProps {
  country: CountryCode;
  externalSeed?: string;
  projects: ProjectRecord[];
  onJumpToOutlierSearch: (keyword: string) => void;
  onInspectKeywordWithAi: (item: KeywordSuggestionItem) => void;
  onSaveKeywordToProject: (
    item: KeywordSuggestionItem,
    projectId: number
  ) => Promise<void>;
  onSaveDirectionToProject: (params: {
    projectId: number;
    title: string;
    estimatedRpm: number;
    notes: string;
    country: CountryCode;
  }) => Promise<void>;
  onOpenScriptStudio: (req: ScriptStudioInput) => void;
  onQuotaChanged: () => void;
}

export default function KeywordExplorerTab({
  country,
  externalSeed,
  projects,
  onJumpToOutlierSearch,
  onInspectKeywordWithAi,
  onSaveKeywordToProject,
  onSaveDirectionToProject,
  onOpenScriptStudio,
  onQuotaChanged,
}: KeywordExplorerTabProps) {
  const [seed, setSeed] = useState("roman empire");
  const [includeAlphabet, setIncludeAlphabet] = useState(true);
  const [includeCuriosityHooks, setIncludeCuriosityHooks] = useState(true);
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [searchFilter, setSearchFilter] = useState("");

  const [items, setItems] = useState<KeywordSuggestionItem[]>([]);
  const [selectedKeywords, setSelectedKeywords] = useState<Set<string>>(
    new Set()
  );
  const [miningLoading, setMiningLoading] = useState(false);
  const [deepLoading, setDeepLoading] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const market = MARKETS[country] ?? MARKETS.US;

  const runStage1Mine = async (overrideSeed?: string, forceRefresh = false) => {
    const target = (overrideSeed ?? seed).trim();
    if (!target) return;

    setMiningLoading(true);
    setStatusBanner(null);
    try {
      const res = await fetch("/api/keywords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "autocomplete",
          seed: target,
          country,
          includeAlphabet,
          includeCuriosityHooks,
          forceRefresh,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi đào từ khóa");
      const list = (data.items ?? []) as KeywordSuggestionItem[];
      setItems(list);
      // Pre-select top 5 highest curiosity keywords for convenient Stage 2 scan
      setSelectedKeywords(new Set(list.slice(0, 5).map((i) => i.keyword)));
      setStatusBanner(
        `Bước 1 hoàn tất (0 Quota): Đã đào được ${list.length} từ khóa ngách & hook tò mò tại ${market.flag} ${market.name}.`
      );
    } catch (err) {
      setStatusBanner(
        err instanceof Error ? err.message : "Không thể đào Autocomplete"
      );
    } finally {
      setMiningLoading(false);
    }
  };

  useEffect(() => {
    if (externalSeed && externalSeed.trim()) {
      setSeed(externalSeed);
      void runStage1Mine(externalSeed, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalSeed]);

  useEffect(() => {
    if (items.length === 0 && !miningLoading) {
      void runStage1Mine(seed, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country]);

  const runStage2DeepScan = async () => {
    const targets = Array.from(selectedKeywords).slice(0, 12);
    if (targets.length === 0) return;

    setDeepLoading(true);
    try {
      const res = await fetch("/api/keywords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "deep_seo",
          keywords: targets,
          country,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi chấm điểm SEO sâu");

      const map = (data.results ?? {}) as Record<
        string,
        Partial<KeywordSuggestionItem>
      >;

      setItems((prev) =>
        prev.map((item) =>
          map[item.keyword] ? { ...item, ...map[item.keyword] } : item
        )
      );

      if (data.totalQuotaUsed > 0) {
        onQuotaChanged();
      }

      setStatusBanner(
        data.usingDemoFallback
          ? `Đã chấm điểm SEO mô phỏng (Demo Mode) cho ${targets.length} từ khóa. Thêm YouTube API Key ở mục Settings để chấm bằng SERP thực tế!`
          : `Bước 2 hoàn tất: Đã chấm điểm SEO sâu cho ${targets.length} từ khóa (Tốn ${data.totalQuotaUsed} quota • ${data.cachedCount} từ khóa lấy từ Cache 24h miễn phí).`
      );
    } catch (err) {
      setStatusBanner(
        err instanceof Error ? err.message : "Lỗi khi phân tích sâu SEO"
      );
    } finally {
      setDeepLoading(false);
    }
  };

  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        if (sourceFilter !== "all" && item.sourceType !== sourceFilter) {
          return false;
        }
        if (
          searchFilter.trim() &&
          !item.keyword.toLowerCase().includes(searchFilter.toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.deepScanned && !b.deepScanned) return -1;
        if (!a.deepScanned && b.deepScanned) return 1;
        if (a.seoOpportunityScore && b.seoOpportunityScore) {
          return b.seoOpportunityScore - a.seoOpportunityScore;
        }
        return b.curiosityScore - a.curiosityScore;
      });
  }, [items, sourceFilter, searchFilter]);

  const toggleSelect = (kw: string) => {
    setSelectedKeywords((prev) => {
      const next = new Set(prev);
      if (next.has(kw)) next.delete(kw);
      else if (next.size < 12) next.add(kw);
      return next;
    });
  };

  const estimatedQuotaCost = selectedKeywords.size * 102;

  const renderVerdictBadge = (verdict?: KeywordSuggestionItem["verdict"]) => {
    if (!verdict) return null;
    if (verdict === "goldmine") {
      return (
        <span className="rounded bg-[#10b981]/20 px-2 py-0.5 text-[11px] font-bold text-[#10b981]">
          MỎ VÀNG
        </span>
      );
    }
    if (verdict === "good") {
      return (
        <span className="rounded bg-[#38bdf8]/20 px-2 py-0.5 text-[11px] font-semibold text-[#38bdf8]">
          CƠ HỘI TỐT
        </span>
      );
    }
    if (verdict === "competitive") {
      return (
        <span className="rounded bg-[#f59e0b]/20 px-2 py-0.5 text-[11px] font-semibold text-[#f59e0b]">
          CẠNH TRANH
        </span>
      );
    }
    return (
      <span className="rounded bg-[#ef4444]/20 px-2 py-0.5 text-[11px] font-semibold text-[#ef4444]">
        BÃO HÒA
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Stage 1: Zero-Quota Keyword Miner */}
      <section className="studio-surface rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#10b981]" />
            <h2 className="text-sm font-semibold text-[#f3f5f8]">
              Bước 1: Đào Từ Khóa Ngách &amp; Cụm Từ Kích Thích Tò Mò (0 Quota)
            </h2>
          </div>
          <span className="metric-mono rounded bg-[#10b981]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#10b981]">
            MIỄN PHÍ 100% • KHÔNG TỐN QUOTA API
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runStage1Mine(seed, true);
          }}
          className="flex flex-col gap-3 md:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#667387]" />
            <input
              id="keyword-seed-input"
              type="text"
              value={seed}
              onChange={(e) => setSeed(e.target.value)}
              placeholder={`Nhập từ khóa gốc bằng ${market.languageName} (VD: stoicism, medieval history, silicon valley...)`}
              className="w-full rounded-lg border border-white/10 bg-[#0b0e13] py-2.5 pr-4 pl-10 text-sm text-[#f3f5f8] placeholder-[#667387] focus:border-[#ef4444] focus:outline-none"
            />
          </div>
          <button
            id="keyword-mine-submit"
            type="submit"
            disabled={miningLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#ef4444] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#dc2626] disabled:opacity-50"
          >
            <Zap className="h-4 w-4" />
            {miningLoading ? "Đang đào 50-140 Key..." : "Đào Key Mở Rộng"}
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[#d0d7e2]">
              <input
                type="checkbox"
                checked={includeCuriosityHooks}
                onChange={(e) => setIncludeCuriosityHooks(e.target.checked)}
                className="rounded accent-[#ef4444]"
              />
              <span>
                Ghép cụm từ Faceless ({market.curiosityModifiers.slice(0, 3).join(", ")}...)
              </span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[#d0d7e2]">
              <input
                type="checkbox"
                checked={includeAlphabet}
                onChange={(e) => setIncludeAlphabet(e.target.checked)}
                className="rounded accent-[#ef4444]"
              />
              <span>Quét hậu tố bảng chữ cái (A–Z)</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[#9ba6b8]">Nguồn key:</span>
            {[
              { id: "all", label: "Tất cả" },
              { id: "curiosity_hook", label: "Hook tò mò" },
              { id: "question", label: "Câu hỏi mở" },
              { id: "alphabet", label: "Hậu tố A-Z" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSourceFilter(tab.id)}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  sourceFilter === tab.id
                    ? "bg-[#1f2837] text-white"
                    : "text-[#9ba6b8] hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Stage 2 Action Bar: Controlled Deep SEO Scoring with Quota Preview */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#171e2a] px-4 py-3.5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#f3f5f8]">
            <ShieldCheck className="h-4 w-4 text-[#38bdf8]" />
            <span>
              Bước 2: Chấm Điểm Cơ Hội SEO &amp; Tỷ Lệ Kênh Nhỏ Sống Tốt (Tối đa
              12 key/lần)
            </span>
          </div>
          <p className="text-xs text-[#9ba6b8]">
            Đã tích chọn{" "}
            <strong className="metric-mono text-white">
              {selectedKeywords.size}
            </strong>{" "}
            từ khóa • Dự kiến tốn tối đa{" "}
            <strong className="metric-mono text-[#fcd34d]">
              ~{estimatedQuotaCost} quota
            </strong>{" "}
            (0 quota nếu đã có trong Cache SQLite 24h)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setSelectedKeywords(
                new Set(filteredItems.slice(0, 5).map((i) => i.keyword))
              )
            }
            className="rounded-lg border border-white/10 bg-[#11161f] px-3 py-2 text-xs font-medium text-[#d0d7e2] hover:border-white/25"
          >
            Chọn Top 5
          </button>
          <button
            type="button"
            onClick={() => setSelectedKeywords(new Set())}
            className="rounded-lg border border-white/10 bg-[#11161f] px-3 py-2 text-xs font-medium text-[#9ba6b8] hover:text-white"
          >
            Bỏ chọn
          </button>
          <button
            id="run-stage2-seo-btn"
            type="button"
            disabled={deepLoading || selectedKeywords.size === 0}
            onClick={() => void runStage2DeepScan()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#10b981] px-4 py-2 text-xs font-bold text-[#04130d] transition hover:bg-[#34d399] disabled:opacity-40"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {deepLoading
              ? "Đang phân tích SERP YouTube..."
              : `Chấm điểm SEO sâu (${selectedKeywords.size} key)`}
          </button>
        </div>
      </section>

      {statusBanner && (
        <div className="rounded-xl border border-white/10 bg-[#11161f] px-4 py-2.5 text-xs text-[#d0d7e2]">
          {statusBanner}
        </div>
      )}

      {/* Video Production Directions synthesized from discovered keywords */}
      {!miningLoading && filteredItems.length > 0 && (
        <VideoDirectionAdvisor
          query={seed}
          country={country}
          keywords={filteredItems}
          projects={projects}
          onSaveDirectionToProject={onSaveDirectionToProject}
          onOpenScriptStudio={onOpenScriptStudio}
        />
      )}

      {/* Filter + CSV Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="text"
          value={searchFilter}
          onChange={(e) => setSearchFilter(e.target.value)}
          placeholder="Lọc nhanh trong danh sách từ khóa đã đào..."
          className="w-full max-w-xs rounded-lg border border-white/10 bg-[#11161f] px-3 py-1.5 text-xs text-[#f3f5f8] placeholder-[#667387]"
        />
        <button
          type="button"
          disabled={filteredItems.length === 0}
          onClick={() => exportKeywordsToCsv(filteredItems)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#171e2a] px-3 py-1.5 text-xs font-medium text-[#f3f5f8] hover:border-white/25 disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" />
          Xuất bảng Key CSV ({filteredItems.length})
        </button>
      </div>

      {/* Keyword Table */}
      <div className="studio-surface overflow-x-auto rounded-xl">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 bg-[#171e2a] text-[11px] font-semibold text-[#9ba6b8] uppercase">
              <th className="w-10 px-3 py-3 text-center">Chọn</th>
              <th className="px-3 py-3">Từ khóa mở rộng ({market.code})</th>
              <th className="px-3 py-3 text-center">Nguồn Hook</th>
              <th className="px-3 py-3 text-right">Điểm Tò Mò (Free)</th>
              <th className="px-3 py-3 text-right">Điểm Cơ Hội SEO</th>
              <th className="px-3 py-3 text-right">Lượng Cầu (VPD)</th>
              <th className="px-3 py-3 text-right">Kênh Nhỏ Lọt Top</th>
              <th className="px-3 py-3 text-right">RPM Ngách</th>
              <th className="px-3 py-3 text-center">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {filteredItems.map((item) => {
              const checked = selectedKeywords.has(item.keyword);
              return (
                <tr
                  key={item.keyword}
                  className={`transition hover:bg-white/[0.03] ${
                    item.deepScanned ? "bg-[#10b981]/[0.03]" : ""
                  }`}
                >
                  <td className="px-3 py-2.5 text-center">
                    <button
                      type="button"
                      onClick={() => toggleSelect(item.keyword)}
                      className="text-[#9ba6b8] hover:text-white"
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4 text-[#10b981]" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </button>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-semibold text-[#f3f5f8]">
                      {item.keyword}
                    </div>
                    <div className="text-[11px] text-[#667387]">
                      {item.wordCount} từ • {item.estimatedNicheVi}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <span className="rounded bg-white/[0.05] px-2 py-0.5 text-[11px] text-[#9ba6b8]">
                      {item.sourceType === "curiosity_hook"
                        ? `Hook: ${item.modifierUsed ?? "Faceless"}`
                        : item.sourceType === "question"
                          ? `Hỏi: ${item.modifierUsed ?? "?"}`
                          : item.sourceType === "alphabet"
                            ? `A-Z (${item.modifierUsed})`
                            : "Gốc"}
                    </span>
                  </td>
                  <td className="metric-mono px-3 py-2.5 text-right font-semibold text-[#f3f5f8]">
                    {item.curiosityScore}/100
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {item.deepScanned ? (
                      <div className="flex items-center justify-end gap-2">
                        {renderVerdictBadge(item.verdict)}
                        <span className="metric-mono text-sm font-bold text-white">
                          {item.seoOpportunityScore}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[11px] text-[#667387]">
                        Chưa quét sâu
                      </span>
                    )}
                  </td>
                  <td className="metric-mono px-3 py-2.5 text-right">
                    {item.deepScanned ? (
                      <div>
                        <div className="font-semibold text-[#fcd34d]">
                          {formatCompactNumber(item.avgViewsPerDay)}/ngày
                        </div>
                        <div className="text-[10px] text-[#667387]">
                          Cầu: {item.demandScore}/100
                        </div>
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="metric-mono px-3 py-2.5 text-right">
                    {item.deepScanned && item.smallChannelRatio !== undefined ? (
                      <div>
                        <div className="font-semibold text-[#38bdf8]">
                          {Math.round(item.smallChannelRatio * 100)}% kênh &lt;25K
                        </div>
                        <div className="text-[10px] text-[#667387]">
                          {item.outlierCountInTop ?? 0} video nổ view
                        </div>
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="metric-mono px-3 py-2.5 text-right font-semibold text-[#10b981]">
                    ~${item.estimatedRpm}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onJumpToOutlierSearch(item.keyword)}
                        title="Quét Video Outlier của từ khóa này"
                        className="inline-flex items-center gap-1 rounded bg-[#1f2837] px-2 py-1 text-[11px] font-medium text-[#f3f5f8] hover:bg-[#ef4444]"
                      >
                        <Compass className="h-3 w-3" />
                        Outlier
                      </button>
                      <button
                        type="button"
                        onClick={() => onInspectKeywordWithAi(item)}
                        title="Phân tích ý tưởng Faceless bằng AI"
                        className="rounded bg-[#ef4444]/90 px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#ef4444]"
                      >
                        AI
                      </button>
                      {projects[0] && (
                        <button
                          type="button"
                          onClick={() =>
                            void onSaveKeywordToProject(item, projects[0].id)
                          }
                          title={`Lưu vào ${projects[0].name}`}
                          className="rounded border border-white/10 bg-[#171e2a] p-1 text-[#10b981] hover:border-white/25"
                        >
                          <FolderPlus className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
