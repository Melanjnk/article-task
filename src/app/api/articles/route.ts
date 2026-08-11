import { NextResponse } from "next/server";
import { listDemoArticles } from "@/config/demo-articles";
import { processDemoQueue } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeResults = searchParams.get("full") === "1";

  try {
    if (!includeResults) {
      return NextResponse.json({ articles: listDemoArticles() });
    }

    const results = await processDemoQueue({ checkDrivePublic: false });
    return NextResponse.json({
      articles: results.map((result) => ({
        id: result.articleId,
        title: result.meta.title,
        problemSummary: result.meta.problemSummary,
        score: result.qa.score,
        errorCount: result.qa.errorCount,
        warningCount: result.qa.warningCount,
        canPublish: result.qa.canPublish,
      })),
      results,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list articles";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
