import sqlite3

from conftest import send_message


def _messages(settings):
    conn = sqlite3.connect(settings.db_path)
    conn.row_factory = sqlite3.Row
    try:
        return conn.execute("SELECT * FROM messages ORDER BY id").fetchall()
    finally:
        conn.close()


def test_index_is_served_with_csp_and_no_cache(site_client):
    res = site_client.get("/")
    assert res.status_code == 200
    assert "portfolyo" in res.text
    assert "frame-ancestors 'self'" in res.headers["content-security-policy"]
    assert res.headers["permissions-policy"] == "camera=(), microphone=(), geolocation=(), payment=()"
    assert res.headers["cross-origin-opener-policy"] == "same-origin"
    assert res.headers["cache-control"] == "no-cache"


def test_csp_frame_src_allows_only_listed_project_sites(site_client):
    csp = site_client.get("/").headers["content-security-policy"]
    frame_src = next(d for d in csp.split("; ") if d.startswith("frame-src "))
    assert frame_src.split()[1:] == [
        "'self'",
        "https://agent.rorcun.com",
        "https://solovix.rorcun.com",
        "https://polling.rorcun.com",
        "https://kitap.rorcun.com",
        "https://www.kitappla.com",
    ]


def test_index_304_not_modified_still_sends_csp_and_no_cache(site_client):
    first = site_client.get("/")
    assert first.status_code == 200
    etag = first.headers["etag"]

    revalidated = site_client.get("/", headers={"If-None-Match": etag})
    assert revalidated.status_code == 304
    assert revalidated.headers["content-security-policy"] == first.headers["content-security-policy"]
    assert revalidated.headers["cache-control"] == "no-cache"


def test_unhandled_exception_returns_500_without_leak(settings, monkeypatch):
    from fastapi.testclient import TestClient
    from app import public
    client = TestClient(public.create_app(settings), raise_server_exceptions=False)
    def boom(*args, **kwargs):
        raise RuntimeError("database crashed unexpectedly")
    monkeypatch.setattr("app.db.connect", boom)
    res = client.get("/api/health")
    assert res.status_code == 500
    assert res.json() == {"error": "internal_server_error"}


def test_hashed_assets_are_cached_forever(site_client):
    res = site_client.get("/assets/index-abc123.js")
    assert res.status_code == 200
    assert res.headers["cache-control"] == "public, max-age=31536000, immutable"


def test_unknown_path_returns_404_page(site_client):
    res = site_client.get("/boyle-bir-sayfa-yok")
    assert res.status_code == 404
    assert "bulunamadi" in res.text


def test_health(site_client):
    res = site_client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}
    assert res.headers["cache-control"] == "no-store"


def test_message_is_stored(site_client, settings):
    res = send_message(site_client, name="  Mehmet   Kaya ", message="Selam!\r\nProje için yazıyorum.")
    assert res.status_code == 201
    assert res.json() == {"ok": True}

    rows = _messages(settings)
    assert len(rows) == 1
    assert rows[0]["name"] == "Mehmet Kaya"
    assert rows[0]["body"] == "Selam!\nProje için yazıyorum."
    assert rows[0]["is_read"] == 0
    assert rows[0]["ip_hash"] and "10.0.0." not in rows[0]["ip_hash"]


def test_validation_reports_fields(site_client, settings):
    res = send_message(site_client, email="gecersiz", message="kısa")
    assert res.status_code == 422
    assert res.json() == {"error": "validation", "fields": ["email", "message"]}
    assert _messages(settings) == []


def test_missing_fields_are_rejected(site_client):
    res = site_client.post("/api/messages", json={"name": "Ali"})
    assert res.status_code == 422
    assert set(res.json()["fields"]) >= {"email", "message"}


def test_honeypot_looks_successful_but_stores_nothing(site_client, settings):
    res = send_message(site_client, website="http://spam.example")
    assert res.status_code == 201
    assert _messages(settings) == []


def test_too_fast_submission_stores_nothing(site_client, settings):
    res = send_message(site_client, elapsed_ms=300)
    assert res.status_code == 201
    assert _messages(settings) == []


def test_duplicate_within_ten_minutes_is_stored_once(site_client, settings):
    body = "Aynı mesajı iki kez gönderiyorum, çift tıklama."
    assert send_message(site_client, message=body).status_code == 201
    assert send_message(site_client, message=body).status_code == 201
    assert len(_messages(settings)) == 1


def test_duplicate_messages_still_consume_rate_limit(site_client, settings):
    def post_dup():
        return site_client.post(
            "/api/messages",
            json={"name": "Deneme", "email": "d@example.com", "message": "Aynı metin.", "elapsed_ms": 5000},
            headers={"X-Real-IP": "198.51.100.55"},
        )

    assert post_dup().status_code == 201
    assert post_dup().status_code == 201
    assert post_dup().status_code == 201
    limited = post_dup()
    assert limited.status_code == 429
    assert limited.json() == {"error": "rate_limited"}


def test_rate_limit_per_client_ip(site_client, settings):
    def post(i, ip):
        return site_client.post(
            "/api/messages",
            json={"name": "Deneme", "email": "d@example.com", "message": f"Mesaj numarası {i} burada.",
                  "elapsed_ms": 5000},
            headers={"X-Real-IP": ip},
        )

    assert [post(i, "203.0.113.7").status_code for i in range(3)] == [201, 201, 201]
    limited = post(3, "203.0.113.7")
    assert limited.status_code == 429
    assert limited.json() == {"error": "rate_limited"}
    assert limited.headers["retry-after"] == "600"
    # Başka bir istemci etkilenmez.
    assert post(4, "198.51.100.9").status_code == 201
    assert len(_messages(settings)) == 4


def test_oversized_body_is_rejected(site_client):
    res = site_client.post(
        "/api/messages",
        content=b'{"message": "' + b"a" * 20000 + b'"}',
        headers={"content-type": "application/json"},
    )
    assert res.status_code == 413


def test_control_and_bidi_characters_are_removed(site_client, settings):
    res = send_message(
        site_client,
        name="Ali\N{RIGHT-TO-LEFT OVERRIDE}Veli\x00",
        message="Merhaba\N{LEFT-TO-RIGHT ISOLATE} dünya, nasılsın?\x07",
    )
    assert res.status_code == 201
    row = _messages(settings)[0]
    assert row["name"] == "AliVeli"
    assert row["body"] == "Merhaba dünya, nasılsın?"


def test_cv_inline_view(site_client):
    res = site_client.get("/cv/tr")
    assert res.status_code == 200
    assert res.headers["content-type"] == "application/pdf"
    assert res.headers["content-disposition"].startswith("inline;")
    assert "Rusen_Orcun_Kocer_CV_TR.pdf" in res.headers["content-disposition"]
    assert res.headers["x-robots-tag"] == "noindex"
    assert res.content == b"%PDF-1.4 tr"


def test_cv_download_is_attachment(site_client):
    res = site_client.get("/cv/en/download")
    assert res.status_code == 200
    assert res.headers["content-disposition"].startswith("attachment;")
    assert "Rusen_Orcun_Kocer_CV_EN.pdf" in res.headers["content-disposition"]


def test_cv_head_request(site_client):
    assert site_client.head("/cv/tr").status_code == 200


def test_cv_unknown_language_and_traversal(site_client):
    assert site_client.get("/cv/de").status_code == 404
    assert site_client.get("/cv/..%2F..%2Fetc%2Fpasswd").status_code == 404


def test_scoreboard_get_and_post(site_client):
    # GET scoreboard
    res = site_client.get("/api/scoreboard")
    assert res.status_code == 200
    data = res.json()
    assert data["ok"] is True
    assert isinstance(data["scores"], list)

    # POST new score
    res_post = site_client.post(
        "/api/scoreboard",
        json={"name": "PacHero", "time_seconds": 35.5, "player_id": "p_test_123"},
    )
    assert res_post.status_code == 200
    res_data = res_post.json()
    assert res_data["ok"] is True
    assert res_data["player_id"] == "p_test_123"
    assert res_data["name"] == "PacHero"
    assert res_data["best_time"] == 35.5
    assert res_data["rank"] == 1  # 35.5s is faster than seed 38.65s

    # Check cookies set
    assert "pacman_player_id" in res_post.cookies
    assert "pacman_player_name" in res_post.cookies

    # POST again with same name / player_id but slower time -> preserves best time
    res_slower = site_client.post(
        "/api/scoreboard",
        json={"name": "PacHero", "time_seconds": 45.0, "player_id": "p_test_123"},
    )
    assert res_slower.status_code == 200
    slower_data = res_slower.json()
    assert slower_data["best_time"] == 35.5  # Keeps 35.5, not 45.0
    assert slower_data["is_improved"] is False

    # POST with faster time -> updates best time
    res_faster = site_client.post(
        "/api/scoreboard",
        json={"name": "PacHero", "time_seconds": 29.8, "player_id": "p_test_123"},
    )
    assert res_faster.status_code == 200
    faster_data = res_faster.json()
    assert faster_data["best_time"] == 29.8
    assert faster_data["is_improved"] is True
    assert faster_data["rank"] == 1

    # Verify no duplicate entries for the same player
    res_list = site_client.get("/api/scoreboard").json()["scores"]
    matching = [s for s in res_list if s["name"] == "PacHero"]
    assert len(matching) == 1

