"use client";

import { DURATION_TIERS, MARKETS, NICHE_PRESETS } from "@/lib/constants";
import {
  exportOutliersToCsv,
  formatCompactNumber,
  formatRelativeAgeVi,
} from "@/lib/formatters";
import type {
  CountryCode,
  DurationTier,
  OutlierVideoResult,
  ProjectRecord,
  PublishedWindow,
  SavedPresetRecord,
} from "@/lib/types";
import {
  BookmarkPlus,
  Clock,
  DollarSign,
  Download,
  ExternalLink,
  Eye,
  Flame,
  FolderPlus,
  LayoutGrid,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Table2,
  TrendingUp,
  UserPlus,
} from "lucide-react";
import type { ScriptStudioInput } from "@/lib/script-studio-shared";
import { useEffect, useMemo, useState } from "react";
import VideoDirectionAdvisor from "./VideoDirectionAdvisor";

interface OutlierHunterTabProps {
  country: CountryCode;
  externalSeedQuery?: string;
  projects: ProjectRecord[];
  presets: SavedPresetRecord[];
  onInspectVideo: (video: OutlierVideoResult) => void;
  onSaveToProject: (video: OutlierVideoResult, projectId: number) => Promise<void>;
  onSaveDirectionToProject: (params: {
    projectId: number;
    title: string;
    estimatedRpm: number;
    notes: string;
    country: CountryCode;
  }) => Promise<void>;
  onOpenScriptStudio: (req: ScriptStudioInput) => void;
  onAddToWatchlist: (video: OutlierVideoResult) => Promise<void>;
  onSavePreset: (name: string, filters: Record<string, unknown>) => Promise<void>;
  onDeletePreset: (id: number) => Promise<void>;
  onQuotaChanged: () => void;
}

type SortKey =
  | "outlierScore"
  | "outlierMultiplier"
  | "viewsPerHour"
  | "channelAgeAsc"
  | "estimatedRpm";

export default function OutlierHunterTab({
  country,
  externalSeedQuery,
  projects,
  presets,
  onInspectVideo,
  onSaveToProject,
  onSaveDirectionToProject,
  onOpenScriptStudio,
  onAddToWatchlist,
  onSavePreset,
  onDeletePreset,
  onQuotaChanged,
}: OutlierHunterTabProps) {
  const [query, setQuery] = useState("untold history documentary");
  const [durationTier, setDurationTier] = useState<DurationTier>("all");
  const [publishedWindow, setPublishedWindow] =
    useState<PublishedWindow>("30d");
  const [maxSubscribers, setMaxSubscribers] = useState<number>(50000);
  const [maxChannelAgeMonths, setMaxChannelAgeMonths] = useState<number>(24);
  const [minOutlierMultiplier, setMinOutlierMultiplier] = useState<number>(2);
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [sortBy, setSortBy] = useState<SortKey>("outlierScore");

  const [results, setResults] = useState<OutlierVideoResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [metaInfo, setMetaInfo] = useState<{
    cached: boolean;
    quotaUsed: number;
    usingDemoFallback: boolean;
    noticeVi?: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [presetName, setPresetName] = useState("");
  const [showPresetModal, setShowPresetModal] = useState(false);
  const [saveDropdownVideoId, setSaveDropdownVideoId] = useState<string | null>(
    null
  );

  const runSearch = async (
    overrideQuery?: string,
    forceRefresh = false,
    overrideFilters?: Partial<{
      durationTier: DurationTier;
      publishedWindow: PublishedWindow;
      maxSubscribers: number;
      maxChannelAgeMonths: number;
      minOutlierMultiplier: number;
    }>
  ) => {
    const q = (overrideQuery ?? query).trim();
    if (!q) return;

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/outliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: q,
          country,
          durationTier: overrideFilters?.durationTier ?? durationTier,
          publishedWindow: overrideFilters?.publishedWindow ?? publishedWindow,
          maxSubscribers: overrideFilters?.maxSubscribers ?? maxSubscribers,
          maxChannelAgeMonths:
            overrideFilters?.maxChannelAgeMonths ?? maxChannelAgeMonths,
          minOutlierMultiplier:
            overrideFilters?.minOutlierMultiplier ?? minOutlierMultiplier,
          maxResults: 36,
          forceRefresh,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Lỗi quét dữ liệu Outlier");
      }
      setResults(data.items ?? []);
      setMetaInfo({
        cached: Boolean(data.cached),
        quotaUsed: Number(data.quotaUsed ?? 0),
        usingDemoFallback: Boolean(data.usingDemoFallback),
        noticeVi: data.noticeVi,
      });
      if (data.quotaUsed > 0) {
        onQuotaChanged();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Đã có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  };

  // Run initial scan on mount or when external query arrives
  useEffect(() => {
    if (externalSeedQuery && externalSeedQuery.trim()) {
      setQuery(externalSeedQuery);
      void runSearch(externalSeedQuery, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalSeedQuery]);

  useEffect(() => {
    if (results.length === 0 && !loading) {
      void runSearch(query, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country]);

  const sortedResults = useMemo(() => {
    const copy = [...results];
    copy.sort((a, b) => {
      if (sortBy === "outlierMultiplier")
        return b.outlierMultiplier - a.outlierMultiplier;
      if (sortBy === "viewsPerHour") return b.viewsPerHour - a.viewsPerHour;
      if (sortBy === "channelAgeAsc")
        return a.channelAgeMonths - b.channelAgeMonths;
      if (sortBy === "estimatedRpm") return b.estimatedRpm - a.estimatedRpm;
      return b.outlierScore - a.outlierScore;
    });
    return copy;
  }, [results, sortBy]);

  const market = MARKETS[country] ?? MARKETS.US;
  const outlierPresets = presets.filter((p) => p.module === "outlier");

  const handleNicheQuickScan = (nicheId: string) => {
    const preset = NICHE_PRESETS.find((n) => n.id === nicheId);
    if (!preset) return;
    const langSeeds =
      preset.seedsByLanguage[market.languageCode] ?? preset.seedsByLanguage.en;
    const randomSeed =
      langSeeds[Math.floor(Math.random() * langSeeds.length)] ?? langSeeds[0];
    setQuery(randomSeed);
    setDurationTier(preset.defaultDuration);
    void runSearch(randomSeed, false, {
      durationTier: preset.defaultDuration,
    });
  };

  const applySavedPreset = (p: SavedPresetRecord) => {
    const f = p.filters;
    const q = typeof f.query === "string" ? f.query : query;
    const dTier = (f.durationTier as DurationTier) || "all";
    const pubWin = (f.publishedWindow as PublishedWindow) || "30d";
    const maxSub = Number(f.maxSubscribers ?? 50000);
    const maxAge = Number(f.maxChannelAgeMonths ?? 24);
    const minMult = Number(f.minOutlierMultiplier ?? 2);

    setQuery(q);
    setDurationTier(dTier);
    setPublishedWindow(pubWin);
    setMaxSubscribers(maxSub);
    setMaxChannelAgeMonths(maxAge);
    setMinOutlierMultiplier(minMult);
    void runSearch(q, false, {
      durationTier: dTier,
      publishedWindow: pubWin,
      maxSubscribers: maxSub,
      maxChannelAgeMonths: maxAge,
      minOutlierMultiplier: minMult,
    });
  };

  return (
    <div className="space-y-5">
      {/* Zero-Seed 1-Click Faceless Niche Library */}
      <section className="studio-surface rounded-xl p-4">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#ef4444]" />
            <span className="text-xs font-semibold tracking-wide text-[#f3f5f8] uppercase">
              Thư viện Ngách Faceless RPM Cao (Quét 1 chạm theo {market.flag}{" "}
              {market.code})
            </span>
          </div>
          <span className="text-xs text-[#9ba6b8]">
            Bấm vào ngách bất kỳ để tự lấy key bản địa {market.languageName}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {NICHE_PRESETS.map((niche) => (
            <button
              key={niche.id}
              id={`niche-chip-${niche.id}`}
              type="button"
              onClick={() => handleNicheQuickScan(niche.id)}
              className="group flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#171e2a] px-3 py-1.5 text-left text-xs transition hover:border-white/25 hover:bg-[#1f2837]"
            >
              <span className="font-medium text-[#f3f5f8] group-hover:text-white">
                {niche.viLabel}
              </span>
              <span className="metric-mono rounded bg-[#10b981]/15 px-1.5 py-0.5 text-[11px] font-semibold text-[#10b981]">
                ${niche.baseRpmRange[0]}–${niche.baseRpmRange[1]}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Search & Filter Control Panel */}
      <section className="studio-surface rounded-xl p-4 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch(query, false);
          }}
          className="flex flex-col gap-3 md:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#667387]" />
            <input
              id="outlier-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Nhập chủ đề / từ khóa bằng ${market.languageName} (VD: untold story, rise and fall, stoicism...)`}
              className="w-full rounded-lg border border-white/10 bg-[#0b0e13] py-2.5 pr-4 pl-10 text-sm text-[#f3f5f8] placeholder-[#667387] focus:border-[#ef4444] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              id="outlier-search-submit"
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-[#ef4444] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#dc2626] disabled:opacity-50"
            >
              <Search className="h-4 w-4" />
              {loading ? "Đang quét..." : "Săn Outlier"}
            </button>
            <button
              id="outlier-force-refresh"
              type="button"
              disabled={loading}
              onClick={() => void runSearch(query, true)}
              title="Bỏ qua Cache SQLite 24h và gọi mới trực tiếp"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#171e2a] px-3 py-2.5 text-xs font-medium text-[#9ba6b8] transition hover:border-white/20 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Làm mới
            </button>
          </div>
        </form>

        {/* Duration Monetization Tier Segmented Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-[#9ba6b8]">
              Thời lượng & RPM:
            </span>
            {DURATION_TIERS.map((tier) => {
              const active = durationTier === tier.id;
              return (
                <button
                  key={tier.id}
                  id={`duration-tier-${tier.id}`}
                  type="button"
                  onClick={() => {
                    setDurationTier(tier.id);
                    void runSearch(query, false, { durationTier: tier.id });
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-[#ef4444] text-white"
                      : "border border-white/[0.07] bg-[#171e2a] text-[#9ba6b8] hover:text-white"
                  }`}
                >
                  {tier.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="published-window-select"
              className="text-xs text-[#9ba6b8]"
            >
              Đăng trong:
            </label>
            <select
              id="published-window-select"
              value={publishedWindow}
              onChange={(e) => {
                const val = e.target.value as PublishedWindow;
                setPublishedWindow(val);
                void runSearch(query, false, { publishedWindow: val });
              }}
              className="rounded-lg border border-white/10 bg-[#171e2a] px-2.5 py-1.5 text-xs text-[#f3f5f8] focus:outline-none"
            >
              <option value="24h">24 giờ qua</option>
              <option value="7d">7 ngày qua</option>
              <option value="30d">30 ngày qua</option>
              <option value="90d">3 tháng qua</option>
              <option value="180d">6 tháng qua</option>
              <option value="365d">1 năm qua</option>
            </select>
          </div>
        </div>

        {/* Small Channel & Outlier Multiplier Threshold Controls */}
        <div className="grid grid-cols-1 gap-3 border-t border-white/[0.06] pt-3.5 md:grid-cols-3">
          <div className="rounded-lg border border-white/[0.06] bg-[#0b0e13]/70 p-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-[#9ba6b8]">Quy mô kênh tối đa (Sub):</span>
              <span className="metric-mono font-semibold text-[#f3f5f8]">
                {maxSubscribers >= 500000
                  ? "Không giới hạn"
                  : `≤ ${formatCompactNumber(maxSubscribers)} sub`}
              </span>
            </div>
            <select
              id="filter-max-subs"
              value={maxSubscribers}
              onChange={(e) => {
                const v = Number(e.target.value);
                setMaxSubscribers(v);
                void runSearch(query, false, { maxSubscribers: v });
              }}
              className="w-full rounded border border-white/10 bg-[#171e2a] px-2.5 py-1.5 text-xs text-[#f3f5f8]"
            >
              <option value={5000}>Siêu nhỏ (≤ 5,000 sub)</option>
              <option value={15000}>Kênh mới nhú (≤ 15,000 sub)</option>
              <option value={50000}>Kênh nhỏ (≤ 50,000 sub)</option>
              <option value={150000}>Kênh vừa (≤ 150,000 sub)</option>
              <option value={1000000}>Không giới hạn Sub</option>
            </select>
          </div>

          <div className="rounded-lg border border-white/[0.06] bg-[#0b0e13]/70 p-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-[#9ba6b8]">Tuổi đời kênh tối đa:</span>
              <span className="metric-mono font-semibold text-[#10b981]">
                {maxChannelAgeMonths >= 120
                  ? "Mọi tuổi kênh"
                  : `≤ ${maxChannelAgeMonths} tháng`}
              </span>
            </div>
            <select
              id="filter-max-channel-age"
              value={maxChannelAgeMonths}
              onChange={(e) => {
                const v = Number(e.target.value);
                setMaxChannelAgeMonths(v);
                void runSearch(query, false, { maxChannelAgeMonths: v });
              }}
              className="w-full rounded border border-white/10 bg-[#171e2a] px-2.5 py-1.5 text-xs text-[#f3f5f8]"
            >
              <option value={3}>Kênh vừa lập (≤ 3 tháng)</option>
              <option value={6}>Kênh trẻ (≤ 6 tháng)</option>
              <option value={12}>Dưới 1 năm (≤ 12 tháng)</option>
              <option value={24}>Dưới 2 năm (≤ 24 tháng)</option>
              <option value={120}>Mọi tuổi kênh</option>
            </select>
          </div>

          <div className="rounded-lg border border-white/[0.06] bg-[#0b0e13]/70 p-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-[#9ba6b8]">Hệ số nổ view (Views/Sub):</span>
              <span className="metric-mono font-semibold text-[#f59e0b]">
                ≥ {minOutlierMultiplier}x
              </span>
            </div>
            <select
              id="filter-min-multiplier"
              value={minOutlierMultiplier}
              onChange={(e) => {
                const v = Number(e.target.value);
                setMinOutlierMultiplier(v);
                void runSearch(query, false, { minOutlierMultiplier: v });
              }}
              className="w-full rounded border border-white/10 bg-[#171e2a] px-2.5 py-1.5 text-xs text-[#f3f5f8]"
            >
              <option value={0.5}>Tất cả (≥ 0.5x)</option>
              <option value={2}>Bắt đầu nổ (≥ 2x Sub)</option>
              <option value={5}>Outlier mạnh (≥ 5x Sub)</option>
              <option value={10}>Siêu đột biến (≥ 10x Sub)</option>
              <option value={25}>Viral khủng (≥ 25x Sub)</option>
            </select>
          </div>
        </div>

        {/* Saved Presets Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#667387]" />
            <span className="text-xs text-[#9ba6b8]">Bộ lọc đã lưu:</span>
            {outlierPresets.length === 0 && (
              <span className="text-xs text-[#667387]">
                Chưa có preset (Bấm &ldquo;Lưu bộ lọc&rdquo; để dùng lại 1 chạm)
              </span>
            )}
            {outlierPresets.map((p) => (
              <div
                key={p.id}
                className="inline-flex items-center rounded-md border border-white/10 bg-[#171e2a] text-xs"
              >
                <button
                  type="button"
                  onClick={() => applySavedPreset(p)}
                  className="px-2.5 py-1 font-medium text-[#f3f5f8] hover:text-[#10b981]"
                >
                  {p.name}
                </button>
                <button
                  type="button"
                  onClick={() => void onDeletePreset(p.id)}
                  className="border-l border-white/10 px-1.5 py-1 text-[#667387] hover:text-[#ef4444]"
                  title="Xóa preset"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          {showPresetModal ? (
            <div className="flex items-center gap-1.5">
              <input
                id="preset-name-input"
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="VD: Lịch sử Mỹ kênh < 6 tháng"
                className="rounded border border-white/15 bg-[#0b0e13] px-2.5 py-1 text-xs text-white"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!presetName.trim()) return;
                  await onSavePreset(presetName, {
                    query,
                    durationTier,
                    publishedWindow,
                    maxSubscribers,
                    maxChannelAgeMonths,
                    minOutlierMultiplier,
                  });
                  setPresetName("");
                  setShowPresetModal(false);
                }}
                className="rounded bg-[#10b981] px-2.5 py-1 text-xs font-semibold text-black"
              >
                Lưu
              </button>
              <button
                type="button"
                onClick={() => setShowPresetModal(false)}
                className="px-1.5 text-xs text-[#9ba6b8]"
              >
                Hủy
              </button>
            </div>
          ) : (
            <button
              id="open-save-preset-btn"
              type="button"
              onClick={() => setShowPresetModal(true)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#9ba6b8] hover:text-white"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              Lưu bộ lọc hiện tại
            </button>
          )}
        </div>
      </section>

      {/* Notice / Demo Mode / Quota Status Banner */}
      {metaInfo?.noticeVi && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f59e0b]/30 bg-[#f59e0b]/10 px-4 py-3 text-xs text-[#fcd34d]">
          <span>{metaInfo.noticeVi}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-[#ef4444]/40 bg-[#ef4444]/10 px-4 py-3 text-xs text-[#fca5a5]">
          {errorMsg}
        </div>
      )}

      {/* AI & Data-Driven Video Production Directions synthesized from current Outlier results */}
      {!loading && sortedResults.length > 0 && (
        <VideoDirectionAdvisor
          query={query}
          country={country}
          outliers={sortedResults}
          projects={projects}
          onSaveDirectionToProject={onSaveDirectionToProject}
          onOpenScriptStudio={onOpenScriptStudio}
        />
      )}

      {/* Results Toolbar: View Toggle (1of10 Grid vs Excel Table), Sort & Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-[#f3f5f8]">
            Kết quả Video Outlier ({sortedResults.length})
          </h2>
          {metaInfo && !metaInfo.usingDemoFallback && (
            <span className="metric-mono rounded-md border border-white/10 bg-[#171e2a] px-2 py-0.5 text-[11px] text-[#9ba6b8]">
              {metaInfo.cached
                ? "Cache SQLite 24h (0 Quota)"
                : `Đã dùng ${metaInfo.quotaUsed} Quota`}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            id="outlier-sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-lg border border-white/10 bg-[#171e2a] px-3 py-1.5 text-xs text-[#f3f5f8]"
          >
            <option value="outlierScore">Sắp xếp: Điểm Outlier tổng hợp</option>
            <option value="outlierMultiplier">
              Sắp xếp: Hệ số Views / Sub cao nhất
            </option>
            <option value="viewsPerHour">
              Sắp xếp: Tốc độ Views/Giờ (VPH)
            </option>
            <option value="channelAgeAsc">
              Sắp xếp: Kênh mới lập trẻ nhất
            </option>
            <option value="estimatedRpm">Sắp xếp: Ước tính RPM ($) cao nhất</option>
          </select>

          <div className="inline-flex rounded-lg border border-white/10 bg-[#11161f] p-0.5">
            <button
              id="view-mode-grid"
              type="button"
              onClick={() => setViewMode("grid")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                viewMode === "grid"
                  ? "bg-[#1f2837] text-white"
                  : "text-[#9ba6b8] hover:text-white"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              1of10 Grid
            </button>
            <button
              id="view-mode-table"
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                viewMode === "table"
                  ? "bg-[#1f2837] text-white"
                  : "text-[#9ba6b8] hover:text-white"
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Bảng Excel
            </button>
          </div>

          <button
            id="export-outliers-csv"
            type="button"
            disabled={sortedResults.length === 0}
            onClick={() => exportOutliersToCsv(sortedResults)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#171e2a] px-3 py-1.5 text-xs font-medium text-[#f3f5f8] transition hover:border-white/25 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Xuất CSV
          </button>
        </div>
      </div>

      {/* VIEW MODE 1: 1of10.com Visual Thumbnail Grid */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sortedResults.map((video) => {
            const isSuperOutlier = video.outlierMultiplier >= 10;
            const isYoungChannel = video.channelAgeMonths <= 6;

            return (
              <article
                key={video.videoId}
                className="studio-card flex flex-col justify-between overflow-hidden rounded-xl"
              >
                <div>
                  {/* 16:9 Thumbnail Container with Tactile Outlier Badges */}
                  <div
                    onClick={() => onInspectVideo(video)}
                    className="group relative aspect-video w-full cursor-pointer overflow-hidden bg-[#0b0e13]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/35" />

                    {/* Top-left Outlier Multiplier Badge */}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span
                        className={`metric-mono rounded-md px-2.5 py-1 text-xs font-bold tracking-tight shadow-lg ${
                          isSuperOutlier
                            ? "bg-[#10b981] text-[#04130d]"
                            : "bg-[#f59e0b] text-[#1a1002]"
                        }`}
                      >
                        {video.outlierMultiplier}x OUTLIER
                      </span>
                      {isYoungChannel && (
                        <span className="rounded-md bg-black/80 px-2 py-1 text-[11px] font-semibold text-[#38bdf8] backdrop-blur-sm">
                          Kênh {video.channelAgeMonths} tháng
                        </span>
                      )}
                    </div>

                    {/* Top-right RPM Pill */}
                    <div className="metric-mono absolute top-2.5 right-2.5 rounded-md bg-black/80 px-2 py-1 text-[11px] font-semibold text-[#10b981] backdrop-blur-sm">
                      ~${video.estimatedRpm} RPM
                    </div>

                    {/* Bottom-left Velocity VPH & Bottom-right Duration */}
                    <div className="absolute right-2.5 bottom-2 left-2.5 flex items-center justify-between text-[11px] font-medium text-white">
                      <span className="metric-mono inline-flex items-center gap-1 rounded bg-black/75 px-2 py-0.5 text-[#fcd34d]">
                        <TrendingUp className="h-3 w-3" />
                        {formatCompactNumber(video.viewsPerHour)} view/giờ
                      </span>
                      <span className="metric-mono rounded bg-black/85 px-1.5 py-0.5 font-semibold">
                        {video.durationFormatted}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 space-y-3">
                    <h3
                      onClick={() => onInspectVideo(video)}
                      className="line-clamp-2 cursor-pointer text-[15px] leading-snug font-semibold text-[#f3f5f8] transition hover:text-[#ef4444]"
                    >
                      {video.title}
                    </h3>

                    <div className="flex items-center justify-between text-xs text-[#9ba6b8]">
                      <span className="truncate font-medium text-[#d0d7e2]">
                        {video.channelTitle}
                      </span>
                      <span>{formatRelativeAgeVi(video.publishedAt)}</span>
                    </div>

                    {/* Key Metrics Bar */}
                    <div className="grid grid-cols-3 gap-2 rounded-lg border border-white/[0.06] bg-[#0b0e13]/80 p-2.5 text-center">
                      <div>
                        <div className="text-[10px] text-[#667387] uppercase">
                          Views
                        </div>
                        <div className="metric-mono text-xs font-bold text-[#f3f5f8]">
                          {formatCompactNumber(video.views)}
                        </div>
                      </div>
                      <div className="border-x border-white/[0.06]">
                        <div className="text-[10px] text-[#667387] uppercase">
                          Sub kênh
                        </div>
                        <div className="metric-mono text-xs font-bold text-[#38bdf8]">
                          {formatCompactNumber(video.subscribers)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#667387] uppercase">
                          Doanh thu ước tính
                        </div>
                        <div className="metric-mono text-xs font-bold text-[#10b981]">
                          ${formatCompactNumber(video.estimatedRevenue)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#9ba6b8]">
                      <span className="truncate rounded bg-white/[0.04] px-2 py-0.5">
                        {video.detectedNicheVi}
                      </span>
                      <span className="metric-mono text-[#9ba6b8]">
                        Điểm: <strong className="text-white">{video.outlierScore}</strong>/100
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="relative flex items-center justify-between gap-1.5 border-t border-white/[0.06] bg-[#11161f]/70 px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => onInspectVideo(video)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#ef4444] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#dc2626]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Bóc tách & AI
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setSaveDropdownVideoId(
                          saveDropdownVideoId === video.videoId
                            ? null
                            : video.videoId
                        )
                      }
                      title="Lưu vào Dự án / Kênh"
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#171e2a] px-2.5 py-1.5 text-xs font-medium text-[#f3f5f8] hover:border-white/25"
                    >
                      <FolderPlus className="h-3.5 w-3.5 text-[#10b981]" />
                      Lưu
                    </button>
                    {saveDropdownVideoId === video.videoId && (
                      <div className="absolute right-0 bottom-10 z-30 w-56 rounded-xl border border-white/15 bg-[#171e2a] p-1.5 shadow-2xl">
                        <div className="px-2 py-1 text-[11px] font-semibold text-[#9ba6b8]">
                          Lưu vào Kênh / Dự án:
                        </div>
                        {projects.map((proj) => (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={async () => {
                              setSaveDropdownVideoId(null);
                              await onSaveToProject(video, proj.id);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[#f3f5f8] hover:bg-white/10"
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: proj.color }}
                            />
                            <span className="truncate">{proj.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void onAddToWatchlist(video)}
                    title="Theo dõi kênh nhỏ này (0-1 Quota)"
                    className="inline-flex items-center rounded-lg border border-white/10 bg-[#171e2a] p-1.5 text-[#9ba6b8] hover:border-white/25 hover:text-[#38bdf8]"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                  </button>

                  <a
                    href={`https://www.youtube.com/watch?v=${video.videoId}`}
                    target="_blank"
                    rel="noreferrer"
                    title="Mở trên YouTube"
                    className="inline-flex items-center rounded-lg border border-white/10 bg-[#171e2a] p-1.5 text-[#9ba6b8] hover:border-white/25 hover:text-white"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* VIEW MODE 2: Dense Excel-style Data Table */
        <div className="studio-surface overflow-x-auto rounded-xl">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-[#171e2a] text-[11px] font-semibold text-[#9ba6b8] uppercase">
                <th className="px-3 py-3">Video & Kênh</th>
                <th className="px-3 py-3 text-right">Hệ số Outlier</th>
                <th className="px-3 py-3 text-right">Views</th>
                <th className="px-3 py-3 text-right">Sub kênh</th>
                <th className="px-3 py-3 text-right">Tuổi kênh</th>
                <th className="px-3 py-3 text-right">Views/Ngày</th>
                <th className="px-3 py-3 text-right">Thời lượng</th>
                <th className="px-3 py-3 text-right">RPM / Doanh thu</th>
                <th className="px-3 py-3 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {sortedResults.map((video) => (
                <tr
                  key={video.videoId}
                  className="transition hover:bg-white/[0.03]"
                >
                  <td className="max-w-md px-3 py-2.5">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={video.thumbnailUrl}
                        alt={video.title}
                        className="h-11 w-20 shrink-0 rounded object-cover"
                      />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onInspectVideo(video)}
                          className="line-clamp-2 text-left font-semibold text-[#f3f5f8] hover:text-[#ef4444]"
                        >
                          {video.title}
                        </button>
                        <div className="mt-0.5 text-[11px] text-[#9ba6b8]">
                          {video.channelTitle} •{" "}
                          {formatRelativeAgeVi(video.publishedAt)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="metric-mono px-3 py-2.5 text-right font-bold text-[#10b981]">
                    {video.outlierMultiplier}x
                  </td>
                  <td className="metric-mono px-3 py-2.5 text-right text-[#f3f5f8]">
                    {formatCompactNumber(video.views)}
                  </td>
                  <td className="metric-mono px-3 py-2.5 text-right text-[#38bdf8]">
                    {formatCompactNumber(video.subscribers)}
                  </td>
                  <td className="metric-mono px-3 py-2.5 text-right text-[#9ba6b8]">
                    {video.channelAgeMonths} tháng
                  </td>
                  <td className="metric-mono px-3 py-2.5 text-right text-[#fcd34d]">
                    {formatCompactNumber(video.viewsPerDay)}
                  </td>
                  <td className="metric-mono px-3 py-2.5 text-right text-[#9ba6b8]">
                    {video.durationFormatted}
                  </td>
                  <td className="metric-mono px-3 py-2.5 text-right">
                    <div className="font-semibold text-[#10b981]">
                      ${video.estimatedRpm}
                    </div>
                    <div className="text-[10px] text-[#667387]">
                      ~${formatCompactNumber(video.estimatedRevenue)}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onInspectVideo(video)}
                        className="rounded bg-[#ef4444] px-2.5 py-1 font-semibold text-white hover:bg-[#dc2626]"
                      >
                        AI
                      </button>
                      {projects[0] && (
                        <button
                          type="button"
                          onClick={() =>
                            void onSaveToProject(video, projects[0].id)
                          }
                          title={`Lưu nhanh vào ${projects[0].name}`}
                          className="rounded border border-white/10 bg-[#171e2a] p-1 text-[#10b981] hover:border-white/25"
                        >
                          <FolderPlus className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void onAddToWatchlist(video)}
                        title="Theo dõi kênh"
                        className="rounded border border-white/10 bg-[#171e2a] p-1 text-[#38bdf8] hover:border-white/25"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && sortedResults.length === 0 && (
        <div className="studio-surface rounded-xl p-10 text-center">
          <Eye className="mx-auto mb-3 h-8 w-8 text-[#667387]" />
          <p className="text-sm font-medium text-[#f3f5f8]">
            Không có video nào khớp ngưỡng lọc khắt khe hiện tại.
          </p>
          <p className="mt-1 text-xs text-[#9ba6b8]">
            Hãy thử nới rộng &ldquo;Quy mô kênh tối đa&rdquo;, &ldquo;Tuổi đời kênh&rdquo; hoặc giảm hệ số Outlier xuống ≥ 2x.
          </p>
        </div>
      )}

      {/* Subtle Formula Legend */}
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#667387]">
        <span className="inline-flex items-center gap-1">
          <Flame className="h-3.5 w-3.5 text-[#10b981]" />
          Outlier Multiplier = Views / Subscribers kênh
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5 text-[#38bdf8]" />
          Ưu tiên kênh mới lập &lt; 6-12 tháng có video cắn đề xuất
        </span>
        <span className="inline-flex items-center gap-1">
          <DollarSign className="h-3.5 w-3.5 text-[#f59e0b]" />
          Video 8–20p &amp; &gt;20p được nhân hệ số Mid-roll Ads RPM thị trường{" "}
          {market.code}
        </span>
      </div>
    </div>
  );
}
