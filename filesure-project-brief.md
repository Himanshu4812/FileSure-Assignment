# FileSure — Company, Internship & Take-Home Project Brief

## 1. The company: FileSure

- **What it is:** FileSure (filesure.in) holds the official records of every Indian company and LLP — master data, directors, financials, filings and the original MCA documents — and makes them searchable, structured and usable.
- **Legal entity:** FileSure India Private Limited, incorporated 2023, Mumbai, Maharashtra. DPIIT-recognised startup (DIPP148891).
- **Founder/CEO:** Tushar Mohite. CTO: Md Nazrul Islam.
- **Team:** small, roughly 11–15 people, bootstrapped, remote-first. "A small team builds it with the best AI tools available."
- **Sector:** fintech / regulation & compliance tech.
- **Product pillars:**
  - **Search** — look up any company/LLP by name, CIN, LLPIN, PAN or GSTIN; status, incorporation date, capital, registered office, decision-makers; free ROC compliance check.
  - **Filings** — every MCA filing (annual returns, financial statements, charges), downloadable individually or all at once, refreshed from MCA.
  - **Reports / Research** — company reports with financials, charges, directors and GST in one place; deep financial analysis.
  - **Connect** — connect non-compliant businesses with CA/CS compliance professionals.
  - **Academy** — courses in finance/accounting with job opportunities.
  - **Decision-maker contacts** — unlock a director's mobile/email, call/WhatsApp from the app.
  - **New Company Leads** — companies registered yesterday matching filters, ready every morning.
  - **API + MCP connector** (api.filesure.in) — MCA data as clean JSON for developers; 3.58M+ entities, 8.4M+ directors, 151M+ filed documents, refreshed daily; works inside AI tools (Claude, Cursor, ChatGPT).
  - **Mobile app** — "FileSure: Company Search India" on the App Store; same account/wallet as the website.
- **Mission (their words):** "revolutionize compliance in India… make ROC compliance simple and accessible for every business, big or small."
- **Problem they solve:** company information is public through the MCA, but finding, organising and understanding it is complicated and time-consuming; FileSure brings it together in a searchable, structured format so businesses, professionals and researchers can make better decisions.
- **Users:** CAs, lawyers, business owners, compliance professionals, researchers, developers.

## 2. The internship opportunity

- **Role:** AI Builder Intern (WFH), FileSure India Private Limited.
- **Pay/location:** ₹-----/month, remote (India), full-time, 5 days/week.
- **Commitment given in application:** 6 months; start date 3 January 2027; daily 30-minute founder video call between 8–10 PM IST; interested in a full-time role (PPO) after the internship.
- **Work:** build and check features on FileSure's compliance product using AI coding tools, work directly with the founders, verify features in the actual desktop/mobile product and fix problems found.
- **How we got here:**
  - Applied on Internshala 23 Dec 2026 (daily batch); Tushar Mohite replied the same morning directing completion via the official careers portal (careers.filesure.in).
  - Portal application (5 steps) submitted 23 Dec 2026: details, housekeeping, "You and FileSure" (own-words answers), "How you work" (own-words answers), check & send. Confirmation: "We're reading your application. We'll email you the result, whether it's a yes or a no."
  - Same day: email received — "We enjoyed your answers. The next step is a small project: A company's story."
- **Selection process:** (1) questions → (2) take-home project (this brief) → (3) live round: 30-minute video call, share screen, change something in your own page live using AI tools while talking through it.
- **What they say they look at:** Does it work (they know every problem planted in the data)? Is it well designed? How do you prompt AI (clear asks, context, steering, not accepting the first answer)? Do you understand what you built and can explain it simply?

## 3. The take-home task: "A company's story"

- **Time:** about 3 hours. **Deadline: Saturday, 26 December 2026, 11:59 PM India time.** Submit everything from the "Send your work" tab on the project page.
- **AI policy:** "Use AI. We expect it." Any tools (Claude, ChatGPT, Cursor, Copilot…). They test how well you work with AI: how you prompt it, how you check it, and what you make with it.

### The task

Companies file forms every year, and the raw list is hard to read. Build a page that turns one made-up company's filings into a story a business owner understands in a minute. It should:

1. Show what happened to the company, year by year.
2. Show how revenue and profit changed.
3. Find the problems hidden in the data, and tell the reader how you handled them.
4. Work as well on a phone as on a laptop.
5. Start from the provided filings download (JSON) — **still to be downloaded and analysed.**

Then put the page online on any free host (GitHub Pages, Vercel, Netlify…).

### Design bar

Design counts as much as the code — as if going live on filesure.in tomorrow, for CAs, lawyers and business owners. Judged on:

- How clear and pleasant it is to use the first time, with no instructions.
- Layout, typography, spacing and colour.
- How it looks and works on a phone as well as a laptop.
- What it shows when the input is empty, wrong, or very long.

### What to send (all four required)

1. **Live link** to the page — must open for anyone, without signing in.
2. **Code repository** — public GitHub link, all code pushed.
3. **Full AI chats** — every conversation with AI for this task, unedited (share links for Claude.ai/ChatGPT; for editors like Cursor/Claude Code, export chat history into the repo and link that folder). They read them to see how you prompt.
4. **Video, 10 minutes or less** — screen + face + voice: show the page working, explain one design decision you're proud of, walk through the code, and show at least one place the AI got something wrong and how you caught it.

**Without the AI chats and the video, the project is not reviewed.**

### Next round (if shortlisted)

30-minute live video call: share screen, change something in your own page live using AI tools, talk through it. So the code must be understood well enough to modify on the spot.

## 4. Our plan

1. Download the filings JSON; analyse thoroughly and list every hidden data problem (duplicates, missing years, unit/scale errors, negative/zero values, name/date inconsistencies, restatements, outliers…) before designing.
2. Decide the story structure: headline summary → year-by-year timeline → revenue/profit visual → "problems in the data & how we handled them" section → edge states (empty/wrong/very long input).
3. Build a single responsive page (Stack: React/TypeScript/Tailwind; deploy on Vercel), design-first, filesure.in-quality.
4. Push to a public GitHub repo; deploy; verify live link opens without sign-in, on phone and laptop widths.
5. Keep this AI conversation intact for submission; note at least one genuine AI mistake caught during the build for the video.
6. Record the ≤10-minute video (screen + face + voice) with the four required parts.
7. Submit all four items from the "Send your work" tab well before 26 Dec 11:59 PM IST.
