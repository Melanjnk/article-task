import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseArticleDocument } from "@/parsers/article-parser";
import { renderArticleHtml } from "@/renderers/html-renderer";
import type { RawArticleDocument } from "@/domain/article";

const fixture = readFileSync(
  path.join(process.cwd(), "src/fixtures/leather-dog-collars.md"),
  "utf8",
);

describe("html renderer", () => {
  const article = parseArticleDocument({
    source: "fixture",
    format: "markdown",
    content: fixture,
    fetchedAt: new Date().toISOString(),
  } satisfies RawArticleDocument);

  it("renders semantic headings, lists, tables, links, and images", () => {
    const html = renderArticleHtml(article);
    expect(html).toContain("<h1>");
    expect(html).toContain("<h2>");
    expect(html).toContain("<h3>");
    expect(html).toContain("<ul>");
    expect(html).toContain("<ol>");
    expect(html).toContain("<table>");
    expect(html).toContain("<thead>");
    expect(html).toContain("<tbody>");
    expect(html).toContain("<blockquote>");
    expect(html).toContain('<a href="https://www.andar.com/products/the-dog-collar">');
    expect(html).toContain('<img src="https://drive.google.com/file/d/');
    expect(html).toContain('alt="leather case"');
  });

  it("does not include Google Docs-specific markup or meta fields in body", () => {
    const html = renderArticleHtml(article);
    expect(html).not.toMatch(/docs-internal/i);
    expect(html).not.toContain("Meta Title");
    expect(html).not.toContain("Meta Description");
    expect(html).not.toContain("class=");
    expect(html).not.toContain("style=");
  });
});
