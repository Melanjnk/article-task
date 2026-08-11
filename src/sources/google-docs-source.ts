import type { RawArticleDocument } from "@/domain/article";
import type { ArticleSource } from "@/sources/article-source";
import { FixtureArticleSource } from "@/sources/fixture-source";

export const ANDAR_DOC_ID = "1s0fZsDcXJtiwrqUT1fVInS6q1yCZwVKkyCEGcxUiIYY";

export class GoogleDocsArticleSource implements ArticleSource {
  constructor(
    private readonly documentId: string = ANDAR_DOC_ID,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async fetch(): Promise<RawArticleDocument> {
    const exportUrl = `https://docs.google.com/document/d/${this.documentId}/export?format=html`;

    try {
      const response = await this.fetchImpl(exportUrl, {
        redirect: "follow",
        signal: AbortSignal.timeout(10000),
        headers: {
          "User-Agent": "ArticleQABot/1.0",
        },
      });

      if (!response.ok) {
        return this.fallback(
          `Google Docs export returned HTTP ${response.status}`,
        );
      }

      const content = await response.text();
      if (!content || content.length < 200) {
        return this.fallback("Google Docs export returned empty/short content");
      }

      // Login walls and permission pages are not article HTML.
      if (
        content.includes("accounts.google.com") &&
        content.toLowerCase().includes("sign in")
      ) {
        return this.fallback(
          "Google Docs requires authentication; using fixture fallback",
        );
      }

      return {
        source: "google-docs",
        format: "html",
        content,
        fetchedAt: new Date().toISOString(),
        sourceUrl: exportUrl,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown Google Docs error";
      return this.fallback(`Google Docs fetch failed: ${message}`);
    }
  }

  private async fallback(reason: string): Promise<RawArticleDocument> {
    const fixture = await new FixtureArticleSource(
      undefined,
      reason,
    ).fetch();
    return fixture;
  }
}
