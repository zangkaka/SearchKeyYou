"use client";

import { MARKET_LIST } from "@/lib/constants";
import {
  buildMasterScriptPrompt,
  exportSavedItemsToMarkdown,
  formatCompactNumber,
} from "@/lib/formatters";
import type {
  CountryCode,
  KanbanStatus,
  ProjectRecord,
  SavedItemRecord,
} from "@/lib/types";
import type { ScriptStudioInput } from "@/lib/script-studio-shared";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FolderKanban,
  Plus,
  Trash2,
  Wand2,
} from "lucide-react";
import { useState } from "react";

interface ProjectsKanbanTabProps {
  projects: ProjectRecord[];
  items: SavedItemRecord[];
  onCreateProject: (input: {
    name: string;
    niche: string;
    targetCountry: CountryCode;
    color: string;
  }) => Promise<void>;
  onDeleteProject: (id: number) => Promise<void>;
  onUpdateItem: (
    id: number,
    updates: { status?: KanbanStatus; notes?: string }
  ) => Promise<void>;
  onDeleteItem: (id: number) => Promise<void>;
  onOpenScriptStudio: (req: ScriptStudioInput) => void;
}

const COLUMNS: Array<{
  id: KanbanStatus;
  title: string;
  accent: string;
}> = [
  { id: "idea", title: "1. Ý tưởng đã lưu", accent: "#38bdf8" },
  {
    id: "scripting",
    title: "2. Đang viết kịch bản / Làm video",
    accent: "#f59e0b",
  },
  { id: "published", title: "3. Đã đăng lên kênh", accent: "#10b981" },
];

export default function ProjectsKanbanTab({
  projects,
  items,
  onCreateProject,
  onDeleteProject,
  onUpdateItem,
  onDeleteItem,
  onOpenScriptStudio,
}: ProjectsKanbanTabProps) {
  const [activeProjectId, setActiveProjectId] = useState<number | "all">("all");
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newNiche, setNewNiche] = useState("");
  const [newCountry, setNewCountry] = useState<CountryCode>("US");
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const visibleItems =
    activeProjectId === "all"
      ? items
      : items.filter((i) => i.projectId === activeProjectId);

  const activeProjectObj =
    activeProjectId === "all"
      ? null
      : projects.find((p) => p.id === activeProjectId) ?? null;

  return (
    <div className="space-y-5">
      {/* Project Selector Header */}
      <section className="studio-surface rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-[#10b981]" />
            <h2 className="text-sm font-semibold text-[#f3f5f8]">
              Quản Lý Key &amp; Video Outlier Theo Kênh YouTube ({items.length}{" "}
              mục)
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={visibleItems.length === 0}
              onClick={() =>
                exportSavedItemsToMarkdown(
                  activeProjectObj?.name ?? "Tat-Ca-Du-An",
                  visibleItems
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#171e2a] px-3 py-1.5 text-xs font-medium text-[#f3f5f8] hover:border-white/25 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              Xuất Kế hoạch (.md)
            </button>

            <button
              id="toggle-new-project-btn"
              type="button"
              onClick={() => setShowNewForm(!showNewForm)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ef4444] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#dc2626]"
            >
              <Plus className="h-3.5 w-3.5" />
              Thêm Kênh Mới
            </button>
          </div>
        </div>

        {/* Project Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveProjectId("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeProjectId === "all"
                ? "bg-[#1f2837] text-white"
                : "border border-white/[0.06] bg-[#171e2a] text-[#9ba6b8] hover:text-white"
            }`}
          >
            Tất cả kênh ({items.length})
          </button>
          {projects.map((proj) => (
            <div
              key={proj.id}
              className={`inline-flex items-center rounded-lg border text-xs transition ${
                activeProjectId === proj.id
                  ? "border-white/25 bg-[#1f2837] text-white"
                  : "border-white/[0.06] bg-[#171e2a] text-[#9ba6b8]"
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveProjectId(proj.id)}
                className="inline-flex items-center gap-2 px-3 py-1.5 font-medium"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: proj.color }}
                />
                <span>{proj.name}</span>
                <span className="metric-mono text-[11px] opacity-75">
                  ({proj.itemCount ?? 0})
                </span>
              </button>
              {projects.length > 1 && (
                <button
                  type="button"
                  onClick={() => void onDeleteProject(proj.id)}
                  title="Xóa kênh này"
                  className="border-l border-white/10 px-2 py-1.5 text-[#667387] hover:text-[#ef4444]"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>

        {showNewForm && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newName.trim()) return;
              await onCreateProject({
                name: newName,
                niche: newNiche,
                targetCountry: newCountry,
                color: "#10b981",
              });
              setNewName("");
              setNewNiche("");
              setShowNewForm(false);
            }}
            className="grid grid-cols-1 gap-2.5 border-t border-white/10 pt-3 sm:grid-cols-4"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Tên kênh (VD: Kênh Đức Tâm Lý Học)"
              className="rounded-lg border border-white/10 bg-[#0b0e13] px-3 py-2 text-xs text-white"
              required
            />
            <input
              type="text"
              value={newNiche}
              onChange={(e) => setNewNiche(e.target.value)}
              placeholder="Ngách chủ đạo"
              className="rounded-lg border border-white/10 bg-[#0b0e13] px-3 py-2 text-xs text-white"
            />
            <select
              value={newCountry}
              onChange={(e) => setNewCountry(e.target.value as CountryCode)}
              className="rounded-lg border border-white/10 bg-[#0b0e13] px-3 py-2 text-xs text-white"
            >
              {MARKET_LIST.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.flag} {m.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-lg bg-[#10b981] px-4 py-2 text-xs font-bold text-[#04130d]"
            >
              Tạo Kênh
            </button>
          </form>
        )}
      </section>

      {/* 3-Column Production Kanban */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const colItems = visibleItems.filter((i) => i.status === col.id);
          return (
            <section
              key={col.id}
              className="studio-surface flex flex-col rounded-xl p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: col.accent }}
                  />
                  <h3 className="text-xs font-bold tracking-wide text-[#f3f5f8] uppercase">
                    {col.title}
                  </h3>
                </div>
                <span className="metric-mono rounded bg-white/[0.06] px-2 py-0.5 text-xs font-semibold text-[#d0d7e2]">
                  {colItems.length}
                </span>
              </div>

              <div className="space-y-3">
                {colItems.length === 0 && (
                  <div className="rounded-lg border border-dashed border-white/10 p-6 text-center text-xs text-[#667387]">
                    Chưa có mục nào ở cột này.
                  </div>
                )}

                {colItems.map((item) => (
                  <article
                    key={item.id}
                    className="studio-card rounded-xl p-3.5 space-y-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-[#9ba6b8]">
                        {item.itemType === "outlier_video"
                          ? "VIDEO OUTLIER"
                          : "KEY SEO"}{" "}
                        • {item.country}
                      </span>
                      <button
                        type="button"
                        onClick={() => void onDeleteItem(item.id)}
                        className="text-[#667387] hover:text-[#ef4444]"
                        title="Xóa mục này"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {item.thumbnailUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.thumbnailUrl}
                        alt={item.titleOrKeyword}
                        className="aspect-video w-full rounded-lg object-cover"
                      />
                    )}

                    <h4 className="text-sm leading-snug font-bold text-[#f3f5f8]">
                      {item.titleOrKeyword}
                    </h4>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9ba6b8]">
                      {item.estimatedRpm && (
                        <span className="metric-mono font-semibold text-[#10b981]">
                          ~${item.estimatedRpm} RPM
                        </span>
                      )}
                      {item.views ? (
                        <span className="metric-mono">
                          • {formatCompactNumber(item.views)} views
                        </span>
                      ) : null}
                      {item.seoScore ? (
                        <span className="metric-mono text-[#38bdf8]">
                          • SEO {item.seoScore}/100
                        </span>
                      ) : null}
                    </div>

                    <textarea
                      defaultValue={item.notes}
                      onBlur={(e) => {
                        if (e.target.value !== item.notes) {
                          void onUpdateItem(item.id, { notes: e.target.value });
                        }
                      }}
                      rows={2}
                      placeholder="Ghi chú kịch bản, link nhạc, giọng AI..."
                      className="w-full rounded-lg border border-white/10 bg-[#0b0e13] p-2 text-xs text-[#d0d7e2] placeholder-[#667387] focus:border-white/25 focus:outline-none"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          void onUpdateItem(item.id, {
                            status: e.target.value as KanbanStatus,
                          })
                        }
                        className="rounded border border-white/10 bg-[#11161f] px-2 py-1 text-[11px] text-[#f3f5f8]"
                      >
                        <option value="idea">Ý tưởng</option>
                        <option value="scripting">Đang làm</option>
                        <option value="published">Đã đăng</option>
                      </select>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenScriptStudio({
                              titleOrTopic: item.titleOrKeyword,
                              country: item.country,
                              hook30sHintVi:
                                item.aiAnalysis?.openingHook30sAnalysisVi,
                              chaptersHintVi: item.aiAnalysis?.scriptOutlineVi,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded bg-[#ef4444] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#dc2626]"
                        >
                          <Wand2 className="h-3 w-3" />
                          Viết Kịch Bản
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            await navigator.clipboard.writeText(
                              buildMasterScriptPrompt({
                                titleOrKeyword: item.titleOrKeyword,
                                country: item.country,
                                aiAnalysis: item.aiAnalysis,
                              })
                            );
                            setCopiedId(item.id);
                            setTimeout(() => setCopiedId(null), 1500);
                          }}
                          className="inline-flex items-center gap-1 rounded bg-[#1f2837] px-2 py-1 text-[11px] font-medium text-white hover:bg-white/20"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check className="h-3 w-3" />
                              Đã chép
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Prompt
                            </>
                          )}
                        </button>

                        {item.videoId && (
                          <a
                            href={`https://www.youtube.com/watch?v=${item.videoId}`}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded border border-white/10 p-1 text-[#9ba6b8] hover:text-white"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
