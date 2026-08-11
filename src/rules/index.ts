import type { ArticleRule } from "@/domain/validation";
import { imageCountRule } from "@/rules/image-count.rule";
import { imageHostRule } from "@/rules/image-host.rule";
import { imageAltRule } from "@/rules/image-alt.rule";
import { productLinksRule } from "@/rules/product-links.rule";
import { metadataRule } from "@/rules/metadata.rule";
import { headingStructureRule } from "@/rules/heading-structure.rule";
import { formattingRule } from "@/rules/formatting.rule";

export const defaultRules: ArticleRule[] = [
  imageCountRule,
  imageHostRule,
  imageAltRule,
  productLinksRule,
  metadataRule,
  headingStructureRule,
  formattingRule,
];
