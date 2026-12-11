"""Veritabanı erişimi (yerelde/Docker'da SQLite, Vercel/bulutta PostgreSQL).

Site ve gelen kutusu aynı veritabanını paylaşır. DATABASE_URL (veya POSTGRES_URL)
verildiğinde PostgreSQL (Neon vb.) kullanılır; aksi halde yerel SQLite dosyası
WAL kipinde açılır.
"""
from __future__ import annotations

import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable, Sequence

SQLITE_SCHEMA = """
CREATE TABLE IF NOT EXISTS messages (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at  TEXT    NOT NULL,
    name        TEXT    NOT NULL,
    email       TEXT    NOT NULL,
    body        TEXT    NOT NULL,
    lang        TEXT    NOT NULL DEFAULT 'tr',
    ip_hash     TEXT,
    user_agent  TEXT,
    is_read     INTEGER NOT NULL DEFAULT 0,
    is_starred  INTEGER NOT NULL DEFAULT 0,
    archived_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_messages_created ON messages (created_at DESC);

CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    created_at REAL NOT NULL,
    expires_at REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_events (
    bucket TEXT NOT NULL,
    ts     REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate_bucket_ts ON rate_events (bucket, ts);
CREATE INDEX IF NOT EXISTS idx_rate_ts ON rate_events (ts);

CREATE TABLE IF NOT EXISTS scoreboard (
    player_id    TEXT PRIMARY KEY,
    name         TEXT NOT NULL,
    time_seconds REAL NOT NULL,
    date         TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_scoreboard_time ON scoreboard (time_seconds ASC);
"""

PG_SCHEMA_STATEMENTS = (
    """
    CREATE TABLE IF NOT EXISTS messages (
        id          SERIAL PRIMARY KEY,
        created_at  TEXT    NOT NULL,
        name        TEXT    NOT NULL,
        email       TEXT    NOT NULL,
        body        TEXT    NOT NULL,
        lang        TEXT    NOT NULL DEFAULT 'tr',
        ip_hash     TEXT,
        user_agent  TEXT,
        is_read     INTEGER NOT NULL DEFAULT 0,
        is_starred  INTEGER NOT NULL DEFAULT 0,
        archived_at TEXT
    )
    """,
    "CREATE INDEX IF NOT EXISTS idx_messages_created ON messages (created_at DESC)",
    """
    CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        created_at DOUBLE PRECISION NOT NULL,
        expires_at DOUBLE PRECISION NOT NULL
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS rate_events (
        bucket TEXT NOT NULL,
        ts     DOUBLE PRECISION NOT NULL
    )
    """,
    "CREATE INDEX IF NOT EXISTS idx_rate_bucket_ts ON rate_events (bucket, ts)",
    "CREATE INDEX IF NOT EXISTS idx_rate_ts ON rate_events (ts)",
    """
    CREATE TABLE IF NOT EXISTS scoreboard (
        player_id    TEXT PRIMARY KEY,
        name         TEXT NOT NULL,
        time_seconds DOUBLE PRECISION NOT NULL,
        date         TEXT NOT NULL
    )
    """,
    "CREATE INDEX IF NOT EXISTS idx_scoreboard_time ON scoreboard (time_seconds ASC)",
)


class PgRow:
    """sqlite3.Row ile uyumlu satır sarmalayıcısı (isimle, dizinle ve dict() ile erişim)."""

    __slots__ = ("_columns", "_values", "_map")

    def __init__(self, columns: tuple[str, ...], values: Sequence[Any]) -> None:
        self._columns = columns
        self._values = tuple(values)
        self._map = dict(zip(columns, self._values))

    def __getitem__(self, key: int | str) -> Any:
        if isinstance(key, int):
            return self._values[key]
        return self._map[key]

    def __iter__(self):
        return iter(self._values)

    def __len__(self) -> int:
        return len(self._values)

    def keys(self) -> tuple[str, ...]:
        return self._columns


def _pg_row_factory(cursor):
    columns = tuple(desc.name for desc in (cursor.description or ()))

    def make_row(values):
        return PgRow(columns, values)

    return make_row


def _adapt_pg_sql(sql: str) -> str:
    stripped = sql.strip().upper()
    if stripped == "BEGIN IMMEDIATE":
        return "BEGIN"
    return sql.replace("?", "%s")


class PgConnection:
    """sqlite3.Connection arayüzünü taklit eden ince psycopg3 sarmalayıcısı."""

    def __init__(self, raw_conn) -> None:
        self._conn = raw_conn

    def execute(self, sql: str, params: Sequence[Any] | None = None):
        adapted = _adapt_pg_sql(sql)
        cur = self._conn.cursor()
        if params is None:
            cur.execute(adapted)
        else:
            cur.execute(adapted, params)
        return cur

    def executemany(self, sql: str, seq_of_params: Iterable[Sequence[Any]]):
        adapted = _adapt_pg_sql(sql)
        cur = self._conn.cursor()
        cur.executemany(adapted, seq_of_params)
        return cur

    def close(self) -> None:
        self._conn.close()


def is_postgres(target: Path | str) -> bool:
    return isinstance(target, str) and target.startswith(("postgres://", "postgresql://"))


_pg_initialized_urls: set[str] = set()


def _ensure_pg_schema(raw_conn, url: str) -> None:
    if url in _pg_initialized_urls:
        return
    with raw_conn.cursor() as cur:
        for stmt in PG_SCHEMA_STATEMENTS:
            cur.execute(stmt)
    _pg_initialized_urls.add(url)


def connect(target: Path | str):
    if is_postgres(target):
        import psycopg

        raw = psycopg.connect(
            target,
            autocommit=True,
            row_factory=_pg_row_factory,
            connect_timeout=10,
        )
        _ensure_pg_schema(raw, target)
        return PgConnection(raw)

    # isolation_level=None: otomatik commit; atomik olması gereken yerlerde
    # açıkça BEGIN IMMEDIATE kullanılır.
    conn = sqlite3.connect(target, timeout=5.0, isolation_level=None, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA busy_timeout = 5000")
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db(target: Path | str) -> None:
    if is_postgres(target):
        # PostgreSQL şeması ilk gerçek bağlantıda (çalışma zamanında) oluşturulur;
        # böylece Vercel derleme aşamasında ağ bağlantısı kurulmaz.
        return

    db_path = Path(target)
    db_path.parent.mkdir(parents=True, exist_ok=True)
    with closing(connect(db_path)) as conn:
        conn.execute("PRAGMA journal_mode = WAL")
        conn.executescript(SQLITE_SCHEMA)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
