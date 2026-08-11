import type {
  Article,
  ArticleBlock,
  ArticleImage,
  ArticleLink,
  ArticleStats,
  InlineSpan,
  ListItem,
  RawArticleDocument,
} from "@/domain/article";
import { classifyLink } from "@/lib/link-classifier";
import {
  extractGoogleDriveFileId,
  isGoogleDriveUrl,
} from "@/lib/google-drive";
import {
  isImagePlaceholderLine,
  isLocalMediaUrl,
  parseImagePlaceholder,
} from "@/parsers/image-placeholder-parser";
import { renderArticleHtml } from "@/renderers/html-renderer";
import * as cheerio from "cheerio";

const DEFAULT_DOMAIN = "www.andar.com";

function stripMarkdownDecorators(text: string): string {
  return text
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/[“”]/g, '"')
    .trim();
}

function parseInlineSpans(
  text: string,
  clientDomain: string,
): { text: string; spans: InlineSpan[]; links: ArticleLink[] } {
  const spans: InlineSpan[] = [];
  const links: ArticleLink[] = [];
  const linkRe = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let plain = "";

  while ((match = linkRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      const chunk = text.slice(lastIndex, match.index);
      spans.push(...parseEmphasisSpans(chunk));
      plain += stripMarkdownDecorators(chunk);
    }

    const linkText = stripMarkdownDecorators(match[1]);
    const url = match[2];
    const type = classifyLink(url, clientDomain);
    const link = { text: linkText, url, type };
    links.push(link);
    spans.push({ text: linkText, bold: match[1].includes("**"), link });
    plain += linkText;
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    const chunk = text.slice(lastIndex);
    spans.push(...parseEmphasisSpans(chunk));
    plain += stripMarkdownDecorators(chunk);
  }

  if (spans.length === 0) {
    spans.push({ text: stripMarkdownDecorators(text) });
    plain = stripMarkdownDecorators(text);
  }

  return { text: plain.trim(), spans, links };
}

function parseEmphasisSpans(text: string): InlineSpan[] {
  if (!text) return [];
  const spans: InlineSpan[] = [];
  const re = /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  let match: RegExpExecArray | null;

  while ((match = re.exec(text)) !== null) {
    if (match.index > last) {
      spans.push({ text: text.slice(last, match.index) });
    }
    const token = match[0];
    if (token.startsWith("***")) {
      spans.push({
        text: token.slice(3, -3),
        bold: true,
        italic: true,
      });
    } else if (token.startsWith("**")) {
      spans.push({ text: token.slice(2, -2), bold: true });
    } else {
      spans.push({ text: token.slice(1, -1), italic: true });
    }
    last = match.index + token.length;
  }

  if (last < text.length) {
    spans.push({ text: text.slice(last) });
  }

  return spans.length ? spans : [{ text }];
}

function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function computeStats(
  blocks: ArticleBlock[],
  links: ArticleLink[],
  images: ArticleImage[],
): ArticleStats {
  const headingText = blocks
    .filter((b) => b.type === "heading")
    .map((b) => (b.type === "heading" ? b.text : ""))
    .join(" ");

  const bodyText = blocks
    .map((block) => {
      switch (block.type) {
        case "heading":
        case "paragraph":
        case "quote":
          return block.text;
        case "list":
          return block.items.map((i) => i.text).join(" ");
        case "table":
          return [...block.headers, ...block.rows.flat()].join(" ");
        case "image":
          return block.alt;
        default:
          return "";
      }
    })
    .join(" ");

  return {
    wordCount: countWords(`${headingText} ${bodyText}`),
    imageCount: images.length,
    productLinkCount: links.filter((l) => l.type === "product").length,
    collectionLinkCount: links.filter((l) => l.type === "collection").length,
    homepageLinkCount: links.filter((l) => l.type === "homepage").length,
    externalLinkCount: links.filter((l) => l.type === "external").length,
    linkCount: links.filter((l) => l.type !== "image").length,
    h1Count: blocks.filter((b) => b.type === "heading" && b.level === 1).length,
    h2Count: blocks.filter((b) => b.type === "heading" && b.level === 2).length,
    h3Count: blocks.filter((b) => b.type === "heading" && b.level === 3).length,
  };
}

function parseMarkdownTable(
  lines: string[],
  startIndex: number,
): { block: ArticleBlock; nextIndex: number } | null {
  const headerLine = lines[startIndex];
  if (!headerLine?.includes("|")) return null;
  const separator = lines[startIndex + 1];
  if (!separator || !/^\|?\s*-+/.test(separator.replace(/\s/g, " "))) {
    if (!separator?.includes("---")) return null;
  }

  const splitRow = (row: string) =>
    row
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => stripMarkdownDecorators(cell.trim()));

  const headers = splitRow(headerLine);
  const rows: string[][] = [];
  let i = startIndex + 2;
  while (i < lines.length && lines[i].includes("|") && !lines[i].startsWith("#")) {
    if (/^\|?\s*-+/.test(lines[i].replace(/\s/g, " "))) {
      i += 1;
      continue;
    }
    rows.push(splitRow(lines[i]));
    i += 1;
  }

  return {
    block: {
      type: "table",
      headers,
      rows,
    },
    nextIndex: i,
  };
}

function parseMarkdownArticle(
  content: string,
  clientDomain: string,
): Omit<Article, "html"> {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ArticleBlock[] = [];
  const links: ArticleLink[] = [];
  const images: ArticleImage[] = [];

  let metaTitle = "";
  let metaDescription = "";
  let title = "";
  let tableCaption: string | undefined;
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i += 1;
      continue;
    }

    const metaTitleMatch = line.match(
      /^\*\*Meta Title:\*\*\s*(.+)$/i,
    );
    if (metaTitleMatch) {
      metaTitle = stripMarkdownDecorators(metaTitleMatch[1]);
      i += 1;
      continue;
    }

    const metaDescMatch = line.match(
      /^\*\*Meta Description:\*\*\s*(.+)$/i,
    );
    if (metaDescMatch) {
      metaDescription = stripMarkdownDecorators(metaDescMatch[1]);
      i += 1;
      continue;
    }

    if (/^\*\*Table:/i.test(line)) {
      tableCaption = stripMarkdownDecorators(line.replace(/^\*\*Table:\s*/i, ""));
      i += 1;
      continue;
    }

    if (isImagePlaceholderLine(line) || /IMAGE\s+\d+/i.test(line)) {
      const parsed = parseImagePlaceholder(line);
      if (parsed) {
        const driveFileId = extractGoogleDriveFileId(parsed.url);
        const image: ArticleImage = {
          label: parsed.label,
          url: parsed.url,
          driveFileId,
          alt: parsed.alt,
          isGoogleDrive: isGoogleDriveUrl(parsed.url),
          isLocalMedia: isLocalMediaUrl(parsed.url),
          isPublic: isLocalMediaUrl(parsed.url) ? true : "unknown",
        };
        images.push(image);
        blocks.push({
          type: "image",
          label: image.label,
          url: image.url,
          alt: image.alt,
          driveFileId: image.driveFileId,
          isGoogleDrive: image.isGoogleDrive,
          isLocalMedia: image.isLocalMedia,
        });
        links.push({
          text: parsed.label ?? "image",
          url: parsed.url,
          type: "image",
        });
      }
      i += 1;
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4;
      const inline = parseInlineSpans(headingMatch[2], clientDomain);
      links.push(...inline.links.filter((l) => l.type !== "image"));
      blocks.push({
        type: "heading",
        level,
        text: inline.text,
        spans: inline.spans,
      });
      if (level === 1 && !title) {
        title = inline.text;
      }
      i += 1;
      continue;
    }

    if (line.includes("|") && lines[i + 1]?.includes("---")) {
      const table = parseMarkdownTable(lines, i);
      if (table) {
        const block = table.block;
        if (block.type === "table" && tableCaption) {
          block.caption = tableCaption;
          tableCaption = undefined;
        }
        blocks.push(block);
        i = table.nextIndex;
        continue;
      }
    }

    if (/^[-*]\s+/.test(line)) {
      const items: ListItem[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^[-*]\s+/, "");
        const inline = parseInlineSpans(itemText, clientDomain);
        links.push(...inline.links);
        items.push({ text: inline.text, spans: inline.spans });
        i += 1;
      }
      blocks.push({ type: "list", ordered: false, items });
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: ListItem[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^\d+\.\s+/, "");
        const inline = parseInlineSpans(itemText, clientDomain);
        links.push(...inline.links);
        items.push({ text: inline.text, spans: inline.spans });
        i += 1;
      }
      blocks.push({ type: "list", ordered: true, items });
      continue;
    }

    if (/^\*\*\*.+\*\*\*$/.test(line) || /^>\s*/.test(line)) {
      const quoteText = stripMarkdownDecorators(
        line.replace(/^>\s*/, "").replace(/^\*\*\*/, "").replace(/\*\*\*$/, ""),
      ).replace(/^"|"$/g, "");
      blocks.push({ type: "quote", text: quoteText });
      i += 1;
      continue;
    }

    // Accumulate paragraph lines until blank.
    const paragraphLines: string[] = [line];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("#") &&
      !lines[i].trim().startsWith("|") &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !isImagePlaceholderLine(lines[i].trim()) &&
      !/^\*\*Meta /i.test(lines[i].trim()) &&
      !/^\*\*Table:/i.test(lines[i].trim())
    ) {
      paragraphLines.push(lines[i].trim());
      i += 1;
    }

    const paragraphRaw = paragraphLines.join(" ");
    const inline = parseInlineSpans(paragraphRaw, clientDomain);
    links.push(...inline.links.filter((l) => l.type !== "image"));
    blocks.push({
      type: "paragraph",
      text: inline.text,
      spans: inline.spans,
    });
  }

  const stats = computeStats(blocks, links, images);

  return {
    metaTitle,
    metaDescription,
    title: title || blocks.find((b) => b.type === "heading")?.text || "",
    blocks,
    links,
    images,
    stats,
  };
}

function normalizeText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function parseHtmlArticle(
  content: string,
  clientDomain: string,
): Omit<Article, "html"> {
  const $ = cheerio.load(content);
  $("style, script").remove();

  const blocks: ArticleBlock[] = [];
  const links: ArticleLink[] = [];
  const images: ArticleImage[] = [];
  let metaTitle = "";
  let metaDescription = "";
  let title = "";

  const bodyText = $("body").text();

  const metaTitleMatch = bodyText.match(/Meta Title:\s*(.+)/i);
  if (metaTitleMatch) {
    metaTitle = metaTitleMatch[1].split("\n")[0].trim();
  }
  const metaDescMatch = bodyText.match(/Meta Description:\s*(.+)/i);
  if (metaDescMatch) {
    metaDescription = metaDescMatch[1].split("\n")[0].trim();
  }

  $("a[href]").each((_, el) => {
    const node = $(el);
    const url = node.attr("href") ?? "";
    const text = normalizeText(node.text());
    if (!url) return;
    const type = classifyLink(url, clientDomain);
    if (type === "image" || /IMAGE\s+\d+/i.test(text)) {
      return;
    }
    links.push({ text, url, type });
  });

  $("h1, h2, h3, h4, p, ul, ol, table, blockquote").each((_, el) => {
    const node = $(el);
    const tag = (el as { tagName?: string }).tagName?.toLowerCase() ?? "";
    const text = normalizeText(node.text());

    if (!text) return;
    if (/^Meta Title:/i.test(text) || /^Meta Description:/i.test(text)) {
      return;
    }

    if (/IMAGE\s+\d+/i.test(text) && /Alt tag:/i.test(text)) {
      const placeholder = parseImagePlaceholder(text.replace(/\s+/g, " "));
      const href = node.find("a").attr("href");
      const altMatch = text.match(/Alt tag:\s*[“"']?([^”"']+)/i);
      if (href && altMatch) {
        const labelMatch = text.match(/IMAGE\s+(\d+)/i);
        const image: ArticleImage = {
          label: labelMatch ? `IMAGE ${labelMatch[1]}` : undefined,
          url: href,
          driveFileId: extractGoogleDriveFileId(href),
          alt: altMatch[1].trim(),
          isGoogleDrive: isGoogleDriveUrl(href),
          isLocalMedia: isLocalMediaUrl(href),
          isPublic: isLocalMediaUrl(href) ? true : "unknown",
        };
        images.push(image);
        blocks.push({
          type: "image",
          ...image,
        });
        return;
      }
      if (placeholder) {
        const image: ArticleImage = {
          label: placeholder.label,
          url: placeholder.url,
          driveFileId: extractGoogleDriveFileId(placeholder.url),
          alt: placeholder.alt,
          isGoogleDrive: isGoogleDriveUrl(placeholder.url),
          isLocalMedia: isLocalMediaUrl(placeholder.url),
          isPublic: isLocalMediaUrl(placeholder.url) ? true : "unknown",
        };
        images.push(image);
        blocks.push({ type: "image", ...image });
      }
      return;
    }

    if (tag.startsWith("h")) {
      const level = Number(tag.slice(1)) as 1 | 2 | 3 | 4;
      blocks.push({ type: "heading", level, text });
      if (level === 1 && !title) title = text;
      return;
    }

    if (tag === "ul" || tag === "ol") {
      const items: ListItem[] = [];
      node.children("li").each((__, li) => {
        const itemText = normalizeText($(li).text());
        items.push({
          text: itemText,
          spans: [{ text: itemText }],
        });
      });
      if (items.length) {
        blocks.push({ type: "list", ordered: tag === "ol", items });
      }
      return;
    }

    if (tag === "table") {
      const headers: string[] = [];
      node
        .find("tr")
        .first()
        .find("th, td")
        .each((__, cell) => {
          headers.push(normalizeText($(cell).text()));
        });
      const rows: string[][] = [];
      node
        .find("tr")
        .slice(1)
        .each((__, row) => {
          const cells: string[] = [];
          $(row)
            .find("td, th")
            .each((___, cell) => {
              cells.push(normalizeText($(cell).text()));
            });
          if (cells.length) rows.push(cells);
        });
      blocks.push({ type: "table", headers, rows });
      return;
    }

    if (tag === "blockquote") {
      blocks.push({ type: "quote", text });
      return;
    }

    if (tag === "p") {
      blocks.push({
        type: "paragraph",
        text,
        spans: [{ text }],
      });
    }
  });

  const stats = computeStats(blocks, links, images);
  return {
    metaTitle,
    metaDescription,
    title,
    blocks,
    links,
    images,
    stats,
  };
}

export function parseArticleDocument(
  document: RawArticleDocument,
  clientDomain: string = DEFAULT_DOMAIN,
): Article {
  let partial: Omit<Article, "html">;

  if (document.format === "markdown") {
    partial = parseMarkdownArticle(document.content, clientDomain);
  } else {
    partial = parseHtmlArticle(document.content, clientDomain);
    // If Google HTML parse is too weak, try converting visible text via fixture-like recovery.
    if (!partial.title || partial.blocks.length < 5) {
      // Keep whatever we got; sources already fall back to fixture markdown when export fails.
    }
  }

  const article: Article = {
    ...partial,
    html: "",
  };
  article.html = renderArticleHtml(article);
  return article;
}

export async function enrichImagesWithPublicAccess(
  article: Article,
  checkPublic: (
    url: string,
  ) => Promise<boolean | "unknown"> = async () => "unknown",
): Promise<Article> {
  const images = await Promise.all(
    article.images.map(async (image) => {
      if (!image.isGoogleDrive) {
        return { ...image, isPublic: false as const };
      }
      try {
        const isPublic = await checkPublic(image.url);
        return { ...image, isPublic };
      } catch {
        return { ...image, isPublic: "unknown" as const };
      }
    }),
  );

  const blocks = article.blocks.map((block) => {
    if (block.type !== "image") return block;
    const enriched = images.find(
      (img) => img.url === block.url && img.label === block.label,
    );
    return enriched
      ? {
          ...block,
        }
      : block;
  });

  return {
    ...article,
    images,
    blocks,
  };
}
