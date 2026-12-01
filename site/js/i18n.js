import '../lang/en.js?v=1.2';
import '../lang/ru.js?v=1.2';
import '../lang/kk.js?v=1.2';

const dictionaries = { en: window.I18N_EN, ru: window.I18N_RU, kk: window.I18N_KK };
const languageQuery = /^(kk|ru|en)$/;
let currentLanguage = 'en';

function readStoredLanguage() {
  try {
    const stored = window.localStorage.getItem('lang');
    return stored && languageQuery.test(stored) ? stored : null;
  } catch {
    return null;
  }
}

function languageFromUrl() {
  const requested = new URLSearchParams(window.location.search).get('lang');
  return requested && languageQuery.test(requested) ? requested : null;
}

export function getCurrentLanguage() {
  return currentLanguage;
}

export function t(key) {
  return dictionaries[currentLanguage][key] || dictionaries.en[key] || key;
}

function updateMetaAndAttributes() {
  document.querySelectorAll('[data-i18n]').forEach((element) => {
    const key = element.dataset.i18n;
    if (element instanceof HTMLMetaElement) {
      element.setAttribute('content', t(key));
    } else {
      element.textContent = t(key);
    }
  });
  document.querySelectorAll('[data-i18n-alt]').forEach((element) => element.setAttribute('alt', t(element.dataset.i18nAlt)));
  document.querySelectorAll('[data-i18n-placeholder]').forEach((element) => element.setAttribute('placeholder', t(element.dataset.i18nPlaceholder)));
  document.querySelectorAll('[data-i18n-aria-label]').forEach((element) => element.setAttribute('aria-label', t(element.dataset.i18nAriaLabel)));
}

function updateCurrentPage() {
  const file = window.location.pathname.split('/').pop() || 'index.html';
  const page = file === 'index.html' ? 'home' : file.replace('.html', '');
  document.querySelectorAll('[data-page]').forEach((link) => {
    if (link.dataset.page === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function updateInternalLinks() {
  document.querySelectorAll('a[href]').forEach((link) => {
    const rawHref = link.getAttribute('href');
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:')) return;
    const url = new URL(rawHref, window.location.href);
    if (url.origin !== window.location.origin) return;
    url.searchParams.set('lang', currentLanguage);
    link.setAttribute('href', url.pathname + url.search + url.hash);
  });
}

export function applyLanguage(language) {
  currentLanguage = language;
  document.documentElement.lang = language;
  updateMetaAndAttributes();
  document.querySelectorAll('[data-lang]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.lang === language)));
  updateCurrentPage();
  updateInternalLinks();
  window.dispatchEvent(new CustomEvent('languagechange', { detail: language }));
}

function storeLanguage(language) {
  try {
    window.localStorage.setItem('lang', language);
  } catch {
    // The site still works if browser storage is unavailable.
  }
}

function selectLanguage(language) {
  storeLanguage(language);
  const url = new URL(window.location.href);
  url.searchParams.set('lang', language);
  window.history.replaceState({}, '', url.pathname + url.search + url.hash);
  applyLanguage(language);
}

export function initI18n() {
  const urlLanguage = languageFromUrl();
  if (urlLanguage) storeLanguage(urlLanguage);
  const language = urlLanguage || readStoredLanguage() || 'en';
  document.querySelectorAll('[data-lang]').forEach((button) => button.addEventListener('click', () => selectLanguage(button.dataset.lang)));
  applyLanguage(language);
  return language;
}
