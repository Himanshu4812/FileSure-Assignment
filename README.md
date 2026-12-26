<div align="center">

# FileSure — *A Company's Story*

**Turn messy statutory filings JSON into a crisp, trustworthy, 60-second financial dossier.**

An editorial web application and zero-dependency TypeScript data-processing engine that transforms raw Indian corporate filings into an interactive, year-by-year story — complete with unit normalization, revision trails, and radical data-quality transparency.

[![React 19](https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=000000)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Node Test](https://img.shields.io/badge/Tests-15%2F15_Passing-8b3dce?style=for-the-badge&logo=node.js&logoColor=white)](./tests/processFilings.test.ts)
[![Zero Lib Deps](https://img.shields.io/badge/Core_Lib-0_Runtime_Deps-170a2b?style=for-the-badge)](./src/lib)

<br />

<img src="./docs/hero-preview.jpg" alt="FileSure — A Company's Story hero preview showing Tarangini Packaging Private Limited dossier" width="100%" />

*Built as the AI Builder Intern take-home project for **FileSure India Private Limited** (`filesure.in`).*

---

[✨ Features](#-features) · [🔍 Data Audit Highlights](#-what-it-catches-in-the-data) · [🏗️ Architecture](#️-architecture) · [🎨 Design System](#-design-system) · [🚀 Quick Start](#-quick-start) · [📂 Project Structure](#-project-structure)

</div>

---

## 💡 The Idea

Company filings rarely arrive clean. One year is reported in **rupees**, the next in **lakhs**, another in **crores**. Dates mix `ISO` and `DD/MM/YYYY`. Filings get duplicated, revised, skipped, or arrive with impossible timelines.

Most dashboards silently average, interpolate, or hide the mess. **This one doesn't.**

Drop in any company's filings JSON and *A Company's Story* renders a calm, printed-dossier-inspired narrative where:
- Every number is normalized **without erasing the original reported value**.
- Every missing year stays **visibly blank** instead of being invented.
- Every suspicious outlier or conflicting date is **flagged openly for manual review**.
- Anyone — founder, analyst, or CA — understands the company's journey in **under a minute**.

> **Zero backend. Zero uploads to a server.** All parsing, validation, normalization, auditing, and visualization run 100% locally in your browser.

---

## ✨ Features

| Chapter | What You Get |
| :--- | :--- |
| **Poster Hero & Dossier** | Dynamic company-name typography (wraps safely for any name length), `from ⟶ to` revenue progression, tilted 3D cream **Registry Dossier** card with pointer-tracking sheen, status stamp, and barcode footer. |
| **KPI Strip & Takeaways** | Hairline-divided oversized summary metrics with viewport-triggered count-up animations, numbered plain-English key takeaways, and a deep burgundy **Critical Questions** spotlight panel. |
| **`01` Trajectory** | Full-width dark editorial SVG chart switching cleanly between **Revenue** and **Profit / Loss**, **₹ Lakhs / ₹ Crores** toggle, hatched missing-year gap, pulsing anomaly marker, crosshair readout panel, and year selector bar. |
| **`02` Timeline** | Chronological filing-by-filing history with category filters (`All`, `Accounts`, `Events`, `Annual returns`), live search, toggle to reveal excluded raw records, and expandable raw JSON inspector. |
| **`03` Audit** | 4-up audit statistics strip, severity & manual-review filter pills (`All`, `Critical`, `Warning`, `Info`, `Manual review`), smooth accordion cards with rotating `+`, dark **How we handled it** decisions, and key-value evidence grids. |
| **`04` Years** | Editorial ledger table with sticky header, right-aligned Fraunces numerals, untouched original figures alongside normalized values, hatched missing-year row, expandable revision comparisons, and **click-any-row-to-jump-into-the-chart**. |
| **`05` People, Capital & Loans** | Circular serif director avatars (active vs former), paid-up capital & share allotment ledger, and loan charge cards that spotlight chronology conflicts instead of falsely marking them repaid. |
| **`06` Methodology** | Transparent processing principles grid with an expandable deep-dive explaining normalization, deduplication, revision selection, and conservative anomaly handling. |
| **JSON Loader Drawer** | Slide-over cream drawer with drag-and-drop `.json` upload, raw JSON editor, and **6 one-click edge-case presets** to stress-test the UI instantly. |

---

## 🔍 What It Catches in the Data

Tested out of the box on the included synthetic sample dataset (*Tarangini Packaging Private Limited*, **19 raw records → 18 unique**, **10 documented findings**):

| Finding | Severity | What Happened | How We Handled It |
| :--- | :---: | :--- | :--- |
| **`S1239` (FY 2023-24)** | `CRITICAL` | Reported `₹8.91 L` revenue / `₹0.77 L` profit — a dramatic drop between `₹6.38 Cr` (FY 2022-23) and `₹11.25 Cr` (FY 2024-25). | **Kept untouched as reported.** Flagged for manual review (`DQ-007`). Never silently corrected without source proof. |
| **`S1102` / `S1190` Loan** | `CRITICAL` | Repayment (`2019-06-30`) is dated **204 days before** loan registration (`2020-01-20`). | Marked **`conflict`** — never confidently labeled `"repaid"` (`DQ-009`). Both original dates stay preserved. |
| **`S1081` Duplicate** | `WARNING` | Same `Accounts` filing appears twice using `29/10/2019` and `2019-10-29`. | Kept ISO row canonical, marked the duplicate excluded, and logged both duplicate (`DQ-001`) and non-standard date format (`DQ-002`). |
| **FY `2020-21` Gap** | `WARNING` | No `Accounts` filing exists for FY `2020-21`. | Left explicitly **`missing`** (`null`) with a hatched chart void (`DQ-005`). YoY change for FY `2021-22` is not bridged across the gap. |
| **Missing Returns** | `WARNING` | Annual returns absent for 6 financial years. | Shareholder counts left `null` rather than silently carrying forward stale numbers (`DQ-006`). |
| **`S1166` → `S1171` Revision** | `INFO` | Revised `Accounts` filing submitted for FY `2021-22`. | Selected `S1171` as active while preserving `S1166` as `superseded` with an expandable comparison row (`DQ-004`). |
| **Mixed Units** | `INFO` | Filings report in `rupees`, `lakhs`, and `crores`. | Converted cleanly to a common ₹ lakh basis while displaying original figures alongside (`DQ-003`). |

---

## 🏗️ Architecture

A **dual-target TypeScript repository** sharing one pure, zero-dependency data-processing core (`src/lib/`):

```mermaid
flowchart LR
    A["filings.json / Upload / Paste"] --> B["validatePayload()"]
    B --> C["normalizeRecord()<br/>dates & ₹ lakh units"]
    C --> D["detectDuplicatesAndConflicts()"]
    D --> E["buildFinancialYears()<br/>revisions, gaps & YoY"]
    E --> F["buildLoans / Directors / Capital"]
    F --> G["runQualityChecks()<br/>DQ-001 … DQ-010"]
    G --> H["ProcessedFilingsResult"]
    H --> I["React 19 Editorial Web UI<br/>(dist-web/)"]
    H --> J["Node CLI & node:test<br/>(dist/)"]
```

### Core Engineering Principles
- **Immutable source rows:** Every `NormalizedFiling` preserves its exact untouched `raw` object and `rawIndex`.
- **Zero-dependency core:** `src/lib/*` uses zero runtime packages and runs identically in Node CLI, unit tests, and browsers.
- **No silent assumptions:** Unknown or conflicting facts are surfaced with `requiresManualReview: true` instead of guessing intent.
- **Accessible & responsive:** Fixed desktop chapter rail, smooth scroll-spy, `≥44px` tap targets, full keyboard focus rings, and `prefers-reduced-motion` support across mobile through ultrawide displays.

---

## 🎨 Design System

Inspired by printed financial dossiers — calm, tactile, and high-contrast:

| Role | Hex | Usage |
| :--- | :---: | :--- |
| **Deep Aubergine** | `#170a2b` | Poster hero, dark Trajectory chart, Methodology & Footer |
| **Warm Canvas** | `#f2ead8` | Light chapter backgrounds & editorial reading surfaces |
| **Cream Paper** | `#faf5e9` | Registry dossier card, audit stats & elevated panels |
| **Orchid Accent** | `#8b3dce` | Primary CTAs, progress bar, active states & highlights |
| **Lilac Highlight** | `#b983e6` | Chart trend line, dark-section italics & focus accents |
| **Alert Crimson** | `#b42318` | Critical audit flags, losses, anomalies & conflict cards |

- **Display Serif:** `Fraunces` (editorial headlines, italic accents & large numerals)
- **Body Sans:** `Archivo` (clean, legible interface prose)
- **Monospace:** `IBM Plex Mono` (filing IDs, dates, kickers & tabular figures)

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 5.7, Vite 8, Tailwind CSS v4, Lucide React |
| **Charts** | Custom responsive inline SVG (zero heavy chart library) |
| **Data Engine** | Pure TypeScript (`ESM`, `NodeNext`, `strict: true`, `noUncheckedIndexedAccess: true`) |
| **Testing** | Node.js built-in `node:test` + `node:assert/strict` (4 suites, 15 tests) |
| **Deployment** | Static Vite production bundle (`dist-web/`) configured for Vercel (`vercel.json`) |

---

## 🚀 Quick Start

Make sure you have **Node.js ≥ 20** installed, then run inside `FileSure Task/`:

```bash
# 1. Install dependencies
npm install

# 2. Start the local dev server
npm run dev

# 3. Build & preview the production web app (outputs to dist-web/)
npm run build:web
npm run preview
```

### Verification & CLI Commands

```bash
# Type-check data library / CLI / tests
npm run typecheck

# Type-check web UI
npm run typecheck:web

# Build Node library, CLI & tests (outputs to dist/)
npm run build

# Run the unit & edge-case test suite (15/15 tests)
npm test

# Print full CLI verification report against filings.json
npm run verify
```

### Edge-Case Presets (Built Into the App)
Open **Load filings** in the top bar to test:
1. **Tarangini Packaging (Sample)** — full synthetic dataset with 10 real audit findings
2. **Empty filings array** — graceful zero-filing recovery state
3. **Malformed JSON** — clean syntax-error panel without crashing
4. **Wrong structure** — rejects invalid root shapes transparently
5. **Conflicting duplicate IDs** — flags diverging rows sharing an ID for manual review
6. **Very long dataset (500 rows)** — tests pagination, search & long company-name wrapping

---

## 📂 Project Structure

```text
FileSure Task/
├── docs/
│   └── hero-preview.jpg          # Hero screenshot used in this README
├── filings.json                  # Synthetic sample dataset (Tarangini Packaging Pvt. Ltd.)
├── filesure-project-brief.md     # Original assignment brief & requirements
├── index.html                    # Web app entry HTML & Google Fonts
├── package.json                  # Scripts & dependencies
├── tsconfig.json                 # Node data layer / CLI / tests TS config
├── tsconfig.app.json             # Browser React app TS config
├── vite.config.ts                # Vite 8 + React + Tailwind v4 config (→ dist-web/)
├── vercel.json                   # Vercel static deployment config
├── scripts/
│   └── verify.ts                 # CLI report runner against filings.json
├── tests/
│   └── processFilings.test.ts    # 15 unit & edge-case tests (node:test)
└── src/
    ├── App.tsx                   # Top-level app state, section order & cross-links
    ├── main.tsx                  # React DOM entry point
    ├── index.css                 # Design tokens, editorial layout & motion CSS
    ├── assets/
    │   └── corporate-building.jpg
    ├── lib/                      # Pure, zero-dependency data-processing layer
    │   ├── index.ts              # Public barrel exports
    │   ├── types.ts              # Strict TypeScript interfaces & unions
    │   ├── validation.ts         # Safe JSON & schema validation
    │   ├── dateUtils.ts          # ISO / DD-MM-YYYY / DD/MM/YYYY & Indian FY utils
    │   ├── moneyUtils.ts         # Rupees / lakhs / crores → ₹ lakh normalization
    │   ├── qualityChecks.ts      # Structured audit detectors (DQ-001+)
    │   └── processFilings.ts     # Main pipeline: dedupe, revisions, FYs, loans, directors
    ├── utils/
    │   └── storyFormat.ts        # Display formatters, narrative copy & edge-case presets
    └── components/               # Modular React presentation components
        ├── Header.tsx            # Fixed top bar, rolling nav links, chapter rail & #progress
        ├── HeroSummary.tsx       # Poster hero, dossier card, marquee, KPIs & critical box
        ├── FinancialCharts.tsx   # Dark Trajectory chapter (01) with SVG chart & readout
        ├── TimelineSection.tsx   # Filing-by-filing timeline (02) & raw JSON viewer
        ├── DataQualitySection.tsx# Audit stats, filters & accordion findings (03)
        ├── FinancialTable.tsx    # Editorial ledger table (04) linked to chart
        ├── PeopleCapitalLoans.tsx# Directors, share capital & conflict loan cards (05)
        ├── MethodologySection.tsx# Dark principles grid & method deep-dive (06)
        ├── InputDrawer.tsx       # Drag-and-drop JSON loader & preset drawer
        ├── StatePanels.tsx       # Empty & malformed-input recovery panels
        ├── RedesignPrimitives.tsx# CountUp, RegistryDossier, MarqueeStrip & ChapterHeader
        ├── MotionPrimitives.tsx  # SpotlightCard, RevealSection & BackToTopPill
        ├── OverviewInsightsSection.tsx
        └── Footer.tsx            # Transparent processing guarantee footer
```

---

## 🌐 Deployment

Ready for zero-config static deployment on **Vercel** using [`vercel.json`](./vercel.json):
- **Build command:** `npm run build:web`
- **Output directory:** `dist-web`

Works identically on Netlify, Cloudflare Pages, or GitHub Pages — just serve the `dist-web/` folder.

---

## ⚠️ Disclaimer

All figures for *Tarangini Packaging Private Limited* inside `filings.json` are **synthetic sample data** created purely for this assignment. This tool organizes and audits the supplied JSON payload; it does not independently verify statutory filings.

---

<div align="center">

**Built with precision, transparency, and editorial craft for FileSure.**

*If you found this approach to data quality interesting, feel free to explore `src/lib/` or drop in your own filings JSON.*

</div>
