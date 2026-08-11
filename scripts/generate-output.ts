import { processDemoQueue } from "../src/lib/pipeline";

async function main() {
  const queue = await processDemoQueue({
    preferLiveGoogleDoc: false,
    checkDrivePublic: false,
    writeOutput: true,
  });

  for (const [index, result] of queue.entries()) {
    console.log(
      `[${index + 1}] ${result.outputFileName} — ${result.article.title} (${result.article.html.length} bytes, score ${result.qa.score})`,
    );
  }

  console.log(`Wrote ${queue.length} article HTML files under output/`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
