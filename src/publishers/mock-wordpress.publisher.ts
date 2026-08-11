import type { PublishArticle, PublishResult } from "@/domain/publishing";
import type { Publisher } from "@/publishers/publisher";

export class MockWordPressPublisher implements Publisher {
  async publish(article: PublishArticle): Promise<PublishResult> {
    if (
      !article.metaTitle ||
      !article.metaDescription ||
      !article.title ||
      !article.html
    ) {
      return {
        success: false,
        provider: "wordpress",
        status: "failed",
        message: "Missing required WordPress fields",
      };
    }

    const articleId = `mock-${Date.now().toString(36)}`;

    return {
      success: true,
      provider: "wordpress",
      status: "queued",
      articleId,
      message: `Queued "${article.title}" for WordPress publish`,
    };
  }
}
