from datetime import date

import pytest

from tests.conftest import create_category, create_instance, create_product, error_of


@pytest.fixture
def product(api):
    category = create_category(api)
    return create_product(api, category["id"])


def test_acceptance_registration_and_automatic_status(api, clock, product):
    created = create_instance(api, product["id"], purchase_date="2026-01-05", warranty_months=12)
    assert created["warranty_end_date"] == "2027-01-05"
    assert created["status"] == "expiring"  # as of the fixture date, 20 days are left

    clock["today"] = date(2026, 12, 5)
    as_of_fifth = api.get(f"/api/instances/{created['id']}").get_json()
    assert as_of_fifth["warranty_end_date"] == "2027-01-05"
    assert as_of_fifth["days_remaining"] == 31
    assert as_of_fifth["status"] == "active"

    clock["today"] = date(2026, 12, 10)
    as_of_tenth = api.get(f"/api/instances/{created['id']}").get_json()
    assert as_of_tenth["days_remaining"] == 26
    assert as_of_tenth["status"] == "expiring"

    clock["today"] = date(2027, 1, 6)
    expired = api.get(f"/api/instances/{created['id']}").get_json()
    assert expired["status"] == "expired"
    assert expired["days_remaining"] == -1


def test_calendar_month_clamping_through_api(api, clock, product):
    clock["today"] = date(2026, 2, 15)
    created = create_instance(api, product["id"], purchase_date="2026-01-31", warranty_months=1)
    assert created["warranty_end_date"] == "2026-02-28"
    preview = api.post("/api/warranty-preview", {"purchase_date": "2026-01-31", "warranty_months": 1})
    assert preview.status_code == 200
    assert preview.get_json()["warranty_end_date"] == "2026-02-28"
    assert preview.get_json()["status"] == "expiring"


def test_multiple_instances_of_one_model_are_independent(api, product):
    first = create_instance(api, product["id"], purchase_date="2025-01-10", warranty_months=24, serial_number="A-1")
    second = create_instance(api, product["id"], purchase_date="2026-03-15", warranty_months=12, serial_number="A-2")
    third = create_instance(api, product["id"], purchase_date="2026-02-01", warranty_months=12, serial_number=None)
    assert first["warranty_end_date"] == "2027-01-10"
    assert second["warranty_end_date"] == "2027-03-15"
    assert third["warranty_end_date"] == "2027-02-01"
    assert first["id"] != second["id"]
    assert len({first["status"], second["status"], third["status"]}) >= 2
    detail = api.get(f"/api/products/{product['id']}").get_json()
    assert detail["instances_count"] == 3
    assert {item["id"] for item in detail["instances"]} == {first["id"], second["id"], third["id"]}


@pytest.mark.parametrize(
    ("field", "value", "expected_field"),
    [
        ("warranty_months", 0, "warranty_months"),
        ("warranty_months", -1, "warranty_months"),
        ("warranty_months", 1.5, "warranty_months"),
        ("warranty_months", "12.5", "warranty_months"),
        ("warranty_months", True, "warranty_months"),
        ("warranty_months", None, "warranty_months"),
        ("purchase_date", "2026-12-17", "purchase_date"),
        ("purchase_date", "2026-02-30", "purchase_date"),
        ("purchase_date", "05.01.2026", "purchase_date"),
        ("purchase_date", "not-a-date", "purchase_date"),
        ("seller", "   ", "seller"),
        ("product_id", 99999, "product_id"),
        ("price", "-1", "price"),
        ("price", "12.345", "price"),
        ("price", "abc", "price"),
    ],
)
def test_invalid_instance_is_rejected_without_changes(api, product, field, value, expected_field):
    payload = {
        "product_id": product["id"],
        "purchase_date": "2026-01-05",
        "warranty_months": 12,
        "seller": "Учебный продавец",
    }
    payload[field] = value
    response = api.post("/api/instances", payload)
    assert response.status_code == 422, response.get_json()
    assert expected_field in error_of(response)["fields"]
    assert api.get("/api/instances").get_json()["total"] == 0


def test_serial_number_optional_and_unique_case_insensitively(api, product):
    first = create_instance(api, product["id"], serial_number="  Demo-SN-001  ")
    assert first["serial_number"] == "Demo-SN-001"
    duplicate = api.post(
        "/api/instances",
        {
            "product_id": product["id"],
            "purchase_date": "2026-02-01",
            "warranty_months": 12,
            "seller": "Учебный продавец",
            "serial_number": "demo-sn-001",
        },
    )
    assert duplicate.status_code == 409
    assert error_of(duplicate)["code"] == "duplicate_serial"
    assert "serial_number" in error_of(duplicate)["fields"]
    assert api.get("/api/instances").get_json()["total"] == 1

    second = create_instance(api, product["id"], serial_number=None)
    third = create_instance(api, product["id"], serial_number="")
    assert second["serial_number"] is None
    assert third["serial_number"] is None
    assert api.get("/api/instances").get_json()["total"] == 3

    # Keeping the same serial on update is allowed; another instance's serial is not.
    updated = api.put(f"/api/instances/{first['id']}", {"serial_number": "Demo-SN-001", "note": "Учебное примечание"})
    assert updated.status_code == 200
    conflict = api.put(f"/api/instances/{second['id']}", {"serial_number": "DEMO-sn-001"})
    assert conflict.status_code == 409
    assert api.get(f"/api/instances/{second['id']}").get_json()["serial_number"] is None


def test_price_is_stored_in_kopecks_and_missing_price_stays_null(api, product, app):
    priced = create_instance(api, product["id"], price="15990.99")
    assert priced["price_cents"] == 1599099
    assert priced["price"] == "15990.99"
    missing = create_instance(api, product["id"], price=None)
    assert missing["price_cents"] is None
    assert missing["price"] is None
    blank = create_instance(api, product["id"], price="")
    assert blank["price_cents"] is None

    updated = api.put(f"/api/instances/{priced['id']}", {"price": "100.5"})
    assert updated.status_code == 200
    assert updated.get_json()["price_cents"] == 10050
    assert updated.get_json()["price"] == "100.50"
    cleared = api.put(f"/api/instances/{priced['id']}", {"price": None})
    assert cleared.status_code == 200
    assert cleared.get_json()["price_cents"] is None

    with app.app_context():
        from backend.db import get_db

        stored = get_db().execute("SELECT purchase_price_cents FROM instances WHERE id = ?", (updated.get_json()["id"],)).fetchone()[0]
        assert stored is None


def test_instance_update_delete_and_cascade_confirmation_data(api, product):
    instance = create_instance(api, product["id"], price="100.00", receipt_number="ЧЕК-1", note="Учебная заметка")
    updated = api.put(
        f"/api/instances/{instance['id']}",
        {
            "purchase_date": "2025-02-28",
            "warranty_months": 24,
            "seller": "Учебный продавец 2",
            "serial_number": "NEW-001",
            "price": "2500.00",
            "receipt_number": "",
            "note": None,
        },
    )
    assert updated.status_code == 200
    data = updated.get_json()
    assert data["warranty_end_date"] == "2027-02-28"
    assert data["seller"] == "Учебный продавец 2"
    assert data["serial_number"] == "NEW-001"
    assert data["receipt_number"] is None
    assert data["note"] is None
    assert data["price_cents"] == 250000

    appeal = api.post(
        "/api/appeals",
        {"instance_id": instance["id"], "appeal_date": "2026-06-01", "problem_description": "Учебная проблема для проверки каскада."},
    )
    assert appeal.status_code == 201
    # Moving the purchase after an existing appeal is inconsistent and must fail.
    bad_update = api.put(f"/api/instances/{instance['id']}", {"purchase_date": "2026-06-02"})
    assert bad_update.status_code == 422
    assert "purchase_date" in error_of(bad_update)["fields"]

    deleted = api.delete(f"/api/instances/{instance['id']}")
    assert deleted.status_code == 200
    assert deleted.get_json()["deleted_appeals"] == 1
    assert api.get(f"/api/instances/{instance['id']}").status_code == 404
    assert api.get("/api/appeals").get_json()["total"] == 0
    assert api.delete(f"/api/instances/{instance['id']}").status_code == 404


def test_updating_warranty_does_not_change_purchase_date(api, product):
    instance = create_instance(api, product["id"], purchase_date="2026-01-31", warranty_months=1)
    assert instance["warranty_end_date"] == "2026-02-28"
    changed = api.put(f"/api/instances/{instance['id']}", {"warranty_months": 13})
    assert changed.status_code == 200
    assert changed.get_json()["purchase_date"] == "2026-01-31"
    assert changed.get_json()["warranty_end_date"] == "2027-02-28"
