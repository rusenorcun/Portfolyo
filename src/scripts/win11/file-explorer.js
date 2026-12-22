/**
 * Windows 11 File Explorer — This PC, Drives (C: / D:), Quick Access (CV, Recycle Bin)
 */

import { playClick } from './sounds.js';
import { icon } from './icons.js';
import { mountRecycleBinApp } from './recycle-bin.js';

export const THIS_PC_SVG = `
  <svg width="36" height="36" viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <rect x="6" y="8" width="36" height="24" rx="3" fill="url(#pcScreen)" stroke="rgba(255,255,255,0.6)" stroke-width="1.4"/>
    <rect x="8.5" y="10.5" width="31" height="19" rx="1.5" fill="url(#pcWall)"/>
    <path d="M18 32h12l1.5 6h-15L18 32Z" fill="#CBD5E1"/>
    <rect x="13" y="38" width="22" height="2.8" rx="1.4" fill="#94A3B8"/>
    <defs>
      <linearGradient id="pcScreen" x1="6" y1="8" x2="42" y2="32" gradientUnits="userSpaceOnUse">
        <stop stop-color="#475569"/>
        <stop offset="1" stop-color="#1E293B"/>
      </linearGradient>
      <linearGradient id="pcWall" x1="8.5" y1="10.5" x2="39.5" y2="29.5" gradientUnits="userSpaceOnUse">
        <stop stop-color="#38BDF8"/>
        <stop offset="0.55" stop-color="#2563EB"/>
        <stop offset="1" stop-color="#1E1B4B"/>
      </linearGradient>
    </defs>
  </svg>
`;

export function createThisPcItem(lang) {
  const isEn = lang === 'en';
  return {
    id: 'this-pc',
    title: isEn ? 'This PC' : 'Bu Bilgisayar',
    short: isEn ? 'This PC' : 'Bu Bilgisayar',
    icon: icon('laptop', '1.3em'),
    iconSvg: THIS_PC_SVG,
    bg: 'linear-gradient(135deg, #2563EB, #38BDF8)',
    lang: 'System',
    type: 'app-explorer',
    github: '',
    live: '',
    desc: isEn ? 'Drives, CV and Recycle Bin.' : 'Diskler, CV ve Geri Dönüşüm.'
  };
}

export function mountFileExplorerApp(container, {
  screen,
  getLang,
  repos,
  initialView = 'this-pc',
  onOpenApp,
  onCvDownloadPulse,
  onViewCvModal
}) {
  let activeView = initialView; // 'this-pc' | 'disk-c' | 'disk-d' | 'cv' | 'recycle'
  let recycleCleanup = null;

  function clearRecycle() {
    if (typeof recycleCleanup === 'function') {
      recycleCleanup();
      recycleCleanup = null;
    }
  }

  function renderMain(mainEl) {
    clearRecycle();
    const isEn = getLang() === 'en';

    if (activeView === 'this-pc') {
      mainEl.innerHTML = `
        <div class="fe-crumb">
          ${icon('laptop', 14)}
          <span>${isEn ? 'This PC' : 'Bu Bilgisayar'}</span>
        </div>
        <div class="fe-sec-title">${isEn ? 'Devices and drives' : 'Aygıtlar ve sürücüler'}</div>
        <div class="fe-drives-grid">
          <button type="button" class="fe-drive-card" data-fe-go="disk-c">
            <div class="fe-drive-ic">${icon('drive', 24)}</div>
            <div class="fe-drive-info">
              <div class="fe-drive-name">${isEn ? 'Local Disk (C:)' : 'Yerel Disk (C:)'}</div>
              <div class="fe-drive-bar"><span style="width:38%;"></span></div>
              <div class="fe-drive-sub">${isEn ? '310 GB free of 500 GB' : '500 GB alanın 310 GB\'ı boş'}</div>
            </div>
          </button>

          <button type="button" class="fe-drive-card" data-fe-go="disk-d">
            <div class="fe-drive-ic">${icon('drive', 24)}</div>
            <div class="fe-drive-info">
              <div class="fe-drive-name">${isEn ? 'Local Disk (D:)' : 'Yerel Disk (D:)'}</div>
              <div class="fe-drive-bar"><span style="width:24%;"></span></div>
              <div class="fe-drive-sub">${isEn ? '760 GB free of 1 TB' : '1 TB alanın 760 GB\'ı boş'}</div>
            </div>
          </button>
        </div>
      `;
      mainEl.querySelectorAll('[data-fe-go]').forEach(btn => {
        btn.addEventListener('click', () => {
          playClick();
          activeView = btn.dataset.feGo;
          render();
        });
      });
      return;
    }

    if (activeView === 'disk-c') {
      mainEl.innerHTML = `
        <div class="fe-crumb">
          <button type="button" class="fe-crumb-link" data-fe-go="this-pc">${isEn ? 'This PC' : 'Bu Bilgisayar'}</button>
          <span>›</span>
          <span>${isEn ? 'Local Disk (C:)' : 'Yerel Disk (C:)'}</span>
        </div>
        <div class="fe-list">
          <button type="button" class="fe-row" data-fe-go="cv">
            <span>${icon('folder', 15)}</span><strong>${isEn ? 'Documents / CV' : 'Belgeler / CV'}</strong>
            <span class="fe-row-meta">PDF</span>
          </button>
          <button type="button" class="fe-row" data-fe-go="recycle">
            <span>${icon('trash', 15)}</span><strong>${isEn ? 'Recycle Bin' : 'Geri Dönüşüm'}</strong>
            <span class="fe-row-meta">$Recycle.Bin</span>
          </button>
          <div class="fe-row static">
            <span>${icon('folder', 15)}</span><strong>Windows</strong>
            <span class="fe-row-meta">System</span>
          </div>
          <div class="fe-row static">
            <span>${icon('folder', 15)}</span><strong>Users\\rorcun</strong>
            <span class="fe-row-meta">Profile</span>
          </div>
        </div>
      `;
      mainEl.querySelectorAll('[data-fe-go]').forEach(btn => {
        btn.addEventListener('click', () => {
          playClick();
          activeView = btn.dataset.feGo;
          render();
        });
      });
      return;
    }

    if (activeView === 'disk-d') {
      mainEl.innerHTML = `
        <div class="fe-crumb">
          <button type="button" class="fe-crumb-link" data-fe-go="this-pc">${isEn ? 'This PC' : 'Bu Bilgisayar'}</button>
          <span>›</span>
          <span>${isEn ? 'Local Disk (D:)' : 'Yerel Disk (D:)'}</span>
        </div>
        <div class="fe-list">
          ${repos.map(r => `
            <button type="button" class="fe-row" data-fe-open="${r.id}">
              <span>${r.iconImg ? `<img src="${r.iconImg}" alt="" width="16" height="16" style="border-radius:3px;object-fit:cover;display:block;" />` : icon('archive', 15)}</span>
              <strong>${r.title}</strong>
              <span class="fe-row-meta">${r.lang}</span>
            </button>
          `).join('')}
        </div>
      `;
      mainEl.querySelectorAll('[data-fe-go]').forEach(btn => {
        btn.addEventListener('click', () => {
          playClick();
          activeView = btn.dataset.feGo;
          render();
        });
      });
      mainEl.querySelectorAll('[data-fe-open]').forEach(btn => {
        btn.addEventListener('click', () => {
          playClick();
          onOpenApp(btn.dataset.feOpen);
        });
      });
      return;
    }

    if (activeView === 'cv') {
      const filename = isEn ? 'Rusen_Orcun_Kocer_CV_EN.pdf' : 'Rusen_Orcun_Kocer_CV_TR.pdf';
      const subtitle = isEn ? 'English resume, 2026' : 'Türkçe özgeçmiş, 2026';
      mainEl.innerHTML = `
        <div class="fe-crumb">
          <button type="button" class="fe-crumb-link" data-fe-go="this-pc">${isEn ? 'This PC' : 'Bu Bilgisayar'}</button>
          <span>›</span>
          <span>CV</span>
        </div>
        <div class="cv-exp-item" style="margin-top:8px;">
          <div class="cv-exp-file-meta">
            <div class="cv-exp-pdf-icon">PDF</div>
            <div>
              <div style="font-size:.82rem;font-weight:600;">${filename}</div>
              <div style="font-size:.69rem;opacity:.7;">${subtitle}</div>
            </div>
          </div>
          <div class="cv-exp-actions">
            <button type="button" class="win11-link-btn ghost" id="cv-exp-view-btn">${isEn ? 'Preview' : 'Önizle'}</button>
            <button type="button" class="win11-link-btn" id="cv-exp-dl-btn">${isEn ? 'Download' : 'İndir'}</button>
          </div>
        </div>
      `;
      mainEl.querySelector('[data-fe-go]').addEventListener('click', () => {
        playClick();
        activeView = 'this-pc';
        render();
      });
      mainEl.querySelector('#cv-exp-view-btn').addEventListener('click', () => {
        onViewCvModal(isEn);
      });
      mainEl.querySelector('#cv-exp-dl-btn').addEventListener('click', () => {
        const link = document.createElement('a');
        link.href = `/files/${filename}`;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        onCvDownloadPulse();
      });
      return;
    }

    if (activeView === 'recycle') {
      recycleCleanup = mountRecycleBinApp(mainEl, screen, getLang);
    }
  }

  function render() {
    const isEn = getLang() === 'en';
    container.innerHTML = `
      <div class="fe-shell">
        <aside class="fe-side" aria-label="${isEn ? 'Quick Access' : 'Hızlı Erişim'}">
          <div class="fe-sec-title">${isEn ? 'Quick Access' : 'Hızlı Erişim'}</div>
          <button type="button" class="fe-nav-btn ${activeView === 'this-pc' ? 'active' : ''}" data-fe-nav="this-pc">${icon('laptop', 14)} <span>${isEn ? 'This PC' : 'Bu Bilgisayar'}</span></button>
          <button type="button" class="fe-nav-btn ${activeView === 'cv' ? 'active' : ''}" data-fe-nav="cv">${icon('file', 14)} <span>CV</span></button>
          <button type="button" class="fe-nav-btn ${activeView === 'recycle' ? 'active' : ''}" data-fe-nav="recycle">${icon('trash', 14)} <span>${isEn ? 'Recycle Bin' : 'Geri Dönüşüm'}</span></button>
          <div class="fe-sec-title" style="margin-top:8px;">${isEn ? 'Drives' : 'Diskler'}</div>
          <button type="button" class="fe-nav-btn ${activeView === 'disk-c' ? 'active' : ''}" data-fe-nav="disk-c">${icon('drive', 14)} <span>C:</span></button>
          <button type="button" class="fe-nav-btn ${activeView === 'disk-d' ? 'active' : ''}" data-fe-nav="disk-d">${icon('drive', 14)} <span>D:</span></button>
        </aside>
        <div class="fe-main" id="fe-main"></div>
      </div>
    `;

    container.querySelectorAll('[data-fe-nav]').forEach(btn => {
      btn.addEventListener('click', () => {
        playClick();
        activeView = btn.dataset.feNav;
        render();
      });
    });

    const mainEl = container.querySelector('#fe-main');
    if (mainEl) renderMain(mainEl);
  }

  const onLang = () => render();
  document.addEventListener('languageChanged', onLang);
  render();

  return {
    setView(view) {
      activeView = view;
      render();
    },
    cleanup() {
      clearRecycle();
      document.removeEventListener('languageChanged', onLang);
    }
  };
}
