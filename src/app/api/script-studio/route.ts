import { generateFullScriptAndStoryboard } from "@/lib/script-studio";
import type { ScriptStudioInput } from "@/lib/script-studio-shared";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ScriptStudioInput;
    if (!body.titleOrTopic?.trim()) {
      return Response.json(
        { error: "Thiếu chủ đề hoặc tiêu đề video để viết kịch bản." },
        { status: 400 }
      );
    }

    const pkg = await generateFullScriptAndStoryboard({
      ...body,
      titleOrTopic: body.titleOrTopic.trim(),
      country: body.country ?? "US",
    });

    return Response.json(pkg);
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Lỗi khi sinh kịch bản và danh sách prompt ảnh AI",
      },
      { status: 500 }
    );
  }
}
