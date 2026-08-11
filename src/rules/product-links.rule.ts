import type { ArticleRule, ValidationResult } from "@/domain/validation";

export const productLinksRule: ArticleRule = {
  id: "product-links",
  check(article, config): ValidationResult[] {
    const productLinks = article.links.filter((l) => l.type === "product");
    const collectionLinks = article.links.filter((l) => l.type === "collection");
    const count = productLinks.length;
    const { min, max } = config.productLinks;
    const results: ValidationResult[] = [];

    if (count < min) {
      results.push({
        ruleId: "product-links",
        status: "error",
        title: "Too few product links",
        message: `Found ${count} product link(s); minimum is ${min}.`,
        location: "links",
      });
    } else if (count > max) {
      results.push({
        ruleId: "product-links",
        status: "error",
        title: "Too many product links",
        message: `Found ${count} product link(s); maximum is ${max}.`,
        location: "links",
      });
    } else {
      results.push({
        ruleId: "product-links",
        status: "pass",
        title: "Product link count",
        message: `Product link count ${count} is within ${min}–${max}.`,
        location: "links",
      });
    }

    results.push({
      ruleId: "product-links",
      status: "pass",
      title: "Collection links classified",
      message: `Classified ${collectionLinks.length} collection link(s) separately from product links.`,
      location: "links",
    });

    return results;
  },
};
