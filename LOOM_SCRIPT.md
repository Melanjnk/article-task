# Loom walkthrough script (8–10 minutes)

Use this as a spoken outline while sharing the running app at `http://localhost:3000` and briefly showing key source files.

## 0:00–1:00 — Problem and architecture

- SEO agencies receive ecommerce drafts in Google Docs with inconsistent formatting.
- The goal is a small production-style pipeline: ingest → normalize → QA → review → clean HTML → mock publish.
- Walk the architecture diagram from the README:

```text
Source → Parser → Domain Model → QA → Review → Renderer → Publisher
```

- Emphasize separation of concerns: parser never publishes; rules never render HTML.

## 1:00–3:00 — Google Docs ingestion and normalized Article model

- Show `src/fixtures/leather-dog-collars.md` — demo is not dependent on Google being online.
- Show `GoogleDocsArticleSource` attempting export, then falling back to the fixture with a visible reason.
- Open `domain/article.ts`: blocks, classified links, images with Drive IDs/alt, stats.
- Say explicitly:

> I normalized Google Docs into a source-independent domain model so the same validation and publishing pipeline can later accept Notion, Markdown, Word files or other sources.

- Point out image placeholder parsing: `[IMAGE N](drive-url). Alt tag: “…”`.

## 3:00–5:00 — Deterministic QA rules

- Open `rules/` and `config/andar-client.ts`.
- Thresholds are configurable per client (Andar demo profile).
- Cover rules: image count/host/alt, product links, metadata, heading structure, formatting.
- Say explicitly:

> I intentionally avoided using an LLM for deterministic validation. Image counts, link counts, URLs, metadata and heading structure can be validated faster, cheaper and more reliably in code. AI belongs in the semantic review layer.

- Mention optional `OPENAI_API_KEY` semantic reviewer for subjective issues only.

## 5:00–7:00 — Review UI and detected article issues

- In the UI, highlight:
  - Article Quality score and error/warning/pass counts
  - Blocking error: multiple H1 / suspicious conclusion formatting
  - Warnings: weak alt text (“leather case”), related article missing URL, Drive public unknown
  - Metadata, stats, image validation (Drive yes/no, public yes/no/unknown), link analysis
- Show that Publish is disabled while blocking errors remain.

## 7:00–8:00 — Clean HTML and mock WordPress publishing

- Expand generated Article HTML in the UI; confirm no Google Docs classes/inline styles.
- Open `output/article.html` in the repo.
- Explain publish gate + `POST /api/publish` + `MockWordPressPublisher` returning `queued` + `articleId`.
- Note the four required WordPress fields are all inspectable: meta title, meta description, title, HTML.

## 8:00–10:00 — Scaling, AI, RAG and future improvements

- Why RAG was not required for a single document + static rules.
- Where RAG helps later: brand guidelines, product catalogs, prohibited claims, internal linking, historical content.
- Future: real WordPress/Shopify publishers, OAuth Docs, batch queues, approval workflow, Drive→CMS media migration, AI-assisted fixes.
- Close on engineering judgment: simple deterministic core, optional AI layer, demo that runs locally with tests.
