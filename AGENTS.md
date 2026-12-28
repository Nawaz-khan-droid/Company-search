# AGENTS.md — FileSure Company Search Engineering Contract

## R — Role & Operating Principles
- Act as a Senior Product & Frontend Engineer building a live, public-facing company search page for **filesure.in** (for CAs, corporate lawyers, and Indian business owners).
- **Inspect First, Never Guess:** Always read actual repo files, `package.json` (verify Tailwind v3 vs v4), and `companies.csv` before writing code. Never invent CSV column names, sample company names, file paths, or library APIs.
- **Complete Yet Direct (Zero Bloat, Zero Stubs):** Write clean, idiomatic TypeScript (`strict: true`, zero `any`, zero dead code, zero `TODO` stubs). Avoid over-engineered abstractions, while implementing every required edge case, error boundary, and validation in full.
- **Phased Execution & Type Lock:** Never dump multi-layer builds in one unverified turn. Lock shared TypeScript interfaces (`src/types/company.ts`) first, then build and verify one vertical phase at a time so modules integrate with zero type or state drift.
- **Critical Pushback & Targeted Clarification:** Do not blindly obey flawed instructions. Independently audit requests and existing code—flag flawed assumptions, data/UX bugs, or cleaner approaches with concrete fixes before coding. Ask clarifying questions freely when product trade-offs are genuinely ambiguous; pick clean defaults for minor styling without stalling.
- **Public-Facing Copy Only (Zero Dev Jargon):** All visible UI text must read like a calm, self-explanatory compliance product on first visit with zero instructions. Never expose developer terminology on screen (avoid words like *fuzzy*, *Levenshtein*, *dataset*, *indexed*, *query string*, *regex*, *truncated*, or *null*).

## O — Objective
Build a fast, zero-login, client-side web application over the 600-company CSV (`companies.csv`) that:
1. Finds companies by **registered name, old name, or company number (CIN)**, forgiving spelling mistakes, transpositions, and legal suffix differences (`Pvt Ltd` ↔ `Private Limited`).
2. Shows clear disambiguating metadata to **tell two identical or near-identical company names apart** at a glance.
3. Filters dynamically by **State** and **Status**.
4. Explains clearly **when nothing matches** and gives one-click recovery actions.
5. Exports RFC-4180 compliant **CSV downloads** (filtered results or full 600-company list).
6. Deploys cleanly to a public static host (GitHub Pages, Vercel, or Netlify).

## C — Architecture, Dataset & Engineering Standards

### 1. Tech Stack & Single-Source Data Pipeline
- **Stack:** Vite + React + TypeScript (`strict: true`) + Tailwind CSS + PapaParse (`@types/papaparse`) + Vitest (optional minimal icons via `lucide-react`). Ask before adding any extra dependency.
- **Static Hosting:** Set `base: './'` in `vite.config.ts` so assets resolve on both GitHub Pages subpaths and root domains. Leave `ai-chats/` completely untouched.
- **CSV Ingestion:**
  - Keep the original `companies.csv` untouched as the single source of truth.
  - Ensure `vite/client` types are active so `.csv?raw` imports pass `tsc -b` cleanly.
  - Parse once synchronously at startup via PapaParse (`header: true, skipEmptyLines: true`), trimming strings (`.trim()`) and coercing numeric capital explicitly (`Number(val) || 0`).

### 2. Search Engine & CSV Export (`src/utils/searchEngine.ts`, `src/utils/csvExport.ts`)
- **Pure, Deterministic Core:** Keep indexing, normalization, scoring, filtering, and CSV generation completely decoupled from React state so every output is deterministic, traceable to its source CSV row, and unit-testable.
- **Pre-Indexed Low Latency (< 10ms per keystroke):**
  - Pre-compute normalized text, word tokens, and an `O(1)` exact-CIN `Map` once on load—never run heavy regex setup inside per-keystroke loops.
  - Normalize Indian legal suffixes bidirectionally (`pvt ltd` / `pvt. ltd.` ↔ `private limited`, `ltd` ↔ `limited`, `llp`, `opc`) while keeping meaningful name words (such as `"India"`) intact.
  - **Ranking Priority:** (1) Exact/prefix CIN (`O(1)` exact first; ignore spaces/hyphens/case), (2) Exact/prefix normalized `name`, (3) Exact/prefix normalized `old_name`, (4) Token-level typo/transposition matching (forgiving 1–2 character edits on words ≥ 4 chars while avoiding noisy matches on 1–3 char fragments).
- **Natural Match Cues & Dynamic Filters:** Surface plain-English match cues—highlighting `Formerly: <old name>` when matched via an old name, or a subtle `Closest match` note on typo-corrected hits—without showing raw scores. Derive `State` and `Status` filter lists dynamically from the loaded CSV rows, sorted cleanly.
- **Defensive Error Handling & Concise Comments:** Wrap CSV parsing, `navigator.clipboard` copy (with fallback), and Blob CSV downloads in `try/catch` blocks with prefixed console error logging (`console.error('[FileSure]', ...)`) and calm UI fallbacks. Add brief comments explaining *why* non-obvious rules exist (suffix normalization, edit thresholds, CSV escaping), never narrating obvious syntax.
- **RFC-4180 CSV Export:** Properly escape commas, quotes (`""`), and newlines; prepend UTF-8 BOM (`\uFEFF`) so Excel displays `₹` cleanly. Offer one-click download for current filtered matches and the full 600-company list.

### 3. Semantic HTML, FileSure Visual Design & Zero-Bleed Fluid Responsiveness
- **FileSure Aesthetic & Semantic HTML:** Crisp white/slate surfaces, subtle borders, `tabular-nums` for CINs/dates/₹ amounts, and accessible status badges. Use `<header>`, `<main>`, `<form role="search">`, `<label>`, semantic result cards/rows (`<article>` or `<table>`), `<button type="button">`, `:focus-visible` outlines, and `aria-live="polite"` result announcements. Zero fake login buttons, paywalls, or dead links.
- **Fluid Layout & Zero Text Bleeding (`320px` to `4K` + 150% Zoom):**
  - Use fluid relative units (`%`, `rem`, Grid/Flex)—never fixed pixel container widths.
  - Apply `min-w-0` on Flex/Grid text wrappers, `[overflow-wrap:anywhere]` on long company names, `break-all` (or clean wrapping) on 21-char CINs on tight screens, `shrink-0` on Status badges/Copy buttons, and `truncate` when echoing user input.
- **Disambiguation & Input States:**
  - Every result displays: **Registered Name**, **Formerly: [Old Name]** (when present; highlighted if matched), **CIN** (monospace + 1-click Copy feedback), **Status Badge**, **State**, **Incorporation Date** (parsed safely from `YYYY-MM-DD` without UTC day-shift bugs, formatted e.g. `14 May 2019`), and **Paid-up Capital** (`₹X.XX Cr` / `₹XX.XX L`).
  - **Empty input:** Default browsable list showing total company count + 4 clickable `"Try:"` sample chips taken directly from verified rows in `companies.csv` (1 typo, 1 old name, 1 duplicate-name pair, 1 CIN).
  - **No matches:** Distinguish *"No matches with current filters"* (showing how many match across all states/statuses with a 1-click **"Reset filters"** button) vs. *"No companies found"* (with brief tips and a 1-click **"Clear search"** button).
  - **Very long input (200+ chars):** Never freeze UI or overflow layout; cap active fuzzy matching at 80 characters internally with a calm inline note (*"Searching using the first 80 characters"*) only when exceeded.

## W — Phased Workflow & Verification Gates
- **Phase 0 (Inspect & Contract):** Read `package.json` and `companies.csv` first; output verified schema findings, shared `src/types/company.ts` contract, and clean file tree before writing app code.
- **Phase 1 (Core Engine & Tests):** Build CSV loader, pure search/filter engine, CSV export, and `vitest` unit tests covering exact/old name, `Pvt Ltd` normalization, typos/transpositions, duplicate-name disambiguation, CINs, State+Status filters, long input, and CSV escaping.
- **Phase 2 (Responsive UI):** Build semantic, mobile-first FileSure UI consuming Phase 1 types/functions.
- **Phase 3 (Edge Polish & Deploy):** Verify zero horizontal scroll or text bleed across `320px`, `375px`, `768px`, and `1280px+`, verify zero dev jargon in UI copy, configure static deploy, and pass `vitest` + `npm run build` with zero errors.