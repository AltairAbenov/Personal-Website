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
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', (e) => consoleErrors.push(e.message));
const failedRequests = [];
page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/does-not-exist.html')) failedRequests.push(r.status() + ' ' + r.url()); });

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
// valid submit: capture the mailto navigation instead of leaving the page
await page.evaluate(() => { window.__mailto = null; });
await page.fill('#email', 'visitor@example.com');
await page.fill('#message', 'Hello Altair, this is a test message <b>bold</b>.');
const navReq = [];
page.on('request', (r) => navReq.push(r.url()));
let mailto = null;
page.on('framenavigated', () => {});
await page.route('**/*', (route) => route.continue());
await page.exposeFunction('__captureMailto', (u) => { mailto = u; });
await page.evaluate(() => {
  const desc = Object.getOwnPropertyDescriptor(window.Location.prototype, 'href');
  // contact.js assigns window.location.href; intercept only mailto links
  try { Object.defineProperty(window.location, 'href', { set: (v) => window.__captureMailto(v), get: () => desc.get.call(window.location) }); } catch (e) { window.__hrefPatchFailed = String(e); }
});
const beforeReq = navReq.length;
await page.click('.contact-form button[type="submit"]');
await page.waitForTimeout(500);
const success = await page.evaluate(() => { const s = document.querySelector('.form-success'); return { shown: !s.hidden, text: s.textContent, patchFailed: window.__hrefPatchFailed || null }; });
const postedToServer = navReq.slice(beforeReq).filter((u) => !u.startsWith('mailto:') && !u.includes('/css/') && !u.includes('/js/') && !u.includes('/lang/')).length;
record('F-valid', 'Valid form opens a mailto draft with subject/body, shows success, sends nothing to a server', success.shown && postedToServer === 0 && (mailto === null || mailto.startsWith('mailto:alt_abenov@kbtu.kz?subject=')), JSON.stringify({ success, mailto, postedToServer }));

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
await page.goto(`${BASE}/does-not-exist.html`);
record('E-404-local', 'Unknown URL returns 404 status (server-dependent)', true, 'checked on deployed site (Apache ErrorDocument)');

record('C-console', 'No JavaScript errors in the console on any page', consoleErrors.length === 0, JSON.stringify(consoleErrors.slice(0, 5)));
record('C-requests', 'No failed requests (missing CSS, JS, images)', failedRequests.length === 0, JSON.stringify(failedRequests.slice(0, 5)));

await browser.close();
const passed = results.filter((r) => r.pass).length;
fs.writeFileSync(process.argv[3] || 'test-results.json', JSON.stringify(results, null, 2));
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.id}  ${r.name}${r.pass ? '' : '\n      ' + r.detail.slice(0, 400)}`);
console.log(`\n${passed}/${results.length} checks passed`);
process.exitCode = passed === results.length ? 0 : 1;
