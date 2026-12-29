import {
  generateVideoStrategy,
  type StrategyRequestInput,
} from "@/lib/video-strategy";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as StrategyRequestInput;
    if (!body.query?.trim()) {
      return Response.json(
        { error: "Thiếu từ khóa hoặc kết quả đầu vào để gợi ý hướng làm video." },
        { status: 400 }
      );
    }

    const result = await generateVideoStrategy({
      query: body.query.trim(),
      country: body.country ?? "US",
      outliers: body.outliers,
      keywords: body.keywords,
      useAi: body.useAi ?? true,
      forceRefresh: body.forceRefresh ?? false,
    });

    return Response.json(result);
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Lỗi khi tạo gợi ý hướng làm video",
      },
      { status: 500 }
    );
  }
}
