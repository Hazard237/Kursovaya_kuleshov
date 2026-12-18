from datetime import date

from backend import create_app
from backend.seed import seed_demo
from tests.conftest import error_of


def _seeded(api, app):
    with app.app_context():
        seed_demo(date(2026, 12, 16))


def test_search_by_name_manufacturer_model_and_serial_is_case_insensitive(api, app):
    _seeded(api, app)
    everything = api.get("/api/instances").get_json()
    assert everything["total"] == 15

    by_name = api.get("/api/instances", query_string={"q": "смартфон"}).get_json()
    assert by_name["total"] == 2
    assert all("смартфон" in item["product_name"].casefold() for item in by_name["items"])

    by_manufacturer = api.get("/api/instances", query_string={"q": "ВЕКТОР ТЕХ"}).get_json()
    assert by_manufacturer["total"] == 3
    assert all(item["manufacturer"] == "Вектор Тех" for item in by_manufacturer["items"])

    by_model = api.get("/api/instances", query_string={"q": "vs-7"}).get_json()
    assert by_model["total"] == 2
    assert all(item["model"] == "VS-7/128" for item in by_model["items"])

    by_serial = api.get("/api/instances", query_string={"q": "demo-kp500-0001"}).get_json()
    assert by_serial["total"] == 1
    assert by_serial["items"][0]["serial_number"] == "DEMO-KP500-0001"

    absent_serial = api.get("/api/instances", query_string={"q": "DEMO-"}).get_json()
    assert absent_serial["total"] == 14  # one demo instance intentionally has no serial
    assert api.get("/api/instances", query_string={"q": "нет-такого-товара"}).get_json()["total"] == 0


def test_filter_by_category_seller_status_and_purchase_period(api, app):
    _seeded(api, app)
    categories = api.get("/api/categories").get_json()["items"]
    audio = next(item for item in categories if item["name"] == "Аудиотехника")

    by_category = api.get("/api/instances", query_string={"category_id": audio["id"]}).get_json()
    assert by_category["total"] == 2
    assert all(item["category_name"] == "Аудиотехника" for item in by_category["items"])

    seller = "Учебный салон «АудиоЛайн»"
    by_seller = api.get("/api/instances", query_string={"seller": seller}).get_json()
    assert by_seller["total"] == 2
    assert all(item["seller"] == seller for item in by_seller["items"])
    assert len(by_seller["sellers"]) == 6

    expiring = api.get("/api/instances", query_string={"status": "expiring"}).get_json()
    assert expiring["total"] == 4
    assert all(item["status"] == "expiring" and 0 <= item["days_remaining"] <= 30 for item in expiring["items"])
    # Counts are computed before the status filter so tabs can show their numbers.
    assert expiring["status_counts"] == {"active": 6, "expiring": 4, "expired": 5}
    assert api.get("/api/instances?status=expired").get_json()["total"] == 5
    assert api.get("/api/instances?status=active").get_json()["total"] == 6

    all_dates = sorted(item["purchase_date"] for item in api.get("/api/instances").get_json()["items"])
    start, end = all_dates[4], all_dates[10]
    expected = [date.fromisoformat(value) for value in all_dates if start <= value <= end]
    by_period = api.get("/api/instances", query_string={"purchased_from": start, "purchased_to": end}).get_json()
    assert by_period["total"] == len(expected)
    assert all(start <= item["purchase_date"] <= end for item in by_period["items"])

    combined = api.get(
        "/api/instances",
        query_string={"category_id": audio["id"], "status": "expired", "seller": seller},
    ).get_json()
    assert combined["total"] == 1
    assert combined["items"][0]["product_name"] == "Учебная колонка «Аккорд Go»"
    assert combined["status_counts"] == {"active": 1, "expiring": 0, "expired": 1}


def test_sort_parameters_validation_and_product_search(api, app):
    _seeded(api, app)
    ascending = api.get("/api/instances?sort=warranty_end_asc").get_json()["items"]
    assert [item["warranty_end_date"] for item in ascending] == sorted(item["warranty_end_date"] for item in ascending)
    descending = api.get("/api/instances?sort=warranty_end_desc").get_json()["items"]
    assert [item["warranty_end_date"] for item in descending] == list(reversed([item["warranty_end_date"] for item in ascending]))
    expired_first = [item for item in ascending if item["status"] == "expired"]
    assert expired_first[0]["days_remaining"] <= expired_first[-1]["days_remaining"] < 0
    assert api.get("/api/instances?sort=name_asc").get_json()["total"] == 15
    assert api.get("/api/instances?sort=price_desc").get_json()["items"][0]["price_cents"] is not None

    assert api.get("/api/instances?status=unknown").status_code == 422
    assert api.get("/api/instances?sort=random").status_code == 422
    assert api.get("/api/instances?category_id=abc").status_code == 422
    assert api.get("/api/instances?purchased_from=not-a-date").status_code == 422
    assert api.get("/api/instances?purchased_from=2026-05-01&purchased_to=2026-01-01").status_code == 422
    assert api.get("/api/instances?product_id=99999").get_json()["total"] == 0

    products = api.get("/api/products", query_string={"archived": "active", "q": "орион"}).get_json()
    assert products["total"] == 2
    assert all("Орион" in (item["name"] + item["manufacturer"]) for item in products["items"])
    assert sorted(item["instances_count"] for item in products["items"]) == [1, 2]
    assert api.get("/api/products?archived=invalid").status_code == 422


def test_csrf_protects_every_mutating_api_method(client):
    csrf_get = client.get("/api/csrf")
    assert csrf_get.status_code == 200
    token = csrf_get.get_json()["csrf_token"]
    assert token and len(token) >= 32

    missing = client.post("/api/categories", json={"name": "Без токена"})
    assert missing.status_code == 403
    assert error_of(missing)["code"] == "csrf_failed"
    wrong = client.post("/api/categories", json={"name": "Неверный токен"}, headers={"X-CSRF-Token": "wrong"})
    assert wrong.status_code == 403
    assert client.get("/api/categories").get_json()["total"] == 0

    ok = client.post("/api/categories", json={"name": "С токеном"}, headers={"X-CSRF-Token": token})
    assert ok.status_code == 201
    assert client.get("/api/csrf").get_json()["csrf_token"] == token

    product_id = client.post(
        "/api/products",
        json={"category_id": ok.get_json()["id"], "name": "Учебный товар", "manufacturer": "Учебный бренд", "model": "M"},
        headers={"X-CSRF-Token": token},
    ).get_json()["id"]
    assert client.put(f"/api/products/{product_id}", json={"name": "Без CSRF"}).status_code == 403
    assert client.delete(f"/api/products/{product_id}").status_code == 403
    assert client.get(f"/api/products/{product_id}").get_json()["name"] == "Учебный товар"
    # GET requests are read-only and do not require a CSRF header.
    assert client.get("/api/products").get_json()["total"] == 1


def test_security_headers_error_envelopes_and_invalid_json(api, client):
    response = api.get("/api/meta")
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert "frame-ancestors 'none'" in response.headers["Content-Security-Policy"]
    assert response.headers["Cache-Control"] == "no-store"

    missing = api.get("/api/does-not-exist")
    assert missing.status_code == 404
    assert missing.is_json
    assert error_of(missing)["code"] == "http_404"

    token = api.refresh_csrf()
    invalid = client.post("/api/categories", data="{bad json", content_type="application/json", headers={"X-CSRF-Token": token})
    assert invalid.status_code == 400
    assert error_of(invalid)["code"] == "invalid_json"
    not_object = client.post("/api/categories", json=["not", "object"], headers={"X-CSRF-Token": token})
    assert not_object.status_code == 400
    assert error_of(not_object)["code"] == "invalid_json"


def test_all_entities_survive_restart(tmp_path, clock):
    config = {
        "TESTING": True,
        "DATABASE": str(tmp_path / "persistent.sqlite3"),
        "SECRET_KEY": "first-run-secret",
        "TODAY_PROVIDER": lambda: clock["today"],
    }
    first = create_app(config)
    with first.app_context():
        seed_demo(date(2026, 12, 16))
    first_api = __import__("tests.conftest", fromlist=["ApiClient"]).ApiClient(first.test_client())
    first_api.get("/api/appeals").get_json()
    appeal_id = first_api.get("/api/appeals").get_json()["items"][-1]["id"]
    assert first_api.put(f"/api/appeals/{appeal_id}", {"status": "satisfied", "result": "Учебный пример: сохранение после перезапуска."}).status_code == 200
    before = {
        "categories": first_api.get("/api/categories").get_json(),
        "products": first_api.get("/api/products").get_json(),
        "instances": first_api.get("/api/instances").get_json(),
        "appeals": first_api.get("/api/appeals").get_json(),
    }

    second = create_app({**config, "SECRET_KEY": "second-run-secret"})
    second_client = second.test_client()
    after = {
        "categories": second_client.get("/api/categories").get_json(),
        "products": second_client.get("/api/products").get_json(),
        "instances": second_client.get("/api/instances").get_json(),
        "appeals": second_client.get("/api/appeals").get_json(),
    }
    assert after["categories"] == before["categories"]
    assert after["products"] == before["products"]
    assert after["instances"] == before["instances"]
    changed = second_client.get(f"/api/appeals/{appeal_id}").get_json()
    assert changed["status"] == "satisfied"
    assert changed["result"] == "Учебный пример: сохранение после перезапуска."
    assert changed["updated_at"] >= changed["created_at"]
    dashboard = second_client.get("/api/dashboard").get_json()
    assert dashboard["metrics"]["total"] == 15
    assert dashboard["metrics"]["total_appeals"] == 5
