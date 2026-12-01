# E3 – Debugging: complete response of the separate Claude agent (1 Dec 2026)

Tool: Claude (Anthropic) agent started from Claude Code / Cowork, general-purpose agent, model family Claude Opus 5.5. Prompt: `E3-debugging-prompt.md`.

All three defects are fixed, and R-320, R-360, R-768, L-persist and A-contrast now pass. The full run gives 34 of 37 checks passing; the three failures are K-skip, F-valid and C-console. Nothing is committed.

One thing to know first: fixing only the header was not enough for the "no horizontal scroll" checks. After the header fix, three other causes were still making pages scroll sideways, so I made three more one-line CSS fixes. They are marked below as D-02b, D-02c and D-02d so you can review them apart from the header fix.

## (a) Root causes

**D-02 Mobile header overflow (the reported cause).** Below 768 px, `.header-inner` is a flex row that never wraps. `.language-switcher { width:100% }` was therefore placed on the same line as the brand and the menu toggle, and pushed off the right edge. The fix is to let the header wrap. The switcher then drops to its own second row: brand and toggle sit at the top, and the Қаз | Рус | Eng buttons sit below them, ending at x=304 at a 320 px width.

After that fix, these pages still scrolled sideways:
- **D-02b (320/360 px):** some single words in big headings are wider than a phone screen, for example the kk page title "Қызығушылықтар" (about 387 px wide) and the ru heading "Магистерская" on plans. Headings never broke long words. The fix lets a heading break a word only when it cannot fit.
- **D-02c (320 px, ru interests):** the mobile one-column grid used `1fr`, which cannot get narrower than its longest word. "мошенничеством" plus the card padding is about 303 px, wider than the 288 px column. Changing it to `minmax(0, 1fr)` lets the heading wrap instead.
- **D-02d (768 px):** 768 px still uses the desktop header, and in ru/kk the menu, brand and language buttons need about 748 px but only 720 px is available. The menu could not shrink or wrap. Below 1020 px it can now wrap onto a second line.

**D-03 Language from the URL not saved.** When a page loaded, `initI18n()` read `?lang=` but only saved a language when a button was clicked. So `index.html?lang=kk` showed Kazakh but left the older "ru" in storage, and the next page without the parameter switched back to Russian. Now a valid `?lang=` value is saved on load, using the same storage code the buttons use.

**D-04 Low contrast.** The three small labels used `--accent-600` (#c96b25), which is 3.74:1 on white. They now use the existing `--accent-800` (#87461e), the darker shade of the same orange already used by `.eyebrow` and `.contact-label`. By my calculation that is about 7.2:1. The colour variable itself is unchanged, so borders, the focus outline and the arrows look the same.

## (b) Diff

```diff
--- a/site/css/style.css
+++ b/site/css/style.css
@@ -60,7 +60,7 @@
-h1, h2, h3 { color: var(--primary-900); line-height: 1.2; }
+h1, h2, h3 { color: var(--primary-900); line-height: 1.2; overflow-wrap: break-word; }
@@ -85,7 +85,7 @@
-.card-index, .project-number, .interest-mark { display: inline-block; color: var(--accent-600); font-size: 0.8rem; font-weight: 700; letter-spacing: 0.08em; }
+.card-index, .project-number, .interest-mark { display: inline-block; color: var(--accent-800); font-size: 0.8rem; font-weight: 700; letter-spacing: 0.08em; }
@@ -143,13 +143,15 @@
 @media (max-width: 1020px) {
   .header-inner { gap: 16px; }
+  .site-nav { min-width: 0; }
+  .site-nav ul { flex-wrap: wrap; }
   .site-nav a { padding-inline: 7px; font-size: 0.82rem; }
@@
 @media (max-width: 767px) {
   .shell { width: min(100% - 32px, 1120px); }
-  .header-inner { min-height: 68px; }
+  .header-inner { flex-wrap: wrap; row-gap: 0; min-height: 68px; }
@@ -166,7 +168,7 @@
-  .subject-grid, .interest-grid, .timeline-grid { grid-template-columns: 1fr; }
+  .subject-grid, .interest-grid, .timeline-grid { grid-template-columns: minmax(0, 1fr); }

--- a/site/js/i18n.js
+++ b/site/js/i18n.js
@@ -72,12 +72,16 @@
-function selectLanguage(language) {
+function storeLanguage(language) {
   try {
     window.localStorage.setItem('lang', language);
   } catch {
     // The site still works if browser storage is unavailable.
   }
+}
+
+function selectLanguage(language) {
+  storeLanguage(language);
   const url = new URL(window.location.href);
@@ -85,7 +89,9 @@
 export function initI18n() {
-  const language = languageFromUrl() || readStoredLanguage() || 'en';
+  const urlLanguage = languageFromUrl();
+  if (urlLanguage) storeLanguage(urlLanguage);
+  const language = urlLanguage || readStoredLanguage() || 'en';
```

No HTML, dictionary or test files were changed.

## (c) Check output

```
PASS  R-320  No horizontal scroll at 320px on 7 pages x 3 languages
PASS  R-360  No horizontal scroll at 360px on 7 pages x 3 languages
PASS  R-768  No horizontal scroll at 768px on 7 pages x 3 languages
PASS  L-persist  Language persists via localStorage on a page opened without ?lang
PASS  A-contrast  Text contrast is at least 4.5:1 for main text styles
34/37 checks passed
```

R-1366, R-menu, L-links, D-keys and all the S-/L-/F-empty checks still pass. With the header fix alone, the run gave R-320 at 67 px overflow, R-360 at 27 px and R-768 at 4 px; the three extra fixes brought those to zero. I also checked D-03 directly in a browser: click Рус, open `index.html?lang=kk`, then `plans.html` → the page is in kk.

## (d) Not verified or still open

- **K-skip and F-valid** still fail. These are the false negatives in the test script you said a later task will handle, and I did not touch the tests. F-valid's own output shows the test failed to set up ("Cannot redefine property: href"), so it never checked the form.
- **C-console** still fails on one "404 (File not found)" message, and this was not in your list of known issues. In my own run, the only 404 response was the deliberate request for an unknown URL, which is expected for the 404 test. I did not confirm that this is the request C-console caught inside the test script's run.
- **Visual effects:** in ru/kk, the desktop menu between 768 and about 1020 px may now wrap onto two lines instead of overflowing. A very long heading word on a narrow phone now breaks in the middle without a hyphen. I checked the layout through measurements only, not screenshots.
- **Browsers:** everything ran in Playwright Chromium only. Firefox, Safari and real phones were not tested.
