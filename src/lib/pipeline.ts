import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Article } from "@/domain/article";
import type { QaSummary } from "@/domain/validation";
import type { SemanticIssue } from "@/semantic/reviewer";
import { andarClient, toRuleConfig } from "@/config/andar-client";
import {
  DEFAULT_DEMO_ARTICLE_ID,
  getDemoArticle,
  listDemoArticles,
  type DemoArticleMeta,
} from "@/config/demo-articles";
import { previewUrlForImage } from "@/config/demo-image-previews";
import {
  enrichImagesWithPublicAccess,
  parseArticleDocument,
} from "@/parsers/article-parser";
import { checkGoogleDrivePublicAccess } from "@/lib/google-drive";
import { computeQaSummary } from "@/lib/qa-score";
import { runRules } from "@/rules/article-rule";
import { defaultRules } from "@/rules";
import { renderArticleHtml } from "@/renderers/html-renderer";
import { FixtureArticleSource } from "@/sources/fixture-source";
import { GoogleDocsArticleSource } from "@/sources/google-docs-source";
import { createSemanticReviewer } from "@/semantic/optional-llm-reviewer";

export interface ArticlePipelineResult {
  articleId: string;
  meta: DemoArticleMeta;
  sourceContent: string;
  /** Clean HTML with canonical image URLs (Drive / remote) for WordPress. */
  article: Article;
  /** Review-UI HTML that swaps Drive files for local demo previews when mapped. */
  previewHtml: string;
  /** Written output filename when writeOutput is enabled, e.g. article1.html */
  outputFileName?: string;
  qa: QaSummary;
  semanticIssues: SemanticIssue[];
  source: {
    type: "fixture" | "google-docs";
    fetchedAt: string;
    sourceUrl?: string;
    fallbackReason?: string;
  };
  client: {
    id: string;
    name: string;
    domain: string;
    cms: string;
  };
  wordpressFields: {
    metaTitle: string;
    metaDescription: string;
    title: string;
    html: string;
  };
}

function attachPreviewUrls(article: Article): Article {
  const images = article.images.map((image) => ({
    ...image,
    previewUrl: previewUrlForImage(image),
  }));

  return { ...article, images };
}

function renderPreviewHtml(article: Article): string {
  const previewArticle: Article = {
    ...article,
    blocks: article.blocks.map((block) => {
      if (block.type !== "image") return block;
      const matched = article.images.find(
        (img) => img.url === block.url && img.label === block.label,
      );
      const previewUrl = matched?.previewUrl ?? block.url;
      return { ...block, url: previewUrl };
    }),
  };
  return renderArticleHtml(previewArticle);
}

/** Stable output names: article1.html, article2.html, ... by demo catalog order. */
export function outputFileNameForArticleId(articleId: string): string {
  const index = listDemoArticles().findIndex(
    (article) => article.id === articleId,
  );
  if (index < 0) {
    return `article-${articleId}.html`;
  }
  return `article${index + 1}.html`;
}

async function writeArticleOutput(
  articleId: string,
  html: string,
): Promise<string> {
  const outputDir = path.join(process.cwd(), "output");
  await mkdir(outputDir, { recursive: true });
  const fileName = outputFileNameForArticleId(articleId);
  await writeFile(path.join(outputDir, fileName), html, "utf8");

  // Keep legacy article.html as a copy of article1 for challenge deliverables.
  if (fileName === "article1.html") {
    await writeFile(path.join(outputDir, "article.html"), html, "utf8");
  }

  return fileName;
}

export async function processArticle(options?: {
  articleId?: string;
  preferLiveGoogleDoc?: boolean;
  checkDrivePublic?: boolean;
  writeOutput?: boolean;
}): Promise<ArticlePipelineResult> {
  const articleId = options?.articleId ?? DEFAULT_DEMO_ARTICLE_ID;
  const demo = getDemoArticle(articleId);
  if (!demo) {
    throw new Error(`Unknown demo article id: ${articleId}`);
  }

  const preferLive =
    options?.preferLiveGoogleDoc ?? articleId === "leather-dog-collars";
  const checkDrive =
    options?.checkDrivePublic ?? articleId === "leather-dog-collars";
  const writeOutput = options?.writeOutput ?? false;

  const source = preferLive
    ? new GoogleDocsArticleSource(undefined, fetch, demo.fixturePath)
    : new FixtureArticleSource(demo.fixturePath);

  const raw = await source.fetch();
  let article = parseArticleDocument(raw, andarClient.domain);
  let sourceContent = raw.content;
  let sourceType = raw.source;
  let sourceUrl = raw.sourceUrl;
  let fallbackReason = raw.fallbackReason;

  if (
    preferLive &&
    (article.images.length === 0 || !article.metaTitle || !article.title)
  ) {
    const fixtureRaw = await new FixtureArticleSource(
      demo.fixturePath,
      "Live Google Docs parse incomplete; using fixture of the same document",
    ).fetch();
    article = parseArticleDocument(fixtureRaw, andarClient.domain);
    sourceContent = fixtureRaw.content;
    sourceType = "fixture";
    sourceUrl = raw.sourceUrl ?? sourceUrl;
    fallbackReason =
      raw.fallbackReason ??
      "Live Google Docs returned content but image/meta extraction was incomplete; fixture used for reliable QA";
  }

  if (checkDrive) {
    article = await enrichImagesWithPublicAccess(
      article,
      checkGoogleDrivePublicAccess,
    );
  }

  article = attachPreviewUrls(article);
  article.html = renderArticleHtml(article);
  const previewHtml = renderPreviewHtml(article);

  const config = toRuleConfig(andarClient);
  const results = runRules(defaultRules, article, config);
  const qa = computeQaSummary(results);

  const semanticReviewer = createSemanticReviewer();
  const semanticIssues = await semanticReviewer.review(article);

  let outputFileName: string | undefined;
  if (writeOutput) {
    outputFileName = await writeArticleOutput(articleId, article.html);
  }

  return {
    articleId: demo.id,
    meta: demo,
    sourceContent,
    article,
    previewHtml,
    outputFileName,
    qa,
    semanticIssues,
    source: {
      type: sourceType,
      fetchedAt: raw.fetchedAt,
      sourceUrl,
      fallbackReason,
    },
    client: {
      id: andarClient.id,
      name: andarClient.name,
      domain: andarClient.domain,
      cms: andarClient.cms,
    },
    wordpressFields: {
      metaTitle: article.metaTitle,
      metaDescription: article.metaDescription,
      title: article.title,
      html: article.html,
    },
  };
}

export async function processDemoQueue(options?: {
  preferLiveGoogleDoc?: boolean;
  checkDrivePublic?: boolean;
  writeOutput?: boolean;
}): Promise<ArticlePipelineResult[]> {
  const articles = listDemoArticles();
  const results: ArticlePipelineResult[] = [];
  const writeOutput = options?.writeOutput ?? true;

  for (const meta of articles) {
    results.push(
      await processArticle({
        articleId: meta.id,
        preferLiveGoogleDoc:
          options?.preferLiveGoogleDoc ?? meta.id === "leather-dog-collars",
        checkDrivePublic:
          options?.checkDrivePublic ?? meta.id === "leather-dog-collars",
        writeOutput,
      }),
    );
  }

  return results;
}
