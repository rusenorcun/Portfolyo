/**
 * Skills desktop: globe, technology list and an inspector with real code, a
 * technology-by-project matrix, and the server everything runs on.
 */

import { Globe3D } from '../globe-3d.js';
import { SKILLS_CONFIG, SKILL_CATEGORIES } from '../skill-stacks.js';
import { highlightCodeLine } from './syntax-highlight.js';
import { watchServices, renderServiceRows } from './service-status.js';
import { icon } from './icons.js';
import { playClick } from './sounds.js';

const T = (tr, en) => ({ tr, en });

const USES = {
  java: T('Slab görüntüsünü Python servisine ileten, yanıtı bekleyen ve sonucu kaydeden Spring katmanı.', 'The Spring layer that sends a slab image to the Python service, waits for it and stores the result.'),
  springboot: T('kitappla\'nın REST API\'si. Web sitesi ve Android uygulaması aynı uçları kullanır.', 'The REST API of kitappla. The website and the Android app use the same endpoints.'),
  kotlin: T('Köke ve kelime türüne göre ek öneren Android klavye ile kitappla\'nın mobil uygulaması.', 'An Android keyboard that suggests suffixes by root and word type, and the kitappla mobile app.'),
  python: T('Slab numarası okuyan servis ve yerel modellere sohbet arayüzü sunan API.', 'The service that reads slab numbers and the API that puts a chat interface on local models.'),
  postgresql: T('Bağış, talep ve teslim noktalarının şeması. Değişiklikler Flyway ile sürümlenir.', 'The schema for donations, requests and pickup points. Changes are versioned with Flyway.'),
  mysql: T('Okunan slabları, ürün ayrıntılarını ve kimin ne yaptığını tutan tablolar.', 'Tables for the slabs that were read, product details and who did what.'),
  docker: T('Uygulama, veritabanı sağlıklı olmadan başlamaz. Tüm yığın tek komutla kalkar.', 'The app waits until the database is healthy. The whole stack starts with one command.'),
  caddy: T('Sitelerimin önündeki kapı. HTTPS sertifikaları, güvenlik başlıkları ve bot trafiği burada.', 'The front door of my sites: HTTPS certificates, security headers and bot traffic.'),
  ollama: T('Dil modellerini kendi ekran kartımda çalıştırır, yanıtı parça parça akıtırım.', 'I run language models on my own graphics card and stream the answer piece by piece.')
};

// Columns of the matrix; `id` opens the app, null has no window of its own
const PROJECTS = [
  { id: 'kitappla', name: 'kitappla', uses: ['java', 'springboot', 'postgresql', 'docker', 'caddy'] },
  { id: 'kitappla-app', name: 'kitappla App', uses: ['kotlin'] },
  { id: 'localagent', name: 'LocalAgent', uses: ['python', 'ollama', 'caddy'] },
  { id: 'production-tracker-ocr', name: 'OCR Tracker', uses: ['java', 'springboot', 'python', 'mysql'] },
  { id: 'turkishime', name: 'TurkishIME', uses: ['java', 'kotlin', 'python'] },
  { id: 'solovix', name: 'Solovix', uses: ['csharp', 'ollama'] },
  { id: 'pollingrate', name: 'PollingRate', uses: ['c'] },
  { id: 'kitap-satis', name: T('Kitap Satış', 'Bookstore'), uses: ['java'] },
  { id: null, name: 'rorcun.com', uses: ['python', 'docker', 'caddy'] }
];

// Used in projects, but without an excerpt on this desktop
const EXTRA_ROWS = [{ id: 'csharp', name: 'C#' }, { id: 'c', name: 'C' }];

// Two machines at home: the sites live on the small one
const MACHINES = [
  {
    icon: 'laptop',
    name: 'ASUS Zenbook 14',
    role: T('Sunucu', 'Server'),
    text: T('Dizüstümü ekransız bir Ubuntu Server\'a çevirdim. Bütün sitelerim Docker konteynerlerinde, Caddy\'nin arkasında burada çalışıyor.', 'I turned my laptop into a headless Ubuntu Server. All my sites run here in Docker containers behind Caddy.'),
    parts: ['Core i5-1240P', '8 GB RAM', '512 GB NVMe', 'Ubuntu Server 26.04 LTS']
  },
  {
    icon: 'chip',
    name: T('Ekran kartlı bilgisayar', 'The PC with the graphics card'),
    role: T('Dil modelleri', 'Language models'),
    text: T('Yalnızca LocalAgent\'a mesaj gelince gerekir. Kapalıysa sunucu onu ağdan uyandırır, boşta kalınca kapatır.', 'Only needed when LocalAgent gets a message. The server wakes it over the network and shuts it down when idle.'),
    parts: ['RTX 4070 Ti Super 16 GB', 'Core i7-14700F', '80 GB DDR5', 'Ollama']
  }
];

const word = (v, lang) => (typeof v === 'string' ? v : v[lang]);

export function mountSkillsLab(host, { getLang, onOpenApp, onOpenCode }) {
  let view = 'tech';
  let selected = SKILLS_CONFIG[0].id;
  let globe = null;
  let onDesk = false;
  let unwatch = null;

  const isDark = () => document.documentElement.getAttribute('data-theme') !== 'light';
  const logo = skill => `<i class="sl-logo">${isDark() ? skill.iconSvgDark : skill.iconSvg}</i>`;

  host.innerHTML = `
    <div class="wsk-titlebar">
      <span data-sl-title></span>
      <div class="sl-tabs" role="tablist" data-sl-tabs></div>
    </div>
    <div class="sl-view sl-tech" data-sl-view="tech">
      <div class="wsk-globe-col"><canvas id="win11-skills-globe"></canvas></div>
      <div class="sl-list" data-sl-list></div>
      <div class="sl-detail" data-sl-detail></div>
    </div>
    <div class="sl-view" data-sl-view="matrix" hidden></div>
    <div class="sl-view" data-sl-view="server" hidden></div>`;

  const q = sel => host.querySelector(sel);

  function renderTabs() {
    const isEn = getLang() === 'en';
    const tabs = [
      ['tech', isEn ? 'Technologies' : 'Teknolojiler'],
      ['matrix', isEn ? 'By project' : 'Projelere göre'],
      ['server', isEn ? 'My server' : 'Sunucum']
    ];
    q('[data-sl-title]').textContent = isEn ? 'Skills' : 'Yeteneklerim';
    q('[data-sl-tabs]').innerHTML = tabs.map(([id, label]) =>
      `<button type="button" role="tab" aria-selected="${view === id}" class="${view === id ? 'active' : ''}" data-sl-tab="${id}">${label}</button>`).join('');
    host.querySelectorAll('[data-sl-tab]').forEach(btn => btn.addEventListener('click', () => {
      playClick();
      setView(btn.dataset.slTab);
    }));
  }

  function renderList() {
    const lang = getLang();
    q('[data-sl-list]').innerHTML = SKILLS_CONFIG.map(skill => `
      <button type="button" class="sl-item ${skill.id === selected ? 'active' : ''}" data-sl-skill="${skill.id}" aria-pressed="${skill.id === selected}">
        ${logo(skill)}<span><strong>${skill.name}</strong><small>${SKILL_CATEGORIES[skill.id][lang]}</small></span>
      </button>`).join('');
    host.querySelectorAll('[data-sl-skill]').forEach(btn => {
      btn.addEventListener('mouseenter', () => globe?.focusSkill(btn.dataset.slSkill));
      btn.addEventListener('mouseleave', () => globe?.focusSkill(selected));
      btn.addEventListener('click', () => { playClick(); select(btn.dataset.slSkill); });
    });
  }

  function renderDetail() {
    const lang = getLang();
    const isEn = lang === 'en';
    const skill = SKILLS_CONFIG.find(s => s.id === selected);
    const used = PROJECTS.filter(p => p.uses.includes(selected));
    q('[data-sl-detail]').innerHTML = `
      <header>${logo(skill)}<div><h3>${skill.name}</h3><p>${USES[selected][lang]}</p></div></header>
      <div class="sl-used">
        ${used.map(p => (p.id
          ? `<button type="button" data-sl-app="${p.id}">${word(p.name, lang)}</button>`
          : `<span>${word(p.name, lang)}</span>`)).join('')}
      </div>
      <div class="sl-code">
        <div class="sl-code-head"><span>${skill.filename}</span>
          <button type="button" data-sl-code>${isEn ? 'Open in VS Code' : 'VS Code\'da aç'}</button></div>
        <pre tabindex="0"><code>${skill.codeLines.map((line, i) => `<span class="sl-ln">${i + 1}</span>${highlightCodeLine(line, skill.filename)}`).join('\n')}</code></pre>
      </div>`;
    host.querySelectorAll('[data-sl-app]').forEach(btn => btn.addEventListener('click', () => onOpenApp(btn.dataset.slApp)));
    q('[data-sl-code]').addEventListener('click', () => onOpenCode(skill));
  }

  function select(id) {
    selected = id;
    renderList();
    renderDetail();
    globe?.focusSkill(id);
  }

  function renderMatrix() {
    const lang = getLang();
    const isEn = lang === 'en';
    const rows = [...SKILLS_CONFIG, ...EXTRA_ROWS];
    const el = q('[data-sl-view="matrix"]');
    el.innerHTML = `
      <div class="sl-matrix-wrap"><table class="sl-matrix">
        <thead><tr><th><span class="sl-sr">${isEn ? 'Technology' : 'Teknoloji'}</span></th>
          ${PROJECTS.map((p, c) => `<th data-col="${c}">${p.id ? `<button type="button" data-sl-app="${p.id}">${word(p.name, lang)}</button>` : `<span>${word(p.name, lang)}</span>`}</th>`).join('')}
        </tr></thead>
        <tbody>${rows.map(row => `
          <tr><th scope="row">${row.iconSvg ? `<button type="button" data-sl-pick="${row.id}">${logo(row)}${row.name}</button>` : `<span><i class="sl-logo"></i>${row.name}</span>`}</th>
            ${PROJECTS.map((p, c) => `<td data-col="${c}">${p.uses.includes(row.id) ? `<i class="on"><span class="sl-sr">${isEn ? 'used' : 'kullanıldı'}</span></i>` : ''}</td>`).join('')}
          </tr>`).join('')}</tbody>
      </table></div>
      <p class="sl-hint">${isEn ? 'Pick a technology to read its code, or a project to open it.' : 'Kodunu okumak için teknolojiyi, açmak için projeyi seçin.'}</p>`;
    el.querySelectorAll('[data-sl-app]').forEach(btn => btn.addEventListener('click', () => onOpenApp(btn.dataset.slApp)));
    el.querySelectorAll('[data-sl-pick]').forEach(btn => btn.addEventListener('click', () => {
      setView('tech');
      select(btn.dataset.slPick);
    }));
    // The row lights up in CSS; the column needs a hand
    const table = el.querySelector('table');
    const lightColumn = (col) => table.querySelectorAll('[data-col]').forEach(c => c.classList.toggle('lit', c.dataset.col === col));
    table.addEventListener('pointerover', (e) => lightColumn(e.target.closest('[data-col]')?.dataset.col));
    table.addEventListener('pointerleave', () => lightColumn(undefined));
  }

  function renderServer() {
    const lang = getLang();
    const isEn = lang === 'en';
    const el = q('[data-sl-view="server"]');
    el.innerHTML = `
      <div class="sl-server">
        <div class="sl-rack">
${MACHINES.map(m => `
          <article class="sl-machine">
            <header>${icon(m.icon, 24)}<div><strong>${word(m.name, lang)}</strong><span>${m.role[lang]}</span></div></header>
            <p>${m.text[lang]}</p>
            <ul>${m.parts.map(p => `<li>${p}</li>`).join('')}</ul>
          </article>`).join(`<div class="sl-wake"><span>Wake-on-LAN</span></div>`)}
        </div>
        <div class="sl-live">
          <h3>${isEn ? 'Is it up right now?' : 'Şu an ayakta mı?'}</h3>
          <p>${isEn
            ? 'Your browser calls each site and times the answer, including the network between us.'
            : 'Tarayıcınız her siteye istek atıp yanıt süresini ölçüyor. Aramızdaki ağ da bu süreye dahil.'}</p>
          <div data-sl-status></div>
          <button type="button" class="win11-link-btn" data-sl-flow>${isEn ? 'Follow a request' : 'Bir isteği takip et'}</button>
        </div>
      </div>`;
    q('[data-sl-flow]').addEventListener('click', () => onOpenApp('flow'));
    q('[data-sl-status]').innerHTML = renderServiceRows(lang);
  }

  function sync() {
    if (unwatch) unwatch();
    unwatch = null;
    if (globe) {
      globe.isVisible = onDesk && view === 'tech';
      if (globe.isVisible) globe.startAnimation();
      else globe.stopAnimation();
    }
    if (onDesk && view === 'server') {
      unwatch = watchServices(() => {
        const el = q('[data-sl-status]');
        if (el) el.innerHTML = renderServiceRows(getLang());
      });
    }
  }

  function setView(next) {
    view = next;
    host.querySelectorAll('[data-sl-view]').forEach(el => { el.hidden = el.dataset.slView !== view; });
    renderTabs();
    if (view === 'tech') globe?.resize();
    sync();
  }

  function render() {
    renderTabs();
    renderList();
    renderDetail();
    renderMatrix();
    renderServer();
  }

  render();
  try {
    globe = new Globe3D('win11-skills-globe', SKILLS_CONFIG);
    globe.focusSkill(selected);
    // A click without a drag picks the logo under the pointer
    const canvas = q('#win11-skills-globe');
    let down = null;
    canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    canvas.addEventListener('click', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * globe.width;
      const y = ((e.clientY - rect.top) / rect.height) * globe.height;
      const hit = globe.nodes
        .filter(n => Math.hypot(n.projX - x, n.projY - y) < 34 * n.scale)
        .sort((a, b) => b.z - a.z)[0];
      if (hit) select(hit.id);
    });
  } catch {
    globe = null;
  }

  // Logos have a fill per theme
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  return {
    relang: render,
    setActive(on) {
      onDesk = on;
      if (on) setTimeout(() => globe?.resize(), 120);
      sync();
    }
  };
}
