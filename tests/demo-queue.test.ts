import { describe, expect, it } from "vitest";
import { listDemoArticles } from "@/config/demo-articles";
import { processArticle, processDemoQueue } from "@/lib/pipeline";
import { toRuleConfig, andarClient } from "@/config/andar-client";
import { headingStructureRule } from "@/rules/heading-structure.rule";
import { productLinksRule } from "@/rules/product-links.rule";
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
      writeOutput: true,
    });
    expect(queue).toHaveLength(3);
    for (const item of queue) {
      expect(item.sourceContent.length).toBeGreaterThan(50);
      expect(item.article.html).toContain("<h1>");
      expect(item.wordpressFields.title.length).toBeGreaterThan(0);
      expect(item.previewHtml.length).toBeGreaterThan(0);
      expect(item.outputFileName).toMatch(/^article\d+\.html$/);
    }

    const { existsSync, readFileSync } = await import("node:fs");
    expect(existsSync("output/article1.html")).toBe(true);
    expect(existsSync("output/article2.html")).toBe(true);
    expect(existsSync("output/article3.html")).toBe(true);
    expect(existsSync("output/article.html")).toBe(true);
    expect(readFileSync("output/article1.html", "utf8")).toContain(
      "Best Leather Dog Collars",
    );
    expect(readFileSync("output/article2.html", "utf8")).toContain(
      "Best Leather Wallets",
    );
    expect(readFileSync("output/article3.html", "utf8")).toContain(
      "Best Leather Keychains",
    );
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

  it("detects missing and weak alt text on keychains", async () => {
    const result = await processArticle({
      articleId: "leather-keychains",
      preferLiveGoogleDoc: false,
      checkDrivePublic: false,
      writeOutput: false,
    });

    expect(result.article.images).toHaveLength(3);
    expect(result.article.images.every((img) => img.isLocalMedia)).toBe(true);
    expect(result.article.images[0].url).toBe("/images/leather-keychain.jpg");
    expect(result.article.images.some((img) => !img.alt.trim())).toBe(true);

    const alts = imageAltRule.check(result.article, config);
    expect(alts.some((r) => r.status === "error")).toBe(true);
    expect(alts.some((r) => r.status === "warning")).toBe(true);
  });
});
