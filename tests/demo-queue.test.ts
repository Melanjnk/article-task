import { describe, expect, it } from "vitest";
import { listDemoArticles } from "@/config/demo-articles";
import { processArticle, processDemoQueue } from "@/lib/pipeline";
import { toRuleConfig, andarClient } from "@/config/andar-client";
import { headingStructureRule } from "@/rules/heading-structure.rule";
import { productLinksRule } from "@/rules/product-links.rule";
import { imageHostRule } from "@/rules/image-host.rule";
import { imageCountRule } from "@/rules/image-count.rule";
import { imageAltRule } from "@/rules/image-alt.rule";

const config = toRuleConfig(andarClient);

describe("demo article queue", () => {
  it("registers three fixtures", () => {
    expect(listDemoArticles()).toHaveLength(3);
  });

  it("processes all three articles with raw source content", async () => {
    const queue = await processDemoQueue({
      preferLiveGoogleDoc: false,
      checkDrivePublic: false,
    });
    expect(queue).toHaveLength(3);
    for (const item of queue) {
      expect(item.sourceContent.length).toBeGreaterThan(50);
      expect(item.article.html).toContain("<h1>");
      expect(item.wordpressFields.title.length).toBeGreaterThan(0);
      expect(item.previewHtml.length).toBeGreaterThan(0);
    }
  });

  it("detects multiple H1 on dog collars", async () => {
    const result = await processArticle({
      articleId: "leather-dog-collars",
      preferLiveGoogleDoc: false,
      checkDrivePublic: false,
      writeOutput: false,
    });
    const findings = headingStructureRule.check(result.article, config);
    expect(findings.some((r) => r.title === "Multiple H1 headings")).toBe(true);
    expect(result.article.images[0].url).toContain("drive.google.com");
    expect(result.article.images[0].previewUrl).toBe("/images/dog-collar.jpg");
  });

  it("detects product-link / image-count stress on wallets", async () => {
    const result = await processArticle({
      articleId: "leather-wallets",
      preferLiveGoogleDoc: false,
      checkDrivePublic: false,
      writeOutput: false,
    });
    expect(result.article.stats.productLinkCount).toBeLessThan(
      config.productLinks.min,
    );
    expect(result.article.stats.imageCount).toBeLessThan(config.images.min);

    const product = productLinksRule.check(result.article, config);
    const images = imageCountRule.check(result.article, config);
    expect(product.some((r) => r.status === "error")).toBe(true);
    expect(images.some((r) => r.status === "error")).toBe(true);
  });

  it("detects non-Drive hosts and missing alt on keychains", async () => {
    const result = await processArticle({
      articleId: "leather-keychains",
      preferLiveGoogleDoc: false,
      checkDrivePublic: false,
      writeOutput: false,
    });

    expect(result.article.images.some((img) => !img.isGoogleDrive)).toBe(true);
    expect(result.article.images.some((img) => !img.alt.trim())).toBe(true);

    const hosts = imageHostRule.check(result.article, config);
    const alts = imageAltRule.check(result.article, config);
    expect(
      hosts.some((r) => r.title === "Image not on Google Drive"),
    ).toBe(true);
    expect(alts.some((r) => r.status === "error")).toBe(true);
  });
});
