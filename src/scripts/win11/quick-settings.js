/**
 * Quick Settings Tiles (Feature 4)
 * Mounted at the top of the Notifications Panel (#win11-quick-settings).
 * Controls: Dark/Light Theme, TR/EN Language, Sound Effects, Wallpaper Cycler.
 */

import { isSoundEnabled, toggleSound, speakerSvg } from './sounds.js';
import { getWallpaperMeta, cycleWallpaper } from './wallpapers.js';
import { icon } from './icons.js';

export function initQuickSettings({ getLang, onToggleTheme, onToggleLang, onOpenPersonalization }) {
  const host = document.getElementById('win11-quick-settings');
  if (!host) return;

  function render() {
    const isEn = getLang() === 'en';
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const soundOn = isSoundEnabled();
    const wp = getWallpaperMeta();

    host.innerHTML = `
      <div class="qs-grid">
        <button type="button" class="qs-tile ${isLight ? '' : 'active'}" id="qs-theme-btn" aria-pressed="${!isLight}">
          <span class="qs-ic">${icon(isLight ? 'sun' : 'moon', 16)}</span>
          <span class="qs-meta">
            <strong>${isEn ? 'Theme' : 'Tema'}</strong>
            <small>${isLight ? (isEn ? 'Light' : 'Açık') : (isEn ? 'Dark' : 'Koyu')}</small>
          </span>
        </button>

        <button type="button" class="qs-tile active" id="qs-lang-btn">
          <span class="qs-ic qs-lang-pill">${isEn ? 'EN' : 'TR'}</span>
          <span class="qs-meta">
            <strong>${isEn ? 'Language' : 'Dil'}</strong>
            <small>${isEn ? 'English' : 'Türkçe'}</small>
          </span>
        </button>

        <button type="button" class="qs-tile ${soundOn ? 'active' : ''}" id="qs-sound-btn" aria-pressed="${soundOn}">
          <span class="qs-ic">${speakerSvg(soundOn)}</span>
          <span class="qs-meta">
            <strong>${isEn ? 'Sounds' : 'Ses Efektleri'}</strong>
            <small>${soundOn ? (isEn ? 'On' : 'Açık') : (isEn ? 'Off' : 'Kapalı')}</small>
          </span>
        </button>

        <div class="qs-split-tile active">
          <button type="button" class="qs-split-main" id="qs-wp-btn" title="${isEn ? 'Cycle wallpaper' : 'Duvar kâğıdını değiştir'}">
            <span class="qs-ic">${icon('image', 16)}</span>
            <span class="qs-meta">
              <strong>${isEn ? 'Wallpaper' : 'Duvar Kâğıdı'}</strong>
              <small>${isEn ? wp.nameEn : wp.nameTr}</small>
            </span>
          </button>
          <button type="button" class="qs-split-action" id="qs-wp-settings-btn" title="${isEn ? 'Open Personalization' : "Kişiselleştirme'yi aç"}" aria-label="${isEn ? 'Open Personalization' : "Kişiselleştirme'yi aç"}">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="4" y1="7" x2="20" y2="7"></line>
              <line x1="4" y1="12" x2="20" y2="12"></line>
              <line x1="4" y1="17" x2="20" y2="17"></line>
              <circle cx="9" cy="7" r="2" fill="currentColor"></circle>
              <circle cx="15" cy="12" r="2" fill="currentColor"></circle>
              <circle cx="10" cy="17" r="2" fill="currentColor"></circle>
            </svg>
          </button>
        </div>
      </div>
    `;

    host.querySelector('#qs-theme-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      onToggleTheme();
      setTimeout(render, 20);
    });
    host.querySelector('#qs-lang-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      onToggleLang();
    });
    host.querySelector('#qs-sound-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSound();
      render();
    });
    host.querySelector('#qs-wp-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      cycleWallpaper();
      render();
    });
    const wpSettingsBtn = host.querySelector('#qs-wp-settings-btn');
    if (wpSettingsBtn) {
      wpSettingsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof onOpenPersonalization === 'function') onOpenPersonalization();
      });
    }
  }

  document.addEventListener('languageChanged', render);
  document.addEventListener('win11SoundChanged', render);
  document.addEventListener('win11WallpaperChanged', render);

  // Sync if user toggles theme via the outer page header button
  const obs = new MutationObserver(() => render());
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  render();
}
