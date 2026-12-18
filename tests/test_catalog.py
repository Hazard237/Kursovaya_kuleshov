from tests.conftest import create_category, create_instance, create_product, error_of


def test_category_crud_and_guards(api):
    first = create_category(api, "  Электроника  ", "Учебное описание")
    assert first["name"] == "Электроника"
    assert first["description"] == "Учебное описание"
    assert first["products_count"] == 0

    duplicate = api.post("/api/categories", {"name": "электроника"})
    assert duplicate.status_code == 409
    assert error_of(duplicate)["code"] == "duplicate_category"

    listing = api.get("/api/categories").get_json()
    assert listing["total"] == 1

    updated = api.put(f"/api/categories/{first['id']}", {"name": "Гаджеты", "description": ""})
    assert updated.status_code == 200
    assert updated.get_json()["name"] == "Гаджеты"
    assert updated.get_json()["description"] is None

    product = create_product(api, first["id"])
    blocked = api.delete(f"/api/categories/{first['id']}")
    assert blocked.status_code == 409
    assert error_of(blocked)["code"] == "category_in_use"
    assert api.get("/api/categories").get_json()["total"] == 1

    assert api.delete(f"/api/products/{product['id']}").status_code == 200
    deleted = api.delete(f"/api/categories/{first['id']}")
    assert deleted.status_code == 200
    assert deleted.get_json()["deleted"] is True
    assert api.get("/api/categories").get_json()["total"] == 0


def test_category_validation(api):
    for payload, field in [
        ({}, "name"),
        ({"name": "   "}, "name"),
        ({"name": "x" * 101}, "name"),
        ({"name": 123}, "name"),
        ({"name": "Ок", "description": "x" * 1001}, "description"),
    ]:
        response = api.post("/api/categories", payload)
        assert response.status_code == 422
        assert field in error_of(response)["fields"]
    assert api.delete("/api/categories/9999").status_code == 404


def test_product_crud_archive_restore_and_delete_rules(api):
    category = create_category(api, "Компьютерная техника")
    product = create_product(api, category["id"], "Учебный ноутбук", "Орион Лаб", "OB-14")
    assert product["is_archived"] is False
    assert product["instances_count"] == 0

    updated = api.put(
        f"/api/products/{product['id']}",
        {"name": "Учебный ноутбук Pro", "manufacturer": "Орион Лаб", "model": "OB-15", "category_id": category["id"]},
    )
    assert updated.status_code == 200
    assert updated.get_json()["name"] == "Учебный ноутбук Pro"
    assert updated.get_json()["model"] == "OB-15"

    archived = api.post(f"/api/products/{product['id']}/archive")
    assert archived.status_code == 200
    assert archived.get_json()["is_archived"] is True
    active_list = api.get("/api/products?archived=active").get_json()
    archived_list = api.get("/api/products?archived=archived").get_json()
    assert active_list["total"] == 0
    assert archived_list["total"] == 1
    assert api.get("/api/products?archived=all").get_json()["total"] == 1

    blocked_new = api.post(
        "/api/instances",
        {"product_id": product["id"], "purchase_date": "2026-01-05", "warranty_months": 12, "seller": "Учебный продавец"},
    )
    assert blocked_new.status_code == 422
    assert "product_id" in error_of(blocked_new)["fields"]

    restored = api.post(f"/api/products/{product['id']}/restore")
    assert restored.status_code == 200
    assert restored.get_json()["is_archived"] is False

    instance = create_instance(api, product["id"])
    detail = api.get(f"/api/products/{product['id']}").get_json()
    assert detail["instances_count"] == 1
    assert len(detail["instances"]) == 1
    assert detail["instances"][0]["id"] == instance["id"]
    assert detail["status_counts"] == {"active": 0, "expiring": 1, "expired": 0}

    blocked_delete = api.delete(f"/api/products/{product['id']}")
    assert blocked_delete.status_code == 409
    assert error_of(blocked_delete)["code"] == "product_has_instances"
    assert api.get("/api/products").get_json()["total"] == 1

    # The instance of an archived product remains editable and editable without changing the product.
    api.post(f"/api/products/{product['id']}/archive")
    updated_instance = api.put(f"/api/instances/{instance['id']}", {"warranty_months": 24})
    assert updated_instance.status_code == 200, updated_instance.get_json()
    assert updated_instance.get_json()["warranty_end_date"] == "2028-01-05"

    unreachable = create_product(api, category["id"], "Учебный монитор", "Вектор Тех", "VV-27")
    other = create_product(api, category["id"], "Учебный планшет", "Орион Лаб", "OT-11")
    api.post(f"/api/products/{other['id']}/archive")
    moved = api.put(f"/api/instances/{instance['id']}", {"product_id": other["id"]})
    assert moved.status_code == 422
    assert "product_id" in error_of(moved)["fields"]
    assert api.get(f"/api/instances/{instance['id']}").get_json()["product_id"] == product["id"]
    assert unreachable["id"] != product["id"]


def test_product_validation_and_missing_references(api):
    category = create_category(api)
    base = {"category_id": category["id"], "name": "Учебный товар", "manufacturer": "Учебный бренд", "model": "T-1"}
    cases = [
        ({**base, "name": ""}, "name"),
        ({**base, "manufacturer": "   "}, "manufacturer"),
        ({**base, "model": "x" * 101}, "model"),
        ({**base, "category_id": 9999}, "category_id"),
        ({k: v for k, v in base.items() if k != "manufacturer"}, "manufacturer"),
    ]
    for payload, field in cases:
        response = api.post("/api/products", payload)
        assert response.status_code == 422
        assert field in error_of(response)["fields"]
    assert api.get("/api/products").get_json()["total"] == 0
    assert api.post("/api/products/9999/archive").status_code == 404
    assert api.put("/api/products/9999", base).status_code == 404
    assert api.delete("/api/products/9999").status_code == 404
