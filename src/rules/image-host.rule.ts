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
    const allowLocal = config.images.allowLocalMedia;

    const invalidHost = article.images.filter((img) => {
      if (img.isGoogleDrive) return false;
      if (allowLocal && img.isLocalMedia) return false;
      return true;
    });

    const localImages = article.images.filter((img) => img.isLocalMedia);
    const driveImages = article.images.filter((img) => img.isGoogleDrive);

    if (invalidHost.length === 0 && article.images.length > 0) {
      if (driveImages.length === article.images.length) {
        results.push({
          ruleId: "image-host",
          status: "pass",
          title: "Images use Google Drive",
          message: "All images reference Google Drive URLs.",
          location: "images",
        });
      } else if (localImages.length > 0) {
        results.push({
          ruleId: "image-host",
          status: "pass",
          title: "Image hosts accepted",
          message: `Accepted ${driveImages.length} Google Drive and ${localImages.length} local CMS media image(s).`,
          location: "images",
        });
      }
    }

    for (const image of invalidHost) {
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
        if (image.isLocalMedia) {
          results.push({
            ruleId: "image-host",
            status: "pass",
            title: "Local media public",
            message: `${image.label ?? "Image"} is served from local CMS media and is publicly reachable in the demo.`,
            location: image.label,
          });
          continue;
        }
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
