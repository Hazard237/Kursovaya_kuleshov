"""REST API blueprint. All business rules live in services.py."""

from __future__ import annotations

from flask import Blueprint, jsonify, request

from . import services
from .errors import ApiError

bp = Blueprint("api", __name__, url_prefix="/api")


def _json_body() -> dict:
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise ApiError(400, "invalid_json", "Ожидается корректный JSON-объект.")
    return data


@bp.get("/meta")
def meta():
    return jsonify(services.get_meta())


@bp.get("/categories")
def list_categories():
    return jsonify(services.list_categories())


@bp.post("/categories")
def create_category():
    return jsonify(services.create_category(_json_body())), 201


@bp.put("/categories/<int:category_id>")
def update_category(category_id: int):
    return jsonify(services.update_category(category_id, _json_body()))


@bp.delete("/categories/<int:category_id>")
def delete_category(category_id: int):
    return jsonify(services.delete_category(category_id))


@bp.get("/products")
def list_products():
    result = services.list_products(
        archived=request.args.get("archived", "all") or "all",
        category_id=request.args.get("category_id"),
        q=request.args.get("q"),
    )
    return jsonify(result)


@bp.post("/products")
def create_product():
    return jsonify(services.create_product(_json_body())), 201


@bp.get("/products/<int:product_id>")
def get_product(product_id: int):
    return jsonify(services.get_product_detail(product_id))


@bp.put("/products/<int:product_id>")
def update_product(product_id: int):
    return jsonify(services.update_product(product_id, _json_body()))


@bp.post("/products/<int:product_id>/archive")
def archive_product(product_id: int):
    return jsonify(services.set_product_archived(product_id, True))


@bp.post("/products/<int:product_id>/restore")
def restore_product(product_id: int):
    return jsonify(services.set_product_archived(product_id, False))


@bp.delete("/products/<int:product_id>")
def delete_product(product_id: int):
    return jsonify(services.delete_product(product_id))


@bp.get("/instances")
def list_instances():
    result = services.list_instances(
        q=request.args.get("q"),
        category_id=request.args.get("category_id"),
        seller=request.args.get("seller"),
        status=request.args.get("status"),
        purchased_from=request.args.get("purchased_from"),
        purchased_to=request.args.get("purchased_to"),
        product_id=request.args.get("product_id"),
        sort=request.args.get("sort", "purchase_date_desc") or "purchase_date_desc",
    )
    return jsonify(result)


@bp.post("/instances")
def create_instance():
    return jsonify(services.create_instance(_json_body())), 201


@bp.get("/instances/<int:instance_id>")
def get_instance(instance_id: int):
    return jsonify(services.get_instance_detail(instance_id))


@bp.put("/instances/<int:instance_id>")
def update_instance(instance_id: int):
    return jsonify(services.update_instance(instance_id, _json_body()))


@bp.delete("/instances/<int:instance_id>")
def delete_instance(instance_id: int):
    return jsonify(services.delete_instance(instance_id))


@bp.post("/warranty-preview")
def warranty_preview():
    return jsonify(services.preview_warranty(_json_body()))


@bp.get("/appeals")
def list_appeals():
    result = services.list_appeals(
        status=request.args.get("status"),
        instance_id=request.args.get("instance_id"),
        q=request.args.get("q"),
    )
    return jsonify(result)


@bp.post("/appeals")
def create_appeal():
    return jsonify(services.create_appeal(_json_body())), 201


@bp.get("/appeals/<int:appeal_id>")
def get_appeal(appeal_id: int):
    return jsonify(services.get_appeal(appeal_id))


@bp.put("/appeals/<int:appeal_id>")
def update_appeal(appeal_id: int):
    return jsonify(services.update_appeal(appeal_id, _json_body()))


@bp.get("/dashboard")
def dashboard():
    return jsonify(services.get_dashboard())


@bp.get("/reports")
def reports():
    return jsonify(services.get_analytics())
