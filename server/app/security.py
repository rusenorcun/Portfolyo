"""Parola özeti, oturum belirteci, IP özeti ve SQLite tabanlı hız sınırı."""
from __future__ import annotations

import base64
import hashlib
import hmac
import ipaddress
import secrets
import sqlite3
import time
from typing import Iterable

from starlette.requests import Request

# scrypt parametreleri: ~50 ms / ~32 MB. Tek kullanıcılı bir giriş için yeterince
# pahalı, konteynerin belleğini zorlamayacak kadar ucuz.
_SCRYPT_N = 2**15
_SCRYPT_R = 8
_SCRYPT_P = 1
_SCRYPT_DKLEN = 32
_SCRYPT_MAXMEM = 64 * 1024 * 1024

# Ayraç olarak ":" — "$" docker compose'un env dosyasında değişken sanılabilir.
_PREFIX = "scrypt"

Rule = tuple[str, int, float]  # (kova, sınır, pencere saniyesi)


def _b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def _unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(
        password.encode("utf-8"), salt=salt, n=_SCRYPT_N, r=_SCRYPT_R, p=_SCRYPT_P,
        dklen=_SCRYPT_DKLEN, maxmem=_SCRYPT_MAXMEM,
    )
    return f"{_PREFIX}:{_SCRYPT_N}:{_SCRYPT_R}:{_SCRYPT_P}:{_b64(salt)}:{_b64(digest)}"


def verify_password(password: str, stored: str) -> bool:
    try:
        prefix, n, r, p, salt, expected = stored.split(":")
        if prefix != _PREFIX:
            return False
        expected_raw = _unb64(expected)
        digest = hashlib.scrypt(
            password.encode("utf-8"), salt=_unb64(salt), n=int(n), r=int(r), p=int(p),
            dklen=len(expected_raw), maxmem=_SCRYPT_MAXMEM,
        )
    except (ValueError, TypeError, OverflowError):
        return False
    return hmac.compare_digest(digest, expected_raw)


def new_session_token() -> str:
    return secrets.token_urlsafe(32)


def token_digest(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def client_ip(request: Request) -> str:
    """İstemci IP'si.

    Konteyner portları yalnızca 127.0.0.1'e yayınlanır; oraya ulaşabilen tek
    şey ana makinedeki Caddy'dir ve X-Real-IP başlığını her istekte kendisi
    yazar (header_up). Bu yüzden başlığa güvenmek güvenlidir.
    """
    real = request.headers.get("x-real-ip", "").strip()
    if real:
        try:
            ipaddress.ip_address(real)
            return real[:64]
        except ValueError:
            pass
    return request.client.host if request.client else "unknown"


def hash_ip(salt: str, ip: str) -> str:
    return hmac.new(salt.encode("utf-8"), ip.encode("utf-8"), hashlib.sha256).hexdigest()[:32]


def _prune_and_count(conn: sqlite3.Connection, rules: Iterable[Rule], now: float) -> bool:
    """Tüm kurallar sınırın altındaysa True."""
    within = True
    for bucket, limit, window in rules:
        conn.execute("DELETE FROM rate_events WHERE bucket = ? AND ts < ?", (bucket, now - window))
        (count,) = conn.execute(
            "SELECT COUNT(*) FROM rate_events WHERE bucket = ?", (bucket,)
        ).fetchone()
        if count >= limit:
            within = False
    return within


def _record(conn: sqlite3.Connection, rules: Iterable[Rule], now: float) -> None:
    conn.executemany(
        "INSERT INTO rate_events (bucket, ts) VALUES (?, ?)",
        [(bucket, now) for bucket, _, _ in rules],
    )


def consume(conn: sqlite3.Connection, rules: list[Rule], now: float | None = None) -> bool:
    """Sınır aşılmamışsa olayı kaydedip True döner (form gönderimi gibi)."""
    now = time.time() if now is None else now
    conn.execute("BEGIN IMMEDIATE")
    try:
        allowed = _prune_and_count(conn, rules, now)
        if allowed:
            _record(conn, rules, now)
        # Her kovanın kendi penceresi temizlense de hiç kullanılmayan eski
        # kovalar birikmesin diye iki günden eski her şey silinir.
        conn.execute("DELETE FROM rate_events WHERE ts < ?", (now - 2 * 86400,))
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    return allowed


def check(conn: sqlite3.Connection, rules: list[Rule], now: float | None = None) -> bool:
    """Kaydetmeden kontrol eder (yalnız başarısız girişler sayılsın diye)."""
    now = time.time() if now is None else now
    conn.execute("BEGIN IMMEDIATE")
    try:
        allowed = _prune_and_count(conn, rules, now)
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    return allowed


def record(conn: sqlite3.Connection, rules: list[Rule], now: float | None = None) -> None:
    now = time.time() if now is None else now
    conn.execute("BEGIN IMMEDIATE")
    try:
        _record(conn, rules, now)
        conn.execute("DELETE FROM rate_events WHERE ts < ?", (now - 2 * 86400,))
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
