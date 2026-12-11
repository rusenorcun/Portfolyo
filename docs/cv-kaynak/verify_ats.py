# -*- coding: utf-8 -*-
"""ATS kontrolü: PDF/DOCX'ten metin çıkarır, sayfa sayısı, Türkçe karakter, bağlantı ve
bölüm başlıklarını doğrular; PDF sayfalarını PNG önizlemeye çevirir.

Kullanım:  python docs/cv-kaynak/verify_ats.py [önizleme_klasörü]
"""
import sys
from pathlib import Path

import docx
import pdfplumber
from pypdf import PdfReader

DOCS = Path(__file__).resolve().parent.parent
PREVIEW = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent / "onizleme"

CHECKS = {
    "TR": ["ÖZET", "EĞİTİM", "DENEYİM", "PROJELER", "TEKNİK YETENEKLER", "RUŞEN ORÇUN KOÇER",
           "Atatürk Üniversitesi", "İsdemir", "öğrenci önceliği", "çıkarımı"],
    "EN": ["SUMMARY", "EDUCATION", "EXPERIENCE", "PROJECTS", "TECHNICAL SKILLS", "RUŞEN ORÇUN KOÇER",
           "Atatürk University", "İsdemir", "Spring Boot", "FastAPI"],
}
URLS = ["github.com/rusenorcun/kitap", "github.com/rusenorcun/kitap-androidapp",
        "github.com/rusenorcun/TurkishIME", "github.com/rusenorcun/LocalAgentApi-WebU",
        "github.com/rusenorcun/production-tracker-ocr", "kitap.rorcun.com", "agent.rorcun.com",
        "api.rorcun.com"]

PREVIEW.mkdir(parents=True, exist_ok=True)
failed = False
for lang in ("TR", "EN"):
    pdf_path = DOCS / f"Rusen_Orcun_Kocer_CV_{lang}.pdf"
    reader = PdfReader(pdf_path)
    annots = [a.get_object().get("/A", {}).get("/URI") for page in reader.pages
              for a in (page.get("/Annots") or [])]
    with pdfplumber.open(pdf_path) as pdf:
        text = "\n".join(p.extract_text() or "" for p in pdf.pages)
        for i, page in enumerate(pdf.pages, 1):
            page.to_image(resolution=110).save(PREVIEW / f"{lang}_sayfa{i}.png")
    dtext = "\n".join(p.text for p in docx.Document(DOCS / f"Rusen_Orcun_Kocer_CV_{lang}.docx").paragraphs)

    missing_pdf = [c for c in CHECKS[lang] + URLS if c not in text]
    missing_docx = [c for c in CHECKS[lang] if c not in dtext]
    bad_uris = [u for u in annots if not u or not u.startswith(("https://", "mailto:", "tel:"))]
    print(f"== {lang}: {len(reader.pages)} sayfa, {len(text.split())} kelime, {len(annots)} bağlantı")
    print(f"   meta: {reader.metadata.title!r} / {reader.metadata.author!r}")
    print(f"   PDF eksik: {missing_pdf or 'yok'} | DOCX eksik: {missing_docx or 'yok'} | bozuk URI: {bad_uris or 'yok'}")
    if len(reader.pages) != 1:
        print(f"   UYARI: hedef tek sayfa, {len(reader.pages)} sayfa çıktı")
    failed |= bool(missing_pdf or missing_docx or bad_uris) or len(reader.pages) != 1
    (PREVIEW / f"{lang}_cikarilan_metin.txt").write_text(text, encoding="utf-8")

print("SONUÇ:", "HATA VAR" if failed else "tüm kontroller geçti")
sys.exit(1 if failed else 0)
