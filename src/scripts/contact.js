/**
 * Contact Form
 * - Client-side validation mirroring the server rules
 * - Posts to /api/messages (stored in the msg.rorcun.com inbox, no email)
 * - Honeypot field + fill time let the server drop bots silently
 * - Toast notification feedback
 */

import { t, getLanguage } from './i18n.js';

const EMAIL_RE = /^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const LIMITS = { name: [2, 100], email: [5, 254], message: [10, 5000] };

export function showToast(message, isSuccess = true) {
  let toast = document.getElementById('site-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'site-toast';
    toast.className = 'toast-notification';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }

  const iconSvg = isSuccess
    ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7FA36B" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`
    : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C4776B" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>`;

  toast.innerHTML = iconSvg;
  const text = document.createElement('span');
  text.textContent = message;
  toast.appendChild(text);

  toast.classList.add('active');

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove('active');
  }, 4800);
}

export function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const submitBtn = form.querySelector('button[type="submit"]');
  const fields = {
    name: document.getElementById('contact-name'),
    email: document.getElementById('contact-email'),
    message: document.getElementById('contact-message')
  };
  const trap = document.getElementById('contact-website');

  // Fill time is measured from page load; the server treats sub-second
  // submissions as automated.
  let openedAt = Date.now();
  let sending = false;

  Object.values(fields).forEach(input => {
    input.addEventListener('input', () => input.removeAttribute('aria-invalid'));
  });

  function invalidFields(values) {
    const bad = [];
    for (const [key, [min, max]] of Object.entries(LIMITS)) {
      const len = values[key].length;
      if (len < min || len > max) bad.push(key);
    }
    if (!bad.includes('email') && !EMAIL_RE.test(values.email)) bad.push('email');
    return bad;
  }

  function markInvalid(keys) {
    keys.forEach(key => fields[key]?.setAttribute('aria-invalid', 'true'));
    const first = keys.map(key => fields[key]).find(Boolean);
    if (first) first.focus();
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;

    const values = {
      name: fields.name.value.trim(),
      email: fields.email.value.trim(),
      message: fields.message.value.trim()
    };

    const bad = invalidFields(values);
    if (bad.length) {
      markInvalid(bad);
      showToast(t('contact.toastError'), false);
      return;
    }

    sending = true;
    const originalBtnHtml = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.setAttribute('aria-busy', 'true');
    submitBtn.innerHTML = `
      <svg class="spin-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
      <span>${t('contact.sending')}</span>
    `;

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          lang: getLanguage(),
          website: trap ? trap.value : '',
          elapsed_ms: Date.now() - openedAt
        })
      });

      if (res.ok) {
        showToast(t('contact.toastSuccess'), true);
        form.reset();
        openedAt = Date.now();
      } else if (res.status === 422) {
        const data = await res.json().catch(() => ({}));
        markInvalid((data.fields || []).filter(key => key in fields));
        showToast(t('contact.toastError'), false);
      } else if (res.status === 429) {
        showToast(t('contact.toastRateLimited'), false);
      } else {
        showToast(t('contact.toastNetwork'), false);
      }
    } catch (err) {
      showToast(t('contact.toastNetwork'), false);
    } finally {
      sending = false;
      submitBtn.disabled = false;
      submitBtn.removeAttribute('aria-busy');
      submitBtn.innerHTML = originalBtnHtml;
    }
  });
}
