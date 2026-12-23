# A Company's Story — FileSure Filings Explorer

A responsive web application and zero-dependency TypeScript data-processing layer that turns raw Indian company filings JSON into a clear, minute-readable financial story — complete with transparent data-quality checks.

Built as the take-home project for FileSure India Private Limited (`filesure.in`).

---

## Features

* **1-minute executive story:** Automatically summarizes incorporation, FY span, revenue/profit trajectory, filing coverage, and critical issues requiring manual verification.
* **Normalized financial charts & table:** Converts `rupees`, `lakhs`, and `crores` into a unified view (toggle **₹ Lakhs / ₹ Crores**), shows original reported values alongside normalized figures, explicitly marks missing FY `2020-21` without inventing data, and includes an optional **unverified ×100 reference overlay** for extreme outliers (`S1239`) without altering underlying data.
* **Revision audit trail:** Selects revised `Accounts` filings (`S1171` for FY `2021-22`) while keeping superseded versions (`S1166`) expandable for comparison.
* **Transparent data-quality log:** Filterable by severity (`Critical`, `Warning`, `Info`) and `Manual review`, showing exact affected filing IDs, plain-language explanations, evidence, and explicit handling decisions.
* **Chronological timeline & raw inspector:** Searchable, filterable event rail with a toggle to inspect duplicate, superseded, conflicting, and invalid raw records plus expandable raw JSON.
* **Directors, capital & loans snapshot:** Tracks board continuity, initial capital + share allotments, and loan status — flagging chronology conflicts (`S1102` / `S1190`) as `conflict` rather than confidently `"repaid"`.
* **Edge-case ready:** Slide-over **Load JSON** drawer supports `.json` file upload, raw JSON paste, and one-click presets for empty arrays, malformed JSON, wrong root structure, conflicting duplicate IDs, and a 500-record long-name stress test.
* **Mobile-first responsive design:** Works cleanly from `375px` phone widths through desktop monitors.

---

## Tech Stack

* **Data-processing layer (`src/lib/`):** Pure TypeScript, zero runtime dependencies, strict mode, Node ES modules (`NodeNext`).
* **Web UI (`src/components/`, `src/utils/`):** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide icons, custom responsive SVG charts (no heavy chart dependency).
* **Tests:** Node's built-in `node:test` runner (`tests/processFilings.test.ts`).
* **Deployment:** Static Vite build (`dist-web/`) configured for Vercel (`vercel.json`).

---

## Key Data-Handling Decisions

* **Raw records are never deleted or mutated.** Every normalized row keeps the exact untouched source object.
* **Missing years are never invented.** FY `2020-21` stays explicitly `missing` (`null`), and FY `2021-22` year-over-year change is left blank instead of bridging across the gap.
* **Suspicious anomalies are never silently corrected.** FY `2023-24` (`S1239`: `8.91` revenue / `0.77` profit reported in `"lakhs"`) is kept as reported and flagged as `critical` for manual review. The chart's ×100 reference toggle is strictly a visual sanity check.
* **Chronology conflicts are not hidden.** `Sample Bank` loan repayment `S1190` (`2019-06-30`) is dated 204 days before registration `S1102` (`2020-01-20`), so the loan is marked `conflict`, not `"repaid"`.
* **Duplicates keep full context.** `S1081` appears twice with different date formats (`29/10/2019` vs `2019-10-29`); the ISO row is kept canonical and both findings (duplicate + non-standard date format) are reported.

---

## Commands

Run from this directory (`FileSure Task/`):

```bash
npm install

# Run the local web app
npm run dev

# Build the production web app (outputs to dist-web/)
npm run build:web

# Preview the production web build locally
npm run preview

# Type-check both the data library and the web UI
npm run typecheck
npm run typecheck:web

# Build the Node library / CLI / tests (outputs to dist/)
npm run build

# Run unit tests (15 tests across 4 suites)
npm test

# Print full CLI verification report against filings.json
npm run verify
```

---

## Project Structure

```text
FileSure Task/
├── filings.json                # Provided synthetic dataset (Tarangini Packaging Pvt. Ltd.)
├── index.html                  # Web app entry HTML
├── vite.config.ts              # Vite + React + Tailwind config (outputs to dist-web/)
├── vercel.json                 # Vercel deployment config
├── tsconfig.json               # Node library / CLI / tests TypeScript config
├── tsconfig.app.json           # Browser web app TypeScript config
├── scripts/
│   └── verify.ts               # CLI verification script for filings.json
├── tests/
│   └── processFilings.test.ts  # node:test unit & edge-case tests
└── src/
    ├── lib/                    # Framework-agnostic data-processing layer
    │   ├── index.ts
    │   ├── types.ts
    │   ├── validation.ts
    │   ├── dateUtils.ts
    │   ├── moneyUtils.ts
    │   ├── qualityChecks.ts
    │   └── processFilings.ts
    ├── utils/
    │   └── storyFormat.ts      # Display formatters, narrative builder, edge-case presets
    ├── components/             # Responsive React UI components
    │   ├── Header.tsx
    │   ├── HeroSummary.tsx
    │   ├── FinancialCharts.tsx
    │   ├── FinancialTable.tsx
    │   ├── DataQualitySection.tsx
    │   ├── PeopleCapitalLoans.tsx
    │   ├── TimelineSection.tsx
    │   ├── InputDrawer.tsx
    │   ├── StatePanels.tsx
    │   └── Footer.tsx
    ├── App.tsx
    ├── main.tsx
    └── index.css
```
