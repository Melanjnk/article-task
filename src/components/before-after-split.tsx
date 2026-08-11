"use client";

export function BeforeAfterSplit({
  sourceContent,
  html,
  previewHtml,
}: {
  sourceContent: string;
  html: string;
  previewHtml?: string;
}) {
  const displayHtml = previewHtml ?? html;
  return (
    <section className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-800">Before</h2>
          <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Raw markdown
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Source fixture as received from writers / Google Docs export
        </p>
        <pre className="mt-3 max-h-[28rem] overflow-auto rounded-md border border-slate-200 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-100 whitespace-pre-wrap">
          {sourceContent}
        </pre>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-800">After</h2>
          <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Clean WordPress HTML
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Normalized semantic HTML — Drive URLs kept for publish; local previews
          used in this panel when mapped
        </p>
        <article
          className="article-preview mt-3 max-h-[28rem] overflow-auto rounded-md border border-slate-100 bg-slate-50 p-4"
          dangerouslySetInnerHTML={{ __html: displayHtml }}
        />
      </div>
    </section>
  );
}
