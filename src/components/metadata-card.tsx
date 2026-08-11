export function MetadataCard({
  metaTitle,
  metaDescription,
  title,
}: {
  metaTitle: string;
  metaDescription: string;
  title: string;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-semibold text-slate-800">Metadata</h2>
      <dl className="mt-3 space-y-3 text-sm">
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Meta Title
          </dt>
          <dd className="mt-1 text-slate-900">{metaTitle || "—"}</dd>
          <dd className="text-xs text-slate-500">
            {metaTitle.length} characters
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Meta Description
          </dt>
          <dd className="mt-1 text-slate-900">{metaDescription || "—"}</dd>
          <dd className="text-xs text-slate-500">
            {metaDescription.length} characters
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Article Title
          </dt>
          <dd className="mt-1 text-slate-900">{title || "—"}</dd>
        </div>
      </dl>
    </section>
  );
}
