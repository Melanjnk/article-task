"use client";

import { useEffect, useState } from "react";
import type { QaSummary } from "@/domain/validation";

function useAnimatedScore(target: number, resetKey: string): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    setValue(0);
    let frame = 0;
    const durationMs = 550;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, resetKey]);

  return value;
}

function statusFromQa(qa: QaSummary): {
  label: "Blocked" | "Needs review" | "Ready";
  className: string;
} {
  if (qa.errorCount > 0) {
    return {
      label: "Blocked",
      className: "border-red-200 bg-red-50 text-red-800",
    };
  }
  if (qa.warningCount > 0) {
    return {
      label: "Needs review",
      className: "border-amber-200 bg-amber-50 text-amber-900",
    };
  }
  return {
    label: "Ready",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  };
}

export function QaSummaryCard({
  qa,
  resetKey,
}: {
  qa: QaSummary;
  resetKey: string;
}) {
  const animatedScore = useAnimatedScore(qa.score, resetKey);
  const status = statusFromQa(qa);
  const scoreColor =
    qa.score >= 80
      ? "text-emerald-700"
      : qa.score >= 60
        ? "text-amber-700"
        : "text-red-700";

  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (animatedScore / 100) * circumference;

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 88 88">
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="8"
              />
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className={`${scoreColor} transition-[stroke-dashoffset] duration-300`}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className={`text-lg font-semibold tabular-nums ${scoreColor}`}>
                {animatedScore}
              </span>
            </div>
          </div>
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              QA overview
            </h2>
            <p className={`mt-1 text-2xl font-semibold tabular-nums ${scoreColor}`}>
              Article Quality: {animatedScore} / 100
            </p>
            <span
              className={`mt-2 inline-flex rounded-md border px-2.5 py-1 text-xs font-semibold ${status.className}`}
            >
              {status.label}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-sm">
          <span className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-red-800">
            <span className="font-semibold tabular-nums">{qa.errorCount}</span>{" "}
            blocking
          </span>
          <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-amber-900">
            <span className="font-semibold tabular-nums">{qa.warningCount}</span>{" "}
            warnings
          </span>
          <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-emerald-800">
            <span className="font-semibold tabular-nums">{qa.passCount}</span>{" "}
            passed
          </span>
        </div>
      </div>
      <p className="mt-3 text-[11px] text-slate-400">
        Score = 100 − (errors × 15) − (warnings × 5), floored at 0
      </p>
    </section>
  );
}
