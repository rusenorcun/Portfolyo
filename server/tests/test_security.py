import io
import sqlite3

from app import cli, db, security
from app.public import clean_text


def test_password_hash_roundtrip():
    stored = security.hash_password("çok-gizli-parola")
    assert stored.startswith("scrypt:")
    assert "$" not in stored
    assert security.verify_password("çok-gizli-parola", stored)
    assert not security.verify_password("cok-gizli-parola", stored)


def test_password_hashes_are_salted():
    assert security.hash_password("ayni-parola-123") != security.hash_password("ayni-parola-123")


def test_malformed_hash_never_verifies():
    for bad in ["", "düz-metin", "scrypt:1:2", "bcrypt:32768:8:1:abc:def", "scrypt:x:8:1:abc:def"]:
        assert not security.verify_password("parola", bad)


def test_ip_hash_is_stable_and_salted():
    assert security.hash_ip("a", "1.2.3.4") == security.hash_ip("a", "1.2.3.4")
    assert security.hash_ip("a", "1.2.3.4") != security.hash_ip("b", "1.2.3.4")


def test_client_ip_validates_format():
    class DummyClient:
        def __init__(self, host):
            self.host = host

    class DummyRequest:
        def __init__(self, x_real_ip=None, host="127.0.0.1"):
            self.headers = {"x-real-ip": x_real_ip} if x_real_ip is not None else {}
            self.client = DummyClient(host) if host is not None else None

    # Geçerli IPv4 ve IPv6
    assert security.client_ip(DummyRequest(x_real_ip="192.168.1.1")) == "192.168.1.1"
    assert security.client_ip(DummyRequest(x_real_ip="2001:db8::1")) == "2001:db8::1"

    # Geçersiz veya enjeksiyon amaçlı IP'lerde client.host'a düşüş
    assert security.client_ip(DummyRequest(x_real_ip="gecersiz-ip", host="10.0.0.1")) == "10.0.0.1"
    assert security.client_ip(DummyRequest(x_real_ip="1.2.3.4.5", host="10.0.0.1")) == "10.0.0.1"
    assert security.client_ip(DummyRequest(x_real_ip="<script>alert(1)</script>", host="10.0.0.1")) == "10.0.0.1"
    assert security.client_ip(DummyRequest(x_real_ip="", host="10.0.0.1")) == "10.0.0.1"
    assert security.client_ip(DummyRequest(x_real_ip=None, host=None)) == "unknown"


def _conn(tmp_path) -> sqlite3.Connection:
    path = tmp_path / "t.sqlite3"
    db.init_db(path)
    return db.connect(path)


def test_consume_enforces_limit_and_window(tmp_path):
    conn = _conn(tmp_path)
    rules = [("k", 2, 60)]
    assert security.consume(conn, rules, now=1000)
    assert security.consume(conn, rules, now=1001)
    assert not security.consume(conn, rules, now=1002)
    # Pencere dolunca eski olaylar düşer.
    assert security.consume(conn, rules, now=1062)


def test_consume_requires_every_rule(tmp_path):
    conn = _conn(tmp_path)
    rules = [("kisa", 10, 60), ("uzun", 1, 3600)]
    assert security.consume(conn, rules, now=0)
    # 30. saniye: kısa kova (60 sn) hâlâ açık, uzun kova (1/saat) dolu.
    assert not security.consume(conn, rules, now=30)
    # Reddedilen deneme kısa kovaya da yazılmaz.
    (count,) = conn.execute("SELECT COUNT(*) FROM rate_events WHERE bucket='kisa'").fetchone()
    assert count == 1


def test_check_does_not_record(tmp_path):
    conn = _conn(tmp_path)
    rules = [("giris", 1, 60)]
    assert security.check(conn, rules, now=0)
    assert security.check(conn, rules, now=1)
    security.record(conn, rules, now=2)
    assert not security.check(conn, rules, now=3)


def test_clean_text_single_and_multiline():
    assert clean_text("  Ali \t  Veli\n", multiline=False) == "Ali Veli"
    assert clean_text("a\r\n\r\n\r\n\r\n\r\nb  \n", multiline=True) == "a\n\n\nb"
    rlo, zwsp = "\N{RIGHT-TO-LEFT OVERRIDE}", "\N{ZERO WIDTH SPACE}"
    # Yön değiştirici atılır; biçim karakterleri (emoji birleştiriciler vb.) kalır.
    assert clean_text(f"x{rlo}y{zwsp}z", multiline=False) == f"xy{zwsp}z"


def test_cli_hash_password_from_stdin(monkeypatch, capsys):
    monkeypatch.setattr("sys.stdin", io.StringIO("uzun-ve-guclu-parola\n"))
    assert cli.main(["hash-password", "--stdin"]) == 0
    stored = capsys.readouterr().out.strip()
    assert security.verify_password("uzun-ve-guclu-parola", stored)


def test_cli_rejects_short_password(monkeypatch, capsys):
    monkeypatch.setattr("sys.stdin", io.StringIO("kisa\n"))
    assert cli.main(["hash-password", "--stdin"]) == 1
    assert "en az" in capsys.readouterr().err
