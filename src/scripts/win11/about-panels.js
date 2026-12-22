/**
 * Settings app on the third desktop: overview with a timeline, education with
 * a working Turkish suffix builder, the startup, the internship and
 * personalization.
 */

import { icon } from './icons.js';
import { playClick } from './sounds.js';
import { renderPersonalizationTab, bindPersonalizationTab } from './wallpapers.js';
import { ROOTS, PERSONS, CASE_KEYS, inflect } from './turkish-suffixes.js';
import { FLOWS, renderFlowSvg } from './request-flows.js';

const T = (tr, en) => ({ tr, en });

const TABS = [
  ['overview', 'user', T('Genel Bakış', 'Overview')],
  ['edu', 'education', T('Eğitim', 'Education')],
  ['biz', 'briefcase', T('Girişimcilik', 'Entrepreneurship')],
  ['exp', 'factory', T('Staj Deneyimi', 'Internship')],
  ['personalization', 'palette', T('Kişiselleştirme', 'Personalization')]
];

// Months are counted from January 2022
const TIMELINE = {
  from: 2022,
  years: 5,
  rows: [
    { tab: 'edu', start: 7, end: 54, title: T('Bilgisayar Mühendisliği', 'Computer Engineering'), sub: T('Atatürk Üniversitesi', 'Atatürk University') },
    { tab: 'biz', start: 24, end: 36, title: T('biehliyet.com', 'biehliyet.com'), sub: T('Kurucu ortak', 'Co-founder') },
    { tab: 'exp', start: 36, end: 48, title: T('İsdemir', 'İsdemir'), sub: T('40 iş günü staj', '40-day internship') }
  ]
};

const FACTS = [
  { value: '2026', label: T('Atatürk Üniversitesi mezunu', 'Atatürk University graduate'), tab: 'edu' },
  { value: T('40 gün', '40 days'), label: T('İsdemir\'de staj', 'internship at İsdemir'), tab: 'exp' },
  { value: '6', label: T('sürücü kursuyla ortaklık', 'driving school partners'), tab: 'biz' },
  { value: null, label: T('proje bu masaüstünde', 'projects on this desktop'), tab: null }
];

const rows = list => `<div class="wset-spec-card">${list.map(([k, v]) => `
  <div class="wset-spec-row"><span class="wset-spec-key">${k}</span><span class="wset-spec-val">${v}</span></div>`).join('')}</div>`;

export function mountAboutPanels(host, { getLang, projectCount, onOpenApp, onSwitchDesk }) {
  let active = 'overview';
  const word = { root: 'ev', plural: true, person: 'biz', kase: 'den' };

  function overview(lang) {
    const isEn = lang === 'en';
    const months = TIMELINE.years * 12;
    return `
      <div class="am-hero">
        <div class="am-face">RO</div>
        <div>
          <h3>Ruşen Orçun Koçer</h3>
          <p>${isEn ? 'Computer Engineer, Backend Developer' : 'Bilgisayar Mühendisi, Backend Geliştirici'}</p>
          <span>Denizli / Erzurum, Türkiye</span>
        </div>
      </div>
      <p class="am-lead">${isEn
        ? 'I build backend services with Java and Spring Boot, work on computer vision and language models in Python, and run them on my own server with Docker and Caddy.'
        : 'Java ve Spring Boot ile backend servisleri, Python ile görüntü işleme ve dil modelleri geliştiriyor; bunları Docker ve Caddy ile kendi sunucumda yayına alıyorum.'}</p>
      <div class="am-facts">
        ${FACTS.map(f => `<button type="button" ${f.tab ? `data-am-go="${f.tab}"` : 'data-am-desk'}>
          <strong>${f.value === null ? projectCount : (f.value[lang] || f.value)}</strong><span>${f.label[lang]}</span></button>`).join('')}
      </div>
      <div class="am-time">
        <div class="am-years">${Array.from({ length: TIMELINE.years }, (_, i) => `<span>${TIMELINE.from + i}</span>`).join('')}</div>
        ${TIMELINE.rows.map((r, i) => `
          <div class="am-lane"><button type="button" class="am-bar am-bar-${i + 1}" data-am-go="${r.tab}"
            style="left:${(r.start / months) * 100}%;width:${((r.end - r.start) / months) * 100}%">
            <strong>${r.title[lang]}</strong><span>${r.sub[lang]}</span></button></div>`).join('')}
      </div>
      <div class="am-actions">
        <button type="button" class="win11-link-btn" data-am-cv>${isEn ? 'Preview CV' : 'CV Önizle'}</button>
        <a href="/files/Rusen_Orcun_Kocer_CV_${lang.toUpperCase()}.pdf" download class="win11-link-btn ghost">${isEn ? 'Download CV' : 'CV İndir'}</a>
      </div>`;
  }

  function education(lang) {
    const isEn = lang === 'en';
    const chip = (group, value, label, on) =>
      `<button type="button" class="am-chip ${on ? 'on' : ''}" aria-pressed="${on}" data-am-${group}="${value ?? ''}">${label}</button>`;
    const people = { ben: 'benim', sen: 'senin', o: 'onun', biz: 'bizim', siz: 'sizin' };
    return `
      <div class="am-split">
        <div class="am-gpa">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="50" pathLength="100"/><circle class="v" cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="${(2.96 / 4) * 100} 100"/>
          </svg>
          <div><strong>2.96</strong><span>/ 4.00</span></div>
        </div>
        <div>
          <h3>${isEn ? 'Atatürk University' : 'Atatürk Üniversitesi'}</h3>
          <p>${isEn ? 'B.Sc. Computer Engineering, Erzurum' : 'Bilgisayar Mühendisliği lisans, Erzurum'}<br>08/2022 – 06/2026</p>
          <div class="am-tags">${(isEn ? ['Algorithms', 'Deep Learning', 'Distributed Systems', 'Databases'] : ['Algoritmalar', 'Derin Öğrenme', 'Dağıtık Sistemler', 'Veritabanları']).map(t => `<span>${t}</span>`).join('')}</div>
        </div>
      </div>
      <section class="am-word">
        <h4>${isEn ? 'Graduation project: TurkishIME' : 'Bitirme projesi: TurkishIME'}</h4>
        <p>${isEn
          ? 'A Turkish word grows by adding suffixes, so my keyboard predicts the root and the suffix separately. Build a word and watch each suffix change to fit the one before it.'
          : 'Türkçede kelime ek alarak uzar. Bu yüzden klavyem kökü ve eki ayrı tahmin eder. Bir kelime kurun, her ekin kendinden öncekine nasıl uyduğunu görün.'}</p>
        <div class="am-built" data-am-built aria-live="polite"></div>
        <div class="am-row"><b>${isEn ? 'Root' : 'Kök'}</b>${ROOTS.map(r => chip('root', r.word, r.word, r.word === word.root)).join('')}</div>
        <div class="am-row"><b>${isEn ? 'Plural' : 'Çoğul'}</b>${chip('plural', '', '-ler', word.plural)}</div>
        <div class="am-row"><b>${isEn ? 'Whose' : 'Kimin'}</b>${PERSONS.map(p => chip('person', p, people[p], p === word.person)).join('')}</div>
        <div class="am-row"><b>${isEn ? 'Case' : 'Hâl'}</b>${CASE_KEYS.map(k => chip('kase', k, `-${k}`, k === word.kase)).join('')}</div>
        <button type="button" class="win11-link-btn ghost" data-am-open="turkishime">${isEn ? 'Open the keyboard' : 'Klavyeyi aç'}</button>
      </section>`;
  }

  function startup(lang) {
    const isEn = lang === 'en';
    const work = isEn
      ? [['code', 'Full-stack development', 'Candidate tracking, online tests and the admin panel.'], ['chart', 'Product management', 'Market research, revenue model and priorities.'], ['briefcase', 'Partnerships', 'Agreements with driving schools and their feedback.']]
      : [['code', 'Full-stack geliştirme', 'Kursiyer takibi, online test ve yönetim paneli.'], ['chart', 'Ürün yönetimi', 'Pazar araştırması, gelir modeli ve öncelikler.'], ['briefcase', 'İş ortaklığı', 'Sürücü kurslarıyla anlaşmalar ve geri bildirimleri.']];
    return `
      <div><h3>biehliyet.com</h3>
      <p class="am-lead">${isEn
        ? 'I co-founded it in 2024 to move the paperwork of driving schools online. I ran the platform for a year. The venture is no longer active.'
        : '2024\'te sürücü kurslarının süreçlerini dijitale taşımak için kurucu ortak olarak başladım. Platformu bir yıl yönettim. Girişim bugün aktif değil.'}</p></div>
      <div class="am-schools"><div>${Array.from({ length: 6 }, () => `<i>${icon('education', 18)}</i>`).join('')}</div>
        <span>${isEn ? '6 driving schools signed up as partners' : '6 sürücü kursuyla iş ortaklığı kurduk'}</span></div>
      <div class="am-cards">${work.map(([ic, title, text]) => `<div>${icon(ic, 20)}<strong>${title}</strong><span>${text}</span></div>`).join('')}</div>
      ${rows(isEn
        ? [['Role', 'Co-Founder, Full-Stack Developer'], ['Duration', '2024, 1 year']]
        : [['Rol', 'Kurucu Ortak, Full-Stack Geliştirici'], ['Süre', '2024, 1 yıl']])}`;
  }

  function internship(lang) {
    const isEn = lang === 'en';
    const flow = FLOWS.find(f => f.id === 'slab');
    return `
      <div><h3>OYAK İskenderun Demir ve Çelik A.Ş.</h3>
      <p class="am-lead">${isEn
        ? 'I built a tracking system that reads slab numbers from production line images. I compared YOLOv8, RetinaNet and custom CNNs for accuracy and speed, then connected the result to a Spring Boot app.'
        : 'Üretim hattı görüntülerinden slab numaralarını okuyan bir takip sistemi geliştirdim. YOLOv8, RetinaNet ve özel CNN mimarilerini doğruluk ve hız açısından kıyaslayıp sonucu Spring Boot uygulamasına bağladım.'}</p></div>
      <div class="am-flow">${renderFlowSvg(flow, lang)}</div>
      <div class="am-actions">
        <button type="button" class="win11-link-btn" data-am-open="slab-lab">${isEn ? 'Read a slab yourself' : 'Bir slab da siz okutun'}</button>
        <button type="button" class="win11-link-btn ghost" data-am-flow>${isEn ? 'Walk through the steps' : 'Adım adım izle'}</button>
      </div>
      ${rows(isEn
        ? [['Position', 'Computer Engineering Intern'], ['Duration', '2025, 40 work days'], ['Stack', 'YOLOv8s, FastAPI, Spring Boot, MySQL 8'], ['Access', 'Admin, operator and user roles with Spring Security']]
        : [['Pozisyon', 'Stajyer Bilgisayar Mühendisi'], ['Süre', '2025, 40 iş günü'], ['Teknolojiler', 'YOLOv8s, FastAPI, Spring Boot, MySQL 8'], ['Yetkilendirme', 'Spring Security ile yönetici, operatör ve kullanıcı rolleri']])}`;
  }

  function renderWord() {
    const isEn = getLang() === 'en';
    const names = isEn
      ? { root: 'root', plural: 'plural', person: 'possessive', case: 'case' }
      : { root: 'kök', plural: 'çoğul', person: 'iyelik', case: 'hâl' };
    const { word: result, parts } = inflect(word.root, word);
    host.querySelector('[data-am-built]').innerHTML = `
      <strong aria-label="${result}">${parts.map(p => `<span class="k-${p.kind}">${p.text}<small>${p.softened ? `${word.root} → ${p.text}` : names[p.kind]}</small></span>`).join('')}</strong>`;
    host.querySelectorAll('.am-chip').forEach((el) => {
      const d = el.dataset;
      const on = 'amRoot' in d ? d.amRoot === word.root
        : 'amPlural' in d ? word.plural
        : 'amPerson' in d ? d.amPerson === word.person
        : d.amKase === word.kase;
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', String(on));
    });
  }

  function setTab(tab) {
    active = tab;
    render();
  }

  function render() {
    const lang = getLang();
    const isEn = lang === 'en';
    const panel = { overview, edu: education, biz: startup, exp: internship, personalization: renderPersonalizationTab }[active];
    host.innerHTML = `
      <div class="wsk-titlebar">
        <div class="wset-bar-left">
          <button type="button" class="wset-back-btn" data-am-desk title="${isEn ? 'Back to Projects desktop' : 'Projelerim masaüstüne dön'}">${isEn ? 'Desktop' : 'Projelerim'}</button>
          <span>${isEn ? 'Settings' : 'Ayarlar'}</span>
        </div>
        <a href="https://github.com/rusenorcun" target="_blank" rel="noopener noreferrer" class="win11-tb-link">GitHub</a>
      </div>
      <div class="wset-body">
        <aside class="wset-side">
          <div class="wset-profile"><div class="wset-avatar">RO</div><div><strong>Ruşen Orçun</strong><span>rorcun.com</span></div></div>
          ${TABS.map(([id, ic, name]) => `<button type="button" class="wset-nav-btn ${id === active ? 'active' : ''}" data-am-go="${id}">${icon(ic)}<span>${name[lang]}</span></button>`).join('')}
        </aside>
        <div class="wset-main" data-am-tab="${active}">${panel(lang)}</div>
      </div>`;

    const on = (sel, fn) => host.querySelectorAll(sel).forEach(el => el.addEventListener('click', () => { playClick(); fn(el); }));
    on('[data-am-go]', el => setTab(el.dataset.amGo));
    on('[data-am-desk]', () => onSwitchDesk(1));
    on('[data-am-open]', el => onOpenApp(el.dataset.amOpen));
    on('[data-am-flow]', () => onOpenApp('flow', 'slab'));
    on('[data-am-cv]', () => document.getElementById('btn-view-cv')?.click());
    if (active === 'personalization') bindPersonalizationTab(host, render, () => onSwitchDesk(1));
    if (active === 'edu') {
      const toggle = key => el => {
        const v = Object.values(el.dataset)[0];
        word[key] = word[key] === v ? null : v;
        renderWord();
      };
      on('[data-am-root]', (el) => { word.root = el.dataset.amRoot; renderWord(); });
      on('[data-am-plural]', () => { word.plural = !word.plural; renderWord(); });
      on('[data-am-person]', toggle('person'));
      on('[data-am-kase]', toggle('kase'));
      renderWord();
    }
  }

  render();
  return { relang: render, setTab };
}
