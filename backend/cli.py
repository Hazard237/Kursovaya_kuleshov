"""Command line utilities: ``python -m backend.cli init-db`` and ``seed-demo``."""

from __future__ import annotations

import argparse
import sys
from datetime import date

from . import create_app
from .db import init_db
from .seed import seed_demo


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="python -m backend.cli",
        description="Служебные команды приложения «ГарантКонтроль».",
    )
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("init-db", help="Создать таблицы SQLite, если их ещё нет.")
    sub.add_parser(
        "seed-demo",
        help="Однократно загрузить 15 учебных экземпляров. Повторный запуск безопасен.",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    app = create_app()
    with app.app_context():
        if args.command == "init-db":
            init_db()
            print(f"База данных готова: {app.config['DATABASE']}")
            return 0
        if args.command == "seed-demo":
            result = seed_demo(date.today())
            if result["seeded"]:
                counts = result["counts"]
                print(
                    "Учебные данные загружены: "
                    f"категорий — {counts['categories']}, товаров — {counts['products']}, "
                    f"экземпляров — {counts['instances']}, обращений — {counts['appeals']}."
                )
                return 0
            if result["reason"] == "already_seeded":
                counts = result["counts"]
                print(
                    "Учебный набор уже загружен ранее — повторная загрузка не требуется. "
                    f"Сейчас в базе: экземпляров — {counts['instances']}, обращений — {counts['appeals']}."
                )
                return 0
            print(
                "Загрузка демонстрационных данных отменена: база уже содержит рабочие данные. "
                "Команда не смешивает учебный набор с существующими записями и ничего не удаляет.",
                file=sys.stderr,
            )
            return 1
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
