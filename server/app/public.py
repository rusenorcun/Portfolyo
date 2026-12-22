"""rorcun.com: derlenmiş site, iletişim formu API'si ve CV dosyaları.

Çalıştırma: uvicorn --factory app.public:create_app
"""
from __future__ import annotations

import re
import unicodedata
from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator

from . import db, scoreboard, security
from .config import Settings, load_settings

CV_FILES = {
    "tr": "Rusen_Orcun_Kocer_CV_TR.pdf",
    "en": "Rusen_Orcun_Kocer_CV_EN.pdf",
}

MAX_BODY_BYTES = 16 * 1024
# Formun açılışından gönderime kadar geçen süre bundan kısaysa gönderen bir bottur.
MIN_FILL_MS = 1500

EMAIL_RE = re.compile(r"^[a-zA-Z0-9_.+-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?\.[A-Za-z]{2,63}$")
# Metnin görünen sırasını tersine çevirerek içerik gizlemeye yarayan karakterler.
_BIDI_CONTROLS = {chr(c) for c in (0x202A, 0x202B, 0x202C, 0x202D, 0x202E, 0x2066, 0x2067, 0x2068, 0x2069)}

SITE_CSP = "; ".join([
    "default-src 'self'",
    "script-src 'self'",
    # index.html satır içi style öznitelikleri kullanıyor.
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    # data: favicon, blob: küredeki logo görselleri
    "img-src 'self' data: blob:",
    # Win11 masaüstündeki canlı durum göstergesi bu sitelere no-cors istek atar
    # (service-status.js). kitap.rorcun.com www.kitappla.com'a yönlenir.
    "connect-src 'self' https://agent.rorcun.com https://solovix.rorcun.com"
    " https://polling.rorcun.com https://kitap.rorcun.com https://www.kitappla.com",
    # 'self': CV yazdırma, PDF'i aynı kökenden gizli bir iframe'e yükler.
    # Diğerleri: Win11 masaüstündeki proje pencereleri (win11-desktop.js embedUrl).
    # Bu siteler de Caddy'de frame-ancestors ile yalnızca rorcun.com'a izin verir.
    # kitap.rorcun.com www.kitappla.com'a 301 verir; yönlendirme hedefi de
    # frame-src ile denetlendiği için ikisi birlikte yazılır.
    "frame-src 'self' https://agent.rorcun.com https://solovix.rorcun.com"
    " https://polling.rorcun.com https://kitap.rorcun.com https://www.kitappla.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
])


def clean_text(text: str, multiline: bool) -> str:
    """Denetim ve yön-değiştirme karakterlerini ayıklar, boşlukları sadeleştirir."""
    text = unicodedata.normalize("NFC", text).replace("\r\n", "\n").replace("\r", "\n")
    kept = []
    for ch in text:
        if ch in _BIDI_CONTROLS:
            continue
        if multiline and ch in "\n\t":
            kept.append(ch)
            continue
        if unicodedata.category(ch) in {"Cc", "Co", "Cs", "Cn"}:
            continue
        kept.append(ch)
    text = "".join(kept)
    if not multiline:
        return " ".join(text.split())
    lines = [line.rstrip() for line in text.split("\n")]
    return re.sub(r"\n{4,}", "\n\n\n", "\n".join(lines)).strip()


class MessageIn(BaseModel):
    name: str
    email: str
    message: str
    lang: Literal["tr", "en"] = "tr"
    # Görünmez tuzak alanı: insanlar boş bırakır, form dolduran botlar doldurur.
    website: str = Field(default="", max_length=500)
    elapsed_ms: int = Field(default=0, ge=0)

    @field_validator("name")
    @classmethod
    def _name(cls, value: str) -> str:
        value = clean_text(value, multiline=False)
        if not 2 <= len(value) <= 100:
            raise ValueError("name length")
        return value

    @field_validator("email")
    @classmethod
    def _email(cls, value: str) -> str:
        value = clean_text(value, multiline=False)
        if len(value) > 254 or not EMAIL_RE.match(value):
            raise ValueError("email format")
        return value

    @field_validator("message")
    @classmethod
    def _message(cls, value: str) -> str:
        value = clean_text(value, multiline=True)
        if not 10 <= len(value) <= 5000:
            raise ValueError("message length")
        return value


class ScoreIn(BaseModel):
    name: str = Field(min_length=2, max_length=30)
    time_seconds: float = Field(gt=0, le=3600.0)
    player_id: str = Field(default="", max_length=64)

    @field_validator("name")
    @classmethod
    def _name(cls, value: str) -> str:
        cleaned = scoreboard.clean_player_name(value)
        if len(cleaned) < 2:
            raise ValueError("name too short")
        return cleaned


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or load_settings()
    db.init_db(settings.db_target)

    app = FastAPI(title="rorcun.com", docs_url=None, redoc_url=None, openapi_url=None)
    app.state.settings = settings

    def get_conn():
        conn = db.connect(settings.db_target)
        try:
            yield conn
        finally:
            conn.close()

    @app.exception_handler(RequestValidationError)
    async def _validation_error(_request: Request, exc: RequestValidationError):
        fields = sorted({str(err["loc"][-1]) for err in exc.errors() if err.get("loc")})
        return JSONResponse({"error": "validation", "fields": fields}, status_code=422)

    @app.exception_handler(HTTPException)
    async def _http_error(_request: Request, exc: HTTPException):
        return JSONResponse({"error": exc.detail if isinstance(exc.detail, str) else "error"},
                            status_code=exc.status_code)

    @app.exception_handler(500)
    @app.exception_handler(Exception)
    async def _unhandled_error(_request: Request, _exc: Exception):
        return JSONResponse({"error": "internal_server_error"}, status_code=500)

    @app.middleware("http")
    async def _guard_and_headers(request: Request, call_next):
        path = request.url.path
        if request.method == "POST" and path.startswith("/api/"):
            length = request.headers.get("content-length", "")
            if not length.isdigit():
                return JSONResponse({"error": "length_required"}, status_code=411)
            if int(length) > MAX_BODY_BYTES:
                return JSONResponse({"error": "too_large"}, status_code=413)

        response = await call_next(request)

        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["X-Frame-Options"] = "SAMEORIGIN"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=()"
        response.headers["Cross-Origin-Opener-Policy"] = "same-origin"

        if path.startswith("/assets/") and response.status_code == 200:
            # Vite dosya adlarına içerik özeti koyar; sonsuza dek önbelleklenebilir.
            response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
        elif (
            response.headers.get("content-type", "").startswith("text/html")
            # 304 Not Modified yanıtları Content-Type taşımaz; CSP ve Cache-Control
            # yine de gönderilmezse tarayıcı önbellekteki eski CSP başlığını korur.
            or (response.status_code == 304 and (path.endswith("/") or path.endswith(".html")))
        ):
            response.headers["Content-Security-Policy"] = SITE_CSP
            response.headers.setdefault("Cache-Control", "no-cache")
        if path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.get("/api/health")
    def health(conn=Depends(get_conn)):
        conn.execute("SELECT 1").fetchone()
        return {"status": "ok"}

    @app.post("/api/messages", status_code=201)
    def create_message(payload: MessageIn, request: Request, conn=Depends(get_conn)):
        if payload.website.strip() or payload.elapsed_ms < MIN_FILL_MS:
            # Bota başarı gibi görünür; hiçbir şey kaydedilmez, bu yüzden
            # tuzağın varlığını denemeyle keşfedemez.
            return {"ok": True}

        ip_hash = security.hash_ip(settings.ip_hash_salt, security.client_ip(request))

        rules = [
            (f"msg:10m:{ip_hash}", 3, 600),
            (f"msg:1d:{ip_hash}", 10, 86400),
            ("msg:global:1h", 120, 3600),
        ]
        if not security.consume(conn, rules):
            return JSONResponse(
                {"error": "rate_limited"}, status_code=429, headers={"Retry-After": "600"}
            )

        # Çift tıklama ya da ağ tekrarı: aynı içerik 10 dakika içinde bir kez yeter.
        since = (datetime.now(timezone.utc) - timedelta(minutes=10)).strftime("%Y-%m-%dT%H:%M:%SZ")
        duplicate = conn.execute(
            "SELECT 1 FROM messages WHERE email = ? AND body = ? AND created_at >= ? LIMIT 1",
            (payload.email, payload.message, since),
        ).fetchone()
        if duplicate:
            return {"ok": True}

        conn.execute(
            "INSERT INTO messages (created_at, name, email, body, lang, ip_hash, user_agent)"
            " VALUES (?, ?, ?, ?, ?, ?, ?)",
            (
                db.utc_now_iso(), payload.name, payload.email, payload.message, payload.lang,
                ip_hash, request.headers.get("user-agent", "")[:300],
            ),
        )
        return {"ok": True}

    @app.get("/api/scoreboard")
    def get_scoreboard():
        scores = scoreboard.load_scores(settings)
        return {"ok": True, "scores": scores[:50]}

    @app.post("/api/scoreboard")
    def post_scoreboard(payload: ScoreIn, response: Response):
        result = scoreboard.save_score(
            settings=settings,
            player_id=payload.player_id,
            name=payload.name,
            time_seconds=payload.time_seconds,
        )
        # Çerezleri ayarla (Kullanıcı sayfa yenilendiğinde aynı isimle tanınsın)
        max_age = 315360000  # 10 yıl
        response.set_cookie(
            key="pacman_player_id",
            value=result["player_id"],
            max_age=max_age,
            path="/",
            samesite="lax",
            secure=settings.cookie_secure,
            httponly=False,
        )
        response.set_cookie(
            key="pacman_player_name",
            value=result["name"],
            max_age=max_age,
            path="/",
            samesite="lax",
            secure=settings.cookie_secure,
            httponly=False,
        )
        return result

    def _cv_response(lang: str, download: bool) -> FileResponse:
        filename = CV_FILES.get(lang)
        path = settings.cv_dir / filename if filename else None
        if path is None or not path.is_file():
            raise HTTPException(status_code=404)
        return FileResponse(
            path,
            media_type="application/pdf",
            filename=filename,
            content_disposition_type="attachment" if download else "inline",
            headers={"Cache-Control": "public, max-age=3600", "X-Robots-Tag": "noindex"},
        )

    @app.api_route("/cv/{lang}", methods=["GET", "HEAD"])
    def cv_view(lang: str):
        return _cv_response(lang, download=False)

    @app.api_route("/cv/{lang}/download", methods=["GET", "HEAD"])
    def cv_download(lang: str):
        return _cv_response(lang, download=True)

    # En sonda: yukarıdaki yolların hiçbiri eşleşmezse derlenmiş site.
    # html=True kök için index.html, bulunamayan yollar için 404.html sunar.
    # Vercel Services modunda ön yüz ayrı servisten sunulduğu için site_dir
    # olmayabilir; yalnızca dizin mevcutsa bağlanır.
    if settings.site_dir.is_dir():
        app.mount("/", StaticFiles(directory=settings.site_dir, html=True), name="site")
    return app
