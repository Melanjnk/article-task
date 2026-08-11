/**
 * Local demo previews for Drive-hosted article images.
 * Extracted/published HTML keeps the original Drive URLs;
 * the review UI uses these assets so images are visible offline.
 */
export const driveFilePreviewMap: Record<string, string> = {
  "1vl_da5-h_bccKoUrdlmC-KDkRWsazvjO": "/images/dog-collar.jpg",
  "16B8Rwecab8Ze2dgXzGqJ-DHVT8MXBKjr": "/images/dog-collar.jpg",
  "1WCLKwQMyyOrUjZc6JHXojsiarr7A20yb": "/images/dog-collar.jpg",
};

export function previewUrlForImage(input: {
  url: string;
  driveFileId?: string;
  isLocalMedia?: boolean;
}): string {
  if (input.isLocalMedia) {
    return input.url;
  }
  if (input.driveFileId && driveFilePreviewMap[input.driveFileId]) {
    return driveFilePreviewMap[input.driveFileId];
  }
  return input.url;
}
