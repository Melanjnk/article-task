import { NextResponse } from "next/server";
import { publishArticleSchema } from "@/domain/publishing";
import { MockWordPressPublisher } from "@/publishers/mock-wordpress.publisher";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = publishArticleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid publish payload",
          details: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const publisher = new MockWordPressPublisher();
    const result = await publisher.publish(parsed.data);

    return NextResponse.json(result, {
      status: result.success ? 200 : 422,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Publish failed";
    return NextResponse.json(
      { success: false, provider: "wordpress", status: "failed", message },
      { status: 500 },
    );
  }
}
