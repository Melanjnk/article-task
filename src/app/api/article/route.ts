import { NextResponse } from "next/server";
import { processArticle } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const source = searchParams.get("source");
  const preferLiveGoogleDoc = source !== "fixture";
  const checkDrivePublic = searchParams.get("checkDrive") !== "0";

  try {
    const result = await processArticle({
      preferLiveGoogleDoc,
      checkDrivePublic,
      writeOutput: true,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to process article";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
