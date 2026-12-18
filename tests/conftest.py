from __future__ import annotations

from datetime import date

import pytest

from backend import create_app


@pytest.fixture
def clock():
    return {"today": date(2026, 12, 16)}


@pytest.fixture
def app(tmp_path, clock):
    application = create_app(
        {
            "TESTING": True,
            "DATABASE": str(tmp_path / "test.sqlite3"),
            "SECRET_KEY": "test-secret-key",
            "TODAY_PROVIDER": lambda: clock["today"],
            "FRONTEND_DIST": str(tmp_path / "missing-dist"),
        }
    )
    yield application


@pytest.fixture
def client(app):
    return app.test_client()


class ApiClient:
    def __init__(self, client):
        self.client = client
        self.token = None

    def refresh_csrf(self):
        response = self.client.get("/api/csrf")
        assert response.status_code == 200
        self.token = response.get_json()["csrf_token"]
        return self.token

    def request(self, method, path, **kwargs):
        method = method.upper()
        if method not in {"GET", "HEAD", "OPTIONS"}:
            if not self.token:
                self.refresh_csrf()
            headers = dict(kwargs.pop("headers", {}) or {})
            headers.setdefault("X-CSRF-Token", self.token)
            kwargs["headers"] = headers
        return self.client.open(path, method=method, **kwargs)

    def get(self, path, **kwargs):
        return self.request("GET", path, **kwargs)

    def post(self, path, json=None, **kwargs):
        return self.request("POST", path, json={} if json is None else json, **kwargs)

    def put(self, path, json=None, **kwargs):
        return self.request("PUT", path, json={} if json is None else json, **kwargs)

    def delete(self, path, **kwargs):
        return self.request("DELETE", path, **kwargs)


@pytest.fixture
def api(client):
    return ApiClient(client)


def error_of(response):
    payload = response.get_json()
    assert payload is not None, response.get_data(as_text=True)
    return payload["error"]


def create_category(api, name="Учебная категория", description=None):
    response = api.post("/api/categories", {"name": name, "description": description})
    assert response.status_code == 201, response.get_json()
    return response.get_json()


def create_product(api, category_id, name="Учебный товар", manufacturer="Учебный производитель", model="M-1"):
    response = api.post(
        "/api/products",
        {"category_id": category_id, "name": name, "manufacturer": manufacturer, "model": model},
    )
    assert response.status_code == 201, response.get_json()
    return response.get_json()


def create_instance(
    api,
    product_id,
    purchase_date="2026-01-05",
    warranty_months=12,
    seller="Учебный продавец",
    serial_number=None,
    price=None,
    **extra,
):
    payload = {
        "product_id": product_id,
        "purchase_date": purchase_date,
        "warranty_months": warranty_months,
        "seller": seller,
        "serial_number": serial_number,
        "price": price,
    }
    payload.update(extra)
    response = api.post("/api/instances", payload)
    assert response.status_code == 201, response.get_json()
    return response.get_json()
