import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseArticleDocument } from "@/parsers/article-parser";
import { runRules } from "@/rules/article-rule";
import { defaultRules } from "@/rules";
import { toRuleConfig, andarClient } from "@/config/andar-client";
import type { Article, RawArticleDocument } from "@/domain/article";
import { imageCountRule } from "@/rules/image-count.rule";
import { imageAltRule } from "@/rules/image-alt.rule";
import { imageHostRule } from "@/rules/image-host.rule";
import { productLinksRule } from "@/rules/product-links.rule";
import { headingStructureRule } from "@/rules/heading-structure.rule";
import { metadataRule } from "@/rules/metadata.rule";

const fixture = readFileSync(
  path.join(process.cwd(), "src/fixtures/leather-dog-collars.md"),
  "utf8",
);

const config = toRuleConfig(andarClient);

function parseFixture(): Article {
  const raw: RawArticleDocument = {
    source: "fixture",
    format: "markdown",
    content: fixture,
    fetchedAt: new Date().toISOString(),
  };
  return parseArticleDocument(raw, andarClient.domain);
}

describe("QA rules", () => {
  it("accepts valid image count for the demo article", () => {
    const article = parseFixture();
    const results = imageCountRule.check(article, config);
    expect(results.some((r) => r.status === "pass")).toBe(true);
  });

  it("flags invalid image count", () => {
    const article = parseFixture();
    article.images = article.images.slice(0, 1);
    article.stats.imageCount = 1;
    const results = imageCountRule.check(article, config);
    expect(results.some((r) => r.status === "error")).toBe(true);
  });

  it("detects multiple H1 headings", () => {
    const article = parseFixture();
    const results = headingStructureRule.check(article, config);
    const multi = results.find((r) => r.title === "Multiple H1 headings");
    expect(multi?.status).toBe("error");
    expect(multi?.message).toContain("Conclusion");
  });

  it("enforces product link thresholds", () => {
    const article = parseFixture();
    const ok = productLinksRule.check(article, config);
    expect(ok.some((r) => r.title === "Product link count" && r.status === "pass")).toBe(
      true,
    );

    article.links = article.links.filter((l) => l.type !== "product").slice(0, 0);
    article.stats.productLinkCount = 0;
    const bad = productLinksRule.check(article, config);
    expect(bad.some((r) => r.status === "error")).toBe(true);
  });

  it("errors on missing alt and warns on weak alt", () => {
    const article = parseFixture();
    const weak = imageAltRule.check(article, config);
    expect(weak.filter((r) => r.status === "warning").length).toBeGreaterThan(0);

    article.images[0] = { ...article.images[0], alt: "" };
    const missing = imageAltRule.check(article, config);
    expect(missing.some((r) => r.status === "error" && r.title === "Missing alt text")).toBe(
      true,
    );
  });

  it("flags invalid image host", () => {
    const article = parseFixture();
    article.images[0] = {
      ...article.images[0],
      url: "https://cdn.example.com/collar.jpg",
      isGoogleDrive: false,
      isLocalMedia: false,
      driveFileId: undefined,
    };
    const results = imageHostRule.check(article, config);
    expect(
      results.some((r) => r.status === "error" && r.title === "Image not on Google Drive"),
    ).toBe(true);
  });

  it("validates metadata length rules", () => {
    const article = parseFixture();
    const ok = metadataRule.check(article, config);
    expect(ok.every((r) => r.status !== "error")).toBe(true);

    article.metaTitle = "Short";
    const warn = metadataRule.check(article, config);
    expect(warn.some((r) => r.title === "Meta title length")).toBe(true);

    article.metaTitle = "";
    const err = metadataRule.check(article, config);
    expect(err.some((r) => r.status === "error")).toBe(true);
  });

  it("runs the full rule set without throwing", () => {
    const article = parseFixture();
    const results = runRules(defaultRules, article, config);
    expect(results.length).toBeGreaterThan(5);
    expect(results.some((r) => r.status === "error")).toBe(true);
  });
});
