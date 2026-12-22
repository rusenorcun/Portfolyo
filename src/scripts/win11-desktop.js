/**
 * Modern Laptop + Interactive Windows 11 Desktop (#projects)
 * - 3D lid-open animation on scroll + replay + fullscreen mode
 * - Shortcuts for all 9 public non-fork GitHub repos of rusenorcun + Browser
 * - Live PollingRateTest (real Hz measurement via pointerrawupdate/mousemove)
 * - Interactive Solovix LLM Router & VRAM Coordinator UI
 * - Multi-tab Browser (LocalAgent, Solovix Web, PollingRate Web, rorcun.com)
 * - Windows 11 Start Menu (Pinned, Recommended GitHub, Right-side site nav)
 * - Live Taskbar Search Bar
 * - Hidden Pac-Man easter egg inside the System Tray (^) overflow popup
 */

import { Globe3D } from './globe-3d.js';
import { SKILLS_CONFIG, SKILL_CATEGORIES } from './skill-stacks.js';
import { deleteCookie } from './win11/cookies.js';
import { initSoundControls, playClick, playNotif } from './win11/sounds.js';
import { initWallpaper, resetWallpaper, renderPersonalizationTab, bindPersonalizationTab } from './win11/wallpapers.js';
import { initStickyNotes } from './win11/sticky-note.js';
import { attachWindowDragAndSnap, attachWindowResize, toggleMaximizeWindow } from './win11/window-snap.js';
import { initContextMenu } from './win11/context-menu.js';
import { createTaskManagerItem, mountTaskManagerApp } from './win11/task-manager.js';
import { createTerminalItem, mountTerminalApp } from './win11/terminal.js';
import { initQuickSettings } from './win11/quick-settings.js';
import { initPowerControls } from './win11/power-lid.js';
import { createRecycleBinItem, mountRecycleBinApp, RECYCLE_BIN_SVG } from './win11/recycle-bin.js';
import { createThisPcItem, mountFileExplorerApp } from './win11/file-explorer.js';
import { highlightCodeLine } from './win11/syntax-highlight.js';
import { icon } from './win11/icons.js';

const REPOS = [
  {
    id: 'solovix',
    title: 'Solovix',
    short: 'Solovix',
    icon: 'SV',
    iconImg: '/icons/apps/solovix.png',
    bg: 'linear-gradient(135deg, #6366F1, #38BDF8)',
    lang: 'C#',
    type: 'app-solovix',
    github: 'https://github.com/rusenorcun/Solovix',
    live: 'https://solovix.rorcun.com',
    desc: 'Ollama, LM Studio, llama.cpp, vLLM ve Strata\'yı OpenAI uyumlu tek bir adreste birleştiren Windows uygulaması.'
  },
  {
    id: 'pollingrate',
    title: 'PollingRateTest',
    short: 'PollingRate',
    icon: 'Hz',
    iconImg: '/icons/apps/pollingrate.png',
    bg: 'linear-gradient(135deg, #0EA5E9, #22D3EE)',
    lang: 'C',
    type: 'app-polling',
    github: 'https://github.com/rusenorcun/PollingRateTest',
    live: 'https://polling.rorcun.com',
    desc: 'Saf C ve sıfır bağımlılıkla yazılmış, Windows Raw Input API üzerinden 8000 Hz\'e kadar gerçek fare, klavye ve gamepad yoklama hızı ölçen tek exe araç.'
  },
  {
    id: 'localagent',
    title: 'LocalAgentApi-WebU',
    short: 'LocalAgent',
    icon: 'AI',
    iconImg: '/icons/apps/localagent.png',
    bg: 'linear-gradient(135deg, #8B5CF6, #EC4899)',
    lang: 'Python',
    type: 'web-tab',
    tabLabel: 'LocalAgent',
    github: 'https://github.com/rusenorcun/LocalAgentApi-WebU',
    live: 'https://agent.rorcun.com',
    embedUrl: 'https://agent.rorcun.com',
    desc: 'Ollama ile kendi GPU\'da çalışan yerel dil modellerini FastAPI, JWT, SSE akışı ve OpenAI uyumlu /v1 uçları ile sunan WebUI & API.'
  },
  {
    id: 'kitappla',
    title: 'kitappla',
    short: 'kitappla',
    icon: 'KP',
    iconImg: '/icons/apps/kitappla.svg',
    bg: 'linear-gradient(135deg, #059669, #34D399)',
    lang: 'Java',
    type: 'web-tab',
    tabLabel: 'kitappla',
    github: 'https://github.com/rusenorcun/kitappla',
    live: 'https://kitap.rorcun.com',
    embedUrl: 'https://kitap.rorcun.com',
    desc: 'Java 21, Spring Boot, Thymeleaf, PostgreSQL ve Flyway ile geliştirilen kitap bağış ve takas platformu web & backend uygulaması.'
  },
  {
    id: 'kitappla-app',
    title: 'kitappla-app',
    short: 'kitappla App',
    icon: icon('phone', '1.3em'),
    iconImg: '/icons/apps/kitappla-app.png',
    bg: 'linear-gradient(135deg, #14B8A6, #0EA5E9)',
    lang: 'Kotlin',
    type: 'app-kitappla-mobile',
    github: 'https://github.com/rusenorcun/kitappla-app',
    live: 'https://kitap.rorcun.com',
    embedUrl: 'https://kitap.rorcun.com',
    desc: 'Kitapla backend\'inin /api/v1 uçlarıyla konuşan Jetpack Compose Android istemcisi; kampüs teslim akışı ve mesajlaşma.'
  },
  {
    id: 'browser',
    title: 'Tarayıcı',
    short: 'Tarayıcı',
    icon: icon('globe', '1.3em'),
    bg: 'linear-gradient(135deg, #0284C7, #10B981)',
    lang: 'Web',
    type: 'app-browser',
    github: 'https://github.com/rusenorcun',
    live: 'https://rorcun.com',
    desc: 'Proje sitelerini tek pencerede açar.',
    en: { title: 'Browser', short: 'Browser', desc: 'Opens the project sites in one window.' }
  },
  {
    id: 'turkishime',
    title: 'TurkishIME',
    short: 'TurkishIME',
    icon: 'TR',
    bg: 'linear-gradient(135deg, #E11D48, #F97316)',
    lang: 'Kotlin',
    type: 'app-turkishime',
    github: 'https://github.com/rusenorcun/TurkishIME',
    live: '',
    desc: 'Türkçenin sondan eklemeli yapısını kök ve ek fazlarında ayrı işleyen çift fazlı dil modeli ve Android klavye.'
  },
  {
    id: 'production-tracker-ocr',
    title: 'production-tracker-ocr',
    short: 'OCR Tracker',
    icon: 'OC',
    bg: 'linear-gradient(135deg, #D97706, #FBBF24)',
    lang: 'Java / Py',
    type: 'web-tab',
    tabLabel: 'OCR Tracker',
    isGithubPage: true,
    github: 'https://github.com/rusenorcun/production-tracker-ocr',
    live: 'https://github.com/rusenorcun/production-tracker-ocr',
    mockFiles: [
      ['ocr-service/', 'FastAPI + YOLOv8s'],
      ['backend/', 'Spring Boot + MySQL 8'],
      ['README.md', 'İsdemir staj projesi']
    ],
    desc: 'İsdemir staj projesi: YOLOv8s ve FastAPI OCR servisi ile slab numaralarını okuyup Spring Boot ve MySQL 8 yönetim paneline aktaran sistem.',
    en: {
      desc: 'Internship project at İsdemir. A YOLOv8s and FastAPI service reads slab numbers and sends them to a Spring Boot and MySQL 8 admin panel.',
      mockFiles: [
        ['ocr-service/', 'FastAPI + YOLOv8s'],
        ['backend/', 'Spring Boot + MySQL 8'],
        ['README.md', 'İsdemir internship project']
      ]
    }
  },
  {
    id: 'kitap-satis',
    title: 'kitap_satis_sitesi',
    short: 'Kitap Satış',
    icon: 'KS',
    bg: 'linear-gradient(135deg, #7C3AED, #6366F1)',
    lang: 'Java',
    type: 'web-tab',
    tabLabel: 'Kitap Satış',
    isGithubPage: true,
    github: 'https://github.com/rusenorcun/kitap_satis_sitesi',
    live: 'https://github.com/rusenorcun/kitap_satis_sitesi',
    mockFiles: [
      ['src/main/java/', 'Controllers & Services'],
      ['src/main/resources/', 'Templates & Static'],
      ['pom.xml', 'Maven proje yapılandırması']
    ],
    desc: 'Java tabanlı kitap satış ve katalog yönetimi web uygulaması.',
    en: {
      short: 'Bookstore',
      tabLabel: 'Bookstore',
      desc: 'A Java web app for selling books and managing the catalog.',
      mockFiles: [
        ['src/main/java/', 'Controllers & Services'],
        ['src/main/resources/', 'Templates & Static'],
        ['pom.xml', 'Maven configuration']
      ]
    }
  }
];

const PINNED_IDS = ['solovix', 'pollingrate', 'turkishime', 'localagent', 'browser', 'kitappla'];
const RECOMMENDED_REPOS = REPOS.filter(r => ['solovix', 'pollingrate', 'turkishime', 'localagent'].includes(r.id));

const BROWSER_TABS = [
  { id: 'localagent', label: 'LocalAgent', url: 'https://agent.rorcun.com', embedUrl: 'https://agent.rorcun.com', desc: 'Öz sunucuda çalışan yerel LLM WebUI & OpenAI uyumlu API.' },
  { id: 'solovix', label: 'Solovix Web', url: 'https://solovix.rorcun.com', embedUrl: 'https://solovix.rorcun.com', desc: 'Solovix Windows LLM yönlendirici resmi proje sayfası.' },
  { id: 'polling', label: 'PollingRate Web', url: 'https://polling.rorcun.com', embedUrl: 'https://polling.rorcun.com', desc: 'PollingRateTest indirme ve dokümantasyon sayfası.' }
];

export function initWin11Desktop() {
  const stage = document.getElementById('laptop-stage');
  const screen = document.getElementById('win11-screen');
  const iconsEl = document.getElementById('win11-desktop-icons');
  const windowsLayer = document.getElementById('win11-windows-layer');
  const startBtn = document.getElementById('win11-start-btn');
  const startMenu = document.getElementById('win11-start-menu');
  const explorerBtn = document.getElementById('win11-explorer-btn');
  const vscodeBtn = document.getElementById('win11-vscode-btn');
  const terminalBtn = document.getElementById('win11-terminal-btn');
  const smTerminalBtn = document.getElementById('sm-terminal-btn');
  const smTaskmgrBtn = document.getElementById('sm-taskmgr-btn');
  const trayTaskmgrBtn = document.getElementById('win11-tray-taskmgr');
  const tbApps = document.getElementById('win11-tb-apps');
  const searchInput = document.getElementById('win11-search-input');
  const searchResults = document.getElementById('win11-search-results');
  const clockEl = document.getElementById('win11-clock');
  const dateEl = document.getElementById('win11-date');
  const clockBtn = document.getElementById('win11-clock-btn');
  const notifPanel = document.getElementById('win11-notif-panel');
  const notifClear = document.getElementById('win11-notif-clear');
  const notifList = document.getElementById('win11-notif-list');
  const notifDateFull = document.getElementById('win11-notif-date-full');
  const desktopsTrack = document.getElementById('win11-desktops-track');
  const taskviewBtn = document.getElementById('win11-taskview-btn');
  const taskviewBar = document.getElementById('win11-taskview-bar');
  const tvWindowsEl = document.getElementById('win11-tv-windows');
  const tvThumb1 = document.getElementById('tv-thumb-1');
  const tvThumb2 = document.getElementById('tv-thumb-2');
  const tvThumb3 = document.getElementById('tv-thumb-3');
  const skillsHost = document.getElementById('win11-skills-host');
  const aboutHost = document.getElementById('win11-about-host');
  const settingsBtn = document.getElementById('sm-settings-btn');
  const dynTitle = document.getElementById('projects-dynamic-title');
  const dynSub = document.getElementById('projects-dynamic-subtitle');

  const curLang = () => (document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'tr');

  const I18N_WIN = {
    tr: {
      closeLid: 'Kapağı Kapat',
      openLid: 'Kapağı Aç',
      searchPlaceholder: 'Ara...',
      desk1Title: 'Projelerim',
      desk1Sub: 'Masaüstündeki simgelerden projelerimi açabilirsiniz.',
      desk2Title: 'Yeteneklerim',
      desk2Sub: 'Projelerimde kullandığım teknolojiler. Birini seçince ilgili depodan kod açılır.',
      desk3Title: 'Hakkımda',
      desk3Sub: 'Eğitimim, stajım ve kurduğum girişim.',
      smProjects: 'Projeler',
      smRecommended: 'Önerilenler',
      smSite: 'Site İçi',
      smNav: ['Ana Sayfa', 'Projelerim', 'Yeteneklerim', 'Hakkımda', 'İletişim'],
      smSettings: 'Ayarlar',
      notifTitle: 'Bildirimler',
      notifClear: 'Tümünü temizle',
      notifEmpty: 'Yeni bildirim yok',
      skillsTitle: 'Yeteneklerim',
      settingsTitle: 'Ayarlar',
      settingsNav: ['Genel Bakış', 'Eğitim', 'Girişimcilik', 'Staj Deneyimi', 'Kişiselleştirme'],
      cvPreview: 'CV Önizle',
      cvDl: 'CV İndir'
    },
    en: {
      closeLid: 'Close Lid',
      openLid: 'Open Lid',
      searchPlaceholder: 'Search...',
      desk1Title: 'Projects',
      desk1Sub: 'Open my projects from the desktop icons.',
      desk2Title: 'Skills',
      desk2Sub: 'Technologies I use in my projects. Select one to read code from its repo.',
      desk3Title: 'About Me',
      desk3Sub: 'My education, internship and startup.',
      smProjects: 'Projects',
      smRecommended: 'Recommended',
      smSite: 'Navigation',
      smNav: ['Home', 'Projects', 'Skills', 'About', 'Contact'],
      smSettings: 'Settings',
      notifTitle: 'Notifications',
      notifClear: 'Clear all',
      notifEmpty: 'No new notifications',
      skillsTitle: 'Skills',
      settingsTitle: 'Settings',
      settingsNav: ['Overview', 'Education', 'Entrepreneurship', 'Internship', 'Personalization'],
      cvPreview: 'Preview CV',
      cvDl: 'Download CV'
    }
  };

  const wtr = () => I18N_WIN[curLang()];
  const L = (tr, en) => (curLang() === 'en' ? en : tr);
  const localize = (item) => (curLang() === 'en' && item.en ? { ...item, ...item.en } : item);
  const SM_NAV_ICONS = ['home', 'laptop', 'layers', 'user', 'mail'];

  const NOTIFS_I18N = {
    tr: [
      { app: 'Solovix', text: 'Yerel model motorlarını tek adreste toplayan Windows uygulamam.' },
      { app: 'PollingRateTest', text: 'Farenizin gerçek yoklama hızını bu masaüstünden ölçebilirsiniz.' },
      { app: 'LocalAgent', text: 'Kendi sunucumda çalışan modellerle agent.rorcun.com üzerinden sohbet edebilirsiniz.' },
      { app: 'kitappla', text: 'Kitap bağış ve takas platformu kitap.rorcun.com adresinde.' }
    ],
    en: [
      { app: 'Solovix', text: 'My Windows app that puts local model engines behind one address.' },
      { app: 'PollingRateTest', text: 'You can measure the real polling rate of your mouse on this desktop.' },
      { app: 'LocalAgent', text: 'Chat with the models running on my own server at agent.rorcun.com.' },
      { app: 'kitappla', text: 'The book donation and swap platform is at kitap.rorcun.com.' }
    ]
  };

  let notifsCleared = false;

  function renderNotifications() {
    if (!notifList) return;
    if (notifsCleared) {
      notifList.innerHTML = `<div style="text-align:center;padding:36px 12px;font-size:.72rem;opacity:.65;">${wtr().notifEmpty}</div>`;
      return;
    }
    const items = NOTIFS_I18N[curLang()];
    notifList.innerHTML = items.map(n => `
      <div class="np-item">
        <div class="np-item-top"><strong>${n.app}</strong></div>
        <p>${n.text}</p>
      </div>
    `).join('');
  }

  let activeDesk = 1;
  let skillsGlobe = null;
  let skillsInitialized = false;
  let aboutInitialized = false;
  let aboutRenderFn = null;
  let aboutSetTabFn = null;
  let cvFolderRenderFn = null;
  let vscodeCtrl = null;
  let stickyCtrl = null;
  let ctxMenuCtrl = null;
  let powerCtrl = null;
  let userSlept = false;

  function applyWindowLanguage() {
    const t = wtr();
    const lang = curLang();

    if (searchInput) searchInput.placeholder = t.searchPlaceholder;
    if (lidToggleBtn) lidToggleBtn.textContent = lidIsOpen ? t.closeLid : t.openLid;

    // Header copy for current desktop
    if (dynTitle && dynSub) {
      if (activeDesk === 2) { dynTitle.textContent = t.desk2Title; dynSub.textContent = t.desk2Sub; }
      else if (activeDesk === 3) { dynTitle.textContent = t.desk3Title; dynSub.textContent = t.desk3Sub; }
      else { dynTitle.textContent = t.desk1Title; dynSub.textContent = t.desk1Sub; }
    }

    // Start Menu headings & links
    const smSecTitles = startMenu ? startMenu.querySelectorAll('.sm-sec-title') : [];
    if (smSecTitles[0]) smSecTitles[0].textContent = t.smProjects;
    if (smSecTitles[1]) smSecTitles[1].textContent = t.smRecommended;
    if (smSecTitles[2]) smSecTitles[2].textContent = t.smSite;
    const smLinks = startMenu ? startMenu.querySelectorAll('a.sm-nav-link') : [];
    smLinks.forEach((a, i) => { if (t.smNav[i]) a.innerHTML = `${icon(SM_NAV_ICONS[i])}<span>${t.smNav[i]}</span>`; });
    if (settingsBtn) settingsBtn.innerHTML = `${icon('settings')}<span>${t.smSettings}</span>`;
    const smTermLbl = document.getElementById('sm-terminal-lbl');
    if (smTermLbl) smTermLbl.textContent = 'Terminal';
    const smTmLbl = document.getElementById('sm-taskmgr-lbl');
    if (smTmLbl) smTmLbl.textContent = curLang() === 'en' ? 'Task Mgr' : 'Görev Yön.';

    // System desktop icon labels (Bu Bilgisayar & Geri Dönüşüm)
    const isEnLang = curLang() === 'en';
    const pcSpan = iconsEl ? iconsEl.querySelector('[data-open-id="this-pc"] span') : null;
    if (pcSpan) pcSpan.textContent = isEnLang ? 'This PC' : 'Bu Bilgisayar';
    const pcBtn = iconsEl ? iconsEl.querySelector('[data-open-id="this-pc"]') : null;
    if (pcBtn) pcBtn.title = isEnLang ? 'This PC' : 'Bu Bilgisayar';
    const rbSpan = iconsEl ? iconsEl.querySelector('[data-open-id="recycle-bin"] span') : null;
    if (rbSpan) rbSpan.textContent = isEnLang ? 'Recycle Bin' : 'Geri Dönüşüm';
    const rbBtn = iconsEl ? iconsEl.querySelector('[data-open-id="recycle-bin"]') : null;
    if (rbBtn) rbBtn.title = isEnLang ? 'Recycle Bin' : 'Geri Dönüşüm';

    // Projects whose name is translated
    REPOS.filter(r => r.en && r.en.short).forEach(r => {
      const name = localize(r).short;
      screen.querySelectorAll(`.win11-shortcut[data-open-id="${r.id}"], .sm-pin-btn[data-open-id="${r.id}"]`).forEach(btn => {
        const label = btn.querySelector(':scope > span');
        if (label) label.textContent = name;
        if (btn.title) btn.title = localize(r).title;
      });
    });

    // Task View labels
    if (taskviewBar) {
      const names = taskviewBar.querySelectorAll('.tv-desk-name');
      if (names[0]) names[0].textContent = t.desk1Title;
      if (names[1]) names[1].textContent = t.desk2Title;
      if (names[2]) names[2].textContent = t.desk3Title;
    }

    // Notifications Panel
    if (notifPanel) {
      const h = notifPanel.querySelector('.np-head strong');
      if (h) h.textContent = t.notifTitle;
      if (notifClear) notifClear.textContent = t.notifClear;
      notifPanel.setAttribute('aria-label', t.notifTitle);
    }
    renderNotifications();

    // Taskbar & Tray localized tooltips / aria-labels
    const isEn = lang === 'en';
    const setTip = (el, text, aria = text) => {
      if (!el) return;
      el.title = text;
      el.setAttribute('aria-label', aria);
    };
    setTip(startBtn, isEn ? 'Start' : 'Başlat', isEn ? 'Start Menu' : 'Başlat Menüsü');
    if (searchInput) searchInput.setAttribute('aria-label', isEn ? 'Search' : 'Ara');
    setTip(taskviewBtn, isEn ? 'Task View' : 'Görev Görünümü', isEn ? 'Switch Virtual Desktops' : 'Masaüstlerini Değiştir');
    setTip(explorerBtn, isEn ? 'File Explorer' : 'Dosya Gezgini', isEn ? 'Open CV Folder' : 'CV Klasörünü Aç');
    setTip(vscodeBtn, 'Visual Studio Code', isEn ? 'Open VS Code' : 'VS Code Aç');
    setTip(terminalBtn, 'Windows Terminal', 'Windows Terminal');
    setTip(trayToggle, isEn ? 'Show hidden icons' : 'Gizli simgeleri göster');
    setTip(clockBtn, t.notifTitle, isEn ? 'Open Notifications Panel' : 'Bildirim Panelini Aç');
    setTip(traySolovixBtn, 'Solovix', isEn ? 'Open Solovix' : 'Solovix Aç');
    setTip(trayPacmanBtn, 'Pac-Man', isEn ? 'Open Pac-Man Game' : 'Pac-Man Oyununu Aç');
    setTip(trayTaskmgrBtn, isEn ? 'Task Manager' : 'Görev Yöneticisi', isEn ? 'Task Manager' : 'Görev Yöneticisi');
    if (smTerminalBtn) smTerminalBtn.title = 'Windows Terminal';
    if (smTaskmgrBtn) smTaskmgrBtn.title = isEn ? 'Task Manager' : 'Görev Yöneticisi';

    // Desktop 2 (Skills) labels & categories
    if (skillsHost && skillsInitialized) {
      const barTitle = skillsHost.querySelector('.wsk-titlebar span');
      if (barTitle) barTitle.textContent = t.skillsTitle;
      skillsHost.querySelectorAll('.wsk-item').forEach(btn => {
        const s = SKILLS_CONFIG.find(x => x.id === btn.dataset.skillId);
        const catEl = btn.querySelector('.wsk-item-cat');
        if (s && catEl) catEl.textContent = SKILL_CATEGORIES[s.id]?.[lang] || s.badge || '';
      });
    }

    // Desktop 3 (About / Settings) re-render
    if (typeof aboutRenderFn === 'function') aboutRenderFn();

    // File Explorer (CV Folder) re-render for active language
    if (typeof cvFolderRenderFn === 'function') cvFolderRenderFn();

    // Update clock/date locale
    if (typeof updateClock === 'function') updateClock();
  }

  function applyOpenWindowsLanguage() {
    openWindows.forEach((state, id) => {
      const meta = getAppMeta(id);
      const titleEl = state.el.querySelector('.win11-win-title > span:last-child');
      if (meta && titleEl) titleEl.textContent = meta.title;
      const siteLink = state.el.querySelector('.win11-tb-site');
      if (siteLink) {
        siteLink.textContent = L('Siteyi aç', 'Open site');
        siteLink.title = L('Yeni sekmede aç', 'Open in new tab');
      }
      const controlTitles = {
        min: L('Küçült', 'Minimize'),
        max: L('Ekranı kapla', 'Maximize'),
        close: L('Kapat', 'Close')
      };
      Object.entries(controlTitles).forEach(([cls, title]) => {
        const btn = state.el.querySelector(`.win11-ctrl-btn.${cls}`);
        if (btn) btn.title = title;
      });
      if (state.relang) state.relang();
    });
    if (vscodeCtrl) vscodeCtrl.refresh();
    if (browserCtrl) browserCtrl.refreshLanguage();
  }

  document.addEventListener('languageChanged', () => {
    applyWindowLanguage();
    applyOpenWindowsLanguage();
  });

  function swapHeaderCopy(desk) {
    if (!dynTitle || !dynSub) return;
    const t = wtr();
    dynTitle.classList.add('swap-fade');
    dynSub.classList.add('swap-fade');
    setTimeout(() => {
      if (desk === 2) {
        dynTitle.textContent = t.desk2Title;
        dynSub.textContent = t.desk2Sub;
      } else if (desk === 3) {
        dynTitle.textContent = t.desk3Title;
        dynSub.textContent = t.desk3Sub;
      } else {
        dynTitle.textContent = t.desk1Title;
        dynSub.textContent = t.desk1Sub;
      }
      dynTitle.classList.remove('swap-fade');
      dynSub.classList.remove('swap-fade');
    }, 180);
  }

  function initAboutDesktop() {
    if (aboutInitialized || !aboutHost) return;
    aboutInitialized = true;

    const TABS_I18N = {
      tr: {
        overview: {
          title: 'Sistem > Hakkımda',
          intro: 'Atatürk Üniversitesi Bilgisayar Mühendisliği 2026 mezunuyum. Java ve Spring Boot ile backend servisleri, Python ile görüntü işleme ve dil modelleri geliştiriyor; bunları Docker ve Caddy ile kendi sunucumda yayına alıyorum.',
          rows: [
            ['Ad Soyad', 'Ruşen Orçun Koçer'],
            ['Ünvan', 'Bilgisayar Mühendisi, Backend Geliştirici'],
            ['Eğitim', 'Atatürk Üniversitesi, 2026'],
            ['Konum', 'Denizli / Erzurum, Türkiye'],
            ['Staj', 'İsdemir, 2025'],
            ['Girişim', 'biehliyet.com, 2024']
          ]
        },
        edu: {
          title: 'Sistem > Eğitim',
          intro: 'Erzurum\'da Mühendislik Fakültesi\'nde okudum. Bitirme projemde Türkçenin morfolojisine dayanan çift fazlı bir dil modeli ve bunu kullanan bir Android klavye geliştirdim.',
          rows: [
            ['Üniversite', 'Atatürk Üniversitesi'],
            ['Bölüm', 'Bilgisayar Mühendisliği, Lisans'],
            ['Dönem', '08/2022 – 06/2026'],
            ['Not Ortalaması', '2.96 / 4.00'],
            ['Bitirme Projesi', 'TurkishIME'],
            ['Odak Alanları', 'Algoritmalar, Derin Öğrenme, Dağıtık Sistemler']
          ]
        },
        biz: {
          title: 'Sistem > Girişimcilik',
          intro: '2024\'te kurulan ve sürücü kursu süreçlerini dijitalleştirmeyi hedefleyen biehliyet.com girişiminde full-stack geliştirme, ürün yönetimi ve backend API entegrasyonlarını üstlendim. Girişim bugün aktif değil.',
          rows: [
            ['Girişim', 'biehliyet.com'],
            ['Rol', 'Kurucu Ortak, Full-Stack Geliştirici'],
            ['Süre', '2024, 1 yıl'],
            ['İş Ortaklığı', '6 sürücü kursu']
          ]
        },
        exp: {
          title: 'Sistem > Staj Deneyimi',
          intro: 'Üretim hattı görüntülerinden slab numaralarını otomatik okuyan görüntü işleme tabanlı bir takip sistemi geliştirdim. YOLOv8, RetinaNet ve özel CNN mimarilerini kıyaslayıp Spring Boot ve MySQL 8 uygulamasına REST API ile bağladım.',
          rows: [
            ['Kurum', 'OYAK İskenderun Demir ve Çelik A.Ş.'],
            ['Pozisyon', 'Stajyer Bilgisayar Mühendisi'],
            ['Süre', '2025, 40 iş günü'],
            ['Teknolojiler', 'YOLOv8s, FastAPI, Spring Boot, MySQL 8'],
            ['Yetkilendirme', 'Spring Security, 3 rol']
          ]
        }
      },
      en: {
        overview: {
          title: 'System > About',
          intro: 'I graduated in Computer Engineering from Atatürk University in 2026. I build backend services with Java and Spring Boot, work on computer vision and language models in Python, and run them on my own server with Docker and Caddy.',
          rows: [
            ['Full Name', 'Ruşen Orçun Koçer'],
            ['Role', 'Computer Engineer, Backend Developer'],
            ['Education', 'Atatürk University, 2026'],
            ['Location', 'Denizli / Erzurum, Türkiye'],
            ['Internship', 'İsdemir, 2025'],
            ['Startup', 'biehliyet.com, 2024']
          ]
        },
        edu: {
          title: 'System > Education',
          intro: 'I studied at the Faculty of Engineering in Erzurum. For my graduation project I built a two-phase language model based on Turkish morphology and an Android keyboard that uses it.',
          rows: [
            ['University', 'Atatürk University'],
            ['Degree', 'B.Sc. Computer Engineering'],
            ['Period', '08/2022 – 06/2026'],
            ['GPA', '2.96 / 4.00'],
            ['Graduation Project', 'TurkishIME'],
            ['Focus Areas', 'Algorithms, Deep Learning, Distributed Systems']
          ]
        },
        biz: {
          title: 'System > Entrepreneurship',
          intro: 'Co-founded biehliyet.com in 2024 to digitize driving school workflows, handling full-stack development, product management, and backend API integrations. The venture is no longer active.',
          rows: [
            ['Venture', 'biehliyet.com'],
            ['Role', 'Co-Founder, Full-Stack Developer'],
            ['Duration', '2024, 1 year'],
            ['Partnerships', '6 driving schools']
          ]
        },
        exp: {
          title: 'System > Internship',
          intro: 'Built a computer-vision-based tracking system to read slab numbers from production line images. Benchmarked YOLOv8, RetinaNet, and custom CNNs and connected results to a Spring Boot and MySQL 8 app via REST API.',
          rows: [
            ['Company', 'OYAK İskenderun Demir ve Çelik A.Ş.'],
            ['Position', 'Computer Engineering Intern'],
            ['Duration', '2025, 40 work days'],
            ['Stack', 'YOLOv8s, FastAPI, Spring Boot, MySQL 8'],
            ['Auth', 'Spring Security, 3 roles']
          ]
        }
      }
    };

    let activeKey = 'overview';

    function renderAbout() {
      const lang = curLang();
      const t = wtr();
      const isPers = activeKey === 'personalization';
      const cur = !isPers ? TABS_I18N[lang][activeKey] : null;
      const mainHtml = isPers
        ? renderPersonalizationTab(lang)
        : `
            <div>
              <h3 style="margin:0;font-size:1.1rem;font-weight:700;">${cur.title}</h3>
              <p style="margin:6px 0 0;font-size:.76rem;line-height:1.55;opacity:.85;">${cur.intro}</p>
            </div>
            <div class="wset-spec-card">
              ${cur.rows.map(([k, v]) => `
                <div class="wset-spec-row">
                  <span class="wset-spec-key">${k}</span>
                  <span class="wset-spec-val">${v}</span>
                </div>
              `).join('')}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:2px;">
              <button type="button" class="win11-link-btn" id="wset-cv-view">${t.cvPreview}</button>
              <a href="/files/Rusen_Orcun_Kocer_CV_${lang.toUpperCase()}.pdf" download="Rusen_Orcun_Kocer_CV_${lang.toUpperCase()}.pdf" class="win11-link-btn ghost">${t.cvDl}</a>
            </div>
          `;

      aboutHost.innerHTML = `
        <div class="wsk-titlebar">
          <div class="wset-bar-left">
            <button type="button" class="wset-back-btn" id="wset-back-desk-btn" title="${lang === 'en' ? 'Back to Projects desktop' : 'Projelerim masaüstüne dön'}">
              ${lang === 'en' ? 'Desktop' : 'Projelerim'}
            </button>
            <span>${t.settingsTitle}</span>
          </div>
          <a href="https://github.com/rusenorcun" target="_blank" rel="noopener noreferrer" class="win11-tb-link">GitHub</a>
        </div>
        <div class="wset-body">
          <aside class="wset-side">
            <div class="wset-profile">
              <div class="wset-avatar">RO</div>
              <div style="min-width:0;">
                <div style="font-size:.76rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Ruşen Orçun</div>
                <div style="font-size:.64rem;opacity:.68;">rorcun.com</div>
              </div>
            </div>
            <button type="button" class="wset-nav-btn ${activeKey === 'overview' ? 'active' : ''}" data-atab="overview">${icon('user')}<span>${t.settingsNav[0]}</span></button>
            <button type="button" class="wset-nav-btn ${activeKey === 'edu' ? 'active' : ''}" data-atab="edu">${icon('education')}<span>${t.settingsNav[1]}</span></button>
            <button type="button" class="wset-nav-btn ${activeKey === 'biz' ? 'active' : ''}" data-atab="biz">${icon('briefcase')}<span>${t.settingsNav[2]}</span></button>
            <button type="button" class="wset-nav-btn ${activeKey === 'exp' ? 'active' : ''}" data-atab="exp">${icon('factory')}<span>${t.settingsNav[3]}</span></button>
            <button type="button" class="wset-nav-btn ${activeKey === 'personalization' ? 'active' : ''}" data-atab="personalization">${icon('palette')}<span>${t.settingsNav[4]}</span></button>
          </aside>
          <div class="wset-main">${mainHtml}</div>
        </div>
      `;

      aboutHost.querySelectorAll('[data-atab]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeKey = btn.dataset.atab;
          playClick();
          renderAbout();
        });
      });

      const backDeskBtn = aboutHost.querySelector('#wset-back-desk-btn');
      if (backDeskBtn) {
        backDeskBtn.addEventListener('click', () => {
          playClick();
          switchDesk(1);
        });
      }

      if (isPers) {
        bindPersonalizationTab(aboutHost, renderAbout, () => switchDesk(1));
      } else {
        const cvBtn = aboutHost.querySelector('#wset-cv-view');
        if (cvBtn) {
          cvBtn.addEventListener('click', () => {
            const orig = document.getElementById('btn-view-cv');
            if (orig) orig.click();
          });
        }
      }
    }

    aboutRenderFn = renderAbout;
    aboutSetTabFn = (tabKey) => {
      activeKey = tabKey;
      renderAbout();
    };
    renderAbout();
  }

  function renderTaskViewPreviews() {
    // 1. Live Desktop 1 miniature preview (icons + active windows)
    if (tvThumb1) {
      const miniIcons = REPOS.slice(0, 8).map(r =>
        `<span class="tv-mini-dot" style="background:${r.bg};"></span>`
      ).join('');
      const hasOpen = Array.from(openWindows.keys()).some(id => id !== 'vscode');
      tvThumb1.innerHTML = `
        <div class="tv-mini-icons">${miniIcons}</div>
        ${hasOpen ? `<div class="tv-mini-win"></div>` : ''}
        <div class="tv-mini-taskbar"></div>
      `;
    }

    // 2. Live Desktop 2 miniature preview (3D globe canvas snapshot + mini skill bars)
    if (tvThumb2) {
      const globeCanvas = document.getElementById('win11-skills-globe');
      let globeImgHtml = `<div style="width:32px;height:32px;border-radius:50%;border:1.5px solid rgba(124,140,248,0.65);margin:auto;"></div>`;
      if (globeCanvas && globeCanvas.width > 0) {
        try {
          const dataUrl = globeCanvas.toDataURL('image/png');
          globeImgHtml = `<img class="tv-mini-globe" src="${dataUrl}" alt="" />`;
        } catch {
          // Keep clean fallback ring
        }
      }
      tvThumb2.innerHTML = `
        <div class="tv-mini-skills">
          ${globeImgHtml}
          <div class="tv-mini-bars"><i></i><i></i><i></i><i></i><i></i></div>
        </div>
        <div class="tv-mini-taskbar"></div>
      `;
    }

    // 3. Live Desktop 3 miniature preview (Settings -> About window)
    if (tvThumb3) {
      tvThumb3.innerHTML = `
        <div class="tv-mini-skills" style="grid-template-columns:30% 1fr;">
          <div style="display:flex;flex-direction:column;gap:4px;">
            <i style="display:block;height:12px;width:12px;border-radius:50%;background:linear-gradient(135deg,#6366F1,#38BDF8);"></i>
            <i style="display:block;height:3px;border-radius:99px;background:rgba(148,163,184,0.5);"></i>
            <i style="display:block;height:3px;border-radius:99px;background:rgba(148,163,184,0.35);"></i>
          </div>
          <div class="tv-mini-bars"><i></i><i></i><i></i><i></i><i></i></div>
        </div>
        <div class="tv-mini-taskbar"></div>
      `;
    }

    // 4. Centered open app cards in blurred Task View area
    if (!tvWindowsEl) return;
    const entries = Array.from(openWindows.entries());
    if (!entries.length) {
      tvWindowsEl.innerHTML = '';
      return;
    }

    tvWindowsEl.innerHTML = entries.map(([id]) => {
      const meta = getAppMeta(id);
      if (!meta) return '';
      const ic = meta.iconImg
        ? `<img src="${meta.iconImg}" alt="" width="14" height="14" style="border-radius:3px;object-fit:cover;" />`
        : `<span style="font-size:.66rem;">${meta.icon}</span>`;
      return `
        <button type="button" class="tv-win-card" data-tv-focus="${id}">
          <div class="tv-win-head">${ic}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${meta.short || meta.title}</span></div>
          <div class="tv-win-preview" data-tv-prev="${id}"></div>
        </button>
      `;
    }).join('');

    // Inject live scaled-down miniature snapshot of each real app window body!
    entries.forEach(([id, w]) => {
      const slot = tvWindowsEl.querySelector(`[data-tv-prev="${id}"]`);
      const bodyEl = w.el && w.el.querySelector('.win11-win-body');
      if (!slot || !bodyEl) return;

      const srcW = Math.max(240, bodyEl.clientWidth || w.el.offsetWidth || 540);
      const srcH = Math.max(160, bodyEl.clientHeight || w.el.offsetHeight || 360);
      const scale = Math.min(210 / srcW, 118 / srcH);

      const clone = bodyEl.cloneNode(true);
      clone.classList.add('tv-win-clone');
      clone.style.width = `${srcW}px`;
      clone.style.height = `${srcH}px`;
      clone.style.transform = `scale(${scale})`;
      clone.style.left = `${Math.max(0, (210 - srcW * scale) / 2)}px`;
      clone.style.top = `${Math.max(0, (118 - srcH * scale) / 2)}px`;
      clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));

      // Copy live canvas pixels (e.g., PollingRateTest waveform!) into cloned canvases
      const origCanvases = bodyEl.querySelectorAll('canvas');
      const cloneCanvases = clone.querySelectorAll('canvas');
      origCanvases.forEach((oc, i) => {
        const cc = cloneCanvases[i];
        if (!cc || oc.width === 0 || oc.height === 0) return;
        cc.width = oc.width;
        cc.height = oc.height;
        try { cc.getContext('2d').drawImage(oc, 0, 0); } catch {}
      });

      slot.appendChild(clone);
    });

    tvWindowsEl.querySelectorAll('[data-tv-focus]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.tvFocus;
        const win = openWindows.get(id);
        closePopovers();
        if (id !== 'vscode' && activeDesk !== 1) switchDesk(1);
        if (win) {
          win.minimized = false;
          win.el.style.display = 'flex';
          bringToFront(win.el);
          syncTaskbar();
        }
      });
    });
  }

  function initSkillsDesktop() {
    if (skillsInitialized || !skillsHost) return;
    skillsInitialized = true;

    const t = wtr();
    const lang = curLang();
    skillsHost.innerHTML = `
      <div class="wsk-titlebar">
        <span>${t.skillsTitle}</span>
      </div>
      <div class="wsk-body">
        <div class="wsk-globe-col">
          <canvas id="win11-skills-globe"></canvas>
        </div>
        <div class="wsk-list-col" id="wsk-list-col">
          ${SKILLS_CONFIG.map(skill => {
            const cat = SKILL_CATEGORIES[skill.id]?.[lang] || skill.badge || '';
            return `
              <button type="button" class="wsk-item" data-skill-id="${skill.id}">
                <div>
                  <div class="wsk-item-name">${skill.name}</div>
                  <div class="wsk-item-cat">${cat}</div>
                </div>
                <span class="wsk-item-file">${skill.filename || 'snippet'}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    try {
      skillsGlobe = new Globe3D('win11-skills-globe', SKILLS_CONFIG);
      skillsGlobe.isVisible = true;
      if (typeof skillsGlobe.start === 'function') skillsGlobe.start();
    } catch {
      skillsGlobe = null;
    }

    skillsHost.querySelectorAll('.wsk-item').forEach(btn => {
      const skill = SKILLS_CONFIG.find(s => s.id === btn.dataset.skillId);
      if (!skill) return;
      btn.addEventListener('mouseenter', () => {
        if (skillsGlobe && typeof skillsGlobe.focusSkill === 'function') {
          skillsGlobe.focusSkill(skill.id);
        }
      });
      btn.addEventListener('mouseleave', () => {
        if (skillsGlobe && typeof skillsGlobe.unfocusSkill === 'function') {
          skillsGlobe.unfocusSkill();
        }
      });
      btn.addEventListener('click', () => {
        // Open or restore the single VS Code instance with this skill's code as a new tab!
        openSkillInVsCode(skill);
      });
    });
  }

  function switchDesk(desk) {
    const target = desk === 3 ? 3 : (desk === 2 ? 2 : 1);
    if (target === 2) initSkillsDesktop();
    if (target === 3) initAboutDesktop();
    if (activeDesk === target) return;
    activeDesk = target;
    if (desktopsTrack) desktopsTrack.setAttribute('data-active-desk', String(target));
    if (taskviewBar) {
      taskviewBar.classList.remove('open');
      taskviewBar.setAttribute('aria-hidden', 'true');
      screen.classList.remove('is-taskview');
      taskviewBar.querySelectorAll('.tv-desk-card').forEach(c => {
        c.classList.toggle('active', Number(c.dataset.desk) === target);
      });
    }
    swapHeaderCopy(target);
    if (skillsGlobe) {
      skillsGlobe.isVisible = target === 2;
      if (target === 2 && typeof skillsGlobe.resize === 'function') {
        setTimeout(() => skillsGlobe.resize(), 120);
      }
    }
    document.dispatchEvent(new CustomEvent('win11DeskChanged', { detail: { desk: target } }));
  }

  window.__win11Desktop = {
    getActiveDesk: () => activeDesk,
    switchDesk
  };

  if (taskviewBtn && taskviewBar) {
    taskviewBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !taskviewBar.classList.contains('open');
      closePopovers();
      if (willOpen) {
        renderTaskViewPreviews();
        screen.classList.add('is-taskview');
        taskviewBar.classList.add('open');
        taskviewBar.setAttribute('aria-hidden', 'false');
      }
    });
    taskviewBar.addEventListener('click', (e) => e.stopPropagation());
    taskviewBar.querySelectorAll('.tv-desk-card').forEach(card => {
      card.addEventListener('click', () => switchDesk(Number(card.dataset.desk)));
    });
  }

  if (settingsBtn) {
    settingsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopovers();
      switchDesk(3);
    });
  }

  // Intercept non-nav Start Menu / in-page links to #skills, #about, or #projects so they land on the right virtual desktop!
  document.addEventListener('click', (e) => {
    const link = e.target.closest && e.target.closest('a[href="#skills"], a[href="#about"], a[href="#projects"]');
    if (!link || link.classList.contains('nav-link')) return;
    const href = link.getAttribute('href');
    if (href === '#skills') {
      e.preventDefault();
      e.stopImmediatePropagation();
      const proj = document.getElementById('projects');
      if (proj) proj.scrollIntoView({ behavior: 'smooth', block: 'start' });
      switchDesk(2);
    } else if (href === '#about') {
      e.preventDefault();
      e.stopImmediatePropagation();
      const proj = document.getElementById('projects');
      if (proj) proj.scrollIntoView({ behavior: 'smooth', block: 'start' });
      switchDesk(3);
    } else if (href === '#projects') {
      switchDesk(1);
    }
  }, true);
  const lidToggleBtn = document.getElementById('btn-laptop-lid-toggle');
  const trayToggle = document.getElementById('win11-tray-toggle');
  const trayPopup = document.getElementById('win11-tray-popup');
  const traySolovixBtn = document.getElementById('win11-tray-solovix');
  const trayPacmanBtn = document.getElementById('win11-tray-pacman');

  const iconHtml = (repo, size = 40, radius = 10) => {
    if (repo.iconSvg) {
      return `<div class="win11-icon-box" style="width:${size}px;height:${size}px;border-radius:${radius}px;background:transparent;box-shadow:none;">${repo.iconSvg}</div>`;
    }
    return repo.iconImg
      ? `<div class="win11-icon-box" style="width:${size}px;height:${size}px;border-radius:${radius}px;background:transparent;box-shadow:none;overflow:hidden;"><img src="${repo.iconImg}" alt="${repo.short}" draggable="false" /></div>`
      : `<div class="win11-icon-box" style="width:${size}px;height:${size}px;border-radius:${radius}px;background:${repo.bg};font-size:${Math.round(size * 0.38)}px;">${repo.icon}</div>`;
  };

  // Strict scroll isolation: outer page NEVER moves when mouse is inside the laptop screen.
  // Only scrollable inner elements (windows, VS Code, README, etc.) scroll within their bounds.
  screen.addEventListener('wheel', (e) => {
    e.stopPropagation();
    let el = e.target;
    while (el && el !== screen) {
      if (el instanceof HTMLElement && el.scrollHeight > el.clientHeight + 1) {
        const style = window.getComputedStyle(el);
        const canScrollY = style.overflowY === 'auto' || style.overflowY === 'scroll';
        if (canScrollY) {
          const atTop = el.scrollTop <= 0;
          const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
          if ((e.deltaY < 0 && !atTop) || (e.deltaY > 0 && !atBottom)) {
            return; // Scroll only this inner container
          }
        }
      }
      el = el.parentElement;
    }
    e.preventDefault(); // Wallpaper or inner scroll boundary -> block outer page scroll completely!
  }, { passive: false });

  if (!stage || !screen || !iconsEl || !windowsLayer) return;

  function bringToFront(targetEl = null) {
    const wins = Array.from(screen.querySelectorAll('.win11-window'));
    wins.sort((a, b) => (parseInt(a.style.zIndex, 10) || 20) - (parseInt(b.style.zIndex, 10) || 20));
    let next = 20;
    wins.forEach(w => {
      if (w === targetEl) return;
      w.style.zIndex = String(Math.min(34, next++));
    });
    const topZ = String(Math.min(36, Math.max(21, next)));
    if (targetEl) {
      targetEl.style.zIndex = topZ;
      return topZ;
    }
    return topZ;
  }
  const openWindows = new Map(); // id -> { el, minimized, cleanup? }
  const isTouch = window.matchMedia('(hover: none)').matches;

  /* 1. Single Smart Lid Open/Close Toggle (remembers state until page reload) */
  let seqTimers = [];
  let hasAutoOpened = false;
  let lidIsOpen = false;

  function clearSeqTimers() {
    seqTimers.forEach(t => clearTimeout(t));
    seqTimers = [];
  }

  function updateLidToggleLabel() {
    if (lidToggleBtn) {
      const t = wtr();
      lidToggleBtn.textContent = lidIsOpen ? t.closeLid : t.openLid;
    }
  }

  function closeLid() {
    clearSeqTimers();
    lidIsOpen = false;
    updateLidToggleLabel();
    stage.classList.remove('is-open', 'is-booting', 'is-ready');
    stage.classList.add('is-closed');
  }

  function playOpenSequence(instantStart = false) {
    clearSeqTimers();
    lidIsOpen = true;
    updateLidToggleLabel();

    if (instantStart) {
      stage.classList.add('no-anim');
      stage.classList.remove('is-tilting', 'is-open', 'is-booting', 'is-ready');
      stage.classList.add('is-closed');
      void stage.offsetWidth;
      stage.classList.remove('no-anim');
      void stage.offsetWidth;
    }

    // 1. Hold closed edge briefly (when first arriving), then lift lid + Win11 boot spinner
    seqTimers.push(setTimeout(() => {
      stage.classList.remove('is-closed');
      stage.classList.add('is-open', 'is-booting');
    }, instantStart ? 700 : 120));

    // 2. Cross-fade boot screen into the live interactive Win11 desktop
    seqTimers.push(setTimeout(() => {
      stage.classList.remove('is-booting');
      stage.classList.add('is-ready');
    }, instantStart ? 3700 : 2800));
  }

  updateLidToggleLabel();

  // React deterministically to sectionChanged (works even with 3D scroll-stacking overlap!)
  // so the lid smoothly closes when leaving to #hero OR #contact and re-opens on return.
  document.addEventListener('sectionChanged', (e) => {
    const id = e.detail?.id;
    if (id === 'projects') {
      if (!lidIsOpen && !userSlept) {
        hasAutoOpened = true;
        playOpenSequence(true);
      }
    } else {
      closePopovers();
      if (lidIsOpen) {
        closeLid();
      }
    }
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !hasAutoOpened) {
          hasAutoOpened = true;
          playOpenSequence(true);
        }
      });
    }, { threshold: 0.25 });
    io.observe(stage);
  } else if (!hasAutoOpened) {
    hasAutoOpened = true;
    playOpenSequence(true);
  }

  if (lidToggleBtn) {
    lidToggleBtn.addEventListener('click', () => {
      hasAutoOpened = true;
      if (lidIsOpen) {
        closeLid();
      } else {
        playOpenSequence(false);
      }
    });
  }

  function setFullscreen() {
    // Fullscreen button removed per user request; kept as safe no-op for legacy callers.
  }

  /* 2. Draggable Snap-to-Grid Desktop Shortcut Icons (Cookie Persisted, Symmetric Full-Width Grid) */
  const ICON_COOKIE_DESKTOP = 'rorcun_win11_icon_grid_v3';
  const ICON_COOKIE_MOBILE = 'rorcun_win11_icon_grid_m_v1';
  const isMobileGrid = () => (iconsEl.clientWidth || screen.clientWidth || window.innerWidth) < 640;
  const activeIconCookie = () => (isMobileGrid() ? ICON_COOKIE_MOBILE : ICON_COOKIE_DESKTOP);

  function getGridMetrics() {
    const w = iconsEl.clientWidth || screen.clientWidth || 1080;
    const h = iconsEl.clientHeight || (screen.clientHeight - 36) || 580;
    const mobile = w < 640;
    const padX = mobile ? 8 : 14;
    const padY = mobile ? 10 : 14;
    const iconW = mobile ? 72 : 82;
    const cellH = mobile ? 78 : 88;
    const cols = Math.max(4, Math.floor((w - padX * 2) / (mobile ? 74 : 90)));
    const rows = Math.max(2, Math.floor((h - padY * 2) / cellH));
    // Distribute columns evenly from left padX to right padX so the rightmost column sits flush at the edge
    const stepX = cols > 1 ? (w - padX * 2 - iconW) / (cols - 1) : 0;
    return { w, h, mobile, padX, padY, iconW, cellH, cols, rows, stepX };
  }

  function readGridCookie(key = activeIconCookie()) {
    try {
      const m = document.cookie.match(new RegExp('(?:^|; )' + key + '=([^;]*)'));
      return m ? JSON.parse(decodeURIComponent(m[1])) : {};
    } catch {
      return {};
    }
  }

  function saveGridCookie(posMap, key = activeIconCookie()) {
    try {
      const encoded = encodeURIComponent(JSON.stringify(posMap));
      document.cookie = `${key}=${encoded}; max-age=31536000; path=/; SameSite=Lax`;
    } catch {
      // Ignore if cookies are disabled
    }
  }

  function getGridBounds() {
    return getGridMetrics();
  }

  function buildGridOverlay() {
    let overlay = iconsEl.querySelector('.win11-grid-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'win11-grid-overlay';
      iconsEl.insertBefore(overlay, iconsEl.firstChild);
    }
    const { cols, rows, padX, padY, stepX, cellH } = getGridMetrics();
    const cells = [];
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        cells.push(`<div class="win11-grid-cell" data-col="${c}" data-row="${r}" style="left:${Math.round(padX + c * stepX)}px;top:${padY + r * cellH}px;"></div>`);
      }
    }
    overlay.innerHTML = cells.join('');
    return overlay;
  }

  function highlightTargetCell(col, row) {
    const overlay = iconsEl.querySelector('.win11-grid-overlay');
    if (!overlay) return;
    overlay.querySelectorAll('.win11-grid-cell.target').forEach(c => c.classList.remove('target'));
    if (col === null || row === null) return;
    const cell = overlay.querySelector(`[data-col="${col}"][data-row="${row}"]`);
    if (cell) cell.classList.add('target');
  }

  let lastIsMobileGrid = isMobileGrid();
  const iconPositions = new Map(); // id -> { col, row }
  const getDesktopItems = () => [createThisPcItem(curLang()), createRecycleBinItem(curLang()), ...REPOS];

  function initPositions(sourceMap = readGridCookie()) {
    const { cols, rows, mobile } = getGridMetrics();
    const used = new Set();
    const items = getDesktopItems();
    iconPositions.clear();

    // Restore valid cookie positions first
    items.forEach(repo => {
      const saved = sourceMap[repo.id];
      if (Array.isArray(saved) && saved.length === 2) {
        const col = Math.max(0, Math.min(cols - 1, Math.floor(saved[0])));
        const row = Math.max(0, Math.min(rows - 1, Math.floor(saved[1])));
        const key = `${col},${row}`;
        if (!used.has(key)) {
          used.add(key);
          iconPositions.set(repo.id, { col, row });
        }
      }
    });

    // Pin ONLY This PC (0,0) and Recycle Bin (0,1) on the left edge by default
    const placeFixed = (id, col, row) => {
      if (iconPositions.has(id)) return;
      const cc = Math.max(0, Math.min(cols - 1, col));
      const rr = Math.max(0, Math.min(rows - 1, row));
      const key = `${cc},${rr}`;
      if (!used.has(key)) {
        used.add(key);
        iconPositions.set(id, { col: cc, row: rr });
      }
    };
    placeFixed('this-pc', 0, 0);
    placeFixed('recycle-bin', 0, 1);

    // Stack ALL project shortcuts on the right side (rightmost column inward, top-to-bottom).
    // On mobile, avoid filling column 0 below row 1 so the bottom-left folded Sticky Note widget stays clear!
    items.forEach(repo => {
      if (iconPositions.has(repo.id)) return;
      for (let c = cols - 1; c >= 0; c--) {
        if (mobile && c === 0) continue;
        for (let r = 0; r < rows; r++) {
          const key = `${c},${r}`;
          if (!used.has(key)) {
            used.add(key);
            iconPositions.set(repo.id, { col: c, row: r });
            return;
          }
        }
      }
      // Fallback if screen is extremely compact
      for (let c = cols - 1; c >= 0; c--) {
        for (let r = 0; r < rows; r++) {
          const key = `${c},${r}`;
          if (!used.has(key)) {
            used.add(key);
            iconPositions.set(repo.id, { col: c, row: r });
            return;
          }
        }
      }
    });
  }

  function resetIconGrid() {
    deleteCookie(activeIconCookie());
    resetWallpaper();
    initPositions({});
    iconsEl.querySelectorAll('.win11-shortcut').forEach(btn => {
      const p = iconPositions.get(btn.dataset.openId);
      if (p) placeButton(btn, p);
    });
    if (stickyCtrl) {
      stickyCtrl.showToast(curLang() === 'en' ? 'Desktop layout reset' : 'Masaüstü düzeni sıfırlandı');
    }
  }

  function persistPositions() {
    const out = {};
    iconPositions.forEach((p, id) => { out[id] = [p.col, p.row]; });
    saveGridCookie(out);
  }

  function placeButton(btn, pos) {
    const { padX, padY, stepX, cellH } = getGridMetrics();
    btn.style.left = `${Math.round(padX + pos.col * stepX)}px`;
    btn.style.top = `${padY + pos.row * cellH}px`;
  }

  initPositions();

  iconsEl.innerHTML = `<div class="win11-grid-overlay"></div>` + getDesktopItems().map(repo => `
    <button type="button" class="win11-shortcut" data-open-id="${repo.id}" title="${repo.title}">
      ${iconHtml(repo, 40, 10)}
      <span>${repo.short}</span>
    </button>
  `).join('');

  buildGridOverlay();

  // Re-layout icons cleanly inside symmetric grid bounds on window resize
  window.addEventListener('resize', () => {
    const nowMobile = isMobileGrid();
    if (nowMobile !== lastIsMobileGrid) {
      lastIsMobileGrid = nowMobile;
      initPositions(readGridCookie());
    }
    buildGridOverlay();
    const { cols, rows } = getGridMetrics();
    iconsEl.querySelectorAll('.win11-shortcut').forEach(btn => {
      const p = iconPositions.get(btn.dataset.openId);
      if (!p) return;
      p.col = Math.max(0, Math.min(cols - 1, p.col));
      p.row = Math.max(0, Math.min(rows - 1, p.row));
      placeButton(btn, p);
    });
  });

  iconsEl.querySelectorAll('.win11-shortcut').forEach(btn => {
    const id = btn.dataset.openId;
    const pos = iconPositions.get(id) || { col: 0, row: 0 };
    placeButton(btn, pos);

    btn.setAttribute('draggable', 'false');
    btn.addEventListener('dragstart', (e) => e.preventDefault());

    let dragging = false, moved = false;
    let startX = 0, startY = 0, origLeft = 0, origTop = 0, lastCurL = 0, lastCurT = 0;

    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      e.stopPropagation();
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      origLeft = btn.offsetLeft;
      origTop = btn.offsetTop;
      lastCurL = origLeft;
      lastCurT = origTop;
      btn.setPointerCapture(e.pointerId);
    });

    btn.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 6) return;
      moved = true;
      btn.classList.add('is-dragging');
      const maxL = Math.max(0, iconsEl.clientWidth - btn.offsetWidth);
      const maxT = Math.max(0, iconsEl.clientHeight - btn.offsetHeight);
      lastCurL = Math.max(0, Math.min(maxL, origLeft + dx));
      lastCurT = Math.max(0, Math.min(maxT, origTop + dy));
      btn.style.transform = `translate3d(${lastCurL - origLeft}px, ${lastCurT - origTop}px, 0)`;
    });

    function finishDrag() {
      if (!dragging) return;
      dragging = false;
      btn.classList.remove('is-dragging');
      btn.style.transform = '';
      if (!moved) return;

      const { cols, rows, padX, padY, stepX, cellH } = getGridMetrics();
      const targetCol = Math.max(0, Math.min(cols - 1, stepX > 0 ? Math.round((lastCurL - padX) / stepX) : 0));
      const targetRow = Math.max(0, Math.min(rows - 1, Math.round((lastCurT - padY) / cellH)));
      const oldPos = iconPositions.get(id);

      // Swap with occupant so icons NEVER overlap
      let occupantId = null;
      iconPositions.forEach((p, otherId) => {
        if (otherId !== id && p.col === targetCol && p.row === targetRow) occupantId = otherId;
      });

      iconPositions.set(id, { col: targetCol, row: targetRow });
      placeButton(btn, { col: targetCol, row: targetRow });

      if (occupantId && oldPos) {
        iconPositions.set(occupantId, { col: oldPos.col, row: oldPos.row });
        const otherBtn = iconsEl.querySelector(`[data-open-id="${occupantId}"]`);
        if (otherBtn) placeButton(otherBtn, oldPos);
      }

      persistPositions();
    }

    btn.addEventListener('pointerup', finishDrag);
    btn.addEventListener('pointercancel', finishDrag);

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (moved) { moved = false; return; }
      iconsEl.querySelectorAll('.win11-shortcut').forEach(s => s.classList.remove('selected'));
      btn.classList.add('selected');
      if (isTouch) openApp(id);
    });
    btn.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      openApp(id);
    });
  });

  function closePopovers() {
    if (startMenu) startMenu.classList.remove('open');
    if (searchResults) searchResults.classList.remove('open');
    if (trayPopup) trayPopup.classList.remove('open');
    if (notifPanel) {
      notifPanel.classList.remove('open');
      notifPanel.setAttribute('aria-hidden', 'true');
    }
    if (taskviewBar) {
      taskviewBar.classList.remove('open');
      taskviewBar.setAttribute('aria-hidden', 'true');
      screen.classList.remove('is-taskview');
    }
    if (clockBtn) clockBtn.classList.remove('active');
    if (ctxMenuCtrl) ctxMenuCtrl.hide();
    if (powerCtrl) powerCtrl.closePowerMenu();
  }

  screen.addEventListener('click', closePopovers);

  if (clockBtn && notifPanel) {
    clockBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !notifPanel.classList.contains('open');
      closePopovers();
      if (willOpen) {
        notifPanel.classList.add('open');
        notifPanel.setAttribute('aria-hidden', 'false');
        clockBtn.classList.add('active');
        playNotif();
      }
    });
    notifPanel.addEventListener('click', (e) => e.stopPropagation());
  }

  if (notifClear && notifList) {
    notifClear.addEventListener('click', () => {
      playClick();
      notifsCleared = true;
      renderNotifications();
    });
  }

  document.addEventListener('click', (e) => {
    if (notifPanel && notifPanel.classList.contains('open') && !screen.contains(e.target)) {
      closePopovers();
    }
  });

  /* 3. Start Menu Content */
  const smPinned = document.getElementById('sm-pinned-grid');
  if (smPinned) {
    smPinned.innerHTML = PINNED_IDS.map(id => {
      const r = REPOS.find(x => x.id === id);
      return `
        <button type="button" class="sm-pin-btn" data-open-id="${r.id}">
          ${iconHtml(r, 34, 8)}
          <span>${r.short}</span>
        </button>
      `;
    }).join('');
    smPinned.querySelectorAll('[data-open-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        startMenu.classList.remove('open');
        openApp(btn.dataset.openId);
      });
    });
  }

  const smRec = document.getElementById('sm-rec-list');
  if (smRec) {
    smRec.innerHTML = RECOMMENDED_REPOS.map(r => `
      <a class="sm-rec-link" href="${r.github}" target="_blank" rel="noopener noreferrer">
        <span><strong>${r.title}</strong> <span style="opacity:.65;">${r.lang}</span></span>
        <span style="opacity:.65;">GitHub</span>
      </a>
    `).join('');
  }

  if (startBtn && startMenu) {
    startBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (trayPopup) trayPopup.classList.remove('open');
      if (searchResults) searchResults.classList.remove('open');
      startMenu.classList.toggle('open');
    });
    startMenu.addEventListener('click', (e) => e.stopPropagation());
    startMenu.querySelectorAll('.sm-nav-link').forEach(a => {
      a.addEventListener('click', () => {
        startMenu.classList.remove('open');
        if (stage.classList.contains('is-fullscreen')) {
          setFullscreen(false);
        }
      });
    });
  }

  if (explorerBtn) {
    explorerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (startMenu) startMenu.classList.remove('open');
      if (trayPopup) trayPopup.classList.remove('open');
      if (searchResults) searchResults.classList.remove('open');
      openApp('cv-folder');
    });
  }

  if (vscodeBtn) {
    vscodeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopovers();
      openApp('vscode');
    });
  }

  if (terminalBtn) {
    terminalBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopovers();
      openApp('terminal');
    });
  }

  if (smTerminalBtn) {
    smTerminalBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopovers();
      openApp('terminal');
    });
  }

  if (smTaskmgrBtn) {
    smTaskmgrBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopovers();
      openApp('taskmgr');
    });
  }

  if (trayTaskmgrBtn) {
    trayTaskmgrBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopovers();
      openApp('taskmgr');
    });
  }

  /* 4. Live Taskbar Search */
  if (searchInput && searchResults) {
    function renderSearch(q) {
      const term = q.trim().toLocaleLowerCase('tr');
      const searchable = [
        createThisPcItem(curLang()),
        createRecycleBinItem(curLang()),
        ...REPOS.map(localize),
        createTerminalItem(curLang()),
        createTaskManagerItem(curLang())
      ];
      const matches = term
        ? searchable.filter(r => `${r.title} ${r.short} ${r.lang} ${r.desc}`.toLocaleLowerCase('tr').includes(term))
        : searchable.slice(0, 6);
      if (!matches.length) {
        searchResults.innerHTML = `<div style="padding:8px 10px;font-size:.72rem;opacity:.7;">${L('Sonuç bulunamadı.', 'No results found.')}</div>`;
      } else {
        searchResults.innerHTML = matches.map(r => `
          <button type="button" class="win11-sr-item" data-open-id="${r.id}">
            <span>${r.title}</span>
            <span style="opacity:.6;font-size:.66rem;">${r.lang}</span>
          </button>
        `).join('');
        searchResults.querySelectorAll('[data-open-id]').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            searchResults.classList.remove('open');
            searchInput.value = '';
            openApp(btn.dataset.openId);
          });
        });
      }
      searchResults.classList.add('open');
    }

    searchInput.addEventListener('click', (e) => e.stopPropagation());
    searchInput.addEventListener('focus', () => renderSearch(searchInput.value));
    searchInput.addEventListener('input', () => renderSearch(searchInput.value));
  }

  /* 5. Hidden Pac-Man in System Tray (^) */
  if (trayToggle && trayPopup) {
    trayToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      if (startMenu) startMenu.classList.remove('open');
      if (searchResults) searchResults.classList.remove('open');
      trayPopup.classList.toggle('open');
    });
    trayPopup.addEventListener('click', (e) => e.stopPropagation());
  }

  if (traySolovixBtn) {
    traySolovixBtn.addEventListener('click', () => {
      if (trayPopup) trayPopup.classList.remove('open');
      openApp('solovix');
    });
  }

  if (trayPacmanBtn) {
    trayPacmanBtn.addEventListener('click', () => {
      if (trayPopup) trayPopup.classList.remove('open');
      if (stage.classList.contains('is-fullscreen')) {
        setFullscreen(false);
      }
      const hiddenBubble = document.getElementById('btn-pacman-bubble');
      const modal = document.getElementById('pacman-modal');
      if (hiddenBubble) {
        hiddenBubble.click();
      } else if (modal) {
        modal.classList.add('active');
      }
    });
  }

  /* 6. Live Ticking Clock (HH:MM:SS, locale synced with TR/EN) */
  function updateClock() {
    const loc = curLang() === 'en' ? 'en-US' : 'tr-TR';
    const now = new Date();
    const compact = window.innerWidth <= 480;
    if (clockEl) {
      clockEl.textContent = now.toLocaleTimeString(loc, compact
        ? { hour: '2-digit', minute: '2-digit', hour12: false }
        : { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }
      );
    }
    if (dateEl) dateEl.textContent = now.toLocaleDateString(loc, { day: '2-digit', month: '2-digit', year: 'numeric' });
    if (notifDateFull) notifDateFull.textContent = now.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  updateClock();
  setInterval(updateClock, 1000);
  applyWindowLanguage();

  /* 7. Window Manager */
  function syncTaskbar() {
    // Highlight pinned taskbar buttons directly (never add duplicate icons!)
    if (explorerBtn) {
      const expWin = openWindows.get('this-pc') || openWindows.get('cv-folder');
      explorerBtn.classList.toggle('running', Boolean(expWin));
      explorerBtn.classList.toggle('active', Boolean(expWin && !expWin.minimized));
    }
    if (vscodeBtn) {
      const vsWin = openWindows.get('vscode');
      vscodeBtn.classList.toggle('running', Boolean(vsWin));
      vscodeBtn.classList.toggle('active', Boolean(vsWin && !vsWin.minimized));
    }
    if (terminalBtn) {
      const termWin = openWindows.get('terminal');
      terminalBtn.classList.toggle('running', Boolean(termWin));
      terminalBtn.classList.toggle('active', Boolean(termWin && !termWin.minimized));
    }

    if (!tbApps) return;
    const prevIds = new Set(Array.from(tbApps.querySelectorAll('[data-tb-id]')).map(el => el.dataset.tbId));
    const entries = Array.from(openWindows.entries()).filter(([id]) => id !== 'cv-folder' && id !== 'this-pc' && id !== 'vscode' && id !== 'terminal');

    // Remove buttons for closed windows
    tbApps.querySelectorAll('[data-tb-id]').forEach(el => {
      if (!openWindows.has(el.dataset.tbId)) el.remove();
    });

    // Update or smoothly fade-in open app buttons with REAL icons!
    entries.forEach(([id, w]) => {
      const r = getAppMeta(id);
      if (!r) return;
      let btn = tbApps.querySelector(`[data-tb-id="${id}"]`);
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.tbId = id;
        btn.title = r.title;
        btn.innerHTML = r.iconImg
          ? `<img src="${r.iconImg}" alt="${r.short}" width="20" height="20" style="border-radius:5px;display:block;object-fit:cover;" />`
          : `<span style="font-size:.66rem;font-weight:700;padding:3px 5px;border-radius:5px;background:${r.bg};color:#fff;">${r.icon}</span>`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const win = openWindows.get(id);
          if (!win) return;
          win.minimized = false;
          win.el.style.display = 'flex';
          bringToFront(win.el);
          syncTaskbar();
        });
        tbApps.appendChild(btn);
      }
      btn.className = `win11-tb-btn running ${w.minimized ? '' : 'active'}`;
      if (prevIds.has(id)) btn.style.animation = 'none';
    });
    document.dispatchEvent(new CustomEvent('win11WindowsChanged'));
  }

  function makeDraggable(winEl, handle) {
    attachWindowDragAndSnap(winEl, handle, screen, () => {
      bringToFront(winEl);
    });
  }

  function getAppMeta(id) {
    if (id === 'this-pc') return createThisPcItem(curLang());
    if (id === 'cv-folder') return localize(CV_FOLDER_ITEM);
    if (id === 'vscode') return VSCODE_ITEM;
    if (id === 'terminal') return createTerminalItem(curLang());
    if (id === 'taskmgr') return createTaskManagerItem(curLang());
    if (id === 'recycle-bin') return createRecycleBinItem(curLang());
    const found = REPOS.find(r => r.id === id);
    return found ? localize(found) : null;
  }

  function closeWindowById(id) {
    const state = openWindows.get(id);
    if (!state) return;
    if (state.cleanup) state.cleanup();
    if (id === 'browser') browserCtrl = null;
    if (id === 'vscode') vscodeCtrl = null;
    if (id === 'this-pc' || id === 'cv-folder') explorerCtrl = null;
    state.el.remove();
    openWindows.delete(id);
    syncTaskbar();
  }

  const CV_FOLDER_ITEM = {
    id: 'cv-folder',
    title: 'Dosya Gezgini',
    short: 'CV',
    icon: icon('folder', '1.3em'),
    bg: 'linear-gradient(135deg, #F59E0B, #D97706)',
    lang: 'PDF',
    type: 'app-cv-folder',
    github: 'https://github.com/rusenorcun',
    live: '',
    desc: 'Türkçe ve İngilizce özgeçmişim.',
    en: { title: 'File Explorer', desc: 'My resume in Turkish and English.' }
  };

  const VSCODE_ITEM = {
    id: 'vscode',
    title: 'Visual Studio Code',
    short: 'VS Code',
    icon: '</>',
    bg: 'linear-gradient(135deg, #007ACC, #1F9CF0)',
    lang: 'Markdown',
    type: 'app-vscode',
    github: 'https://github.com/rusenorcun',
    live: '',
    desc: 'Tüm projeler ve dosyaların hızlı bağlantı dizini.'
  };

  let browserCtrl = null;
  let explorerCtrl = null;

  function openBrowserWithTab(tab) {
    if (!openWindows.has('browser')) {
      openApp('browser', tab ? [tab] : null);
    } else {
      const existing = openWindows.get('browser');
      existing.minimized = false;
      existing.el.style.display = 'flex';
      bringToFront(existing.el);
      if (tab && browserCtrl) browserCtrl.addOrActivate(tab);
      syncTaskbar();
    }
  }

  function openSkillInVsCode(skill) {
    const tab = {
      id: `skill-${skill.id}`,
      label: skill.filename || `${skill.name}.txt`,
      title: skill.name,
      repo: skill.repo || '',
      codeLines: Array.isArray(skill.codeLines) ? skill.codeLines : [],
      url: skill.githubUrl || (skill.repo ? `https://github.com/rusenorcun/${skill.repo}` : 'https://github.com/rusenorcun')
    };
    if (!openWindows.has('vscode')) {
      openApp('vscode', [tab]);
    } else {
      const existing = openWindows.get('vscode');
      existing.minimized = false;
      existing.el.style.display = 'flex';
      bringToFront(existing.el);
      if (vscodeCtrl) vscodeCtrl.addOrActivate(tab);
      syncTaskbar();
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function openApp(id, initialTabs = null) {
    const repo = getAppMeta(id);
    if (!repo) return;
    playClick();

    // Web projects & kitap_satis_sitesi open inside the shared Browser window!
    if (repo.type === 'web-tab') {
      openBrowserWithTab({
        id: repo.id,
        label: repo.tabLabel || repo.short,
        url: repo.live || repo.github,
        embedUrl: repo.embedUrl || repo.live || repo.github,
        desc: repo.desc,
        github: repo.github,
        lang: repo.lang,
        mockFiles: repo.mockFiles || null,
        isGithubPage: Boolean(repo.isGithubPage)
      });
      return;
    }

    // Unify This PC & CV Folder inside the shared File Explorer window
    if (id === 'this-pc' || id === 'cv-folder') {
      const targetView = id === 'cv-folder' ? 'cv' : 'this-pc';
      const existingExp = openWindows.get('this-pc') || openWindows.get('cv-folder');
      if (existingExp) {
        existingExp.minimized = false;
        existingExp.el.style.display = 'flex';
        bringToFront(existingExp.el);
        if (explorerCtrl) explorerCtrl.setView(targetView);
        syncTaskbar();
        return;
      }
      // Fall through using 'this-pc' as the single Explorer window id
      id = 'this-pc';
    }

    if (openWindows.has(id)) {
      const existing = openWindows.get(id);
      existing.minimized = false;
      existing.el.style.display = 'flex';
      bringToFront(existing.el);
      syncTaskbar();
      return;
    }

    const offset = (openWindows.size % 5) * 26;
    const isNarrow = windowsLayer.clientWidth < 680;
    const isPhone = repo.type === 'app-turkishime' || repo.type === 'app-kitappla-mobile';
    const width = isPhone
      ? Math.min(286, windowsLayer.clientWidth - 24)
      : (isNarrow ? Math.max(290, windowsLayer.clientWidth - 20) : Math.min(repo.type === 'app-browser' ? 760 : 580, windowsLayer.clientWidth - 48));
    const height = isPhone
      ? Math.min(520, windowsLayer.clientHeight - 16)
      : (isNarrow ? Math.max(320, windowsLayer.clientHeight - 28) : Math.min(repo.type === 'app-browser' ? 470 : 410, windowsLayer.clientHeight - 38));

    const winEl = document.createElement('div');
    winEl.className = `win11-window${isPhone ? ' phone-window' : ''}`;
    winEl.style.width = `${width}px`;
    winEl.style.height = `${height}px`;
    winEl.style.left = `${isPhone ? Math.max(12, Math.round((windowsLayer.clientWidth - width) / 2) + offset - 20) : (isNarrow ? 10 : Math.min(130 + offset, Math.max(12, windowsLayer.clientWidth - width - 12)))}px`;
    winEl.style.top = `${isPhone ? Math.max(6, Math.round((windowsLayer.clientHeight - height) / 2)) : (isNarrow ? 10 : Math.min(28 + offset, Math.max(8, windowsLayer.clientHeight - height - 8)))}px`;
    bringToFront(winEl);

    const titleIcon = repo.iconImg
      ? `<img src="${repo.iconImg}" alt="" width="16" height="16" style="border-radius:4px;object-fit:cover;display:block;flex-shrink:0;" />`
      : `<span style="display:inline-flex;width:18px;height:18px;border-radius:5px;align-items:center;justify-content:center;font-size:.58rem;background:${repo.bg};color:#fff;flex-shrink:0;">${repo.icon}</span>`;

    const titleActions = (repo.type === 'app-browser' || repo.type === 'app-cv-folder' || repo.type === 'app-explorer' || repo.type === 'app-vscode' || repo.type === 'app-taskmgr' || repo.type === 'app-terminal' || repo.type === 'app-recycle')
      ? ''
      : `${repo.live ? `<a href="${repo.live}" target="_blank" rel="noopener noreferrer" class="win11-tb-link win11-tb-site" title="${L('Yeni sekmede aç', 'Open in new tab')}">${L('Siteyi aç', 'Open site')}</a>` : ''}
         ${repo.github ? `<a href="${repo.github}" target="_blank" rel="noopener noreferrer" class="win11-tb-link" title="GitHub">GitHub</a>` : ''}`;

    winEl.innerHTML = `
      <div class="win11-titlebar">
        <div class="win11-win-title">
          ${titleIcon}
          <span>${repo.title}</span>
        </div>
        <div class="win11-title-actions">${titleActions}</div>
        <div class="win11-win-controls">
          <button type="button" class="win11-ctrl-btn min" title="${L('Küçült', 'Minimize')}">—</button>
          <button type="button" class="win11-ctrl-btn max" title="${L('Ekranı kapla', 'Maximize')}">□</button>
          <button type="button" class="win11-ctrl-btn close" title="${L('Kapat', 'Close')}">✕</button>
        </div>
      </div>
      <div class="win11-win-body"></div>
    `;

    // Mount ALL app windows directly on the shared screen container (above all 3 Virtual Desktops,
    // strictly below taskbar z-index:40) so Search / Start Menu / Tray can launch any app on ANY desktop!
    const hostLayer = screen;
    if (id === 'vscode') {
      const sw = screen.clientWidth || 1120;
      const sh = screen.clientHeight || 560;
      const vw = Math.min(680, Math.max(320, sw - 56));
      const vh = Math.min(440, Math.max(280, sh - 80));
      winEl.style.width = `${vw}px`;
      winEl.style.height = `${vh}px`;
      winEl.style.left = `${Math.max(24, Math.round((sw - vw) / 2))}px`;
      winEl.style.top = `${Math.max(14, Math.round((sh - 36 - vh) / 2))}px`;
    }
    hostLayer.appendChild(winEl);
    bringToFront(winEl);
    winEl.addEventListener('pointerdown', () => {
      bringToFront(winEl);
    });
    const titleBarEl = winEl.querySelector('.win11-titlebar');
    makeDraggable(winEl, titleBarEl);
    attachWindowResize(winEl, screen, {
      minWidth: isPhone ? 240 : 280,
      minHeight: isPhone ? 360 : 200
    });
    titleBarEl.addEventListener('dblclick', (e) => {
      if (e.target.closest('button') || e.target.closest('a')) return;
      toggleMaximizeWindow(winEl);
    });

    const body = winEl.querySelector('.win11-win-body');
    const state = { el: winEl, minimized: false, cleanup: null };
    openWindows.set(id, state);

    winEl.querySelector('.min').addEventListener('click', () => {
      playClick();
      state.minimized = true;
      winEl.style.display = 'none';
      syncTaskbar();
    });
    winEl.querySelector('.max').addEventListener('click', () => {
      playClick();
      toggleMaximizeWindow(winEl);
    });
    winEl.querySelector('.close').addEventListener('click', () => {
      playClick();
      closeWindowById(id);
    });

    if (repo.type === 'app-polling') state.cleanup = mountPollingApp(body, repo);
    else if (repo.type === 'app-solovix') mountSolovixApp(body, repo);
    else if (repo.type === 'app-turkishime') state.cleanup = mountTurkishImeApp(body, repo);
    else if (repo.type === 'app-kitappla-mobile') state.cleanup = mountKitapplaMobileApp(body, repo);
    else if (repo.type === 'app-browser') browserCtrl = mountBrowserApp(body, initialTabs);
    else if (repo.type === 'app-cv-folder' || repo.type === 'app-explorer') {
      const exp = mountFileExplorerApp(body, {
        screen,
        getLang: curLang,
        repos: REPOS,
        initialView: repo.type === 'app-cv-folder' ? 'cv' : 'this-pc',
        onOpenApp: (tid) => openApp(tid),
        onViewCvModal: (isEn) => {
          const viewBtn = document.getElementById('btn-view-cv');
          const tabBtn = document.getElementById(isEn ? 'cv-tab-en' : 'cv-tab-tr');
          if (viewBtn) viewBtn.click();
          setTimeout(() => { if (tabBtn) tabBtn.click(); }, 60);
        },
        onCvDownloadPulse: () => {
          if (explorerBtn) {
            explorerBtn.classList.remove('dl-pulse');
            void explorerBtn.offsetWidth;
            explorerBtn.classList.add('dl-pulse');
            setTimeout(() => explorerBtn.classList.remove('dl-pulse'), 1800);
          }
        }
      });
      explorerCtrl = exp;
      state.cleanup = exp.cleanup;
    }
    else if (repo.type === 'app-vscode') vscodeCtrl = mountVsCodeApp(body, initialTabs);
    else if (repo.type === 'app-taskmgr') {
      state.cleanup = mountTaskManagerApp(body, {
        getLang: curLang,
        getOpenProcesses: () => Array.from(openWindows.entries()).map(([wid, st]) => {
          const m = getAppMeta(wid);
          return { id: wid, title: m ? m.title : wid, icon: m && !m.iconImg && !m.iconSvg ? m.icon : '◻', minimized: st.minimized };
        }),
        closeWindowById
      });
    } else if (repo.type === 'app-terminal') {
      state.cleanup = mountTerminalApp(body, {
        getLang: curLang,
        repos: REPOS,
        onOpenApp: (tid) => openApp(tid),
        onSwitchDesk: (d) => switchDesk(d),
        onToggleTheme: toggleSiteTheme,
        onSetTheme: setSiteTheme,
        onOpenNote: () => { if (stickyCtrl) stickyCtrl.createNote(); },
        onScrollContact: () => {
          const c = document.getElementById('contact');
          if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    } else if (repo.type === 'app-recycle') {
      state.cleanup = mountRecycleBinApp(body, screen, curLang);
    } else mountInfoApp(body, repo);

    // Static demos are rebuilt when the site language changes
    const remount = {
      'app-polling': mountPollingApp,
      'app-solovix': mountSolovixApp,
      'app-turkishime': mountTurkishImeApp
    }[repo.type];
    if (remount) {
      state.relang = () => {
        if (state.cleanup) state.cleanup();
        state.cleanup = remount(body, repo) || null;
      };
    }

    syncTaskbar();
  }

  /* 8. Interactive Apps (Matched to REAL PollingRateTest & Solovix UI!) */
  function mountPollingApp(container) {
    container.innerHTML = `
      <div class="prt-shell">
        <div class="prt-top">
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-size:.66rem;font-weight:700;letter-spacing:.08em;opacity:.75;">POLLING RATE TEST</span>
            <div class="prt-tabs">
              <button type="button" class="prt-tab active">${L('FARE', 'MOUSE')}</button>
              <button type="button" class="prt-tab">${L('KLAVYE', 'KEYBOARD')}</button>
              <button type="button" class="prt-tab">${L('KUMANDA', 'GAMEPAD')}</button>
            </div>
          </div>
          <div class="prt-tabs">
            <button type="button" class="prt-tab" id="pr-pause">${L('DURAKLAT', 'PAUSE')}</button>
            <button type="button" class="prt-tab" id="pr-reset">${L('SIFIRLA', 'RESET')}</button>
          </div>
        </div>
        <div class="prt-metrics">
          <div class="prt-m"><small>${L('ANLIK', 'CURRENT')}</small><strong id="pr-cur">0</strong></div>
          <div class="prt-m"><small>${L('ORTALAMA', 'AVERAGE')}</small><strong id="pr-avg">0</strong></div>
          <div class="prt-m"><small>${L('EN YÜKSEK', 'PEAK')}</small><strong id="pr-max">0</strong></div>
          <div class="prt-m"><small>${L('KARARLILIK', 'STABILITY')}</small><strong id="pr-stab">—</strong></div>
          <div class="prt-m"><small>${L('MOD', 'MODE')}</small><strong id="pr-mode">1000</strong></div>
          <div class="prt-m"><small>${L('ARALIK', 'INTERVAL')} μs</small><strong id="pr-dt">—</strong></div>
        </div>
        <div class="prt-banner" id="pr-banner">${L('Ölçmek için fareyi grafiğin üzerinde gezdirin.', 'Move the mouse over the graph to measure.')}</div>
        <div class="prt-pad" id="pr-pad">
          <canvas id="pr-canvas"></canvas>
        </div>
      </div>
    `;

    const pad = container.querySelector('#pr-pad');
    const canvas = container.querySelector('#pr-canvas');
    const ctx = canvas.getContext('2d');
    const curEl = container.querySelector('#pr-cur');
    const avgEl = container.querySelector('#pr-avg');
    const maxEl = container.querySelector('#pr-max');
    const stabEl = container.querySelector('#pr-stab');
    const modeEl = container.querySelector('#pr-mode');
    const dtEl = container.querySelector('#pr-dt');
    const bannerEl = container.querySelector('#pr-banner');
    const pauseBtn = container.querySelector('#pr-pause');

    let lastTs = null, maxHz = 0, sumHz = 0, count = 0, paused = false;
    const history = [];

    container.querySelectorAll('.prt-top .prt-tabs:first-child .prt-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.prt-top .prt-tabs:first-child .prt-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    pauseBtn.addEventListener('click', () => {
      paused = !paused;
      pauseBtn.textContent = paused ? L('DEVAM ET', 'RESUME') : L('DURAKLAT', 'PAUSE');
      pauseBtn.classList.toggle('active', paused);
    });

    function detectMode(peak) {
      if (peak >= 6000) return 8000;
      if (peak >= 3000) return 4000;
      if (peak >= 1600) return 2000;
      if (peak >= 700) return 1000;
      if (peak >= 380) return 500;
      if (peak >= 200) return 250;
      return 125;
    }

    function draw() {
      const rect = pad.getBoundingClientRect();
      if (rect.width === 0) return;
      canvas.width = rect.width;
      canvas.height = rect.height;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const mode = detectMode(maxHz || 1000);
      const cap = Math.max(mode * 1.15, maxHz * 1.1);

      ctx.strokeStyle = 'rgba(242,240,232,0.08)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const y = (canvas.height / 4) * i;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
      }

      // Dashed target mode line
      const targetY = canvas.height - (mode / cap) * (canvas.height - 18) - 8;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(242,240,232,0.4)';
      ctx.beginPath(); ctx.moveTo(0, targetY); ctx.lineTo(canvas.width, targetY); ctx.stroke();
      ctx.setLineDash([]);

      if (history.length < 2) return;
      ctx.beginPath();
      ctx.strokeStyle = '#F2F0E8';
      ctx.lineWidth = 1.6;
      history.forEach((hz, i) => {
        const x = (i / Math.max(1, history.length - 1)) * canvas.width;
        const y = canvas.height - Math.min(1, hz / cap) * (canvas.height - 18) - 8;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    function onSample(e) {
      if (paused) return;
      const now = e.timeStamp || performance.now();
      if (lastTs !== null) {
        const dt = now - lastTs;
        if (dt >= 0.35 && dt < 200) {
          const hz = Math.min(8000, Math.round(1000 / dt));
          count++;
          sumHz += hz;
          if (hz > maxHz) maxHz = hz;
          const avg = Math.round(sumHz / count);
          const mode = detectMode(maxHz);
          history.push(hz);
          if (history.length > 95) history.shift();
          const near = history.filter(v => Math.abs(v - mode) <= mode * 0.15).length;
          curEl.textContent = `${hz}`;
          avgEl.textContent = `${avg}`;
          maxEl.textContent = `${maxHz}`;
          stabEl.textContent = L(`%${Math.round((near / history.length) * 100)}`, `${Math.round((near / history.length) * 100)}%`);
          modeEl.textContent = `${mode}`;
          dtEl.textContent = `${Math.round(dt * 1000)}`;
          bannerEl.textContent = L(`${mode} Hz modu, ${count} örnek`, `${mode} Hz mode, ${count} samples`);
          draw();
        }
      }
      lastTs = now;
    }

    const evName = 'onpointerrawupdate' in window ? 'pointerrawupdate' : 'pointermove';
    pad.addEventListener(evName, onSample);
    container.querySelector('#pr-reset').addEventListener('click', () => {
      lastTs = null; maxHz = 0; sumHz = 0; count = 0; history.length = 0;
      curEl.textContent = '0'; avgEl.textContent = '0'; maxEl.textContent = '0';
      stabEl.textContent = '—'; modeEl.textContent = '1000'; dtEl.textContent = '—';
      bannerEl.textContent = L('Ölçmek için fareyi grafiğin üzerinde gezdirin.', 'Move the mouse over the graph to measure.');
      draw();
    });
    return () => pad.removeEventListener(evName, onSample);
  }

  function mountSolovixApp(container) {
    const ports = [
      { id: 'ollama', label: 'Ollama :11434', on: true },
      { id: 'lmstudio', label: 'LM Studio :1234', on: false },
      { id: 'llamacpp', label: 'llama.cpp :8080', on: true },
      { id: 'vllm', label: 'vLLM :8000', on: false },
      { id: 'strata', label: 'Strata :9000', on: true }
    ];
    let gaming = false;

    container.innerHTML = `
      <div class="svx-shell">
        <div class="svx-head">
          <div>
            <div style="display:flex;align-items:center;gap:8px;">
              <strong style="font-size:1.1rem;">${L('Kontrol Paneli', 'Dashboard')}</strong>
              <span class="svx-pill" id="svx-pill">${L('Örnek veri', 'Sample data')}</span>
            </div>
            <div style="font-family:var(--font-mono);font-size:.68rem;color:#A6AEBB;margin-top:3px;">http://127.0.0.1:11111/v1</div>
          </div>
          <button type="button" id="svx-gaming-btn" style="border:1px solid rgba(76,194,255,.45);background:rgba(76,194,255,.12);color:#4CC2FF;padding:5px 11px;border-radius:7px;font-size:.7rem;font-weight:600;cursor:pointer;">${L('Oyun Modu: Kapalı', 'Game Mode: Off')}</button>
        </div>

        <div class="svx-ports">
          ${ports.map(p => `<button type="button" class="svx-port ${p.on ? 'on' : ''}" data-port="${p.id}"><span class="dot"></span>${p.label}</button>`).join('')}
        </div>

        <div class="svx-summary">
          <div class="svx-card"><small>${L('Aktif Motor', 'Active Engines')}</small><strong id="svx-cnt-eng">3 / 5</strong></div>
          <div class="svx-card"><small>${L('Hazır Model', 'Models Ready')}</small><strong>7</strong></div>
          <div class="svx-card"><small>Port</small><strong>:11111</strong></div>
        </div>

        <div class="svx-card" style="display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;font-size:.72rem;">
            <span style="color:#A6AEBB;">${L('Kullanılan VRAM', 'VRAM in Use')}</span>
            <strong style="font-family:var(--font-mono);color:#4CC2FF;font-size:.76rem;">5 / 16 GB</strong>
          </div>
          <div style="height:8px;border-radius:999px;background:rgba(255,255,255,.10);overflow:hidden;">
            <div style="width:31.25%;height:100%;border-radius:999px;background:#4CC2FF;"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:.66rem;color:#A6AEBB;padding-top:2px;">
            <span>${L('Kuyruk', 'Queue')}: <strong style="color:#F5F7FA;font-size:inherit;">${L('2 istek', '2 requests')}</strong></span>
            <span>${L('Mod', 'Mode')}: <strong style="color:#F5F7FA;font-size:inherit;">${L('VRAM öncelikli', 'VRAM first')}</strong></span>
          </div>
        </div>
      </div>
    `;

    const cntEng = container.querySelector('#svx-cnt-eng');
    container.querySelectorAll('.svx-port').forEach(btn => {
      btn.addEventListener('click', () => {
        btn.classList.toggle('on');
        const active = container.querySelectorAll('.svx-port.on').length;
        cntEng.textContent = `${active} / ${ports.length}`;
      });
    });

    const gBtn = container.querySelector('#svx-gaming-btn');
    gBtn.addEventListener('click', () => {
      gaming = !gaming;
      gBtn.textContent = gaming ? L('Oyun Modu: Açık', 'Game Mode: On') : L('Oyun Modu: Kapalı', 'Game Mode: Off');
      gBtn.style.borderColor = gaming ? '#FBBF24' : 'rgba(76,194,255,.45)';
      gBtn.style.color = gaming ? '#FBBF24' : '#4CC2FF';
    });
  }

  function mountVsCodeApp(container, initialTabs = null) {
    const readmeTab = { id: 'readme', label: 'README.md', isReadme: true };
    const workspaceTabs = SKILLS_CONFIG.map(skill => ({
      id: `skill-${skill.id}`,
      label: skill.filename || `${skill.name}.txt`,
      title: skill.name,
      repo: skill.repo || '',
      codeLines: Array.isArray(skill.codeLines) ? skill.codeLines : [],
      url: skill.repoUrl || (skill.repo ? `https://github.com/rusenorcun/${skill.repo}` : 'https://github.com/rusenorcun')
    }));

    const tabs = [readmeTab];
    if (initialTabs && initialTabs.length) {
      initialTabs.forEach(t => { if (!tabs.some(x => x.id === t.id)) tabs.push(t); });
    }
    let activeId = (initialTabs && initialTabs.length) ? initialTabs[initialTabs.length - 1].id : 'readme';

    container.innerHTML = `
      <div class="vscode-shell">
        <div class="vscode-side" id="vsc-side"></div>
        <div class="vscode-main">
          <div class="vscode-tabs" id="vsc-tabs"></div>
          <div class="vscode-code" id="vsc-code"></div>
        </div>
      </div>
    `;

    const sideEl = container.querySelector('#vsc-side');
    const tabsEl = container.querySelector('#vsc-tabs');
    const codeEl = container.querySelector('#vsc-code');

    function renderReadmeHtml() {
      return `
        <div class="vsc-cmt">&lt;!-- ${L('Açık kaynak projelerim', 'My open source projects')} --&gt;</div>
        <div><span class="vsc-kw">#</span> <span class="vsc-var" style="font-weight:700;">Ruşen Orçun Koçer</span></div>
        <br/>
        <div><span class="vsc-kw">##</span> <span class="vsc-type" style="font-weight:600;">${L('Projeler', 'Projects')}</span></div>
        ${REPOS.filter(r => r.id !== 'browser').map(r =>
          `<div><span class="vsc-ctrl">-</span> <strong class="vsc-var">${r.title}</strong> <span class="vsc-str">${r.lang}</span> <a href="${r.github}" target="_blank" rel="noopener noreferrer">GitHub</a>${r.live && !r.isGithubPage ? ` <a href="${r.live}" target="_blank" rel="noopener noreferrer">${r.live.replace('https://', '')}</a>` : ''}</div>`
        ).join('')}
        <br/>
        <div><span class="vsc-kw">##</span> <span class="vsc-type" style="font-weight:600;">${L('Özgeçmiş', 'Resume')}</span></div>
        <div><span class="vsc-ctrl">-</span> <a href="/files/Rusen_Orcun_Kocer_CV_TR.pdf" download="Rusen_Orcun_Kocer_CV_TR.pdf">Rusen_Orcun_Kocer_CV_TR.pdf</a></div>
        <div><span class="vsc-ctrl">-</span> <a href="/files/Rusen_Orcun_Kocer_CV_EN.pdf" download="Rusen_Orcun_Kocer_CV_EN.pdf">Rusen_Orcun_Kocer_CV_EN.pdf</a></div>
        <br/>
        <div><span class="vsc-kw">##</span> <span class="vsc-type" style="font-weight:600;">${L('Bağlantılar', 'Links')}</span></div>
        <div><span class="vsc-ctrl">-</span> <span class="vsc-var">GitHub:</span> <a href="https://github.com/rusenorcun" target="_blank" rel="noopener noreferrer">github.com/rusenorcun</a></div>
        <div><span class="vsc-ctrl">-</span> <span class="vsc-var">Site:</span> <a href="https://rorcun.com" target="_blank" rel="noopener noreferrer">rorcun.com</a></div>
      `;
    }

    function renderSnippetHtml(tab) {
      const lines = (tab.codeLines && tab.codeLines.length)
        ? tab.codeLines
        : [L('// Bu yetenek için kod örneği yok.', '// No code sample for this skill.')];
      return `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid #333;gap:8px;flex-wrap:wrap;">
          <span class="vsc-var" style="font-size:.7rem;">${escapeHtml(tab.title || tab.label)}${tab.repo ? ` <span style="color:#858585;">${escapeHtml(tab.repo)}</span>` : ''}</span>
          <a href="${tab.url}" target="_blank" rel="noopener noreferrer" style="font-size:.66rem;">${L("GitHub'da Gör", 'View on GitHub')}</a>
        </div>
        <pre style="margin:0;white-space:pre;overflow-x:auto;font-family:var(--font-mono);font-size:.71rem;line-height:1.6;">${lines.map((ln, idx) =>
          `<div class="vsc-line"><span class="vsc-ln">${idx + 1}</span><span class="vsc-code">${highlightCodeLine(ln, tab.label)}</span></div>`
        ).join('')}</pre>
      `;
    }

    function openOrFocusTab(tabObj) {
      if (!tabs.some(t => t.id === tabObj.id)) tabs.push(tabObj);
      activeId = tabObj.id;
      render();
    }

    function render() {
      const cur = tabs.find(t => t.id === activeId) || tabs[0];
      activeId = cur.id;

      sideEl.innerHTML = `
        <div class="vscode-side-title">EXPLORER</div>
        <div class="vscode-file ${readmeTab.id === activeId ? 'active' : ''}" data-open-side="readme">M README.md</div>
        <div class="vscode-side-group">SKILLS</div>
        ${workspaceTabs.map(t =>
          `<div class="vscode-file ${t.id === activeId ? 'active' : ''}" data-open-side="${t.id}" title="${escapeHtml(t.label)}">⟨⟩ ${escapeHtml(t.label)}</div>`
        ).join('')}
      `;

      tabsEl.innerHTML = tabs.map(t => `
        <button type="button" class="vscode-tab ${t.id === activeId ? 'active' : ''}" data-tab-id="${t.id}">
          <span>${escapeHtml(t.label)}</span>
          ${t.id !== 'readme' ? `<span class="vscode-tab-close" data-close-id="${t.id}" title="${L('Sekmeyi kapat', 'Close tab')}">×</span>` : ''}
        </button>
      `).join('');

      codeEl.innerHTML = cur.isReadme ? renderReadmeHtml() : renderSnippetHtml(cur);

      sideEl.querySelectorAll('[data-open-side]').forEach(el => {
        el.addEventListener('click', () => {
          const sid = el.dataset.openSide;
          if (sid === 'readme') {
            openOrFocusTab(readmeTab);
            return;
          }
          const found = workspaceTabs.find(x => x.id === sid) || tabs.find(x => x.id === sid);
          if (found) openOrFocusTab(found);
        });
      });

      tabsEl.querySelectorAll('[data-tab-id]').forEach(el => {
        el.addEventListener('click', (e) => {
          const cid = e.target.dataset.closeId;
          if (cid) {
            e.stopPropagation();
            const idx = tabs.findIndex(x => x.id === cid);
            if (idx > 0) {
              tabs.splice(idx, 1);
              if (activeId === cid) activeId = tabs[Math.max(0, idx - 1)].id;
              render();
            }
            return;
          }
          activeId = el.dataset.tabId;
          render();
        });
      });
    }

    render();

    return {
      refresh: render,
      addOrActivate(newTab) {
        if (!tabs.some(t => t.id === newTab.id)) tabs.push(newTab);
        activeId = newTab.id;
        render();
      }
    };
  }

  function mountBrowserApp(container, initialTabs = null) {
    const tabs = (initialTabs && initialTabs.length)
      ? [...initialTabs]
      : [...BROWSER_TABS];
    let activeTab = tabs[0].id;

    container.innerHTML = `
      <div class="br-app">
        <div class="br-tabs" id="br-tabs"></div>
        <div class="br-addr">
          ${icon('lock', 13)}
          <div class="br-addr-url" id="br-url"></div>
          <a id="br-ext" href="#" target="_blank" rel="noopener noreferrer" class="win11-link-btn" style="padding:3px 9px;font-size:.68rem;">${L('Yeni Sekmede Aç', 'Open in New Tab')}</a>
        </div>
        <div class="br-view" id="br-view"></div>
      </div>
    `;

    const tabsEl = container.querySelector('#br-tabs');
    const urlEl = container.querySelector('#br-url');
    const extEl = container.querySelector('#br-ext');
    const viewEl = container.querySelector('#br-view');

    function renderActive() {
      const tab = tabs.find(t => t.id === activeTab) || tabs[0];
      if (!tab) return;
      activeTab = tab.id;
      urlEl.textContent = tab.url;
      extEl.href = tab.url;

      tabsEl.innerHTML = tabs.map(t => `
        <div class="br-tab ${t.id === activeTab ? 'active' : ''}" data-tab="${t.id}" style="display:inline-flex;align-items:center;gap:6px;">
          <span>${t.label}</span>
          ${tabs.length > 1 ? `<span data-close-tab="${t.id}" style="opacity:.55;font-size:.7rem;padding:0 2px;" title="${L('Sekmeyi kapat', 'Close tab')}">×</span>` : ''}
        </div>
      `).join('');

      tabsEl.querySelectorAll('[data-tab]').forEach(el => {
        el.addEventListener('click', (e) => {
          const closeId = e.target.dataset.closeTab;
          if (closeId) {
            e.stopPropagation();
            const idx = tabs.findIndex(x => x.id === closeId);
            if (idx >= 0 && tabs.length > 1) {
              tabs.splice(idx, 1);
              if (activeTab === closeId) activeTab = tabs[Math.max(0, idx - 1)].id;
              renderActive();
            }
            return;
          }
          activeTab = el.dataset.tab;
          renderActive();
        });
      });

      if (tab.isGithubPage || (tab.url && tab.url.includes('github.com'))) {
        const repoText = getAppMeta(tab.id) || tab;
        const files = repoText.mockFiles || [
          ['src/', L('Kaynak kod', 'Source code')],
          ['README.md', L('Proje açıklaması', 'Project description')],
          ['LICENSE', L('Lisans', 'License')]
        ];
        viewEl.innerHTML = `
          <div class="gh-mock">
            <div class="gh-mock-top">
              <div>
                <div class="gh-mock-repo">${tab.url.replace('https://github.com/', '')}</div>
                <div style="font-size:.68rem;color:#8B949E;margin-top:2px;">${tab.lang || 'Code'}</div>
              </div>
              <a href="${tab.url}" target="_blank" rel="noopener noreferrer" class="win11-link-btn" style="background:#238636;">${L("GitHub'a Git", 'Go to GitHub')}</a>
            </div>
            <div class="gh-mock-files">
              ${files.map(([f, note]) => `<div class="gh-mock-file"><span>${f}</span><span style="color:#8B949E;">${note}</span></div>`).join('')}
            </div>
            <div class="gh-mock-readme">
              <strong style="display:block;margin-bottom:6px;color:#E6EDF3;">README.md</strong>
              <p style="margin:0;">${repoText.desc || ''}</p>
            </div>
          </div>
        `;
      } else {
        // Address-bar subtitle removed cleanly per user request — load via same-origin /embed/* route
        const frameSrc = tab.embedUrl || tab.url;
        viewEl.innerHTML = `<iframe src="${frameSrc}" title="${tab.label}" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
      }
    }

    renderActive();

    return {
      // Live sites keep their iframe; only our own text is redrawn
      refreshLanguage() {
        extEl.textContent = L('Yeni Sekmede Aç', 'Open in New Tab');
        const tab = tabs.find(t => t.id === activeTab);
        if (tab && tab.isGithubPage) renderActive();
      },
      addOrActivate(newTab) {
        const exists = tabs.find(t => t.id === newTab.id);
        if (!exists) tabs.push(newTab);
        activeTab = newTab.id;
        renderActive();
      }
    };
  }

  function mountCvFolderApp(container) {
    function renderFolder() {
      const lang = curLang();
      const isEn = lang === 'en';
      const filename = isEn ? 'Rusen_Orcun_Kocer_CV_EN.pdf' : 'Rusen_Orcun_Kocer_CV_TR.pdf';
      const subtitle = isEn ? 'English resume, 2026' : 'Türkçe özgeçmiş, 2026';
      const pathText = isEn ? 'This PC &gt; Documents &gt; CV' : 'Bu Bilgisayar &gt; Belgeler &gt; CV';
      const viewLabel = isEn ? 'Preview' : 'Önizle';
      const dlLabel = isEn ? 'Download' : 'İndir';

      container.innerHTML = `
        <div class="cv-exp-app">
          <div class="cv-exp-path">
            ${icon('folder', 14)}
            <span>${pathText}</span>
          </div>
          <div class="cv-exp-list">
            <div class="cv-exp-item">
              <div class="cv-exp-file-meta">
                <div class="cv-exp-pdf-icon">PDF</div>
                <div>
                  <div style="font-size:.82rem;font-weight:600;">${filename}</div>
                  <div style="font-size:.69rem;opacity:.7;">${subtitle}</div>
                </div>
              </div>
              <div class="cv-exp-actions">
                <button type="button" class="win11-link-btn ghost" id="cv-exp-view-btn">${viewLabel}</button>
                <button type="button" class="win11-link-btn" id="cv-exp-dl-btn">${dlLabel}</button>
              </div>
            </div>
          </div>
        </div>
      `;

      container.querySelector('#cv-exp-view-btn').addEventListener('click', () => {
        if (stage.classList.contains('is-fullscreen')) setFullscreen(false);
        const viewBtn = document.getElementById('btn-view-cv');
        const tabBtn = document.getElementById(isEn ? 'cv-tab-en' : 'cv-tab-tr');
        if (viewBtn) viewBtn.click();
        setTimeout(() => { if (tabBtn) tabBtn.click(); }, 60);
      });

      container.querySelector('#cv-exp-dl-btn').addEventListener('click', () => {
        const link = document.createElement('a');
        link.href = `/files/${filename}`;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();

        // Flash red background glow around the File Explorer taskbar button
        if (explorerBtn) {
          explorerBtn.classList.remove('dl-pulse');
          void explorerBtn.offsetWidth;
          explorerBtn.classList.add('dl-pulse');
          setTimeout(() => explorerBtn.classList.remove('dl-pulse'), 1800);
        }
      });
    }

    cvFolderRenderFn = renderFolder;
    renderFolder();
  }

  function mountTurkishImeApp(container, repo) {
    const rows = [
      ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', 'Ğ', 'Ü'],
      ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ş', 'İ'],
      ['Z', 'X', 'C', 'V', 'B', 'N', 'M', 'Ö', 'Ç']
    ];

    container.innerHTML = `
      <div class="ime-emu-wrap">
        <div class="ime-phone" aria-label="TurkishIME Android Emülatör Önizlemesi">
          <div class="ime-notch"></div>
          <div class="ime-boot" id="ime-boot">
            <div class="ime-boot-ring"></div>
            <span>${L('TurkishIME başlatılıyor...', 'Starting TurkishIME...')}</span>
          </div>
          <div class="ime-status">
            <span>14:52</span>
            <span>98%</span>
          </div>
          <div class="ime-notes-app">
            <div class="ime-notes-head">
              <strong>${L('Notlarım', 'My Notes')}</strong>
            </div>
            <div class="ime-note-text" id="ime-note-text"><span class="ime-caret"></span></div>
          </div>
          <div class="ime-kb">
            <div class="ime-toolbar" title="Klavye Araçları">
              <span>😀</span>
              <span>📋</span>
              <span>⚙️</span>
            </div>
            <div class="ime-suggest" id="ime-suggest">
              <span></span><span class="best"></span><span></span>
            </div>
            ${rows.map(r => `<div class="ime-row">${r.map(k => `<div class="ime-key" data-k="${k}">${k}</div>`).join('')}</div>`).join('')}
            <div class="ime-row">
              <div class="ime-key" style="flex:1.4;font-size:.54rem;">123</div>
              <div class="ime-key wide" data-k="SPACE">Türkçe</div>
              <div class="ime-key" style="flex:1.4;font-size:.56rem;">↵</div>
            </div>
          </div>
        </div>
      </div>
    `;

    const bootEl = container.querySelector('#ime-boot');
    const noteEl = container.querySelector('#ime-note-text');
    const suggestEl = container.querySelector('#ime-suggest');

    const WORDS = [
      { typed: 'By', fixed: 'Bu' },
      { typed: 'gğn', fixed: 'gün' },
      { typed: 'ki', fixed: 'ki' },
      { typed: 'plamımız', fixed: 'planımız' },
      { typed: 'kodlsms', fixed: 'kodalama' },
      { typed: 'yapmaj', fixed: 'yapmak' }
    ];

    let alive = true;
    const timers = [];
    const wait = ms => new Promise(res => {
      const t = setTimeout(res, ms);
      timers.push(t);
    });

    function flashKey(ch) {
      const upper = ch === ' ' ? 'SPACE' : ch.toLocaleUpperCase('tr');
      const key = container.querySelector(`[data-k="${upper}"]`);
      if (!key) return;
      key.classList.add('hit');
      setTimeout(() => key.classList.remove('hit'), 110);
    }

    function renderWords(list) {
      noteEl.innerHTML = list.map(w =>
        `<span class="ime-word ${w.corrected ? 'corrected' : ''}">${w.text}</span>`
      ).join(' ') + '<span class="ime-caret"></span>';
    }

    async function runLoop() {
      await wait(1100);
      if (!alive) return;
      bootEl.classList.add('done');

      while (alive) {
        const committed = [];
        noteEl.innerHTML = '<span class="ime-caret"></span>';
        suggestEl.innerHTML = '<span></span><span class="best"></span><span></span>';
        await wait(550);

        for (const item of WORDS) {
          if (!alive) return;
          let buf = '';
          for (const ch of item.typed) {
            if (!alive) return;
            buf += ch;
            flashKey(ch);
            renderWords([...committed, { text: buf, corrected: false }]);
            suggestEl.innerHTML = `<span>${buf}</span><span class="best">${item.fixed}</span><span></span>`;
            await wait(140);
          }

          await wait(180);
          flashKey(' ');
          const changed = item.typed !== item.fixed;
          committed.push({ text: item.fixed, corrected: changed });
          renderWords(committed);

          if (changed) {
            const idx = committed.length - 1;
            setTimeout(() => {
              if (!alive || !committed[idx]) return;
              committed[idx].corrected = false;
              renderWords(committed);
            }, 650);
          }
          await wait(240);
        }

        suggestEl.innerHTML = '<span></span><span class="best"></span><span></span>';
        await wait(2400);
      }
    }

    runLoop();

    return () => {
      alive = false;
      timers.forEach(t => clearTimeout(t));
    };
  }

  function mountKitapplaMobileApp(container, repo) {
    container.innerHTML = `
      <div class="ime-emu-wrap">
        <div class="ime-phone interactive" aria-label="kitappla Android Emülatörü">
          <div class="ime-notch"></div>
          <div class="ime-boot" id="kp-boot">
            <div class="ime-boot-ring"></div>
            <span>${L('kitappla başlatılıyor...', 'Starting kitappla...')}</span>
          </div>
          <div class="ime-status">
            <span>14:56</span>
            <span>96%</span>
          </div>
          <iframe src="${repo.embedUrl || repo.live}" title="kitappla Mobil Önizleme" referrerpolicy="no-referrer-when-downgrade"></iframe>
          <div class="ime-nav-pill"></div>
        </div>
      </div>
    `;
    const bootEl = container.querySelector('#kp-boot');
    const t = setTimeout(() => { if (bootEl) bootEl.classList.add('done'); }, 900);
    return () => clearTimeout(t);
  }

  function mountInfoApp(container, repo) {
    container.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <div class="win11-icon-box" style="width:46px;height:46px;background:${repo.bg};">${repo.icon}</div>
          <div>
            <h4 style="margin:0;font-size:1.05rem;">${repo.title}</h4>
            <span style="font-size:.72rem;opacity:.75;font-family:var(--font-mono);">${repo.lang}</span>
          </div>
        </div>
        <p style="margin:0;font-size:.82rem;line-height:1.58;opacity:.92;">${repo.desc}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:6px;">
          <a href="${repo.github}" target="_blank" rel="noopener noreferrer" class="win11-link-btn">${L('GitHub Deposunu Aç', 'Open GitHub Repo')}</a>
          ${repo.live ? `<a href="${repo.live}" target="_blank" rel="noopener noreferrer" class="win11-link-btn ghost">${L('Siteyi Aç', 'Open Site')}</a>` : ''}
        </div>
      </div>
    `;
  }

  /* 9. Wire New Modular Features (Sounds, Wallpapers, Quick Settings, Context Menu, Sticky Notes, Power/Lid, Shortcuts) */
  function toggleSiteTheme() {
    const btn = document.getElementById('btn-theme-toggle');
    if (btn) btn.click();
  }

  function setSiteTheme(target) {
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    if (cur !== target) toggleSiteTheme();
  }

  function toggleSiteLang() {
    const nextBtn = document.getElementById(curLang() === 'en' ? 'btn-lang-tr' : 'btn-lang-en');
    if (nextBtn) nextBtn.click();
  }

  function openSettingsTab(tabKey = 'overview') {
    switchDesk(3);
    if (typeof aboutSetTabFn === 'function') aboutSetTabFn(tabKey);
  }

  initWallpaper();
  initSoundControls(curLang);

  initQuickSettings({
    getLang: curLang,
    onToggleTheme: toggleSiteTheme,
    onToggleLang: toggleSiteLang,
    onOpenPersonalization: () => {
      closePopovers();
      openSettingsTab('personalization');
    }
  });

  stickyCtrl = initStickyNotes({
    screen,
    getLang: curLang,
    nextZIndex: () => bringToFront()
  });

  ctxMenuCtrl = initContextMenu({
    screen,
    desk1El: document.getElementById('win11-desk-1'),
    getLang: curLang,
    getRepoById: getAppMeta,
    onOpenApp: (id) => openApp(id),
    onResetLayout: resetIconGrid,
    onOpenWallpaperSettings: () => openSettingsTab('personalization'),
    onOpenSettings: () => openSettingsTab('overview'),
    onToggleTheme: toggleSiteTheme,
    onNewNote: () => {
      if (activeDesk !== 1) switchDesk(1);
      stickyCtrl.createNote();
    },
    onCloseOtherPopovers: closePopovers
  });

  powerCtrl = initPowerControls({
    stage,
    screen,
    getLang: curLang,
    onRestart: () => {
      userSlept = false;
      hasAutoOpened = true;
      clearSeqTimers();
      // In-screen restart ONLY — keep the physical 3D laptop lid open
      stage.classList.remove('is-closed', 'is-ready');
      stage.classList.add('is-open', 'is-booting');
      seqTimers.push(setTimeout(() => {
        stage.classList.remove('is-booting');
        stage.classList.add('is-ready');
      }, 2000));
    },
    onSleepLid: () => {
      userSlept = true;
      closeLid();
    },
    onWakeLid: () => {
      userSlept = false;
      hasAutoOpened = true;
      playOpenSequence(false);
    },
    onClosePopovers: closePopovers
  });

  // Safe non-conflicting desktop shortcuts (Alt-based + Ctrl+Shift+Esc fallback for Task Manager)
  window.addEventListener('keydown', (e) => {
    const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);

    if (e.key === 'Escape') {
      closePopovers();
      return;
    }

    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'escape') {
      e.preventDefault();
      openApp('taskmgr');
      return;
    }

    if (typing || !e.altKey || e.ctrlKey || e.metaKey) return;

    const k = e.key.toLowerCase();
    if (k === 'm') {
      e.preventDefault();
      openApp('taskmgr');
    } else if (k === 't') {
      e.preventDefault();
      openApp('terminal');
    } else if (k === 'g') {
      e.preventDefault();
      if (taskviewBtn) taskviewBtn.click();
    } else if (k === '1' || k === '2' || k === '3') {
      e.preventDefault();
      switchDesk(Number(k));
    } else if (k === 'n') {
      e.preventDefault();
      if (activeDesk !== 1) switchDesk(1);
      stickyCtrl.createNote();
    } else if (k === 'k') {
      e.preventDefault();
      if (clockBtn) clockBtn.click();
    }
  });
}
