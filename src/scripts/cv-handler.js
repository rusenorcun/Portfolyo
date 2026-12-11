/**
 * CV Handler
 * - "View" renders the CV as themed HTML inside the modal (readable on phones,
 *   where embedded PDFs do not render)
 * - "Download" and "Print" use the real PDFs served by the backend from docs/:
 *     /cv/{lang}           inline (print)
 *     /cv/{lang}/download  attachment
 */

import { getLanguage } from './i18n.js';

const CV_DATA = {
  tr: {
    name: "RUŞEN ORÇUN KOÇER",
    headline: "Backend Yazılım Geliştirici  |  Java · Spring Boot · Python · FastAPI",
    contacts: [
      { text: "Denizli, Türkiye", url: null },
      { text: "+90 553 095 8842", url: "tel:+905530958842" },
      { text: "rusenorcun@gmail.com", url: "mailto:rusenorcun@gmail.com" },
      { text: "linkedin.com/in/rusenorcun", url: "https://www.linkedin.com/in/rusenorcun" },
      { text: "github.com/rusenorcun", url: "https://github.com/rusenorcun" },
      { text: "rorcun.com", url: "https://rorcun.com" },
    ],
    summaryTitle: "ÖZET",
    summary: "Atatürk Üniversitesi Bilgisayar Mühendisliği mezunuyum (2026); Java/Spring Boot ve Python/FastAPI ile backend geliştirmeye odaklanıyorum. Servislerimi REST API'den Docker ve Caddy'ye kadar uçtan uca geliştirip kendi sunucumda yayınlıyorum; görüntü işleme, NLP ve LLM projelerim var. Hedef pozisyonlar: Backend Yazılım Geliştirici, Veri Analisti.",
    eduTitle: "EĞİTİM",
    edu: [
      {
        school: "Atatürk Üniversitesi — Bilgisayar Mühendisliği (Lisans)",
        dates: "08/2022 – 06/2026",
        sub: "Mühendislik Fakültesi · Not Ortalaması: 2,96 / 4,00",
        place: "Erzurum, Türkiye"
      }
    ],
    expTitle: "DENEYİM",
    exp: [
      {
        title: "Stajyer Bilgisayar Mühendisi — İskenderun Demir ve Çelik A.Ş. (İsdemir, OYAK)",
        dates: "2025 (40 iş günü)",
        links: [
          { prefix: "Kod: ", text: "github.com/rusenorcun/production-tracker-ocr", url: "https://github.com/rusenorcun/production-tracker-ocr" }
        ],
        place: "İskenderun, Hatay",
        points: [
          "Üretim hattı görüntülerinden slab numaralarını otomatik okuyan bir takip sistemi geliştirdim; tespit ve OCR için YOLOv8, RetinaNet ve özel CNN modellerini doğruluk ve hız açısından karşılaştırdım.",
          "YOLOv8s hattını Python FastAPI OCR servisi olarak sundum; bu servisi REST üzerinden kullanan, ekleme, güncelleme, silme, raporlama ve elle veri girişi içeren Spring Boot + MySQL 8 yönetim uygulamasını geliştirdim.",
          "Spring Security ile rol tabanlı erişim kontrolü (ADMIN / OPERATOR / USER) uyguladım."
        ]
      },
      {
        title: "Kurucu Ortak & Full-Stack Geliştirici — biehliyet.com",
        dates: "Girişim · 1 yıl",
        points: [
          "Online sürücü kursu platformunun full-stack geliştirmesini ve ürün yönetimini üstlendim.",
          "Platformu 1 yıl yönettim (şu an aktif değil); 6 sürücü kursuyla ortaklık anlaşması yaptım ve pazar analizini yürüttüm."
        ]
      }
    ],
    projTitle: "PROJELER",
    projects: [
      {
        name: "Kitapla — Kitap Bağış ve Takas Platformu (Web + Android)",
        tag: "Yayında · Geliştirme sürüyor",
        links: [
          { prefix: "", text: "kitap.rorcun.com", url: "https://kitap.rorcun.com" },
          { prefix: "Web: ", text: "github.com/rusenorcun/kitap", url: "https://github.com/rusenorcun/kitap" },
          { prefix: "Android: ", text: "github.com/rusenorcun/kitap-androidapp", url: "https://github.com/rusenorcun/kitap-androidapp" }
        ],
        points: [
          "Öğrencilere öncelik veren kitap bağış ve takas platformu: Java 21, Spring Boot 3.3, Spring Security (BCrypt, CSRF, giriş denemesi sınırı), Thymeleaf + HTMX ve Flyway migration'lı PostgreSQL.",
          "Ortak servis katmanı üzerinde sürümlü REST API (/api/v1, 13 controller): 48 saat öğrenci önceliği, kota, takas, kampüs içi teslim, mesajlaşma ve yönetim/moderasyon; 300+ JUnit/MockMvc testi.",
          "Kotlin, Jetpack Compose ve Material 3 ile Android istemcisi (7 akış, 31 ekran); Retrofit, OkHttp ve kotlinx.serialization ile çerez tabanlı oturum ve iyimser güncellemeler."
        ]
      },
      {
        name: "LocalAgent — Öz Sunucu LLM Sohbet Platformu ve OpenAI Uyumlu API",
        tag: "Kişisel Proje · Yayında",
        links: [
          { prefix: "", text: "agent.rorcun.com", url: "https://agent.rorcun.com" },
          { prefix: "", text: "api.rorcun.com", url: "https://api.rorcun.com" },
          { prefix: "", text: "github.com/rusenorcun/LocalAgentApi-WebU", url: "https://github.com/rusenorcun/LocalAgentApi-WebU" }
        ],
        points: [
          "Kendi GPU'mda Ollama ile çalışan açık kaynak LLM'leri sunan FastAPI backend ve web arayüzü: JWT kimlik doğrulama, API anahtarları, istek sınırlama, yönetim paneli ve Alembic migration'lı SQLAlchemy/SQLite.",
          "Tek GPU istek kuyruğu, SSE ile token akışı, otomatik özetlemeli kayan bağlam penceresi, PDF/Office/görsel analizi, proje bazlı RAG ve araç çağırma (web araması, Python).",
          "api.rorcun.com üzerinden Aider gibi kodlama araçlarının kullandığı OpenAI uyumlu /v1 API ve yerel modelleri Claude Desktop'a açan MCP sunucusu."
        ]
      },
      {
        name: "TurkishIME — Türkçe Morfoloji Tabanlı Dil Modeli ve Android Klavye",
        tag: "Bitirme Projesi",
        links: [
          { prefix: "", text: "github.com/rusenorcun/TurkishIME", url: "https://github.com/rusenorcun/TurkishIME" }
        ],
        points: [
          "Kök ve ekleri ayrı fazlarda tahmin ederek kelime havuzunu ve hesaplama maliyetini düşüren çift fazlı Türkçe dil modeli; OSCAR, WikiTR ve OpenSubtitles üzerinde Zemberek ile Python veri hattı, ONNX'e aktarılan nöral model.",
          "Kotlin ile Android klavye (InputMethodService): cihaz üzerinde ONNX Runtime çıkarımı, ~50 bin köklü trie, karakter n-gram dil modeli, ek tahmini ve bigram yeniden sıralama."
        ]
      },
      {
        name: "rorcun.com — Portfolyo ve Öz Sunucu Altyapısı",
        tag: "Kişisel Proje · Yayında",
        points: [
          "Tüm servisleri kendi Windows sunucumda Docker Compose konteynerleri olarak Caddy arkasında otomatik HTTPS, sabit IP ve DNS yönetimiyle işletiyorum; portfolyo Vite + FastAPI."
        ]
      }
    ],
    skillsTitle: "TEKNİK YETENEKLER",
    skills: [
      { cat: "Programlama Dilleri", val: "Java, Python, Kotlin, SQL, JavaScript, C, C++" },
      { cat: "Backend", val: "Spring Boot, Spring Security, Spring Data JPA, REST API, FastAPI, SQLAlchemy, JWT, Maven, Flyway" },
      { cat: "Web ve Mobil", val: "Thymeleaf, HTMX, HTML/CSS, Android (Jetpack Compose, Retrofit)" },
      { cat: "Veri ve Yapay Zeka", val: "Veri analizi (Python), derin öğrenme, görüntü işleme (YOLOv8, RetinaNet, CNN), NLP (Zemberek), ONNX, LLM, RAG" },
      { cat: "Veritabanları", val: "PostgreSQL, MySQL, Microsoft SQL Server, SQLite" },
      { cat: "DevOps ve Araçlar", val: "Docker, Caddy, Linux/Windows sunucu yönetimi, DNS, Git/GitHub, JUnit, MockMvc, pytest" },
      { cat: "Diller", val: "Türkçe (ana dil), İngilizce (B1 — konuşma ve teknik doküman okuma)" }
    ]
  },

  en: {
    name: "RUŞEN ORÇUN KOÇER",
    headline: "Backend Software Developer  |  Java · Spring Boot · Python · FastAPI",
    contacts: [
      { text: "Denizli, Türkiye", url: null },
      { text: "+90 553 095 8842", url: "tel:+905530958842" },
      { text: "rusenorcun@gmail.com", url: "mailto:rusenorcun@gmail.com" },
      { text: "linkedin.com/in/rusenorcun", url: "https://www.linkedin.com/in/rusenorcun" },
      { text: "github.com/rusenorcun", url: "https://github.com/rusenorcun" },
      { text: "rorcun.com", url: "https://rorcun.com" },
    ],
    summaryTitle: "SUMMARY",
    summary: "Computer Engineering graduate (Atatürk University, 2026) focused on backend development with Java/Spring Boot and Python/FastAPI. I build and self-host my services end to end, from REST APIs and PostgreSQL to Docker and Caddy, with project work in computer vision, NLP and LLMs. Target roles: Backend Software Developer, Data Analyst.",
    eduTitle: "EDUCATION",
    edu: [
      {
        school: "Atatürk University — B.Sc. in Computer Engineering",
        dates: "08/2022 – 06/2026",
        sub: "Faculty of Engineering · GPA: 2.96 / 4.00",
        place: "Erzurum, Türkiye"
      }
    ],
    expTitle: "EXPERIENCE",
    exp: [
      {
        title: "Computer Engineering Intern — İskenderun Iron & Steel Co. (İsdemir, OYAK)",
        dates: "2025 (40 business days)",
        links: [
          { prefix: "Code: ", text: "github.com/rusenorcun/production-tracker-ocr", url: "https://github.com/rusenorcun/production-tracker-ocr" }
        ],
        place: "İskenderun, Hatay",
        points: [
          "Built a production tracking system that automatically reads slab numbers from production line images; benchmarked YOLOv8, RetinaNet and custom CNN models for detection and OCR on accuracy and speed.",
          "Served the YOLOv8s pipeline as a Python FastAPI OCR service, consumed over REST by a Spring Boot + MySQL 8 management app with CRUD, reporting and manual data entry.",
          "Implemented role-based access control with Spring Security (ADMIN / OPERATOR / USER)."
        ]
      },
      {
        title: "Co-Founder & Full-Stack Developer — biehliyet.com",
        dates: "Startup · 1 year",
        points: [
          "Owned full-stack development and product management of an online driving school platform.",
          "Ran the platform for one year (now inactive), signed partnerships with 6 driving schools and led market analysis."
        ]
      }
    ],
    projTitle: "PROJECTS",
    projects: [
      {
        name: "Kitapla — Book Donation & Swap Platform (Web + Android)",
        tag: "Live · In Development",
        links: [
          { prefix: "", text: "kitap.rorcun.com", url: "https://kitap.rorcun.com" },
          { prefix: "Web: ", text: "github.com/rusenorcun/kitap", url: "https://github.com/rusenorcun/kitap" },
          { prefix: "Android: ", text: "github.com/rusenorcun/kitap-androidapp", url: "https://github.com/rusenorcun/kitap-androidapp" }
        ],
        points: [
          "Student-priority book donation and swap platform built with Java 21, Spring Boot 3.3, Spring Security (BCrypt, CSRF, login rate limiting), Thymeleaf + HTMX and PostgreSQL with Flyway migrations.",
          "Versioned REST API (/api/v1, 13 controllers) on the shared service layer covering 48-hour student priority, quotas, swaps, on-campus handover, messaging and admin moderation; 300+ JUnit/MockMvc tests.",
          "Android client in Kotlin, Jetpack Compose and Material 3 (7 flows, 31 screens) using Retrofit, OkHttp and kotlinx.serialization with cookie sessions and optimistic updates."
        ]
      },
      {
        name: "LocalAgent — Self-Hosted LLM Chat Platform & OpenAI-Compatible API",
        tag: "Personal Project · Live",
        links: [
          { prefix: "", text: "agent.rorcun.com", url: "https://agent.rorcun.com" },
          { prefix: "", text: "api.rorcun.com", url: "https://api.rorcun.com" },
          { prefix: "", text: "github.com/rusenorcun/LocalAgentApi-WebU", url: "https://github.com/rusenorcun/LocalAgentApi-WebU" }
        ],
        points: [
          "FastAPI backend and web UI serving open-source LLMs on my own GPU via Ollama, with JWT auth, API keys, rate limiting, an admin panel and SQLAlchemy/SQLite with Alembic migrations.",
          "Single-GPU request queue, SSE token streaming, sliding context window with automatic summarization, PDF/Office/image analysis, project-scoped RAG and tool calling (web search, Python).",
          "OpenAI-compatible /v1 API at api.rorcun.com used by coding tools such as Aider, plus an MCP server exposing local models to Claude Desktop."
        ]
      },
      {
        name: "TurkishIME — Morphology-Aware Turkish Language Model & Android Keyboard",
        tag: "Graduation Project",
        links: [
          { prefix: "", text: "github.com/rusenorcun/TurkishIME", url: "https://github.com/rusenorcun/TurkishIME" }
        ],
        points: [
          "Two-phase language model that predicts Turkish stems and suffixes separately to shrink the vocabulary and compute cost; Python data pipeline on OSCAR, WikiTR and OpenSubtitles with Zemberek, neural model exported to ONNX.",
          "Kotlin Android keyboard (InputMethodService) with on-device ONNX Runtime inference, a ~50K-root trie, character n-gram LM, suffix prediction and bigram re-ranking."
        ]
      },
      {
        name: "rorcun.com — Portfolio & Self-Hosted Infrastructure",
        tag: "Personal Project · Live",
        points: [
          "Run all services on my own Windows server as Docker Compose containers behind Caddy with automatic HTTPS, static-IP routing and DNS; portfolio built with Vite + FastAPI."
        ]
      }
    ],
    skillsTitle: "TECHNICAL SKILLS",
    skills: [
      { cat: "Programming Languages", val: "Java, Python, Kotlin, SQL, JavaScript, C, C++" },
      { cat: "Backend", val: "Spring Boot, Spring Security, Spring Data JPA, REST APIs, FastAPI, SQLAlchemy, JWT, Maven, Flyway" },
      { cat: "Web & Mobile", val: "Thymeleaf, HTMX, HTML/CSS, Android (Jetpack Compose, Retrofit)" },
      { cat: "Data & AI", val: "Data analysis (Python), deep learning, computer vision (YOLOv8, RetinaNet, CNN), NLP (Zemberek), ONNX, LLMs, RAG" },
      { cat: "Databases", val: "PostgreSQL, MySQL, Microsoft SQL Server, SQLite" },
      { cat: "DevOps & Tools", val: "Docker, Caddy, Linux & Windows server administration, DNS, Git/GitHub, JUnit, MockMvc, pytest" },
      { cat: "Languages", val: "Turkish (native), English (B1 — conversational, reads technical documentation)" }
    ]
  }
};

const MONO = "var(--font-mono)";

function cvLang(lang) {
  return CV_DATA[lang] ? lang : 'tr';
}

export function cvUrl(lang, download = false) {
  return `/cv/${cvLang(lang)}${download ? '/download' : ''}`;
}

export function renderCvContent(lang) {
  const data = CV_DATA[cvLang(lang)];
  const container = document.getElementById('cv-modal-content');
  if (!container) return;

  const contactHtml = data.contacts.map(c => {
    if (c.url) {
      return `<a href="${c.url}" target="_blank" rel="noopener noreferrer" style="color: inherit; text-decoration: underline; text-underline-offset: 2px;">${c.text}</a>`;
    }
    return `<span>${c.text}</span>`;
  }).join(' <span style="opacity: 0.4; margin: 0 0.15rem;">|</span> ');

  const html = `
    <div style="font-family: var(--font-sans); color: var(--text-primary);">
      <div style="text-align: center; border-bottom: 1px solid var(--accent-line); padding-bottom: 1rem; margin-bottom: 1.5rem;">
        <h2 style="font-size: 1.7rem; font-weight: 800; letter-spacing: -0.02em; margin-bottom: 0.35rem;">${data.name}</h2>
        <p style="font-size: 0.92rem; font-weight: 600; color: var(--accent-soft); margin-bottom: 0.45rem;">${data.headline}</p>
        <p style="font-size: 0.8rem; color: var(--text-secondary); font-family: ${MONO}; overflow-wrap: anywhere; line-height: 1.5;">${contactHtml}</p>
      </div>

      <div style="margin-bottom: 1.5rem;">
        <h3 class="cv-section-title">${data.summaryTitle}</h3>
        <p style="font-size: 0.92rem; color: var(--text-secondary); line-height: 1.6;">${data.summary}</p>
      </div>

      <div style="margin-bottom: 1.5rem;">
        <h3 class="cv-section-title">${data.eduTitle}</h3>
        ${data.edu.map(e => `
          <div style="margin-bottom: 0.75rem;">
            <div style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.25rem 1rem; font-weight: 700; font-size: 0.95rem;">
              <span>${e.school}</span>
              <span style="color: var(--accent-soft); font-family: ${MONO}; font-size: 0.82rem; font-weight: 500;">${e.dates}</span>
            </div>
            <div style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.25rem 1rem; font-size: 0.88rem; color: var(--text-secondary); margin-top: 0.15rem;">
              <span>${e.sub}</span>
              ${e.place ? `<span style="font-family: ${MONO}; font-size: 0.82rem;">${e.place}</span>` : ''}
            </div>
          </div>
        `).join('')}
      </div>

      <div style="margin-bottom: 1.5rem;">
        <h3 class="cv-section-title">${data.expTitle}</h3>
        ${data.exp.map(x => `
          <div style="margin-bottom: 1rem;">
            <div style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.25rem 1rem; font-weight: 700; font-size: 0.95rem;">
              <span>${x.title}</span>
              <span style="color: var(--accent-soft); font-family: ${MONO}; font-size: 0.82rem; font-weight: 500;">${x.dates}</span>
            </div>
            ${(x.links || x.place) ? `
              <div style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.25rem 1rem; font-size: 0.82rem; margin-top: 0.2rem; font-family: ${MONO};">
                <span>
                  ${(x.links || []).map(l => `${l.prefix}<a href="${l.url}" target="_blank" rel="noopener noreferrer" style="color: var(--accent-soft); text-decoration: underline;">${l.text}</a>`).join(' <span style="opacity: 0.4;">|</span> ')}
                </span>
                ${x.place ? `<span style="color: var(--text-secondary);">${x.place}</span>` : ''}
              </div>
            ` : ''}
            <ul style="padding-left: 1.25rem; margin-top: 0.4rem; color: var(--text-secondary); font-size: 0.9rem;">
              ${x.points.map(pt => `<li style="margin-bottom: 0.35rem;">${pt}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      </div>

      <div style="margin-bottom: 1.5rem;">
        <h3 class="cv-section-title">${data.projTitle}</h3>
        ${data.projects.map(p => `
          <div style="margin-bottom: 1rem;">
            <div style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.25rem 1rem; margin-bottom: 0.25rem;">
              <span style="font-weight: 700; font-size: 0.95rem;">${p.name}</span>
              ${p.tag ? `<span style="color: var(--accent-soft); font-family: ${MONO}; font-size: 0.82rem; font-weight: 500;">${p.tag}</span>` : ''}
            </div>
            ${p.links && p.links.length > 0 ? `
              <p style="font-size: 0.8rem; margin: 0.2rem 0 0.4rem 0; font-family: ${MONO}; overflow-wrap: anywhere;">
                ${p.links.map(l => `${l.prefix}<a href="${l.url}" target="_blank" rel="noopener noreferrer" style="color: var(--accent-soft); text-decoration: underline;">${l.text}</a>`).join(' <span style="opacity: 0.4; margin: 0 0.15rem;">|</span> ')}
              </p>
            ` : ''}
            <ul style="padding-left: 1.25rem; color: var(--text-secondary); font-size: 0.9rem; margin-top: 0.25rem;">
              ${p.points.map(pt => `<li style="margin-bottom: 0.35rem;">${pt}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      </div>

      <div>
        <h3 class="cv-section-title">${data.skillsTitle}</h3>
        <div style="display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.9rem;">
          ${data.skills.map(s => `
            <div>
              <strong style="color: var(--text-primary);">${s.cat}:</strong>
              <span style="color: var(--text-secondary);"> ${s.val}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  container.innerHTML = html;
}

/**
 * Prints the real PDF. Desktop Chromium and Firefox can print a same-origin
 * PDF from a hidden iframe; Safari and mobile browsers cannot, so they get the
 * PDF in a new tab where the viewer's own print/share button is one tap away.
 */
export function printCv(lang) {
  const url = cvUrl(lang);
  const ua = navigator.userAgent;
  const isSafari = /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(ua);
  const isTouch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

  if (isSafari || isTouch) {
    window.open(url, '_blank', 'noopener');
    return;
  }

  document.getElementById('cv-print-frame')?.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'cv-print-frame';
  iframe.title = 'CV';
  iframe.setAttribute('aria-hidden', 'true');
  // Not display:none - some PDF viewers never initialise inside a hidden frame.
  Object.assign(iframe.style, {
    position: 'fixed', right: '0', bottom: '0', width: '1px', height: '1px',
    border: '0', opacity: '0', pointerEvents: 'none'
  });

  iframe.addEventListener('load', () => {
    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch (err) {
        window.open(url, '_blank', 'noopener');
      }
    }, 400);
  }, { once: true });

  iframe.src = url;
  document.body.appendChild(iframe);

  // Removing the frame while the print dialog is open cancels the job in some
  // browsers, so it is left in place for a generous while.
  setTimeout(() => iframe.remove(), 120000);
}

export function downloadCv(lang) {
  const link = document.createElement('a');
  link.href = cvUrl(lang, true);
  link.download = '';
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function initCvHandler() {
  const viewCvBtns = document.querySelectorAll('.btn-view-cv');
  const downloadCvBtns = document.querySelectorAll('.btn-download-cv');
  const modal = document.getElementById('cv-modal');
  const closeBtn = document.getElementById('cv-modal-close');
  const tabTr = document.getElementById('cv-tab-tr');
  const tabEn = document.getElementById('cv-tab-en');
  const modalDownloadBtn = document.getElementById('cv-modal-download');
  const modalPrintBtn = document.getElementById('cv-modal-print');

  let activeModalLang = getLanguage();
  let lastFocus = null;

  function setTab(lang) {
    activeModalLang = cvLang(lang);
    if (tabTr && tabEn) {
      tabTr.classList.toggle('active', activeModalLang === 'tr');
      tabEn.classList.toggle('active', activeModalLang === 'en');
      tabTr.setAttribute('aria-pressed', String(activeModalLang === 'tr'));
      tabEn.setAttribute('aria-pressed', String(activeModalLang === 'en'));
    }
    renderCvContent(activeModalLang);
  }

  function openModal() {
    lastFocus = document.activeElement;
    setTab(getLanguage());
    if (modal) {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
      closeBtn?.focus();
    }
  }

  function closeModal() {
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  viewCvBtns.forEach(btn => btn.addEventListener('click', (e) => {
    e.preventDefault();
    openModal();
  }));

  downloadCvBtns.forEach(btn => btn.addEventListener('click', (e) => {
    e.preventDefault();
    downloadCv(getLanguage());
  }));

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  if (tabTr) tabTr.addEventListener('click', () => setTab('tr'));
  if (tabEn) tabEn.addEventListener('click', () => setTab('en'));

  if (modalDownloadBtn) {
    modalDownloadBtn.addEventListener('click', () => downloadCv(activeModalLang));
  }

  if (modalPrintBtn) {
    modalPrintBtn.addEventListener('click', () => printCv(activeModalLang));
  }

  // Escape key closes modal
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('active')) {
      closeModal();
    }
  });
}
