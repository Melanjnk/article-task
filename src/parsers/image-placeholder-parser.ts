export interface ParsedImagePlaceholder {
  label?: string;
  url: string;
  alt: string;
  raw: string;
}

const IMAGE_PLACEHOLDER_RE =
  /\[\*\*?IMAGE\s+(\d+)\*\*?\]\(((?:https?:\/\/|\/)[^)]+)\)\*\*\.\s*Alt tag:\s*[“"]([^”"]*)[”"]\*\*/gi;

const IMAGE_PLACEHOLDER_LOOSE_RE =
  /\[(?:\*\*)?IMAGE\s+(\d+)(?:\*\*)?\]\(((?:https?:\/\/|\/)[^)]+)\)[^*]*Alt tag:\s*[“"']([^”"']*)[”"']/gi;

/**
 * Parses conventions like:
 * [**IMAGE 1**](https://drive.google.com/...). Alt tag: “leather case”
 * [**IMAGE 1**](/images/dog-collar.jpg). Alt tag: “leather dog collar”
 */
export function parseImagePlaceholder(
  text: string,
): ParsedImagePlaceholder | null {
  IMAGE_PLACEHOLDER_RE.lastIndex = 0;
  let match = IMAGE_PLACEHOLDER_RE.exec(text);
  if (!match) {
    IMAGE_PLACEHOLDER_LOOSE_RE.lastIndex = 0;
    match = IMAGE_PLACEHOLDER_LOOSE_RE.exec(text);
  }
  if (!match) {
    return null;
  }

  return {
    label: `IMAGE ${match[1]}`,
    url: match[2],
    alt: match[3].trim(),
    raw: match[0],
  };
}

export function extractAllImagePlaceholders(
  content: string,
): ParsedImagePlaceholder[] {
  const results: ParsedImagePlaceholder[] = [];
  const seen = new Set<string>();

  for (const re of [IMAGE_PLACEHOLDER_RE, IMAGE_PLACEHOLDER_LOOSE_RE]) {
    re.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = re.exec(content)) !== null) {
      const key = `${match[1]}|${match[2]}|${match[3]}`;
      if (seen.has(key)) continue;
      seen.add(key);
      results.push({
        label: `IMAGE ${match[1]}`,
        url: match[2],
        alt: match[3].trim(),
        raw: match[0],
      });
    }
  }

  return results;
}

export function isImagePlaceholderLine(text: string): boolean {
  return /IMAGE\s+\d+/i.test(text) && /Alt tag:/i.test(text);
}

export function isLocalMediaUrl(url: string): boolean {
  return url.startsWith("/images/") || url.startsWith("/public/images/");
}
