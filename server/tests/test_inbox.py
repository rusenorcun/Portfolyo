import sqlite3
import time

from fastapi.testclient import TestClient

from app import inbox
from conftest import CSRF, TEST_PASSWORD, send_message


def test_index_page_is_noindex_and_strict(inbox_client):
    res = inbox_client.get("/")
    assert res.status_code == 200
    assert "text/html" in res.headers["content-type"]
    assert res.headers["x-robots-tag"] == "noindex, nofollow"
    assert "frame-ancestors 'none'" in res.headers["content-security-policy"]
    assert res.headers["permissions-policy"] == "camera=(), microphone=(), geolocation=(), payment=()"
    assert res.headers["cross-origin-opener-policy"] == "same-origin"
    assert res.headers["cache-control"] == "no-store"
    assert inbox_client.get("/static/inbox.js").status_code == 200


def test_inbox_unhandled_exception_returns_500_without_leak(settings, monkeypatch):
    client = TestClient(inbox.create_app(settings), raise_server_exceptions=False)
    def boom(*args, **kwargs):
        raise RuntimeError("inbox database crashed unexpectedly")
    monkeypatch.setattr("app.db.connect", boom)
    res = client.get("/api/health")
    assert res.status_code == 500
    assert res.json() == {"error": "internal_server_error"}


def test_api_requires_session(inbox_client):
    assert inbox_client.get("/api/messages").status_code == 401
    assert inbox_client.get("/api/messages/1").status_code == 401
    assert inbox_client.patch("/api/messages/1", json={"is_read": True}, headers=CSRF).status_code == 401
    assert inbox_client.delete("/api/messages/1", headers=CSRF).status_code == 401
    assert inbox_client.get("/api/session").json() == {"authenticated": False, "configured": True}


def test_mutations_require_csrf_header(inbox_client):
    res = inbox_client.post("/api/login", json={"password": TEST_PASSWORD})
    assert res.status_code == 403
    assert res.json() == {"error": "csrf"}


def test_cross_origin_requests_are_rejected(inbox_client):
    res = inbox_client.post(
        "/api/login", json={"password": TEST_PASSWORD},
        headers={**CSRF, "Origin": "https://evil.example"},
    )
    assert res.status_code == 403


def test_same_origin_request_is_accepted(inbox_client):
    res = inbox_client.post(
        "/api/login", json={"password": TEST_PASSWORD},
        headers={**CSRF, "Origin": "http://testserver"},
    )
    assert res.status_code == 200


def test_origin_with_standard_port_matches_host(inbox_client):
    res = inbox_client.post(
        "/api/login", json={"password": TEST_PASSWORD},
        headers={**CSRF, "Origin": "https://msg.rorcun.com", "Host": "msg.rorcun.com:443"},
    )
    assert res.status_code == 200


def test_invalid_session_cookie_does_not_mutate_db(inbox_client, settings):
    conn = sqlite3.connect(settings.db_path)
    try:
        count_before = conn.execute("SELECT COUNT(*) FROM sessions").fetchone()[0]
    finally:
        conn.close()

    res = inbox_client.get("/api/messages", cookies={"inbox_session": "bogus-random-token"})
    assert res.status_code == 401

    conn = sqlite3.connect(settings.db_path)
    try:
        count_after = conn.execute("SELECT COUNT(*) FROM sessions").fetchone()[0]
    finally:
        conn.close()
    assert count_before == count_after


def test_wrong_password_then_lockout(inbox_client):
    for _ in range(5):
        res = inbox_client.post("/api/login", json={"password": "yanlis-parola"}, headers=CSRF)
        assert res.status_code == 401
        assert res.json() == {"error": "invalid_credentials"}
    locked = inbox_client.post("/api/login", json={"password": TEST_PASSWORD}, headers=CSRF)
    assert locked.status_code == 429


def test_successful_logins_do_not_count_towards_lockout(inbox_client):
    for _ in range(7):
        res = inbox_client.post("/api/login", json={"password": TEST_PASSWORD}, headers=CSRF)
        assert res.status_code == 200


def test_login_sets_hardened_cookie(inbox_client):
    res = inbox_client.post("/api/login", json={"password": TEST_PASSWORD}, headers=CSRF)
    assert res.status_code == 200
    cookie = res.headers["set-cookie"].lower()
    assert "inbox_session=" in cookie
    assert "httponly" in cookie
    assert "samesite=strict" in cookie
    assert "max-age=43200" in cookie
    assert inbox_client.get("/api/session").json()["authenticated"] is True


def test_secure_cookie_flag_follows_settings(settings):
    from dataclasses import replace

    with TestClient(inbox.create_app(replace(settings, cookie_secure=True))) as client:
        res = client.post("/api/login", json={"password": TEST_PASSWORD}, headers=CSRF)
        assert "secure" in res.headers["set-cookie"].lower()


def test_list_views_counts_and_updates(site_client, logged_in):
    for i in range(3):
        assert send_message(site_client, name=f"Kişi {i}", message=f"Mesaj gövdesi numara {i}").status_code == 201

    data = logged_in.get("/api/messages").json()
    assert data["total"] == 3
    assert data["counts"] == {"inbox": 3, "unread": 3, "starred": 0, "archived": 0}
    newest, middle, oldest = data["items"]
    assert newest["name"] == "Kişi 2"
    assert "body" not in newest and newest["preview"].startswith("Mesaj gövdesi")

    res = logged_in.patch(f"/api/messages/{newest['id']}", json={"is_read": True}, headers=CSRF)
    assert res.status_code == 200
    assert res.json()["item"]["is_read"] is True
    logged_in.patch(f"/api/messages/{middle['id']}", json={"is_starred": True}, headers=CSRF)
    res = logged_in.patch(f"/api/messages/{oldest['id']}", json={"archived": True}, headers=CSRF)
    assert res.json()["counts"] == {"inbox": 2, "unread": 1, "starred": 1, "archived": 1}

    assert [m["id"] for m in logged_in.get("/api/messages?view=unread").json()["items"]] == [middle["id"]]
    assert [m["id"] for m in logged_in.get("/api/messages?view=starred").json()["items"]] == [middle["id"]]
    assert [m["id"] for m in logged_in.get("/api/messages?view=archived").json()["items"]] == [oldest["id"]]

    logged_in.patch(f"/api/messages/{oldest['id']}", json={"archived": False}, headers=CSRF)
    assert logged_in.get("/api/messages").json()["total"] == 3


def test_search_escapes_wildcards(site_client, logged_in):
    send_message(site_client, name="Zeynep", email="zeynep@firma.com", message="Staj başvurusu hakkında")
    send_message(site_client, name="Can", email="can@example.com", message="Yüzde 100_ garanti mesajı")

    assert [m["name"] for m in logged_in.get("/api/messages", params={"q": "staj"}).json()["items"]] == ["Zeynep"]
    assert [m["name"] for m in logged_in.get("/api/messages", params={"q": "firma.com"}).json()["items"]] == ["Zeynep"]
    assert logged_in.get("/api/messages", params={"q": "%"}).json()["total"] == 0
    assert [m["name"] for m in logged_in.get("/api/messages", params={"q": "100_"}).json()["items"]] == ["Can"]


def test_get_message_detail_and_missing(site_client, logged_in):
    send_message(site_client, message="Satır bir\nSatır iki burada")
    item = logged_in.get("/api/messages").json()["items"][0]
    detail = logged_in.get(f"/api/messages/{item['id']}").json()
    assert detail["body"] == "Satır bir\nSatır iki burada"
    assert logged_in.get("/api/messages/9999").status_code == 404
    assert logged_in.patch("/api/messages/9999", json={"is_read": True}, headers=CSRF).status_code == 404


def test_delete_message(site_client, logged_in):
    send_message(site_client)
    item = logged_in.get("/api/messages").json()["items"][0]
    res = logged_in.delete(f"/api/messages/{item['id']}", headers=CSRF)
    assert res.status_code == 200
    assert res.json()["counts"]["inbox"] == 0
    assert logged_in.get(f"/api/messages/{item['id']}").status_code == 404


def test_logout_invalidates_session(logged_in):
    token = logged_in.cookies.get("inbox_session")
    assert logged_in.post("/api/logout", headers=CSRF).status_code == 204
    # Çerez tarayıcıda kalmış olsa bile sunucu tarafında geçersizdir.
    logged_in.cookies.set("inbox_session", token)
    assert logged_in.get("/api/messages").status_code == 401


def test_expired_session_is_rejected(logged_in, settings):
    conn = sqlite3.connect(settings.db_path)
    conn.execute("UPDATE sessions SET expires_at = ?", (time.time() - 1,))
    conn.commit()
    conn.close()
    assert logged_in.get("/api/messages").status_code == 401


def test_forged_cookie_is_rejected(inbox_client):
    inbox_client.cookies.set("inbox_session", "uydurma-belirtec")
    assert inbox_client.get("/api/messages").status_code == 401


def test_login_disabled_without_password_hash(settings):
    from dataclasses import replace

    with TestClient(inbox.create_app(replace(settings, inbox_password_hash=""))) as client:
        assert client.get("/api/session").json() == {"authenticated": False, "configured": False}
        res = client.post("/api/login", json={"password": "herhangi-bir-sey"}, headers=CSRF)
        assert res.status_code == 503
