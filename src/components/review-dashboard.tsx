"use client";

import { useEffect, useMemo, useState } from "react";
import type { ArticlePipelineResult } from "@/lib/pipeline";
import type { PublishResult } from "@/domain/publishing";
import { ArticleQueue } from "@/components/article-queue";
import { BeforeAfterSplit } from "@/components/before-after-split";
import { QaSummaryCard } from "@/components/qa-summary";
import { ValidationList } from "@/components/validation-list";
import { MetadataCard } from "@/components/metadata-card";
import { ArticleStatsCard } from "@/components/article-stats";
import { ImageReview } from "@/components/image-review";
import { LinkReview } from "@/components/link-review";

export function ReviewDashboard({ queue }: { queue: ArticlePipelineResult[] }) {
  const [selectedId, setSelectedId] = useState(queue[0]?.articleId ?? "");
  const [showHtml, setShowHtml] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<PublishResult | null>(
    null,
  );
  const [publishError, setPublishError] = useState<string | null>(null);

  const data =
    queue.find((item) => item.articleId === selectedId) ?? queue[0];

  useEffect(() => {
    setShowHtml(false);
    setPublishResult(null);
    setPublishError(null);
  }, [selectedId]);

  const errors = useMemo(
    () => data?.qa.results.filter((r) => r.status === "error") ?? [],
    [data],
  );
  const warnings = useMemo(
    () => data?.qa.results.filter((r) => r.status === "warning") ?? [],
    [data],
  );
  const passes = useMemo(
    () => data?.qa.results.filter((r) => r.status === "pass") ?? [],
    [data],
  );

  if (!data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 text-sm text-slate-600">
        No demo articles found.
      </div>
    );
  }

  const canPublish = data.qa.canPublish;

  async function handlePublish() {
    if (!canPublish || publishing) return;
    setPublishing(true);
    setPublishError(null);
    setPublishResult(null);

    try {
      const response = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data.wordpressFields),
      });
      const payload = (await response.json()) as PublishResult & {
        error?: string;
      };
      if (!response.ok || !payload.success) {
        setPublishError(
          payload.message ?? payload.error ?? "Publish request failed",
        );
      } else {
        setPublishResult(payload);
      }
    } catch (error) {
      setPublishError(
        error instanceof Error ? error.message : "Publish request failed",
      );
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4 overflow-x-hidden px-4 py-6 sm:px-6">
      <header className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Article QA & Publishing
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-900">
              {data.article.title || "Untitled article"}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Client: {data.client.name} · CMS: {data.client.cms} · Source:{" "}
              {data.source.type} · ID: {data.articleId}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div
              className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
                canPublish
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              Status: {canPublish ? "Ready to publish" : "Blocked"}
            </div>
            <button
              type="button"
              onClick={handlePublish}
              disabled={!canPublish || publishing}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {publishing ? "Publishing…" : "Publish to WordPress (mock)"}
            </button>
            {!canPublish ? (
              <p className="max-w-xs text-right text-xs text-red-700">
                Publishing is disabled until all blocking validation errors are
                resolved ({data.qa.errorCount} remaining).
              </p>
            ) : null}
          </div>
        </div>

        {publishResult ? (
          <div className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            Publish queued via {publishResult.provider}. Article ID:{" "}
            <code>{publishResult.articleId}</code> · Status:{" "}
            {publishResult.status}
          </div>
        ) : null}
        {publishError ? (
          <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {publishError}
          </div>
        ) : null}
      </header>

      <ArticleQueue
        queue={queue}
        selectedId={data.articleId}
        onSelect={setSelectedId}
      />

      <QaSummaryCard qa={data.qa} resetKey={data.articleId} />

      <BeforeAfterSplit
        sourceContent={data.sourceContent}
        html={data.article.html}
        previewHtml={data.previewHtml}
      />

      <div className="grid min-w-0 gap-4 lg:grid-cols-3">
        <ValidationList title="Blocking errors" items={errors} />
        <ValidationList title="Warnings" items={warnings} />
        <ValidationList title="Passed checks" items={passes} />
      </div>

      {data.semanticIssues.length > 0 ? (
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-800">
            Semantic review (optional LLM)
          </h2>
          <ul className="mt-3 space-y-2">
            {data.semanticIssues.map((issue) => (
              <li
                key={issue.id}
                className="rounded-md border border-slate-100 bg-slate-50 px-3 py-2 text-sm"
              >
                <div className="font-medium">{issue.title}</div>
                <p className="mt-1 break-all text-slate-700 [overflow-wrap:anywhere]">
                  {issue.message}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <MetadataCard
          metaTitle={data.wordpressFields.metaTitle}
          metaDescription={data.wordpressFields.metaDescription}
          title={data.wordpressFields.title}
        />
        <ArticleStatsCard stats={data.article.stats} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ImageReview images={data.article.images} />
        <LinkReview links={data.article.links} />
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-slate-800">
          Required WordPress fields
        </h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {(
            [
              ["Meta Title", data.wordpressFields.metaTitle],
              ["Meta Description", data.wordpressFields.metaDescription],
              ["Article Title", data.wordpressFields.title],
            ] as const
          ).map(([label, value]) => (
            <div
              key={label}
              className="rounded-md border border-slate-100 bg-slate-50 p-3 text-sm"
            >
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {label}
              </div>
              <div className="mt-1 text-slate-900">{value || "—"}</div>
            </div>
          ))}
        </div>
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowHtml((v) => !v)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800"
          >
            {showHtml ? "Hide" : "Show"} generated Article HTML
          </button>
          {showHtml ? (
            <pre className="mt-3 max-h-96 overflow-auto rounded-md border border-slate-200 bg-slate-950 p-3 text-xs text-slate-100">
              {data.wordpressFields.html}
            </pre>
          ) : null}
        </div>
      </section>
    </div>
  );
}
