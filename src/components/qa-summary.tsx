import type { QaSummary } from "@/domain/validation";

export function QaSummaryCard({ qa }: { qa: QaSummary }) {
  const scoreColor =
    qa.score >= 80
      ? "text-emerald-700"
      : qa.score >= 60
        ? "text-amber-700"
        : "text-red-700";

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            QA overview
          </h2>
          <p className={`mt-1 text-3xl font-semibold tabular-nums ${scoreColor}`}>
            Article Quality: {qa.score} / 100
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <span className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-red-800">
            {qa.errorCount} blocking error{qa.errorCount === 1 ? "" : "s"}
          </span>
          <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-900">
            {qa.warningCount} warning{qa.warningCount === 1 ? "" : "s"}
          </span>
          <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-800">
            {qa.passCount} check{qa.passCount === 1 ? "" : "s"} passed
          </span>
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-500">
        Score = 100 − (errors × 15) − (warnings × 5), floored at 0.
      </p>
    </section>
  );
}
