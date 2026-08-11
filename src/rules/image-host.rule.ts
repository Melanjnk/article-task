import type { ArticleRule, ValidationResult } from "@/domain/validation";

export const imageHostRule: ArticleRule = {
  id: "image-host",
  check(article, config): ValidationResult[] {
    if (!config.images.requireGoogleDrive) {
      return [
        {
          ruleId: "image-host",
          status: "pass",
          title: "Image host",
          message: "Google Drive host requirement is disabled for this client.",
        },
      ];
    }

    const results: ValidationResult[] = [];
    const nonDrive = article.images.filter((img) => !img.isGoogleDrive);

    if (nonDrive.length === 0 && article.images.length > 0) {
      results.push({
        ruleId: "image-host",
        status: "pass",
        title: "Images use Google Drive",
        message: "All images reference Google Drive URLs.",
        location: "images",
      });
    }

    for (const image of nonDrive) {
      results.push({
        ruleId: "image-host",
        status: "error",
        title: "Image not on Google Drive",
        message: `${image.label ?? "Image"} uses a non-Drive URL: ${image.url}`,
        location: image.label ?? image.url,
      });
    }

    if (config.images.requirePublic) {
      for (const image of article.images) {
        if (!image.isGoogleDrive) continue;
        if (image.isPublic === true) {
          results.push({
            ruleId: "image-host",
            status: "pass",
            title: "Drive file public",
            message: `${image.label ?? "Image"} appears publicly accessible.`,
            location: image.label,
          });
        } else if (image.isPublic === false) {
          results.push({
            ruleId: "image-host",
            status: "error",
            title: "Drive file not public",
            message: `${image.label ?? "Image"} does not appear publicly accessible. Publishing may break the image.`,
            location: image.label,
          });
        } else {
          results.push({
            ruleId: "image-host",
            status: "warning",
            title: "Drive public access unknown",
            message: `Could not verify public access for ${image.label ?? "image"} (${image.driveFileId ?? image.url}).`,
            location: image.label,
          });
        }
      }
    }

    if (results.length === 0) {
      results.push({
        ruleId: "image-host",
        status: "pass",
        title: "Image host",
        message: "No images to validate.",
      });
    }

    return results;
  },
};
