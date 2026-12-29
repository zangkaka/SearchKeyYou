import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type {
  AISettingsRecord,
  AIStudioAnalysis,
  CountryCode,
  KanbanStatus,
  ProjectRecord,
  SavedItemRecord,
  SavedPresetRecord,
  WatchlistChannelRecord,
  WatchlistVideoItem,
  YouTubeApiKeyRecord,
} from "./types";

function resolveWritableDbPath(): string {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join("/tmp", "searchkeyyou.sqlite");
  }
  const localDir = path.join(process.cwd(), "data");
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    return path.join(localDir, "searchkeyyou.sqlite");
  } catch {
    return path.join("/tmp", "searchkeyyou.sqlite");
  }
}

const globalForDb = globalThis as unknown as {
  __searchKeyYouDb?: DatabaseSync;
};

export function getPacificDateString(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function maskSecret(secret: string): string {
  if (!secret) return "";
  const trimmed = secret.trim();
  if (trimmed.length <= 8) return "••••••••";
  return `${trimmed.slice(0, 5)}••••••${trimmed.slice(-4)}`;
}

export function getDb(): DatabaseSync {
  if (globalForDb.__searchKeyYouDb) {
    return globalForDb.__searchKeyYouDb;
  }

  let db: DatabaseSync;
  try {
    db = new DatabaseSync(resolveWritableDbPath());
    db.exec("PRAGMA journal_mode = WAL;");
  } catch {
    db = new DatabaseSync(":memory:");
  }
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS youtube_api_keys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label TEXT NOT NULL,
      api_key TEXT NOT NULL UNIQUE,
      quota_used_today INTEGER NOT NULL DEFAULT 0,
      daily_limit INTEGER NOT NULL DEFAULT 10000,
      quota_date_pt TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      last_error TEXT,
      last_used_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      provider TEXT NOT NULL DEFAULT 'gemini',
      api_key TEXT NOT NULL DEFAULT '',
      base_url TEXT NOT NULL DEFAULT '',
      model TEXT NOT NULL DEFAULT 'gemini-flash-latest',
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS api_cache (
      cache_key TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      quota_saved INTEGER NOT NULL DEFAULT 0,
      hits INTEGER NOT NULL DEFAULT 0,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      niche TEXT NOT NULL DEFAULT '',
      target_country TEXT NOT NULL DEFAULT 'US',
      color TEXT NOT NULL DEFAULT '#ef4444',
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS saved_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      item_type TEXT NOT NULL,
      title_or_keyword TEXT NOT NULL,
      video_id TEXT,
      channel_id TEXT,
      channel_title TEXT,
      thumbnail_url TEXT,
      country TEXT NOT NULL DEFAULT 'US',
      outlier_score REAL,
      seo_score REAL,
      views INTEGER,
      subscribers INTEGER,
      vpd REAL,
      estimated_rpm REAL,
      duration_seconds INTEGER,
      status TEXT NOT NULL DEFAULT 'idea',
      notes TEXT NOT NULL DEFAULT '',
      ai_analysis_json TEXT,
      metadata_json TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS watchlist_channels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel_id TEXT NOT NULL UNIQUE,
      channel_title TEXT NOT NULL,
      thumbnail_url TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT 'US',
      niche TEXT NOT NULL DEFAULT '',
      subscriber_count INTEGER NOT NULL DEFAULT 0,
      video_count INTEGER NOT NULL DEFAULT 0,
      channel_published_at TEXT,
      avg_views INTEGER NOT NULL DEFAULT 0,
      latest_videos_json TEXT NOT NULL DEFAULT '[]',
      last_checked_at TEXT,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS saved_presets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      module TEXT NOT NULL,
      filters_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS search_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module TEXT NOT NULL,
      query TEXT NOT NULL,
      country TEXT NOT NULL,
      filters_json TEXT NOT NULL DEFAULT '{}',
      result_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Ensure singleton AI settings row exists (auto-seed from env vars on Vercel cold start)
  const envGeminiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  const envOpenAiKey = (process.env.OPENAI_API_KEY ?? "").trim();
  const defaultProvider = envGeminiKey
    ? "gemini"
    : envOpenAiKey
      ? "openai"
      : "gemini";
  const defaultAiKey = envGeminiKey || envOpenAiKey || "";
  const defaultModel =
    process.env.AI_MODEL?.trim() ||
    (defaultProvider === "openai" ? "gpt-4o-mini" : "gemini-flash-latest");

  db.prepare(
    `INSERT OR IGNORE INTO ai_settings (id, provider, api_key, base_url, model)
     VALUES (1, ?, ?, ?, ?)`
  ).run(
    defaultProvider,
    defaultAiKey,
    process.env.AI_BASE_URL?.trim() ?? "",
    defaultModel
  );

  if (defaultAiKey) {
    db.prepare(
      `UPDATE ai_settings
       SET provider = ?, api_key = ?, model = ?
       WHERE id = 1 AND (api_key = '' OR model = 'gemini-2.5-flash')`
    ).run(defaultProvider, defaultAiKey, defaultModel);
  }

  // Auto-seed YouTube Data API v3 keys from YOUTUBE_API_KEYS or YOUTUBE_API_KEY env var
  const rawEnvYtKeys = [
    process.env.YOUTUBE_API_KEYS ?? "",
    process.env.YOUTUBE_API_KEY ?? "",
  ]
    .join(",")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (rawEnvYtKeys.length > 0) {
    const todayPt = getPacificDateString();
    const insertEnvKey = db.prepare(
      `INSERT OR IGNORE INTO youtube_api_keys (label, api_key, quota_used_today, daily_limit, quota_date_pt, status)
       VALUES (?, ?, 0, 10000, ?, 'active')`
    );
    rawEnvYtKeys.forEach((k, idx) => {
      insertEnvKey.run(`Vercel Env Key #${idx + 1}`, k, todayPt);
    });
  }

  // Seed default Faceless channel projects if empty
  const projectCountRow = db
    .prepare("SELECT COUNT(*) as cnt FROM projects")
    .get() as { cnt: number };
  if (Number(projectCountRow?.cnt ?? 0) === 0) {
    const insertProj = db.prepare(
      `INSERT INTO projects (name, niche, target_country, color, description)
       VALUES (?, ?, ?, ?, ?)`
    );
    insertProj.run(
      "Kênh US History & Documentary",
      "Lịch sử cổ đại & Phim tài liệu",
      "US",
      "#e11d48",
      "Kênh Faceless video dài > 20 phút nhắm khán giả Mỹ/Anh, tối ưu watch-time."
    );
    insertProj.run(
      "Kênh Finance & Business Rise/Fall",
      "Tài chính & Thương trường",
      "US",
      "#10b981",
      "Kênh phân tích câu chuyện doanh nghiệp 8-18 phút bật Mid-roll Ads RPM cao."
    );
  }

  globalForDb.__searchKeyYouDb = db;
  return db;
}

// ==========================================
// YOUTUBE API KEY POOL & QUOTA ROTATION
// ==========================================

export function refreshDailyQuotasIfNeeded(): void {
  const db = getDb();
  const todayPt = getPacificDateString();
  db.prepare(
    `UPDATE youtube_api_keys
     SET quota_used_today = 0,
         quota_date_pt = ?,
         status = CASE WHEN status = 'exhausted' THEN 'active' ELSE status END,
         last_error = CASE WHEN status = 'exhausted' THEN NULL ELSE last_error END
     WHERE quota_date_pt != ?`
  ).run(todayPt, todayPt);
}

export function listYouTubeApiKeys(): YouTubeApiKeyRecord[] {
  refreshDailyQuotasIfNeeded();
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, label, api_key, quota_used_today, daily_limit, quota_date_pt,
              status, last_error, last_used_at, created_at
       FROM youtube_api_keys
       ORDER BY id ASC`
    )
    .all();

  return rows.map((r) => ({
    id: Number(r.id),
    label: String(r.label),
    maskedKey: maskSecret(String(r.api_key)),
    quotaUsedToday: Number(r.quota_used_today),
    dailyLimit: Number(r.daily_limit),
    quotaDatePt: String(r.quota_date_pt),
    status: String(r.status) as "active" | "exhausted" | "invalid",
    lastError: r.last_error ? String(r.last_error) : null,
    lastUsedAt: r.last_used_at ? String(r.last_used_at) : null,
    createdAt: String(r.created_at),
  }));
}

export function addYouTubeApiKey(
  label: string,
  apiKey: string,
  dailyLimit = 10000
): YouTubeApiKeyRecord {
  const db = getDb();
  const todayPt = getPacificDateString();
  const cleanKey = apiKey.trim();
  const cleanLabel = label.trim() || `Key #${Date.now().toString().slice(-4)}`;

  db.prepare(
    `INSERT INTO youtube_api_keys (label, api_key, quota_used_today, daily_limit, quota_date_pt, status)
     VALUES (?, ?, 0, ?, ?, 'active')
     ON CONFLICT(api_key) DO UPDATE SET
       label = excluded.label,
       daily_limit = excluded.daily_limit,
       status = 'active',
       last_error = NULL`
  ).run(cleanLabel, cleanKey, dailyLimit, todayPt);

  const all = listYouTubeApiKeys();
  return all[all.length - 1];
}

export function deleteYouTubeApiKey(id: number): void {
  const db = getDb();
  db.prepare("DELETE FROM youtube_api_keys WHERE id = ?").run(id);
}

export function resetYouTubeApiKeyStatus(id: number): void {
  const db = getDb();
  db.prepare(
    `UPDATE youtube_api_keys
     SET status = 'active', last_error = NULL, quota_used_today = 0
     WHERE id = ?`
  ).run(id);
}

export function getActiveYouTubeKeysForPool(): Array<{
  id: number;
  apiKey: string;
  remainingQuota: number;
}> {
  refreshDailyQuotasIfNeeded();
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, api_key, (daily_limit - quota_used_today) as remaining
       FROM youtube_api_keys
       WHERE status = 'active' AND quota_used_today < daily_limit
       ORDER BY quota_used_today ASC, id ASC`
    )
    .all();

  return rows.map((r) => ({
    id: Number(r.id),
    apiKey: String(r.api_key),
    remainingQuota: Number(r.remaining),
  }));
}

export function recordKeyQuotaUsage(keyId: number, units: number): void {
  const db = getDb();
  db.prepare(
    `UPDATE youtube_api_keys
     SET quota_used_today = quota_used_today + ?,
         last_used_at = datetime('now'),
         status = CASE WHEN (quota_used_today + ?) >= daily_limit THEN 'exhausted' ELSE status END
     WHERE id = ?`
  ).run(units, units, keyId);
}

export function markKeyError(
  keyId: number,
  status: "exhausted" | "invalid",
  errorMsg: string
): void {
  const db = getDb();
  db.prepare(
    `UPDATE youtube_api_keys
     SET status = ?, last_error = ?, last_used_at = datetime('now')
     WHERE id = ?`
  ).run(status, errorMsg.slice(0, 300), keyId);
}

// ==========================================
// SQLITE API CACHE (24h TTL default)
// ==========================================

export function getCachedPayload<T>(
  cacheKey: string,
  quotaWouldCost = 0
): T | null {
  const db = getDb();
  const now = Date.now();
  const row = db
    .prepare(
      "SELECT payload_json, expires_at FROM api_cache WHERE cache_key = ?"
    )
    .get(cacheKey);

  if (!row) return null;
  if (Number(row.expires_at) < now) {
    db.prepare("DELETE FROM api_cache WHERE cache_key = ?").run(cacheKey);
    return null;
  }

  if (quotaWouldCost > 0) {
    db.prepare(
      `UPDATE api_cache
       SET hits = hits + 1, quota_saved = quota_saved + ?
       WHERE cache_key = ?`
    ).run(quotaWouldCost, cacheKey);
  }

  try {
    return JSON.parse(String(row.payload_json)) as T;
  } catch {
    return null;
  }
}

export function setCachedPayload(
  cacheKey: string,
  category: string,
  payload: unknown,
  ttlHours = 24
): void {
  const db = getDb();
  const expiresAt = Date.now() + ttlHours * 3600 * 1000;
  db.prepare(
    `INSERT INTO api_cache (cache_key, category, payload_json, expires_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(cache_key) DO UPDATE SET
       payload_json = excluded.payload_json,
       expires_at = excluded.expires_at,
       created_at = datetime('now')`
  ).run(cacheKey, category, JSON.stringify(payload), expiresAt);
}

export function getCacheStats(): {
  entryCount: number;
  totalQuotaSaved: number;
} {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT COUNT(*) as cnt, COALESCE(SUM(quota_saved), 0) as saved
       FROM api_cache WHERE expires_at >= ?`
    )
    .get(Date.now());
  return {
    entryCount: Number(row?.cnt ?? 0),
    totalQuotaSaved: Number(row?.saved ?? 0),
  };
}

export function clearExpiredOrAllCache(all = false): void {
  const db = getDb();
  if (all) {
    db.exec("DELETE FROM api_cache;");
  } else {
    db.prepare("DELETE FROM api_cache WHERE expires_at < ?").run(Date.now());
  }
}

// ==========================================
// AI SETTINGS
// ==========================================

export function getAISettings(includeRawKey = false): AISettingsRecord & {
  rawApiKey?: string;
} {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT provider, api_key, base_url, model, updated_at FROM ai_settings WHERE id = 1"
    )
    .get();

  const rawKey = String(row?.api_key ?? "");
  return {
    provider: (String(row?.provider ?? "gemini") as
      | "gemini"
      | "openai"
      | "compatible"),
    hasApiKey: rawKey.trim().length > 0,
    maskedKey: maskSecret(rawKey),
    baseUrl: String(row?.base_url ?? ""),
    model: String(row?.model ?? "gemini-2.5-flash"),
    updatedAt: row?.updated_at ? String(row.updated_at) : null,
    ...(includeRawKey ? { rawApiKey: rawKey } : {}),
  };
}

export function updateAISettings(input: {
  provider: "gemini" | "openai" | "compatible";
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}): AISettingsRecord {
  const db = getDb();
  const current = getAISettings(true);
  const nextKey =
    input.apiKey !== undefined ? input.apiKey.trim() : current.rawApiKey ?? "";
  const nextBaseUrl =
    input.baseUrl !== undefined ? input.baseUrl.trim() : current.baseUrl;
  const nextModel =
    input.model !== undefined && input.model.trim()
      ? input.model.trim()
      : current.model;

  db.prepare(
    `UPDATE ai_settings
     SET provider = ?, api_key = ?, base_url = ?, model = ?, updated_at = datetime('now')
     WHERE id = 1`
  ).run(input.provider, nextKey, nextBaseUrl, nextModel);

  return getAISettings(false);
}

// ==========================================
// PROJECTS & SAVED ITEMS (KANBAN)
// ==========================================

export function listProjects(): ProjectRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT p.*, COUNT(s.id) as item_count
       FROM projects p
       LEFT JOIN saved_items s ON s.project_id = p.id
       GROUP BY p.id
       ORDER BY p.id ASC`
    )
    .all();

  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    niche: String(r.niche),
    targetCountry: String(r.target_country) as CountryCode,
    color: String(r.color),
    description: String(r.description),
    itemCount: Number(r.item_count ?? 0),
    createdAt: String(r.created_at),
  }));
}

export function createProject(input: {
  name: string;
  niche?: string;
  targetCountry?: CountryCode;
  color?: string;
  description?: string;
}): ProjectRecord {
  const db = getDb();
  const res = db
    .prepare(
      `INSERT INTO projects (name, niche, target_country, color, description)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(
      input.name.trim(),
      input.niche?.trim() ?? "",
      input.targetCountry ?? "US",
      input.color ?? "#e11d48",
      input.description?.trim() ?? ""
    );

  const projects = listProjects();
  return (
    projects.find((p) => p.id === Number(res.lastInsertRowid)) ?? projects[0]
  );
}

export function deleteProject(id: number): void {
  const db = getDb();
  db.prepare("DELETE FROM projects WHERE id = ?").run(id);
}

export function listSavedItems(projectId?: number): SavedItemRecord[] {
  const db = getDb();
  const sql = projectId
    ? `SELECT s.*, p.name as project_name
       FROM saved_items s
       JOIN projects p ON p.id = s.project_id
       WHERE s.project_id = ?
       ORDER BY s.updated_at DESC, s.id DESC`
    : `SELECT s.*, p.name as project_name
       FROM saved_items s
       JOIN projects p ON p.id = s.project_id
       ORDER BY s.updated_at DESC, s.id DESC`;

  const rows = projectId ? db.prepare(sql).all(projectId) : db.prepare(sql).all();
  return rows.map((r) => ({
    id: Number(r.id),
    projectId: Number(r.project_id),
    projectName: String(r.project_name ?? ""),
    itemType: String(r.item_type) as "outlier_video" | "keyword",
    titleOrKeyword: String(r.title_or_keyword),
    videoId: r.video_id ? String(r.video_id) : null,
    channelId: r.channel_id ? String(r.channel_id) : null,
    channelTitle: r.channel_title ? String(r.channel_title) : null,
    thumbnailUrl: r.thumbnail_url ? String(r.thumbnail_url) : null,
    country: String(r.country) as CountryCode,
    outlierScore: r.outlier_score !== null ? Number(r.outlier_score) : null,
    seoScore: r.seo_score !== null ? Number(r.seo_score) : null,
    views: r.views !== null ? Number(r.views) : null,
    subscribers: r.subscribers !== null ? Number(r.subscribers) : null,
    vpd: r.vpd !== null ? Number(r.vpd) : null,
    estimatedRpm: r.estimated_rpm !== null ? Number(r.estimated_rpm) : null,
    durationSeconds:
      r.duration_seconds !== null ? Number(r.duration_seconds) : null,
    status: String(r.status) as KanbanStatus,
    notes: String(r.notes ?? ""),
    aiAnalysis: r.ai_analysis_json
      ? (JSON.parse(String(r.ai_analysis_json)) as AIStudioAnalysis)
      : null,
    metadata: r.metadata_json
      ? (JSON.parse(String(r.metadata_json)) as Record<string, unknown>)
      : null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export function saveItemToProject(input: {
  projectId: number;
  itemType: "outlier_video" | "keyword";
  titleOrKeyword: string;
  videoId?: string | null;
  channelId?: string | null;
  channelTitle?: string | null;
  thumbnailUrl?: string | null;
  country?: CountryCode;
  outlierScore?: number | null;
  seoScore?: number | null;
  views?: number | null;
  subscribers?: number | null;
  vpd?: number | null;
  estimatedRpm?: number | null;
  durationSeconds?: number | null;
  status?: KanbanStatus;
  notes?: string;
  aiAnalysis?: AIStudioAnalysis | null;
  metadata?: Record<string, unknown> | null;
}): SavedItemRecord {
  const db = getDb();
  const res = db
    .prepare(
      `INSERT INTO saved_items (
        project_id, item_type, title_or_keyword, video_id, channel_id,
        channel_title, thumbnail_url, country, outlier_score, seo_score,
        views, subscribers, vpd, estimated_rpm, duration_seconds, status,
        notes, ai_analysis_json, metadata_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      input.projectId,
      input.itemType,
      input.titleOrKeyword,
      input.videoId ?? null,
      input.channelId ?? null,
      input.channelTitle ?? null,
      input.thumbnailUrl ?? null,
      input.country ?? "US",
      input.outlierScore ?? null,
      input.seoScore ?? null,
      input.views ?? null,
      input.subscribers ?? null,
      input.vpd ?? null,
      input.estimatedRpm ?? null,
      input.durationSeconds ?? null,
      input.status ?? "idea",
      input.notes ?? "",
      input.aiAnalysis ? JSON.stringify(input.aiAnalysis) : null,
      input.metadata ? JSON.stringify(input.metadata) : null
    );

  const items = listSavedItems(input.projectId);
  return items.find((i) => i.id === Number(res.lastInsertRowid)) ?? items[0];
}

export function updateSavedItem(
  id: number,
  updates: {
    status?: KanbanStatus;
    notes?: string;
    projectId?: number;
    aiAnalysis?: AIStudioAnalysis | null;
  }
): void {
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM saved_items WHERE id = ?")
    .get(id);
  if (!existing) return;

  db.prepare(
    `UPDATE saved_items
     SET status = ?,
         notes = ?,
         project_id = ?,
         ai_analysis_json = ?,
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    updates.status ?? String(existing.status),
    updates.notes !== undefined ? updates.notes : String(existing.notes),
    updates.projectId ?? Number(existing.project_id),
    updates.aiAnalysis !== undefined
      ? updates.aiAnalysis
        ? JSON.stringify(updates.aiAnalysis)
        : null
      : existing.ai_analysis_json
        ? String(existing.ai_analysis_json)
        : null,
    id
  );
}

export function deleteSavedItem(id: number): void {
  const db = getDb();
  db.prepare("DELETE FROM saved_items WHERE id = ?").run(id);
}

// ==========================================
// CHANNEL WATCHLIST (0-1 QUOTA SCANNER)
// ==========================================

export function listWatchlistChannels(): WatchlistChannelRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM watchlist_channels ORDER BY id DESC")
    .all();

  return rows.map((r) => ({
    id: Number(r.id),
    channelId: String(r.channel_id),
    channelTitle: String(r.channel_title),
    thumbnailUrl: String(r.thumbnail_url ?? ""),
    country: String(r.country ?? "US") as CountryCode,
    niche: String(r.niche ?? ""),
    subscriberCount: Number(r.subscriber_count ?? 0),
    videoCount: Number(r.video_count ?? 0),
    channelPublishedAt: r.channel_published_at
      ? String(r.channel_published_at)
      : null,
    avgViews: Number(r.avg_views ?? 0),
    latestVideos: r.latest_videos_json
      ? (JSON.parse(String(r.latest_videos_json)) as WatchlistVideoItem[])
      : [],
    lastCheckedAt: r.last_checked_at ? String(r.last_checked_at) : null,
    notes: String(r.notes ?? ""),
    createdAt: String(r.created_at),
  }));
}

export function upsertWatchlistChannel(input: {
  channelId: string;
  channelTitle: string;
  thumbnailUrl?: string;
  country?: CountryCode;
  niche?: string;
  subscriberCount?: number;
  videoCount?: number;
  channelPublishedAt?: string | null;
  avgViews?: number;
  latestVideos?: WatchlistVideoItem[];
  notes?: string;
}): WatchlistChannelRecord {
  const db = getDb();
  db.prepare(
    `INSERT INTO watchlist_channels (
      channel_id, channel_title, thumbnail_url, country, niche,
      subscriber_count, video_count, channel_published_at, avg_views,
      latest_videos_json, last_checked_at, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?)
    ON CONFLICT(channel_id) DO UPDATE SET
      channel_title = excluded.channel_title,
      thumbnail_url = CASE WHEN excluded.thumbnail_url != '' THEN excluded.thumbnail_url ELSE watchlist_channels.thumbnail_url END,
      subscriber_count = CASE WHEN excluded.subscriber_count > 0 THEN excluded.subscriber_count ELSE watchlist_channels.subscriber_count END,
      video_count = CASE WHEN excluded.video_count > 0 THEN excluded.video_count ELSE watchlist_channels.video_count END,
      avg_views = CASE WHEN excluded.avg_views > 0 THEN excluded.avg_views ELSE watchlist_channels.avg_views END,
      latest_videos_json = CASE WHEN excluded.latest_videos_json != '[]' THEN excluded.latest_videos_json ELSE watchlist_channels.latest_videos_json END,
      last_checked_at = datetime('now')`
  ).run(
    input.channelId.trim(),
    input.channelTitle.trim(),
    input.thumbnailUrl ?? "",
    input.country ?? "US",
    input.niche ?? "",
    input.subscriberCount ?? 0,
    input.videoCount ?? 0,
    input.channelPublishedAt ?? null,
    input.avgViews ?? 0,
    JSON.stringify(input.latestVideos ?? []),
    input.notes ?? ""
  );

  const list = listWatchlistChannels();
  return (
    list.find((c) => c.channelId === input.channelId.trim()) ?? list[0]
  );
}

export function deleteWatchlistChannel(id: number): void {
  const db = getDb();
  db.prepare("DELETE FROM watchlist_channels WHERE id = ?").run(id);
}

// ==========================================
// PRESETS & SEARCH HISTORY
// ==========================================

export function listSavedPresets(): SavedPresetRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM saved_presets ORDER BY id DESC")
    .all();
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    module: String(r.module) as "outlier" | "keyword",
    filters: JSON.parse(String(r.filters_json)) as Record<string, unknown>,
    createdAt: String(r.created_at),
  }));
}

export function createSavedPreset(
  name: string,
  module: "outlier" | "keyword",
  filters: Record<string, unknown>
): SavedPresetRecord {
  const db = getDb();
  const res = db
    .prepare(
      "INSERT INTO saved_presets (name, module, filters_json) VALUES (?, ?, ?)"
    )
    .run(name.trim(), module, JSON.stringify(filters));
  const list = listSavedPresets();
  return list.find((p) => p.id === Number(res.lastInsertRowid)) ?? list[0];
}

export function deleteSavedPreset(id: number): void {
  const db = getDb();
  db.prepare("DELETE FROM saved_presets WHERE id = ?").run(id);
}

export function recordSearchHistory(
  module: string,
  query: string,
  country: string,
  filters: Record<string, unknown>,
  resultCount: number
): void {
  if (!query.trim()) return;
  const db = getDb();
  db.prepare(
    `INSERT INTO search_history (module, query, country, filters_json, result_count)
     VALUES (?, ?, ?, ?, ?)`
  ).run(module, query.trim(), country, JSON.stringify(filters), resultCount);

  // Keep latest 50 entries
  db.exec(
    `DELETE FROM search_history WHERE id NOT IN (
       SELECT id FROM search_history ORDER BY id DESC LIMIT 50
     )`
  );
}

export function listSearchHistory(): Array<{
  id: number;
  module: string;
  query: string;
  country: CountryCode;
  filters: Record<string, unknown>;
  resultCount: number;
  createdAt: string;
}> {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM search_history ORDER BY id DESC LIMIT 30")
    .all();
  return rows.map((r) => ({
    id: Number(r.id),
    module: String(r.module),
    query: String(r.query),
    country: String(r.country) as CountryCode,
    filters: JSON.parse(String(r.filters_json)) as Record<string, unknown>,
    resultCount: Number(r.result_count),
    createdAt: String(r.created_at),
  }));
}
