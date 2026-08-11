import path from "node:path";

export interface DemoArticleMeta {
  id: string;
  slug: string;
  title: string;
  fixturePath: string;
  problemSummary: string[];
}

const fixturesDir = path.join(process.cwd(), "src/fixtures");

export const demoArticles: DemoArticleMeta[] = [
  {
    id: "leather-dog-collars",
    slug: "leather-dog-collars",
    title: "Best Leather Dog Collars",
    fixturePath: path.join(fixturesDir, "leather-dog-collars.md"),
    problemSummary: [
      "Multiple H1 headings in Conclusion",
      "Weak image alt text",
    ],
  },
  {
    id: "leather-wallets",
    slug: "leather-wallets",
    title: "Best Leather Wallets for Everyday Carry",
    fixturePath: path.join(fixturesDir, "leather-wallets.md"),
    problemSummary: [
      "Too few product links",
      "Too few images",
      "Short / weak metadata",
    ],
  },
  {
    id: "leather-keychains",
    slug: "leather-keychains",
    title: "Best Leather Keychains",
    fixturePath: path.join(fixturesDir, "leather-keychains.md"),
    problemSummary: [
      "Broken external image hosts",
      "Missing / weak alt text",
    ],
  },
];

export const DEFAULT_DEMO_ARTICLE_ID = demoArticles[0].id;

export function getDemoArticle(id: string): DemoArticleMeta | undefined {
  return demoArticles.find((article) => article.id === id);
}

export function listDemoArticles(): DemoArticleMeta[] {
  return demoArticles;
}
