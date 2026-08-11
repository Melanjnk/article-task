import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { FixtureArticleSource } from "../src/sources/fixture-source";
import { parseArticleDocument } from "../src/parsers/article-parser";
import { andarClient } from "../src/config/andar-client";

async function main() {
  const raw = await new FixtureArticleSource().fetch();
  const article = parseArticleDocument(raw, andarClient.domain);
  const outputDir = path.join(process.cwd(), "output");
  mkdirSync(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, "article.html");
  writeFileSync(outputPath, article.html, "utf8");
  console.log(`Wrote ${outputPath} (${article.html.length} bytes)`);
  console.log(`Title: ${article.title}`);
  console.log(`Images: ${article.images.length}`);
  console.log(`Product links: ${article.stats.productLinkCount}`);
  console.log(`H1 count: ${article.stats.h1Count}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
