import type { ArticleStats } from "@/domain/article";

export function ArticleStatsCard({ stats }: { stats: ArticleStats }) {
  const items = [
    { label: "Word count", value: stats.wordCount },
    { label: "Images", value: stats.imageCount },
    { label: "Links", value: stats.linkCount },
    { label: "Product links", value: stats.productLinkCount },
    { label: "Collection links", value: stats.collectionLinkCount },
    { label: "Homepage links", value: stats.homepageLinkCount },
    { label: "External links", value: stats.externalLinkCount },
    { label: "H1", value: stats.h1Count },
    { label: "H2", value: stats.h2Count },
    { label: "H3", value: stats.h3Count },
  ];

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-semibold text-slate-800">Article stats</h2>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {items.map((item) => (
          <div
            key={item.label}
            className="rounded-md border border-slate-100 bg-slate-50 px-2.5 py-2"
          >
            <div className="text-xs text-slate-500">{item.label}</div>
            <div className="text-lg font-semibold tabular-nums text-slate-900">
              {item.value}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
