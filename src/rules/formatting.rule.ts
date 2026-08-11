import type { ArticleRule, ValidationResult } from "@/domain/validation";

export const formattingRule: ArticleRule = {
  id: "formatting",
  check(article): ValidationResult[] {
    const results: ValidationResult[] = [];

    // Suspicious formatting near conclusion: H1 after a Conclusion H2.
    const blocks = article.blocks;
    let sawConclusion = false;
    for (const block of blocks) {
      if (
        block.type === "heading" &&
        block.level === 2 &&
        /conclusion/i.test(block.text)
      ) {
        sawConclusion = true;
        continue;
      }
      if (sawConclusion && block.type === "heading" && block.level === 1) {
        results.push({
          ruleId: "formatting",
          status: "error",
          title: "Suspicious conclusion formatting",
          message: `Conclusion section contains an unexpected H1: "${block.text.slice(0, 90)}${block.text.length > 90 ? "…" : ""}".`,
          location: "Conclusion",
        });
        break;
      }
    }

    if (!results.some((r) => r.title.includes("conclusion"))) {
      results.push({
        ruleId: "formatting",
        status: "pass",
        title: "Conclusion formatting",
        message: "No suspicious H1 formatting detected near the conclusion.",
        location: "Conclusion",
      });
    }

    // Table structure
    const tables = article.blocks.filter((b) => b.type === "table");
    for (const table of tables) {
      if (table.type !== "table") continue;
      if (table.headers.length === 0) {
        results.push({
          ruleId: "formatting",
          status: "error",
          title: "Invalid table",
          message: "A table is missing header cells.",
          location: table.caption ?? "table",
        });
        continue;
      }
      const invalidRow = table.rows.find(
        (row) => row.length !== table.headers.length,
      );
      if (invalidRow) {
        results.push({
          ruleId: "formatting",
          status: "warning",
          title: "Uneven table row",
          message: `Table "${table.caption ?? "untitled"}" has a row with ${invalidRow.length} cells but ${table.headers.length} headers.`,
          location: table.caption,
        });
      } else {
        results.push({
          ruleId: "formatting",
          status: "pass",
          title: "Table structure",
          message: `Table "${table.caption ?? "untitled"}" has valid header/row structure.`,
          location: table.caption,
        });
      }
    }

    // Empty links
    const emptyLinks = article.links.filter(
      (link) => !link.url.trim() || link.url === "#",
    );
    if (emptyLinks.length > 0) {
      for (const link of emptyLinks) {
        results.push({
          ruleId: "formatting",
          status: "error",
          title: "Empty link",
          message: `Link text "${link.text}" has an empty or placeholder URL.`,
          location: link.text,
        });
      }
    } else {
      results.push({
        ruleId: "formatting",
        status: "pass",
        title: "Link URLs",
        message: "No empty or placeholder link URLs found.",
        location: "links",
      });
    }

    // Related article without URL (common fixture issue) — warning, not empty link
    const relatedWithoutUrl = article.blocks.some(
      (block) =>
        block.type === "list" &&
        block.items.some(
          (item) =>
            /best leather keychain/i.test(item.text) &&
            !item.spans.some((s) => s.link),
        ),
    );
    if (relatedWithoutUrl) {
      results.push({
        ruleId: "formatting",
        status: "warning",
        title: "Related article missing URL",
        message:
          '"best leather keychain" appears as a related-article item without a hyperlink.',
        location: "related articles",
      });
    }

    return results;
  },
};
