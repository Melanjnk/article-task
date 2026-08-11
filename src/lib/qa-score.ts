import type { ValidationResult, QaSummary } from "@/domain/validation";

const ERROR_PENALTY = 15;
const WARNING_PENALTY = 5;

/**
 * Score formula:
 * start at 100
 * each blocking error −15
 * each warning −5
 * floor at 0
 * passes do not add points
 */
export function computeQaSummary(results: ValidationResult[]): QaSummary {
  const errorCount = results.filter((r) => r.status === "error").length;
  const warningCount = results.filter((r) => r.status === "warning").length;
  const passCount = results.filter((r) => r.status === "pass").length;

  const score = Math.max(
    0,
    100 - errorCount * ERROR_PENALTY - warningCount * WARNING_PENALTY,
  );

  return {
    score,
    errorCount,
    warningCount,
    passCount,
    canPublish: errorCount === 0,
    results,
  };
}
