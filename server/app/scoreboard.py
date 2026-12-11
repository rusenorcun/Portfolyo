"""Skor tablosu (Scoreboard) yöneticisi.

DATABASE_URL verildiğinde verileri PostgreSQL'deki `scoreboard` tablosunda
tutar (Vercel'de kalıcı depolama). Yerel/Docker kurulumunda ise
DATA_DIR/scoreboard.json dosyasını kullanır.
"""
from __future__ import annotations

import json
import logging
import os
import re
import tempfile
import unicodedata
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from . import db
from .config import Settings

logger = logging.getLogger(__name__)

# Metin temizleme yardımcıları
_BIDI_CONTROLS = {chr(c) for c in (0x202A, 0x202B, 0x202C, 0x202D, 0x202E, 0x2066, 0x2067, 0x2068, 0x2069)}

DEFAULT_SCORES: list[dict[str, Any]] = [
    {
        "player_id": "seed_orcun",
        "name": "Orçun",
        "time_seconds": 38.65,
        "date": "2026-09-28T14:30:00Z",
    },
    {
        "player_id": "seed_pacmaster",
        "name": "PacMaster",
        "time_seconds": 47.12,
        "date": "2026-09-29T18:15:00Z",
    },
    {
        "player_id": "seed_ghosthunter",
        "name": "GhostHunter",
        "time_seconds": 56.40,
        "date": "2026-09-30T21:05:00Z",
    },
    {
        "player_id": "seed_retro88",
        "name": "RetroGamer88",
        "time_seconds": 69.80,
        "date": "2026-10-01T00:10:00Z",
    },
]


def clean_player_name(raw: str) -> str:
    """Kullanıcı adındaki zararlı karakterleri ve boşlukları ayıklar."""
    text = unicodedata.normalize("NFC", str(raw or "")).strip()
    kept = []
    for ch in text:
        if ch in _BIDI_CONTROLS or unicodedata.category(ch) in {"Cc", "Co", "Cs", "Cn"}:
            continue
        kept.append(ch)
    cleaned = " ".join("".join(kept).split())
    # Sadece harf, rakam, alt çizgi, tire, boşluk ve Türkçe karakterler
    cleaned = re.sub(r"[^\w\s\-çÇğĞıİöÖşŞüÜ]", "", cleaned).strip()
    return cleaned[:30]


def get_scoreboard_path(settings: Settings) -> Path:
    """Skor tablosu JSON dosyasının yolunu belirler."""
    target = settings.data_dir / "scoreboard.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    return target


def _load_scores_db(settings: Settings) -> list[dict[str, Any]]:
    with closing(db.connect(settings.db_target)) as conn:
        rows = conn.execute(
            "SELECT player_id, name, time_seconds, date FROM scoreboard ORDER BY time_seconds ASC"
        ).fetchall()
        if not rows:
            for seed in DEFAULT_SCORES:
                conn.execute(
                    "INSERT INTO scoreboard (player_id, name, time_seconds, date)"
                    " VALUES (?, ?, ?, ?) ON CONFLICT (player_id) DO NOTHING",
                    (seed["player_id"], seed["name"], seed["time_seconds"], seed["date"]),
                )
            rows = conn.execute(
                "SELECT player_id, name, time_seconds, date FROM scoreboard ORDER BY time_seconds ASC"
            ).fetchall()
        return [
            {
                "player_id": r["player_id"],
                "name": r["name"],
                "time_seconds": float(r["time_seconds"]),
                "date": r["date"],
            }
            for r in rows
        ]


def _save_score_db(
    settings: Settings, clean_pid: str, cleaned_name: str, time_sec: float, now_iso: str
) -> dict[str, Any]:
    with closing(db.connect(settings.db_target)) as conn:
        # Tablo boşsa başlangıç skorlarını yükle
        (count,) = conn.execute("SELECT COUNT(*) FROM scoreboard").fetchone()
        if count == 0:
            for seed in DEFAULT_SCORES:
                conn.execute(
                    "INSERT INTO scoreboard (player_id, name, time_seconds, date)"
                    " VALUES (?, ?, ?, ?) ON CONFLICT (player_id) DO NOTHING",
                    (seed["player_id"], seed["name"], seed["time_seconds"], seed["date"]),
                )

        existing = conn.execute(
            "SELECT player_id, name, time_seconds, date FROM scoreboard"
            " WHERE player_id = ? OR LOWER(name) = LOWER(?) LIMIT 1",
            (clean_pid, cleaned_name),
        ).fetchone()

        is_new = False
        is_improved = False

        if existing is not None:
            prev_time = float(existing["time_seconds"])
            existing_pid = existing["player_id"]
            if time_sec < prev_time:
                best_time = time_sec
                new_date = now_iso
                is_improved = True
            else:
                best_time = prev_time
                new_date = existing["date"]
            conn.execute(
                "UPDATE scoreboard SET name = ?, time_seconds = ?, date = ? WHERE player_id = ?",
                (cleaned_name, best_time, new_date, existing_pid),
            )
            effective_pid = existing_pid
        else:
            conn.execute(
                "INSERT INTO scoreboard (player_id, name, time_seconds, date) VALUES (?, ?, ?, ?)",
                (clean_pid, cleaned_name, time_sec, now_iso),
            )
            best_time = time_sec
            is_new = True
            is_improved = True
            effective_pid = clean_pid

        rows = conn.execute(
            "SELECT player_id, name, time_seconds, date FROM scoreboard ORDER BY time_seconds ASC"
        ).fetchall()
        scores = [
            {
                "player_id": r["player_id"],
                "name": r["name"],
                "time_seconds": float(r["time_seconds"]),
                "date": r["date"],
            }
            for r in rows
        ]

    rank = 1
    for idx, entry in enumerate(scores):
        if entry["player_id"] == effective_pid or entry["name"] == cleaned_name:
            rank = idx + 1
            break

    return {
        "ok": True,
        "player_id": effective_pid,
        "name": cleaned_name,
        "time_seconds": time_sec,
        "best_time": best_time,
        "rank": rank,
        "is_new": is_new,
        "is_improved": is_improved,
        "scores": scores[:50],
    }


def load_scores(settings: Settings) -> list[dict[str, Any]]:
    """Skor tablosundaki skorları okur ve süreye göre artan (en hızlı başta) sıralar."""
    if db.is_postgres(settings.db_target):
        try:
            return _load_scores_db(settings)
        except Exception as e:
            logger.error("Scoreboard DB okuma hatası: %s", e)
            return [dict(s) for s in DEFAULT_SCORES]

    path = get_scoreboard_path(settings)
    if not path.is_file():
        default_data = {"scores": [dict(s) for s in DEFAULT_SCORES]}
        try:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(json.dumps(default_data, indent=2, ensure_ascii=False), encoding="utf-8")
            return default_data["scores"]
        except Exception as e:
            logger.warning("Scoreboard dosyası oluşturulamadı: %s", e)
            return default_data["scores"]

    try:
        content = path.read_text(encoding="utf-8")
        data = json.loads(content)
        scores = data.get("scores", [])
        if isinstance(scores, list):
            scores.sort(key=lambda s: float(s.get("time_seconds", 999999)))
            return scores
        return []
    except Exception as e:
        logger.error("Scoreboard okuma hatası: %s", e)
        return []


def save_score(settings: Settings, player_id: str, name: str, time_seconds: float) -> dict[str, Any]:
    """Yeni skor kaydeder ya da mevcut oyuncunun skorunu günceller.

    Aynı isimde veya player_id'de oyuncu varsa tekrar eklemez, en iyi derecesini korur.
    """
    cleaned_name = clean_player_name(name)
    if not cleaned_name or len(cleaned_name) < 2:
        cleaned_name = "Anonim Pac"

    clean_pid = str(player_id or "").strip()[:64]
    if not clean_pid:
        clean_pid = f"p_{int(datetime.now(timezone.utc).timestamp())}"

    time_sec = round(max(3.0, min(float(time_seconds), 3600.0)), 2)
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    if db.is_postgres(settings.db_target):
        return _save_score_db(settings, clean_pid, cleaned_name, time_sec, now_iso)

    path = get_scoreboard_path(settings)
    scores = load_scores(settings)

    existing_entry: dict[str, Any] | None = None
    for entry in scores:
        if (clean_pid and entry.get("player_id") == clean_pid) or (
            entry.get("name", "").strip().lower() == cleaned_name.lower()
        ):
            existing_entry = entry
            break

    is_new = False
    is_improved = False

    if existing_entry is not None:
        existing_entry["name"] = cleaned_name
        existing_entry["player_id"] = clean_pid
        prev_time = float(existing_entry.get("time_seconds", 999999))
        if time_sec < prev_time:
            existing_entry["time_seconds"] = time_sec
            existing_entry["date"] = now_iso
            is_improved = True
        best_time = float(existing_entry.get("time_seconds", time_sec))
    else:
        new_entry = {
            "player_id": clean_pid,
            "name": cleaned_name,
            "time_seconds": time_sec,
            "date": now_iso,
        }
        scores.append(new_entry)
        best_time = time_sec
        is_new = True
        is_improved = True

    scores.sort(key=lambda s: float(s.get("time_seconds", 999999)))

    rank = 1
    for idx, entry in enumerate(scores):
        if entry.get("player_id") == clean_pid or entry.get("name") == cleaned_name:
            rank = idx + 1
            break

    data_to_write = {"scores": scores}
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        dir_path = path.parent
        with tempfile.NamedTemporaryFile("w", dir=dir_path, delete=False, encoding="utf-8") as tf:
            json.dump(data_to_write, tf, indent=2, ensure_ascii=False)
            temp_name = tf.name
        os.replace(temp_name, path)

        root_data_dir = Path(__file__).resolve().parent.parent.parent / "data"
        root_file = root_data_dir / "scoreboard.json"
        if root_file.resolve() != path.resolve() and root_data_dir.is_dir():
            try:
                root_file.write_text(json.dumps(data_to_write, indent=2, ensure_ascii=False), encoding="utf-8")
            except Exception:
                pass
    except Exception as e:
        logger.error("Scoreboard kayıt hatası: %s", e)

    return {
        "ok": True,
        "player_id": clean_pid,
        "name": cleaned_name,
        "time_seconds": time_sec,
        "best_time": best_time,
        "rank": rank,
        "is_new": is_new,
        "is_improved": is_improved,
        "scores": scores[:50],
    }
