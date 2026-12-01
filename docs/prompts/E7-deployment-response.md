# E7 – Deployment (hosted smoke test): complete response of the separate Claude agent (1 Dec 2026)

Tool: Claude (Anthropic) agent started from Claude Code / Cowork, general-purpose agent, model family Claude Opus 5.5. Prompt: `E7-deployment-prompt.md`.

I created `tests/hosted-smoke.js` and added a "Hosted smoke test" section to `README.md`. Locally, 7 of the 21 checks pass, and all 14 failures come from the Python server ignoring `.htaccess`. When I had Playwright add the `.htaccess` headers to the local responses, all 21 passed. I have not run it on the live site, because the workspace can't reach it. Nothing was committed and `site/` is unchanged.

**One change from the brief:** the script does not run the dictionary files with `new Function`. The live CSP has no `'unsafe-eval'`, and Chrome blocks `eval`/`new Function` even in code pasted into the console, so that approach would fail on the live site. Instead, the script takes the `{…}` object out of `window.I18N_XX = {…};` and reads it with `JSON.parse`. No code is executed, and I checked that all three files parse this way (135 keys each).

## (a) What it checks and why

The script is an async block you paste into the console. It only uses same-origin `fetch` with `cache: 'no-store'`, so it sees the server's real headers rather than cached ones. It only reads: it writes no storage or cookies and never prints cookie values. If one check throws an error, that check is marked FAIL and the rest still run.

| ID | Check | Why it matters |
|---|---|---|
| H-02 | A random unknown URL returns 404 and the body contains `data-i18n="page.404.title"` | Proves `ErrorDocument` serves our own 404 page, not the host's default (AC-11) |
| H-03 (×7) | Each of the 7 pages (6 content pages plus `404.html`) returns 200, `text/html; charset=UTF-8` (any case or spacing), `<meta charset="UTF-8">` and `/js/main.js` | Kazakh and Russian text displays correctly, and every page loads the i18n script |
| H-07a/b/c | CSP contains `default-src 'self'` and `form-action 'none'`; `nosniff`; `Referrer-Policy` is present | Proves `mod_headers` from `.htaccess` is active on the host |
| H-11 (×3) | `Cache-Control: no-cache` on `/index.html`, `/css/style.css` and `/lang/kk.js` | Visitors get a new upload straight away |
| D-01 (×3), D-02 | en/ru/kk dictionaries load and parse, key sets are identical, no empty values | Catches a missing or broken upload of `lang/` |
| A-01 | `/img/altair.jpg` returns 200, an `image/*` type and is under 100 KB | NFR-06, and confirms the binary upload wasn't corrupted |
| P-01 | localStorage contains nothing except `lang` | Matches the privacy statement |
| P-02 | Cookie count and names only. PASS only if every name is `__test` (the host's bot-protection cookie) | Shows the site sets no cookies of its own |

## (b) File contents

**`/home/claude/tsis/repo/tests/hosted-smoke.js`**
```js
// Hosted smoke test for https://altairabenov.freedev.app
//
// How to run: open any page of the live site, press F12 -> Console, paste this
// whole file and press Enter. It uses only same-origin fetch() and the DOM, sends
// nothing outside the site, writes nothing, and never prints cookie values.
// (InfinityFree's bot protection blocks curl/CI, so these checks run in a real browser.)
//
// Check IDs follow the "Hosted checks" in README.md:
//   H-02 404 page, H-03 pages + charset, H-07 security headers, H-11 Cache-Control,
//   D-xx dictionaries, A-01 portrait asset, P-xx privacy (localStorage, cookies).

(async () => {
  const PAGES = ['index.html', 'education.html', 'projects.html', 'interests.html', 'plans.html', 'contact.html', '404.html'];
  const LANGS = ['en', 'ru', 'kk'];
  const MAX_IMAGE_BYTES = 100 * 1024; // NFR-06
  const ALLOWED_COOKIES = ['__test']; // set by InfinityFree's bot protection, not by the site
  const results = [];
  const record = (id, check, pass, detail = '') => results.push({ id, check, result: pass ? 'PASS' : 'FAIL', detail: String(detail) });

  // Same-origin GET that bypasses the HTTP cache so we see the server's real headers.
  const get = (path) => fetch(new URL(path, location.origin), { cache: 'no-store', credentials: 'same-origin', redirect: 'follow' });
  const header = (res, name) => res.headers.get(name) || '';

  // Run one check; an exception (network error, etc.) becomes a FAIL instead of stopping the script.
  async function check(id, name, fn) {
    try { await fn(); } catch (err) { record(id, name, false, 'error: ' + (err && err.message ? err.message : err)); }
  }

  // H-02: an unknown URL must return 404 with our own 404.html markup (ErrorDocument in .htaccess).
  await check('H-02', 'unknown URL -> 404 with site 404 page', async () => {
    const res = await get('/smoke-' + Date.now() + '-does-not-exist.html');
    const body = await res.text();
    const hasMarkup = body.includes('data-i18n="page.404.title"');
    record('H-02', 'unknown URL -> 404 with site 404 page', res.status === 404 && hasMarkup,
      `status ${res.status}, 404 markup ${hasMarkup ? 'found' : 'missing'}`);
  });

  // H-03: every page is served as UTF-8 HTML and loads the shared script.
  for (const page of PAGES) {
    await check('H-03', `/${page} 200, UTF-8 HTML, main.js`, async () => {
      const res = await get('/' + page);
      const type = header(res, 'content-type');
      const body = await res.text();
      const typeOk = type.replace(/\s+/g, '').toLowerCase() === 'text/html;charset=utf-8';
      const metaOk = body.includes('<meta charset="UTF-8">');
      const jsOk = body.includes('/js/main.js');
      record('H-03', `/${page} 200, UTF-8 HTML, main.js`, res.status === 200 && typeOk && metaOk && jsOk,
        `status ${res.status}; content-type "${type || '(none)'}"; meta charset ${metaOk ? 'ok' : 'missing'}; main.js ${jsOk ? 'ok' : 'missing'}`);
    });
  }

  // H-07 and H-11 for index.html (one request, several headers).
  await check('H-07', 'security headers on /index.html', async () => {
    const res = await get('/index.html');
    const csp = header(res, 'content-security-policy');
    const nosniff = header(res, 'x-content-type-options').toLowerCase();
    const referrer = header(res, 'referrer-policy');
    record('H-07a', 'CSP has default-src \'self\' and form-action \'none\'',
      csp.includes("default-src 'self'") && csp.includes("form-action 'none'"), csp || '(no CSP header)');
    record('H-07b', 'X-Content-Type-Options: nosniff', nosniff === 'nosniff', nosniff || '(missing)');
    record('H-07c', 'Referrer-Policy present', referrer !== '', referrer || '(missing)');
  });

  // H-11: html/css/js must revalidate so a new upload is seen immediately.
  for (const path of ['/index.html', '/css/style.css', '/lang/kk.js']) {
    await check('H-11', `Cache-Control: no-cache on ${path}`, async () => {
      const res = await get(path);
      const cc = header(res, 'cache-control');
      record('H-11', `Cache-Control: no-cache on ${path}`, res.status === 200 && /(^|,)\s*no-cache\s*(,|$)/i.test(cc),
        `status ${res.status}; cache-control "${cc || '(none)'}"`);
    });
  }

  // Dictionaries: each file is `window.I18N_XX = { ...JSON object... };`.
  // We read the object as JSON instead of executing the file: this runs no code and also
  // works under the site's CSP, which blocks eval/new Function (no 'unsafe-eval').
  const dicts = {};
  for (const lang of LANGS) {
    await check('D-01', `/lang/${lang}.js loads and parses`, async () => {
      const res = await get(`/lang/${lang}.js`);
      const src = await res.text();
      const match = src.match(/^\s*window\.I18N_([A-Z]{2})\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
      if (!match) throw new Error(`status ${res.status}; unexpected file format`);
      if (match[1] !== lang.toUpperCase()) throw new Error(`assigns I18N_${match[1]}, expected I18N_${lang.toUpperCase()}`);
      dicts[lang] = JSON.parse(match[2]);
      const count = Object.keys(dicts[lang]).length;
      record('D-01', `/lang/${lang}.js loads and parses`, res.status === 200 && count > 0, `status ${res.status}; ${count} keys`);
    });
  }
  await check('D-02', 'dictionary key sets identical and non-empty', async () => {
    if (LANGS.some((l) => !dicts[l])) throw new Error('not all dictionaries loaded');
    const base = Object.keys(dicts.en);
    const diffs = [];
    for (const lang of ['ru', 'kk']) {
      const keys = Object.keys(dicts[lang]);
      const missing = base.filter((k) => !(k in dicts[lang]));
      const extra = keys.filter((k) => !(k in dicts.en));
      if (missing.length || extra.length) diffs.push(`${lang}: missing [${missing.join(', ')}] extra [${extra.join(', ')}]`);
    }
    const empty = LANGS.filter((l) => Object.values(dicts[l]).some((v) => typeof v !== 'string' || v.trim() === ''));
    record('D-02', 'dictionary key sets identical and non-empty', base.length > 0 && diffs.length === 0 && empty.length === 0,
      diffs.length || empty.length ? diffs.concat(empty.map((l) => `${l}: empty values`)).join('; ') : `${base.length} keys in en/ru/kk`);
  });

  // A-01: the portrait is served as an image and stays small (NFR-06).
  await check('A-01', '/img/altair.jpg is an image under 100 KB', async () => {
    const res = await get('/img/altair.jpg');
    const type = header(res, 'content-type');
    const size = (await res.blob()).size;
    record('A-01', '/img/altair.jpg is an image under 100 KB',
      res.status === 200 && /^image\//i.test(type) && size > 0 && size < MAX_IMAGE_BYTES,
      `status ${res.status}; ${type || '(no type)'}; ${size} bytes`);
  });

  // P-01: the site may store only the selected language in localStorage.
  await check('P-01', 'localStorage holds only "lang"', async () => {
    const keys = Object.keys(window.localStorage);
    const extra = keys.filter((k) => k !== 'lang');
    record('P-01', 'localStorage holds only "lang"', extra.length === 0,
      `keys: [${keys.join(', ')}]` + (extra.length ? `; unexpected: [${extra.join(', ')}]` : ''));
  });

  // P-02: cookies visible to JS. Only names are read; values are never printed.
  await check('P-02', 'cookies visible to JS (names only)', async () => {
    const names = document.cookie ? document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter(Boolean) : [];
    const unexpected = names.filter((n) => !ALLOWED_COOKIES.includes(n));
    record('P-02', 'cookies visible to JS (names only)', unexpected.length === 0,
      `${names.length} cookie(s): [${names.join(', ')}]` + (unexpected.length ? `; not from hosting: [${unexpected.join(', ')}]` : ''));
  });

  console.log('Hosted smoke test on ' + location.origin + ' at ' + new Date().toISOString());
  console.table(results);
  const passed = results.filter((r) => r.result === 'PASS').length;
  console.log(`${passed}/${results.length} hosted checks passed`);
  return results;
})();
```

**README.md diff** (added after the "Hosted checks" paragraph):
```diff
+### Hosted smoke test
+
+InfinityFree's bot protection answers non-browser clients (curl, CI, crawlers) with a JavaScript challenge that sets a `__test` cookie, so the live site cannot be checked from CI. tests/hosted-smoke.js runs the checks inside a real browser instead:
+
+1. Open any page of https://altairabenov.freedev.app (let the challenge finish).
+2. Press F12 and open the Console tab.
+3. Paste the whole content of tests/hosted-smoke.js and press Enter.
+
+It uses only same-origin `fetch` and reads the DOM, localStorage and cookie names (never values); it writes nothing. It prints a PASS/FAIL table (404 page, page status and UTF-8 content type, CSP/nosniff/Referrer-Policy, `Cache-Control: no-cache`, identical dictionary keys, portrait under 100 KB, privacy) and ends with "N/M hosted checks passed". The http→https redirect cannot be tested from an https page; check it by opening http://altairabenov.freedev.app once. Against the local Python server the 404 page, content-type charset, security-header and Cache-Control checks fail by design, because that server ignores .htaccess and sends plain `text/html`.
```

## (c) Local run output

`node --check tests/hosted-smoke.js` passed with no errors.

Playwright run against the plain `npm start` server (http://127.0.0.1:8080), loaded via `createRequire`:
```
7/21 hosted checks passed
FAIL H-02   unknown URL -> 404 with site 404 page          | status 404, 404 markup missing
FAIL H-03   /index.html … /404.html (all 7)                | status 200; content-type "text/html"; meta charset ok; main.js ok
FAIL H-07a  CSP has default-src 'self' and form-action …   | (no CSP header)
FAIL H-07b  X-Content-Type-Options: nosniff                | (missing)
FAIL H-07c  Referrer-Policy present                        | (missing)
FAIL H-11   Cache-Control: no-cache on index/css/kk.js     | status 200; cache-control "(none)"
PASS D-01   en/ru/kk loads and parses                      | status 200; 135 keys
PASS D-02   dictionary key sets identical and non-empty    | 135 keys in en/ru/kk
PASS A-01   /img/altair.jpg is an image under 100 KB       | status 200; image/jpeg; 5122 bytes
PASS P-01   localStorage holds only "lang"                 | keys: [lang]
PASS P-02   cookies visible to JS (names only)             | 0 cookie(s): []
```
All 14 failures come from the local server, not the site. Python's server ignores `.htaccess`, so it sends no custom 404 page, no security headers and no `Cache-Control`. It also sends plain `text/html` with no charset, which is why H-03 fails, even though the `<meta charset>` and `main.js` parts of that check passed.

For the second run, Playwright added the `.htaccess` headers, the `ErrorDocument` 404 body and `text/html; charset=UTF-8` to the local responses. Result: **21/21 hosted checks passed**. The two helper runner scripts are only in the scratchpad (`/tmp/claude-0/-home-claude/a0ffdb62-f56f-59a2-87fb-f89eef75930b/scratchpad/run-smoke.mjs` and `run-emulated.mjs`), not in the repo.

## (d) What I could not verify

- **The live site.** I haven't run the script on https://altairabenov.freedev.app; the owner needs to paste it there once.
- **H-03 charset on the live site.** The facts you gave don't say whether InfinityFree sends `charset=UTF-8` or just `text/html`. If it's plain `text/html`, all seven H-03 rows will fail. Adding `AddDefaultCharset UTF-8` to `site/.htaccess` would fix that; I didn't make the change because `site/` was off-limits.
- **H-02 under bot protection.** I assumed the `__test` cookie also lets same-origin `fetch` calls through the challenge, so the 404 request should return the real 404. I can't test that from here.
- **P-02 on the live site.** If `__test` turns out to be HttpOnly, the script will report 0 cookies, which still passes.
- **The http→https redirect.** It can't be tested from an https page (the browser blocks the http request), so the README says to check it by hand.
- **Old curl advice in README.** The existing "Hosted checks" paragraph still suggests `curl -sI`, which bot protection blocks. I left it as it was; you may want to reword it.
- **A file I didn't touch changed.** `docs/prompts/E1-planning.md` was modified at 16:43 local time while I was working (+4/−2 lines). I didn't change it, so check whether someone else did.

Changed files: `/home/claude/tsis/repo/tests/hosted-smoke.js` (new) and `/home/claude/tsis/repo/README.md`.
