You are improving the automated test suite of a small static personal website. Work only inside /home/claude/tsis/repo. Do NOT commit. Do NOT change files in site/ unless a test reveals a real product defect; if so, report it first in your reply and fix it only if the fix is one or two lines.

## Context
- Read AGENTS.md (AC-01…AC-11) and tests/site-checks.mjs first. Playwright is pre-installed and loaded with createRequire; npm registry is NOT reachable, so add no dependencies.
- Server already running: http://127.0.0.1:8080 (serves site/). Run: `node tests/site-checks.mjs http://127.0.0.1:8080 /tmp/claude-0/e5-results.json` (currently 34/37).
- site/js/contact.js now exports a pure `buildMailtoUrl(name, email, message)`.

## Tasks
1. Fix three false negatives in the test script (not in the site):
   - K-skip: the skip link becomes visible on focus via a CSS transition; wait for it (or check after the transition) before asserting visibility.
   - F-valid: the test tries to redefine `location.href` and crashes. Instead, (a) in the page, `import('/js/contact.js')` and assert `buildMailtoUrl` output for a sample input, and (b) submit a valid form and assert that the success note is shown and no inline error is visible (intercept navigation to the mailto: URL instead of redefining location).
   - C-console: the deliberate request to an unknown URL for the 404 test logs a 404 resource error; exclude only that expected message/URL, keep every other console error a failure.
2. Add tests:
   - F-mailto: buildMailtoUrl encodes Cyrillic, &, ?, #, % and newlines correctly (decodeURIComponent of subject/body equals the input text) and the recipient is alt_abenov@kbtu.kz.
   - F-lang-errors: inline error messages appear in ru and kk when the form is submitted empty with that language selected, and switch language when the language changes.
   - E-404-lang: 404.html?lang=kk shows Kazakh heading text from kk.js and has a link to index.html.
   - M-meta: every page's <title> and meta description change to the dictionary values for each language, and <html lang> is set to en/ru/kk.
   - T-targets: below 768 px the menu toggle and language buttons are at least 44×44 px.
3. Add `"test": "node tests/site-checks.mjs http://127.0.0.1:8080"` to package.json scripts and document how to run the tests in a short "Testing" section of README.md.

## Rules
- Keep existing check IDs and their output format; each new check prints PASS/FAIL with an ID like the existing ones.
- No new libraries. Tests must not depend on network outside 127.0.0.1.
- Reply with: (a) what you changed and why, (b) the exact diff of tests/, package.json and README.md, (c) the full check output, (d) any product defects found and anything you could not verify.
