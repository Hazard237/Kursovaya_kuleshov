"""Idempotent fictional demonstration dataset (all records marked as training)."""

from __future__ import annotations

import calendar
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

from .db import get_db
from .warranty import add_months

CATEGORIES = [
    ("Электроника и гаджеты", "Смартфоны, планшеты и носимые устройства (учебный раздел)."),
    ("Бытовая техника", "Приборы для дома и уборки (учебный раздел)."),
    ("Аудиотехника", "Наушники, колонки и звуковое оборудование (учебный раздел)."),
    ("Компьютерная техника", "Ноутбуки, мониторы и периферия (учебный раздел)."),
    ("Умный дом", "Датчики, освещение и устройства автоматизации (учебный раздел)."),
    ("Инструменты и оборудование", "Электроинструмент и оснастка (учебный раздел)."),
    ("Техника для кухни", "Приборы для приготовления пищи и напитков (учебный раздел)."),
]

# (category index, name, fictional manufacturer, model)
PRODUCTS = [
    (0, "Учебный смартфон «Вектор S7»", "Вектор Тех", "VS-7/128"),
    (0, "Учебный планшет «Орион Tab 11»", "Орион Лаб", "OT-11"),
    (1, "Учебный робот-пылесос «Чистоград R30»", "Чистоград", "R30"),
    (1, "Учебная стиральная машина «Волна 8»", "Белый берег", "WB-800"),
    (2, "Учебные наушники «Аккорд Air»", "Аккорд Аудио", "AA-2"),
    (2, "Учебная колонка «Аккорд Go»", "Аккорд Аудио", "AG-1"),
    (3, "Учебный ноутбук «Орион Book 14»", "Орион Лаб", "OB-14"),
    (3, "Учебный монитор «Вектор View 27»", "Вектор Тех", "VV-27"),
    (4, "Учебная умная лампа «Люмен Halo»", "Люмен Смарт", "LH-1"),
    (4, "Учебный датчик протечки «ГидроЛаб AS-2»", "ГидроЛаб", "AS-2"),
    (5, "Учебный шуруповёрт «Мастер М18»", "Мастерская 18", "M18"),
    (6, "Учебная мультиварка «Кухня Про 5»", "Кухня Про", "KP-500"),
    (6, "Учебная кофемашина «Бариста Mini»", "Кофемастер", "BM-01"),
]

SELLER_TECH = "Учебный салон «Техностарт»"
SELLER_HOME = "Учебный маркет «Дом уюта»"
SELLER_AUDIO = "Учебный салон «АудиоЛайн»"
SELLER_TOOLS = "Учебный магазин «Мастер»"
SELLER_KITCHEN = "Учебный гипермаркет «Кухня+»"
SELLER_ONLINE = "Учебный интернет-магазин «Орион»"

# 15 imaginary instances. "offset" is the warranty end relative to the seeding date:
# 6 active (> 30 days), 4 expiring (0..30 days), 5 expired (< 0 days).
# (product index, warranty months, end offset days, price in RUB or None, seller, serial, receipt, note)
INSTANCES = [
    (0, 24, 45, "89990.00", SELLER_TECH, "DEMO-VS7-0001", "УЧ-000101", "Учебный пример: подарок к юбилею."),
    (6, 24, 90, "124990.00", SELLER_ONLINE, "DEMO-OB14-0001", "УЧ-000602", None),
    (2, 12, 120, "34990.50", SELLER_HOME, "DEMO-R30-0001", "УЧ-000204", None),
    (4, 12, 180, "12990.00", SELLER_AUDIO, None, "УЧ-000307", None),
    (10, 24, 240, "15900.00", SELLER_TOOLS, "DEMO-M18-0001", "УЧ-000410", None),
    (12, 24, 400, "74990.00", SELLER_KITCHEN, "DEMO-BM01-0001", "УЧ-000511", None),
    (3, 36, 0, "59990.00", SELLER_HOME, "DEMO-WB800-0001", "УЧ-000215", "Учебный пример: гарантия истекает сегодня."),
    (7, 24, 4, "31990.00", SELLER_TECH, "DEMO-VV27-0001", "УЧ-000118", None),
    (8, 12, 13, "4990.00", SELLER_TECH, "DEMO-LH1-0001", "УЧ-000126", None),
    (11, 12, 28, None, SELLER_KITCHEN, "DEMO-KP500-0001", "УЧ-000523", "Учебный пример: стоимость покупки не указана."),
    (1, 12, -3, "52990.00", SELLER_TECH, "DEMO-OT11-0001", "УЧ-000132", None),
    (5, 12, -21, "8990.00", SELLER_AUDIO, "DEMO-AG1-0001", "УЧ-000319", None),
    (9, 12, -75, "3490.00", SELLER_HOME, "DEMO-AS2-0001", "УЧ-000233", None),
    (0, 12, -140, None, SELLER_ONLINE, "DEMO-VS7-0002", None, "Учебный пример: второй экземпляр модели, стоимость неизвестна."),
    (6, 12, -300, "84990.00", SELLER_ONLINE, "DEMO-OB14-0002", "УЧ-000618", None),
]

# (instance index, days before today, status, problem, result)
APPEALS = [
    (0, 1, "new", "Учебный пример: после обновления системы перестал работать модуль NFC.", None),
    (1, 5, "in_review", "Учебный пример: нестабильно работает клавиатура, некоторые клавиши срабатывают повторно.", None),
    (2, 14, "satisfied", "Учебный пример: робот-пылесос перестал возвращаться на зарядную станцию.", "Учебный пример: неисправность подтверждена, выполнена замена аккумулятора."),
    (11, 32, "rejected", "Учебный пример: хрипит динамик на высокой громкости.", "Учебный пример: обнаружены следы механических повреждений, гарантийный случай не подтверждён."),
    (0, 40, "satisfied", "Учебный пример: аккумулятор не заряжался до 100 %.", "Учебный пример: заменён аккумулятор по гарантии."),
]

DEMO_MARKER = "demo_seeded_v1"


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def _to_cents(value: str | None) -> int | None:
    if value is None:
        return None
    return int(Decimal(value) * 100)


def _counts(db) -> dict:
    return {
        "categories": db.execute("SELECT COUNT(*) FROM categories").fetchone()[0],
        "products": db.execute("SELECT COUNT(*) FROM products").fetchone()[0],
        "instances": db.execute("SELECT COUNT(*) FROM instances").fetchone()[0],
        "appeals": db.execute("SELECT COUNT(*) FROM appeals").fetchone()[0],
    }


def find_purchase_date(end_date: date, months: int) -> date:
    """Find a purchase date whose clamped calendar-month warranty ends on end_date."""
    month_index = end_date.year * 12 + (end_date.month - 1) - months
    year, zero_based_month = divmod(month_index, 12)
    month = zero_based_month + 1
    approximate = date(year, month, min(end_date.day, calendar.monthrange(year, month)[1]))
    for delta in range(0, 70):
        for candidate in (approximate + timedelta(days=delta), approximate - timedelta(days=delta)):
            try:
                if add_months(candidate, months) == end_date:
                    return candidate
            except ValueError:
                continue
    raise ValueError(f"Cannot find purchase date for {end_date} and {months} months")


def seed_demo(today: date | None = None) -> dict:
    today = today or date.today()
    db = get_db()
    db.row_factory = __import__("sqlite3").Row

    already = db.execute("SELECT value FROM meta WHERE key = ?", (DEMO_MARKER,)).fetchone()
    if already:
        return {"seeded": False, "reason": "already_seeded", "counts": _counts(db), "as_of": today.isoformat()}

    existing_counts = _counts(db)
    if any(existing_counts.values()):
        return {
            "seeded": False,
            "reason": "database_not_empty",
            "counts": existing_counts,
            "as_of": today.isoformat(),
        }

    now = _now()
    try:
        db.execute("BEGIN IMMEDIATE")
        category_ids = []
        for name, description in CATEGORIES:
            cursor = db.execute(
                "INSERT INTO categories (name, description, is_demo, created_at, updated_at) VALUES (?, ?, 1, ?, ?)",
                (name, description, now, now),
            )
            category_ids.append(cursor.lastrowid)

        product_ids = []
        for category_index, name, manufacturer, model in PRODUCTS:
            cursor = db.execute(
                """
                INSERT INTO products
                    (category_id, name, manufacturer, model, is_archived, is_demo, created_at, updated_at)
                VALUES (?, ?, ?, ?, 0, 1, ?, ?)
                """,
                (category_ids[category_index], name, manufacturer, model, now, now),
            )
            product_ids.append(cursor.lastrowid)

        instance_ids = []
        for product_index, months, offset, price, seller, serial, receipt, note in INSTANCES:
            end_date = today + timedelta(days=offset)
            purchase_date = find_purchase_date(end_date, months)
            if purchase_date > today:
                raise ValueError("Seeded purchase date must not be in the future")
            if add_months(purchase_date, months) != end_date:
                raise ValueError("Seeded warranty end does not match the calendar rule")
            cursor = db.execute(
                """
                INSERT INTO instances
                    (product_id, purchase_date, warranty_months, seller, serial_number,
                     purchase_price_cents, receipt_number, note, is_demo, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
                """,
                (
                    product_ids[product_index],
                    purchase_date.isoformat(),
                    months,
                    seller,
                    serial,
                    _to_cents(price),
                    receipt,
                    note,
                    now,
                    now,
                ),
            )
            instance_ids.append(cursor.lastrowid)

        for instance_index, days_ago, status, problem, result in APPEALS:
            db.execute(
                """
                INSERT INTO appeals
                    (instance_id, appeal_date, problem_description, status, result, is_demo, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, 1, ?, ?)
                """,
                (
                    instance_ids[instance_index],
                    (today - timedelta(days=days_ago)).isoformat(),
                    problem,
                    status,
                    result,
                    now,
                    now,
                ),
            )

        db.execute("INSERT INTO meta (key, value) VALUES (?, ?)", (DEMO_MARKER, now))
        db.execute("INSERT INTO meta (key, value) VALUES (?, ?)", ("demo_reference_date", today.isoformat()))
        db.commit()
    except Exception:
        db.rollback()
        raise
    return {"seeded": True, "reason": "seeded", "counts": _counts(db), "as_of": today.isoformat()}
