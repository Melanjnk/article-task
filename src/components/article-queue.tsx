"use client";

import type { ArticlePipelineResult } from "@/lib/pipeline";

function queueStatus(item: ArticlePipelineResult): {
  label: "Blocked" | "Needs review" | "Ready";
  className: string;
} {
  if (item.qa.errorCount > 0) {
    return {
      label: "Blocked",
      className: "border-red-200 bg-red-50 text-red-700",
    };
  }
  if (item.qa.warningCount > 0) {
    return {
      label: "Needs review",
      className: "border-amber-200 bg-amber-50 text-amber-800",
    };
  }
  return {
    label: "Ready",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  };
}

export function ArticleQueue({
  queue,
  selectedId,
  onSelect,
}: {
  queue: ArticlePipelineResult[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">Article queue</h2>
          <p className="mt-1 text-xs text-slate-500">
            {queue.length} demo fixtures · same pipeline scales to batch later
          </p>
        </div>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        {queue.map((item, index) => {
          const status = queueStatus(item);
          const selected = item.articleId === selectedId;
          return (
            <button
              key={item.articleId}
              type="button"
              onClick={() => onSelect(item.articleId)}
              className={`rounded-lg border p-3 text-left transition ${
                selected
                  ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                  : "border-slate-200 bg-slate-50 text-slate-900 hover:border-slate-400"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-medium uppercase tracking-wide ${
                    selected ? "text-slate-300" : "text-slate-500"
                  }`}
                >
                  Article {index + 1}
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold ${
                    selected
                      ? "border-white/20 bg-white/10 text-white"
                      : status.className
                  }`}
                >
                  {status.label}
                </span>
              </div>
              <div className="mt-2 text-sm font-semibold leading-snug">
                {item.meta.title}
              </div>
              <div
                className={`mt-2 text-xs tabular-nums ${
                  selected ? "text-slate-300" : "text-slate-600"
                }`}
              >
                Score {item.qa.score}/100 · {item.qa.errorCount} err ·{" "}
                {item.qa.warningCount} warn
              </div>
              <ul
                className={`mt-2 space-y-0.5 text-[11px] ${
                  selected ? "text-slate-300" : "text-slate-500"
                }`}
              >
                {item.meta.problemSummary.map((problem) => (
                  <li key={problem}>• {problem}</li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>
    </section>
  );
}
