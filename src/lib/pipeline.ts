import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Article } from "@/domain/article";
import type { QaSummary } from "@/domain/validation";
import type { SemanticIssue } from "@/semantic/reviewer";
import { andarClient, toRuleConfig } from "@/config/andar-client";
import {
  enrichImagesWithPublicAccess,
  parseArticleDocument,
} from "@/parsers/article-parser";
import { checkGoogleDrivePublicAccess } from "@/lib/google-drive";
import { computeQaSummary } from "@/lib/qa-score";
import { runRules } from "@/rules/article-rule";
import { defaultRules } from "@/rules";
import { FixtureArticleSource } from "@/sources/fixture-source";
import { GoogleDocsArticleSource } from "@/sources/google-docs-source";
import { createSemanticReviewer } from "@/semantic/optional-llm-reviewer";

export interface ArticlePipelineResult {
  article: Article;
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

export async function processArticle(options?: {
  preferLiveGoogleDoc?: boolean;
  checkDrivePublic?: boolean;
  writeOutput?: boolean;
}): Promise<ArticlePipelineResult> {
  const preferLive = options?.preferLiveGoogleDoc ?? true;
  const checkDrive = options?.checkDrivePublic ?? true;
  const writeOutput = options?.writeOutput ?? true;

  const source = preferLive
    ? new GoogleDocsArticleSource()
    : new FixtureArticleSource();

  const raw = await source.fetch();
  let article = parseArticleDocument(raw, andarClient.domain);

  if (checkDrive) {
    article = await enrichImagesWithPublicAccess(
      article,
      checkGoogleDrivePublicAccess,
    );
  }

  const config = toRuleConfig(andarClient);
  const results = runRules(defaultRules, article, config);
  const qa = computeQaSummary(results);

  const semanticReviewer = createSemanticReviewer();
  const semanticIssues = await semanticReviewer.review(article);

  if (writeOutput) {
    const outputDir = path.join(process.cwd(), "output");
    await mkdir(outputDir, { recursive: true });
    await writeFile(path.join(outputDir, "article.html"), article.html, "utf8");
  }

  return {
    article,
    qa,
    semanticIssues,
    source: {
      type: raw.source,
      fetchedAt: raw.fetchedAt,
      sourceUrl: raw.sourceUrl,
      fallbackReason: raw.fallbackReason,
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
