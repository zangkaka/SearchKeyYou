"use client";

import { MARKETS } from "@/lib/constants";
import { formatRelativeAgeVi } from "@/lib/formatters";
import type { CountryCode, TrendBreakoutItem } from "@/lib/types";
import {
  ArrowUpRight,
  Compass,
  Flame,
  Newspaper,
  RefreshCw,
  Search,
  TrendingUp,
} from "lucide-react";
import { useEffect, useState } from "react";

interface TrendsBreakoutTabProps {
  country: CountryCode;
  onScanOutlierForTopic: (topicOrAngle: string) => void;
  onMineKeywordsForTopic: (topic: string) => void;
}

export default function TrendsBreakoutTab({
  country,
  onScanOutlierForTopic,
  onMineKeywordsForTopic,
}: TrendsBreakoutTabProps) {
  const [trends, setTrends] = useState<TrendBreakoutItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [isFallback, setIsFallback] = useState(false);

  const market = MARKETS[country] ?? MARKETS.US;

  const loadTrends = async (refresh = false) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/trends?country=${country}&refresh=${refresh ? "1" : "0"}`
      );
      const data = await res.json();
      setTrends(data.items ?? []);
      setIsFallback(Boolean(data.isFallback));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTrends(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country]);

  return (
    <div className="space-y-5">
      <section className="studio-surface flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#f59e0b]" />
            <h2 className="text-sm font-semibold text-[#f3f5f8]">
              Sóng Trend Đang Nổ Tại {market.flag} {market.name} (0 Quota)
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#9ba6b8]">
            Phát hiện chủ đề đang bùng nổ tìm kiếm trên Google Trends{" "}
            {market.code} kèm gợi ý góc triển khai video Faceless ăn theo sóng
            sớm trước khi đối thủ kịp ra video.
          </p>
        </div>
        <button
          id="refresh-trends-btn"
          type="button"
          disabled={loading}
          onClick={() => void loadTrends(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#171e2a] px-3.5 py-2 text-xs font-medium text-[#f3f5f8] transition hover:border-white/25 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Quét sóng mới nhất
        </button>
      </section>

      {isFallback && (
        <div className="rounded-xl border border-white/10 bg-[#171e2a] px-4 py-2.5 text-xs text-[#9ba6b8]">
          Đang hiển thị danh sách chủ đề xu hướng Faceless tiêu biểu tại{" "}
          {market.name}.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {trends.map((item, idx) => (
          <article
            key={item.id}
            className="studio-card flex flex-col justify-between rounded-xl p-4 space-y-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="metric-mono flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1f2837] text-xs font-bold text-[#f59e0b]">
                    #{idx + 1}
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-[#f3f5f8]">
                      {item.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9ba6b8]">
                      <span>{item.estimatedNicheVi}</span>
                      <span>•</span>
                      <span>{formatRelativeAgeVi(item.publishedAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1">
                  <span className="metric-mono inline-flex items-center gap-1 rounded-md bg-[#f59e0b]/15 px-2.5 py-0.5 text-xs font-bold text-[#fcd34d]">
                    <Flame className="h-3 w-3" />
                    {item.approxTraffic} lượt tìm
                  </span>
                  <span className="metric-mono text-[11px] font-semibold text-[#10b981]">
                    ~${item.estimatedRpm} RPM
                  </span>
                </div>
              </div>

              {item.newsHeadline && (
                <div className="flex items-start gap-2 rounded-lg border border-white/[0.06] bg-[#0b0e13]/70 p-2.5 text-xs text-[#9ba6b8]">
                  <Newspaper className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#667387]" />
                  <div>
                    <span className="text-[#d0d7e2]">{item.newsHeadline}</span>
                    {item.newsSource && (
                      <span className="ml-1.5 text-[11px] text-[#667387]">
                        ({item.newsSource})
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Auto-generated Faceless Documentary Angles */}
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-semibold tracking-wide text-[#9ba6b8] uppercase">
                  Gợi ý góc triển khai Faceless ({market.languageName}):
                </div>
                {item.suggestedFacelessAngles.map((angle) => (
                  <div
                    key={angle}
                    className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#11161f] px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium text-[#f3f5f8]">
                      {angle}
                    </span>
                    <button
                      type="button"
                      onClick={() => onScanOutlierForTopic(angle)}
                      className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#ef4444] hover:underline"
                    >
                      Săn Outlier
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-white/[0.06] pt-3">
              <button
                type="button"
                onClick={() => onScanOutlierForTopic(item.title)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#ef4444] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#dc2626]"
              >
                <Compass className="h-3.5 w-3.5" />
                Quét Video Outlier
              </button>
              <button
                type="button"
                onClick={() => onMineKeywordsForTopic(item.title)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#1f2837] px-3 py-2 text-xs font-semibold text-[#f3f5f8] transition hover:border-white/25"
              >
                <Search className="h-3.5 w-3.5" />
                Đào nhánh Key SEO
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
