/**
 * Language and theme switch animations
 * - Language: page text is erased and typed again in the new language. The
 *   laptop shuts and opens its lid on its own (win11-desktop.js listens for
 *   'languageSwitching').
 * - Theme: the laptop leaves on one side in the old colours and comes back
 *   from the other side in the new ones.
 */

import { getLanguage, setLanguage, translate, markLanguageButtons } from './i18n.js';

const ERASE_MS = 170;
const TYPE_MS = 420;
const LEAVE_MS = 400;
const ENTER_MS = 720;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function onScreen(el) {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
}

/* ---- Typed text ---- */

// The full text stays in the element and only the untyped part is hidden, so
// lines keep their place while the letters come and go.
function splitText(el) {
  const text = el.textContent;
  const wrap = document.createElement('typed-text');
  const shown = document.createElement('typed-on');
  const rest = document.createElement('typed-off');
  wrap.append(shown, rest);
  el.replaceChildren(wrap);
  return {
    draw(k) {
      const n = Math.round(text.length * k);
      shown.textContent = text.slice(0, n);
      rest.textContent = text.slice(n);
    },
    end() {
      // Someone else may have written into the element meanwhile
      if (wrap.parentNode === el) el.textContent = text;
    }
  };
}

function splitPlaceholder(el) {
  const text = el.placeholder;
  return {
    draw(k) { el.placeholder = text.slice(0, Math.round(text.length * k)); },
    end() { el.placeholder = text; }
  };
}

let stopTyping = () => {};

function run(items, duration, from, to, done) {
  stopTyping();
  const start = performance.now();
  let frame = 0;
  let timer = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    stopTyping = () => {};
    items.forEach(i => i.end());
  };
  const finish = () => { stop(); done(); };
  const step = (now) => {
    const k = Math.max(0, Math.min(1, (now - start) / duration));
    items.forEach(i => i.draw(from + (to - from) * k));
    if (k < 1) frame = requestAnimationFrame(step);
  };
  stopTyping = stop;
  step(start);
  // A hidden tab gets no frames, the text must still arrive
  timer = setTimeout(finish, duration + 20);
}

function changingText(lang) {
  const texts = [];
  const fields = [];
  document.querySelectorAll('[data-i18n], [data-i18n-placeholder]').forEach(el => {
    if (el.closest('#laptop-stage') || !onScreen(el)) return;
    const isField = el.matches('input, textarea');
    const next = translate(el.getAttribute('data-i18n-placeholder') || el.getAttribute('data-i18n'), lang);
    if (isField) {
      if (next !== el.placeholder) fields.push(el);
    } else if (next !== el.textContent.trim()) {
      texts.push(el);
    }
  });
  return { texts, fields };
}

// Icons sit beside centred text, so a longer word nudges them. Let them slide.
function glideIcons(change) {
  const icons = [...document.querySelectorAll('[data-i18n-fit] svg')];
  const left = (el) => el.getBoundingClientRect().left;
  const before = icons.map(left);
  change();
  icons.forEach((el, i) => {
    const dx = before[i] - left(el);
    if (dx && el.animate) {
      el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: TYPE_MS, easing: 'ease-out' });
    }
  });
}

let nextLang = null;

export function switchLanguage(lang) {
  if (lang === (nextLang || getLanguage())) return;
  stopTyping();
  markLanguageButtons(lang);

  if (reducedMotion()) {
    setLanguage(lang);
    return;
  }

  nextLang = lang;
  document.dispatchEvent(new CustomEvent('languageSwitching', { detail: { lang } }));
  const { texts, fields } = changingText(lang);
  const parts = () => [...texts.map(splitText), ...fields.map(splitPlaceholder)];
  run(parts(), ERASE_MS, 1, 0, () => {
    nextLang = null;
    glideIcons(() => setLanguage(lang));
    run(parts(), TYPE_MS, 0, 1, () => {});
  });
}

/* ---- Laptop swap ---- */

let slide = null;
let leaving = false;
let applyNext = null;

/** Calls `apply` while the laptop is out of sight. dir -1 leaves left, 1 right. */
export function swapLaptop(apply, dir) {
  const stage = document.getElementById('laptop-stage');
  if (!stage || reducedMotion() || !onScreen(stage) || !stage.animate) {
    apply();
    return;
  }
  applyNext = apply;
  if (leaving) return;
  leaving = true;

  const from = getComputedStyle(stage).transform;
  if (slide) slide.cancel();
  const rect = stage.getBoundingClientRect();
  const shadow = 90;
  const outLeft = -(rect.right + shadow);
  const outRight = document.documentElement.clientWidth - rect.left + shadow;
  const x = (px) => `translateX(${Math.round(px)}px)`;

  slide = stage.animate([
    { transform: from === 'none' ? x(0) : from, easing: 'ease-out' },
    { transform: x(-dir * 16), offset: 0.28, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
    { transform: x(dir < 0 ? outLeft : outRight) }
  ], { duration: LEAVE_MS, fill: 'forwards' });

  setTimeout(() => {
    leaving = false;
    applyNext();
    slide.cancel();
    slide = stage.animate([
      { transform: x(dir < 0 ? outRight : outLeft) },
      { transform: x(0) }
    ], { duration: ENTER_MS, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  }, LEAVE_MS);
}
