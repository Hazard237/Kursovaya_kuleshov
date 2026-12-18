from datetime import date

import pytest

from backend import create_app
from tests.conftest import create_category, create_instance, create_product, error_of


@pytest.fixture
def instance(api):
    category = create_category(api)
    product = create_product(api, category["id"])
    return create_instance(api, product["id"], purchase_date="2026-01-05", warranty_months=24, serial_number="APL-001")


def _new_appeal(api, instance_id, **overrides):
    payload = {
        "instance_id": instance_id,
        "appeal_date": "2026-12-10",
        "problem_description": "Учебная проблема: устройство не включается после зарядки.",
    }
    payload.update(overrides)
    return api.post("/api/appeals", payload)


def test_appeal_lifecycle_status_and_result_are_persisted(api, app, instance, clock):
    created = _new_appeal(api, instance["id"])
    assert created.status_code == 201
    appeal = created.get_json()
    assert appeal["status"] == "new"
    assert appeal["status_label"] == "Новое"
    assert appeal["result"] is None
    assert appeal["is_demo"] is False
    assert appeal["instance"]["warranty_status"] == "active"
    warranty_before = api.get(f"/api/instances/{instance['id']}").get_json()

    reviewing = api.put(f"/api/appeals/{appeal['id']}", {"status": "in_review"})
    assert reviewing.status_code == 200
    assert reviewing.get_json()["status"] == "in_review"
    assert reviewing.get_json()["result"] is None

    satisfied = api.put(
        f"/api/appeals/{appeal['id']}",
        {"status": "satisfied", "result": "Учебный пример: выполнена замена по гарантии."},
    )
    assert satisfied.status_code == 200
    assert satisfied.get_json()["status"] == "satisfied"
    assert satisfied.get_json()["result"] == "Учебный пример: выполнена замена по гарантии."

    # The warranty end date is never changed by an appeal.
    warranty_after = api.get(f"/api/instances/{instance['id']}").get_json()
    assert warranty_after["warranty_end_date"] == warranty_before["warranty_end_date"]
    assert warranty_after["warranty_months"] == warranty_before["warranty_months"]

    # Simulate closing and reopening the application on the same SQLite file.
    reopened = create_app(
        {
            "TESTING": True,
            "DATABASE": app.config["DATABASE"],
            "SECRET_KEY": "another-session-secret",
            "TODAY_PROVIDER": lambda: clock["today"],
        }
    )
    reopened_client = reopened.test_client()
    persisted = reopened_client.get(f"/api/appeals/{appeal['id']}")
    assert persisted.status_code == 200
    assert persisted.get_json()["status"] == "satisfied"
    assert persisted.get_json()["result"] == "Учебный пример: выполнена замена по гарантии."
    assert reopened_client.get("/api/dashboard").get_json()["metrics"]["open_appeals"] == 0
    assert reopened_client.get("/api/dashboard").get_json()["metrics"]["total_appeals"] == 1


@pytest.mark.parametrize("status", ["new", "in_review", "satisfied", "rejected"])
def test_all_four_appeal_statuses_are_accepted(api, instance, status):
    response = _new_appeal(api, instance["id"], status=status)
    assert response.status_code == 201
    assert response.get_json()["status"] == status
    assert response.get_json()["status_label"] in {"Новое", "На рассмотрении", "Удовлетворено", "Отклонено"}


def test_invalid_appeals_do_not_change_data(api, instance):
    valid = {
        "instance_id": instance["id"],
        "appeal_date": "2026-12-10",
        "problem_description": "Учебная проблема для проверки валидации.",
    }
    cases = [
        ({**valid, "problem_description": "   "}, 422, "problem_description"),
        ({**valid, "problem_description": "x" * 3001}, 422, "problem_description"),
        ({**valid, "appeal_date": "2026-12-17"}, 422, "appeal_date"),
        ({**valid, "appeal_date": "2026-01-04"}, 422, "appeal_date"),
        ({**valid, "appeal_date": "10.12.2026"}, 422, "appeal_date"),
        ({**valid, "instance_id": 99999}, 422, "instance_id"),
        ({**valid, "status": "archived"}, 422, "status"),
        ({**valid, "result": "x" * 3001}, 422, "result"),
    ]
    for payload, status_code, field in cases:
        response = api.post("/api/appeals", payload)
        assert response.status_code == status_code, (payload, response.get_json())
        assert field in error_of(response)["fields"]
    assert api.get("/api/appeals").get_json()["total"] == 0
    assert api.get("/api/dashboard").get_json()["metrics"]["total_appeals"] == 0


def test_appeal_history_and_filtering(api, instance):
    first = _new_appeal(api, instance["id"], appeal_date="2026-11-01", problem_description="Учебная проблема: первое обращение.").get_json()
    second = _new_appeal(
        api,
        instance["id"],
        appeal_date="2026-12-10",
        problem_description="Учебная проблема: повторное обращение.",
        status="in_review",
    ).get_json()
    third_instance = create_instance(api, instance["product_id"], serial_number="APL-002")
    third = _new_appeal(api, third_instance["id"], appeal_date="2026-12-12", status="rejected", result="Учебный пример: отказ.").get_json()

    history = api.get(f"/api/appeals/{first['id']}").get_json()["history"]
    assert [item["id"] for item in history] == [second["id"], first["id"]]
    assert all(item["instance_id"] == instance["id"] for item in history)

    only_instance = api.get(f"/api/appeals?instance_id={instance['id']}").get_json()
    assert only_instance["total"] == 2
    assert only_instance["status_counts"] == {"new": 1, "in_review": 1, "satisfied": 0, "rejected": 0}

    only_review = api.get("/api/appeals?status=in_review").get_json()
    assert only_review["total"] == 1
    assert only_review["items"][0]["id"] == second["id"]
    search = api.get("/api/appeals?q=повторное").get_json()
    assert search["total"] == 1
    assert search["items"][0]["id"] == second["id"]
    rejected = api.get("/api/appeals?status=rejected").get_json()
    assert rejected["items"][0]["id"] == third["id"]

    metrics = api.get("/api/dashboard").get_json()["metrics"]
    assert metrics["total_appeals"] == 3
    assert metrics["open_appeals"] == 2
    assert api.get("/api/appeals?status=invalid").status_code == 422
    assert api.put("/api/appeals/99999", {"status": "new"}).status_code == 404
    assert api.put(f"/api/appeals/{first['id']}", {"status": "invalid"}).status_code == 422
    assert api.put(f"/api/appeals/{first['id']}", {"appeal_date": "2026-12-17"}).status_code == 422
    assert api.get(f"/api/appeals/{first['id']}").get_json()["status"] == "new"


def test_database_rejects_unknown_appeal_status(api, app, instance):
    with app.app_context():
        from backend.db import get_db

        with pytest.raises(Exception):
            get_db().execute(
                """
                INSERT INTO appeals (instance_id, appeal_date, problem_description, status, created_at, updated_at)
                VALUES (?, '2026-12-10', 'Учебная проблема', 'unknown', '2026-12-16T00:00:00Z', '2026-12-16T00:00:00Z')
                """,
                (instance["id"],),
            )
