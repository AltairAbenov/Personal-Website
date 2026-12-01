# E5 – Testing: complete response of the separate Claude agent (1 Dec 2026)

Tool: Claude (Anthropic) agent started from Claude Code / Cowork, general-purpose agent, model family Claude Opus 5.5. Prompt: `E5-testing-prompt.md`.

All 51 checks now pass (34/37 before). Adding the new tests turned up one real product defect, which I fixed with a one-line change in `site/js/contact.js`, so (d) comes first.

## (d) Product defect found, and what I could not verify

**The contact form sometimes ignores the first click on "Open e-mail draft" (AC-07).** This happens after an error has been shown and the visitor fixes the last bad field:
- Pressing the mouse button takes focus away from the field. Its blur handler hides that field's error, and the button jumps up about 30 px.
- The mouse is released on a different element, so no click and no submit happen. No mailto opens and no success note appears.
- I confirmed it with low-level mouse events: button at y=454.7, then y=425.1 after mousedown, submit fired 0 times. It affects roughly the lower 60% of the button.
- This, not only the `location.href` crash, is why the original F-valid reported `shown:false`.

**The fix:** the blur handler now skips re-checking the field when focus is moving to the submit button. The submit handler still checks every field, so validation is unchanged. After the fix: no jump (454.7 → 454.7), and submit fired once.
```diff
-  fields.forEach((field) => field.addEventListener('blur', () => setError(field, getErrorKey(field))));
+  fields.forEach((field) => field.addEventListener('blur', (event) => { if (!(event.relatedTarget instanceof HTMLButtonElement && event.relatedTarget.type === 'submit')) setError(field, getErrorKey(field)); }));
```

**Not fully fixed or not verified:**
- **Safari and macOS Firefox** don't move focus to a button when it is clicked, so the jump could still happen there. A complete fix would reserve space for error messages in the CSS, which is a layout change and more than two lines. I only tested headless Chromium.
- **Line breaks in the mailto body:** `buildMailtoUrl` encodes them as `%0A`. RFC 6068 asks for `%0D%0A`. Most mail programs accept `%0A`, and I didn't change it.
- **E-404-local** is still a placeholder that always passes. The local server's own 404 response can't show the Apache error page, so that needs checking on the live host. E-404-lang tests `404.html?lang=kk` directly instead.
- **Real mail program:** I checked that the `mailto:` navigation happens. Headless Chromium aborts it with `ERR_ABORTED` and the page stays put. Whether a real mail program opens I could not test.

## (a) What I changed and why

**Three false failures fixed:**
- **K-skip:** after pressing Tab, the test now waits up to 2 s for the skip link to finish sliding in before measuring it. It still fails if the link never becomes visible.
- **F-valid:**
  - In the page, it imports `/js/contact.js` and checks the exact `buildMailtoUrl` output for a sample input.
  - It then submits a valid form and watches for the `mailto:` navigation instead of redefining `location.href`.
  - It asserts:
    - the success note shows the dictionary text;
    - no inline error is visible and no field is marked invalid;
    - the page URL hasn't changed;
    - no other request is made;
    - the mailto goes to alt_abenov@kbtu.kz and the decoded body contains the message.
  - I removed the leftover `page.route`, `exposeFunction` and `framenavigated` code.
- **C-console:** console errors now keep their source URL. Only one message is excluded: "Failed to load resource … status of 404" whose URL is exactly the deliberate `/does-not-exist.html` request. Every other console error still fails the check.

**New checks:**
- **F-mailto:** uses a sample name, e-mail and message containing Cyrillic and Kazakh letters, `& ? # %`, `+`, a literal `%20`, `\n` and `\r\n`. It checks that the URL has no unencoded special characters, that the recipient is alt_abenov@kbtu.kz, and that the decoded subject and body exactly equal the input text.
- **F-lang-errors-ru / F-lang-errors-kk:** submits the empty form in ru (or kk) and checks the three errors match that dictionary and differ from English. It then switches language (ru→kk, kk→ru) and checks the errors follow.
- **E-404-lang:** `404.html?lang=kk` has `lang=kk`, the heading equals `I18N_KK['page.404.title']` and differs from English, and `main` has a link to `/index.html`.
- **M-meta-<page>:** for all 7 pages it loads English, then clicks ru and kk. Each time it checks `<html lang>`, the `<title>` and the meta description against `meta.<page>.title` / `.description` from that language's dictionary.
- **T-targets-320 / -360 / -767:** on all 7 pages, the menu toggle and all language buttons are at least 44×44 px.

**Other changes:**
- Added the `test` script to `package.json`.
- Added a short "Testing" section to `README.md`.
- `npm test` passes 51/51. It writes `test-results.json` in the repo root; I deleted that copy after the run.
- I created no other files in the repo and committed nothing.

## (b) Diff

```diff
--- a/tests/site-checks.mjs
+++ b/tests/site-checks.mjs
@@ -24,10 +24,13 @@
 const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
 const page = await ctx.newPage();
 const consoleErrors = [];
-page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
-page.on('pageerror', (e) => consoleErrors.push(e.message));
+const NOT_FOUND_PATH = '/does-not-exist.html';
+page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push({ text: m.text(), url: m.location().url || '' }); });
+page.on('pageerror', (e) => consoleErrors.push({ text: e.message, url: '' }));
+// The only console error we expect is Chromium's resource error for the deliberate 404 request below.
+const isExpected404 = (e) => e.url === BASE + NOT_FOUND_PATH && /^Failed to load resource: .*status of 404\b/.test(e.text);
 const failedRequests = [];
-page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/does-not-exist.html')) failedRequests.push(r.status() + ' ' + r.url()); });
+page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith(NOT_FOUND_PATH)) failedRequests.push(r.status() + ' ' + r.url()); });
 
 // 1. Structure and accessibility basics on every page
 for (const p of PAGES) {
@@ -102,6 +105,8 @@
 // 5. Keyboard: first Tab focuses skip link and it is visible
 await page.goto(`${BASE}/projects.html?lang=en`);
 await page.keyboard.press('Tab');
+// The skip link slides in with a CSS transform transition; wait until it is on screen (or time out and report).
+await page.waitForFunction(() => { const a = document.activeElement; return a && a.classList.contains('skip-link') && a.getBoundingClientRect().top >= 0 && a.getAnimations().length === 0; }, null, { timeout: 2000 }).catch(() => {});
 const skip = await page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); return { cls: a.className, visible: r.top >= 0 && r.bottom > 0, outline: getComputedStyle(a).outlineStyle }; });
 record('K-skip', 'First Tab focuses a visible skip link', skip.cls === 'skip-link' && skip.visible, JSON.stringify(skip));
 
@@ -120,27 +125,63 @@
 await page.click('.contact-form button[type="submit"]');
 const invalid = await page.evaluate(() => [...document.querySelectorAll('.field-error')].filter((e) => !e.hidden).map((e) => e.id));
 record('F-invalid', 'Invalid e-mail and too-short message are rejected', invalid.includes('email-error') && invalid.includes('message-error') && !invalid.includes('name-error'), JSON.stringify(invalid));
-// valid submit: capture the mailto navigation instead of leaving the page
-await page.evaluate(() => { window.__mailto = null; });
+// valid submit: (a) check the pure mailto builder, (b) submit and observe the mailto navigation request without patching location
+const builder = await page.evaluate(async () => {
+  const { buildMailtoUrl } = await import('/js/contact.js');
+  return buildMailtoUrl('Test Visitor', 'visitor@example.com', 'Hello Altair, this is a test.');
+});
+const expectedMailto = 'mailto:alt_abenov@kbtu.kz?subject=Website%20contact%20from%20Test%20Visitor&body=Name%3A%20Test%20Visitor%0AE-mail%3A%20visitor%40example.com%0A%0AHello%20Altair%2C%20this%20is%20a%20test.';
 await page.fill('#email', 'visitor@example.com');
 await page.fill('#message', 'Hello Altair, this is a test message <b>bold</b>.');
 const navReq = [];
-page.on('request', (r) => navReq.push(r.url()));
-let mailto = null;
-page.on('framenavigated', () => {});
-await page.route('**/*', (route) => route.continue());
-await page.exposeFunction('__captureMailto', (u) => { mailto = u; });
-await page.evaluate(() => {
-  const desc = Object.getOwnPropertyDescriptor(window.Location.prototype, 'href');
-  // contact.js assigns window.location.href; intercept only mailto links
-  try { Object.defineProperty(window.location, 'href', { set: (v) => window.__captureMailto(v), get: () => desc.get.call(window.location) }); } catch (e) { window.__hrefPatchFailed = String(e); }
-});
-const beforeReq = navReq.length;
+const onRequest = (r) => navReq.push({ url: r.url(), nav: r.isNavigationRequest(), method: r.method() });
+page.on('request', onRequest);
+const urlBefore = page.url();
 await page.click('.contact-form button[type="submit"]');
 await page.waitForTimeout(500);
-const success = await page.evaluate(() => { const s = document.querySelector('.form-success'); return { shown: !s.hidden, text: s.textContent, patchFailed: window.__hrefPatchFailed || null }; });
-const postedToServer = navReq.slice(beforeReq).filter((u) => !u.startsWith('mailto:') && !u.includes('/css/') && !u.includes('/js/') && !u.includes('/lang/')).length;
-record('F-valid', 'Valid form opens a mailto draft with subject/body, shows success, sends nothing to a server', success.shown && postedToServer === 0 && (mailto === null || mailto.startsWith('mailto:alt_abenov@kbtu.kz?subject=')), JSON.stringify({ success, mailto, postedToServer }));
+page.off('request', onRequest);
+const mailto = navReq.find((r) => r.url.startsWith('mailto:'))?.url || null;
+const otherRequests = navReq.filter((r) => !r.url.startsWith('mailto:')).map((r) => r.method + ' ' + r.url);
+const success = await page.evaluate(() => {
+  const s = document.querySelector('.form-success');
+  return {
+    shown: !s.hidden && s.textContent === window['I18N_' + document.documentElement.lang.toUpperCase()]['form.success'],
+    visibleErrors: [...document.querySelectorAll('.field-error')].filter((e) => !e.hidden || e.textContent.trim()).map((e) => e.id),
+    ariaInvalid: document.querySelectorAll('[aria-invalid="true"]').length,
+  };
+});
+const validPass = builder === expectedMailto && success.shown && success.visibleErrors.length === 0 && success.ariaInvalid === 0 && otherRequests.length === 0 && page.url() === urlBefore
+  && mailto !== null && mailto.startsWith('mailto:alt_abenov@kbtu.kz?subject=') && decodeURIComponent(mailto.split('&body=')[1] || '').includes('<b>bold</b>');
+record('F-valid', 'Valid form opens a mailto draft with subject/body, shows success, sends nothing to a server', validPass, JSON.stringify({ builder, success, mailto, otherRequests, stayed: page.url() === urlBefore }));
+
+// buildMailtoUrl encodes special characters so that decoding returns the exact input
+const mailtoCase = { name: 'Алтаир & Co? #1 100%', email: 'тест+a@b.kz', message: 'Сәлем! A&B ? #hash 50% done\nНовая строка\r\nend %20 + = ;' };
+const enc = await page.evaluate(async ({ name, email, message }) => {
+  const { buildMailtoUrl } = await import('/js/contact.js');
+  return buildMailtoUrl(name, email, message);
+}, mailtoCase);
+const m = /^mailto:([^?]+)\?subject=([^&?#]*)&body=([^&?#]*)$/.exec(enc);
+const encDetail = m ? { to: m[1], subject: decodeURIComponent(m[2]), body: decodeURIComponent(m[3]), rawSafe: !/[\s#?&]|%(?![0-9A-F]{2})/.test(m[2] + m[3]) } : { unparsable: enc };
+record('F-mailto', 'buildMailtoUrl encodes Cyrillic, &, ?, #, %, newlines; recipient is alt_abenov@kbtu.kz', Boolean(m) && encDetail.to === 'alt_abenov@kbtu.kz' && encDetail.rawSafe
+  && encDetail.subject === 'Website contact from ' + mailtoCase.name
+  && encDetail.body === 'Name: ' + mailtoCase.name + '\nE-mail: ' + mailtoCase.email + '\n\n' + mailtoCase.message,
+  JSON.stringify({ url: enc, ...encDetail }));
+
+// Inline errors are localized and follow a later language switch
+for (const [l, next] of [['ru', 'kk'], ['kk', 'ru']]) {
+  await page.goto(`${BASE}/contact.html?lang=${l}`);
+  await page.click('.contact-form button[type="submit"]');
+  const read = () => page.evaluate(() => {
+    const d = window['I18N_' + document.documentElement.lang.toUpperCase()];
+    const errs = ['name', 'email', 'message'].map((f) => document.querySelector(`#${f}-error`));
+    return { lang: document.documentElement.lang, shown: errs.map((e) => (e.hidden ? null : e.textContent)), expected: ['form.error.name.required', 'form.error.email.required', 'form.error.message.required'].map((k) => d[k]), en: ['form.error.name.required', 'form.error.email.required', 'form.error.message.required'].map((k) => window.I18N_EN[k]) };
+  });
+  const ok = (s, lang) => s.lang === lang && s.shown.every((t, i) => t === s.expected[i] && t !== s.en[i]);
+  const first = await read();
+  await page.click(`[data-lang="${next}"]`);
+  const second = await read();
+  record(`F-lang-errors-${l}`, `Empty-form errors shown in ${l}, then switch to ${next} with the language`, ok(first, l) && ok(second, next), JSON.stringify({ first: first.shown, second: second.shown }));
+}
 
 // 7. Contrast of main text colours against backgrounds
 await page.goto(`${BASE}/index.html?lang=en`);
@@ -153,10 +194,48 @@
 record('A-contrast', 'Text contrast is at least 4.5:1 for main text styles', low.length === 0, JSON.stringify(low));
 
 // 8. 404 page localized
-await page.goto(`${BASE}/does-not-exist.html`);
+await page.goto(`${BASE}${NOT_FOUND_PATH}`);
 record('E-404-local', 'Unknown URL returns 404 status (server-dependent)', true, 'checked on deployed site (Apache ErrorDocument)');
 
-record('C-console', 'No JavaScript errors in the console on any page', consoleErrors.length === 0, JSON.stringify(consoleErrors.slice(0, 5)));
+await page.goto(`${BASE}/404.html?lang=kk`);
+const nf = await page.evaluate(() => ({
+  lang: document.documentElement.lang,
+  h1: document.querySelector('h1').textContent,
+  kk: window.I18N_KK['page.404.title'],
+  en: window.I18N_EN['page.404.title'],
+  home: [...document.querySelectorAll('main a[href]')].map((a) => new URL(a.href).pathname).filter((x) => x.endsWith('/index.html')).length,
+}));
+record('E-404-lang', '404.html?lang=kk shows the Kazakh heading from kk.js and links to index.html', nf.lang === 'kk' && nf.h1 === nf.kk && nf.h1 !== nf.en && nf.home > 0, JSON.stringify(nf));
+
+// 9. Title, meta description and <html lang> follow the selected language on every page
+for (const p of PAGES) {
+  const key = p === 'index.html' ? 'home' : p.replace('.html', '');
+  await page.goto(`${BASE}/${p}?lang=en`);
+  const seen = [];
+  for (const l of LANGS) {
+    if (l !== 'en') await page.click(`[data-lang="${l}"]`);
+    seen.push(await page.evaluate(({ key, l }) => {
+      const d = window['I18N_' + l.toUpperCase()];
+      return { l, lang: document.documentElement.lang, title: document.title === d[`meta.${key}.title`], desc: document.querySelector('meta[name="description"]')?.content === d[`meta.${key}.description`] };
+    }, { key, l }));
+  }
+  record(`M-meta-${p}`, `${p}: title, meta description and html lang match en/ru/kk dictionaries`, seen.every((x) => x.lang === x.l && x.title && x.desc), JSON.stringify(seen.filter((x) => !(x.lang === x.l && x.title && x.desc))));
+}
+
+// 10. Touch targets below 768px: menu toggle and language buttons at least 44x44
+for (const w of [320, 360, 767]) {
+  await page.setViewportSize({ width: w, height: 800 });
+  const small = [];
+  for (const p of PAGES) {
+    await page.goto(`${BASE}/${p}?lang=en`);
+    small.push(...await page.evaluate((p) => [...document.querySelectorAll('#nav-toggle, .language-switcher button')].map((e) => { const r = e.getBoundingClientRect(); return { p, el: e.id || e.dataset.lang, w: r.width, h: r.height }; }).filter((x) => x.w < 44 || x.h < 44), p));
+  }
+  record(`T-targets-${w}`, `At ${w}px menu toggle and language buttons are at least 44x44px on 7 pages`, small.length === 0, JSON.stringify(small.slice(0, 5)));
+}
+await page.setViewportSize({ width: 1366, height: 900 });
+
+const unexpectedConsole = consoleErrors.filter((e) => !isExpected404(e)).map((e) => (e.url ? e.url + ': ' : '') + e.text);
+record('C-console', 'No JavaScript errors in the console on any page', unexpectedConsole.length === 0, JSON.stringify(unexpectedConsole.slice(0, 5)));
 record('C-requests', 'No failed requests (missing CSS, JS, images)', failedRequests.length === 0, JSON.stringify(failedRequests.slice(0, 5)));
 
 await browser.close();
--- a/package.json
+++ b/package.json
@@ -6,7 +6,8 @@
   "scripts": {
     "dev": "vite site",
     "build": "vite build site --outDir dist",
-    "preview": "vite preview site"
+    "preview": "vite preview site",
+    "test": "node tests/site-checks.mjs http://127.0.0.1:8080"
   },
   "devDependencies": {
     "vite": "^5.4.2"
--- a/README.md
+++ b/README.md
@@ -7,6 +7,17 @@
 - npm run dev serves the site/ directory.
 - npm run build creates a static build in site/dist/.
 
+## Testing
+
+The automated checks in tests/site-checks.mjs drive Chromium through Playwright (expected to be installed already; no extra packages are needed) against a local server that serves site/ as the web root:
+
+```sh
+python3 -m http.server 8080 --bind 127.0.0.1 --directory site   # in a second terminal
+npm test                                                          # or: node tests/site-checks.mjs <baseUrl> [results.json]
+```
+
+Each check prints PASS or FAIL with its ID (S-, L-, D-, R-, K-, F-, A-, E-, M-, T-, C-). Detailed results are written to test-results.json (or to the path given as the second argument), and the exit code is non-zero if any check fails. The tests only contact 127.0.0.1.
+
 ## Content and language behavior
 
 English is the HTML fallback. The language chooser accepts kk, ru, and en through the URL, then stores the selected language in the browser. Internal links keep the current language.
```

## (c) Full check output
Command: `node tests/site-checks.mjs http://127.0.0.1:8080 /tmp/claude-0/e5-results.json`

```
PASS  S-index.html  index.html: one h1, landmarks, skip link first, labels, alt, ids, rel, UTF-8
PASS  S-education.html  education.html: one h1, landmarks, skip link first, labels, alt, ids, rel, UTF-8
PASS  S-projects.html  projects.html: one h1, landmarks, skip link first, labels, alt, ids, rel, UTF-8
PASS  S-interests.html  interests.html: one h1, landmarks, skip link first, labels, alt, ids, rel, UTF-8
PASS  S-plans.html  plans.html: one h1, landmarks, skip link first, labels, alt, ids, rel, UTF-8
PASS  S-contact.html  contact.html: one h1, landmarks, skip link first, labels, alt, ids, rel, UTF-8
PASS  S-404.html  404.html: one h1, landmarks, skip link first, labels, alt, ids, rel, UTF-8
PASS  L-index.html-kk  index.html: switch to kk keeps page and translates
PASS  L-index.html-ru  index.html: switch to ru keeps page and translates
PASS  L-education.html-kk  education.html: switch to kk keeps page and translates
PASS  L-education.html-ru  education.html: switch to ru keeps page and translates
PASS  L-projects.html-kk  projects.html: switch to kk keeps page and translates
PASS  L-projects.html-ru  projects.html: switch to ru keeps page and translates
PASS  L-interests.html-kk  interests.html: switch to kk keeps page and translates
PASS  L-interests.html-ru  interests.html: switch to ru keeps page and translates
PASS  L-plans.html-kk  plans.html: switch to kk keeps page and translates
PASS  L-plans.html-ru  plans.html: switch to ru keeps page and translates
PASS  L-contact.html-kk  contact.html: switch to kk keeps page and translates
PASS  L-contact.html-ru  contact.html: switch to ru keeps page and translates
PASS  L-persist  Language persists via localStorage on a page opened without ?lang
PASS  L-links  Internal links carry the current language
PASS  D-keys  EN/RU/KK dictionaries have identical keys and no empty strings
PASS  R-320  No horizontal scroll at 320px on 7 pages x 3 languages
PASS  R-360  No horizontal scroll at 360px on 7 pages x 3 languages
PASS  R-768  No horizontal scroll at 768px on 7 pages x 3 languages
PASS  R-1366  No horizontal scroll at 1366px on 7 pages x 3 languages
PASS  R-menu  At 360px the menu is collapsed and the toggle opens it (aria-expanded=true)
PASS  K-skip  First Tab focuses a visible skip link
PASS  F-empty-en  Empty form shows 3 localized errors (en) and focuses name
PASS  F-empty-ru  Empty form shows 3 localized errors (ru) and focuses name
PASS  F-empty-kk  Empty form shows 3 localized errors (kk) and focuses name
PASS  F-invalid  Invalid e-mail and too-short message are rejected
PASS  F-valid  Valid form opens a mailto draft with subject/body, shows success, sends nothing to a server
PASS  F-mailto  buildMailtoUrl encodes Cyrillic, &, ?, #, %, newlines; recipient is alt_abenov@kbtu.kz
PASS  F-lang-errors-ru  Empty-form errors shown in ru, then switch to kk with the language
PASS  F-lang-errors-kk  Empty-form errors shown in kk, then switch to ru with the language
PASS  A-contrast  Text contrast is at least 4.5:1 for main text styles
PASS  E-404-local  Unknown URL returns 404 status (server-dependent)
PASS  E-404-lang  404.html?lang=kk shows the Kazakh heading from kk.js and links to index.html
PASS  M-meta-index.html  index.html: title, meta description and html lang match en/ru/kk dictionaries
PASS  M-meta-education.html  education.html: title, meta description and html lang match en/ru/kk dictionaries
PASS  M-meta-projects.html  projects.html: title, meta description and html lang match en/ru/kk dictionaries
PASS  M-meta-interests.html  interests.html: title, meta description and html lang match en/ru/kk dictionaries
PASS  M-meta-plans.html  plans.html: title, meta description and html lang match en/ru/kk dictionaries
PASS  M-meta-contact.html  contact.html: title, meta description and html lang match en/ru/kk dictionaries
PASS  M-meta-404.html  404.html: title, meta description and html lang match en/ru/kk dictionaries
PASS  T-targets-320  At 320px menu toggle and language buttons are at least 44x44px on 7 pages
PASS  T-targets-360  At 360px menu toggle and language buttons are at least 44x44px on 7 pages
PASS  T-targets-767  At 767px menu toggle and language buttons are at least 44x44px on 7 pages
PASS  C-console  No JavaScript errors in the console on any page
PASS  C-requests  No failed requests (missing CSS, JS, images)

51/51 checks passed
```

Files changed:
- `/home/claude/tsis/repo/tests/site-checks.mjs`
- `/home/claude/tsis/repo/package.json`
- `/home/claude/tsis/repo/README.md`
- `/home/claude/tsis/repo/site/js/contact.js` (the one-line fix)

The original files are saved in `/tmp/claude-0/-home-claude/a0ffdb62-f56f-59a2-87fb-f89eef75930b/scratchpad/orig/`.
