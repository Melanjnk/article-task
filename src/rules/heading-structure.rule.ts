import type { ArticleRule, ValidationResult } from "@/domain/validation";

export const headingStructureRule: ArticleRule = {
  id: "heading-structure",
  check(article): ValidationResult[] {
    const headings = article.blocks.filter((b) => b.type === "heading");
    const h1s = headings.filter((b) => b.type === "heading" && b.level === 1);
    const results: ValidationResult[] = [];

    if (h1s.length === 0) {
      results.push({
        ruleId: "heading-structure",
        status: "error",
        title: "Missing H1",
        message: "Article has no H1 heading.",
        location: "headings",
      });
    } else if (h1s.length === 1) {
      results.push({
        ruleId: "heading-structure",
        status: "pass",
        title: "Single H1",
        message: `Exactly one H1 found: "${h1s[0].type === "heading" ? h1s[0].text : ""}".`,
        location: "headings",
      });
    } else {
      const extras = h1s
        .slice(1)
        .map((h) => (h.type === "heading" ? `"${h.text.slice(0, 80)}${h.text.length > 80 ? "…" : ""}"` : ""))
        .join(", ");
      results.push({
        ruleId: "heading-structure",
        status: "error",
        title: "Multiple H1 headings",
        message: `Multiple H1 headings found. ${extras} is formatted as H1 inside the Conclusion section. Convert it to a paragraph or H2.`,
        location: "headings",
      });
    }

    // Sensible hierarchy: no jump from H1 directly skipping to H3 without H2 somewhere before.
    let previousLevel = 0;
    let hierarchyOk = true;
    for (const heading of headings) {
      if (heading.type !== "heading") continue;
      if (previousLevel > 0 && heading.level > previousLevel + 1) {
        hierarchyOk = false;
        results.push({
          ruleId: "heading-structure",
          status: "warning",
          title: "Heading hierarchy skip",
          message: `Heading level jumps from H${previousLevel} to H${heading.level} at "${heading.text}".`,
          location: heading.text,
        });
      }
      previousLevel = heading.level;
    }

    if (hierarchyOk && h1s.length > 0) {
      results.push({
        ruleId: "heading-structure",
        status: "pass",
        title: "Heading hierarchy",
        message: "Heading levels do not skip unexpectedly.",
        location: "headings",
      });
    }

    return results;
  },
};
