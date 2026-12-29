import {
  addYouTubeApiKey,
  clearExpiredOrAllCache,
  createSavedPreset,
  deleteSavedPreset,
  deleteYouTubeApiKey,
  getAISettings,
  getCacheStats,
  listSavedPresets,
  listSearchHistory,
  listYouTubeApiKeys,
  resetYouTubeApiKeyStatus,
  updateAISettings,
} from "@/lib/db";
import { connection } from "next/server";

export async function GET() {
  await connection();
  return Response.json({
    youtubeKeys: listYouTubeApiKeys(),
    aiSettings: getAISettings(false),
    cacheStats: getCacheStats(),
    presets: listSavedPresets(),
    history: listSearchHistory(),
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action:
        | "add_youtube_key"
        | "reset_youtube_key"
        | "update_ai"
        | "save_preset"
        | "clear_cache";
      // youtube key
      label?: string;
      apiKey?: string;
      dailyLimit?: number;
      id?: number;
      // ai
      provider?: "gemini" | "openai" | "compatible";
      baseUrl?: string;
      model?: string;
      // preset
      name?: string;
      module?: "outlier" | "keyword";
      filters?: Record<string, unknown>;
    };

    if (body.action === "add_youtube_key") {
      if (!body.apiKey?.trim()) {
        return Response.json(
          { error: "Vui lòng nhập YouTube Data API v3 Key" },
          { status: 400 }
        );
      }
      addYouTubeApiKey(
        body.label ?? "YouTube Key",
        body.apiKey,
        body.dailyLimit ?? 10000
      );
    } else if (body.action === "reset_youtube_key" && body.id) {
      resetYouTubeApiKeyStatus(body.id);
    } else if (body.action === "update_ai") {
      updateAISettings({
        provider: body.provider ?? "gemini",
        apiKey: body.apiKey,
        baseUrl: body.baseUrl,
        model: body.model,
      });
    } else if (body.action === "save_preset") {
      if (!body.name?.trim()) {
        return Response.json(
          { error: "Vui lòng nhập tên Preset bộ lọc" },
          { status: 400 }
        );
      }
      createSavedPreset(
        body.name,
        body.module ?? "outlier",
        body.filters ?? {}
      );
    } else if (body.action === "clear_cache") {
      clearExpiredOrAllCache(true);
    }

    return Response.json({
      youtubeKeys: listYouTubeApiKeys(),
      aiSettings: getAISettings(false),
      cacheStats: getCacheStats(),
      presets: listSavedPresets(),
      history: listSearchHistory(),
    });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Lỗi lưu cài đặt" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const id = Number(searchParams.get("id"));

  if (id) {
    if (type === "preset") {
      deleteSavedPreset(id);
    } else {
      deleteYouTubeApiKey(id);
    }
  }

  return Response.json({
    youtubeKeys: listYouTubeApiKeys(),
    aiSettings: getAISettings(false),
    cacheStats: getCacheStats(),
    presets: listSavedPresets(),
    history: listSearchHistory(),
  });
}
