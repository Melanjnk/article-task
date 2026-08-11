export type LinkType =
  | "product"
  | "collection"
  | "internal"
  | "external"
  | "homepage"
  | "image";

export interface InlineLink {
  text: string;
  url: string;
  type: LinkType;
}

export interface InlineSpan {
  text: string;
  bold?: boolean;
  italic?: boolean;
  link?: InlineLink;
}

export interface HeadingBlock {
  type: "heading";
  level: 1 | 2 | 3 | 4;
  text: string;
  spans?: InlineSpan[];
}

export interface ParagraphBlock {
  type: "paragraph";
  text: string;
  spans: InlineSpan[];
}

export interface ListItem {
  text: string;
  spans: InlineSpan[];
}

export interface ListBlock {
  type: "list";
  ordered: boolean;
  items: ListItem[];
}

export interface TableBlock {
  type: "table";
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface ImageBlock {
  type: "image";
  label?: string;
  url: string;
  alt: string;
  driveFileId?: string;
  isGoogleDrive: boolean;
  isLocalMedia?: boolean;
}

export interface QuoteBlock {
  type: "quote";
  text: string;
  attribution?: string;
}

export type ArticleBlock =
  | HeadingBlock
  | ParagraphBlock
  | ListBlock
  | TableBlock
  | ImageBlock
  | QuoteBlock;

export interface ArticleLink {
  text: string;
  url: string;
  type: LinkType;
}

export interface ArticleImage {
  label?: string;
  url: string;
  driveFileId?: string;
  alt: string;
  isGoogleDrive: boolean;
  isLocalMedia?: boolean;
  /** Optional local/CMS preview for the review UI (Drive URL stays canonical). */
  previewUrl?: string;
  isPublic?: boolean | "unknown";
}

export interface ArticleStats {
  wordCount: number;
  imageCount: number;
  productLinkCount: number;
  collectionLinkCount: number;
  homepageLinkCount: number;
  externalLinkCount: number;
  linkCount: number;
  h1Count: number;
  h2Count: number;
  h3Count: number;
}

export interface Article {
  metaTitle: string;
  metaDescription: string;
  title: string;
  blocks: ArticleBlock[];
  links: ArticleLink[];
  images: ArticleImage[];
  stats: ArticleStats;
  html: string;
}

export interface RawArticleDocument {
  source: "fixture" | "google-docs";
  format: "markdown" | "html";
  content: string;
  fetchedAt: string;
  sourceUrl?: string;
  fallbackReason?: string;
}
