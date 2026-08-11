import { z } from "zod";

export interface PublishArticle {
  metaTitle: string;
  metaDescription: string;
  title: string;
  html: string;
}

export interface PublishResult {
  success: boolean;
  provider: "wordpress" | "shopify";
  status: "queued" | "published" | "failed";
  articleId?: string;
  message?: string;
}

export const publishArticleSchema = z.object({
  metaTitle: z.string().min(1),
  metaDescription: z.string().min(1),
  title: z.string().min(1),
  html: z.string().min(1),
});

export type PublishArticleInput = z.infer<typeof publishArticleSchema>;
