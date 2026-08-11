# Article QA & Publishing App

Production-style demo for an SEO agency workflow: ingest an ecommerce Google Doc (or local fixture), normalize it, run deterministic QA rules, review in a dashboard, render clean WordPress-ready HTML, and mock-publish.

## Setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm test
npm run build
npm run generate:output
```

`npm run generate:output` writes clean article HTML for every demo article:

```text
output/article1.html   # leather-dog-collars
output/article2.html   # leather-wallets
output/article3.html   # leather-keychains
output/article.html    # alias of article1 (challenge deliverable)
```

Optional semantic review: set `OPENAI_API_KEY` in the environment. The app works fully without it.

## Challenge coverage

| Requirement | Implementation |
| --- | --- |
| Parse Google Doc / fixture | `FixtureArticleSource`, `GoogleDocsArticleSource` with fixture fallback |
| Extract meta, headings, paragraphs, links, images, lists, tables, quotes | `parsers/article-parser.ts`, `parsers/image-placeholder-parser.ts` |
| Normalized `Article` model | `domain/article.ts` |
| Deterministic QA rule engine | `rules/*` + configurable `ClientProfile` (`config/andar-client.ts`) |
| Review UI | `components/review-dashboard.tsx` and related cards |
| Clean HTML renderer | `renderers/html-renderer.ts` → `output/article1.html` … `articleN.html` (+ `article.html` alias) |
| Mock WordPress publish | `POST /api/publish` + `MockWordPressPublisher` |
| Publish gate on blocking errors | UI disables publish when `qa.canPublish` is false |
| Optional semantic LLM layer | `semantic/optional-llm-reviewer.ts` |
| Tests | `tests/*.test.ts` (parser, QA, renderer, publisher) |
| README + Loom script | this file + `LOOM_SCRIPT.md` |

## Architecture

```text
Google Doc / Fixture
        ↓
Article Source
        ↓
Parser
        ↓
Normalized Article Model
        ↓
Deterministic QA Engine
        ↓
Optional Semantic QA
        ↓
Review UI
        ↓
HTML Renderer
        ↓
Publisher Adapter
        ↓
Mock WordPress Automation
```

Concerns stay separated:

- **Sources** only fetch raw documents
- **Parser** builds the domain model
- **Rules** validate the model with client config
- **Renderer** emits clean semantic HTML
- **Publisher** accepts WordPress fields only

## Key engineering decisions

Counts, URLs, metadata presence and heading structure are deterministic properties. They are cheaper, faster and more reliable to validate in code than through an LLM. AI is better suited to semantic and subjective review (weak alt text nuance, awkward wording, keyword stuffing).

Google Docs HTML is never used as final output. The pipeline always normalizes into an `Article`, then renders clean `<h1>`, `<p>`, `<table>`, `<img>`, etc.

Client thresholds (image min/max, product link bounds, meta lengths) live in `ClientProfile` config, not inside rule implementations, so additional ecommerce clients can be added later.

## QA score formula

```text
score = max(0, 100 − (errors × 15) − (warnings × 5))
```

Publishing is allowed only when `errorCount === 0`. Warnings do not block publish.

## Why RAG was not required

This challenge processes a single article against a small static rule set. There is no large corpus of brand guidelines, product catalogs, or historical posts to retrieve from.

RAG becomes useful in production when the system has access to:

- client brand guidelines
- SEO style guides
- product catalogs
- prohibited claims
- internal linking rules
- historical published content

## Demo queue (3 articles)

The UI loads three fixture articles from [`src/config/demo-articles.ts`](src/config/demo-articles.ts):

| ID | Source | Signature problems |
| --- | --- | --- |
| `leather-dog-collars` | Live Google Doc attempt + Sample document fixture fallback | Multiple H1, weak alts |
| `leather-wallets` | Synthetic stress fixture | Too few product links / images, weak metadata |
| `leather-keychains` | Synthetic stress fixture | Missing / weak alt text |

The primary article **tries the supplied Google Doc first** (`GoogleDocsArticleSource`, HTML then TXT export). If Google blocks export or image placeholders are missing from the export, the app falls back to the fixture of the **same document** and surfaces the reason in the UI.

Canonical image URLs for dog collars remain Google Drive links (required by the challenge). The review UI maps those Drive file IDs to local demo previews under `/images/` so reviewers can see pictures offline. WordPress HTML keeps the Drive URLs.

Pick an article in the queue strip. **Before** shows raw markdown; **After** shows clean WordPress HTML beside a live QA score.

To add more articles later: drop a `.md` fixture under `src/fixtures/`, register it in `demoArticles`, and the same `processArticle({ articleId })` pipeline applies. At millions of items this becomes a worker over the same IDs — no DB is required for the demo.

Drive public probes run for the primary article by default and may return `yes` / `no` / `unknown`. Pass `?checkDrive=0` or `?source=fixture` on `/api/article` to force offline mode.

## Limitations

- Google Docs public export may require auth or return non-article HTML; the app falls back to the fixture and surfaces the reason in the UI
- Google Drive public checks are best-effort and unauthenticated; inconclusive results are `unknown`
- WordPress publishing is mocked — no real CMS credentials or network write
- Complex Google Docs nested list/table quirks are normalized from the markdown fixture representation rather than pixel-perfect Docs HTML
- Optional LLM review needs `OPENAI_API_KEY` and is skipped otherwise

## Future improvements

- Real WordPress REST API publisher
- Shopify publisher (skeleton already present)
- OAuth Google Docs integration
- Batch article processing and article queue
- Reviewer approval workflow
- Per-client rule profiles
- Persistent audit history
- Automatic Drive image migration to CMS media
- AI-assisted fixes
- Brand guideline RAG
- Internal linking suggestions
- Duplicate content / plagiarism detection
- Product catalog validation
- Automatic re-validation after editing
- Background jobs for hundreds of articles

## Demo commands

```bash
npm install
npm test
npm run generate:output
npm run dev
```

Then open the review dashboard, switch between the 3 queue cards, compare Before/After, and note that Publish stays disabled while blocking errors remain.
