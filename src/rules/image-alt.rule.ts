import type { ArticleRule, ValidationResult } from "@/domain/validation";

const ARTICLE_KEYWORDS = ["dog", "collar", "pet", "leather dog"];

function isWeakAlt(alt: string): boolean {
  const normalized = alt.trim().toLowerCase();
  if (!normalized) return true;

  const mentionsArticleTopic = ARTICLE_KEYWORDS.some((keyword) =>
    normalized.includes(keyword),
  );

  // Generic product-case wording is a known demo issue.
  const looksLikeCase =
    /\bcase\b/.test(normalized) || /\bcasing\b/.test(normalized);

  if (looksLikeCase && !mentionsArticleTopic) {
    return true;
  }

  if (!mentionsArticleTopic && normalized.split(/\s+/).length <= 3) {
    return true;
  }

  return false;
}

export const imageAltRule: ArticleRule = {
  id: "image-alt",
  check(article, config): ValidationResult[] {
    const results: ValidationResult[] = [];

    if (!config.images.requireAlt) {
      return [
        {
          ruleId: "image-alt",
          status: "pass",
          title: "Alt text",
          message: "Alt text requirement disabled for this client.",
        },
      ];
    }

    for (const image of article.images) {
      if (!image.alt.trim()) {
        results.push({
          ruleId: "image-alt",
          status: "error",
          title: "Missing alt text",
          message: `${image.label ?? "Image"} is missing alt text.`,
          location: image.label ?? image.url,
        });
        continue;
      }

      if (isWeakAlt(image.alt)) {
        results.push({
          ruleId: "image-alt",
          status: "warning",
          title: "Weak image alt text",
          message: `${image.label ?? "Image"} alt "${image.alt}" does not clearly describe a dog collar. Prefer descriptive alt text tied to the article topic.`,
          location: image.label ?? image.url,
        });
      } else {
        results.push({
          ruleId: "image-alt",
          status: "pass",
          title: "Alt text present",
          message: `${image.label ?? "Image"} has usable alt text: "${image.alt}".`,
          location: image.label,
        });
      }
    }

    if (results.length === 0) {
      results.push({
        ruleId: "image-alt",
        status: "pass",
        title: "Alt text",
        message: "No images to validate.",
      });
    }

    return results;
  },
};
