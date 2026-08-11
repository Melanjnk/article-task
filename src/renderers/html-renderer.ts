import type {
  Article,
  ArticleBlock,
  InlineSpan,
} from "@/domain/article";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderSpans(spans: InlineSpan[] | undefined, fallback: string): string {
  if (!spans || spans.length === 0) {
    return escapeHtml(fallback);
  }

  return spans
    .map((span) => {
      let html = escapeHtml(span.text);
      if (span.italic) html = `<em>${html}</em>`;
      if (span.bold) html = `<strong>${html}</strong>`;
      if (span.link) {
        html = `<a href="${escapeHtml(span.link.url)}">${html}</a>`;
      }
      return html;
    })
    .join("");
}

function renderBlock(block: ArticleBlock): string {
  switch (block.type) {
    case "heading": {
      const tag = `h${block.level}`;
      const inner = renderSpans(block.spans, block.text);
      return `<${tag}>${inner}</${tag}>`;
    }
    case "paragraph":
      return `<p>${renderSpans(block.spans, block.text)}</p>`;
    case "quote":
      return `<blockquote><p>${escapeHtml(block.text)}</p></blockquote>`;
    case "list": {
      const tag = block.ordered ? "ol" : "ul";
      const items = block.items
        .map((item) => `<li>${renderSpans(item.spans, item.text)}</li>`)
        .join("");
      return `<${tag}>${items}</${tag}>`;
    }
    case "table": {
      const caption = block.caption
        ? `<caption>${escapeHtml(block.caption)}</caption>`
        : "";
      const thead = `<thead><tr>${block.headers
        .map((h) => `<th>${escapeHtml(h)}</th>`)
        .join("")}</tr></thead>`;
      const tbody = `<tbody>${block.rows
        .map(
          (row) =>
            `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`,
        )
        .join("")}</tbody>`;
      return `<table>${caption}${thead}${tbody}</table>`;
    }
    case "image": {
      const alt = escapeHtml(block.alt || "");
      const src = escapeHtml(block.url);
      return `<figure><img src="${src}" alt="${alt}" />${
        block.label ? `<figcaption>${escapeHtml(block.label)}</figcaption>` : ""
      }</figure>`;
    }
    default:
      return "";
  }
}

/**
 * Converts a normalized Article into clean semantic HTML for WordPress.
 * Meta title / meta description are intentionally excluded from body HTML.
 */
export function renderArticleHtml(article: Article): string {
  const parts = article.blocks.map(renderBlock).filter(Boolean);
  return parts.join("\n");
}
