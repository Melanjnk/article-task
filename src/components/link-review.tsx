import type { ArticleLink } from "@/domain/article";

const GROUPS: Array<{ type: ArticleLink["type"]; label: string }> = [
  { type: "product", label: "Product links" },
  { type: "collection", label: "Collection links" },
  { type: "homepage", label: "Homepage links" },
  { type: "internal", label: "Internal links" },
  { type: "external", label: "External links" },
];

export function LinkReview({ links }: { links: ArticleLink[] }) {
  const contentLinks = links.filter((l) => l.type !== "image");

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-semibold text-slate-800">Link analysis</h2>
      <div className="mt-3 space-y-4">
        {GROUPS.map((group) => {
          const items = contentLinks.filter((l) => l.type === group.type);
          return (
            <div key={group.type}>
              <h3 className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {group.label} ({items.length})
              </h3>
              {items.length === 0 ? (
                <p className="mt-1 text-sm text-slate-400">None</p>
              ) : (
                <ul className="mt-1 space-y-1">
                  {items.map((link, index) => (
                    <li
                      key={`${link.url}-${index}`}
                      className="rounded border border-slate-100 bg-slate-50 px-2 py-1.5 text-sm"
                    >
                      <span className="font-medium text-slate-800">
                        {link.text}
                      </span>
                      <br />
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="break-all text-xs text-sky-700 underline"
                      >
                        {link.url}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
