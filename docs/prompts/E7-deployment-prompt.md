You are writing a post-deployment smoke test for a small static, multilingual (kk/ru/en) personal website that is now live at https://altairabenov.freedev.app (InfinityFree free hosting, Apache). Work only inside /home/claude/tsis/repo. Do NOT commit. Do NOT change anything in site/.

## Context
- Read AGENTS.md (AC-01…AC-11) and README.md ("Hosting" and "Hosted checks").
- The workspace cannot reach the live site (outbound requests are blocked), and InfinityFree's bot protection (a JavaScript challenge that sets a `__test` cookie and adds `?i=1`) blocks curl and crawlers. So hosted checks must run in a real browser on the live site.
- Facts already observed on the live site on 1 Dec 2026: http→https redirect works; unknown URLs return 404 with our 404.html; headers Content-Security-Policy, X-Content-Type-Options, Referrer-Policy and Cache-Control: no-cache (html/css/js) are sent; exactly one cookie `__test` exists and localStorage holds only `lang`.

## Task
1. Create `tests/hosted-smoke.js`: a single self-contained script that the owner pastes into the browser DevTools console while on any page of https://altairabenov.freedev.app. Using only same-origin `fetch` and the DOM (no libraries, no network outside the site), it must check and print a PASS/FAIL table (`console.table`) for:
   - H-02 unknown URL → status 404 and body contains the 404 page markup (`data-i18n="page.404.title"`);
   - H-03 each of the 7 pages returns 200, `text/html; charset=UTF-8` (case-insensitive), contains `<meta charset="UTF-8">` and `/js/main.js`;
   - H-07 security headers on index.html: CSP contains `default-src 'self'` and `form-action 'none'`; `nosniff`; Referrer-Policy present;
   - H-11 `Cache-Control: no-cache` on index.html, /css/style.css and /lang/kk.js;
   - dictionaries: fetch /lang/en.js, ru.js, kk.js, evaluate them safely (no `eval` of page HTML; it is acceptable to evaluate the three dictionary files in an isolated `new Function` scope that only assigns to a local object) and compare key sets (identical, non-empty);
   - assets: /img/altair.jpg returns 200 with an image content type and is under 100 KB (NFR-06);
   - privacy: localStorage keys other than `lang` → FAIL; number of cookies visible to JS (report the count and names only, never values).
   The script must never print cookie values, must not write anything except reading, and must finish with a one-line summary "N/M hosted checks passed".
2. Add a short "Hosted smoke test" subsection to README.md that explains how to run it (open the site, F12 → Console, paste the file, Enter) and why it is not automated from CI (bot protection).
3. Run what you can locally: `node --check tests/hosted-smoke.js`, and run the script against the local server http://127.0.0.1:8080 in Playwright (via createRequire) to show which checks pass locally and which differ only because the Python server does not use .htaccess (404 page, headers, Cache-Control).

## Rules
- No new dependencies; plain browser JavaScript; readable code with short comments.
- Reply with: (a) what you created and why each check matters, (b) the full content of tests/hosted-smoke.js and the README diff, (c) the local run output, (d) anything you could not verify.
