import { processArticle } from "../src/lib/pipeline";

async function main() {
  const result = await processArticle({
    articleId: "leather-dog-collars",
    preferLiveGoogleDoc: false,
    checkDrivePublic: false,
    writeOutput: true,
  });

  console.log(`Wrote output/article.html (${result.article.html.length} bytes)`);
  console.log(`Title: ${result.article.title}`);
  console.log(`Images: ${result.article.images.length}`);
  console.log(
    `Image 1: ${result.article.images[0]?.url} alt="${result.article.images[0]?.alt}"`,
  );
  console.log(`Product links: ${result.article.stats.productLinkCount}`);
  console.log(`H1 count: ${result.article.stats.h1Count}`);
  console.log(`QA score: ${result.qa.score}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
