import type { ArticleRule, ValidationResult } from "@/domain/validation";

export const imageCountRule: ArticleRule = {
  id: "image-count",
  check(article, config): ValidationResult[] {
    const count = article.images.length;
    const { min, max } = config.images;

    if (count < min) {
      return [
        {
          ruleId: "image-count",
          status: "error",
          title: "Too few images",
          message: `Article has ${count} image(s); minimum required is ${min}.`,
          location: "images",
        },
      ];
    }

    if (count > max) {
      return [
        {
          ruleId: "image-count",
          status: "error",
          title: "Too many images",
          message: `Article has ${count} image(s); maximum allowed is ${max}.`,
          location: "images",
        },
      ];
    }

    return [
      {
        ruleId: "image-count",
        status: "pass",
        title: "Image count",
        message: `Image count ${count} is within ${min}–${max}.`,
        location: "images",
      },
    ];
  },
};
