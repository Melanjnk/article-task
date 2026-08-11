import { describe, expect, it } from "vitest";
import { MockWordPressPublisher } from "@/publishers/mock-wordpress.publisher";
import { publishArticleSchema } from "@/domain/publishing";

describe("publisher", () => {
  it("requires WordPress fields via Zod schema", () => {
    const invalid = publishArticleSchema.safeParse({
      metaTitle: "",
      metaDescription: "desc",
      title: "title",
      html: "<p>x</p>",
    });
    expect(invalid.success).toBe(false);

    const valid = publishArticleSchema.safeParse({
      metaTitle: "Best Leather Dog Collars: Pamper Your Pooch In Style!",
      metaDescription:
        "Discover the best leather dog collars and elevate your pet's style with premium quality and comfort by choosing ‘The Dog Collar’ from Andar now!",
      title: "Best Leather Dog Collars",
      html: "<h1>Best Leather Dog Collars</h1>",
    });
    expect(valid.success).toBe(true);
  });

  it("returns a mocked WordPress publish response", async () => {
    const publisher = new MockWordPressPublisher();
    const result = await publisher.publish({
      metaTitle: "Title",
      metaDescription: "Description",
      title: "Article",
      html: "<p>Body</p>",
    });

    expect(result.success).toBe(true);
    expect(result.provider).toBe("wordpress");
    expect(result.status).toBe("queued");
    expect(result.articleId).toMatch(/^mock-/);
  });
});
