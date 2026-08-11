import type { Article } from "@/domain/article";
import type { SemanticIssue, SemanticReviewer } from "@/semantic/reviewer";

/**
 * Optional LLM semantic reviewer. Activates only when OPENAI_API_KEY is set.
 * Never used for deterministic checks (counts, URLs, heading structure).
 */
export class OptionalLlmReviewer implements SemanticReviewer {
  constructor(
    private readonly apiKey: string | undefined = process.env.OPENAI_API_KEY,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async review(article: Article): Promise<SemanticIssue[]> {
    if (!this.apiKey) {
      return [];
    }

    try {
      const prompt = buildPrompt(article);
      const response = await this.fetchImpl(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            temperature: 0.2,
            response_format: { type: "json_object" },
            messages: [
              {
                role: "system",
                content:
                  "You are an SEO content QA assistant. Return JSON: {\"issues\":[{\"id\",\"severity\":\"info|warning\",\"category\",\"title\",\"message\",\"location\"}]}. Only flag semantic/subjective issues.",
              },
              { role: "user", content: prompt },
            ],
          }),
          signal: AbortSignal.timeout(20000),
        },
      );

      if (!response.ok) {
        return [
          {
            id: "llm-unavailable",
            severity: "info",
            category: "wording",
            title: "Semantic review unavailable",
            message: `LLM API returned HTTP ${response.status}; continuing without semantic review.`,
          },
        ];
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content ?? "{}";
      const parsed = JSON.parse(content) as { issues?: SemanticIssue[] };
      return Array.isArray(parsed.issues) ? parsed.issues : [];
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown semantic review error";
      return [
        {
          id: "llm-error",
          severity: "info",
          category: "wording",
          title: "Semantic review skipped",
          message,
        },
      ];
    }
  }
}

function buildPrompt(article: Article): string {
  const alts = article.images
    .map((img) => `${img.label}: ${img.alt}`)
    .join("\n");
  return [
    `Title: ${article.title}`,
    `Meta title: ${article.metaTitle}`,
    `Meta description: ${article.metaDescription}`,
    `Image alts:\n${alts}`,
    `Excerpt HTML (truncated):\n${article.html.slice(0, 4000)}`,
    "Flag weak alt text, awkward wording, keyword stuffing, low-quality meta copy, inconsistent tone, poor headings.",
  ].join("\n\n");
}

export class NoopSemanticReviewer implements SemanticReviewer {
  async review(): Promise<SemanticIssue[]> {
    return [];
  }
}

export function createSemanticReviewer(): SemanticReviewer {
  if (process.env.OPENAI_API_KEY) {
    return new OptionalLlmReviewer();
  }
  return new NoopSemanticReviewer();
}
