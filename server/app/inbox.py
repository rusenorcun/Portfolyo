"""msg.rorcun.com: iletişim formundan gelen mesajlar için parola korumalı gelen kutusu.

Site ile aynı imajdan, ayrı bir süreç ve ayrı bir port (127.0.0.1:8071) olarak
çalışır. Böylece rorcun.com'a gelen hiçbir istek bu uygulamanın yollarına
ulaşamaz; ayrım Host başlığına değil ağ katmanına dayanır.

Çalıştırma: uvicorn --factory app.inbox:create_app
"""
from __future__ import annotations

import time
from pathlib import Path
from typing import Literal
from urllib.parse import urlparse

from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import db, security
from .config import Settings, load_settings

COOKIE_NAME = "inbox_session"
CSRF_HEADER = "x-inbox-request"
MAX_BODY_BYTES = 8 * 1024
STATIC_DIR = Path(__file__).parent / "static" / "inbox"

INBOX_CSP = "; ".join([
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
])

View = Literal["inbox", "unread", "starred", "archived"]


def _normalize_netloc(netloc: str) -> str:
    netloc = netloc.lower().strip()
    if netloc.endswith(":80"):
        return netloc[:-3]
    if netloc.endswith(":443"):
        return netloc[:-4]
    return netloc


class LoginIn(BaseModel):
    password: str = Field(min_length=1, max_length=512)


class MessagePatch(BaseModel):
    is_read: bool | None = None
    is_starred: bool | None = None
    archived: bool | None = None


def _row_to_summary(row) -> dict:
    preview = " ".join(row["body"].split())
    return {
        "id": row["id"],
        "created_at": row["created_at"],
        "name": row["name"],
        "email": row["email"],
        "preview": preview[:180],
        "lang": row["lang"],
        "is_read": bool(row["is_read"]),
        "is_starred": bool(row["is_starred"]),
        "archived": row["archived_at"] is not None,
    }


def _counts(conn) -> dict:
    row = conn.execute(
        """
        SELECT
          COALESCE(SUM(CASE WHEN archived_at IS NULL THEN 1 ELSE 0 END), 0)                 AS inbox,
          COALESCE(SUM(CASE WHEN archived_at IS NULL AND is_read = 0 THEN 1 ELSE 0 END), 0) AS unread,
          COALESCE(SUM(CASE WHEN is_starred = 1 THEN 1 ELSE 0 END), 0)                     AS starred,
          COALESCE(SUM(CASE WHEN archived_at IS NOT NULL THEN 1 ELSE 0 END), 0)             AS archived
        FROM messages
        """
    ).fetchone()
    return dict(row)


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or load_settings()
    db.init_db(settings.db_target)

    app = FastAPI(title="msg.rorcun.com", docs_url=None, redoc_url=None, openapi_url=None)
    app.state.settings = settings

    def get_conn():
        conn = db.connect(settings.db_target)
        try:
            yield conn
        finally:
            conn.close()

    def require_session(request: Request, conn=Depends(get_conn)) -> str:
        token = request.cookies.get(COOKIE_NAME)
        if not token:
            raise HTTPException(status_code=401, detail="unauthorized")
        digest = security.token_digest(token)
        row = conn.execute("SELECT expires_at FROM sessions WHERE token_hash = ?", (digest,)).fetchone()
        if row is None:
            raise HTTPException(status_code=401, detail="unauthorized")
        if row["expires_at"] < time.time():
            conn.execute("DELETE FROM sessions WHERE token_hash = ?", (digest,))
            raise HTTPException(status_code=401, detail="unauthorized")
        return digest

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
        if path.startswith("/api/") and request.method in {"POST", "PATCH", "DELETE"}:
            # CSRF: çerez SameSite=Strict; buna ek olarak tarayıcının başka bir
            # siteden kendiliğinden ekleyemeyeceği özel bir başlık istenir.
            if request.headers.get(CSRF_HEADER) != "1":
                return JSONResponse({"error": "csrf"}, status_code=403)
            origin = request.headers.get("origin")
            if origin:
                origin_host = _normalize_netloc(urlparse(origin).netloc)
                req_host = _normalize_netloc(request.headers.get("host", ""))
                if origin_host != req_host:
                    return JSONResponse({"error": "csrf"}, status_code=403)
            length = request.headers.get("content-length", "0")
            if not length.isdigit() or int(length) > MAX_BODY_BYTES:
                return JSONResponse({"error": "too_large"}, status_code=413)

        response = await call_next(request)

        response.headers["X-Robots-Tag"] = "noindex, nofollow"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=()"
        response.headers["Cross-Origin-Opener-Policy"] = "same-origin"
        if path.startswith("/api/") or path == "/":
            response.headers["Cache-Control"] = "no-store"
        if response.headers.get("content-type", "").startswith("text/html"):
            response.headers["Content-Security-Policy"] = INBOX_CSP
        return response

    @app.get("/api/health")
    def health(conn=Depends(get_conn)):
        conn.execute("SELECT 1").fetchone()
        return {"status": "ok"}

    @app.get("/api/session")
    def session_state(request: Request, conn=Depends(get_conn)):
        try:
            require_session(request, conn)
            authenticated = True
        except HTTPException:
            authenticated = False
        return {"authenticated": authenticated, "configured": bool(settings.inbox_password_hash)}

    @app.post("/api/login")
    def login(payload: LoginIn, request: Request, response: Response, conn=Depends(get_conn)):
        if not settings.inbox_password_hash:
            return JSONResponse({"error": "not_configured"}, status_code=503)

        ip_hash = security.hash_ip(settings.ip_hash_salt, security.client_ip(request))
        rules = [
            (f"login:15m:{ip_hash}", 5, 900),
            (f"login:1d:{ip_hash}", 20, 86400),
            ("login:global:1h", 60, 3600),
        ]
        if not security.check(conn, rules):
            return JSONResponse({"error": "rate_limited"}, status_code=429, headers={"Retry-After": "900"})

        if not security.verify_password(payload.password, settings.inbox_password_hash):
            security.record(conn, rules)
            time.sleep(0.4)  # deneme hızını düşürür; scrypt zaten ~50 ms
            return JSONResponse({"error": "invalid_credentials"}, status_code=401)

        now = time.time()
        token = security.new_session_token()
        conn.execute("DELETE FROM sessions WHERE expires_at < ?", (now,))
        conn.execute(
            "INSERT INTO sessions (token_hash, created_at, expires_at) VALUES (?, ?, ?)",
            (security.token_digest(token), now, now + settings.session_hours * 3600),
        )
        response.set_cookie(
            COOKIE_NAME, token,
            max_age=settings.session_hours * 3600, httponly=True, samesite="strict",
            secure=settings.cookie_secure, path="/",
        )
        return {"ok": True}

    @app.post("/api/logout", status_code=204)
    def logout(request: Request, conn=Depends(get_conn)):
        token = request.cookies.get(COOKIE_NAME)
        if token:
            conn.execute("DELETE FROM sessions WHERE token_hash = ?", (security.token_digest(token),))
        response = Response(status_code=204)
        response.delete_cookie(COOKIE_NAME, path="/", samesite="strict", secure=settings.cookie_secure,
                               httponly=True)
        return response

    @app.get("/api/messages")
    def list_messages(
        view: View = "inbox",
        q: str = Query(default="", max_length=200),
        offset: int = Query(default=0, ge=0),
        limit: int = Query(default=50, ge=1, le=200),
        _session: str = Depends(require_session),
        conn=Depends(get_conn),
    ):
        where = {
            "inbox": "archived_at IS NULL",
            "unread": "archived_at IS NULL AND is_read = 0",
            "starred": "is_starred = 1",
            "archived": "archived_at IS NOT NULL",
        }[view]
        params: list = []
        term = q.strip()
        if term:
            escaped = term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
            where += (" AND (LOWER(name) LIKE LOWER(?) ESCAPE '\\' OR LOWER(email) LIKE LOWER(?) ESCAPE '\\'"
                      " OR LOWER(body) LIKE LOWER(?) ESCAPE '\\')")
            params += [f"%{escaped}%"] * 3

        (total,) = conn.execute(f"SELECT COUNT(*) FROM messages WHERE {where}", params).fetchone()
        rows = conn.execute(
            f"SELECT * FROM messages WHERE {where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?",
            [*params, limit, offset],
        ).fetchall()
        return {"items": [_row_to_summary(r) for r in rows], "total": total, "counts": _counts(conn)}

    def _get_row(conn, message_id: int):
        row = conn.execute("SELECT * FROM messages WHERE id = ?", (message_id,)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="not_found")
        return row

    @app.get("/api/messages/{message_id}")
    def get_message(message_id: int, _session: str = Depends(require_session), conn=Depends(get_conn)):
        row = _get_row(conn, message_id)
        return {**_row_to_summary(row), "body": row["body"], "user_agent": row["user_agent"]}

    @app.patch("/api/messages/{message_id}")
    def update_message(message_id: int, patch: MessagePatch,
                       _session: str = Depends(require_session), conn=Depends(get_conn)):
        _get_row(conn, message_id)
        if patch.is_read is not None:
            conn.execute("UPDATE messages SET is_read = ? WHERE id = ?", (int(patch.is_read), message_id))
        if patch.is_starred is not None:
            conn.execute("UPDATE messages SET is_starred = ? WHERE id = ?", (int(patch.is_starred), message_id))
        if patch.archived is not None:
            conn.execute(
                "UPDATE messages SET archived_at = ? WHERE id = ?",
                (db.utc_now_iso() if patch.archived else None, message_id),
            )
        row = _get_row(conn, message_id)
        return {"item": _row_to_summary(row), "counts": _counts(conn)}

    @app.delete("/api/messages/{message_id}")
    def delete_message(message_id: int, _session: str = Depends(require_session), conn=Depends(get_conn)):
        _get_row(conn, message_id)
        conn.execute("DELETE FROM messages WHERE id = ?", (message_id,))
        return {"ok": True, "counts": _counts(conn)}

    @app.get("/")
    def index():
        return FileResponse(STATIC_DIR / "index.html", media_type="text/html")

    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
    return app
