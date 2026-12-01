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
