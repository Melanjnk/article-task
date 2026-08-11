import type { RawArticleDocument } from "@/domain/article";
import type { ArticleSource } from "@/sources/article-source";
import { FixtureArticleSource } from "@/sources/fixture-source";

export const ANDAR_DOC_ID = "1s0fZsDcXJtiwrqUT1fVInS6q1yCZwVKkyCEGcxUiIYY";

function looksLikeArticleContent(content: string): boolean {
  const lower = content.toLowerCase();
  if (lower.includes("accounts.google.com") && lower.includes("sign in")) {
    return false;
  }
  const hasMeta =
    /meta title/i.test(content) || /meta description/i.test(content);
  const hasHeading =
    /best leather dog collars/i.test(content) || /<h1[\s>]/i.test(content);
  return content.length > 200 && (hasMeta || hasHeading);
}

export class GoogleDocsArticleSource implements ArticleSource {
  constructor(
    private readonly documentId: string = ANDAR_DOC_ID,
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly fixtureFallbackPath?: string,
  ) {}

  async fetch(): Promise<RawArticleDocument> {
    const attempts: Array<{ format: "html" | "txt"; url: string }> = [
      {
        format: "html",
        url: `https://docs.google.com/document/d/${this.documentId}/export?format=html`,
      },
      {
        format: "txt",
        url: `https://docs.google.com/document/d/${this.documentId}/export?format=txt`,
      },
    ];

    const failures: string[] = [];

    for (const attempt of attempts) {
      try {
        const response = await this.fetchImpl(attempt.url, {
          redirect: "follow",
          signal: AbortSignal.timeout(10000),
          headers: {
            "User-Agent": "ArticleQABot/1.0",
          },
        });

        if (!response.ok) {
          failures.push(`${attempt.format}: HTTP ${response.status}`);
          continue;
        }

        const content = await response.text();
        if (!looksLikeArticleContent(content)) {
          failures.push(`${attempt.format}: content did not look like the article`);
          continue;
        }

        // Prefer markdown-like / plain text when HTML lacks image placeholders.
        if (
          attempt.format === "html" &&
          !/IMAGE\s+\d+/i.test(content) &&
          !/Alt tag:/i.test(content)
        ) {
          failures.push(
            "html: export missing IMAGE placeholders; trying txt export",
          );
          continue;
        }

        return {
          source: "google-docs",
          format: attempt.format === "html" ? "html" : "markdown",
          content:
            attempt.format === "txt"
              ? normalizePlainTextExport(content)
              : content,
          fetchedAt: new Date().toISOString(),
          sourceUrl: attempt.url,
        };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unknown Google Docs error";
        failures.push(`${attempt.format}: ${message}`);
      }
    }

    return this.fallback(
      `Google Docs live fetch unavailable (${failures.join("; ")}); using fixture of the same document`,
    );
  }

  private async fallback(reason: string): Promise<RawArticleDocument> {
    const fixture = await new FixtureArticleSource(
      this.fixtureFallbackPath,
      reason,
    ).fetch();
    return fixture;
  }
}

/**
 * Google Docs plain-text export is close to the challenge markdown fixture.
 * Normalize a few export quirks so the markdown parser can reuse the same path.
 */
function normalizePlainTextExport(content: string): string {
  return content
    .replace(/\r\n/g, "\n")
    .replace(/\\!/g, "!")
    .replace(/\\-/g, "-");
}
