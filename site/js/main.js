import { initI18n, t } from './i18n.js?v=1.3';
import { setupContactForm } from './contact.js?v=1.3';

function setupMenu() {
  const button = document.querySelector('#nav-toggle');
  const navigation = document.querySelector('#site-nav');
  if (!button || !navigation) return;
  const setMenu = (open) => {
    document.body.classList.toggle('menu-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.dataset.i18n = open ? 'nav.menu.close' : 'nav.menu.open';
    button.dataset.i18nAriaLabel = open ? 'nav.menu.close' : 'nav.menu.open';
    button.setAttribute('aria-label', t(button.dataset.i18n));
  };
  button.dataset.i18nAriaLabel = 'nav.menu.open';
  button.setAttribute('aria-label', t('nav.menu.open'));
  button.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  navigation.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !document.body.classList.contains('menu-open')) return;
    const focusInMenu = navigation.contains(document.activeElement);
    setMenu(false);
    if (focusInMenu) button.focus();
  });
  window.addEventListener('languagechange', () => button.setAttribute('aria-label', t(button.dataset.i18n)));
}

// Shadow under the sticky header once the page is scrolled.
function setupHeaderShadow() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  const update = () => header.classList.toggle('is-scrolled', window.scrollY > 4);
  window.addEventListener('scroll', update, { passive: true });
  update();
}

// Soft fade when the language changes, so the new text does not just jump in.
function setupLanguageFade() {
  window.addEventListener('languagechange', () => {
    const root = document.documentElement;
    root.classList.remove('lang-swap');
    void root.offsetWidth; // restart the animation on repeated clicks
    root.classList.add('lang-swap');
  });
}

initI18n();
setupMenu();
setupHeaderShadow();
setupLanguageFade();
const contactForm = document.querySelector('.contact-form');
if (contactForm instanceof HTMLFormElement) setupContactForm(contactForm);
