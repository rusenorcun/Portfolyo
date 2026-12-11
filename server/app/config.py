"""Ortam değişkenlerinden okunan çalışma ayarları."""
from __future__ import annotations

import os
import secrets
import time
from dataclasses import dataclass
from pathlib import Path


def _env_bool(name: str, default: bool) -> bool:
    raw = os.getenv(name, "").strip().lower()
    if not raw:
        return default
    return raw in {"1", "true", "yes", "on"}


def _env_int(name: str, default: int) -> int:
    raw = os.getenv(name, "").strip()
    return int(raw) if raw else default


@dataclass(frozen=True)
class Settings:
    data_dir: Path
    site_dir: Path
    cv_dir: Path
    inbox_password_hash: str
    cookie_secure: bool = True
    session_hours: int = 12
    ip_hash_salt: str = ""
    database_url: str = ""

    @property
    def db_path(self) -> Path:
        return self.data_dir / "portfolyo.sqlite3"

    @property
    def db_target(self) -> Path | str:
        return self.database_url if self.database_url else self.db_path


def _load_or_create_salt(data_dir: Path) -> str:
    """IP özetleri için kalıcı tuz.

    İki konteyner (site + gelen kutusu) aynı birimi paylaşır ve aynı anda
    açılabilir; dosya O_EXCL ile oluşturulur ki ikisi farklı tuz yazmasın.
    """
    salt_file = data_dir / ".ip_salt"
    try:
        fd = os.open(salt_file, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        for _ in range(50):
            content = salt_file.read_text(encoding="utf-8").strip()
            if content:
                return content
            time.sleep(0.05)
        return salt_file.read_text(encoding="utf-8").strip()
    with os.fdopen(fd, "w", encoding="utf-8") as fh:
        salt = secrets.token_hex(16)
        fh.write(salt)
    return salt


def load_settings() -> Settings:
    default_data_dir = "/tmp/portfolyo-data" if os.getenv("VERCEL") else "/data"
    data_dir = Path(os.getenv("DATA_DIR", default_data_dir))
    data_dir.mkdir(parents=True, exist_ok=True)
    salt = os.getenv("IP_HASH_SALT", "").strip() or _load_or_create_salt(data_dir)

    cv_env = os.getenv("CV_DIR", "").strip()
    if cv_env:
        cv_dir = Path(cv_env)
    else:
        server_root = Path(__file__).resolve().parent.parent
        candidates = [Path("/app/docs"), server_root / "docs", server_root.parent / "docs"]
        cv_dir = next((p for p in candidates if p.is_dir()), Path("/app/docs"))

    database_url = (
        os.getenv("DATABASE_URL", "").strip()
        or os.getenv("POSTGRES_URL", "").strip()
    )

    return Settings(
        data_dir=data_dir,
        site_dir=Path(os.getenv("SITE_DIR", "/app/site")),
        cv_dir=cv_dir,
        inbox_password_hash=os.getenv("INBOX_PASSWORD_HASH", "").strip(),
        cookie_secure=_env_bool("COOKIE_SECURE", True),
        session_hours=_env_int("SESSION_HOURS", 12),
        ip_hash_salt=salt,
        database_url=database_url,
    )
