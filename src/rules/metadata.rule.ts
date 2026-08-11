import type { ArticleRule, ValidationResult } from "@/domain/validation";

export const metadataRule: ArticleRule = {
  id: "metadata",
  check(article, config): ValidationResult[] {
    const results: ValidationResult[] = [];

    if (!article.metaTitle.trim()) {
      results.push({
        ruleId: "metadata",
        status: "error",
        title: "Missing meta title",
        message: "Meta title is required for WordPress publishing.",
        location: "metaTitle",
      });
    } else {
      const len = article.metaTitle.length;
      if (len < config.metaTitle.minLength || len > config.metaTitle.maxLength) {
        results.push({
          ruleId: "metadata",
          status: "warning",
          title: "Meta title length",
          message: `Meta title is ${len} characters; recommended range is ${config.metaTitle.minLength}–${config.metaTitle.maxLength}.`,
          location: "metaTitle",
        });
      } else {
        results.push({
          ruleId: "metadata",
          status: "pass",
          title: "Meta title",
          message: `Meta title present (${len} chars).`,
          location: "metaTitle",
        });
      }
    }

    if (!article.metaDescription.trim()) {
      results.push({
        ruleId: "metadata",
        status: "error",
        title: "Missing meta description",
        message: "Meta description is required for WordPress publishing.",
        location: "metaDescription",
      });
    } else {
      const len = article.metaDescription.length;
      if (
        len < config.metaDescription.minLength ||
        len > config.metaDescription.maxLength
      ) {
        results.push({
          ruleId: "metadata",
          status: "warning",
          title: "Meta description length",
          message: `Meta description is ${len} characters; recommended range is ${config.metaDescription.minLength}–${config.metaDescription.maxLength}.`,
          location: "metaDescription",
        });
      } else {
        results.push({
          ruleId: "metadata",
          status: "pass",
          title: "Meta description",
          message: `Meta description present (${len} chars).`,
          location: "metaDescription",
        });
      }
    }

    if (!article.title.trim()) {
      results.push({
        ruleId: "metadata",
        status: "error",
        title: "Missing article title",
        message: "Article title (primary H1) is required.",
        location: "title",
      });
    } else {
      results.push({
        ruleId: "metadata",
        status: "pass",
        title: "Article title",
        message: `Article title present: "${article.title}".`,
        location: "title",
      });
    }

    return results;
  },
};
