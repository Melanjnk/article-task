import type { Article } from "@/domain/article";

export interface SemanticIssue {
  id: string;
  severity: "info" | "warning";
  category:
    | "alt-text"
    | "duplicate-content"
    | "wording"
    | "keyword-stuffing"
    | "seo-copy"
    | "meta-description"
    | "consistency"
    | "heading";
  title: string;
  message: string;
  location?: string;
}

export interface SemanticReviewer {
  review(article: Article): Promise<SemanticIssue[]>;
}
