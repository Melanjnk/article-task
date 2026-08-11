import type { RawArticleDocument } from "@/domain/article";

export interface ArticleSource {
  fetch(): Promise<RawArticleDocument>;
}
