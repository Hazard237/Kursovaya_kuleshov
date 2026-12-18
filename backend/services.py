"""Domain services: validation, persistence and analytics for warranties."""

from __future__ import annotations

import sqlite3
from datetime import date, datetime, timezone
from decimal import Decimal, ROUND_HALF_UP

from flask import current_app

from .db import get_db
from .errors import ApiError
from .validators import Check
from .warranty import (
    STATUS_ACTIVE,
    STATUS_EXPIRED,
    STATUS_EXPIRING,
    STATUS_LABELS,
    STATUS_ORDER,
    calculate_warranty,
)

APPEAL_STATUS_LABELS = {
    "new": "Новое",
    "in_review": "На рассмотрении",
    "satisfied": "Удовлетворено",
    "rejected": "Отклонено",
}
OPEN_APPEAL_STATUSES = ("new", "in_review")

INSTANCE_SELECT = """
    SELECT i.*,
           p.name AS product_name,
           p.manufacturer AS manufacturer,
           p.model AS model,
           p.category_id AS category_id,
           p.is_archived AS product_is_archived,
           p.is_demo AS product_is_demo,
           c.name AS category_name,
           (SELECT COUNT(*) FROM appeals a WHERE a.instance_id = i.id) AS appeals_count,
           (SELECT COUNT(*) FROM appeals a WHERE a.instance_id = i.id
              AND a.status IN ('new', 'in_review')) AS open_appeals_count
    FROM instances i
    JOIN products p ON p.id = i.product_id
    JOIN categories c ON c.id = p.category_id
"""

APPEAL_SELECT = """
    SELECT a.*,
           i.product_id AS product_id,
           i.purchase_date AS purchase_date,
           i.warranty_months AS warranty_months,
           i.seller AS seller,
           i.serial_number AS serial_number,
           i.is_demo AS instance_is_demo,
           p.name AS product_name,
           p.manufacturer AS manufacturer,
           p.model AS model,
           p.category_id AS category_id,
           p.is_archived AS product_is_archived,
           p.is_demo AS product_is_demo,
           c.name AS category_name
    FROM appeals a
    JOIN instances i ON i.id = a.instance_id
    JOIN products p ON p.id = i.product_id
    JOIN categories c ON c.id = p.category_id
"""


def get_today() -> date:
    provider = current_app.config.get("TODAY_PROVIDER")
    return provider() if provider else date.today()


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def _price_to_string(cents: int | None) -> str | None:
    if cents is None:
        return None
    return f"{cents // 100}.{cents % 100:02d}"


def _percentage(count: int, total: int) -> float:
    if total == 0:
        return 0.0
    value = (Decimal(count) * Decimal(100) / Decimal(total)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return float(value)


def _pick(payload: dict, existing, key: str):
    """Take a field from the request, falling back to the stored row on update."""
    if key in payload:
        return payload[key]
    return None if existing is None else existing[key]


def _optional_positive_int(value, field: str, label: str) -> int | None:
    if value is None or (isinstance(value, str) and not value.strip()):
        return None
    try:
        if isinstance(value, bool):
            raise ValueError
        number = int(value)
        if str(number) != str(value).strip() and not isinstance(value, int):
            raise ValueError
        if number <= 0:
            raise ValueError
        return number
    except (TypeError, ValueError):
        raise ApiError(422, "validation_error", "Проверьте параметры запроса.", {field: f"Некорректное значение параметра «{label}»."})


def _optional_date_filter(value, field: str, label: str) -> str | None:
    if value is None or (isinstance(value, str) and not value.strip()):
        return None
    check = Check()
    parsed = check.iso_date(value, field, label)
    if check.errors:
        raise ApiError(422, "validation_error", "Проверьте параметры запроса.", check.errors)
    return parsed.isoformat()


# ---------------------------------------------------------------------------
# Categories
# ---------------------------------------------------------------------------


def _category_row(category_id: int):
    return get_db().execute(
        """
        SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS products_count
        FROM categories c WHERE c.id = ?
        """,
        (category_id,),
    ).fetchone()


def _category_name_taken(name: str, exclude_id: int | None = None) -> bool:
    """Unicode-aware uniqueness for Russian names (SQLite NOCASE covers ASCII only)."""
    rows = get_db().execute("SELECT id, name FROM categories").fetchall()
    folded = name.casefold()
    return any(row["name"].casefold() == folded and row["id"] != exclude_id for row in rows)


def _serialize_category(row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "description": row["description"],
        "is_demo": bool(row["is_demo"]),
        "products_count": row["products_count"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def list_categories() -> dict:
    rows = get_db().execute(
        """
        SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS products_count
        FROM categories c
        ORDER BY c.name COLLATE NOCASE, c.id
        """
    ).fetchall()
    items = [_serialize_category(row) for row in rows]
    return {"items": items, "total": len(items)}


def create_category(payload: dict) -> dict:
    check = Check()
    name = check.text(payload.get("name"), "name", "название категории", max_len=100)
    description = check.text(payload.get("description"), "description", "описание", required=False, max_len=1000)
    check.raise_if_errors()
    db = get_db()
    if _category_name_taken(name):
        raise ApiError(409, "duplicate_category", "Категория с таким названием уже существует.", {"name": "Такая категория уже есть в справочнике."})
    now = _utc_now()
    cursor = db.execute(
        "INSERT INTO categories (name, description, is_demo, created_at, updated_at) VALUES (?, ?, 0, ?, ?)",
        (name, description, now, now),
    )
    db.commit()
    return _serialize_category(_category_row(cursor.lastrowid))


def update_category(category_id: int, payload: dict) -> dict:
    db = get_db()
    existing = db.execute("SELECT * FROM categories WHERE id = ?", (category_id,)).fetchone()
    if not existing:
        raise ApiError(404, "category_not_found", "Категория не найдена.")
    check = Check()
    name = check.text(payload["name"] if "name" in payload else existing["name"], "name", "название категории", max_len=100)
    description = check.text(
        payload["description"] if "description" in payload else existing["description"],
        "description",
        "описание",
        required=False,
        max_len=1000,
    )
    check.raise_if_errors()
    if _category_name_taken(name, exclude_id=category_id):
        raise ApiError(409, "duplicate_category", "Категория с таким названием уже существует.", {"name": "Такая категория уже есть в справочнике."})
    db.execute(
        "UPDATE categories SET name = ?, description = ?, updated_at = ? WHERE id = ?",
        (name, description, _utc_now(), category_id),
    )
    db.commit()
    return _serialize_category(_category_row(category_id))


def delete_category(category_id: int) -> dict:
    db = get_db()
    row = _category_row(category_id)
    if not row:
        raise ApiError(404, "category_not_found", "Категория не найдена.")
    if row["products_count"] > 0:
        raise ApiError(
            409,
            "category_in_use",
            f"Нельзя удалить категорию: к ней привязано товаров — {row['products_count']}. Сначала перенесите товары в другую категорию.",
        )
    db.execute("DELETE FROM categories WHERE id = ?", (category_id,))
    db.commit()
    return {"deleted": True, "id": category_id}


# ---------------------------------------------------------------------------
# Products
# ---------------------------------------------------------------------------


def _product_row(product_id: int):
    return get_db().execute(
        """
        SELECT p.*, c.name AS category_name, COUNT(i.id) AS instances_count
        FROM products p
        JOIN categories c ON c.id = p.category_id
        LEFT JOIN instances i ON i.product_id = p.id
        WHERE p.id = ?
        GROUP BY p.id
        """,
        (product_id,),
    ).fetchone()


def _instance_status_counts_by_product(today: date) -> dict[int, dict[str, int]]:
    rows = get_db().execute("SELECT product_id, purchase_date, warranty_months FROM instances").fetchall()
    result: dict[int, dict[str, int]] = {}
    for row in rows:
        counts = result.setdefault(row["product_id"], {key: 0 for key in STATUS_ORDER})
        status = calculate_warranty(
            date.fromisoformat(row["purchase_date"]), row["warranty_months"], today
        )["status"]
        counts[status] += 1
    return result


def _serialize_product(row, status_counts: dict[str, int] | None = None) -> dict:
    return {
        "id": row["id"],
        "category_id": row["category_id"],
        "category_name": row["category_name"],
        "name": row["name"],
        "manufacturer": row["manufacturer"],
        "model": row["model"],
        "is_archived": bool(row["is_archived"]),
        "is_demo": bool(row["is_demo"]),
        "instances_count": row["instances_count"],
        "status_counts": status_counts or {key: 0 for key in STATUS_ORDER},
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def list_products(archived: str = "all", category_id=None, q=None) -> dict:
    if archived not in {"all", "active", "archived"}:
        raise ApiError(422, "validation_error", "Проверьте параметры запроса.", {"archived": "Допустимы значения all, active или archived."})
    category = _optional_positive_int(category_id, "category_id", "категория")
    where = []
    params: list = []
    if archived == "active":
        where.append("p.is_archived = 0")
    elif archived == "archived":
        where.append("p.is_archived = 1")
    if category is not None:
        where.append("p.category_id = ?")
        params.append(category)
    sql = """
        SELECT p.*, c.name AS category_name, COUNT(i.id) AS instances_count
        FROM products p
        JOIN categories c ON c.id = p.category_id
        LEFT JOIN instances i ON i.product_id = p.id
    """
    if where:
        sql += " WHERE " + " AND ".join(where)
    sql += " GROUP BY p.id ORDER BY p.is_archived ASC, p.name COLLATE NOCASE, p.id"
    rows = get_db().execute(sql, params).fetchall()
    counts_by_product = _instance_status_counts_by_product(get_today())
    items = [_serialize_product(row, counts_by_product.get(row["id"])) for row in rows]
    needle = q.strip().casefold() if isinstance(q, str) and q.strip() else None
    if needle:
        items = [
            item
            for item in items
            if any(needle in (item[key] or "").casefold() for key in ("name", "manufacturer", "model", "category_name"))
        ]
    return {"items": items, "total": len(items)}


def get_product(product_id: int) -> dict:
    row = _product_row(product_id)
    if not row:
        raise ApiError(404, "product_not_found", "Товар не найден.")
    counts = _instance_status_counts_by_product(get_today()).get(product_id)
    return _serialize_product(row, counts)


def get_product_detail(product_id: int) -> dict:
    product = get_product(product_id)
    product["instances"] = list_instances(product_id=product_id, sort="purchase_date_desc")["items"]
    return product


def _validated_product(payload: dict, existing=None) -> dict:
    check = Check()
    name = check.text(_pick(payload, existing, "name"), "name", "название товара", max_len=160)
    manufacturer = check.text(
        _pick(payload, existing, "manufacturer"),
        "manufacturer",
        "производитель",
        max_len=120,
    )
    model = check.text(_pick(payload, existing, "model"), "model", "модель", max_len=100)
    category_id = check.integer(
        _pick(payload, existing, "category_id"),
        "category_id",
        "категория",
        minimum=1,
    )
    check.raise_if_errors()
    category = get_db().execute("SELECT id FROM categories WHERE id = ?", (category_id,)).fetchone()
    if not category:
        raise ApiError(422, "validation_error", "Проверьте правильность заполнения полей.", {"category_id": "Выбранная категория не найдена."})
    return {"name": name, "manufacturer": manufacturer, "model": model, "category_id": category_id}


def create_product(payload: dict) -> dict:
    data = _validated_product(payload)
    db = get_db()
    now = _utc_now()
    cursor = db.execute(
        """
        INSERT INTO products (category_id, name, manufacturer, model, is_archived, is_demo, created_at, updated_at)
        VALUES (?, ?, ?, ?, 0, 0, ?, ?)
        """,
        (data["category_id"], data["name"], data["manufacturer"], data["model"], now, now),
    )
    db.commit()
    return get_product(cursor.lastrowid)


def update_product(product_id: int, payload: dict) -> dict:
    db = get_db()
    existing = db.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
    if not existing:
        raise ApiError(404, "product_not_found", "Товар не найден.")
    data = _validated_product(payload, existing)
    db.execute(
        """
        UPDATE products SET category_id = ?, name = ?, manufacturer = ?, model = ?, updated_at = ?
        WHERE id = ?
        """,
        (data["category_id"], data["name"], data["manufacturer"], data["model"], _utc_now(), product_id),
    )
    db.commit()
    return get_product(product_id)


def set_product_archived(product_id: int, archived: bool) -> dict:
    db = get_db()
    existing = db.execute("SELECT id FROM products WHERE id = ?", (product_id,)).fetchone()
    if not existing:
        raise ApiError(404, "product_not_found", "Товар не найден.")
    db.execute(
        "UPDATE products SET is_archived = ?, updated_at = ? WHERE id = ?",
        (1 if archived else 0, _utc_now(), product_id),
    )
    db.commit()
    return get_product(product_id)


def delete_product(product_id: int) -> dict:
    db = get_db()
    existing = _product_row(product_id)
    if not existing:
        raise ApiError(404, "product_not_found", "Товар не найден.")
    if existing["instances_count"] > 0:
        raise ApiError(
            409,
            "product_has_instances",
            f"Удаление запрещено: за товаром закреплено экземпляров — {existing['instances_count']}. Архивируйте товар, чтобы убрать его из активного каталога.",
        )
    db.execute("DELETE FROM products WHERE id = ?", (product_id,))
    db.commit()
    return {"deleted": True, "id": product_id}


# ---------------------------------------------------------------------------
# Instances and warranty calculation
# ---------------------------------------------------------------------------


def _serialize_instance(row, today: date) -> dict:
    purchase_date = date.fromisoformat(row["purchase_date"])
    calculation = calculate_warranty(purchase_date, row["warranty_months"], today)
    return {
        "id": row["id"],
        "product_id": row["product_id"],
        "product_name": row["product_name"],
        "manufacturer": row["manufacturer"],
        "model": row["model"],
        "category_id": row["category_id"],
        "category_name": row["category_name"],
        "product_is_archived": bool(row["product_is_archived"]),
        "purchase_date": row["purchase_date"],
        "warranty_months": row["warranty_months"],
        "warranty_end_date": calculation["warranty_end_date"],
        "seller": row["seller"],
        "serial_number": row["serial_number"],
        "price_cents": row["purchase_price_cents"],
        "price": _price_to_string(row["purchase_price_cents"]),
        "receipt_number": row["receipt_number"],
        "note": row["note"],
        "status": calculation["status"],
        "status_label": calculation["status_label"],
        "days_remaining": calculation["days_remaining"],
        "appeals_count": row["appeals_count"],
        "open_appeals_count": row["open_appeals_count"],
        "is_demo": bool(row["is_demo"] or row["product_is_demo"]),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def _raw_instance(instance_id: int):
    return get_db().execute(INSTANCE_SELECT + " WHERE i.id = ?", (instance_id,)).fetchone()


def list_instances(
    *,
    q=None,
    category_id=None,
    seller=None,
    status=None,
    purchased_from=None,
    purchased_to=None,
    product_id=None,
    sort: str = "purchase_date_desc",
) -> dict:
    today = get_today()
    db = get_db()
    category = _optional_positive_int(category_id, "category_id", "категория")
    product = _optional_positive_int(product_id, "product_id", "товар")
    from_date = _optional_date_filter(purchased_from, "purchased_from", "начало периода")
    to_date = _optional_date_filter(purchased_to, "purchased_to", "конец периода")
    if from_date and to_date and from_date > to_date:
        raise ApiError(422, "validation_error", "Проверьте параметры запроса.", {"purchased_to": "Дата окончания периода не может быть раньше даты начала."})
    if status == "":
        status = None
    if status is not None and status not in STATUS_LABELS:
        raise ApiError(422, "validation_error", "Проверьте параметры запроса.", {"status": "Недопустимый статус гарантии."})
    sort_keys = {
        "purchase_date_desc",
        "purchase_date_asc",
        "warranty_end_asc",
        "warranty_end_desc",
        "name_asc",
        "price_desc",
    }
    if sort not in sort_keys:
        raise ApiError(422, "validation_error", "Проверьте параметры запроса.", {"sort": "Недопустимый способ сортировки."})

    where = []
    params: list = []
    if category is not None:
        where.append("p.category_id = ?")
        params.append(category)
    if product is not None:
        where.append("i.product_id = ?")
        params.append(product)
    if isinstance(seller, str) and seller.strip():
        where.append("i.seller = ?")
        params.append(seller.strip())
    if from_date:
        where.append("i.purchase_date >= ?")
        params.append(from_date)
    if to_date:
        where.append("i.purchase_date <= ?")
        params.append(to_date)
    sql = INSTANCE_SELECT
    if where:
        sql += " WHERE " + " AND ".join(where)
    sql += " ORDER BY i.purchase_date DESC, i.id DESC"
    rows = db.execute(sql, params).fetchall()
    items = [_serialize_instance(row, today) for row in rows]

    needle = q.strip().casefold() if isinstance(q, str) and q.strip() else None
    if needle:
        search_fields = ("product_name", "manufacturer", "model", "serial_number")
        items = [
            item for item in items if any(needle in (item.get(field) or "").casefold() for field in search_fields)
        ]

    status_counts = {key: 0 for key in STATUS_ORDER}
    for item in items:
        status_counts[item["status"]] += 1
    if status:
        items = [item for item in items if item["status"] == status]

    if sort == "purchase_date_desc":
        items.sort(key=lambda item: (item["purchase_date"], item["id"]), reverse=True)
    elif sort == "purchase_date_asc":
        items.sort(key=lambda item: (item["purchase_date"], item["id"]))
    elif sort == "warranty_end_asc":
        items.sort(key=lambda item: (item["warranty_end_date"], item["product_name"].casefold(), item["id"]))
    elif sort == "warranty_end_desc":
        items.sort(key=lambda item: (item["warranty_end_date"], item["product_name"].casefold(), item["id"]), reverse=True)
    elif sort == "name_asc":
        items.sort(key=lambda item: (item["product_name"].casefold(), item["model"].casefold(), item["id"]))
    elif sort == "price_desc":
        items.sort(key=lambda item: (item["price_cents"] is None, -(item["price_cents"] or 0), -item["id"]))

    sellers = [
        row["seller"]
        for row in db.execute("SELECT DISTINCT seller FROM instances ORDER BY seller COLLATE NOCASE").fetchall()
    ]
    return {
        "items": items,
        "total": len(items),
        "as_of": today.isoformat(),
        "status_counts": status_counts,
        "sellers": sellers,
    }


def get_instance(instance_id: int) -> dict:
    row = _raw_instance(instance_id)
    if not row:
        raise ApiError(404, "instance_not_found", "Экземпляр товара не найден.")
    return _serialize_instance(row, get_today())


def get_instance_detail(instance_id: int) -> dict:
    item = get_instance(instance_id)
    item["appeals"] = list_appeals(instance_id=instance_id)["items"]
    return item


def _validated_instance(payload: dict, existing=None) -> dict:
    check = Check()
    product_id = check.integer(
        _pick(payload, existing, "product_id"),
        "product_id",
        "товар",
        minimum=1,
        missing_message="Выберите товар.",
    )
    purchase_date = check.iso_date(
        _pick(payload, existing, "purchase_date"),
        "purchase_date",
        "дата покупки",
        max_date=get_today(),
        too_late_message="Дата покупки не может быть позже текущей даты.",
    )
    warranty_months = check.integer(
        _pick(payload, existing, "warranty_months"),
        "warranty_months",
        "срок гарантии",
        minimum=1,
        maximum=1200,
        missing_message="Укажите срок гарантии в месяцах.",
        invalid_message="Срок гарантии должен быть целым числом месяцев.",
        too_small_message="Срок гарантии должен быть положительным целым числом месяцев.",
        too_large_message="Срок гарантии не может превышать 1200 месяцев.",
    )
    seller = check.text(_pick(payload, existing, "seller"), "seller", "продавец", max_len=160)
    serial_number = check.text(
        _pick(payload, existing, "serial_number"),
        "serial_number",
        "серийный номер",
        required=False,
        max_len=120,
    )
    if existing is not None and "price" not in payload:
        price_cents = existing["purchase_price_cents"]
    else:
        price_cents = check.price(payload.get("price"))
    receipt_number = check.text(
        _pick(payload, existing, "receipt_number"),
        "receipt_number",
        "номер чека",
        required=False,
        max_len=80,
    )
    note = check.text(
        _pick(payload, existing, "note"),
        "note",
        "примечание",
        required=False,
        max_len=1000,
    )
    check.raise_if_errors()

    db = get_db()
    product = db.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
    if not product:
        raise ApiError(422, "validation_error", "Проверьте правильность заполнения полей.", {"product_id": "Выбранный товар не найден."})
    if product["is_archived"] and (existing is None or existing["product_id"] != product_id):
        raise ApiError(
            422,
            "validation_error",
            "Проверьте правильность заполнения полей.",
            {"product_id": "Товар находится в архиве. Выберите активный товар или восстановите его из архива."},
        )

    if existing is not None:
        min_appeal_date = db.execute(
            "SELECT MIN(appeal_date) AS min_date FROM appeals WHERE instance_id = ?", (existing["id"],)
        ).fetchone()["min_date"]
        if min_appeal_date and purchase_date.isoformat() > min_appeal_date:
            raise ApiError(
                422,
                "validation_error",
                "Проверьте правильность заполнения полей.",
                {"purchase_date": f"Дата покупки не может быть позже даты обращения ({min_appeal_date})."},
            )

    if serial_number and _serial_taken(serial_number, exclude_id=existing["id"] if existing is not None else None):
        raise ApiError(
            409,
            "duplicate_serial",
            "Экземпляр с таким серийным номером уже зарегистрирован.",
            {"serial_number": "Серийный номер уже используется другим экземпляром."},
        )

    return {
        "product_id": product_id,
        "purchase_date": purchase_date.isoformat(),
        "warranty_months": warranty_months,
        "seller": seller,
        "serial_number": serial_number,
        "purchase_price_cents": price_cents,
        "receipt_number": receipt_number,
        "note": note,
    }


def _serial_conflict(exc: sqlite3.IntegrityError) -> ApiError:
    return ApiError(
        409,
        "duplicate_serial",
        "Экземпляр с таким серийным номером уже зарегистрирован.",
        {"serial_number": "Серийный номер уже используется другим экземпляром."},
    )


def _serial_taken(serial: str, exclude_id: int | None = None) -> bool:
    rows = get_db().execute("SELECT id, serial_number FROM instances WHERE serial_number IS NOT NULL").fetchall()
    folded = serial.casefold()
    return any(row["serial_number"].casefold() == folded and row["id"] != exclude_id for row in rows)


def create_instance(payload: dict) -> dict:
    data = _validated_instance(payload)
    db = get_db()
    now = _utc_now()
    try:
        cursor = db.execute(
            """
            INSERT INTO instances
                (product_id, purchase_date, warranty_months, seller, serial_number,
                 purchase_price_cents, receipt_number, note, is_demo, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
            """,
            (
                data["product_id"],
                data["purchase_date"],
                data["warranty_months"],
                data["seller"],
                data["serial_number"],
                data["purchase_price_cents"],
                data["receipt_number"],
                data["note"],
                now,
                now,
            ),
        )
        db.commit()
    except sqlite3.IntegrityError as exc:
        db.rollback()
        if "serial_number" in str(exc):
            raise _serial_conflict(exc)
        raise
    return get_instance(cursor.lastrowid)


def update_instance(instance_id: int, payload: dict) -> dict:
    db = get_db()
    existing = _raw_instance(instance_id)
    if not existing:
        raise ApiError(404, "instance_not_found", "Экземпляр товара не найден.")
    data = _validated_instance(payload, existing)
    try:
        db.execute(
            """
            UPDATE instances
            SET product_id = ?, purchase_date = ?, warranty_months = ?, seller = ?,
                serial_number = ?, purchase_price_cents = ?, receipt_number = ?, note = ?, updated_at = ?
            WHERE id = ?
            """,
            (
                data["product_id"],
                data["purchase_date"],
                data["warranty_months"],
                data["seller"],
                data["serial_number"],
                data["purchase_price_cents"],
                data["receipt_number"],
                data["note"],
                _utc_now(),
                instance_id,
            ),
        )
        db.commit()
    except sqlite3.IntegrityError as exc:
        db.rollback()
        if "serial_number" in str(exc):
            raise _serial_conflict(exc)
        raise
    return get_instance(instance_id)


def delete_instance(instance_id: int) -> dict:
    db = get_db()
    existing = _raw_instance(instance_id)
    if not existing:
        raise ApiError(404, "instance_not_found", "Экземпляр товара не найден.")
    appeals_deleted = existing["appeals_count"]
    db.execute("DELETE FROM instances WHERE id = ?", (instance_id,))
    db.commit()
    return {"deleted": True, "id": instance_id, "deleted_appeals": appeals_deleted}


def preview_warranty(payload: dict) -> dict:
    today = get_today()
    check = Check()
    purchase_date = check.iso_date(
        payload.get("purchase_date"),
        "purchase_date",
        "дата покупки",
        max_date=today,
        too_late_message="Дата покупки не может быть позже текущей даты.",
    )
    warranty_months = check.integer(
        payload.get("warranty_months"),
        "warranty_months",
        "срок гарантии",
        minimum=1,
        maximum=1200,
        missing_message="Укажите срок гарантии в месяцах.",
        invalid_message="Срок гарантии должен быть целым числом месяцев.",
        too_small_message="Срок гарантии должен быть положительным целым числом месяцев.",
        too_large_message="Срок гарантии не может превышать 1200 месяцев.",
    )
    check.raise_if_errors()
    result = calculate_warranty(purchase_date, warranty_months, today)
    return {
        "purchase_date": purchase_date.isoformat(),
        "warranty_months": warranty_months,
        "as_of": today.isoformat(),
        **result,
    }


# ---------------------------------------------------------------------------
# Warranty appeals
# ---------------------------------------------------------------------------


def _serialize_appeal(row, today: date) -> dict:
    calculation = calculate_warranty(
        date.fromisoformat(row["purchase_date"]), row["warranty_months"], today
    )
    is_demo = bool(row["is_demo"] or row["product_is_demo"])
    return {
        "id": row["id"],
        "instance_id": row["instance_id"],
        "appeal_date": row["appeal_date"],
        "problem_description": row["problem_description"],
        "status": row["status"],
        "status_label": APPEAL_STATUS_LABELS[row["status"]],
        "result": row["result"],
        "is_demo": is_demo,
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
        "instance": {
            "id": row["instance_id"],
            "product_id": row["product_id"],
            "product_name": row["product_name"],
            "manufacturer": row["manufacturer"],
            "model": row["model"],
            "category_id": row["category_id"],
            "category_name": row["category_name"],
            "serial_number": row["serial_number"],
            "seller": row["seller"],
            "purchase_date": row["purchase_date"],
            "warranty_months": row["warranty_months"],
            "warranty_end_date": calculation["warranty_end_date"],
            "warranty_status": calculation["status"],
            "warranty_status_label": calculation["status_label"],
            "days_remaining": calculation["days_remaining"],
            "product_is_archived": bool(row["product_is_archived"]),
            "is_demo": is_demo,
        },
    }


def list_appeals(*, status=None, instance_id=None, q=None) -> dict:
    today = get_today()
    db = get_db()
    instance = _optional_positive_int(instance_id, "instance_id", "экземпляр")
    if status == "":
        status = None
    if status is not None and status not in APPEAL_STATUS_LABELS:
        raise ApiError(422, "validation_error", "Проверьте параметры запроса.", {"status": "Недопустимый статус обращения."})
    where = []
    params: list = []
    if instance is not None:
        where.append("a.instance_id = ?")
        params.append(instance)
    sql = APPEAL_SELECT
    if where:
        sql += " WHERE " + " AND ".join(where)
    sql += " ORDER BY a.appeal_date DESC, a.id DESC"
    rows = db.execute(sql, params).fetchall()
    items = [_serialize_appeal(row, today) for row in rows]
    needle = q.strip().casefold() if isinstance(q, str) and q.strip() else None
    if needle:
        fields = (
            "problem_description",
            "result",
            "status_label",
        )
        items = [
            item
            for item in items
            if any(needle in (item.get(field) or "").casefold() for field in fields)
            or any(
                needle in (item["instance"].get(field) or "").casefold()
                for field in ("product_name", "manufacturer", "model", "serial_number")
            )
        ]
    status_counts = {key: 0 for key in APPEAL_STATUS_LABELS}
    for item in items:
        status_counts[item["status"]] += 1
    if status:
        items = [item for item in items if item["status"] == status]
    return {
        "items": items,
        "total": len(items),
        "status_counts": status_counts,
        "as_of": today.isoformat(),
    }


def get_appeal(appeal_id: int) -> dict:
    today = get_today()
    row = get_db().execute(APPEAL_SELECT + " WHERE a.id = ?", (appeal_id,)).fetchone()
    if not row:
        raise ApiError(404, "appeal_not_found", "Гарантийное обращение не найдено.")
    appeal = _serialize_appeal(row, today)
    appeal["history"] = list_appeals(instance_id=appeal["instance_id"])["items"]
    return appeal


def _validated_appeal(payload: dict, existing=None) -> dict:
    check = Check()
    instance_id = check.integer(
        _pick(payload, existing, "instance_id"),
        "instance_id",
        "экземпляр товара",
        minimum=1,
        missing_message="Выберите экземпляр товара.",
    )
    appeal_date = check.iso_date(
        _pick(payload, existing, "appeal_date"),
        "appeal_date",
        "дата обращения",
        max_date=get_today(),
        too_late_message="Дата обращения не может быть позже текущей даты.",
    )
    problem = check.text(
        _pick(payload, existing, "problem_description"),
        "problem_description",
        "описание проблемы",
        max_len=3000,
    )
    raw_status = payload.get("status") if ("status" in payload or existing is None) else existing["status"]
    if existing is None and (raw_status is None or raw_status == ""):
        raw_status = "new"
    if raw_status not in APPEAL_STATUS_LABELS:
        check.add("status", "Выберите допустимый статус обращения.")
        appeal_status = "new"
    else:
        appeal_status = raw_status
    result = check.text(
        _pick(payload, existing, "result"),
        "result",
        "результат рассмотрения",
        required=False,
        max_len=3000,
    )
    check.raise_if_errors()
    db = get_db()
    instance = db.execute("SELECT id, purchase_date FROM instances WHERE id = ?", (instance_id,)).fetchone()
    if not instance:
        raise ApiError(422, "validation_error", "Проверьте правильность заполнения полей.", {"instance_id": "Выбранный экземпляр товара не найден."})
    if appeal_date.isoformat() < instance["purchase_date"]:
        raise ApiError(
            422,
            "validation_error",
            "Проверьте правильность заполнения полей.",
            {"appeal_date": f"Дата обращения не может быть раньше даты покупки ({instance['purchase_date']})."},
        )
    return {
        "instance_id": instance_id,
        "appeal_date": appeal_date.isoformat(),
        "problem_description": problem,
        "status": appeal_status,
        "result": result,
    }


def create_appeal(payload: dict) -> dict:
    data = _validated_appeal(payload)
    db = get_db()
    now = _utc_now()
    cursor = db.execute(
        """
        INSERT INTO appeals
            (instance_id, appeal_date, problem_description, status, result, is_demo, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 0, ?, ?)
        """,
        (
            data["instance_id"],
            data["appeal_date"],
            data["problem_description"],
            data["status"],
            data["result"],
            now,
            now,
        ),
    )
    db.commit()
    return get_appeal(cursor.lastrowid)


def update_appeal(appeal_id: int, payload: dict) -> dict:
    db = get_db()
    existing = db.execute("SELECT * FROM appeals WHERE id = ?", (appeal_id,)).fetchone()
    if not existing:
        raise ApiError(404, "appeal_not_found", "Гарантийное обращение не найдено.")
    data = _validated_appeal(payload, existing)
    db.execute(
        """
        UPDATE appeals
        SET instance_id = ?, appeal_date = ?, problem_description = ?, status = ?, result = ?, updated_at = ?
        WHERE id = ?
        """,
        (
            data["instance_id"],
            data["appeal_date"],
            data["problem_description"],
            data["status"],
            data["result"],
            _utc_now(),
            appeal_id,
        ),
    )
    db.commit()
    return get_appeal(appeal_id)


# ---------------------------------------------------------------------------
# Dashboard, reports and metadata
# ---------------------------------------------------------------------------


def get_analytics() -> dict:
    today = get_today()
    listing = list_instances(sort="warranty_end_asc")
    items = listing["items"]
    total = len(items)
    counts = {key: 0 for key in STATUS_ORDER}
    for item in items:
        counts[item["status"]] += 1

    by_status = [
        {
            "status": key,
            "label": STATUS_LABELS[key],
            "count": counts[key],
            "percentage": _percentage(counts[key], total),
        }
        for key in STATUS_ORDER
    ]

    categories: dict[int, dict] = {}
    for item in items:
        entry = categories.setdefault(
            item["category_id"],
            {
                "category_id": item["category_id"],
                "category_name": item["category_name"],
                "count": 0,
                "value_cents": 0,
                "priced_count": 0,
            },
        )
        entry["count"] += 1
        if item["price_cents"] is not None:
            entry["value_cents"] += item["price_cents"]
            entry["priced_count"] += 1
    by_category = []
    for entry in categories.values():
        entry["percentage"] = _percentage(entry["count"], total)
        by_category.append(entry)
    by_category.sort(key=lambda entry: (-entry["count"], entry["category_name"].casefold(), entry["category_id"]))

    db = get_db()
    appeal_counts = db.execute(
        """
        SELECT COUNT(*) AS total,
               COALESCE(SUM(CASE WHEN status IN ('new', 'in_review') THEN 1 ELSE 0 END), 0) AS open_count
        FROM appeals
        """
    ).fetchone()
    total_appeals = appeal_counts["total"]
    open_appeals = appeal_counts["open_count"]
    metrics = {
        "total": total,
        "active": counts[STATUS_ACTIVE],
        "expiring": counts[STATUS_EXPIRING],
        "expired": counts[STATUS_EXPIRED],
        "open_appeals": open_appeals,
        "total_appeals": total_appeals,
    }
    priced_items = [item for item in items if item["price_cents"] is not None]
    total_value_cents = sum(item["price_cents"] for item in priced_items)
    finance = {
        "currency": "RUB",
        "total_value_cents": total_value_cents,
        "priced_count": len(priced_items),
        "unpriced_count": total - len(priced_items),
    }

    upcoming = [item for item in items if item["status"] != STATUS_EXPIRED][:6]
    attention = []
    for item in items:
        reasons = []
        if item["status"] == STATUS_EXPIRING:
            reasons.append("warranty_expiring")
        if item["open_appeals_count"] > 0:
            reasons.append("open_appeals")
        if not reasons:
            continue
        if item["status"] == STATUS_EXPIRING:
            priority = 0
        elif item["status"] == STATUS_EXPIRED:
            priority = 1
        else:
            priority = 2
        enriched = dict(item)
        enriched["attention_reasons"] = reasons
        enriched["_priority"] = priority
        attention.append(enriched)
    attention.sort(
        key=lambda item: (
            item["_priority"],
            item["days_remaining"],
            -item["open_appeals_count"],
            item["id"],
        )
    )
    for item in attention:
        item.pop("_priority", None)

    return {
        "as_of": today.isoformat(),
        "metrics": metrics,
        "by_status": by_status,
        "by_category": by_category,
        "finance": finance,
        "upcoming_expirations": upcoming,
        "attention": attention,
    }


def get_dashboard() -> dict:
    analytics = get_analytics()
    return {
        "as_of": analytics["as_of"],
        "metrics": analytics["metrics"],
        "by_status": analytics["by_status"],
        "by_category": analytics["by_category"],
        "upcoming_expirations": analytics["upcoming_expirations"],
    }


def get_meta() -> dict:
    db = get_db()
    demo_exists = False
    for table in ("categories", "products", "instances", "appeals"):
        if db.execute(f"SELECT 1 FROM {table} WHERE is_demo = 1 LIMIT 1").fetchone():
            demo_exists = True
            break
    return {
        "name": "ГарантКонтроль",
        "version": "1.0.0",
        "today": get_today().isoformat(),
        "currency": "RUB",
        "expiring_window_days": 30,
        "demo_data_present": demo_exists,
        "statuses": [
            {"key": STATUS_ACTIVE, "label": STATUS_LABELS[STATUS_ACTIVE]},
            {"key": STATUS_EXPIRING, "label": STATUS_LABELS[STATUS_EXPIRING]},
            {"key": STATUS_EXPIRED, "label": STATUS_LABELS[STATUS_EXPIRED]},
        ],
        "appeal_statuses": [
            {"key": key, "label": label} for key, label in APPEAL_STATUS_LABELS.items()
        ],
        "open_appeal_statuses": list(OPEN_APPEAL_STATUSES),
    }
