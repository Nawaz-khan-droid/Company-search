# FileSure — Indian Company Registry Search

Fast, zero-login, client-side search over 600 Indian company records by registered name, former name, or 21-character CIN.
Built for chartered accountants, corporate lawyers, and business owners with instant typo tolerance, side-by-side disambiguation, and RFC-4180 CSV export.

![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4?logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-5-6e9f18?logo=vitest&logoColor=white)

## Key Capabilities

- **Typo & transposition tolerance:** Optimal String Alignment (restricted Damerau-Levenshtein) forgives misspellings and adjacent transpositions while keeping 1–3 char fragments noise-free and rejecting unrelated multi-word queries.
- **Bidirectional legal suffix & old-name resolution:** Normalizes `Pvt Ltd` ↔ `Private Limited` and `Ltd` ↔ `Limited` across both current and former names while preserving meaningful words such as `"India"`.
- **Same-state duplicate disambiguation:** Displays CIN (monospace + 1-click copy), status badge, state, UTC-safe incorporation date, `₹` paid-up capital (`Cr` / `L`), and highlighted `Formerly:` cues side by side.
- **Search-first landing & zero-redundancy table:** Clean royal-purple hero landing (`India’s company records, verified in seconds.`) with `+` cross-grid background, sample chips, and `Browse all 600 companies →`. Active results show a single top search bar + `Download CSV (N)` and unified column header popovers (`Company & CIN`, `Status`, `State`, `Incorporated`, `Paid-up Capital`) for sorting and filtering — plus a single mobile **Filter & Sort** drawer (`<768px`) synced to the exact same state.
- **Light-first FileSure theme (`#8b3dff`):** Defaults to light mode with an accessible Light/Dark toggle in the header, persisted in `localStorage` and applied before first paint to prevent FOUC.
- **RFC-4180 CSV export:** Downloads filtered results or the full 600-company list with UTF-8 BOM (`\uFEFF`) and CRLF line endings so `₹` opens cleanly in Excel.

## How It Works

```mermaid
flowchart LR
  A["companies.csv?raw"] --> B["csvLoader.ts (PapaParse sync)"]
  B --> C["buildSearchIndex()"]
  C --> C1["O(1) CIN Map"]
  C --> C2["Normalized name & old_name tokens"]
  C --> C3["Dynamic State & Status lists"]
  C1 --> D["searchCompanies()"]
  C2 --> D
  C3 --> D
  Q["User input (80-char cap) + filters"] --> D
  D --> E["Ranked results + match cues"]
  E --> F["Accessible React UI (320px–4K, Light/Dark)"]
  E --> G["csvExport.ts (RFC-4180 + UTF-8 BOM)"]
```

## Project Structure

```text
.
├── .github/workflows/deploy.yml   # GitHub Pages CI/CD pipeline
├── ai-chats/.gitkeep              # Folder for unedited .md session exports
├── public/404.html                # Self-contained Light/Dark 404 page
├── companies.csv                  # Single-source 600-company dataset
├── index.html                     # SEO meta, inline favicon, zero-FOUC theme script
├── vite.config.ts                 # base: './', React + Tailwind v4 + Vitest config
└── src/
    ├── __tests__/
    │   ├── csvExport.test.ts      # RFC-4180 escaping & BOM checks
    │   ├── formatters.test.ts     # UTC-safe dates & ₹ Cr/L formatting
    │   ├── searchEngine.test.ts   # Ranking, typos, duplicates, false positives
    │   └── theme.test.ts          # Theme persistence, OS fallback & DOM sync
    ├── components/
    │   ├── ActiveFilterStrip.tsx  # Dismissible pills for active filters/sort
    │   ├── ColumnHeaderMenu.tsx   # Unified sort & filter popovers on table headers
    │   ├── CompanyCard.tsx        # Mobile card view, StatusBadge & CopyCinButton
    │   ├── CompanyList.tsx        # Desktop 5-column table, mobile cards, pagination
    │   ├── EmptyState.tsx         # Filter-blocked vs zero-match recovery
    │   ├── ErrorBoundary.tsx      # Defensive runtime error fallback
    │   ├── Header.tsx             # Brand header, Light/Dark toggle, Download all
    │   ├── MobileFilterDrawer.tsx # Single mobile (<768px) Filter & Sort sheet
    │   └── SearchControls.tsx     # HeroSearch landing & WorkspaceSearchBar
    ├── types/company.ts           # Shared strict TypeScript contracts
    ├── utils/
    │   ├── clipboard.ts           # Clipboard API + textarea fallback
    │   ├── csvExport.ts           # RFC-4180 serializer & Blob download
    │   ├── csvLoader.ts           # Synchronous ?raw CSV parsing
    │   ├── formatters.ts          # Date & Indian capital formatters
    │   ├── searchEngine.ts        # Pre-indexing, normalization & ranked search
    │   └── theme.ts               # Light/Dark preference helpers
    ├── App.tsx                    # Top-level state wiring
    ├── index.css                  # Semantic Light/Dark tokens (Tailwind v4)
    └── main.tsx                   # React root + ErrorBoundary
```

## Local Setup, Testing & Deployment

```bash
npm install          # Install dependencies
npm run dev          # Start local dev server
npx vitest run       # Run unit tests
npx tsc -b           # Strict TypeScript check
npm run build        # Build static bundle into dist/
npm run preview      # Preview production build locally
```

### GitHub Pages Deployment

1. Push the repository to GitHub with default branch `main`.
2. In **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
3. Every push to `main` (or manual run via **Actions → Deploy to GitHub Pages**) executes `npm ci`, `npx vitest run`, `npm run build`, and publishes `./dist`. Relative `base: './'` ensures assets resolve cleanly on both project subpaths and custom domains.

## `ai-chats/`

Reserved for unedited `.md` conversation exports documenting the project's phased engineering process (tracked via `.gitkeep`).
