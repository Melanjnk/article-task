import { NextResponse } from "next/server";
import { processArticle } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") ?? undefined;
  const preferLive =
    searchParams.get("source") === "fixture"
      ? false
      : searchParams.get("source") === "google-docs"
        ? true
        : undefined;
  const checkDrivePublic =
    searchParams.get("checkDrive") === "0"
      ? false
      : searchParams.get("checkDrive") === "1"
        ? true
        : undefined;

  try {
    const result = await processArticle({
      articleId: id,
      preferLiveGoogleDoc: preferLive,
      checkDrivePublic,
      writeOutput: true,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to process article";
    const status = message.startsWith("Unknown demo article") ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
