You are refactoring a small static personal website without changing what visitors can do. Work only inside /home/claude/tsis/repo. Do NOT commit and do NOT edit tests/ (a later task updates the tests).

## Context
- Read AGENTS.md first (scope, conventions, AC-01…AC-11). Plain HTML/CSS/vanilla ES modules, CSP 'self' (no inline scripts/styles), all visible text through site/lang/{en,ru,kk}.js with identical keys, textContent only, English text in the HTML is the no-JS fallback.
- Map: site/*.html (7 pages, same header/footer), site/css/style.css, site/js/{i18n,main,contact}.js, site/lang/{en,ru,kk}.js.
- Server already running: http://127.0.0.1:8080 (serves site/). Checks: `node tests/site-checks.mjs http://127.0.0.1:8080 /tmp/claude-0/e4-results.json` (currently 34/37; K-skip, F-valid, C-console are known test-script issues — leave them).

## Refactoring tasks
1. Testability of the contact form: in site/js/contact.js extract the mailto construction into an exported pure function `buildMailtoUrl(name, email, message)` that returns the full `mailto:alt_abenov@kbtu.kz?subject=…&body=…` string (same subject/body text and encoding as now). `setupContactForm` must use it. Behaviour must stay identical.
2. Remove duplicated headings: several sections show an eyebrow paragraph AND a heading with the same dictionary key (e.g. home "Explore more", education "Completed subjects", contact "Privacy statement", interests "Achievement and extracurricular activity"). Screen readers read the same text twice. Keep the heading, remove the duplicate eyebrow (or give the eyebrow a different, existing meaningful key only if one exists). Do not invent new content.
3. No-JS fallback metadata: every page's `<title>` and `<meta name="description">` currently fall back to the generic "Altair Abenov" / "Personal website of Altair Abenov.". Make each page's fallback text equal to its English dictionary values (`meta.<page>.title`, `meta.<page>.description`).
4. Subject descriptions are tautological (e.g. ICT: "Covers information and communication technologies."). Rewrite the six non-ML descriptions in en, ru and kk as one neutral sentence about what the subject area typically covers (e.g. Databases: relational data modelling and SQL queries). Rules: describe the subject, never claim personal results, grades or projects; keep "I built machine-learning models." for ML as is. Use correct Kazakh Cyrillic (ә, ғ, қ, ң, ө, ұ, ү, һ, і) and natural Russian. Update the English fallback text in education.html to match en.js.
5. Touch targets: on screens below 768 px make the language buttons and the menu toggle at least 44×44 px (WCAG 2.5.5 target size) without overflowing at 320 px.

## Rules
- Keep IDs, data-i18n keys used by tests, file names and routes unchanged unless the task requires it; dictionaries must keep identical key sets (remove a key from all three files if it becomes unused).
- No new libraries, inline styles or scripts.
- Run the checks afterwards (expect ≥ 34/37 with only the three known test-script failures).
- Reply with: (a) what you changed per task and why, (b) the exact diff, (c) check results, (d) anything you could not verify or decided not to change.
