# Assignment Planning

Source: https://chatgpt.com/share/6b2f8c2a-d4a4-83ee-8690-094faf696613

---

## User Prompt

> [!IMPORTANT]
> [Uploaded a file]

---

## Assistant (ChatGPT)

I've received the **FileSure — Company, Internship & Take-Home Project Brief**.

I understand the context:

- **Company:** FileSure India Private Limited.
- **Role:** AI Builder Intern (6 months).
- **Take-home assignment:** *A Company's Story.*
- **Deadline:** 26 December 2026, 11:59 PM IST.
- **Tech stack:** React, TypeScript, Tailwind CSS, Vercel.
- **Evaluation:** Functionality, UI/UX, data accuracy, AI prompting skills, and your ability to explain your implementation live.

The most important thing is that this isn't just a frontend assignment. FileSure wants to see whether you can turn messy company filings into a trustworthy, easy-to-understand story.

I suggest we approach it in this order:

1. **Data investigation:** Download and thoroughly analyse the provided JSON. Identify every data inconsistency and decide how to handle it.
2. **Story design:** Decide what a business owner should understand within 60 seconds.
3. **UI/UX:** Build a polished, responsive, production-quality interface.
4. **Implementation:** Develop, test and deploy.
5. **Submission preparation:** Public GitHub repository, AI conversation history and a video walkthrough.

**One important point:** We shouldn't start designing charts or writing components before understanding the data. The hidden inconsistencies are probably a major part of the evaluation.

Let's aim to make this a project that demonstrates both your engineering ability and your AI-assisted workflow.

---

## User Prompt

> [!IMPORTANT]
> [Uploaded a file]

---

## Assistant (ChatGPT)

# FileSure take-home project: Data investigation

**JSON received — Analysis phase**

We now have the actual filings data for **Tarangini Packaging Private Limited**.

Before building the interface, we need to understand this dataset thoroughly. This is arguably the most important part of the assignment.

My recommendation is to build a **data-first application**, not a chart-first application. Every displayed number should be traceable to an original filing.

## 1. Company overview

# Tarangini Packaging Private Limited

FICTIONAL COMPANY · DATASET PROVIDED BY FILESURE

- **Incorporated:** 11 July 2016
- **Initial capital:** ₹1 lakh
- **Filings supplied:** 19 records
- **Accounts records:** 9 entries

The company starts with two directors, Meera Joshi and Arvind Rao.

Across the records:

- Farah Khan joins and Arvind Rao leaves.
- Shareholders increase from 2 to 5.
- A share allotment records ₹45 lakh raised.
- A ₹1.2 crore loan is recorded as both registered and repaid, but the dates contradict each other.

## 2. Financial data normalization

The first important problem is that financial values use three different units:

- Rupees
- Lakhs
- Crores

We should convert everything into **₹ lakh** before comparing financial performance.

For example:

- ₹18,40,000 = ₹18.4 lakh.
- ₹96.4 lakh = ₹96.4 lakh.
- ₹6.38 crore = ₹638 lakh.

Here is the normalized dataset:

| Financial year | Revenue (₹ lakh) | Profit (₹ lakh) |
|---|---:|---:|
| 2016–17 | 18.4 | -3.1 |
| 2017–18 | 96.4 | 4.1 |
| 2018–19 | 214.7 | 18.2 |
| 2019–20 | 198.3 | -22.6 |
| 2020–21 | Missing | Missing |
| 2021–22 | 412.9* | 29.8* |
| 2022–23 | 638.0 | 54.0 |
| 2023–24 | 8.91 | 0.77 |
| 2024–25 | 1,124.6 | 102.3 |

\*The revised filing is used instead of the earlier filing for 2021–22. Values are normalized, not corrected.

**Important**

The 2023–24 value is especially suspicious. Revenue drops from ₹638 lakh to ₹8.91 lakh, then rises to ₹1,124.6 lakh in 2024–25.

We must not silently change ₹8.91 lakh to another number. The original filing explicitly says **lakhs**, so we should display the reported value and flag it for verification.

## 3. Hidden data problems

I identified the following issues in the supplied records.

**1. Duplicate filing — High**

Filing ID **S1081** appears twice.

- One date: 29/10/2019
- Other date: 2019-10-29
- Same financial year, revenue and profit.

**Handling:** Treat these as one logical filing for financial calculations, but preserve both raw records in the source data.

**2. Loan chronology contradiction — Critical**

- Loan registered: 20 January 2020.
- Loan repaid: 30 June 2019.
- Both records show ₹1.2 crore and Sample Bank.

The repayment date precedes the registration date.

**Handling:** Flag as a chronology conflict. Do not assume which date is incorrect or claim the loan was successfully repaid before it was registered.

**3. Suspicious revenue collapse — Critical**

Revenue falls from ₹638 lakh in 2022–23 to ₹8.91 lakh in 2023–24, approximately 98.6%.

It then increases to ₹1,124.6 lakh in 2024–25.

**Handling:** Show reported figures, flag the unusually large movements and request source verification.

**4. Missing financial year — High**

No accounts filing is provided for 2020–21.

**Handling:** Show a visible gap in the financial timeline. Do not interpolate revenue or profit.

**5. Revised financial statements — Medium**

Two accounts filings exist for 2021–22:

- S1166: Revenue ₹402.9 lakh, profit ₹31.5 lakh.
- S1171: Revenue ₹412.9 lakh, profit ₹29.8 lakh (marked Revised).

**Handling:** Use S1171 as the latest reported version and retain S1166 as the superseded version.

**6. Inconsistent date formats — Medium**

The duplicate S1081 records use DD/MM/YYYY and ISO YYYY-MM-DD formats.

**Handling:** Parse dates into a standard internal date format while preserving original values.

## 4. Additional observations

There are a few other details worth including in the investigation:

| Observation | What it means |
|---|---|
| Initial loss | 2016–17 reports a ₹3.1 lakh loss. |
| Profitability improvement | 2017–18 reports a profit of ₹4.1 lakh. |
| Loss again | 2019–20 reports a ₹22.6 lakh loss. |
| Share allotment | 15,000 shares and ₹45 lakh raised in February 2019. |
| Shareholder growth | 2 shareholders in 2016–17, 5 in 2022–23. |
| Director change | Arvind Rao leaves and Farah Khan joins on the same date. |

These are reported events, not necessarily proof of why the company experienced financial changes.

## 5. Financial story we can tell

Based on the reported figures, the company has an interesting financial journey:

[Chart: “Revenue across financial years” — “Normalized reported revenue, in ₹ lakh. The missing year is intentionally omitted.” Data: 2016–17: 18.4 lakh; 2017–18: 96.4 lakh; 2018–19: 214.7 lakh; 2019–20: 198.3 lakh; 2021–22: 412.9 lakh; 2022–23: 638 lakh; 2023–24: 8.9 lakh; 2024–25: 1.1K lakh.]

[Chart: “Profit and loss across financial years” — “Normalized reported profit, in ₹ lakh. Negative bars indicate losses.” Data: 2016–17: -3.1 lakh; 2017–18: 4.1 lakh; 2018–19: 18.2 lakh; 2019–20: -22.6 lakh; 2021–22: 29.8 lakh; 2022–23: 54 lakh; 2023–24: 0.8 lakh; 2024–25: 102.3 lakh.]

The story in plain English:

1. The company started in 2016 and initially operated at a loss.
2. Revenue grew substantially over its first three reported financial years.
3. In 2019–20, revenue declined and the company reported another loss.
4. The company returned to profitability in 2021–22.
5. Revenue and profit increased in 2022–23.
6. The 2023–24 filing reports an unusually sharp decline.
7. In 2024–25, the reported figures show a strong recovery, with revenue of ₹11.246 crore and profit of ₹1.023 crore.

The 2023–24 anomaly means we should avoid presenting the apparent recovery as unquestionably genuine until the source filing is verified.

## 6. How I recommend handling this in code

I would implement a separate data-processing layer instead of putting normalization logic directly into UI components.

```typescript
type Filing = {
  id: string;
  form: string;
  filed: string;
  financial_year: string | null;
  unit?: "rupees" | "lakhs" | "crores";
  revenue?: number;
  profit?: number;
  revised?: boolean;
  [key: string]: unknown;
};

const UNIT_TO_LAKH = {
  rupees: 1 / 100_000,
  lakhs: 1,
  crores: 100,
} as const;

export function toLakh(value: number | undefined, unit: Filing["unit"]) {
  if (value === undefined || !unit) return null;
  return value * UNIT_TO_LAKH[unit];
}

export function normalizeFiling(filing: Filing) {
  return {
    ...filing,
    revenueLakh: toLakh(filing.revenue, filing.unit),
    profitLakh: toLakh(filing.profit, filing.unit),
  };
}
```

This is only the initial normalization layer. We should add explicit duplicate detection, revised-filing selection, missing-year handling and anomaly detection.

**Important implementation principle:** Never overwrite the original filing data. Keep raw records and create derived, normalized records for display.

## 7. Proposed page structure

I recommend this layout for the actual assignment:

## Tarangini Packaging

Company overview

Private Limited · Incorporated July 2016

# A decade of growth, with a few numbers worth checking.

A business story reconstructed from company filings.

Latest revenue

# ₹11.25 Cr

FY 2024–25

Latest profit

# ₹1.02 Cr

FY 2024–25

**Data needs attention**

6 issues identified across the supplied filings, including a duplicate, a loan chronology conflict and an unusual revenue movement.

**Company timeline**

- **2016 — Company incorporated:** Two initial directors.
- **2019 — Share allotment:** ₹45 lakh raised.
- **2020 — Board changes:** One director leaves; another joins.
- **2022–23 — Growth:** Revenue reaches ₹6.38 crore.
- **2023–24 — Unusual financial movement:** Revenue reported at just ₹8.91 lakh.
- **2024–25 — Strong reported recovery:** Revenue reaches ₹11.25 crore.

**Financial performance**

Revenue and profit charts would appear here.

**What we found in the filings**

- Duplicate filing
- Conflicting loan dates
- Missing financial year
- Revised accounts
- Unusual revenue movements
- Inconsistent date formats

*This is a structural wireframe, not the final visual design.*

## 8. What we should do next

Before moving to UI implementation, I want to establish the exact data rules:

| Decision | Recommended approach |
|---|---|
| Duplicate S1081 | Deduplicate for calculations |
| Revised FY 2021–22 | Use revised filing |
| Missing FY 2020–21 | Show a gap |
| Loan date conflict | Flag, don't resolve |
| FY 2023–24 revenue | Preserve ₹8.91 lakh and flag |
| Different units | Convert to ₹ lakh |
| Original data | Preserve unchanged |

**One correction to the overview above:** the JSON contains **10 Accounts records**, representing 9 unique account filing IDs after deduplication.

**My recommendation:** Let's complete the data-processing and validation logic first, then build the UI around verified data.

---

## User Prompt

> [!IMPORTANT]
> Here's the full picture, bro — everything that matters before we build. The task is to build one page (React + TS + Tailwind, deploy Vercel) that turns Tarangini Packaging's raw filings into a story a business owner grasps in 60 seconds, for FileSure (filesure.in — they help Indian companies stay compliant; audience = CAs, lawyers, business owners). Deadline Sat 26 Dec 11:59 PM IST, but we're building today itself. Data: filings.json, 19 records, fictional company, incorporated 11 Jul 2016, ₹1L capital, directors Meera Joshi + Arvind Rao initially. The JSON is deliberately messy and handling it is the whole point: units mix rupees/lakhs/crores (normalize, never silently fix), S1081 duplicated (29/10/2019 vs 2019-10-29), loan ₹1.2Cr Sample Bank registered 20 Jan 2020 but repaid 30 Jun 2019 (chronology impossible — flag, don't resolve), FY2020-21 missing entirely (show gap, don't interpolate), FY2021-22 revised S1171 supersedes S1166, FY2023-24 revenue ₹8.91L suspiciously collapsed from ₹638L then ₹1,124.6L in FY2024-25 (flag, don't correct), date formats inconsistent. Other facts: ₹45L raised Feb 2019 (15,000 shares), shareholders 2→5, Farah Khan replaces Arvind Rao same day. I want it to look premium, trustworthy, real-product quality — not a generic AI dashboard. Plan the build in phases, and give me the first prompt to feed my AI coding tool (Cursor/Antigravity) so it sets up the foundation properly.

---

## Assistant (ChatGPT)

Let's start with the **foundation**, not the entire application in one prompt. We want the AI coding tool to understand the project and establish a clean architecture before generating lots of components.

I'd use this as your first Cursor / Antigravity prompt.

## Prompt 1 — Project foundation and architecture

We are building a take-home project for FileSure India Private Limited called **"A Company's Story"**.

The objective is to transform raw company filing records into a beautiful, trustworthy, easy-to-understand financial story.

### 1. Project context

Company: Tarangini Packaging Private Limited

The company is fictional. All financial figures and filings are made up and provided specifically for this assignment.

The project folder is `filesure-company-story`.

Existing stack:

- React
- Vite
- TypeScript
- Tailwind CSS

First, inspect the existing project structure, package.json, installed dependencies, Tailwind configuration and current application entry point.

Do not blindly recreate the project or overwrite existing working configuration. Work with the existing setup.

### 2. Design direction

Create a premium, modern financial intelligence interface that could realistically belong to filesure.in.

Target audience:

- Chartered Accountants
- Lawyers
- Business owners
- Financial and compliance professionals

Design principles:

- Professional, trustworthy and data-focused.
- Excellent typography and visual hierarchy.
- Generous whitespace and consistent spacing.
- Restrained green accent colour associated with financial growth.
- Subtle borders, refined shadows and clean surfaces.
- Beautiful data visualization without unnecessary decoration.
- Responsive layouts designed for both mobile and desktop.

Avoid:

- Generic AI-generated dashboard aesthetics.
- Excessive gradients and glassmorphism.
- Unnecessary animations.
- Oversized decorative icons.
- Too many cards containing disconnected information.
- Fake metrics or invented business information.

The interface should feel like a real financial research product, not a student dashboard.

### 3. Proposed visual identity

Use this palette as a starting point:

- Primary dark green: #174D3A
- Secondary green: #287A55
- Light green: #EAF4EE
- Background: #F7F9F7
- Surface: #FFFFFF
- Primary text: #17231D
- Secondary text: #69766E
- Borders: #E5EBE6
- Warning: #B7791F
- Critical: #B54747

Use a consistent typography system. Prefer Inter or a similar professional sans-serif font.

### 4. Initial application structure

Prepare the application for these sections:

1. Company identity and incorporation information.
2. Executive summary with the most important financial indicators.
3. Year-by-year company timeline.
4. Revenue and profit performance visualization.
5. Important business events, including director changes, share allotment and shareholder changes.
6. Data quality and filing anomalies.
7. Methodology explaining how raw filings were processed and which records were selected or excluded.

Do not implement all these sections yet. Establish the reusable foundation first.

### 5. Architecture requirements

Organize the application into maintainable components.

Suggested structure:

```
src/
  components/
    layout/
    company/
    financial/
    timeline/
    data-quality/
    ui/
  data/
  lib/
  types/
  hooks/
  App.tsx
  main.tsx
```

Adjust this structure if the existing project has a better organization.

Requirements:

- Use TypeScript properly.
- Avoid unnecessary dependencies.
- Keep components small and reusable.
- Separate data processing from presentation.
- Create reusable design tokens and formatting utilities.
- Ensure the application has a clear responsive layout.
- Do not use mock financial data to populate the interface.

### 6. Important data-handling rules

The supplied `filings.json` is the only source of company information.

Never invent:

- Revenue or profit values.
- Company events.
- Directors or shareholders.
- Explanations for financial changes.
- Missing financial-year information.

Keep original filing records intact. Future normalization must create derived data rather than modifying source records.

All financial calculations must be traceable to their original filing IDs.

### 7. Your first task

For this first phase:

1. Inspect the existing project.
2. Understand its current configuration.
3. Establish the design system.
4. Create the application shell and responsive page layout.
5. Set up reusable typography, colours, spacing and surface styles.
6. Prepare the component architecture for the upcoming data and financial sections.

You may install a dependency only when it provides clear value. Explain why before adding unnecessary packages.

### 8. Quality expectations

Before finishing:

- Run the development build.
- Run TypeScript checks if configured.
- Fix all errors introduced by your changes.
- Verify that the layout works at desktop and mobile widths.
- Ensure there are no unnecessary placeholder sections or fake metrics.

### 9. Working approach

Do not attempt to build the entire assignment in one pass.

Inspect first, make a plan, implement the foundation and verify it.

Explain:

- What files you created or changed.
- Why you chose the architecture.
- Any existing configuration you preserved.
- Any issues you encountered.

Keep the code simple enough that I can explain and modify it during a live 30-minute interview using AI tools.

Start by inspecting the repository. Do not write code until you understand the existing setup.

## What comes after Prompt 1?

We'll build in controlled phases:

1. **Foundation and design system** — The prompt above. Establish the visual language and architecture.
2. **Data engine and anomaly detection** — Parse `filings.json`, normalize financial units, identify duplicates, handle revised accounts, missing years and conflicting dates.
3. **Executive story and financial charts** — Build the actual business narrative using validated data.
4. **Timeline and data-quality investigation** — Make company events and filing problems understandable to non-technical readers.
5. **Polish, responsiveness and testing** — Handle mobile, empty states, malformed inputs and long content.
6. **Deployment and submission** — GitHub, Vercel, AI chat export and video walkthrough.

**One important instruction:** Don't let Cursor or Antigravity rush ahead and generate the entire dashboard immediately. If the data logic is wrong, a beautiful interface will not save the submission.

After running Prompt 1, share its output or screenshots. We'll use those to prepare Prompt 2.

---

## User Prompt

> [!IMPORTANT]
> Checking the current status of that project setup.
>
> Here's where we stand, Seth. **Done:** your FileSure application is submitted, questions round cleared, project received — and now the build is set up.
>
> **Done**
> - FileSure application submitted, questions round cleared, project received
> - Project brief MD file created and saved
> - `filesure-company-story` created with data + brief inside
> - Project scaffolded, dependencies installed, production build verified
>
> **Not done yet**
> - Data-cleaning logic (dedupe, units, revised, missing year)
> - Page design + components (header, chart, timeline, data-problems section)
> - GitHub repo + Vercel deploy
> - Video walkthrough + submission (repo link, live URL, AI chats, video)
>
> **Deadline:** Saturday 26 December, 11:59 PM IST. We're well ahead.

---

## Assistant (ChatGPT)

Perfect. The project is now past the setup phase, and the production build is passing. We can move on to the most important part: **the data layer**.

I'd recommend this order:

1. **Data-cleaning and normalization** — deduplication, unit conversion, revised filings, missing years, date parsing and anomaly detection.
2. **Data-quality explanations** — make every detected issue traceable to its original filing.
3. **Page design and components** — header, company overview, financial chart, timeline, and data-problems section.
4. **Responsive testing** — desktop and mobile.
5. **GitHub + Vercel deployment**, then video and submission.

**One important decision:** Build and verify the data-processing layer before the UI. That way, the chart and timeline will be based on trustworthy derived data rather than hardcoded numbers.

We're ready for **Prompt 2: Data Processing and Data Quality Logic**.

---

## User Prompt

> [!IMPORTANT]
> after prompt 2, my ai given this:-
>
> Here's where we stand, Seth. **Done:** I've received, read, and saved the full FileSure brief and the Tarangini Packaging data story.
>
> **Done**
> - FileSure application submitted, questions round cleared, project received
> - Project brief and data-story MD files created and saved
> - `filesure-company-story` created with data + brief inside
> - Project scaffolded, dependencies installed, production build verified
>
> **Not done yet**
> - Data-cleaning logic (dedupe, units, revised, missing year)
> - Page design + components (header, chart, timeline, data-problems section)
> - GitHub repo + Vercel deploy
> - Video walkthrough + submission
>
> **Deadline:** Saturday 26 December, 11:59 PM IST. We're well ahead. Whenever you're ready, say the word and I'll start building the data-cleaning logic.

---

## Assistant (ChatGPT)

Don't give all prompts at once. Continue **one phase at a time**.

However, based on that response, your AI hasn't actually implemented Prompt 2. It has only acknowledged the project context and suggested starting the data-cleaning logic.

### What to do now

Give it a prompt that explicitly tells it to implement the data layer, not just describe the plan.

Use this as **Prompt 3**:

We are moving from project setup to actual implementation.

Do not give me another project-status summary or ask for permission to begin. Start implementing the data-processing layer now.

### Phase 1: Data processing and data quality

First, inspect the existing project structure and locate the original filings JSON file. Read the actual records before writing any logic.

Implement a clean, reusable TypeScript data-processing layer that:

1. Preserves the original raw filing records.
2. Normalizes financial values into ₹ lakh, correctly handling rupees, lakhs and crores.
3. Detects duplicate filings and excludes duplicates from financial calculations without deleting the raw records.
4. Handles revised filings by selecting the revised filing for the main financial trend while retaining the earlier filing as superseded.
5. Represents missing financial years explicitly without inventing or interpolating values.
6. Parses inconsistent date formats while retaining the original date strings.
7. Detects suspicious financial movements and chronology conflicts without silently correcting the source data.
8. Produces structured data-quality findings with severity, explanation, affected filing IDs and the handling decision.

### Important requirements

- Do not hardcode a separate financial dataset. Derive everything from the supplied JSON.
- Do not silently change any reported financial value.
- Do not assume the reason behind an unusual financial movement.
- Keep the logic readable and easy to explain in a live interview.
- Use TypeScript types and small, reusable functions.
- Avoid unnecessary dependencies.

### Verification

After implementation:

- Run the production build.
- Check the normalized financial figures against the original JSON.
- Verify duplicate and revised filing handling.
- Verify that missing years and suspicious values remain visible.
- Show me the files created or modified.
- Explain the cleaning rules and any assumptions.
- Report any issues you could not resolve from the source data.

Do not start building the UI yet. Complete and verify this data layer first.

**After it finishes:** Share its response and, ideally, the generated code or file list. I'll review whether the implementation is actually correct before we move to the UI.

**One thing:** don't let the AI claim it found nine problems without showing the actual findings and how each one was handled. The exact issue count matters less than accurate, traceable explanations.

---

## User Prompt

> [!IMPORTANT]
> can you generate an image of how our project will look like, i want a reference image, so that i can give that to my ai to build like that

---

## Assistant (ChatGPT)

[Generated image: “Shared image created with ChatGPT”]

Here's a visual reference for the FileSure project.

**Design reference generated**

The idea is a **premium financial research page**, not a traditional admin dashboard.

### What the page contains

1. **Company overview** — name, incorporation date, initial capital and filing count.
2. **Key metrics** — latest revenue, profit, shareholders and directors.
3. **Key takeaways** — a short summary of the company's journey.
4. **Financial charts** — revenue and profit trends, with the missing FY 2020–21 clearly represented.
5. **Company timeline** — incorporation, share allotment, board changes and financial milestones.
6. **Data quality insights** — duplicate filings, loan chronology conflict, unusual revenue movement, missing year and revised filings.
7. **Methodology** — how raw filings were cleaned and interpreted.

### Important things to correct when implementing

This is a visual concept, not a verified final UI. In particular:

- The image says six issues found, but don't force that count. Show all issues actually detected by your data logic.
- The revenue chart should visibly distinguish missing years from zero values.
- Don't describe the company as financially healthy just because the latest figures are positive.
- Keep suspicious figures visible and explain why they are flagged.

**My recommendation:** Use this as the visual direction, but keep the actual implementation data-driven.

---

## User Prompt

> [!IMPORTANT]
> give another example json file

---

## Assistant (ChatGPT)

I've created a second fictional company dataset using the **same JSON structure** as your original `filings.json`.

[File: **filings-example-2.json** — Aarohan Components Private Limited · 18 filing records]

### Issues intentionally included

- Duplicate filing ID with different date formats.
- Financial values in rupees, lakhs and crores.
- Revised financial statements.
- Revenue anomaly.
- Director changes.
- Share allotment and loan registration/repayment.
- Multiple financial years for trend analysis.

**How to use it:** Keep your original `filings.json` unchanged. Use this second file to test whether your data-processing logic works with another company instead of being hardcoded for Tarangini Packaging.

---

## User Prompt

> [!IMPORTANT]
> [Uploaded an image: tall screenshot of the final website]
>
> this is the final website i made. Rate it

---

## Assistant (ChatGPT)

Honestly, this is a strong result. You've built something that looks much closer to a real financial research product than a typical take-home assignment.

# 8.3/10

Overall visual and product-design rating

### What I like

1. **Visual identity — 9/10:** The deep green, cream background and restrained accent colors work really well. It feels premium and appropriate for FileSure.
2. **Information architecture — 9/10:** Company overview, financial trends, timeline, data problems, filing history and methodology are organized logically.
3. **Financial storytelling — 8.5/10:** Separate revenue and profit charts make the financial journey easier to understand.
4. **Data transparency — 9/10:** Giving data-quality problems their own dedicated section is particularly important. This is likely to impress the evaluators.
5. **Attention to detail — 8.5/10:** The filing history and individual issue explanations make the page feel complete and credible.

### What I'd improve before submission

| Area | My feedback |
|---|---|
| Mobile responsiveness | Highest priority |
| Text readability | Some content looks very small |
| Information density | The page is quite long |
| First impression | Make the one-minute company story more prominent |
| Data problems | Consider collapsible details to reduce scrolling |

**One important observation:** Your screenshot is only 335px wide. Several sections, including the financial charts and filing history, become difficult to read. Test the page carefully on an actual mobile device and ensure charts, tables and issue cards remain usable.

### My final verdict

You've done a good job with the visual direction. I particularly like that you haven't made it look like a generic AI-generated dashboard.

But remember what FileSure is evaluating:

- Does the page work?
- Are the financial figures correct?
- Did you detect the planted data problems?
- Can you explain your implementation?
- Can you modify it live during the interview?

**My advice:** Don't redesign the entire website now. Preserve this design. Focus on mobile responsiveness, readability and verifying the data logic.

The next thing I'd like to review is whether your nine detected data problems are correctly identified and explained.
