"use client";

import type { AISettingsRecord, YouTubeApiKeyRecord } from "@/lib/types";
import {
  CheckCircle2,
  Database,
  KeyRound,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useState } from "react";

interface SettingsTabProps {
  youtubeKeys: YouTubeApiKeyRecord[];
  aiSettings: AISettingsRecord;
  cacheStats: { entryCount: number; totalQuotaSaved: number };
  onRefreshSettings: () => Promise<void>;
}

export default function SettingsTab({
  youtubeKeys,
  aiSettings,
  cacheStats,
  onRefreshSettings,
}: SettingsTabProps) {
  // YouTube key form
  const [ytLabel, setYtLabel] = useState("");
  const [ytKey, setYtKey] = useState("");
  const [ytAdding, setYtAdding] = useState(false);

  // AI form
  const [provider, setProvider] = useState<AISettingsRecord["provider"]>(
    aiSettings.provider
  );
  const [aiKey, setAiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState(aiSettings.baseUrl);
  const [model, setModel] = useState(aiSettings.model);
  const [aiSavedMsg, setAiSavedMsg] = useState<string | null>(null);

  const totalCapacity = youtubeKeys.reduce((acc, k) => acc + k.dailyLimit, 0);
  const totalUsed = youtubeKeys.reduce((acc, k) => acc + k.quotaUsedToday, 0);

  const handleProviderSwitch = (next: AISettingsRecord["provider"]) => {
    setProvider(next);
    if (next === "gemini") {
      setModel("gemini-flash-latest");
      setBaseUrl("");
    } else if (next === "openai") {
      setModel("gpt-4o-mini");
      setBaseUrl("https://api.openai.com/v1");
    } else {
      setModel("deepseek/deepseek-chat");
      setBaseUrl("https://openrouter.ai/api/v1");
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left 7 cols: Multi-Key YouTube Data API v3 Quota Rotation Pool */}
      <div className="space-y-5 lg:col-span-7">
        <section className="studio-surface rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#ef4444]" />
              <h2 className="text-sm font-bold text-[#f3f5f8]">
                Bể Xoay Vòng Nhiều YouTube Data API v3 Keys
              </h2>
            </div>
            <span className="metric-mono rounded-md bg-[#10b981]/15 px-2.5 py-1 text-xs font-semibold text-[#10b981]">
              Tổng Quota khả dụng:{" "}
              {(totalCapacity - totalUsed).toLocaleString()} /{" "}
              {totalCapacity.toLocaleString()}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[#9ba6b8]">
            Mỗi Google Cloud Project miễn phí cấp{" "}
            <strong className="text-white">10,000 quota/ngày</strong> (tự reset
            lúc 14:00–15:00 giờ Việt Nam / 00:00 Pacific Time). Bạn có thể nạp
            3–5 API Key vào đây: khi Key #1 chạm ngưỡng hết quota, ứng dụng sẽ{" "}
            <strong className="text-[#10b981]">
              tự động xoay vòng sang Key #2
            </strong>{" "}
            không làm gián đoạn phiên quét.
          </p>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!ytKey.trim()) return;
              setYtAdding(true);
              try {
                await fetch("/api/settings", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "add_youtube_key",
                    label: ytLabel || `YouTube Key #${youtubeKeys.length + 1}`,
                    apiKey: ytKey,
                  }),
                });
                setYtLabel("");
                setYtKey("");
                await onRefreshSettings();
              } finally {
                setYtAdding(false);
              }
            }}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-12"
          >
            <input
              type="text"
              value={ytLabel}
              onChange={(e) => setYtLabel(e.target.value)}
              placeholder="Nhãn gợi nhớ (VD: Gmail phụ 1)"
              className="rounded-lg border border-white/10 bg-[#0b0e13] px-3 py-2 text-xs text-white sm:col-span-4"
            />
            <input
              id="youtube-api-key-input"
              type="password"
              value={ytKey}
              onChange={(e) => setYtKey(e.target.value)}
              placeholder="Dán mã AIzaSy... (YouTube Data API v3)"
              className="rounded-lg border border-white/10 bg-[#0b0e13] px-3 py-2 text-xs text-white sm:col-span-5"
              required
            />
            <button
              id="add-youtube-key-btn"
              type="submit"
              disabled={ytAdding}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#ef4444] px-3 py-2 text-xs font-semibold text-white hover:bg-[#dc2626] sm:col-span-3"
            >
              <Plus className="h-3.5 w-3.5" />
              Thêm Key
            </button>
          </form>

          {/* Keys List */}
          <div className="space-y-2.5 pt-2">
            {youtubeKeys.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#0b0e13]/60 p-5 text-xs text-[#9ba6b8] space-y-1.5">
                <div className="font-semibold text-white">
                  Chưa có YouTube Data API v3 Key nào được lưu.
                </div>
                <p>
                  Cách lấy miễn phí trong 1 phút: Truy cập{" "}
                  <strong className="text-[#d0d7e2]">
                    Google Cloud Console → APIs &amp; Services → Library → Bật
                    &ldquo;YouTube Data API v3&rdquo; → Credentials → Create API
                    Key
                  </strong>{" "}
                  rồi dán vào ô trên.
                </p>
              </div>
            ) : (
              youtubeKeys.map((k) => {
                const pct = Math.min(
                  100,
                  Math.round((k.quotaUsedToday / k.dailyLimit) * 100)
                );
                return (
                  <div
                    key={k.id}
                    className="rounded-xl border border-white/10 bg-[#171e2a] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">
                          {k.label}
                        </span>
                        <span className="metric-mono text-[11px] text-[#667387]">
                          {k.maskedKey}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                            k.status === "active"
                              ? "bg-[#10b981]/20 text-[#10b981]"
                              : k.status === "exhausted"
                                ? "bg-[#f59e0b]/20 text-[#fcd34d]"
                                : "bg-[#ef4444]/20 text-[#fca5a5]"
                          }`}
                        >
                          {k.status === "active"
                            ? "Đang hoạt động"
                            : k.status === "exhausted"
                              ? "Hết quota hôm nay"
                              : "Key lỗi"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch("/api/settings", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                action: "reset_youtube_key",
                                id: k.id,
                              }),
                            });
                            await onRefreshSettings();
                          }}
                          title="Reset bộ đếm quota & kích hoạt lại"
                          className="rounded border border-white/10 bg-[#11161f] p-1 text-[#9ba6b8] hover:text-white"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/settings?type=yt&id=${k.id}`, {
                              method: "DELETE",
                            });
                            await onRefreshSettings();
                          }}
                          title="Xóa API Key"
                          className="rounded border border-white/10 bg-[#11161f] p-1 text-[#667387] hover:text-[#ef4444]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="space-y-1">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#0b0e13]">
                        <div
                          className={`h-full transition-all ${
                            pct >= 90
                              ? "bg-[#ef4444]"
                              : pct >= 65
                                ? "bg-[#f59e0b]"
                                : "bg-[#10b981]"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="metric-mono flex justify-between text-[11px] text-[#9ba6b8]">
                        <span>
                          Đã dùng: {k.quotaUsedToday.toLocaleString()} /{" "}
                          {k.dailyLimit.toLocaleString()} units ({pct}%)
                        </span>
                        <span>Ngày PT: {k.quotaDatePt}</span>
                      </div>
                    </div>

                    {k.lastError && (
                      <div className="text-[11px] text-[#fcd34d]">
                        Ghi chú: {k.lastError}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* SQLite Cache Stats */}
        <section className="studio-surface flex flex-wrap items-center justify-between gap-3 rounded-xl p-5">
          <div className="flex items-start gap-3">
            <Database className="mt-0.5 h-5 w-5 text-[#38bdf8]" />
            <div>
              <h3 className="text-sm font-bold text-[#f3f5f8]">
                Bộ nhớ đệm SQLite Local (Cache 24h)
              </h3>
              <p className="mt-0.5 text-xs text-[#9ba6b8]">
                Đang lưu{" "}
                <strong className="metric-mono text-white">
                  {cacheStats.entryCount}
                </strong>{" "}
                phiên truy vấn • Đã giúp bạn tiết kiệm{" "}
                <strong className="metric-mono text-[#10b981]">
                  {cacheStats.totalQuotaSaved.toLocaleString()} quota units
                </strong>
                .
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await fetch("/api/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "clear_cache" }),
              });
              await onRefreshSettings();
            }}
            className="rounded-lg border border-white/10 bg-[#171e2a] px-3 py-1.5 text-xs font-medium text-[#9ba6b8] hover:border-white/25 hover:text-white"
          >
            Xóa Cache cũ
          </button>
        </section>
      </div>

      {/* Right 5 cols: Multi-Provider AI Studio Config */}
      <div className="lg:col-span-5">
        <section className="studio-surface rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#10b981]" />
            <h2 className="text-sm font-bold text-[#f3f5f8]">
              Cấu Hình Mô Hình AI Faceless Studio
            </h2>
          </div>

          <p className="text-xs leading-relaxed text-[#9ba6b8]">
            Dùng để giải thích văn hóa Âu-Mỹ, bóc tách 30s Hook từ phụ đề và
            sinh tiêu đề + chữ Thumbnail song ngữ. Hỗ trợ{" "}
            <strong className="text-white">Google Gemini</strong> (có gói miễn
            phí tại Google AI Studio),{" "}
            <strong className="text-white">OpenAI</strong> và cổng{" "}
            <strong className="text-white">OpenAI-Compatible</strong>{" "}
            (OpenRouter, DeepSeek, Ollama local...).
          </p>

          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "gemini", label: "Google Gemini" },
              { id: "openai", label: "OpenAI" },
              { id: "compatible", label: "OpenRouter / Khác" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  handleProviderSwitch(item.id as AISettingsRecord["provider"])
                }
                className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                  provider === item.id
                    ? "border-[#10b981] bg-[#10b981]/15 text-[#10b981]"
                    : "border-white/10 bg-[#171e2a] text-[#9ba6b8] hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch("/api/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "update_ai",
                  provider,
                  ...(aiKey.trim() ? { apiKey: aiKey.trim() } : {}),
                  baseUrl,
                  model,
                }),
              });
              setAiKey("");
              setAiSavedMsg("Đã lưu cấu hình AI thành công!");
              await onRefreshSettings();
              setTimeout(() => setAiSavedMsg(null), 2500);
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="mb-1 block text-[#9ba6b8]">
                API Key{" "}
                {aiSettings.hasApiKey && (
                  <span className="text-[#10b981]">
                    (Đang lưu: {aiSettings.maskedKey})
                  </span>
                )}
              </label>
              <input
                type="password"
                value={aiKey}
                onChange={(e) => setAiKey(e.target.value)}
                placeholder={
                  aiSettings.hasApiKey
                    ? "Để trống nếu giữ nguyên Key hiện tại..."
                    : provider === "gemini"
                      ? "Dán Gemini API Key (AIzaSy...)"
                      : "Dán sk-... API Key"
                }
                className="w-full rounded-lg border border-white/10 bg-[#0b0e13] px-3 py-2 text-white"
              />
            </div>

            {provider === "compatible" && (
              <div>
                <label className="mb-1 block text-[#9ba6b8]">
                  Base URL (OpenAI-Compatible Endpoint)
                </label>
                <input
                  type="text"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="https://openrouter.ai/api/v1 hoặc http://localhost:11434/v1"
                  className="w-full rounded-lg border border-white/10 bg-[#0b0e13] px-3 py-2 text-white"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-[#9ba6b8]">Tên Model</label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="gemini-2.5-flash / gpt-4o-mini / deepseek/deepseek-chat"
                className="w-full rounded-lg border border-white/10 bg-[#0b0e13] px-3 py-2 text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#10b981] py-2.5 text-xs font-bold text-[#04130d] transition hover:bg-[#34d399]"
            >
              Lưu Cấu Hình AI
            </button>

            {aiSavedMsg && (
              <div className="flex items-center gap-1.5 text-[#10b981]">
                <CheckCircle2 className="h-4 w-4" />
                <span>{aiSavedMsg}</span>
              </div>
            )}
          </form>
        </section>
      </div>
    </div>
  );
}
