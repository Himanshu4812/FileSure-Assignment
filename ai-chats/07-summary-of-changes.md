# Plain-Language Project Updates

This explains, in everyday language, what has changed, what you can now do, and what problem each change solved.

This document stays in step with our technical record and uses the exact same change numbers.

---

### Change 1: Set up a shared project notebook and handover guide

* **What changed:** We reviewed the entire project from top to bottom and put together a clear set of notes covering what has already been built, what still needs to be done, the rules we are following to keep the numbers honest, any small issues we spotted, and the results of our checks.
* **What you can now do:** You can switch between different helpers at any time, and each new helper can pick up right where the last one left off without repeating work, guessing, or accidentally changing important company numbers.
* **What problem it solved:** Without a single shared record, important context and choices can get lost between work sessions. These notes are also kept outside the main project folder so private planning notes do not get shared publicly by mistake.
* **Any action needed from you:** No action is needed right now. When you are ready, let us know if you would like to start building the web page next.

---

### Change 2: Built the interactive company story web page

* **What changed:** We built the complete, mobile-friendly web page that turns the company's raw records into a story anyone can understand in a minute. It includes a plain-English opening summary, interactive year-by-year charts and tables, a dedicated section explaining every data issue and how it was handled, sections for directors, funding, and loans, a searchable timeline of every event, and a built-in drawer to upload your own file or test edge cases like empty files, broken text, and very large records.
* **What you can now do:** You can open the page on either a phone or a laptop, switch figures between lakhs and crores, hover or tap any year to check its original reported numbers, compare revised accounts against the earlier filing, jump straight to flagged problems, and safely view a visual "what-if" comparison for the unusual year without ever changing the real numbers.
* **What problem it solved:** Reading raw company records directly is slow and makes it easy to miss duplicate entries, mixed money units, missing years, or date conflicts. Everything is now clearly organized, honest about gaps, and ready to publish online.
* **Any action needed from you:** Please open the live preview link to review how it looks and behaves on your laptop and phone, and let us know if you want any adjustments before publishing it online.

---

### Change 3: Tidy up which files get shared before first upload

* **What changed:** We updated the project's "do not upload" list so it also leaves out temporary deployment links, build and test helper files, and Windows folder-tidy files. We kept the assignment brief in the shared files, as you asked.
* **What you can now do:** You can safely make the first upload of the project without accidentally including bulky build folders, local tool links, or computer clutter.
* **What problem it solved:** It prevents private local-only files and generated folders from cluttering or leaking into the shared project when it goes onto GitHub.
* **Any action needed from you:** No action is needed right now. When you are ready, you can make the first commit and upload the project.

---

### Change 4: Gave the company story a complete, polished redesign

* **What changed:** We rebuilt the look of the page from top to bottom in a calm green-and-white style. The top now opens with a company-building photo, a clear plain-English summary, four large headline number cards, key takeaways, and a prominent reminder of anything that needs checking. The yearly charts sit side by side with a cleaner layout, and a new overview shows the company's key milestones alongside a short summary of the data checks. The detailed year table, audit cards, event timeline, directors/capital/loans sections, upload panel, and page footer all received matching styling, and we added a clear "how we built this story" section at the bottom. We also fixed the mobile layout so nothing spills off the side on a phone.
* **What you can now do:** You can review the full company story comfortably on a laptop or phone. All the same controls still work — switching between sales and profit views, changing between lakhs and crores, tapping any year for its original reported numbers, checking the optional "what-if" view for the unusual year, jumping straight to a warning, searching the timeline, and loading your own file or test examples.
* **What problem it solved:** The information is now much easier to scan and looks presentation-ready, while every original number and warning stays exactly as it was. Nothing was changed to make the figures look better; missing years and suspicious values are still shown honestly, and the phone layout no longer cuts content off.
* **Any action needed from you:** Please open the preview at `http://127.0.0.1:4173/` on your laptop and phone to review the new look. When you are happy with it, you can make the first GitHub upload and publish the page online; let us know if you would like any final visual adjustments or fixes before then.

---

### Change 5: Upgraded the website look to a sharper editorial design

* **What changed:** Using your reference page as inspiration, we gave the entire website a richer, more distinctive look — warm ivory paper backgrounds paired with deep forest-green headers, crisp thin borders, sharper corners, and an upgraded set of fonts (bold editorial headings, clean body text, and crisp aligned numbers). The top banner now stretches edge to edge with a subtle grid overlay and overlapping headline cards right below it. We also added a thin reading-progress bar at the top, colored side markers on data-quality cards so serious items stand out immediately, a cleaner dark viewer for raw filing records, and subtle paper-dot shading on the methodology section.
* **What you can now do:** You get a much more memorable, magazine-like financial report experience while every single button, chart toggle, filter, search box, upload panel, and warning works the exact same way as before.
* **What problem it solved:** The page now looks unique and crafted rather than like a generic dashboard, without changing a single number, calculation, or data warning underneath.
* **Any action needed from you:** Please preview the updated site (run `npm run dev` or `npm run preview` inside `FileSure Task/`) and let us know if you'd like any tweaks to colors, spacing, or typography.

---

### Change 6: Fixed the company name looking cut off at the bottom

* **What changed:** We switched the company name title to a cleaner, easier-to-read font and added extra spacing between wrapped lines and underneath the text (and relaxed the tight spacing in the header logo text and empty-state title too).
* **What you can now do:** Any company name loaded from a JSON file — including long names with letters like `g`, `p`, `y`, `q`, or `j` — now renders clearly with no clipped or cramped bottoms.
* **What problem it solved:** The previous decorative heading font with tight line spacing made the bottom strokes of letters in the company name look squeezed or cut off.
* **Any action needed from you:** Refresh the preview page to confirm the company name looks sharp and clear.

---

### Change 7: Added subtle animations, spotlight hover cards, and editorial polish

* **What changed:** We added interactive finishing touches inspired by modern showcase websites: soft glowing hero accents, a slow scrolling summary ribbon beneath the banner (which pauses when hovered), gentle mouse-following highlights on the headline number cards and methodology cards, numbered section labels (`01` through `07`), smooth fade-in reveals as you scroll down, and a floating "Top" button to jump back up quickly.
* **What you can now do:** The page feels smoother, livelier, and more distinctive as you browse, while respecting reduced-motion accessibility settings and keeping every calculation and warning exactly the same.
* **What problem it solved:** Elevates the site from a static clean report to a polished, memorable showcase without cluttering the numbers or slowing anything down.
* **Any action needed from you:** Open or refresh the preview (`npm run dev` or `npm run preview` inside `FileSure Task/`) to experience the new motion and hover polish.

---

### Change 8: Laid the new colour and font foundation for the Awwwards-style redesign

* **What changed:** We started the full visual redesign against the approved reference file (`Filesure Awwwards Prototype.html`). The site now loads the reference fonts (Fraunces for editorial headings, Archivo for body text, IBM Plex Mono for numbers), uses the reference colour palette throughout (warm paper background, deep aubergine hero sections, orchid/purple accents), and gains the reference's animated film-grain texture, a thin reading-progress bar at the top, purple text-selection highlight, and consistent 44px minimum button height for touch accessibility.
* **What you can now do:** Every existing screen automatically picks up the new palette and fonts � no numbers, warnings, or interactions changed.
* **What problem it solved:** Gives the whole app one consistent, single-source design foundation before we restyle individual sections, so nothing looks mismatched halfway through.
* **Any action needed from you:** None yet � this is step 1 of the redesign. Sections (header, hero, chapters, footer) will be restyled next; we'll ask for a full review when the redesign is complete.

---

### Change 9: Added the foundation chrome for the Awwwards-style redesign

* **What changed:** We finished the global chrome pieces the redesign needs: a fixed chapter rail on the left (with the active chapter highlighting as you scroll), a thin orchid reading-progress bar at the top, the "Load filings" button now pulls slightly toward your cursor (magnetic effect) and sweeps its fill on hover, and an animated film-grain texture over the page.
* **What you can now do:** The page has the same global motion and navigation behaviour as the reference; every number, warning, and calculation still comes from your data exactly as before.
* **What problem it solved:** Gave the app the shared global chrome (rail, progress bar, magnetic button, grain) before the per-section restyles begin.
* **Any action needed from you:** None. The next step is the hero, marquee, KPI count-up, and key takeaways/critical panel restyle.


### Change 10: Finished the new editorial dossier design
* **What changed:** The entire company-story page now matches the reference prototype design from top to bottom — including the deep plum poster hero with the tilted registry dossier card, scrolling marquee, large count-up summary figures, deep burgundy critical-items panel, dark interactive revenue/profit chart chapter, filing-by-filing timeline, expandable data-quality audit accordion, ledger-style year-by-year table (clicking a row jumps to that year in the chart), board/capital/loans section, dark methodology section, and updated JSON upload drawer and footer.
* **Why it matters:** The page now reads like a polished financial dossier while keeping every number, warning, missing year, and original filing completely untouched.
* **Any action needed from you:** Please open the app to review the new look across desktop and mobile, then commit/push when happy.

### Change 11: Footer, chart spacing, and navbar scroll fixes
* **What changed:** Cleaned up the footer to match the reference design (and ensured the floating back-to-top button hides near the bottom so it never overlaps the footer link), separated **Revenue** and **Profit / Loss** into a single spacious chart with a toggle instead of placing both side by side, and adjusted the scroll offset so navbar links land cleanly higher up on each section.
* **Why it matters:** Cleaner visual balance at the bottom of the page, much easier-to-read charts, and accurate section landing when jumping from the top bar.
* **Any action needed from you:** Refresh the preview to confirm all three look right.

### Change 12: Fixed mobile left-edge alignment on summary & takeaways
* **What changed:** Fixed a spacing rule where the vertical section padding accidentally cancelled out the left/right margins on the KPI summary strip and Key Takeaways section, especially visible on phones. Also tightened mobile spacing for small screens so text stays comfortably centered with breathing room on both sides.
* **Why it matters:** The page now sits evenly centered with balanced margins across mobile, tablet, and desktop widths.
* **Any action needed from you:** Refresh on your mobile view to confirm the alignment looks right.

### Change 13: Removed the "Compare ×100 ref" button
* **What changed:** Removed the small "Compare ×100 ref" button from the row of chart controls on the financial trajectory chapter. Every other control, chart, year selector, note, and link next to it is exactly as it was.
* **Why it matters:** The button added clutter and was not needed; the reported numbers and all data-quality warnings are unchanged.
* **Any action needed from you:** Refresh the page and confirm the chart controls row looks clean.

### Change 14: Updated the project README with preview image
* **What changed:** Replaced the basic `README.md` with a polished, engaging overview featuring your hero screenshot, clear feature highlights, what data problems the app catches, an architecture diagram, design colors and fonts, full project structure, tech stack, and simple setup/run commands.
* **Why it matters:** Anyone visiting the repository can immediately see how the project looks, what problem it solves, and how to run it.
* **Any action needed from you:** None — the website code was not changed at all.
