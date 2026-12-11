# -*- coding: utf-8 -*-
"""CV içeriği (TR + EN). Metni buradan düzenleyip build_cv.py'yi çalıştırın.

Hedef: tek sayfa A4. Madde ekledikten sonra verify_ats.py sayfa sayısını kontrol eder.

Yapı:
  section = {"title": str, "text": str}                      -> paragraf
          | {"title": str, "entries": [entry, ...]}          -> deneyim/proje/eğitim
          | {"title": str, "skills": [(etiket, metin), ...]}  -> yetenek satırları
  entry   = {"title", "date", "sub", "place", "links": [(önek, görünen, url)], "bullets": [...]}
            "sub" yoksa bağlantılar ikinci satırın soluna, "place" sağına yazılır.
"""

GH = "https://github.com/rusenorcun"

CONTACT = [
    ("Denizli, Türkiye", None),
    ("+90 553 095 8842", "tel:+905530958842"),
    ("rusenorcun@gmail.com", "mailto:rusenorcun@gmail.com"),
    ("linkedin.com/in/rusenorcun", "https://www.linkedin.com/in/rusenorcun"),
    ("github.com/rusenorcun", GH),
    ("rorcun.com", "https://rorcun.com"),
]

L_TRACKER = ("github.com/rusenorcun/production-tracker-ocr", f"{GH}/production-tracker-ocr")
L_KITAP_LIVE = ("kitap.rorcun.com", "https://kitap.rorcun.com")
L_KITAP_WEB = ("github.com/rusenorcun/kitap", f"{GH}/kitap")
L_KITAP_AND = ("github.com/rusenorcun/kitap-androidapp", f"{GH}/kitap-androidapp")
L_AGENT = ("agent.rorcun.com", "https://agent.rorcun.com")
L_API = ("api.rorcun.com", "https://api.rorcun.com")
L_AGENT_GH = ("github.com/rusenorcun/LocalAgentApi-WebU", f"{GH}/LocalAgentApi-WebU")
L_IME = ("github.com/rusenorcun/TurkishIME", f"{GH}/TurkishIME")


EN = {
    "file": "Rusen_Orcun_Kocer_CV_EN",
    "lang": "en-US",
    "meta": {
        "title": "Ruşen Orçun Koçer — CV (Backend Developer)",
        "subject": "Curriculum Vitae — Backend Software Developer",
        "keywords": "Java, Spring Boot, Spring Security, Python, FastAPI, REST API, PostgreSQL, "
                    "MySQL, Docker, Kotlin, Android, LLM, Ollama, RAG, YOLOv8, NLP",
    },
    "name": "RUŞEN ORÇUN KOÇER",
    "headline": "Backend Software Developer  |  Java · Spring Boot · Python · FastAPI",
    "contact": CONTACT,
    "sections": [
        {
            "title": "SUMMARY",
            "text": (
                "Computer Engineering graduate (Atatürk University, 2026) focused on backend development with "
                "Java/Spring Boot and Python/FastAPI. I build and self-host my services end to end, from REST APIs "
                "and PostgreSQL to Docker and Caddy, with project work in computer vision, NLP and LLMs. "
                "Target roles: Backend Software Developer, Data Analyst."
            ),
        },
        {
            "title": "EDUCATION",
            "entries": [
                {
                    "title": "Atatürk University — B.Sc. in Computer Engineering",
                    "date": "08/2022 – 06/2026",
                    "sub": "Faculty of Engineering · GPA: 2.96 / 4.00",
                    "place": "Erzurum, Türkiye",
                },
            ],
        },
        {
            "title": "EXPERIENCE",
            "entries": [
                {
                    "title": "Computer Engineering Intern — İskenderun Iron & Steel Co. (İsdemir, OYAK)",
                    "date": "2025 (40 business days)",
                    "links": [("Code: ", *L_TRACKER)],
                    "place": "İskenderun, Hatay",
                    "bullets": [
                        "Built a production tracking system that automatically reads slab numbers from production "
                        "line images; benchmarked YOLOv8, RetinaNet and custom CNN models for detection and OCR on "
                        "accuracy and speed.",
                        "Served the YOLOv8s pipeline as a Python FastAPI OCR service, consumed over REST by a Spring "
                        "Boot + MySQL 8 management app with CRUD, reporting and manual data entry.",
                        "Implemented role-based access control with Spring Security (ADMIN / OPERATOR / USER).",
                    ],
                },
                {
                    "title": "Co-Founder & Full-Stack Developer — biehliyet.com",
                    "date": "Startup · 1 year",
                    "bullets": [
                        "Owned full-stack development and product management of an online driving school platform.",
                        "Ran the platform for one year (now inactive), signed partnerships with 6 driving schools "
                        "and led market analysis.",
                    ],
                },
            ],
        },
        {
            "title": "PROJECTS",
            "entries": [
                {
                    "title": "Kitapla — Book Donation & Swap Platform (Web + Android)",
                    "date": "Live · In Development",
                    "links": [("", *L_KITAP_LIVE), ("Web: ", *L_KITAP_WEB), ("Android: ", *L_KITAP_AND)],
                    "bullets": [
                        "Student-priority book donation and swap platform built with Java 21, Spring Boot 3.3, "
                        "Spring Security (BCrypt, CSRF, login rate limiting), Thymeleaf + HTMX and PostgreSQL with "
                        "Flyway migrations.",
                        "Versioned REST API (/api/v1, 13 controllers) on the shared service layer covering 48-hour "
                        "student priority, quotas, swaps, on-campus handover, messaging and admin moderation; "
                        "300+ JUnit/MockMvc tests.",
                        "Android client in Kotlin, Jetpack Compose and Material 3 (7 flows, 31 screens) using "
                        "Retrofit, OkHttp and kotlinx.serialization with cookie sessions and optimistic updates.",
                    ],
                },
                {
                    "title": "LocalAgent — Self-Hosted LLM Chat Platform & OpenAI-Compatible API",
                    "date": "Personal Project · Live",
                    "links": [("", *L_AGENT), ("", *L_API), ("", *L_AGENT_GH)],
                    "bullets": [
                        "FastAPI backend and web UI serving open-source LLMs on my own GPU via Ollama, with JWT "
                        "auth, API keys, rate limiting, an admin panel and SQLAlchemy/SQLite with Alembic migrations.",
                        "Single-GPU request queue, SSE token streaming, sliding context window with automatic "
                        "summarization, PDF/Office/image analysis, project-scoped RAG and tool calling (web search, "
                        "Python).",
                        "OpenAI-compatible /v1 API at api.rorcun.com used by coding tools such as Aider, plus an MCP "
                        "server exposing local models to Claude Desktop.",
                    ],
                },
                {
                    "title": "TurkishIME — Morphology-Aware Turkish Language Model & Android Keyboard",
                    "date": "Graduation Project",
                    "links": [("", *L_IME)],
                    "bullets": [
                        "Two-phase language model that predicts Turkish stems and suffixes separately to shrink the "
                        "vocabulary and compute cost; Python data pipeline on OSCAR, WikiTR and OpenSubtitles with "
                        "Zemberek, neural model exported to ONNX.",
                        "Kotlin Android keyboard (InputMethodService) with on-device ONNX Runtime inference, a "
                        "~50K-root trie, character n-gram LM, suffix prediction and bigram re-ranking.",
                    ],
                },
                {
                    "title": "rorcun.com — Portfolio & Self-Hosted Infrastructure",
                    "date": "Personal Project · Live",
                    "bullets": [
                        "Run all services on my own Windows server as Docker Compose containers behind Caddy with "
                        "automatic HTTPS, static-IP routing and DNS; portfolio built with Vite + FastAPI.",
                    ],
                },
            ],
        },
        {
            "title": "TECHNICAL SKILLS",
            "skills": [
                ("Programming Languages", "Java, Python, Kotlin, SQL, JavaScript, C, C++"),
                ("Backend", "Spring Boot, Spring Security, Spring Data JPA, REST APIs, FastAPI, SQLAlchemy, JWT, "
                            "Maven, Flyway"),
                ("Web & Mobile", "Thymeleaf, HTMX, HTML/CSS, Android (Jetpack Compose, Retrofit)"),
                ("Data & AI", "Data analysis (Python), deep learning, computer vision (YOLOv8, RetinaNet, CNN), "
                              "NLP (Zemberek), ONNX, LLMs, RAG"),
                ("Databases", "PostgreSQL, MySQL, Microsoft SQL Server, SQLite"),
                ("DevOps & Tools", "Docker, Caddy, Linux & Windows server administration, DNS, Git/GitHub, JUnit, "
                                   "MockMvc, pytest"),
                ("Languages", "Turkish (native), English (B1 — conversational, reads technical documentation)"),
            ],
        },
    ],
}


TR = {
    "file": "Rusen_Orcun_Kocer_CV_TR",
    "lang": "tr-TR",
    "meta": {
        "title": "Ruşen Orçun Koçer — Özgeçmiş (Backend Yazılım Geliştirici)",
        "subject": "Özgeçmiş — Backend Yazılım Geliştirici",
        "keywords": "Java, Spring Boot, Spring Security, Python, FastAPI, REST API, PostgreSQL, "
                    "MySQL, Docker, Kotlin, Android, LLM, Ollama, RAG, YOLOv8, doğal dil işleme",
    },
    "name": "RUŞEN ORÇUN KOÇER",
    "headline": "Backend Yazılım Geliştirici  |  Java · Spring Boot · Python · FastAPI",
    "contact": CONTACT,
    "sections": [
        {
            "title": "ÖZET",
            "text": (
                "Atatürk Üniversitesi Bilgisayar Mühendisliği mezunuyum (2026); Java/Spring Boot ve Python/FastAPI "
                "ile backend geliştirmeye odaklanıyorum. Servislerimi REST API'den Docker ve Caddy'ye kadar uçtan "
                "uca geliştirip kendi sunucumda yayınlıyorum; görüntü işleme, NLP ve LLM projelerim var. "
                "Hedef pozisyonlar: Backend Yazılım Geliştirici, Veri Analisti."
            ),
        },
        {
            "title": "EĞİTİM",
            "entries": [
                {
                    "title": "Atatürk Üniversitesi — Bilgisayar Mühendisliği (Lisans)",
                    "date": "08/2022 – 06/2026",
                    "sub": "Mühendislik Fakültesi · Not Ortalaması: 2,96 / 4,00",
                    "place": "Erzurum, Türkiye",
                },
            ],
        },
        {
            "title": "DENEYİM",
            "entries": [
                {
                    "title": "Stajyer Bilgisayar Mühendisi — İskenderun Demir ve Çelik A.Ş. (İsdemir, OYAK)",
                    "date": "2025 (40 iş günü)",
                    "links": [("Kod: ", *L_TRACKER)],
                    "place": "İskenderun, Hatay",
                    "bullets": [
                        "Üretim hattı görüntülerinden slab numaralarını otomatik okuyan bir takip sistemi geliştirdim; "
                        "tespit ve OCR için YOLOv8, RetinaNet ve özel CNN modellerini doğruluk ve hız açısından "
                        "karşılaştırdım.",
                        "YOLOv8s hattını Python FastAPI OCR servisi olarak sundum; bu servisi REST üzerinden kullanan, "
                        "ekleme, güncelleme, silme, raporlama ve elle veri girişi içeren Spring Boot + MySQL 8 "
                        "yönetim uygulamasını geliştirdim.",
                        "Spring Security ile rol tabanlı erişim kontrolü (ADMIN / OPERATOR / USER) uyguladım.",
                    ],
                },
                {
                    "title": "Kurucu Ortak & Full-Stack Geliştirici — biehliyet.com",
                    "date": "Girişim · 1 yıl",
                    "bullets": [
                        "Online sürücü kursu platformunun full-stack geliştirmesini ve ürün yönetimini üstlendim.",
                        "Platformu 1 yıl yönettim (şu an aktif değil); 6 sürücü kursuyla ortaklık anlaşması yaptım ve "
                        "pazar analizini yürüttüm.",
                    ],
                },
            ],
        },
        {
            "title": "PROJELER",
            "entries": [
                {
                    "title": "Kitapla — Kitap Bağış ve Takas Platformu (Web + Android)",
                    "date": "Yayında · Geliştirme sürüyor",
                    "links": [("", *L_KITAP_LIVE), ("Web: ", *L_KITAP_WEB), ("Android: ", *L_KITAP_AND)],
                    "bullets": [
                        "Öğrencilere öncelik veren kitap bağış ve takas platformu: Java 21, Spring Boot 3.3, Spring "
                        "Security (BCrypt, CSRF, giriş denemesi sınırı), Thymeleaf + HTMX ve Flyway migration'lı "
                        "PostgreSQL.",
                        "Ortak servis katmanı üzerinde sürümlü REST API (/api/v1, 13 controller): 48 saat öğrenci "
                        "önceliği, kota, takas, kampüs içi teslim, mesajlaşma ve yönetim/moderasyon; 300+ "
                        "JUnit/MockMvc testi.",
                        "Kotlin, Jetpack Compose ve Material 3 ile Android istemcisi (7 akış, 31 ekran); Retrofit, "
                        "OkHttp ve kotlinx.serialization ile çerez tabanlı oturum ve iyimser güncellemeler.",
                    ],
                },
                {
                    "title": "LocalAgent — Öz Sunucu LLM Sohbet Platformu ve OpenAI Uyumlu API",
                    "date": "Kişisel Proje · Yayında",
                    "links": [("", *L_AGENT), ("", *L_API), ("", *L_AGENT_GH)],
                    "bullets": [
                        "Kendi GPU'mda Ollama ile çalışan açık kaynak LLM'leri sunan FastAPI backend ve web arayüzü: "
                        "JWT kimlik doğrulama, API anahtarları, istek sınırlama, yönetim paneli ve Alembic "
                        "migration'lı SQLAlchemy/SQLite.",
                        "Tek GPU istek kuyruğu, SSE ile token akışı, otomatik özetlemeli kayan bağlam penceresi, "
                        "PDF/Office/görsel analizi, proje bazlı RAG ve araç çağırma (web araması, Python).",
                        "api.rorcun.com üzerinden Aider gibi kodlama araçlarının kullandığı OpenAI uyumlu /v1 API ve "
                        "yerel modelleri Claude Desktop'a açan MCP sunucusu.",
                    ],
                },
                {
                    "title": "TurkishIME — Türkçe Morfoloji Tabanlı Dil Modeli ve Android Klavye",
                    "date": "Bitirme Projesi",
                    "links": [("", *L_IME)],
                    "bullets": [
                        "Kök ve ekleri ayrı fazlarda tahmin ederek kelime havuzunu ve hesaplama maliyetini düşüren "
                        "çift fazlı Türkçe dil modeli; OSCAR, WikiTR ve OpenSubtitles üzerinde Zemberek ile Python "
                        "veri hattı, ONNX'e aktarılan nöral model.",
                        "Kotlin ile Android klavye (InputMethodService): cihaz üzerinde ONNX Runtime çıkarımı, ~50 bin "
                        "köklü trie, karakter n-gram dil modeli, ek tahmini ve bigram yeniden sıralama.",
                    ],
                },
                {
                    "title": "rorcun.com — Portfolyo ve Öz Sunucu Altyapısı",
                    "date": "Kişisel Proje · Yayında",
                    "bullets": [
                        "Tüm servisleri kendi Windows sunucumda Docker Compose konteynerleri olarak Caddy arkasında "
                        "otomatik HTTPS, sabit IP ve DNS yönetimiyle işletiyorum; portfolyo Vite + FastAPI.",
                    ],
                },
            ],
        },
        {
            "title": "TEKNİK YETENEKLER",
            "skills": [
                ("Programlama Dilleri", "Java, Python, Kotlin, SQL, JavaScript, C, C++"),
                ("Backend", "Spring Boot, Spring Security, Spring Data JPA, REST API, FastAPI, SQLAlchemy, JWT, "
                            "Maven, Flyway"),
                ("Web ve Mobil", "Thymeleaf, HTMX, HTML/CSS, Android (Jetpack Compose, Retrofit)"),
                ("Veri ve Yapay Zeka", "Veri analizi (Python), derin öğrenme, görüntü işleme (YOLOv8, RetinaNet, "
                                       "CNN), NLP (Zemberek), ONNX, LLM, RAG"),
                ("Veritabanları", "PostgreSQL, MySQL, Microsoft SQL Server, SQLite"),
                ("DevOps ve Araçlar", "Docker, Caddy, Linux/Windows sunucu yönetimi, DNS, Git/GitHub, JUnit, "
                                      "MockMvc, pytest"),
                ("Diller", "Türkçe (ana dil), İngilizce (B1 — konuşma ve teknik doküman okuma)"),
            ],
        },
    ],
}

ALL = [TR, EN]
