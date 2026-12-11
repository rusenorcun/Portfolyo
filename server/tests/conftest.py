import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import inbox, public, security  # noqa: E402
from app.config import Settings  # noqa: E402

TEST_PASSWORD = "dogru-parola-12345"
CSRF = {"X-Inbox-Request": "1"}

_PASSWORD_HASH = security.hash_password(TEST_PASSWORD)


@pytest.fixture
def settings(tmp_path: Path) -> Settings:
    site = tmp_path / "site"
    (site / "assets").mkdir(parents=True)
    (site / "index.html").write_text("<!doctype html><title>portfolyo</title>", encoding="utf-8")
    (site / "404.html").write_text("<!doctype html><title>bulunamadi</title>", encoding="utf-8")
    (site / "assets" / "index-abc123.js").write_text("console.log(1)", encoding="utf-8")

    docs = tmp_path / "docs"
    docs.mkdir()
    (docs / "Rusen_Orcun_Kocer_CV_TR.pdf").write_bytes(b"%PDF-1.4 tr")
    (docs / "Rusen_Orcun_Kocer_CV_EN.pdf").write_bytes(b"%PDF-1.4 en")

    return Settings(
        data_dir=tmp_path / "data",
        site_dir=site,
        cv_dir=docs,
        inbox_password_hash=_PASSWORD_HASH,
        cookie_secure=False,
        session_hours=12,
        ip_hash_salt="test-salt",
    )


@pytest.fixture
def site_client(settings: Settings):
    with TestClient(public.create_app(settings)) as client:
        yield client


@pytest.fixture
def inbox_client(settings: Settings):
    with TestClient(inbox.create_app(settings)) as client:
        yield client


@pytest.fixture
def logged_in(inbox_client: TestClient) -> TestClient:
    res = inbox_client.post("/api/login", json={"password": TEST_PASSWORD}, headers=CSRF)
    assert res.status_code == 200, res.text
    return inbox_client


_ip_counter = 0


def send_message(client: TestClient, **overrides):
    """Her çağrıda farklı bir istemci IP'si kullanır ki hız sınırına takılmasın."""
    global _ip_counter
    _ip_counter += 1
    payload = {
        "name": "Ayşe Yılmaz",
        "email": "ayse@example.com",
        "message": f"Merhaba, bir iş fırsatı hakkında konuşmak isterim. #{_ip_counter}",
        "lang": "tr",
        "website": "",
        "elapsed_ms": 8000,
    }
    payload.update(overrides)
    headers = {"X-Real-IP": f"10.0.0.{_ip_counter % 250 + 1}"}
    return client.post("/api/messages", json=payload, headers=headers)
