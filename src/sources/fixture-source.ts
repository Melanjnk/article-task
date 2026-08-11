import { readFile } from "node:fs/promises";
import path from "node:path";
import type { RawArticleDocument } from "@/domain/article";
import type { ArticleSource } from "@/sources/article-source";

const FIXTURE_PATH = path.join(
  process.cwd(),
  "src/fixtures/leather-dog-collars.md",
);

export class FixtureArticleSource implements ArticleSource {
  constructor(
    private readonly filePath: string = FIXTURE_PATH,
    private readonly fallbackReason?: string,
  ) {}

  async fetch(): Promise<RawArticleDocument> {
    const content = await readFile(this.filePath, "utf8");
    return {
      source: "fixture",
      format: "markdown",
      content,
      fetchedAt: new Date().toISOString(),
      fallbackReason: this.fallbackReason,
    };
  }
}
