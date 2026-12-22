/**
 * Live Pure-CSS Wallpaper Gallery (Feature 5)
 * - Until the visitor picks one, the wallpaper follows the site theme
 * - A pick is kept in a cookie (rorcun_win11_wallpaper_v1) and survives theme
 *   changes until another pick or "Reset layout"
 * - Applied to #win11-screen and Task View preview thumbnails
 */

import { getCookie, setCookie, deleteCookie } from './cookies.js';
import { playClick } from './sounds.js';

export const WALLPAPER_COOKIE = 'rorcun_win11_wallpaper_v1';

export const WALLPAPERS = [
  {
    id: 'valley',
    nameTr: 'Canlı Vadi',
    nameEn: 'Live Valley',
    descTr: 'Sayfadaki vadi, temayla gece ve gündüz olur',
    descEn: 'The valley behind the page, day and night with the theme'
  },
  {
    id: 'bloom',
    nameTr: 'Bloom Canlı',
    nameEn: 'Bloom Live',
    descTr: 'Yumuşak mavi-mor Windows 11 ışığı',
    descEn: 'Soft blue-violet Windows 11 glow'
  },
  {
    id: 'hills',
    nameTr: 'Yeşil Tepeler',
    nameEn: 'Green Hills',
    descTr: 'Koyu yeşil sırtlar ve sarı güneş',
    descEn: 'Deep green ridges and a yellow sun'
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
    descTr: 'İnce nabızlı koyu karbon doku',
    descEn: 'Subtle pulsing minimalist carbon'
  }
];

const VALID_IDS = new Set(WALLPAPERS.map(w => w.id));

const THEME_DEFAULTS = { dark: 'bloom', light: 'hills' };

// The visitor's own pick, or null while the theme default applies.
let picked = (() => {
  const saved = getCookie(WALLPAPER_COOKIE);
  return saved && VALID_IDS.has(saved) ? saved : null;
})();

export function getWallpaper() {
  const theme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  return picked || THEME_DEFAULTS[theme];
}

export function getWallpaperMeta(id = getWallpaper()) {
  return WALLPAPERS.find(w => w.id === id) || WALLPAPERS.find(w => w.id === 'bloom');
}

function applyWallpaper() {
  const id = getWallpaper();
  ['win11-screen', 'tv-thumb-1', 'tv-thumb-2', 'tv-thumb-3'].forEach(elId => {
    document.getElementById(elId)?.setAttribute('data-wallpaper', id);
  });
  // Keep an open Personalization tab in step
  document.querySelectorAll('[data-wp-pick]').forEach(card => {
    const active = card.dataset.wpPick === id;
    card.classList.toggle('active', active);
    card.setAttribute('aria-pressed', String(active));
  });
  document.dispatchEvent(new CustomEvent('win11WallpaperChanged', { detail: { id } }));
}

export function setWallpaper(id) {
  if (!VALID_IDS.has(id)) return;
  picked = id;
  setCookie(WALLPAPER_COOKIE, id);
  applyWallpaper();
  playClick();
}

export function resetWallpaper() {
  picked = null;
  deleteCookie(WALLPAPER_COOKIE);
  applyWallpaper();
}

export function cycleWallpaper() {
  const idx = WALLPAPERS.findIndex(w => w.id === getWallpaper());
  setWallpaper(WALLPAPERS[(idx + 1) % WALLPAPERS.length].id);
}

export function initWallpaper() {
  applyWallpaper();
  new MutationObserver(() => {
    if (!picked) applyWallpaper();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}

export function renderPersonalizationTab(lang) {
  const isEn = lang === 'en';
  const theme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  const cards = WALLPAPERS.map(wp => {
    const active = wp.id === getWallpaper();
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
        <span class="wp-badge">${isEn ? 'Active' : 'Aktif'}</span>
      </button>
    `;
  }).join('');

  return `
    <div>
      <div class="wp-head-row">
        <h3 style="margin:0;font-size:1.1rem;font-weight:700;">${isEn ? 'Personalization' : 'Kişiselleştirme'}</h3>
        <button type="button" class="wset-back-btn wp-back-btn" id="wp-back-desktop-btn">
          ${isEn ? 'Back to Desktop' : 'Masaüstüne Dön'}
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
            ? (isEn ? 'Switch to Midnight Blue' : 'Gece Mavisine geç')
            : (isEn ? 'Switch to Silver' : 'Gümüşe geç')}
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
      setTimeout(() => { if (typeof rerender === 'function') rerender(); }, 450);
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
