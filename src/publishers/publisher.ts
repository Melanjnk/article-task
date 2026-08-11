import type { PublishArticle, PublishResult } from "@/domain/publishing";

export interface Publisher {
  publish(article: PublishArticle): Promise<PublishResult>;
}
