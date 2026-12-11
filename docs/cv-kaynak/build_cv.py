# -*- coding: utf-8 -*-
"""ATS uyumlu CV üretici — TR/EN, PDF (reportlab) + DOCX (python-docx).

ATS kuralları: tek sütun, standart bölüm başlıkları, gerçek (seçilebilir) metin,
görsel/ikon/çok sütunlu yerleşim yok, gömülü standart yazı tipi (Calibri), tıklanabilir
ve görünür bağlantılar, PDF üst verisi (başlık, yazar, anahtar kelimeler).

Kullanım:  python docs/cv-kaynak/build_cv.py
Çıktı:     docs/Rusen_Orcun_Kocer_CV_{TR,EN}.{pdf,docx}
Gereken:   pip install reportlab python-docx
"""
import sys
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (HRFlowable, KeepTogether, Paragraph, SimpleDocTemplate,
                                Spacer, Table, TableStyle)

import docx
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

sys.path.insert(0, str(Path(__file__).parent))
from cv_content import ALL  # noqa: E402

OUT_DIR = Path(__file__).resolve().parent.parent
FONT_DIR = Path("C:/Windows/Fonts")
AUTHOR = "Ruşen Orçun Koçer"

INK = "#141414"
MUTED = "#3A3A3A"
LINK = "#1F4E8C"

MARGIN_X = 15 * mm
MARGIN_Y = 11 * mm
FRAME_PAD = 6  # SimpleDocTemplate çerçevesinin varsayılan iç boşluğu (pt, her yan)

BODY_PT = 10
SMALL_PT = 9.5
CONTACT_PT = 9
SEP = "  |  "


# --------------------------------------------------------------------------- PDF
def register_fonts():
    faces = {"Calibri": "calibri.ttf", "Calibri-Bold": "calibrib.ttf",
             "Calibri-Italic": "calibrii.ttf", "Calibri-BoldItalic": "calibriz.ttf"}
    for name, file in faces.items():
        pdfmetrics.registerFont(TTFont(name, str(FONT_DIR / file)))
    pdfmetrics.registerFontFamily("Calibri", normal="Calibri", bold="Calibri-Bold",
                                  italic="Calibri-Italic", boldItalic="Calibri-BoldItalic")


def pdf_styles():
    base = dict(fontName="Calibri", fontSize=BODY_PT, leading=12, textColor=INK)
    return {
        "name": ParagraphStyle("name", **{**base, "fontName": "Calibri-Bold", "fontSize": 20,
                                          "leading": 23, "alignment": TA_CENTER}),
        "headline": ParagraphStyle("headline", **{**base, "fontSize": 10.5, "leading": 13,
                                                  "alignment": TA_CENTER, "textColor": MUTED}),
        "contact": ParagraphStyle("contact", **{**base, "fontSize": CONTACT_PT, "leading": 11.5,
                                                "alignment": TA_CENTER}),
        "section": ParagraphStyle("section", **{**base, "fontName": "Calibri-Bold", "fontSize": 11,
                                                "leading": 13, "spaceBefore": 5}),
        "body": ParagraphStyle("body", **base),
        "title": ParagraphStyle("title", **{**base, "fontName": "Calibri-Bold", "fontSize": 10.5,
                                            "leading": 12.4}),
        "right": ParagraphStyle("right", **{**base, "fontName": "Calibri-Italic", "alignment": TA_RIGHT}),
        "sub": ParagraphStyle("sub", **{**base, "fontName": "Calibri-Italic", "textColor": MUTED}),
        "links": ParagraphStyle("links", **{**base, "fontSize": SMALL_PT, "leading": 11.6}),
        "bullet": ParagraphStyle("bullet", **{**base, "leftIndent": 10, "bulletIndent": 1,
                                              "bulletFontName": "Calibri"}),
        "skill": ParagraphStyle("skill", **base),
    }


def a(display, url):
    return f'<a href="{escape(url)}" color="{LINK}">{escape(display)}</a>'


def link_markup(links):
    return SEP.join(f"{escape(prefix)}{a(display, url)}" for prefix, display, url in links)


def two_col(left, right_text, st, width):
    """Sol metin + sağa yaslı italik metin. Sağ sütun metni kadar geniş; sağ boşsa tam genişlik."""
    if not right_text:
        return left
    rw = pdfmetrics.stringWidth(right_text, "Calibri-Italic", BODY_PT) + 8
    right = Paragraph(escape(right_text), st["right"])
    t = Table([[left, right]], colWidths=[width - rw, rw], hAlign="LEFT")
    t.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "BOTTOM"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    return t


def build_pdf(cv, path):
    st = pdf_styles()
    doc = SimpleDocTemplate(
        str(path), pagesize=A4,
        leftMargin=MARGIN_X, rightMargin=MARGIN_X, topMargin=MARGIN_Y, bottomMargin=MARGIN_Y,
        title=cv["meta"]["title"], author=AUTHOR, subject=cv["meta"]["subject"],
        keywords=cv["meta"]["keywords"], creator=AUTHOR, lang=cv["lang"],
    )
    width = doc.width - 2 * FRAME_PAD
    contact = SEP.join(a(d, u) if u else escape(d) for d, u in cv["contact"])
    story = [
        Paragraph(escape(cv["name"]), st["name"]),
        Paragraph(escape(cv["headline"]), st["headline"]),
        Spacer(1, 1),
        Paragraph(contact, st["contact"]),
    ]

    for sec in cv["sections"]:
        story.append(Paragraph(escape(sec["title"]), st["section"]))
        story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor(INK),
                                spaceBefore=1.5, spaceAfter=2.5))

        if "text" in sec:
            story.append(Paragraph(escape(sec["text"]), st["body"]))

        for i, e in enumerate(sec.get("entries", [])):
            links = link_markup(e["links"]) if e.get("links") else ""
            head = [two_col(Paragraph(escape(e["title"]), st["title"]), e.get("date", ""), st, width)]
            second = escape(e["sub"]) if e.get("sub") else links
            if second or e.get("place"):
                head.append(two_col(Paragraph(second, st["sub"] if e.get("sub") else st["links"]),
                                    e.get("place", ""), st, width))
            if e.get("sub") and links:
                head.append(Paragraph(links, st["links"]))
            bullets = [Paragraph(escape(b), st["bullet"], bulletText="•") for b in e.get("bullets", [])]
            if i:
                story.append(Spacer(1, 3))
            story.append(KeepTogether(head + bullets[:1]))
            story.extend(bullets[1:])

        for label, text in sec.get("skills", []):
            story.append(Paragraph(f"<b>{escape(label)}:</b> {escape(text)}", st["skill"]))

    doc.build(story)


# -------------------------------------------------------------------------- DOCX
def set_font(run_or_style, size=None, bold=None, italic=None, color=None):
    font = run_or_style.font
    font.name = "Calibri"
    rpr = run_or_style.element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.append(rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rfonts.set(qn(attr), "Calibri")
    if size:
        font.size = Pt(size)
    if bold is not None:
        font.bold = bold
    if italic is not None:
        font.italic = italic
    if color:
        font.color.rgb = RGBColor.from_string(color.lstrip("#"))


def tight(p, before=0, after=0, line=1.0):
    pf = p.paragraph_format
    pf.space_before, pf.space_after, pf.line_spacing = Pt(before), Pt(after), line


def add_run(p, text, **kw):
    r = p.add_run(text)
    set_font(r, **kw)
    return r


def add_link(p, display, url, size=BODY_PT):
    r_id = p.part.relate_to(url, RT.HYPERLINK, is_external=True)
    hl = OxmlElement("w:hyperlink")
    hl.set(qn("r:id"), r_id)
    run = OxmlElement("w:r")
    rpr = OxmlElement("w:rPr")
    rfonts = OxmlElement("w:rFonts")
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rfonts.set(qn(attr), "Calibri")
    rpr.append(rfonts)
    color = OxmlElement("w:color")
    color.set(qn("w:val"), LINK.lstrip("#"))
    rpr.append(color)
    sz = OxmlElement("w:sz")
    sz.set(qn("w:val"), str(int(size * 2)))
    rpr.append(sz)
    run.append(rpr)
    t = OxmlElement("w:t")
    t.text = display
    t.set(qn("xml:space"), "preserve")
    run.append(t)
    hl.append(run)
    p._p.append(hl)


def add_links(p, links, size=SMALL_PT):
    for j, (prefix, display, url) in enumerate(links):
        if j:
            add_run(p, SEP, size=size)
        if prefix:
            add_run(p, prefix, size=size)
        add_link(p, display, url, size=size)


def bottom_border(p):
    ppr = p._p.get_or_add_pPr()
    pbdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    for k, v in (("w:val", "single"), ("w:sz", "8"), ("w:space", "1"), ("w:color", INK.lstrip("#"))):
        bottom.set(qn(k), v)
    pbdr.append(bottom)
    ppr.append(pbdr)


def build_docx(cv, path):
    d = docx.Document()
    sec = d.sections[0]
    sec.page_width, sec.page_height = Cm(21), Cm(29.7)
    sec.left_margin = sec.right_margin = Cm(1.5)
    sec.top_margin = sec.bottom_margin = Cm(1.1)
    content_w = Cm(21 - 3)

    normal = d.styles["Normal"]
    set_font(normal, size=BODY_PT, color=INK)
    normal.paragraph_format.space_after = Pt(0)

    cp = d.core_properties
    cp.author, cp.title = AUTHOR, cv["meta"]["title"]
    cp.subject, cp.keywords = cv["meta"]["subject"], cv["meta"]["keywords"]
    cp.language = cv["lang"]

    def centered(after=0):
        p = d.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        tight(p, after=after)
        return p

    add_run(centered(), cv["name"], size=20, bold=True)
    add_run(centered(after=1), cv["headline"], size=10.5, color=MUTED)
    p = centered()
    for i, (display, url) in enumerate(cv["contact"]):
        if i:
            add_run(p, SEP, size=CONTACT_PT)
        if url:
            add_link(p, display, url, size=CONTACT_PT)
        else:
            add_run(p, display, size=CONTACT_PT)

    def row(fill_left, right=""):
        q = d.add_paragraph()
        q.paragraph_format.tab_stops.add_tab_stop(content_w, WD_TAB_ALIGNMENT.RIGHT)
        fill_left(q)
        if right:
            add_run(q, "\t" + right, size=BODY_PT, italic=True)
        tight(q)
        q.paragraph_format.keep_with_next = True
        return q

    for s in cv["sections"]:
        h = d.add_paragraph()
        add_run(h, s["title"], size=11, bold=True)
        tight(h, before=5, after=2.5)
        bottom_border(h)
        h.paragraph_format.keep_with_next = True

        if "text" in s:
            tight(d.add_paragraph(s["text"]))

        for i, e in enumerate(s.get("entries", [])):
            t = row(lambda q: add_run(q, e["title"], size=10.5, bold=True), e.get("date", ""))
            if i:
                t.paragraph_format.space_before = Pt(3)
            if e.get("sub"):
                row(lambda q: add_run(q, e["sub"], italic=True, color=MUTED), e.get("place", ""))
                if e.get("links"):
                    row(lambda q: add_links(q, e["links"]))
            elif e.get("links") or e.get("place"):
                row(lambda q: add_links(q, e.get("links", [])), e.get("place", ""))
            for b in e.get("bullets", []):
                q = d.add_paragraph(style="List Bullet")
                add_run(q, b, size=BODY_PT)
                tight(q)
                q.paragraph_format.left_indent = Cm(0.5)
                q.paragraph_format.first_line_indent = Cm(-0.35)

        for label, text in s.get("skills", []):
            q = d.add_paragraph()
            add_run(q, f"{label}: ", bold=True)
            add_run(q, text)
            tight(q)

    d.save(str(path))


def main():
    register_fonts()
    for cv in ALL:
        pdf = OUT_DIR / f"{cv['file']}.pdf"
        build_pdf(cv, pdf)
        build_docx(cv, OUT_DIR / f"{cv['file']}.docx")
        print(f"ok  {pdf.name}  +  {cv['file']}.docx")


if __name__ == "__main__":
    main()
