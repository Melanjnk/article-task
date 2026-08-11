import type { ArticleRule } from "@/domain/validation";

export type { ArticleRule } from "@/domain/validation";

export function runRules(
  rules: ArticleRule[],
  article: import("@/domain/article").Article,
  config: import("@/domain/validation").RuleConfig,
): import("@/domain/validation").ValidationResult[] {
  return rules.flatMap((rule) => rule.check(article, config));
}
