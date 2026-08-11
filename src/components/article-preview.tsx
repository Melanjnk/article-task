export function ArticlePreview({ html }: { html: string }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-semibold text-slate-800">Article preview</h2>
      <p className="mt-1 text-xs text-slate-500">
        Clean rendered HTML (no Google Docs markup)
      </p>
      <article
        className="article-preview mt-4 max-w-none border-t border-slate-100 pt-4"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </section>
  );
}
