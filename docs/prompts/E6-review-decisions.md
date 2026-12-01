# E6 – Decisions on the agentic review (1 Dec 2026)

The reviewer: a fresh Claude agent with no prior context. It changed no files (prompt: `E6-review-prompt.md`; complete response: `E6-review-response.md`).
I verified every finding myself before acting on it. The evidence is in `docs/evidence/e6-check-results.json` (50/50 automated checks plus 1 manual check) and in screenshots `e6-*.png`. The browser checks were run with Playwright.

| # | Finding (severity) | Decision | What I did and the evidence |
|---|---|---|---|
| 2 | E-404-local always passes (medium) | **Accepted** | The check is now printed as `MANUAL E-404-host` and is no longer counted as a pass. A curl check on the hosted site is added to README "Hosted checks". |
| 4 | `--neutral-500` #71808a is 4.07:1 (medium) | **Accepted** | Changed to #5f6d76 (5.34:1 on white), the value the reviewer proposed. Verified with the computed style. |
| 5 | AGENTS.md lacks the facts; `npm run dev/build` fail and the build would drop 6 pages; README is out of date (medium) | **Accepted** | Removed Vite (a leftover of the Bolt starter). Added `npm start` (Python server) and `npm test`. Copied the Facts block into AGENTS.md. Updated README (htdocs/, portrait, hosted checks). Added test-results.json to .gitignore. |
| 6 | HTTPS redirect may loop behind a proxy (medium/low) | **Accepted (partly)** | Added `RewriteCond %{HTTP:X-Forwarded-Proto} !https`. HSTS is not added. The www redirect and whether the headers are sent will be checked on the live host with curl. |
| 7 | Three `role="alert"` errors are announced at once (low/medium) | **Accepted** | Removed `role="alert"`. Errors stay linked through `aria-describedby`, and focus moves to the first invalid field. `[role=alert]` count is now 0. |
| 8 | Escape leaves focus on a hidden menu link (low) | **Accepted** | When focus was inside the open menu, Escape now returns it to `#nav-toggle`. Verified at 360 px: activeElement = nav-toggle, aria-expanded = false. |
| 9 | The ↗ arrow is lost after translation (low) | **Accepted** | `data-i18n` moved to an inner span. kk text: "Жобаны GitHub-та көру ↗". |
| 10 | Hidden h2 followed by h2 card titles (low) | **Accepted** | Card titles are now h3 (the outline on the projects page is 1-2-3-3-2). Their CSS size is kept, and the screenshot looks identical. |
| 11 | Language buttons lack `lang` and full names (low) | **Accepted** | Added `lang="kk/ru/en"` and `aria-label` Қазақша / Русский / English on all 7 pages. |
| 3 | Without JavaScript the form puts the visitor's data in the URL (medium) | **Corrected** | The suggested `hidden` attribute alone does not work, because `.contact-form { display: grid }` overrides it, so the form would still be visible. I added `.contact-form[hidden] { display: none; }` in addition. Verified with JavaScript off: the form is not visible and the noscript note gives the e-mail address. With JavaScript on, the form is visible. |
| 1 | The privacy statement would be false on InfinityFree, which sets a `__test` cookie and keeps logs (high) | **Corrected** | The reviewer's evidence came from forum posts (judgement only). Instead of naming a specific cookie that I had not verified, I wrote the statement in en/ru/kk as: the site itself sets no cookies; the free host may set a technical cookie for bot protection and keeps standard server logs. Then I checked the live site (1 Dec 2026): it sets exactly one cookie, `__test`, and its first visit adds `?i=1`. The site itself stores nothing. After that check the statement names the cookie in all three languages. The reviewer's finding was right; only the evidence had to come first. |
| 12 | Long mailto URLs (1000 Cyrillic chars) may fail in some mail programs; lower maxlength to 300 (low) | **Rejected** | The 10–1000 character limit comes from the requirements (FR form rule, AC-06), and the finding is judgement only, with no client that failed. The e-mail address is also shown as a direct link next to the form. Kept as a known limitation. |
| 13 | Menu text, duplicated header/footer, `connect-src`/`font-src` (low) | **Rejected / no change** | These are harmless or by design: with no build step, the header is copied into each page (design decision D2). Only the test-results.json ignore rule was taken from this item. |

Summary: 9 accepted, 2 corrected, 2 rejected.
