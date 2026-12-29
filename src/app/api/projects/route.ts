import {
  createProject,
  deleteProject,
  deleteSavedItem,
  listProjects,
  listSavedItems,
  saveItemToProject,
  updateSavedItem,
} from "@/lib/db";
import type { AIStudioAnalysis, CountryCode, KanbanStatus } from "@/lib/types";
import { connection } from "next/server";

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const projectIdParam = searchParams.get("projectId");
  const projectId = projectIdParam ? Number(projectIdParam) : undefined;

  return Response.json({
    projects: listProjects(),
    items: listSavedItems(projectId),
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action: "create_project" | "save_item";
      name?: string;
      niche?: string;
      targetCountry?: CountryCode;
      color?: string;
      description?: string;
      // save_item fields
      projectId?: number;
      itemType?: "outlier_video" | "keyword";
      titleOrKeyword?: string;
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
    };

    if (body.action === "create_project") {
      if (!body.name?.trim()) {
        return Response.json(
          { error: "Tên dự án / kênh không được để trống" },
          { status: 400 }
        );
      }
      const project = createProject({
        name: body.name,
        niche: body.niche,
        targetCountry: body.targetCountry,
        color: body.color,
        description: body.description,
      });
      return Response.json({ project, projects: listProjects() });
    }

    if (!body.projectId || !body.titleOrKeyword) {
      return Response.json(
        { error: "Thiếu thông tin projectId hoặc tiêu đề/từ khóa" },
        { status: 400 }
      );
    }

    const saved = saveItemToProject({
      projectId: body.projectId,
      itemType: body.itemType ?? "keyword",
      titleOrKeyword: body.titleOrKeyword,
      videoId: body.videoId,
      channelId: body.channelId,
      channelTitle: body.channelTitle,
      thumbnailUrl: body.thumbnailUrl,
      country: body.country,
      outlierScore: body.outlierScore,
      seoScore: body.seoScore,
      views: body.views,
      subscribers: body.subscribers,
      vpd: body.vpd,
      estimatedRpm: body.estimatedRpm,
      durationSeconds: body.durationSeconds,
      status: body.status ?? "idea",
      notes: body.notes ?? "",
      aiAnalysis: body.aiAnalysis ?? null,
      metadata: body.metadata ?? null,
    });

    return Response.json({
      saved,
      projects: listProjects(),
      items: listSavedItems(),
    });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Lỗi lưu dữ liệu dự án" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const body = (await request.json()) as {
    id: number;
    status?: KanbanStatus;
    notes?: string;
    projectId?: number;
    aiAnalysis?: AIStudioAnalysis | null;
  };

  if (!body.id) {
    return Response.json({ error: "Thiếu ID mục cần cập nhật" }, { status: 400 });
  }

  updateSavedItem(body.id, {
    status: body.status,
    notes: body.notes,
    projectId: body.projectId,
    aiAnalysis: body.aiAnalysis,
  });

  return Response.json({
    projects: listProjects(),
    items: listSavedItems(),
  });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const id = Number(searchParams.get("id"));

  if (!id) {
    return Response.json({ error: "Thiếu ID cần xóa" }, { status: 400 });
  }

  if (type === "project") {
    deleteProject(id);
  } else {
    deleteSavedItem(id);
  }

  return Response.json({
    projects: listProjects(),
    items: listSavedItems(),
  });
}
