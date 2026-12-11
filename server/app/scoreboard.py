"""Basit NoSQL JSON tabanlı skor tablosu (Scoreboard) yöneticisi.

Skor verilerini proje içindeki data/scoreboard.json veya DATA_DIR/scoreboard.json
dosyasında tutar. Oyuncu adına veya player_id'ye göre tekillik sağlar (aynı kişi
listede yalnızca 1 kez en iyi süresiyle yer alır).
"""
from __future__ import annotations

import json
import logging
import os
import re
import tempfile
import unicodedata
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .config import Settings

logger = logging.getLogger(__name__)

# Metin temizleme yardımcıları
_BIDI_CONTROLS = {chr(c) for c in (0x202A, 0x202B, 0x202C, 0x202D, 0x202E, 0x2066, 0x2067, 0x2068, 0x2069)}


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


def load_scores(settings: Settings) -> list[dict[str, Any]]:
    """Skor tablosundaki skorları okur ve süreye göre artan (en hızlı başta) sıralar."""
    path = get_scoreboard_path(settings)
    if not path.is_file():
        # Dosya yoksa varsayılan şablonu oluştur
        default_data = {
            "scores": [
                {
                    "player_id": "seed_orcun",
                    "name": "Orçun",
                    "time_seconds": 38.65,
                    "date": "2026-09-28T14:30:00Z"
                },
                {
                    "player_id": "seed_pacmaster",
                    "name": "PacMaster",
                    "time_seconds": 47.12,
                    "date": "2026-09-29T18:15:00Z"
                },
                {
                    "player_id": "seed_ghosthunter",
                    "name": "GhostHunter",
                    "time_seconds": 56.40,
                    "date": "2026-09-30T21:05:00Z"
                },
                {
                    "player_id": "seed_retro88",
                    "name": "RetroGamer88",
                    "time_seconds": 69.80,
                    "date": "2026-10-01T00:10:00Z"
                }
            ]
        }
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
            # Süreye göre küçükten büyüğe sırala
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

    path = get_scoreboard_path(settings)
    scores = load_scores(settings)

    # Mevcut oyuncuyu ara (ID veya ada göre tekillik)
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
        # Oyuncunun adı güncellenebilir (ör. büyük/küçük harf düzeltmesi)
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
            "date": now_iso
        }
        scores.append(new_entry)
        best_time = time_sec
        is_new = True
        is_improved = True

    # Skorları yeniden sırala
    scores.sort(key=lambda s: float(s.get("time_seconds", 999999)))

    # Sıralamayı bul (1 tabanlı)
    rank = 1
    for idx, entry in enumerate(scores):
        if entry.get("player_id") == clean_pid or entry.get("name") == cleaned_name:
            rank = idx + 1
            break

    # Atomik olarak dosyaya kaydet
    data_to_write = {"scores": scores}
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        dir_path = path.parent
        with tempfile.NamedTemporaryFile("w", dir=dir_path, delete=False, encoding="utf-8") as tf:
            json.dump(data_to_write, tf, indent=2, ensure_ascii=False)
            temp_name = tf.name
        os.replace(temp_name, path)

        # Proje kökündeki dosya farklı bir yerdeyse onu da eşitle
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
        "scores": scores[:50]
    }
