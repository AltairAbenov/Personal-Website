You are a careful front-end engineer fixing confirmed defects in a small static personal website. Work only inside /home/claude/tsis/repo. Do NOT commit; the owner reviews and commits.

## Context (read first)
- Requirements and conventions: /home/claude/tsis/repo/AGENTS.md (acceptance criteria AC-01…AC-11). Plain HTML/CSS/vanilla JS, no frameworks, no CDN, no inline scripts (CSP 'self'), translations only via site/lang/{en,ru,kk}.js with identical keys, textContent only.
- Repository map:
  - site/*.html — 7 pages (index, education, projects, interests, plans, contact, 404) with an identical header/footer
  - site/css/style.css — the only stylesheet
  - site/js/i18n.js — language detection (?lang → localStorage → en), applies dictionaries
  - site/js/main.js — menu toggle; site/js/contact.js — form validation + mailto
  - site/lang/en.js, ru.js, kk.js — dictionaries
  - tests/site-checks.mjs — Playwright checks (do not edit in this task)
- A local server is already running: http://127.0.0.1:8080 serves site/. Run checks with: `node tests/site-checks.mjs http://127.0.0.1:8080 /tmp/claude-0/e3-results.json`

## Confirmed defects to fix (evidence from my own test run)
1. D-02 Mobile header overflow (breaks AC-08, FR-02). At widths 320–767 px the language switcher is pushed 153 px past the right edge (`.language-switcher` has `width:100%` and `order:4` but `.header-inner` never wraps), so "Рус" and "Eng" are invisible on phones and the page scrolls horizontally. Expected: on mobile the header shows the brand and the menu toggle on the first row and the language buttons fully visible (second row is fine); no horizontal scroll at 320, 360 and 768 px.
2. D-03 Language chosen by URL is not persisted (breaks AC-02). Opening `index.html?lang=kk` and then `plans.html` (no parameter) shows the language that was last *clicked* (e.g. ru), not kk. Expected: a valid `?lang=` value is also saved to localStorage, so the language a visitor is reading always persists.
3. D-04 Low contrast (breaks NFR-03). `.card-index`, `.project-number`, `.interest-mark` use `--accent-600` (#c96b25) on white = 3.74:1 for small bold text. Expected ≥ 4.5:1 while keeping the same accent hue family.

## Rules
- Fix only these three defects, with the smallest clear change. Keep all existing behaviour, keys and texts.
- Do not add libraries, inline styles or scripts.
- After the change, run the checks and report exact results. Some checks (K-skip, F-valid) are known false negatives of the test script and are handled in a later task; say so rather than "fixing" the tests.
- Reply with: (a) root cause of each defect, (b) the exact diff of every file you changed, (c) the check output lines for R-320, R-360, R-768, L-persist, A-contrast, (d) anything you could not verify.
