"use client";

import { useEffect, useMemo, useState } from "react";
import type { ArticlePipelineResult } from "@/lib/pipeline";

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50] as const;
type PageSize = (typeof PAGE_SIZE_OPTIONS)[number];
type ViewMode = "cards" | "table";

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
  const [pageSize, setPageSize] = useState<PageSize>(5);
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>("cards");

  const totalPages = Math.max(1, Math.ceil(queue.length / pageSize));

  useEffect(() => {
    setPage((current) => Math.min(current, totalPages));
  }, [totalPages, pageSize]);

  useEffect(() => {
    const selectedIndex = queue.findIndex((item) => item.articleId === selectedId);
    if (selectedIndex < 0) return;
    const selectedPage = Math.floor(selectedIndex / pageSize) + 1;
    setPage(selectedPage);
  }, [selectedId, pageSize, queue]);

  const pageItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return queue.slice(start, start + pageSize).map((item, offset) => ({
      item,
      absoluteIndex: start + offset,
    }));
  }, [queue, page, pageSize]);

  const rangeStart = queue.length === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, queue.length);

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">Article queue</h2>
          <p className="mt-1 text-xs text-slate-500">
            {queue.length} article{queue.length === 1 ? "" : "s"} · showing{" "}
            {rangeStart}–{rangeEnd}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className={`rounded px-2.5 py-1.5 text-xs font-medium ${
                viewMode === "cards"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`rounded px-2.5 py-1.5 text-xs font-medium ${
                viewMode === "table"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Table
            </button>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <span className="font-medium uppercase tracking-wide text-slate-500">
              Per page
            </span>
            <select
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value) as PageSize);
                setPage(1);
              }}
              className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {viewMode === "cards" ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {pageItems.map(({ item, absoluteIndex }) => {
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
                    Article {absoluteIndex + 1}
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
      ) : (
        <div className="mt-3 overflow-x-auto rounded-md border border-slate-200">
          <table className="min-w-full border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-3 py-2 font-medium">#</th>
                <th className="whitespace-nowrap px-3 py-2 font-medium">Title</th>
                <th className="whitespace-nowrap px-3 py-2 font-medium">Status</th>
                <th className="whitespace-nowrap px-3 py-2 font-medium">Score</th>
                <th className="whitespace-nowrap px-3 py-2 font-medium">Errors</th>
                <th className="whitespace-nowrap px-3 py-2 font-medium">Warnings</th>
                <th className="min-w-[14rem] px-3 py-2 font-medium">Issues</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map(({ item, absoluteIndex }) => {
                const status = queueStatus(item);
                const selected = item.articleId === selectedId;
                return (
                  <tr
                    key={item.articleId}
                    onClick={() => onSelect(item.articleId)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onSelect(item.articleId);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-pressed={selected}
                    className={`cursor-pointer border-t border-slate-100 transition ${
                      selected
                        ? "bg-slate-900 text-white"
                        : "bg-white text-slate-900 hover:bg-slate-50"
                    }`}
                  >
                    <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-xs">
                      {absoluteIndex + 1}
                    </td>
                    <td className="px-3 py-2.5 font-medium">{item.meta.title}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold ${
                          selected
                            ? "border-white/20 bg-white/10 text-white"
                            : status.className
                        }`}
                      >
                        {status.label}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">
                      {item.qa.score}/100
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">
                      {item.qa.errorCount}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">
                      {item.qa.warningCount}
                    </td>
                    <td
                      className={`px-3 py-2.5 text-xs ${
                        selected ? "text-slate-300" : "text-slate-600"
                      }`}
                    >
                      {item.meta.problemSummary.join(" · ")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <p className="text-xs text-slate-500">
          Page {page} of {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          <div className="flex flex-wrap gap-1">
            {Array.from({ length: totalPages }, (_, index) => {
              const pageNumber = index + 1;
              const active = pageNumber === page;
              return (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setPage(pageNumber)}
                  className={`min-w-8 rounded-md border px-2 py-1.5 text-sm tabular-nums ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-300 bg-white text-slate-800 hover:border-slate-500"
                  }`}
                >
                  {pageNumber}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() =>
              setPage((current) => Math.min(totalPages, current + 1))
            }
            disabled={page >= totalPages}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
