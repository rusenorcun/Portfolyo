/**
 * i18n Translation Dictionary and Handler
 * Defaults to TR, supports EN
 */

export const translations = {
  tr: {
    nav: {
      hero: "Karşılama",
      about: "Hakkımda",
      skills: "Yeteneklerim",
      projects: "Projelerim",
      contact: "İletişim"
    },
    season: {
      spring: "İlkbahar",
      summer: "Yaz",
      autumn: "Sonbahar",
      winter: "Kış"
    },
    hero: {
      status: "Bilgisayar Mühendisi · Backend Geliştirici",
      name: "Ruşen Orçun Koçer",
      subtitle: "Full-Stack Developer · Software Engineer",
      chip1: "Atatürk Üniversitesi '26",
      chip2: "Denizli, Türkiye",
      chip3: "Backend, Yapay Zeka ve Öz Sunucu",
      ctaProjects: "Projelerimi İncele",
      ctaContact: "İletişime Geç",
      menuTitle: "Projeler",
      menuSolovix: "Yerel LLM yönlendirici",
      menuIme: "Türkçe Android klavye",
      menuAgent: "Yerel LLM arayüzü ve API",
      menuPolling: "Yoklama hızı ölçer",
      menuSite: "Site",
      menuView: "İncele",
      menuAll: "Tüm projeler"
    },
    about: {
      badge: "KİŞİSEL PROFİL",
      title: "Hakkımda",
      subtitle: "Java ve Spring Boot ile backend, Python ile görüntü işleme ve dil modelleri geliştiren; yazdığını kendi sunucusunda yayına alan bir bilgisayar mühendisi.",
      navHeader: "İÇERİK",
      roleBadge: "Backend & AI",
      portraitRole: "Bilgisayar Mühendisi · Backend Geliştirici",
      defaultBio: "Atatürk Üniversitesi Bilgisayar Mühendisliği 2026 mezunuyum. Java ve Spring Boot ile backend servisleri, Python ile görüntü işleme ve dil modelleri geliştiriyor; bunları Docker ve Caddy ile kendi sunucumda yayına alıyorum. Backend geliştirme ve veri odaklı rollerde çalışmak istiyorum.",
      hoverCue: "",
      statsGpa: "2.96",
      statsGpaLabel: "Genel Not Ortalaması (4.00)",
      statsInternship: "40 İş Günü",
      statsInternshipLabel: "İsdemir (OYAK) Stajı",
      statsEntity: "2024",
      statsEntityLabel: "Girişim Kurucu Ortağı",
      statsModels: "Yerel LLM",
      statsModelsLabel: "Kendi Sunucumda Yayında",

      eduTitle: "Eğitim",
      eduSub: "Atatürk Üniversitesi, Bilgisayar Mühendisliği (Lisans)",
      eduDesc: "Mühendislik Fakültesi, Erzurum (08/2022 – 06/2026) · Not ortalaması 2.96 / 4.00. Bitirme projemde Türkçenin morfolojisine dayanan çift fazlı bir dil modeli ve Android klavye geliştirdim; algoritmalar, veritabanları ve derin öğrenme öne çıkan alanlarım oldu.",

      expTitle: "Staj Deneyimi",
      expSub: "İskenderun Demir ve Çelik A.Ş. (İsdemir, OYAK), Stajyer Bilgisayar Mühendisi (2025)",
      expDesc: "Üretim hattı görüntülerinden slab numaralarını otomatik okuyan, görüntü işleme tabanlı bir takip sistemi geliştirdim. YOLOv8, RetinaNet ve özel CNN mimarilerini doğruluk ve hız açısından kıyasladım; tanınan verileri MySQL'e yazan, rol tabanlı yetkilendirmeli (ADMIN/OPERATOR/USER) Spring Boot uygulamasına REST API ile bağladım.",
      expLink: "Kurumsal Siteyi Ziyaret Et",

      bizTitle: "Girişimcilik",
      bizSub: "biehliyet.com, Online Sürücü Kursu Platformu (Kurucu Ortak · Full-Stack)",
      bizDesc: "2024'te kurulan ve sürücü kursu süreçlerini dijitalleştirmeyi hedefleyen girişimde full-stack geliştirme, ürün yönetimi ve backend API entegrasyonlarını üstlendim. Platformu bir yıl boyunca aktif yönettim ve 6 sürücü kursuyla iş ortaklığı kurdum. Girişim bugün aktif değil.",

      btnViewCv: "CV Görüntüle",
      viewCvSub: "Tarayıcıda önizle",
      btnDownloadCv: "CV İndir",
      downloadCvSub: "PDF · Türkçe / English",
      btnGithubProfile: "GitHub Profilim"
    },
    skills: {
      badge: "TEKNOLOJİ & DONANIM",
      title: "Yeteneklerim & Altyapı",
      subtitle: "Projelerimde gerçekten kullandığım teknolojiler ve onları yayında tutan donanım. Bir satıra tıklayınca ilgili repodan kısa bir kod alıntısı açılır.",
      ideFile: "Skills.java",
      ideRunning: "Derleniyor...",
      ideSuccess: "Yetenek matrisi hazırlandı!",
      ideReplay: "Yeniden Oynat",
      enterCue: "",
      hubLabel: "CORE STACK",
      gridHint: "",
      modeSoftware: "Yazılım & Teknolojiler",
      modeHardware: "Donanım & Öz Sunucu",
      switchToHardware: "Donanım & Öz Sunucu Altyapısını İncele →",
      switchToSoftware: "← Yazılım & Teknolojilere Geri Dön",
      codeNote: "Gerçek koddan kısaltılmış alıntı",

      hardwareBadge: "DONANIM & SELF-HOSTING",
      hardwareTitle: "Kendi Sunucumda Yerel Yapay Zeka & Yayın Altyapısı",
      hardwareDesc: "Ollama ile açık kaynak dil modellerini kendi GPU'mda çalıştırıyorum. rorcun.com altındaki servisler (agent, api, kitap ve bu portfolyo) Docker konteynerlerinde çalışıyor; önlerinde otomatik HTTPS sağlayan Caddy ters vekil sunucusu var.",
      specCpuLabel: "İŞLEMCİ",
      specCpuVal: "Intel Core i7-14700F",
      specCpuSub: "20 Çekirdek / 28 İzlek",
      specGpuLabel: "GRAFİK KARTI",
      specGpuVal: "RTX 4070 Ti Super 16GB",
      specGpuSub: "16 GB VRAM · CUDA ile yerel LLM çıkarımı",
      specRamLabel: "SİSTEM BELLEĞİ",
      specRamVal: "80GB DDR5 RAM",
      specRamSub: "Büyük modellerde CPU'ya taşan katmanlar için",
      specNetLabel: "AĞ & GÜVENLİK",
      specNetVal: "Caddy + rorcun.com",
      specNetSub: "Ubuntu Server + Docker"
    },
    projects: {
      prev: "Önceki proje",
      next: "Sonraki proje",
      badge: "AÇIK KAYNAK MASAÜSTÜ",
      title: "Projelerim",
      subtitle: "Masaüstündeki simgelerden projelerimi açabilirsiniz.",
      listHeader: "PROJE SEÇİMİ",
      listCount: "4 Proje",
      pyramidHint: "",
      proj1Short: "Kitapla",
      proj1Sub: "Kitap Bağış & Takas Platformu",
      proj2Short: "TurkishIME",
      proj2Sub: "Türkçe Morfoloji Android Klavye",
      proj3Short: "LocalAgentApi-WebUI",
      proj3Sub: "Öz Sunucu LLM Arayüzü & API",
      proj4Short: "Production-Tracker-OCR",
      proj4Sub: "Görüntü İşleme ile Üretim Takibi",
      btnGithub: "GitHub Kodu",
      btnLive: "Canlı Site",
      btnApi: "api.rorcun.com · OpenAI uyumlu API",

      proj1Title: "Kitapla: Kitap Bağış & Takas Platformu",
      proj1Type: "Web & Android · Yayında",
      proj1Desc: "Öğrencilere öncelik veren kitap bağış ve takas platformu. Java 21 ve Spring Boot ile Thymeleaf sayfaları sunucu tarafında üretilir; Spring Security, PostgreSQL ve Flyway kullanır. Aynı backend'in /api/v1 uçlarıyla konuşan Jetpack Compose Android istemcisi, kampüs içi teslim akışı, eşleşen taraflar arası mesajlaşma ve yönetim paneli içerir.",
      btnRepoFrontBack: "Web & Backend Repo",
      btnRepoAndroid: "Android Repo",

      proj2Title: "TurkishIME: Türkçe Morfoloji Tabanlı Android Klavye",
      proj2Type: "Bitirme Projesi · NLP",
      proj2Desc: "Türkçenin sondan eklemeli yapısını kök ve ek fazlarında ayrı işleyen çift fazlı dil modeli. Kelime havuzunu daraltarak hesaplama maliyetini düşürür. Model eğitimi Python ile, kural tabanlı kelime üretimi Java ve Zemberek ile, uçtan uca klavye Kotlin ile geliştirildi; OSCAR, WikiTR ve OpenSubtitles derlemleriyle çalışıldı.",

      proj3Title: "LocalAgentApi-WebUI: Öz Sunucu LLM Arayüzü & API",
      proj3Type: "Kişisel Proje · Yayında",
      proj3Desc: "Ollama ile kendi GPU'mda çalışan açık kaynak dil modellerini FastAPI tabanlı bir web arayüzü ve API olarak sunar: JWT oturumları, tek GPU için istek kuyruğu, SSE ile token akışı, PDF/Office/görsel dosya analizi ve OpenAI uyumlu /v1 uçları. Docker'da çalışır, Caddy arkasında HTTPS ile yayındadır.",

      proj4Title: "Production-Tracker-OCR: Görüntü İşleme ile Üretim Takibi",
      proj4Type: "İsdemir Staj Projesi",
      proj4Desc: "Üretim hattı görüntülerinden slab numaralarını otomatik okuyan sistem. YOLOv8s ile bölge ve rakam tespiti yapan Python/FastAPI OCR servisi, sonuçları Spring Boot (WebClient) ve MySQL 8 tabanlı yönetim uygulamasına aktarır; rol tabanlı yetkilendirme (ADMIN/OPERATOR/USER) ve elle veri girişi de desteklenir."
    },
    contact: {
      badge: "BAĞLANTI",
      title: "İletişime Geçin",
      subtitle: "İş teklifleri ve projeler için formu doldurabilir ya da doğrudan yazabilirsiniz.",
      nameLabel: "Adınız Soyadınız",
      namePlaceholder: "Ahmet Yılmaz",
      emailLabel: "E-Posta Adresiniz",
      emailPlaceholder: "ahmet@ornek.com",
      messageLabel: "Mesajınız",
      messagePlaceholder: "Mesajınızı buraya yazabilirsiniz...",
      submitBtn: "Mesajı Gönder",
      sending: "Gönderiliyor…",
      directEmail: "E-Posta Adresi",
      directPhone: "Telefon Numarası",
      directWhatsapp: "WhatsApp",
      directTelegram: "Telegram",
      directInstagram: "Instagram",
      directLocation: "Konum",
      toastSuccess: "Mesajınız bana ulaştı. En kısa sürede dönüş yapacağım, teşekkürler!",
      toastError: "Lütfen adınızı, geçerli bir e-posta adresini ve en az 10 karakterlik mesajınızı yazın.",
      toastRateLimited: "Kısa sürede çok fazla mesaj gönderildi. Birkaç dakika sonra tekrar deneyin.",
      toastNetwork: "Mesaj şu an gönderilemedi. Biraz sonra tekrar deneyin ya da e-posta ile ulaşın."
    },
    footer: {
      copyright: "© 2026 Ruşen Orçun Koçer. Tüm hakları saklıdır."
    },
    cvModal: {
      title: "Özgeçmiş",
      tabTr: "Türkçe CV",
      tabEn: "English CV",
      download: "PDF İndir",
      print: "Yazdır"
    },
    pacman: {
      bubbleLabel: "Pac-Man",
      scoreboardBubbleLabel: "Skor Tablosu",
      modalTitle: "Pac-Man",
      scoreboardTitle: "Skor Tablosu",
      scoreboardLead: "Pac-Man'i en kısa sürede bitirenler.",
      score: "Puan",
      time: "Süre",
      lives: "Can",
      startGame: "Oyuna Başla",
      restartGame: "Yeniden Başlat",
      gameOver: "Oyun Bitti! Yeniden Deneyin.",
      victoryTitle: "Başarılar!",
      victorySubtitle: "Sürenizi kaydedin.",
      yourTime: "Tamamlama Süreniz",
      namePlaceholder: "Adınız veya Takma Adınız",
      saveScore: "Kaydet",
      updateScore: "Skorunuzu Güncelleyin",
      saving: "Kaydediliyor...",
      savedSuccess: "Skorunuz başarıyla kaydedildi!",
      welcomeBackPlayer: "Kayıtlı Oyuncu",
      rank: "Sıra",
      player: "Oyuncu",
      completionTime: "Süre",
      you: "Sen",
      noScoresYet: "Henüz kayıtlı bir skor bulunmuyor. İlk sen ol!",
      unlockedToast: "Gizli Pac-Man oyununu açtınız. Menüden oynayabilirsiniz.",
      viewScores: "Skor Tablosu",
      backToGame: "Oyuna Dön",
      playBtn: "Oyna",
      countdownGo: "BAŞLA!",
      startHint: "W, A, S, D veya yön tuşları"
    }
  },

  en: {
    nav: {
      hero: "Home",
      about: "About Me",
      skills: "Skills",
      projects: "Projects",
      contact: "Contact"
    },
    season: {
      spring: "Spring",
      summer: "Summer",
      autumn: "Autumn",
      winter: "Winter"
    },
    hero: {
      status: "Computer Engineer · Backend Developer",
      name: "Ruşen Orçun Koçer",
      subtitle: "Full-Stack Developer · Software Engineer",
      chip1: "Atatürk University '26",
      chip2: "Denizli, Türkiye",
      chip3: "Backend, AI and Self-Hosting",
      ctaProjects: "View Projects",
      ctaContact: "Get in Touch",
      menuTitle: "Projects",
      menuSolovix: "Local LLM router",
      menuIme: "Turkish Android keyboard",
      menuAgent: "Local LLM web app and API",
      menuPolling: "Polling rate meter",
      menuSite: "Site",
      menuView: "View",
      menuAll: "All projects"
    },
    about: {
      badge: "PROFILE OVERVIEW",
      title: "About Me",
      subtitle: "A computer engineer who builds backends with Java and Spring Boot, computer vision and language models with Python, and ships them on his own server.",
      navHeader: "CONTENTS",
      roleBadge: "Backend & AI",
      portraitRole: "Computer Engineer · Backend Developer",
      defaultBio: "Computer Engineering graduate of Atatürk University (2026). I build backend services with Java and Spring Boot, computer vision and language models with Python, and deploy them on my own server with Docker and Caddy. Looking for backend development and data-focused roles.",
      hoverCue: "",
      statsGpa: "2.96",
      statsGpaLabel: "Cumulative GPA (4.00)",
      statsInternship: "40 Days",
      statsInternshipLabel: "İsdemir (OYAK) Internship",
      statsEntity: "2024",
      statsEntityLabel: "Startup Co-Founder",
      statsModels: "Local LLM",
      statsModelsLabel: "Live on My Own Server",

      eduTitle: "Education",
      eduSub: "Atatürk University, B.Sc. in Computer Engineering",
      eduDesc: "Faculty of Engineering, Erzurum, Türkiye (08/2022 – 06/2026) · GPA 2.96 / 4.00. For my graduation project I built a two-phase language model based on Turkish morphology together with an Android keyboard; algorithms, databases and deep learning were my strongest areas.",

      expTitle: "Internship Experience",
      expSub: "İskenderun Iron and Steel Co. (İsdemir, OYAK Group), Computer Engineering Intern (2025)",
      expDesc: "Built an image-processing-based tracking system that reads slab numbers from production line images. Benchmarked YOLOv8, RetinaNet and custom CNN architectures for accuracy and speed, and connected the pipeline over a REST API to a Spring Boot application that stores results in MySQL with role-based access control (ADMIN/OPERATOR/USER).",
      expLink: "Visit Official Corporate Site",

      bizTitle: "Entrepreneurship",
      bizSub: "biehliyet.com, Online Driving School Platform (Co-Founder · Full-Stack)",
      bizDesc: "Co-founded a startup in 2024 to digitize driving school workflows, owning full-stack development, product management and backend API integrations. Ran the platform actively for a year and partnered with 6 driving schools. The venture is no longer active.",

      btnViewCv: "View CV",
      viewCvSub: "Preview in browser",
      btnDownloadCv: "Download CV",
      downloadCvSub: "PDF · Turkish / English",
      btnGithubProfile: "My GitHub Profile"
    },
    skills: {
      badge: "TECH STACK & RIG",
      title: "Skills & Infrastructure",
      subtitle: "The technologies I actually use in my projects and the hardware that keeps them online. Click a row to open a short excerpt from the related repository.",
      ideFile: "Skills.java",
      ideRunning: "Compiling...",
      ideSuccess: "Skill matrix compiled successfully!",
      ideReplay: "Replay Animation",
      enterCue: "",
      hubLabel: "CORE STACK",
      gridHint: "",
      modeSoftware: "Software & Stack",
      modeHardware: "Hardware & Self-Hosting",
      switchToHardware: "Explore Dedicated Server & Hardware Rig →",
      switchToSoftware: "← Back to Software & Stack",
      codeNote: "Trimmed excerpt from real code",

      hardwareBadge: "HARDWARE & SELF-HOSTING",
      hardwareTitle: "Self-Hosted AI & Deployment Infrastructure",
      hardwareDesc: "I run open-source language models on my own GPU with Ollama. The services under rorcun.com (agent, api, kitap and this portfolio) run in Docker containers behind a Caddy reverse proxy with automatic HTTPS.",
      specCpuLabel: "PROCESSOR",
      specCpuVal: "Intel Core i7-14700F",
      specCpuSub: "20 Cores / 28 Threads",
      specGpuLabel: "GRAPHICS CARD",
      specGpuVal: "RTX 4070 Ti Super 16GB",
      specGpuSub: "16 GB VRAM · local LLM inference with CUDA",
      specRamLabel: "SYSTEM MEMORY",
      specRamVal: "80GB DDR5 RAM",
      specRamSub: "Headroom for CPU-offloaded model layers",
      specNetLabel: "NETWORKING & TLS",
      specNetVal: "Caddy + rorcun.com",
      specNetSub: "Ubuntu Server + Docker"
    },
    projects: {
      prev: "Previous project",
      next: "Next project",
      badge: "OPEN SOURCE DESKTOP",
      title: "Projects",
      subtitle: "Open my projects from the desktop icons.",
      listHeader: "PROJECT SELECTION",
      listCount: "4 Projects",
      pyramidHint: "",
      proj1Short: "Kitapla",
      proj1Sub: "Book Donation & Swap Platform",
      proj2Short: "TurkishIME",
      proj2Sub: "Morphology-Based Android Keyboard",
      proj3Short: "LocalAgentApi-WebUI",
      proj3Sub: "Self-Hosted LLM WebUI & API",
      proj4Short: "Production-Tracker-OCR",
      proj4Sub: "Vision-Based Production Tracking",
      btnGithub: "Source Code",
      btnLive: "Live Site",
      btnApi: "api.rorcun.com · OpenAI-compatible API",

      proj1Title: "Kitapla: Book Donation & Swap Platform",
      proj1Type: "Web & Android · Live",
      proj1Desc: "A book donation and swap platform that gives students priority. Server-rendered Thymeleaf pages on Java 21 and Spring Boot, with Spring Security, PostgreSQL and Flyway. Includes a Jetpack Compose Android client talking to the same backend's /api/v1 endpoints, an on-campus handover flow, messaging between matched members and an admin panel.",
      btnRepoFrontBack: "Web & Backend Repo",
      btnRepoAndroid: "Android Repo",

      proj2Title: "TurkishIME: Morphology-Aware Turkish Android Keyboard",
      proj2Type: "Graduation Project · NLP",
      proj2Desc: "A two-phase language model that exploits Turkish agglutinative morphology by processing stems and suffixes separately, shrinking the vocabulary and the compute cost. Model trained in Python, rule-based word generation in Java with Zemberek, end-to-end keyboard in Kotlin; built on the OSCAR, WikiTR and OpenSubtitles corpora.",

      proj3Title: "LocalAgentApi-WebUI: Self-Hosted LLM Web & API",
      proj3Type: "Personal Project · Live",
      proj3Desc: "Serves open-source language models running on my own GPU through Ollama as a FastAPI web app and API: JWT sessions, a single-GPU request queue, SSE token streaming, PDF/Office/image file analysis and OpenAI-compatible /v1 endpoints. Runs in Docker, live over HTTPS behind Caddy.",

      proj4Title: "Production-Tracker-OCR: Vision-Based Production Tracking",
      proj4Type: "İsdemir Internship Project",
      proj4Desc: "Reads slab numbers automatically from production line images. A Python/FastAPI OCR service detects regions and digits with YOLOv8s and hands results to a Spring Boot (WebClient) and MySQL 8 management app, with role-based access control (ADMIN/OPERATOR/USER) and manual data entry."
    },
    contact: {
      badge: "GET IN TOUCH",
      title: "Contact Me",
      subtitle: "For job offers and projects, use the form or write to me directly.",
      nameLabel: "Your Name",
      namePlaceholder: "Jane Doe",
      emailLabel: "Email Address",
      emailPlaceholder: "jane@example.com",
      messageLabel: "Message",
      messagePlaceholder: "Write your message here...",
      submitBtn: "Send Message",
      sending: "Sending…",
      directEmail: "Email Address",
      directPhone: "Phone Number",
      directWhatsapp: "WhatsApp",
      directTelegram: "Telegram",
      directInstagram: "Instagram",
      directLocation: "Location",
      toastSuccess: "Your message reached me. I will get back to you soon, thank you!",
      toastError: "Please enter your name, a valid email address and a message of at least 10 characters.",
      toastRateLimited: "Too many messages in a short time. Please try again in a few minutes.",
      toastNetwork: "The message could not be sent right now. Please try again later or reach me by email."
    },
    footer: {
      copyright: "© 2026 Ruşen Orçun Koçer. All rights reserved."
    },
    cvModal: {
      title: "Resume",
      tabTr: "Turkish CV",
      tabEn: "English CV",
      download: "Download PDF",
      print: "Print"
    },
    pacman: {
      bubbleLabel: "Pac-Man",
      scoreboardBubbleLabel: "Leaderboard",
      modalTitle: "Pac-Man",
      scoreboardTitle: "Leaderboard",
      scoreboardLead: "The fastest Pac-Man finishes.",
      score: "Score",
      time: "Time",
      lives: "Lives",
      startGame: "Start Game",
      restartGame: "Restart",
      gameOver: "Game Over! Try again.",
      victoryTitle: "Congratulations!",
      victorySubtitle: "Save your time.",
      yourTime: "Completion Time",
      namePlaceholder: "Your Name or Nickname",
      saveScore: "Save",
      updateScore: "Update Your Score",
      saving: "Saving...",
      savedSuccess: "Your score was saved successfully!",
      welcomeBackPlayer: "Registered Player",
      rank: "Rank",
      player: "Player",
      completionTime: "Time",
      you: "You",
      noScoresYet: "No scores recorded yet. Be the first!",
      unlockedToast: "You unlocked the hidden Pac-Man game. Play it from the menu.",
      viewScores: "Leaderboard",
      backToGame: "Play Again",
      playBtn: "Play",
      countdownGo: "GO!",
      startHint: "W, A, S, D or arrow keys"
    }
  }
};

let currentLang = 'tr';

export function getLanguage() {
  return currentLang;
}

export function setLanguage(lang) {
  if (lang !== 'tr' && lang !== 'en') return;
  currentLang = lang;
  localStorage.setItem('portfolio_lang', lang);
  applyTranslations();
  document.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang } }));
}

export function initLanguage() {
  const saved = localStorage.getItem('portfolio_lang');
  if (saved === 'tr' || saved === 'en') {
    currentLang = saved;
  } else {
    currentLang = 'tr'; // Default to TR as specified
  }
  applyTranslations();
}

export function t(path) {
  return translate(path, currentLang);
}

export function translate(path, lang) {
  const keys = path.split('.');
  let obj = translations[lang];
  for (const k of keys) {
    if (!obj || obj[k] === undefined) return path;
    obj = obj[k];
  }
  return obj;
}

export function applyTranslations() {
  const elements = document.querySelectorAll('[data-i18n]');
  elements.forEach(el => {
    const key = el.getAttribute('data-i18n');
    const val = t(key);
    if (val) {
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        el.setAttribute('placeholder', val);
      } else {
        el.textContent = val;
      }
    }
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const val = t(el.getAttribute('data-i18n-placeholder'));
    if (val) el.setAttribute('placeholder', val);
  });

  // Elements whose translated string belongs in aria-label, not in the body
  document.querySelectorAll('[data-i18n-aria]').forEach(el => {
    const val = t(el.getAttribute('data-i18n-aria'));
    if (val) el.setAttribute('aria-label', val);
  });

  // These keep room for the other language too, so a switch moves nothing
  const otherLang = currentLang === 'tr' ? 'en' : 'tr';
  document.querySelectorAll('[data-i18n-fit]').forEach(el => {
    el.dataset.otherText = translate(el.querySelector('[data-i18n]').dataset.i18n, otherLang);
  });

  // Update HTML lang attribute
  document.documentElement.setAttribute('lang', currentLang);

  markLanguageButtons(currentLang);
}

export function markLanguageButtons(lang) {
  ['tr', 'en'].forEach(id => {
    const btn = document.getElementById(`btn-lang-${id}`);
    if (!btn) return;
    btn.classList.toggle('active', id === lang);
    btn.setAttribute('aria-pressed', String(id === lang));
  });
}
