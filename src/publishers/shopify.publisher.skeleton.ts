import type { PublishArticle, PublishResult } from "@/domain/publishing";
import type { Publisher } from "@/publishers/publisher";

/**
 * Skeleton Shopify publisher — not wired into the demo publish path.
 * Demonstrates how a second CMS adapter would plug into the same interface.
 */
export class ShopifyPublisherSkeleton implements Publisher {
  async publish(_article: PublishArticle): Promise<PublishResult> {
    return {
      success: false,
      provider: "shopify",
      status: "failed",
      message:
        "Shopify publisher is a skeleton only. Implement Admin API article/blog creation to enable.",
    };
  }
}
