"""Yönetim komutları.

Gelen kutusu parolasının özetini üretmek için:

    docker compose run --rm inbox python -m app.cli hash-password

Çıkan satırı .env dosyasındaki INBOX_PASSWORD_HASH değerine yazıp
`docker compose up -d` ile konteynerleri yeniden başlatın.
"""
from __future__ import annotations

import argparse
import getpass
import sys

from .security import hash_password

MIN_LENGTH = 12


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    sub = parser.add_subparsers(dest="command", required=True)
    hp = sub.add_parser("hash-password", help="gelen kutusu parolası için scrypt özeti üretir")
    hp.add_argument("--stdin", action="store_true", help="parolayı standart girdiden oku")
    args = parser.parse_args(argv)

    if args.command == "hash-password":
        if args.stdin:
            password = sys.stdin.readline().rstrip("\r\n")
        else:
            password = getpass.getpass("Yeni parola: ")
            if getpass.getpass("Parola (tekrar): ") != password:
                print("Parolalar eşleşmiyor.", file=sys.stderr)
                return 1
        if len(password) < MIN_LENGTH:
            print(f"Parola en az {MIN_LENGTH} karakter olmalı.", file=sys.stderr)
            return 1
        print(hash_password(password))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
