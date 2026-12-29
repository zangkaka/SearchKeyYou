import { MARKETS } from "./constants";
import type {
  AIStudioAnalysis,
  CountryCode,
  KeywordSuggestionItem,
  OutlierVideoResult,
  SavedItemRecord,
} from "./types";

export function formatCompactNumber(num: number | null | undefined): string {
  if (num === null || num === undefined || Number.isNaN(num)) return "0";
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(num >= 10_000_000 ? 0 : 1)}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(num >= 100_000 ? 0 : 1)}K`;
  }
  return String(Math.round(num));
}

export function formatRelativeAgeVi(isoDate: string): string {
  if (!isoDate) return "";
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const hours = Math.max(1, Math.floor(diffMs / (1000 * 3600)));
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ngày trước`;
  const months = Math.floor(days / 30.4);
  if (months < 12) return `${months} tháng trước`;
  return `${(months / 12).toFixed(1)} năm trước`;
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType = "text/csv;charset=utf-8;"
): void {
  const bom = mimeType.includes("csv") ? "\uFEFF" : "";
  const blob = new Blob([bom + content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

export function exportOutliersToCsv(items: OutlierVideoResult[]): void {
  const headers = [
    "Title",
    "Video URL",
    "Outlier Multiplier",
    "Outlier Score",
    "Views",
    "Subscribers",
    "Channel Age (Months)",
    "Views/Day",
    "Views/Hour",
    "Duration",
    "Est. RPM ($)",
    "Est. Revenue ($)",
    "Niche",
    "Channel",
    "Country",
  ];
  const rows = items.map((v) => [
    v.title,
    `https://www.youtube.com/watch?v=${v.videoId}`,
    `${v.outlierMultiplier}x`,
    v.outlierScore,
    v.views,
    v.subscribers,
    v.channelAgeMonths,
    v.viewsPerDay,
    v.viewsPerHour,
    v.durationFormatted,
    v.estimatedRpm,
    v.estimatedRevenue,
    v.detectedNicheVi,
    v.channelTitle,
    v.country,
  ]);
  const csv = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ].join("\n");
  downloadTextFile(
    `searchkeyyou-outliers-${new Date().toISOString().slice(0, 10)}.csv`,
    csv
  );
}

export function exportKeywordsToCsv(items: KeywordSuggestionItem[]): void {
  const headers = [
    "Keyword",
    "Curiosity Score",
    "SEO Opportunity Score",
    "Demand Score",
    "Small-Channel Survival Score",
    "Verdict",
    "Avg Views/Day",
    "Small Channel Ratio",
    "Est. RPM ($)",
    "Niche",
    "Source",
  ];
  const rows = items.map((k) => [
    k.keyword,
    k.curiosityScore,
    k.seoOpportunityScore ?? "",
    k.demandScore ?? "",
    k.competitionScore ?? "",
    k.verdict ?? "",
    k.avgViewsPerDay ?? "",
    k.smallChannelRatio !== undefined
      ? `${Math.round(k.smallChannelRatio * 100)}%`
      : "",
    k.estimatedRpm,
    k.estimatedNicheVi,
    k.sourceType,
  ]);
  const csv = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ].join("\n");
  downloadTextFile(
    `searchkeyyou-keywords-${new Date().toISOString().slice(0, 10)}.csv`,
    csv
  );
}

export function exportSavedItemsToMarkdown(
  projectName: string,
  items: SavedItemRecord[]
): void {
  const lines: string[] = [
    `# Kế hoạch Key & Video Outlier — ${projectName}`,
    `Xuất từ **SearchKeyYou** ngày ${new Date().toLocaleDateString("vi-VN")}`,
    "",
  ];

  const groups: Array<{ key: SavedItemRecord["status"]; label: string }> = [
    { key: "idea", label: "1. Ý tưởng đã lưu (Ideas)" },
    { key: "scripting", label: "2. Đang viết kịch bản / Sản xuất (In Progress)" },
    { key: "published", label: "3. Đã đăng video (Published)" },
  ];

  for (const g of groups) {
    const sub = items.filter((i) => i.status === g.key);
    lines.push(`## ${g.label} (${sub.length})`);
    if (sub.length === 0) {
      lines.push("_Chưa có mục nào._\n");
      continue;
    }
    for (const item of sub) {
      lines.push(`### ${item.titleOrKeyword}`);
      lines.push(
        `- **Loại**: ${item.itemType === "outlier_video" ? "Video Outlier" : "Từ khóa SEO"} | **Thị trường**: ${item.country} | **RPM ước tính**: $${item.estimatedRpm ?? "N/A"}`
      );
      if (item.views) {
        lines.push(
          `- **Views**: ${item.views.toLocaleString()} | **Sub kênh gốc**: ${(item.subscribers ?? 0).toLocaleString()} | **Tốc độ**: ${(item.vpd ?? 0).toLocaleString()} views/ngày`
        );
      }
      if (item.videoId) {
        lines.push(`- **Link tham khảo**: https://www.youtube.com/watch?v=${item.videoId}`);
      }
      if (item.notes) {
        lines.push(`- **Ghi chú sản xuất**: ${item.notes}`);
      }
      if (item.aiAnalysis?.replicatedIdeas?.[0]) {
        lines.push(
          `- **Tiêu đề gợi ý**: \`${item.aiAnalysis.replicatedIdeas[0].targetLangTitle}\` (${item.aiAnalysis.replicatedIdeas[0].viTitleTranslation})`
        );
      }
      lines.push("");
    }
  }

  downloadTextFile(
    `${projectName.toLowerCase().replace(/\s+/g, "-")}-plan.md`,
    lines.join("\n"),
    "text/markdown;charset=utf-8;"
  );
}

export function buildMasterScriptPrompt(params: {
  titleOrKeyword: string;
  country: CountryCode;
  openingHook30s?: string;
  aiAnalysis?: AIStudioAnalysis | null;
  targetMinutes?: number;
}): string {
  const market = MARKETS[params.country] ?? MARKETS.US;
  const bestTitle =
    params.aiAnalysis?.replicatedIdeas?.[0]?.targetLangTitle ??
    params.titleOrKeyword;
  const outline =
    params.aiAnalysis?.scriptOutlineVi?.join("\n- ") ??
    "Cold Open Hook (0-40s) -> Bối cảnh & Nghịch lý -> Bước ngoặt lớn -> Phân tích chiều sâu -> Kết mở kích thích bình luận";

  return `Act as an elite YouTube Faceless Documentary Scriptwriter targeting ${market.name} (${market.languageName}) viewers for high retention and high AdSense RPM.

PROJECT BRIEF:
- Reference Outlier Topic: "${params.titleOrKeyword}"
- Chosen Viral Angle / Title: "${bestTitle}"
- Target Language: ${market.languageName} (natural native storytelling tone, zero robotic AI clichés like "In today's video" or " Buckle up")
- Target Duration: ~${params.targetMinutes ?? 12} minutes (~${(params.targetMinutes ?? 12) * 150} spoken words, optimized for Mid-roll Ads)
${params.openingHook30s ? `- Competitor's 30s Opening Hook for Rhythm Reference: "${params.openingHook30s.slice(0, 350)}"` : ""}
${params.aiAnalysis ? `- Why This Topic Resonates: ${params.aiAnalysis.whyItWentViralVi}\n- Visual Format: ${params.aiAnalysis.recommendedFacelessFormatVi}` : ""}

SCRIPT STRUCTURE TO FOLLOW:
- ${outline}

REQUIREMENTS:
1. Write a razor-sharp 35-second Cold Open Hook first: open immediately with a paradox, shocking contrast, or high-stakes mystery, then open a curiosity loop.
2. Include [VISUAL / B-ROLL CUE] brackets every 3-4 sentences so the editor/AI image generator knows what to show on screen.
3. Place subtle re-hooks right before minute 3:30 and minute 7:30 to keep audience retention flat across mid-roll ad breaks.
4. Also provide a concise Vietnamese summary at the very end so the producer can review the flow quickly.`;
}
