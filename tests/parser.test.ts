import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseArticleDocument } from "@/parsers/article-parser";
import {
  extractAllImagePlaceholders,
  parseImagePlaceholder,
} from "@/parsers/image-placeholder-parser";
import { extractGoogleDriveFileId } from "@/lib/google-drive";
import { classifyLink } from "@/lib/link-classifier";
import type { RawArticleDocument } from "@/domain/article";

const fixture = readFileSync(
  path.join(process.cwd(), "src/fixtures/leather-dog-collars.md"),
  "utf8",
);

function rawDoc(content = fixture): RawArticleDocument {
  return {
    source: "fixture",
    format: "markdown",
    content,
    fetchedAt: new Date().toISOString(),
  };
}

describe("article parser", () => {
  it("extracts meta title, meta description, and article title", () => {
    const article = parseArticleDocument(rawDoc());
    expect(article.metaTitle).toBe(
      "Best Leather Dog Collars: Pamper Your Pooch In Style!",
    );
    expect(article.metaDescription).toContain("best leather dog collars");
    expect(article.title).toBe("Best Leather Dog Collars");
  });

  it("extracts headings including the intentional second H1", () => {
    const article = parseArticleDocument(rawDoc());
    const headings = article.blocks.filter((b) => b.type === "heading");
    expect(article.stats.h1Count).toBe(2);
    expect(headings.some((h) => h.type === "heading" && h.level === 2)).toBe(
      true,
    );
    expect(headings.some((h) => h.type === "heading" && h.level === 3)).toBe(
      true,
    );
  });

  it("classifies product and collection links", () => {
    const article = parseArticleDocument(rawDoc());
    const products = article.links.filter((l) => l.type === "product");
    const collections = article.links.filter((l) => l.type === "collection");
    expect(products.length).toBeGreaterThanOrEqual(3);
    expect(
      products.every((l) => l.url.includes("/products/")),
    ).toBe(true);
    expect(collections.length).toBeGreaterThanOrEqual(1);
    expect(
      collections.every((l) => l.url.includes("/collections/")),
    ).toBe(true);
  });

  it("parses image placeholders, Drive IDs, and alt tags", () => {
    const article = parseArticleDocument(rawDoc());
    expect(article.images).toHaveLength(3);
    expect(article.images[0].alt).toBe("leather case");
    expect(article.images[1].alt).toBe("leather casing");
    expect(article.images[2].alt).toBe("modern leather case");
    expect(article.images.every((img) => img.isGoogleDrive)).toBe(true);
    expect(article.images[0].driveFileId).toBe(
      "1vl_da5-h_bccKoUrdlmC-KDkRWsazvjO",
    );
    expect(article.images[1].driveFileId).toBe(
      "16B8Rwecab8Ze2dgXzGqJ-DHVT8MXBKjr",
    );
    expect(article.images[2].driveFileId).toBe(
      "1WCLKwQMyyOrUjZc6JHXojsiarr7A20yb",
    );
  });
});

describe("image placeholder parser", () => {
  it("parses the IMAGE N convention with Drive URLs", () => {
    const line =
      '[**IMAGE 1**](https://drive.google.com/file/d/1vl_da5-h_bccKoUrdlmC-KDkRWsazvjO/view)**. Alt tag: “leather case”**';
    const parsed = parseImagePlaceholder(line);
    expect(parsed).not.toBeNull();
    expect(parsed?.label).toBe("IMAGE 1");
    expect(parsed?.alt).toBe("leather case");
    expect(extractGoogleDriveFileId(parsed!.url)).toBe(
      "1vl_da5-h_bccKoUrdlmC-KDkRWsazvjO",
    );
  });

  it("parses local media IMAGE placeholders", () => {
    const line =
      '[**IMAGE 1**](/images/leather-wallet.jpg)**. Alt tag: “wallet”**';
    const parsed = parseImagePlaceholder(line);
    expect(parsed?.url).toBe("/images/leather-wallet.jpg");
    expect(parsed?.alt).toBe("wallet");
  });

  it("extracts all placeholders from fixture", () => {
    expect(extractAllImagePlaceholders(fixture)).toHaveLength(3);
  });
});

describe("link classifier", () => {
  it("classifies Andar URLs", () => {
    expect(
      classifyLink("https://www.andar.com/products/the-dog-collar", "www.andar.com"),
    ).toBe("product");
    expect(
      classifyLink("https://www.andar.com/collections/the-cases", "www.andar.com"),
    ).toBe("collection");
    expect(classifyLink("https://www.andar.com/", "www.andar.com")).toBe(
      "homepage",
    );
    expect(classifyLink("https://example.com/x", "www.andar.com")).toBe(
      "external",
    );
  });
});
