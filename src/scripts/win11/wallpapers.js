/**
 * Live Pure-CSS Wallpaper Gallery (Feature 5)
 * - 4 animated pure-CSS wallpapers (both Dark & Light + prefers-reduced-motion)
 * - Persisted in cookie: rorcun_win11_wallpaper_v1
 * - Applied to #win11-screen and Task View preview thumbnails
 */

import { getCookie, setCookie } from './cookies.js';
import { playClick } from './sounds.js';

export const WALLPAPER_COOKIE = 'rorcun_win11_wallpaper_v1';

export const WALLPAPERS = [
  {
    id: 'bloom',
    nameTr: 'Bloom Canlı',
    nameEn: 'Bloom Live',
    descTr: 'Yumuşak mavi-mor Windows 11 ışığı',
    descEn: 'Soft blue-violet Windows 11 glow'
  },
  {
    id: 'aurora',
    nameTr: 'Aurora Akışı',
    nameEn: 'Aurora Flow',
    descTr: 'Süzülen kuzey ışıkları dalgası',
    descEn: 'Drifting northern lights gradient'
  },
  {
    id: 'fjord',
    nameTr: 'Nordik Fiyort',
    nameEn: 'Nordic Fjord Drift',
    descTr: 'Sakin buz mavisi ve arduvaz akışı',
    descEn: 'Calm ice-blue and slate drift'
  },
  {
    id: 'carbon',
    nameTr: 'Minimal Karbon',
    nameEn: 'Minimal Carbon Pulse',
    descTr: 'İnce nabızlı koyu/açık karbon doku',
    descEn: 'Subtle pulsing minimalist carbon'
  }
];

const VALID_IDS = new Set(WALLPAPERS.map(w => w.id));

let currentWallpaper = (() => {
  const saved = getCookie(WALLPAPER_COOKIE);
  return saved && VALID_IDS.has(saved) ? saved : 'bloom';
})();

export function getWallpaper() {
  return currentWallpaper;
}

export function getWallpaperMeta(id = currentWallpaper) {
  return WALLPAPERS.find(w => w.id === id) || WALLPAPERS[0];
}

export function applyWallpaperToDom(id = currentWallpaper) {
  const screen = document.getElementById('win11-screen');
  if (screen) {
    screen.setAttribute('data-wallpaper', id);
  }
  ['tv-thumb-1', 'tv-thumb-2', 'tv-thumb-3'].forEach(tid => {
    const el = document.getElementById(tid);
    if (el) el.setAttribute('data-wallpaper', id);
  });
}

export function setWallpaper(id) {
  const next = VALID_IDS.has(id) ? id : 'bloom';
  currentWallpaper = next;
  setCookie(WALLPAPER_COOKIE, next);
  applyWallpaperToDom(next);
  playClick();
  document.dispatchEvent(new CustomEvent('win11WallpaperChanged', { detail: { id: next } }));
  return next;
}

export function cycleWallpaper() {
  const idx = WALLPAPERS.findIndex(w => w.id === currentWallpaper);
  const next = WALLPAPERS[(idx + 1) % WALLPAPERS.length];
  return setWallpaper(next.id);
}

export function initWallpaper() {
  applyWallpaperToDom(currentWallpaper);
}

export function renderPersonalizationTab(lang) {
  const isEn = lang === 'en';
  const theme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  const cards = WALLPAPERS.map(wp => {
    const active = wp.id === currentWallpaper;
    return `
      <button type="button" class="wp-card ${active ? 'active' : ''}" data-wp-pick="${wp.id}" aria-pressed="${active ? 'true' : 'false'}">
        <div class="wp-preview" data-wp-preview="${wp.id}">
          <div class="wp-preview-win"></div>
          <div class="wp-preview-bar"></div>
        </div>
        <div class="wp-meta">
          <span class="wp-name">${isEn ? wp.nameEn : wp.nameTr}</span>
          <span class="wp-desc">${isEn ? wp.descEn : wp.descTr}</span>
        </div>
        ${active ? `<span class="wp-badge">${isEn ? 'Active' : 'Aktif'}</span>` : ''}
      </button>
    `;
  }).join('');

  return `
    <div>
      <div class="wp-head-row">
        <h3 style="margin:0;font-size:1.1rem;font-weight:700;">${isEn ? 'Personalization' : 'Kişiselleştirme'}</h3>
        <button type="button" class="wset-back-btn wp-back-btn" id="wp-back-desktop-btn">
          ${isEn ? '← Back to Desktop' : '← Masaüstüne Dön'}
        </button>
      </div>
      <p style="margin:6px 0 0;font-size:.76rem;line-height:1.55;opacity:.85;">
        ${isEn
          ? 'Choose your desktop wallpaper and device theme.'
          : 'Masaüstü duvar kâğıdını ve cihaz temasını seçin.'}
      </p>
    </div>
    <div class="wp-grid">${cards}</div>
    <div class="wset-spec-card">
      <div class="wset-spec-row" style="align-items:center;">
        <span class="wset-spec-key">${isEn ? 'Device Theme' : 'Cihaz Teması'}</span>
        <button type="button" class="win11-link-btn ghost" id="wset-theme-toggle-btn" style="padding:4px 10px;font-size:.7rem;">
          ${theme === 'light'
            ? (isEn ? 'Midnight Blue → Silver' : 'Gece Mavisi → Gümüş')
            : (isEn ? 'Silver → Midnight Blue' : 'Gümüş → Gece Mavisi')}
        </button>
      </div>
    </div>
  `;
}

export function bindPersonalizationTab(rootEl, rerender, onBackToDesktop) {
  rootEl.querySelectorAll('[data-wp-pick]').forEach(btn => {
    btn.addEventListener('click', () => {
      setWallpaper(btn.dataset.wpPick);
      if (typeof rerender === 'function') rerender();
    });
  });
  const themeBtn = rootEl.querySelector('#wset-theme-toggle-btn');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const toggle = document.getElementById('btn-theme-toggle');
      if (toggle) toggle.click();
      setTimeout(() => { if (typeof rerender === 'function') rerender(); }, 30);
    });
  }
  const backBtn = rootEl.querySelector('#wp-back-desktop-btn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      playClick();
      if (typeof onBackToDesktop === 'function') onBackToDesktop();
    });
  }
}
