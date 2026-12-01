// Automated checks for the personal website (run: node tests/site-checks.mjs [baseUrl]).
// Uses only Playwright (pre-installed) so it runs without extra packages.
import fs from 'node:fs';
import { createRequire } from 'node:module';

// Playwright is installed globally in the test environment; createRequire lets the ESM script load it.
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.argv[2] || 'http://127.0.0.1:8080';
const PAGES = ['index.html', 'education.html', 'projects.html', 'interests.html', 'plans.html', 'contact.html', '404.html'];
const LANGS = ['en', 'ru', 'kk'];
const results = [];
const record = (id, name, pass, detail = '') => { results.push({ id, name, pass, detail }); };

// WCAG relative luminance contrast
function lum([r, g, b]) {
  const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
const page = await ctx.newPage();
const consoleErrors = [];
const NOT_FOUND_PATH = '/does-not-exist.html';
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push({ text: m.text(), url: m.location().url || '' }); });
page.on('pageerror', (e) => consoleErrors.push({ text: e.message, url: '' }));
// The only console error we expect is Chromium's resource error for the deliberate 404 request below.
const isExpected404 = (e) => e.url === BASE + NOT_FOUND_PATH && /^Failed to load resource: .*status of 404\b/.test(e.text);
const failedRequests = [];
page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith(NOT_FOUND_PATH)) failedRequests.push(r.status() + ' ' + r.url()); });

// 1. Structure and accessibility basics on every page
for (const p of PAGES) {
  await page.goto(`${BASE}/${p}?lang=en`);
  const info = await page.evaluate(() => ({
    h1: document.querySelectorAll('h1').length,
    landmarks: ['header', 'nav', 'main', 'footer'].every((t) => document.querySelector(t)),
    firstFocusable: document.querySelector('a, button, input, textarea')?.className,
    imgsNoAlt: [...document.images].filter((i) => !i.getAttribute('alt')).length,
    brokenImgs: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src),
    dupIds: (() => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); return ids.filter((v, i) => ids.indexOf(v) !== i); })(),
    unlabeled: [...document.querySelectorAll('input, textarea')].filter((f) => !document.querySelector(`label[for="${f.id}"]`)).length,
    extNoRel: [...document.querySelectorAll('a[target="_blank"]')].filter((a) => !/noopener/.test(a.rel)).length,
    title: document.title,
    lang: document.documentElement.lang,
    charset: document.characterSet,
    missingKeys: [...document.querySelectorAll('[data-i18n]')].filter((e) => !window.I18N_EN[e.dataset.i18n]).map((e) => e.dataset.i18n),
  }));
  record('S-' + p, `${p}: one h1, landmarks, skip link first, labels, alt, ids, rel, UTF-8`,
    info.h1 === 1 && info.landmarks && info.firstFocusable === 'skip-link' && info.imgsNoAlt === 0 && info.dupIds.length === 0 && info.unlabeled === 0 && info.extNoRel === 0 && info.charset === 'UTF-8' && info.missingKeys.length === 0 && info.brokenImgs.length === 0,
    JSON.stringify(info));
}

// 2. Language switching keeps page, translates title/nav/h1, sets lang; persistence across pages
for (const p of PAGES.slice(0, 6)) {
  await page.goto(`${BASE}/${p}?lang=en`);
  const en = await page.evaluate(() => ({ t: document.title, h1: document.querySelector('h1').textContent, nav: document.querySelector('#site-nav a').textContent }));
  for (const l of ['kk', 'ru']) {
    await page.click(`[data-lang="${l}"]`);
    const s = await page.evaluate(() => ({ url: location.pathname + location.search, lang: document.documentElement.lang, t: document.title, h1: document.querySelector('h1').textContent, nav: document.querySelector('#site-nav a').textContent, untranslated: [...document.querySelectorAll('[data-i18n]')].filter((e) => !(e instanceof HTMLMetaElement) && e.textContent === window.I18N_EN[e.dataset.i18n] && window.I18N_EN[e.dataset.i18n] !== (window['I18N_' + document.documentElement.lang.toUpperCase()] || {})[e.dataset.i18n]).length }));
    const pass = s.url.endsWith(`${p}?lang=${l}`) && s.lang === l && s.t !== en.t && s.nav !== en.nav && s.untranslated === 0 && (p === 'index.html' || s.h1 !== en.h1);
    record(`L-${p}-${l}`, `${p}: switch to ${l} keeps page and translates`, pass, JSON.stringify(s));
  }
}
await page.goto(`${BASE}/index.html?lang=kk`);
await page.goto(`${BASE}/plans.html`);
const persisted = await page.evaluate(() => document.documentElement.lang);
record('L-persist', 'Language persists via localStorage on a page opened without ?lang', persisted === 'kk', persisted);
await page.goto(`${BASE}/index.html?lang=ru`);
const linkHref = await page.getAttribute('#site-nav a[data-page="education"]', 'href');
record('L-links', 'Internal links carry the current language', /lang=ru/.test(linkHref || ''), linkHref);

// 3. Dictionaries have identical keys and no empty values
const dict = await page.evaluate(() => {
  const k = (o) => Object.keys(o).sort().join('|');
  const empty = (o) => Object.entries(o).filter(([, v]) => !String(v).trim()).map(([x]) => x);
  return { same: k(window.I18N_EN) === k(window.I18N_RU) && k(window.I18N_EN) === k(window.I18N_KK), counts: [Object.keys(window.I18N_EN).length, Object.keys(window.I18N_RU).length, Object.keys(window.I18N_KK).length], empty: [...empty(window.I18N_EN), ...empty(window.I18N_RU), ...empty(window.I18N_KK)] };
});
record('D-keys', 'EN/RU/KK dictionaries have identical keys and no empty strings', dict.same && dict.empty.length === 0, JSON.stringify(dict));

// 4. Responsive: no horizontal scroll at 360/768/1366 and menu collapsed on mobile
for (const w of [320, 360, 768, 1366]) {
  await page.setViewportSize({ width: w, height: 800 });
  let worst = 0;
  for (const p of PAGES) {
    for (const l of LANGS) {
      await page.goto(`${BASE}/${p}?lang=${l}`);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      worst = Math.max(worst, over);
    }
  }
  record(`R-${w}`, `No horizontal scroll at ${w}px on 7 pages x 3 languages`, worst <= 0, `max overflow ${worst}px`);
}
await page.setViewportSize({ width: 360, height: 800 });
await page.goto(`${BASE}/education.html?lang=en`);
const navHidden = await page.evaluate(() => getComputedStyle(document.querySelector('#site-nav')).display === 'none');
await page.click('#nav-toggle');
const navOpen = await page.evaluate(() => ({ shown: getComputedStyle(document.querySelector('#site-nav')).display !== 'none', expanded: document.querySelector('#nav-toggle').getAttribute('aria-expanded') }));
record('R-menu', 'At 360px the menu is collapsed and the toggle opens it (aria-expanded=true)', navHidden && navOpen.shown && navOpen.expanded === 'true', JSON.stringify({ navHidden, ...navOpen }));
await page.setViewportSize({ width: 1366, height: 900 });

// 5. Keyboard: first Tab focuses skip link and it is visible
await page.goto(`${BASE}/projects.html?lang=en`);
await page.keyboard.press('Tab');
// The skip link slides in with a CSS transform transition; wait until it is on screen (or time out and report).
await page.waitForFunction(() => { const a = document.activeElement; return a && a.classList.contains('skip-link') && a.getBoundingClientRect().top >= 0 && a.getAnimations().length === 0; }, null, { timeout: 2000 }).catch(() => {});
const skip = await page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); return { cls: a.className, visible: r.top >= 0 && r.bottom > 0, outline: getComputedStyle(a).outlineStyle }; });
record('K-skip', 'First Tab focuses a visible skip link', skip.cls === 'skip-link' && skip.visible, JSON.stringify(skip));

// 6. Contact form validation (empty, invalid e-mail, short message) in every language, then valid
for (const l of LANGS) {
  await page.goto(`${BASE}/contact.html?lang=${l}`);
  await page.click('.contact-form button[type="submit"]');
  const empty = await page.evaluate(() => ({ errors: [...document.querySelectorAll('.field-error')].filter((e) => !e.hidden && e.textContent.trim()).map((e) => e.textContent), focus: document.activeElement.id, invalid: [...document.querySelectorAll('[aria-invalid="true"]')].length }));
  const expect = await page.evaluate(() => window['I18N_' + document.documentElement.lang.toUpperCase()]['form.error.name.required']);
  record(`F-empty-${l}`, `Empty form shows 3 localized errors (${l}) and focuses name`, empty.errors.length === 3 && empty.errors[0] === expect && empty.focus === 'name' && empty.invalid === 3, JSON.stringify(empty));
}
await page.goto(`${BASE}/contact.html?lang=en`);
await page.fill('#name', 'Test Visitor');
await page.fill('#email', 'not-an-email');
await page.fill('#message', 'short');
await page.click('.contact-form button[type="submit"]');
const invalid = await page.evaluate(() => [...document.querySelectorAll('.field-error')].filter((e) => !e.hidden).map((e) => e.id));
record('F-invalid', 'Invalid e-mail and too-short message are rejected', invalid.includes('email-error') && invalid.includes('message-error') && !invalid.includes('name-error'), JSON.stringify(invalid));
// valid submit: (a) check the pure mailto builder, (b) submit and observe the mailto navigation request without patching location
const builder = await page.evaluate(async () => {
  const { buildMailtoUrl } = await import('/js/contact.js');
  return buildMailtoUrl('Test Visitor', 'visitor@example.com', 'Hello Altair, this is a test.');
});
const expectedMailto = 'mailto:alt_abenov@kbtu.kz?subject=Website%20contact%20from%20Test%20Visitor&body=Name%3A%20Test%20Visitor%0AE-mail%3A%20visitor%40example.com%0A%0AHello%20Altair%2C%20this%20is%20a%20test.';
await page.fill('#email', 'visitor@example.com');
await page.fill('#message', 'Hello Altair, this is a test message <b>bold</b>.');
const navReq = [];
const onRequest = (r) => navReq.push({ url: r.url(), nav: r.isNavigationRequest(), method: r.method() });
page.on('request', onRequest);
const urlBefore = page.url();
await page.click('.contact-form button[type="submit"]');
await page.waitForTimeout(500);
page.off('request', onRequest);
const mailto = navReq.find((r) => r.url.startsWith('mailto:'))?.url || null;
const otherRequests = navReq.filter((r) => !r.url.startsWith('mailto:')).map((r) => r.method + ' ' + r.url);
const success = await page.evaluate(() => {
  const s = document.querySelector('.form-success');
  return {
    shown: !s.hidden && s.textContent === window['I18N_' + document.documentElement.lang.toUpperCase()]['form.success'],
    visibleErrors: [...document.querySelectorAll('.field-error')].filter((e) => !e.hidden || e.textContent.trim()).map((e) => e.id),
    ariaInvalid: document.querySelectorAll('[aria-invalid="true"]').length,
  };
});
const validPass = builder === expectedMailto && success.shown && success.visibleErrors.length === 0 && success.ariaInvalid === 0 && otherRequests.length === 0 && page.url() === urlBefore
  && mailto !== null && mailto.startsWith('mailto:alt_abenov@kbtu.kz?subject=') && decodeURIComponent(mailto.split('&body=')[1] || '').includes('<b>bold</b>');
record('F-valid', 'Valid form opens a mailto draft with subject/body, shows success, sends nothing to a server', validPass, JSON.stringify({ builder, success, mailto, otherRequests, stayed: page.url() === urlBefore }));

// buildMailtoUrl encodes special characters so that decoding returns the exact input
const mailtoCase = { name: 'Алтаир & Co? #1 100%', email: 'тест+a@b.kz', message: 'Сәлем! A&B ? #hash 50% done\nНовая строка\r\nend %20 + = ;' };
const enc = await page.evaluate(async ({ name, email, message }) => {
  const { buildMailtoUrl } = await import('/js/contact.js');
  return buildMailtoUrl(name, email, message);
}, mailtoCase);
const m = /^mailto:([^?]+)\?subject=([^&?#]*)&body=([^&?#]*)$/.exec(enc);
const encDetail = m ? { to: m[1], subject: decodeURIComponent(m[2]), body: decodeURIComponent(m[3]), rawSafe: !/[\s#?&]|%(?![0-9A-F]{2})/.test(m[2] + m[3]) } : { unparsable: enc };
record('F-mailto', 'buildMailtoUrl encodes Cyrillic, &, ?, #, %, newlines; recipient is alt_abenov@kbtu.kz', Boolean(m) && encDetail.to === 'alt_abenov@kbtu.kz' && encDetail.rawSafe
  && encDetail.subject === 'Website contact from ' + mailtoCase.name
  && encDetail.body === 'Name: ' + mailtoCase.name + '\nE-mail: ' + mailtoCase.email + '\n\n' + mailtoCase.message,
  JSON.stringify({ url: enc, ...encDetail }));

// Inline errors are localized and follow a later language switch
for (const [l, next] of [['ru', 'kk'], ['kk', 'ru']]) {
  await page.goto(`${BASE}/contact.html?lang=${l}`);
  await page.click('.contact-form button[type="submit"]');
  const read = () => page.evaluate(() => {
    const d = window['I18N_' + document.documentElement.lang.toUpperCase()];
    const errs = ['name', 'email', 'message'].map((f) => document.querySelector(`#${f}-error`));
    return { lang: document.documentElement.lang, shown: errs.map((e) => (e.hidden ? null : e.textContent)), expected: ['form.error.name.required', 'form.error.email.required', 'form.error.message.required'].map((k) => d[k]), en: ['form.error.name.required', 'form.error.email.required', 'form.error.message.required'].map((k) => window.I18N_EN[k]) };
  });
  const ok = (s, lang) => s.lang === lang && s.shown.every((t, i) => t === s.expected[i] && t !== s.en[i]);
  const first = await read();
  await page.click(`[data-lang="${next}"]`);
  const second = await read();
  record(`F-lang-errors-${l}`, `Empty-form errors shown in ${l}, then switch to ${next} with the language`, ok(first, l) && ok(second, next), JSON.stringify({ first: first.shown, second: second.shown }));
}

// 7. Contrast of main text colours against backgrounds
await page.goto(`${BASE}/index.html?lang=en`);
const pairs = await page.evaluate(() => {
  const rgb = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
  const bg = (el) => { while (el) { const c = getComputedStyle(el).backgroundColor; if (c && !c.endsWith(', 0)') && c !== 'transparent') return rgb(c); el = el.parentElement; } return [255, 255, 255]; };
  return ['.eyebrow', '.role', '.intro p', '.site-nav a', '.language-switcher button', '.button-primary', '.button-secondary', '.link-card p', '.site-footer p', '.site-footer a', '.card-index'].map((s) => { const el = document.querySelector(s); return { s, fg: rgb(getComputedStyle(el).color), bg: bg(el) }; });
});
const low = pairs.map((x) => ({ s: x.s, r: Math.round(ratio(x.fg, x.bg) * 100) / 100 })).filter((x) => x.r < 4.5);
record('A-contrast', 'Text contrast is at least 4.5:1 for main text styles', low.length === 0, JSON.stringify(low));

// 8. 404 page localized
await page.goto(`${BASE}${NOT_FOUND_PATH}`);
// AC-11 for unknown URLs depends on Apache ErrorDocument and is checked manually on the hosted site (see README, 'Hosted checks').
console.log('MANUAL  E-404-host  Unknown URL returns status 404 with the localized 404 page (check on the hosted site)');

await page.goto(`${BASE}/404.html?lang=kk`);
const nf = await page.evaluate(() => ({
  lang: document.documentElement.lang,
  h1: document.querySelector('h1').textContent,
  kk: window.I18N_KK['page.404.title'],
  en: window.I18N_EN['page.404.title'],
  home: [...document.querySelectorAll('main a[href]')].map((a) => new URL(a.href).pathname).filter((x) => x.endsWith('/index.html')).length,
}));
record('E-404-lang', '404.html?lang=kk shows the Kazakh heading from kk.js and links to index.html', nf.lang === 'kk' && nf.h1 === nf.kk && nf.h1 !== nf.en && nf.home > 0, JSON.stringify(nf));

// 9. Title, meta description and <html lang> follow the selected language on every page
for (const p of PAGES) {
  const key = p === 'index.html' ? 'home' : p.replace('.html', '');
  await page.goto(`${BASE}/${p}?lang=en`);
  const seen = [];
  for (const l of LANGS) {
    if (l !== 'en') await page.click(`[data-lang="${l}"]`);
    seen.push(await page.evaluate(({ key, l }) => {
      const d = window['I18N_' + l.toUpperCase()];
      return { l, lang: document.documentElement.lang, title: document.title === d[`meta.${key}.title`], desc: document.querySelector('meta[name="description"]')?.content === d[`meta.${key}.description`] };
    }, { key, l }));
  }
  record(`M-meta-${p}`, `${p}: title, meta description and html lang match en/ru/kk dictionaries`, seen.every((x) => x.lang === x.l && x.title && x.desc), JSON.stringify(seen.filter((x) => !(x.lang === x.l && x.title && x.desc))));
}

// 10. Touch targets below 768px: menu toggle and language buttons at least 44x44
for (const w of [320, 360, 767]) {
  await page.setViewportSize({ width: w, height: 800 });
  const small = [];
  for (const p of PAGES) {
    await page.goto(`${BASE}/${p}?lang=en`);
    small.push(...await page.evaluate((p) => [...document.querySelectorAll('#nav-toggle, .language-switcher button')].map((e) => { const r = e.getBoundingClientRect(); return { p, el: e.id || e.dataset.lang, w: r.width, h: r.height }; }).filter((x) => x.w < 44 || x.h < 44), p));
  }
  record(`T-targets-${w}`, `At ${w}px menu toggle and language buttons are at least 44x44px on 7 pages`, small.length === 0, JSON.stringify(small.slice(0, 5)));
}
await page.setViewportSize({ width: 1366, height: 900 });

const unexpectedConsole = consoleErrors.filter((e) => !isExpected404(e)).map((e) => (e.url ? e.url + ': ' : '') + e.text);
record('C-console', 'No JavaScript errors in the console on any page', unexpectedConsole.length === 0, JSON.stringify(unexpectedConsole.slice(0, 5)));
record('C-requests', 'No failed requests (missing CSS, JS, images)', failedRequests.length === 0, JSON.stringify(failedRequests.slice(0, 5)));

await browser.close();
const passed = results.filter((r) => r.pass).length;
fs.writeFileSync(process.argv[3] || 'test-results.json', JSON.stringify(results, null, 2));
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.id}  ${r.name}${r.pass ? '' : '\n      ' + r.detail.slice(0, 400)}`);
console.log(`\n${passed}/${results.length} checks passed`);
process.exitCode = passed === results.length ? 0 : 1;
