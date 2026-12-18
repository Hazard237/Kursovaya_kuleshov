from datetime import date

from backend.db import get_db
from backend.seed import seed_demo
from tests.conftest import create_category, create_instance, create_product, error_of


def _add_ten_for_acceptance(api, product):
    # Five active (>30 days), two expiring (0..30), three expired at 2026-12-16.
    for index in range(5):
        create_instance(api, product["id"], purchase_date="2026-01-05", warranty_months=24, serial_number=f"DEMO-ACTIVE-{index}", price="100.10")
    for index in range(2):
        create_instance(api, product["id"], purchase_date="2026-01-05", warranty_months=12, serial_number=f"DEMO-EXPIRING-{index}", price="200.20")
    for index in range(3):
        create_instance(api, product["id"], purchase_date="2026-01-05", warranty_months=6, serial_number=f"DEMO-EXPIRED-{index}", price=None)


def test_acceptance_statistics_ten_instances_5_2_3_and_finance(api):
    category = create_category(api)
    product = create_product(api, category["id"])
    _add_ten_for_acceptance(api, product)

    dashboard = api.get("/api/dashboard")
    assert dashboard.status_code == 200
    data = dashboard.get_json()
    assert data["as_of"] == "2026-12-16"
    assert data["metrics"] == {
        "total": 10,
        "active": 5,
        "expiring": 2,
        "expired": 3,
        "open_appeals": 0,
        "total_appeals": 0,
    }
    assert [(row["status"], row["count"], row["percentage"]) for row in data["by_status"]] == [
        ("active", 5, 50.0),
        ("expiring", 2, 20.0),
        ("expired", 3, 30.0),
    ]
    assert sum(row["percentage"] for row in data["by_status"]) == 100.0
    assert data["by_category"][0]["count"] == 10
    assert data["by_category"][0]["percentage"] == 100.0
    assert len(data["upcoming_expirations"]) == 6  # 2 expiring + the 4 nearest active, all sorted by end date
    assert [item["status"] for item in data["upcoming_expirations"]] == ["expiring", "expiring", "active", "active", "active", "active"]
    assert all(item["status"] != "expired" for item in data["upcoming_expirations"])
    assert [item["warranty_end_date"] for item in data["upcoming_expirations"]] == sorted(
        item["warranty_end_date"] for item in api.get("/api/instances?sort=warranty_end_asc").get_json()["items"] if item["status"] != "expired"
    )[:6]

    report = api.get("/api/reports").get_json()
    # 5 * 100.10 + 2 * 200.20 = 900.90 RUB; three records without a price are NOT counted as zero-cost records.
    assert report["finance"] == {
        "currency": "RUB",
        "total_value_cents": 90090,
        "priced_count": 7,
        "unpriced_count": 3,
    }
    assert report["metrics"]["total_appeals"] == 0
    attention = report["attention"]
    assert len(attention) == 2
    assert all(item["attention_reasons"] == ["warranty_expiring"] for item in attention)
    assert [item["days_remaining"] for item in attention] == [20, 20]


def test_empty_database_analytics_handles_zero_division_explicitly(api):
    dashboard = api.get("/api/dashboard")
    assert dashboard.status_code == 200
    data = dashboard.get_json()
    assert data["metrics"] == {
        "total": 0,
        "active": 0,
        "expiring": 0,
        "expired": 0,
        "open_appeals": 0,
        "total_appeals": 0,
    }
    assert all(row["count"] == 0 and row["percentage"] == 0.0 for row in data["by_status"])
    assert data["by_category"] == []
    assert data["upcoming_expirations"] == []
    report = api.get("/api/reports").get_json()
    assert report["finance"] == {"currency": "RUB", "total_value_cents": 0, "priced_count": 0, "unpriced_count": 0}
    assert report["attention"] == []


def test_demo_dataset_is_complete_fictional_and_idempotent(app, api):
    with app.app_context():
        first = seed_demo(date(2026, 12, 16))
        assert first["seeded"] is True
        assert first["counts"] == {"categories": 7, "products": 13, "instances": 15, "appeals": 5}
        second = seed_demo(date(2026, 12, 16))
        assert second["seeded"] is False
        assert second["reason"] == "already_seeded"
        assert second["counts"] == first["counts"]
        db = get_db()
        assert db.execute("SELECT COUNT(*) FROM categories").fetchone()[0] == 7
        assert db.execute("SELECT COUNT(*) FROM products").fetchone()[0] == 13
        assert db.execute("SELECT COUNT(*) FROM instances").fetchone()[0] == 15
        assert db.execute("SELECT COUNT(*) FROM appeals").fetchone()[0] == 5
        assert db.execute("SELECT COUNT(DISTINCT manufacturer) FROM products").fetchone()[0] >= 8
        assert db.execute("SELECT COUNT(DISTINCT seller) FROM instances").fetchone()[0] >= 5
        for table in ("categories", "products", "instances", "appeals"):
            assert db.execute(f"SELECT COUNT(*) FROM {table} WHERE is_demo = 0").fetchone()[0] == 0
        serial_count = db.execute("SELECT COUNT(serial_number) FROM instances").fetchone()[0]
        assert serial_count == 14
        assert all(
            row[0] is None or row[0].startswith("DEMO-")
            for row in db.execute("SELECT serial_number FROM instances").fetchall()
        )
        assert db.execute("SELECT COUNT(*) FROM instances WHERE purchase_price_cents IS NULL").fetchone()[0] == 2

    meta = api.get("/api/meta").get_json()
    assert meta["demo_data_present"] is True
    dashboard = api.get("/api/dashboard").get_json()
    assert dashboard["metrics"] == {
        "total": 15,
        "active": 6,
        "expiring": 4,
        "expired": 5,
        "open_appeals": 2,
        "total_appeals": 5,
    }
    assert [row["count"] for row in dashboard["by_status"]] == [6, 4, 5]
    assert len(dashboard["by_category"]) == 7
    assert sum(row["count"] for row in dashboard["by_category"]) == 15
    assert all(abs(sum(row["percentage"] for row in dashboard["by_status"]) - 100.0) < 0.011 for _ in [0])
    appeals = api.get("/api/appeals").get_json()
    assert appeals["status_counts"] == {"new": 1, "in_review": 1, "satisfied": 2, "rejected": 1}
    assert all(item["is_demo"] is True for item in appeals["items"])
    assert all(item["problem_description"].startswith("Учебный пример:") for item in appeals["items"])
    assert all(item["result"] is None or item["result"].startswith("Учебный пример:") for item in appeals["items"])
    instances = api.get("/api/instances").get_json()
    assert all(item["is_demo"] is True for item in instances["items"])
    assert all(item["product_name"].startswith("Учебн") for item in instances["items"])
    assert all(item["seller"].startswith("Учебный ") for item in instances["items"])
    # One model has two instances with different purchase dates.
    models = {}
    for item in instances["items"]:
        models.setdefault((item["product_id"], item["model"]), []).append(item["purchase_date"])
    assert any(len(dates) == 2 and dates[0] != dates[1] for dates in models.values())

    report = api.get("/api/reports").get_json()
    assert report["finance"]["priced_count"] == 13
    assert report["finance"]["unpriced_count"] == 2
    expected_total = sum(item["price_cents"] for item in instances["items"] if item["price_cents"] is not None)
    assert report["finance"]["total_value_cents"] == expected_total > 0
    attention = report["attention"]
    assert {tuple(item["attention_reasons"]) for item in attention} == {("warranty_expiring",), ("open_appeals",)}
    assert len(attention) == 6
    assert all(item["id"] for item in attention)


def test_seed_refuses_to_mix_with_working_data(api, app):
    category = create_category(api, "Рабочая категория")
    assert category["is_demo"] is False
    with app.app_context():
        result = seed_demo(date(2026, 12, 16))
        assert result["seeded"] is False
        assert result["reason"] == "database_not_empty"
        assert result["counts"]["categories"] == 1
        assert get_db().execute("SELECT COUNT(*) FROM categories").fetchone()[0] == 1
    assert api.get("/api/meta").get_json()["demo_data_present"] is False


def test_demo_dates_obey_calendar_and_status_rules(api, app):
    with app.app_context():
        seed_demo(date(2026, 12, 16))
        rows = get_db().execute("SELECT purchase_date, warranty_months FROM instances").fetchall()
    from backend.warranty import calculate_warranty

    for row in rows:
        result = calculate_warranty(date.fromisoformat(row["purchase_date"]), row["warranty_months"], date(2026, 12, 16))
        assert result["status"] in {"active", "expiring", "expired"}
        if result["status"] == "active":
            assert result["days_remaining"] > 30
        elif result["status"] == "expiring":
            assert 0 <= result["days_remaining"] <= 30
        else:
            assert result["days_remaining"] < 0


def test_reports_update_automatically_when_date_changes(api, app, clock):
    with app.app_context():
        seed_demo(date(2026, 12, 16))
    before = api.get("/api/dashboard").get_json()["metrics"]
    assert (before["active"], before["expiring"], before["expired"]) == (6, 4, 5)
    clock["today"] = date(2029, 1, 1)
    after = api.get("/api/dashboard").get_json()["metrics"]
    assert after["total"] == 15
    assert after["active"] + after["expiring"] + after["expired"] == 15
    assert after["expired"] > before["expired"]
    # Every demo warranty has ended by 2029-01-01.
    assert after["active"] == 0
    assert after["expired"] == 15
