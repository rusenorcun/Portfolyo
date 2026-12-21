/**
 * Recycle Bin Archive Easter Egg (Feature 9)
 * Contains exactly 2 items:
 *   1. biehliyet.com (2024 · Arşiv) -> Archive info summary popup
 *   2. Üniversite Ödevleri -> Realistic Windows Error dialog (0x80070570)
 */

import { playError, playClick } from './sounds.js';

export const RECYCLE_BIN_SVG = `
  <svg width="36" height="36" viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <path d="M12 14h24l-2.4 26.2A3 3 0 0 1 30.6 43H17.4a3 3 0 0 1-3-2.8L12 14Z" fill="url(#rbGlass)" stroke="rgba(255,255,255,0.65)" stroke-width="1.4"/>
    <path d="M16 14h16l1.5 5-4 4-4-2-4 5-5-3-.5-9Z" fill="rgba(226,232,240,0.65)"/>
    <path d="M19 29l4 6-6 2 2-8Z" fill="rgba(186,230,253,0.75)"/>
    <path d="M29 27l4 4-3 6-4-3 3-7Z" fill="rgba(203,213,225,0.85)"/>
    <ellipse cx="24" cy="13.5" rx="12.5" ry="3.2" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.3"/>
    <ellipse cx="24" cy="13.5" rx="9.5" ry="1.8" fill="rgba(30,41,59,0.28)"/>
    <path d="M15 17v22M24 18v22M33 17v22" stroke="rgba(255,255,255,0.32)" stroke-width="1.1" stroke-linecap="round"/>
    <defs>
      <linearGradient id="rbGlass" x1="12" y1="14" x2="36" y2="43" gradientUnits="userSpaceOnUse">
        <stop stop-color="#93C5FD" stop-opacity="0.72"/>
        <stop offset="0.55" stop-color="#64748B" stop-opacity="0.55"/>
        <stop offset="1" stop-color="#334155" stop-opacity="0.78"/>
      </linearGradient>
    </defs>
  </svg>
`;

export function createRecycleBinItem(lang) {
  const isEn = lang === 'en';
  return {
    id: 'recycle-bin',
    title: isEn ? 'Recycle Bin' : 'Geri Dönüşüm',
    short: isEn ? 'Recycle Bin' : 'Geri Dönüşüm',
    icon: '🗑',
    iconSvg: RECYCLE_BIN_SVG,
    bg: 'linear-gradient(135deg, #64748B, #334155)',
    lang: isEn ? 'Archive' : 'Arşiv',
    type: 'app-recycle',
    github: '',
    live: '',
    desc: isEn ? 'Archived projects and old files.' : 'Arşivlenen girişimler ve eski dosyalar.'
  };
}

export function mountRecycleBinApp(container, screen, getLang) {
  let modalEl = null;

  function closeModal() {
    if (modalEl) {
      modalEl.remove();
      modalEl = null;
    }
  }

  function showArchiveModal() {
    closeModal();
    playClick();
    const isEn = getLang() === 'en';
    modalEl = document.createElement('div');
    modalEl.className = 'win11-dialog-backdrop';
    modalEl.innerHTML = `
      <div class="win11-dialog" role="dialog" aria-modal="true" aria-labelledby="rb-arch-title">
        <div class="win11-dialog-head">
          <span id="rb-arch-title">📦 biehliyet.com</span>
          <button type="button" class="win11-ctrl-btn close" data-close-dlg aria-label="${isEn ? 'Close' : 'Kapat'}">✕</button>
        </div>
        <div class="win11-dialog-body">
          <p style="margin:0 0 10px;line-height:1.55;">
            ${isEn
              ? 'Driving-school workflow digitization startup co-founded in 2024. Actively managed for 1 year with 6 driving-school B2B partnerships; handled full-stack development, product management, and backend API integrations. No longer active today.'
              : '2024 sürücü kursu dijitalleştirme girişimi; 1 yıl aktif yönetim, 6 sürücü kursu B2B ortaklığı. Full-stack geliştirme, ürün yönetimi ve backend API entegrasyonları üstlenildi. Bugün aktif değil.'}
          </p>
          <div class="rb-meta-grid">
            <div><small>${isEn ? 'Status' : 'Durum'}</small><strong>${isEn ? 'Archived' : 'Arşivlendi'}</strong></div>
            <div><small>${isEn ? 'Duration' : 'Süre'}</small><strong>${isEn ? '1 year active' : '1 yıl aktif'}</strong></div>
            <div><small>${isEn ? 'B2B Partners' : 'B2B Ortaklık'}</small><strong>${isEn ? '6 driving schools' : '6 sürücü kursu'}</strong></div>
            <div><small>${isEn ? 'Role' : 'Rol'}</small><strong>${isEn ? 'Co-Founder · Full-Stack' : 'Kurucu Ortak · Full-Stack'}</strong></div>
          </div>
        </div>
        <div class="win11-dialog-foot">
          <button type="button" class="win11-link-btn" data-close-dlg>${isEn ? 'OK' : 'Tamam'}</button>
        </div>
      </div>
    `;
    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl || e.target.closest('[data-close-dlg]')) closeModal();
    });
    screen.appendChild(modalEl);
  }

  function showCorruptErrorDialog() {
    closeModal();
    playError();
    const isEn = getLang() === 'en';
    modalEl = document.createElement('div');
    modalEl.className = 'win11-dialog-backdrop';
    modalEl.innerHTML = `
      <div class="win11-dialog win11-error-dialog" role="alertdialog" aria-modal="true" aria-labelledby="rb-err-title">
        <div class="win11-dialog-head">
          <span id="rb-err-title">${isEn ? 'Location is not available' : 'Konum kullanılamıyor'}</span>
          <button type="button" class="win11-ctrl-btn close" data-close-dlg aria-label="${isEn ? 'Close' : 'Kapat'}">✕</button>
        </div>
        <div class="win11-dialog-body win11-error-body">
          <div class="win11-error-icon" aria-hidden="true">✕</div>
          <div>
            <p class="win11-error-text">${
              isEn
                ? 'The file or directory is corrupted and unreadable. (Error code: 0x80070570)'
                : 'Dosya bozuk ve okunamıyor. (Hata kodu: 0x80070570)'
            }</p>
            <p class="win11-error-sub">C:\\$Recycle.Bin\\${isEn ? 'University_Assignments' : 'Universite_Odevleri'}</p>
          </div>
        </div>
        <div class="win11-dialog-foot">
          <button type="button" class="win11-dialog-ok" data-close-dlg>${isEn ? 'OK' : 'Tamam'}</button>
        </div>
      </div>
    `;
    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl || e.target.closest('[data-close-dlg]')) closeModal();
    });
    screen.appendChild(modalEl);
  }

  function render() {
    const isEn = getLang() === 'en';
    container.innerHTML = `
      <div class="rb-shell">
        <div class="rb-path">
          <span>🗑</span>
          <span>${isEn ? 'This PC &gt; Recycle Bin' : 'Bu Bilgisayar &gt; Geri Dönüşüm'}</span>
          <span class="rb-count">${isEn ? '2 items' : '2 öğe'}</span>
        </div>
        <div class="rb-list" role="list">
          <button type="button" class="rb-item" data-rb-item="biehliyet">
            <div class="rb-item-icon archive">📦</div>
            <div class="rb-item-info">
              <div class="rb-item-name">biehliyet.com</div>
              <div class="rb-item-sub">${isEn ? 'Driving school startup · 6 B2B partners · Inactive' : 'Sürücü kursu girişimi · 6 B2B ortak · Aktif değil'}</div>
            </div>
            <span class="rb-item-type">${isEn ? 'Archive' : 'Arşiv'}</span>
          </button>

          <button type="button" class="rb-item" data-rb-item="homework">
            <div class="rb-item-icon folder">📁</div>
            <div class="rb-item-info">
              <div class="rb-item-name">${isEn ? 'University Assignments' : 'Üniversite Ödevleri'}</div>
              <div class="rb-item-sub">${isEn ? 'File Folder · Deleted' : 'Dosya Klasörü · Silindi'}</div>
            </div>
            <span class="rb-item-type">4.2 GB</span>
          </button>
        </div>
        <div class="rb-foot">
          ${isEn ? 'Click an item to inspect.' : 'İncelemek için bir öğeye tıklayın.'}
        </div>
      </div>
    `;

    container.querySelector('[data-rb-item="biehliyet"]').addEventListener('click', showArchiveModal);
    container.querySelector('[data-rb-item="homework"]').addEventListener('click', showCorruptErrorDialog);
  }

  const onLang = () => render();
  document.addEventListener('languageChanged', onLang);
  render();

  return () => {
    document.removeEventListener('languageChanged', onLang);
    closeModal();
  };
}
