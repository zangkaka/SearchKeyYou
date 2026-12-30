"use client";

import { MARKET_LIST, MARKETS } from "@/lib/constants";
import type {
  AISettingsRecord,
  AIStudioAnalysis,
  CountryCode,
  KanbanStatus,
  KeywordSuggestionItem,
  OutlierVideoResult,
  ProjectRecord,
  SavedItemRecord,
  SavedPresetRecord,
  WatchlistChannelRecord,
  YouTubeApiKeyRecord,
} from "@/lib/types";
import {
  Compass,
  FolderKanban,
  History,
  KeyRound,
  Layers,
  Radar,
  Settings,
  TrendingUp,
  Play,
} from "lucide-react";
import type {
  GeneratedScriptPackage,
  ScriptStudioInput,
} from "@/lib/script-studio-shared";
import { useCallback, useEffect, useState } from "react";
import KeywordExplorerTab from "./KeywordExplorerTab";
import OutlierHunterTab from "./OutlierHunterTab";
import ProjectsKanbanTab from "./ProjectsKanbanTab";
import ScriptStudioModal from "./ScriptStudioModal";
import SettingsTab from "./SettingsTab";
import TrendsBreakoutTab from "./TrendsBreakoutTab";
import VideoInspectorDrawer, {
  type InspectTarget,
} from "./VideoInspectorDrawer";
import WatchlistTab from "./WatchlistTab";

type ActiveTab =
  | "outliers"
  | "keywords"
  | "trends"
  | "projects"
  | "watchlist"
  | "settings";

export default function SearchKeyYouApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("outliers");
  const [country, setCountry] = useState<CountryCode>("US");
  const [outlierExternalQuery, setOutlierExternalQuery] = useState<string>("");
  const [keywordExternalSeed, setKeywordExternalSeed] = useState<string>("");

  // Shared SQLite-backed state
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [savedItems, setSavedItems] = useState<SavedItemRecord[]>([]);
  const [watchlist, setWatchlist] = useState<WatchlistChannelRecord[]>([]);
  const [youtubeKeys, setYoutubeKeys] = useState<YouTubeApiKeyRecord[]>([]);
  const [aiSettings, setAiSettings] = useState<AISettingsRecord>({
    provider: "gemini",
    hasApiKey: false,
    maskedKey: "",
    baseUrl: "",
    model: "gemini-flash-latest",
    updatedAt: null,
  });
  const [cacheStats, setCacheStats] = useState({
    entryCount: 0,
    totalQuotaSaved: 0,
  });
  const [presets, setPresets] = useState<SavedPresetRecord[]>([]);
  const [history, setHistory] = useState<
    Array<{
      id: number;
      module: string;
      query: string;
      country: CountryCode;
      resultCount: number;
      createdAt: string;
    }>
  >([]);
  const [showHistoryPopover, setShowHistoryPopover] = useState(false);

  const [inspectTarget, setInspectTarget] = useState<InspectTarget | null>(
    null
  );
  const [scriptStudioRequest, setScriptStudioRequest] =
    useState<ScriptStudioInput | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const loadSettingsAndMeta = useCallback(async () => {
    try {
      const res = await fetch("/api/settings");
      if (!res.ok) return;
      const data = await res.json();
      setYoutubeKeys(data.youtubeKeys ?? []);
      if (data.aiSettings) setAiSettings(data.aiSettings);
      if (data.cacheStats) setCacheStats(data.cacheStats);
      setPresets(data.presets ?? []);
      setHistory(data.history ?? []);
    } catch {
      // ignore initial fetch race
    }
  }, []);

  const loadProjects = useCallback(async () => {
    try {
      const res = await fetch("/api/projects");
      if (!res.ok) return;
      const data = await res.json();
      setProjects(data.projects ?? []);
      setSavedItems(data.items ?? []);
    } catch {
      // ignore
    }
  }, []);

  const loadWatchlist = useCallback(async () => {
    try {
      const res = await fetch("/api/watchlist");
      if (!res.ok) return;
      const data = await res.json();
      setWatchlist(data.channels ?? []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadSettingsAndMeta();
    void loadProjects();
    void loadWatchlist();
  }, [loadSettingsAndMeta, loadProjects, loadWatchlist]);

  const activeMarket = MARKETS[country] ?? MARKETS.US;
  const activeKeyCount = youtubeKeys.filter((k) => k.status === "active").length;
  const remainingQuota = youtubeKeys.reduce(
    (acc, k) =>
      k.status === "active"
        ? acc + Math.max(0, k.dailyLimit - k.quotaUsedToday)
        : acc,
    0
  );

  // Handlers
  const handleSaveVideoToProject = async (
    video: OutlierVideoResult,
    projectId: number,
    aiAnalysis?: AIStudioAnalysis | null
  ) => {
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save_item",
        projectId,
        itemType: "outlier_video",
        titleOrKeyword: video.title,
        videoId: video.videoId,
        channelId: video.channelId,
        channelTitle: video.channelTitle,
        thumbnailUrl: video.thumbnailUrl,
        country: video.country,
        outlierScore: video.outlierScore,
        views: video.views,
        subscribers: video.subscribers,
        vpd: video.viewsPerDay,
        estimatedRpm: video.estimatedRpm,
        durationSeconds: video.durationSeconds,
        aiAnalysis: aiAnalysis ?? null,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setProjects(data.projects ?? []);
      setSavedItems(data.items ?? []);
      showToast("Đã lưu Video Outlier vào Kênh dự án!");
    }
  };

  const handleSaveKeywordToProject = async (
    kw: KeywordSuggestionItem,
    projectId: number,
    aiAnalysis?: AIStudioAnalysis | null
  ) => {
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save_item",
        projectId,
        itemType: "keyword",
        titleOrKeyword: kw.keyword,
        country,
        seoScore: kw.seoOpportunityScore ?? kw.curiosityScore,
        vpd: kw.avgViewsPerDay ?? null,
        estimatedRpm: kw.estimatedRpm,
        aiAnalysis: aiAnalysis ?? null,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setProjects(data.projects ?? []);
      setSavedItems(data.items ?? []);
      showToast(`Đã lưu từ khóa "${kw.keyword}" vào Kênh!`);
    }
  };

  const handleAddVideoChannelToWatchlist = async (video: OutlierVideoResult) => {
    const res = await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add",
        channelId: video.channelId,
        channelTitle: video.channelTitle,
        thumbnailUrl: video.channelThumbnailUrl,
        country: video.country,
        niche: video.detectedNicheVi,
        subscriberCount: video.subscribers,
        channelPublishedAt: video.channelPublishedAt,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setWatchlist(data.channels ?? []);
      showToast(`Đã thêm kênh "${video.channelTitle}" vào Watchlist!`);
    }
  };

  const handleSaveDirectionToProject = async (params: {
    projectId: number;
    title: string;
    estimatedRpm: number;
    notes: string;
    country: CountryCode;
  }) => {
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save_item",
        projectId: params.projectId,
        itemType: "keyword",
        titleOrKeyword: params.title,
        country: params.country,
        estimatedRpm: params.estimatedRpm,
        notes: params.notes,
        status: "idea",
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setProjects(data.projects ?? []);
      setSavedItems(data.items ?? []);
      showToast("Đã lưu Hướng làm video vào bảng Quản Lý Kênh!");
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.075] bg-[#0b0e13]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ef4444] text-white shadow-md">
              <Play className="h-4 w-4 fill-current" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">
                SearchKeyYou
              </h1>
              <p className="text-[11px] text-[#9ba6b8]">
                Outlier &amp; High-RPM Faceless Keyword Studio
              </p>
            </div>
          </div>

          {/* Right Controls: Target Country Market + History + Live Quota Status */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Market Selector */}
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#11161f] px-2.5 py-1.5">
              <span className="text-[11px] font-medium text-[#9ba6b8]">
                Thị trường:
              </span>
              <select
                id="global-country-select"
                value={country}
                onChange={(e) => setCountry(e.target.value as CountryCode)}
                className="bg-transparent text-xs font-semibold text-white focus:outline-none"
              >
                {MARKET_LIST.map((m) => (
                  <option
                    key={m.code}
                    value={m.code}
                    className="bg-[#11161f] text-white"
                  >
                    {m.flag} {m.name} ({m.languageCode.toUpperCase()})
                  </option>
                ))}
              </select>
              <span className="hidden rounded bg-[#10b981]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#10b981] xl:inline-block">
                {activeMarket.tierLabel}
              </span>
            </div>

            {/* Search History Quick Popover */}
            <div className="relative">
              <button
                id="history-popover-btn"
                type="button"
                onClick={() => {
                  void loadSettingsAndMeta();
                  setShowHistoryPopover(!showHistoryPopover);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#11161f] px-3 py-1.5 text-xs font-medium text-[#d0d7e2] hover:border-white/25"
              >
                <History className="h-3.5 w-3.5 text-[#9ba6b8]" />
                Lịch sử
              </button>

              {showHistoryPopover && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-white/15 bg-[#171e2a] p-2.5 shadow-2xl z-40">
                  <div className="mb-1.5 flex items-center justify-between px-1 text-[11px] font-semibold text-[#9ba6b8]">
                    <span>Lịch sử tìm kiếm gần đây</span>
                    <button
                      type="button"
                      onClick={() => setShowHistoryPopover(false)}
                      className="text-xs hover:text-white"
                    >
                      Đóng
                    </button>
                  </div>
                  {history.length === 0 ? (
                    <p className="px-2 py-4 text-center text-xs text-[#667387]">
                      Chưa có lịch sử tìm kiếm.
                    </p>
                  ) : (
                    <div className="max-h-64 space-y-1 overflow-y-auto">
                      {history.slice(0, 12).map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => {
                            setShowHistoryPopover(false);
                            setCountry(h.country);
                            if (h.module === "keyword") {
                              setActiveTab("keywords");
                              setKeywordExternalSeed(h.query);
                            } else {
                              setActiveTab("outliers");
                              setOutlierExternalQuery(h.query);
                            }
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-white/10"
                        >
                          <span className="truncate font-medium text-[#f3f5f8]">
                            {h.query}
                          </span>
                          <span className="metric-mono ml-2 shrink-0 text-[10px] text-[#9ba6b8]">
                            {h.country} • {h.module === "keyword" ? "SEO" : "Outlier"}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quota Pool Status Pill */}
            <button
              id="header-quota-pill"
              type="button"
              onClick={() => setActiveTab("settings")}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#11161f] px-3 py-1.5 text-xs transition hover:border-white/25"
            >
              <KeyRound
                className={`h-3.5 w-3.5 ${
                  activeKeyCount > 0 ? "text-[#10b981]" : "text-[#f59e0b]"
                }`}
              />
              {youtubeKeys.length > 0 ? (
                <span className="metric-mono text-[#d0d7e2]">
                  {activeKeyCount} Key •{" "}
                  <strong className="text-[#10b981]">
                    {remainingQuota.toLocaleString()}
                  </strong>{" "}
                  quota
                </span>
              ) : (
                <span className="font-medium text-[#fcd34d]">
                  Chế độ Demo (Thêm API Key)
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-4 sm:px-6">
          {[
            {
              id: "outliers",
              label: "Săn Key Ngách / Outlier",
              icon: Compass,
            },
            {
              id: "keywords",
              label: "Đào Từ Khóa SEO (2 Bước)",
              icon: Layers,
            },
            {
              id: "trends",
              label: "Bắt Trend Sớm (Breakout)",
              icon: TrendingUp,
            },
            {
              id: "projects",
              label: `Quản Lý Kênh (${savedItems.length})`,
              icon: FolderKanban,
            },
            {
              id: "watchlist",
              label: `Watchlist Kênh Nhỏ (${watchlist.length})`,
              icon: Radar,
            },
            {
              id: "settings",
              label: "Cài Đặt API & AI",
              icon: Settings,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`nav-tab-${tab.id}`}
                type="button"
                onClick={() => setActiveTab(tab.id as ActiveTab)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition ${
                  isActive
                    ? "border-[#ef4444] text-white"
                    : "border-transparent text-[#9ba6b8] hover:text-[#f3f5f8]"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${
                    isActive ? "text-[#ef4444]" : "text-[#667387]"
                  }`}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6">
        {activeTab === "outliers" && (
          <OutlierHunterTab
            country={country}
            externalSeedQuery={outlierExternalQuery}
            projects={projects}
            presets={presets}
            onInspectVideo={(video) =>
              setInspectTarget({ type: "video", video, country })
            }
            onSaveToProject={(video, projId) =>
              handleSaveVideoToProject(video, projId)
            }
            onSaveDirectionToProject={handleSaveDirectionToProject}
            onOpenScriptStudio={(req) => setScriptStudioRequest(req)}
            onAddToWatchlist={handleAddVideoChannelToWatchlist}
            onSavePreset={async (name, filters) => {
              await fetch("/api/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "save_preset",
                  name,
                  module: "outlier",
                  filters,
                }),
              });
              await loadSettingsAndMeta();
              showToast(`Đã lưu bộ lọc "${name}"!`);
            }}
            onDeletePreset={async (id) => {
              await fetch(`/api/settings?type=preset&id=${id}`, {
                method: "DELETE",
              });
              await loadSettingsAndMeta();
            }}
            onQuotaChanged={() => void loadSettingsAndMeta()}
          />
        )}

        {activeTab === "keywords" && (
          <KeywordExplorerTab
            country={country}
            externalSeed={keywordExternalSeed}
            projects={projects}
            onJumpToOutlierSearch={(kw) => {
              setOutlierExternalQuery(kw);
              setActiveTab("outliers");
            }}
            onInspectKeywordWithAi={(item) =>
              setInspectTarget({ type: "keyword", keyword: item, country })
            }
            onSaveKeywordToProject={(item, projId) =>
              handleSaveKeywordToProject(item, projId)
            }
            onSaveDirectionToProject={handleSaveDirectionToProject}
            onOpenScriptStudio={(req) => setScriptStudioRequest(req)}
            onQuotaChanged={() => void loadSettingsAndMeta()}
          />
        )}

        {activeTab === "trends" && (
          <TrendsBreakoutTab
            country={country}
            onScanOutlierForTopic={(topic) => {
              setOutlierExternalQuery(topic);
              setActiveTab("outliers");
            }}
            onMineKeywordsForTopic={(topic) => {
              setKeywordExternalSeed(topic);
              setActiveTab("keywords");
            }}
          />
        )}

        {activeTab === "projects" && (
          <ProjectsKanbanTab
            projects={projects}
            items={savedItems}
            onCreateProject={async (input) => {
              const res = await fetch("/api/projects", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "create_project", ...input }),
              });
              if (res.ok) {
                await loadProjects();
                showToast(`Đã tạo kênh "${input.name}"!`);
              }
            }}
            onDeleteProject={async (id) => {
              await fetch(`/api/projects?type=project&id=${id}`, {
                method: "DELETE",
              });
              await loadProjects();
            }}
            onUpdateItem={async (
              id: number,
              updates: { status?: KanbanStatus; notes?: string }
            ) => {
              await fetch("/api/projects", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, ...updates }),
              });
              await loadProjects();
            }}
            onDeleteItem={async (id) => {
              await fetch(`/api/projects?type=item&id=${id}`, {
                method: "DELETE",
              });
              await loadProjects();
            }}
            onOpenScriptStudio={(req) => setScriptStudioRequest(req)}
          />
        )}

        {activeTab === "watchlist" && (
          <WatchlistTab
            channels={watchlist}
            onAddChannelByInput={async (input) => {
              const res = await fetch("/api/watchlist", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "add",
                  channelInput: input,
                  country,
                }),
              });
              const data = await res.json();
              if (!res.ok) {
                throw new Error(data.error || "Không thể thêm kênh");
              }
              setWatchlist(data.channels ?? []);
              showToast("Đã thêm kênh vào Watchlist và quét RSS!");
            }}
            onRefreshAll={async () => {
              const res = await fetch("/api/watchlist", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "refresh_all" }),
              });
              if (res.ok) {
                const data = await res.json();
                setWatchlist(data.channels ?? []);
                void loadSettingsAndMeta();
                showToast("Đã quét cập nhật video mới của toàn bộ kênh!");
              }
            }}
            onRefreshOne={async (channelId) => {
              const res = await fetch("/api/watchlist", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "refresh_one", channelId }),
              });
              if (res.ok) {
                const data = await res.json();
                setWatchlist(data.channels ?? []);
                showToast("Đã cập nhật RSS kênh!");
              }
            }}
            onDeleteChannel={async (id) => {
              await fetch(`/api/watchlist?id=${id}`, { method: "DELETE" });
              await loadWatchlist();
            }}
            onScanTopicFromVideo={(title) => {
              setKeywordExternalSeed(title);
              setActiveTab("keywords");
            }}
          />
        )}

        {activeTab === "settings" && (
          <SettingsTab
            youtubeKeys={youtubeKeys}
            aiSettings={aiSettings}
            cacheStats={cacheStats}
            onRefreshSettings={loadSettingsAndMeta}
          />
        )}
      </main>

      {/* Deep Video & AI Faceless Studio Slide-over Drawer */}
      <VideoInspectorDrawer
        target={inspectTarget}
        projects={projects}
        onClose={() => setInspectTarget(null)}
        onSaveWithAnalysis={async (target, projectId, aiAnalysis) => {
          if (target.type === "video" && target.video) {
            await handleSaveVideoToProject(target.video, projectId, aiAnalysis);
          } else if (target.type === "keyword" && target.keyword) {
            await handleSaveKeywordToProject(
              target.keyword,
              projectId,
              aiAnalysis
            );
          }
        }}
        onSearchTag={(tag) => {
          setOutlierExternalQuery(tag);
          setActiveTab("outliers");
        }}
        onOpenScriptStudio={(req) => {
          setInspectTarget(null);
          setScriptStudioRequest(req);
        }}
      />

      {/* In-App Full Scriptwriter & Scene-by-Scene AI Image Prompt Studio Modal */}
      <ScriptStudioModal
        request={scriptStudioRequest}
        projects={projects}
        onClose={() => setScriptStudioRequest(null)}
        onSaveScriptToProject={async ({
          projectId,
          pkg,
        }: {
          projectId: number;
          pkg: GeneratedScriptPackage;
        }) => {
          const notes = [
            `[ĐÃ VIẾT FULL KỊCH BẢN - ${pkg.estimatedDurationVi}]`,
            `[Chữ Thumbnail]: "${pkg.thumbnailTextOverlay}"`,
            `[Prompt Thumbnail]: ${pkg.thumbnailAiPromptEn}`,
            `[Lời thoại mở đầu]: ${pkg.cleanVoiceoverText.slice(0, 420)}...`,
            `[Tổng số cảnh ảnh AI]: ${pkg.scenes.length} cảnh`,
          ].join("\n");

          const res = await fetch("/api/projects", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "save_item",
              projectId,
              itemType: "keyword",
              titleOrKeyword: pkg.titleTargetLang,
              country: pkg.country,
              notes,
              status: "scripting",
              metadata: { scriptPackage: pkg },
            }),
          });
          if (res.ok) {
            const data = await res.json();
            setProjects(data.projects ?? []);
            setSavedItems(data.items ?? []);
            showToast(
              "Đã lưu Kịch bản & Prompt Ảnh vào cột '2. Đang viết kịch bản'!"
            );
          }
        }}
      />

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-50 rounded-xl border border-[#10b981]/40 bg-[#171e2a] px-4 py-2.5 text-xs font-semibold text-[#f3f5f8] shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}
