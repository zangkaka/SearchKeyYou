"use client";

import {
  formatCompactNumber,
  formatRelativeAgeVi,
} from "@/lib/formatters";
import type { WatchlistChannelRecord } from "@/lib/types";
import {
  ExternalLink,
  Flame,
  Plus,
  Radar,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useState } from "react";

interface WatchlistTabProps {
  channels: WatchlistChannelRecord[];
  onAddChannelByInput: (input: string) => Promise<void>;
  onRefreshAll: () => Promise<void>;
  onRefreshOne: (channelId: string) => Promise<void>;
  onDeleteChannel: (id: number) => Promise<void>;
  onScanTopicFromVideo: (title: string) => void;
}

export default function WatchlistTab({
  channels,
  onAddChannelByInput,
  onRefreshAll,
  onRefreshOne,
  onDeleteChannel,
  onScanTopicFromVideo,
}: WatchlistTabProps) {
  const [channelInput, setChannelInput] = useState("");
  const [adding, setAdding] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      <section className="studio-surface rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Radar className="h-4 w-4 text-[#38bdf8]" />
              <h2 className="text-sm font-semibold text-[#f3f5f8]">
                Radar Theo Dõi Kênh Ngách Đối Thủ (Siêu Tiết Kiệm 0–1 Quota)
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#9ba6b8]">
              Quét video mới đăng của các kênh nhỏ tiềm năng qua YouTube RSS
              Feed để bắt ngay chủ đề vừa nổ view của họ mà không tốn 100 quota
              tìm kiếm.
            </p>
          </div>

          <button
            id="refresh-all-watchlist-btn"
            type="button"
            disabled={refreshing || channels.length === 0}
            onClick={async () => {
              setRefreshing(true);
              try {
                await onRefreshAll();
              } finally {
                setRefreshing(false);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#10b981] px-3.5 py-2 text-xs font-bold text-[#04130d] hover:bg-[#34d399] disabled:opacity-40"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            Quét toàn bộ kênh ({channels.length})
          </button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!channelInput.trim()) return;
            setAdding(true);
            setErrorMsg(null);
            try {
              await onAddChannelByInput(channelInput);
              setChannelInput("");
            } catch (err) {
              setErrorMsg(
                err instanceof Error ? err.message : "Không thể thêm kênh"
              );
            } finally {
              setAdding(false);
            }
          }}
          className="flex flex-col gap-2.5 sm:flex-row"
        >
          <input
            id="watchlist-channel-input"
            type="text"
            value={channelInput}
            onChange={(e) => setChannelInput(e.target.value)}
            placeholder="Nhập Channel ID (UC...), @handle hoặc URL kênh YouTube (VD: @MagnatesMedia hoặc UC...)"
            className="flex-1 rounded-lg border border-white/10 bg-[#0b0e13] px-3.5 py-2 text-xs text-[#f3f5f8] placeholder-[#667387] focus:border-[#ef4444] focus:outline-none"
          />
          <button
            type="submit"
            disabled={adding}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#ef4444] px-4 py-2 text-xs font-semibold text-white hover:bg-[#dc2626] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            {adding ? "Đang quét RSS..." : "Theo dõi Kênh"}
          </button>
        </form>

        {errorMsg && (
          <div className="rounded-lg border border-[#ef4444]/40 bg-[#ef4444]/10 px-3 py-2 text-xs text-[#fca5a5]">
            {errorMsg}
          </div>
        )}
      </section>

      {channels.length === 0 ? (
        <div className="studio-surface rounded-xl p-10 text-center space-y-2">
          <Radar className="mx-auto h-8 w-8 text-[#667387]" />
          <p className="text-sm font-medium text-[#f3f5f8]">
            Chưa có kênh ngách nào trong danh sách theo dõi.
          </p>
          <p className="text-xs text-[#9ba6b8]">
            Bạn có thể bấm nút biểu tượng &ldquo;Theo dõi kênh&rdquo; ngay trên
            mỗi thẻ Video Outlier hoặc dán @handle kênh vào ô phía trên.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {channels.map((ch) => (
            <article
              key={ch.id}
              className="studio-card rounded-xl p-4 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1f2837] text-sm font-bold text-[#38bdf8]">
                    {ch.channelTitle.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[#f3f5f8]">
                        {ch.channelTitle}
                      </h3>
                      <a
                        href={`https://www.youtube.com/channel/${ch.channelId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#9ba6b8] hover:text-white"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#9ba6b8]">
                      {ch.subscriberCount > 0 && (
                        <span>
                          Sub:{" "}
                          <strong className="metric-mono text-[#38bdf8]">
                            {formatCompactNumber(ch.subscriberCount)}
                          </strong>
                        </span>
                      )}
                      {ch.avgViews > 0 && (
                        <span>
                          View TB 15 bài gần nhất:{" "}
                          <strong className="metric-mono text-white">
                            {formatCompactNumber(ch.avgViews)}
                          </strong>
                        </span>
                      )}
                      {ch.niche && <span>• {ch.niche}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void onRefreshOne(ch.channelId)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#11161f] px-2.5 py-1.5 text-xs text-[#d0d7e2] hover:border-white/25"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Quét RSS
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteChannel(ch.id)}
                    className="rounded-lg border border-white/10 bg-[#11161f] p-1.5 text-[#667387] hover:text-[#ef4444]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {ch.latestVideos.length === 0 ? (
                <p className="text-xs text-[#667387]">
                  {ch.channelId.startsWith("UC_demo_")
                    ? "Kênh mẫu từ chế độ Demo. Khi theo dõi kênh YouTube thực tế, 15 video RSS mới nhất của kênh sẽ hiện tại đây với 0 quota!"
                    : "Chưa tải được danh sách video RSS — bấm 'Quét RSS' để cập nhật."}
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {ch.latestVideos.slice(0, 6).map((v) => {
                    const isHot = v.outlierVsChannelAvg >= 1.6;
                    return (
                      <div
                        key={v.videoId}
                        className="flex flex-col justify-between rounded-lg border border-white/[0.06] bg-[#0b0e13] p-2.5 space-y-2 text-xs"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`metric-mono inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                isHot
                                  ? "bg-[#10b981]/20 text-[#10b981]"
                                  : "bg-white/[0.06] text-[#9ba6b8]"
                              }`}
                            >
                              {isHot && <Flame className="h-2.5 w-2.5" />}
                              {v.outlierVsChannelAvg}x so với TB kênh
                            </span>
                            <span className="text-[10px] text-[#667387]">
                              {formatRelativeAgeVi(v.publishedAt)}
                            </span>
                          </div>
                          <a
                            href={`https://www.youtube.com/watch?v=${v.videoId}`}
                            target="_blank"
                            rel="noreferrer"
                            className="line-clamp-2 font-semibold text-[#f3f5f8] hover:text-[#ef4444]"
                          >
                            {v.title}
                          </a>
                        </div>

                        <div className="flex items-center justify-between border-t border-white/[0.05] pt-1.5 text-[11px]">
                          <span className="metric-mono text-[#fcd34d]">
                            {formatCompactNumber(v.views)} views (
                            {formatCompactNumber(v.viewsPerDay)}/ngày)
                          </span>
                          <button
                            type="button"
                            onClick={() => onScanTopicFromVideo(v.title)}
                            className="font-semibold text-[#38bdf8] hover:underline"
                          >
                            Đào key này
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
