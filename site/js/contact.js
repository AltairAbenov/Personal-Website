import { t } from './i18n.js?v=1.2';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getErrorKey(field) {
  const value = field.value.trim();
  if (field.name === 'name') {
    if (!value) return 'form.error.name.required';
    if (value.length < 2 || value.length > 80) return 'form.error.name.length';
  }
  if (field.name === 'email') {
    if (!value) return 'form.error.email.required';
    if (!emailPattern.test(value)) return 'form.error.email.invalid';
  }
  if (field.name === 'message') {
    if (!value) return 'form.error.message.required';
    if (value.length < 10 || value.length > 1000) return 'form.error.message.length';
  }
  return '';
}

function setError(field, key) {
  const error = document.querySelector('#' + field.id + '-error');
  if (!(error instanceof HTMLElement)) return;
  error.dataset.errorKey = key;
  error.textContent = key ? t(key) : '';
  error.hidden = !key;
  field.setAttribute('aria-invalid', String(Boolean(key)));
}

export function buildMailtoUrl(name, email, message) {
  const subject = 'Website contact from ' + name;
  const body = 'Name: ' + name + '\nE-mail: ' + email + '\n\n' + message;
  return 'mailto:alt_abenov@kbtu.kz?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
}

export function setupContactForm(form) {
  const fields = Array.from(form.querySelectorAll('input, textarea')).filter((field) => field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement);
  const success = form.querySelector('.form-success');
  form.hidden = false;
  fields.forEach((field) => field.addEventListener('blur', (event) => { if (!(event.relatedTarget instanceof HTMLButtonElement && event.relatedTarget.type === 'submit')) setError(field, getErrorKey(field)); }));
  window.addEventListener('languagechange', () => {
    fields.forEach((field) => {
      const error = document.querySelector('#' + field.id + '-error');
      if (error instanceof HTMLElement && error.dataset.errorKey) error.textContent = t(error.dataset.errorKey);
    });
    if (success instanceof HTMLElement && !success.hidden) success.textContent = t('form.success');
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const invalidFields = fields.filter((field) => {
      const key = getErrorKey(field);
      setError(field, key);
      return Boolean(key);
    });
    if (invalidFields.length > 0) {
      invalidFields[0].focus();
      if (success instanceof HTMLElement) success.hidden = true;
      return;
    }
    const values = new FormData(form);
    const name = String(values.get('name')).trim();
    const email = String(values.get('email')).trim();
    const message = String(values.get('message')).trim();
    if (success instanceof HTMLElement) {
      success.textContent = t('form.success');
      success.hidden = false;
    }
    window.location.href = buildMailtoUrl(name, email, message);
  });
}
