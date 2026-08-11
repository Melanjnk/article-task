const DRIVE_FILE_PATTERNS = [
  /drive\.google\.com\/file\/d\/([^/?#]+)/i,
  /drive\.google\.com\/open\?id=([^&]+)/i,
  /drive\.google\.com\/uc\?.*?id=([^&]+)/i,
];

export function isGoogleDriveUrl(url: string): boolean {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return (
      hostname === "drive.google.com" ||
      hostname.endsWith(".googleusercontent.com")
    );
  } catch {
    return /drive\.google\.com/i.test(url);
  }
}

export function extractGoogleDriveFileId(url: string): string | undefined {
  for (const pattern of DRIVE_FILE_PATTERNS) {
    const match = url.match(pattern);
    if (match?.[1]) {
      return match[1];
    }
  }
  return undefined;
}

export function toGoogleDriveViewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/view`;
}

/**
 * Best-effort unauthenticated check. Returns unknown when Google blocks
 * or the response is inconclusive.
 */
export async function checkGoogleDrivePublicAccess(
  url: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean | "unknown"> {
  if (!isGoogleDriveUrl(url)) {
    return false;
  }

  const fileId = extractGoogleDriveFileId(url);
  if (!fileId) {
    return "unknown";
  }

  const probeUrls = [
    `https://drive.google.com/uc?export=download&id=${fileId}`,
    `https://drive.google.com/file/d/${fileId}/view`,
  ];

  try {
    for (const probeUrl of probeUrls) {
      const response = await fetchImpl(probeUrl, {
        method: "GET",
        redirect: "follow",
        signal: AbortSignal.timeout(8000),
        headers: {
          "User-Agent": "ArticleQABot/1.0",
        },
      });

      const contentType = response.headers.get("content-type") ?? "";
      const finalUrl = response.url;

      if (
        response.ok &&
        (contentType.startsWith("image/") ||
          contentType.includes("octet-stream") ||
          finalUrl.includes("googleusercontent.com"))
      ) {
        return true;
      }

      if (response.status === 401 || response.status === 403) {
        return false;
      }

      const body = await response.text();
      const lower = body.toLowerCase();
      if (
        lower.includes("sign in") ||
        lower.includes("you need access") ||
        lower.includes("request access") ||
        lower.includes("accounts.google.com")
      ) {
        return false;
      }

      if (response.ok && lower.includes("drive.google.com")) {
        // HTML viewer shell — inconclusive without auth cookies.
        return "unknown";
      }
    }

    return "unknown";
  } catch {
    return "unknown";
  }
}
