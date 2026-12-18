"""Flask application factory for the warranty accounting system."""

from __future__ import annotations

import hmac
import os
import secrets
from datetime import timedelta
from pathlib import Path

from flask import Flask, abort, jsonify, request, send_file, send_from_directory, session
from werkzeug.exceptions import HTTPException

ROOT_DIR = Path(__file__).resolve().parent.parent


def _load_dotenv() -> None:
    try:
        from dotenv import load_dotenv

        load_dotenv(ROOT_DIR / ".env")
    except ImportError:  # pragma: no cover - python-dotenv is pinned in requirements.txt
        pass


def _load_or_create_secret(instance_dir: Path) -> str:
    """Use WARRANTY_SECRET_KEY from the environment or a local generated key."""
    instance_dir.mkdir(parents=True, exist_ok=True)
    key_file = instance_dir / ".secret_key"
    if key_file.exists():
        value = key_file.read_text(encoding="utf-8").strip()
        if value:
            return value
    value = secrets.token_urlsafe(48)
    key_file.write_text(value, encoding="utf-8")
    try:
        os.chmod(key_file, 0o600)
    except OSError:
        pass
    return value


def _resolve_database(value: str | None, instance_dir: Path) -> str:
    if not value:
        return str(instance_dir / "warranties.sqlite3")
    path = Path(value)
    if not path.is_absolute():
        path = ROOT_DIR / path
    return str(path)


def create_app(config: dict | None = None) -> Flask:
    """Create and configure the application.

    Tests can override ``DATABASE``, ``SECRET_KEY`` and ``TODAY_PROVIDER``.
    """

    _load_dotenv()
    instance_dir = ROOT_DIR / "instance"
    app = Flask(
        __name__,
        instance_path=str(instance_dir),
        static_folder=None,
    )

    local_secret = None if os.environ.get("WARRANTY_SECRET_KEY") else _load_or_create_secret(instance_dir)
    app.config.from_mapping(
        SECRET_KEY=os.environ.get("WARRANTY_SECRET_KEY") or local_secret,
        DATABASE=_resolve_database(os.environ.get("WARRANTY_DATABASE"), instance_dir),
        SESSION_COOKIE_NAME="warranty_session",
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        SESSION_COOKIE_SECURE=False,
        PERMANENT_SESSION_LIFETIME=timedelta(days=7),
        MAX_CONTENT_LENGTH=1 * 1024 * 1024,
        TODAY_PROVIDER=None,
        FRONTEND_DIST=str(ROOT_DIR / "frontend" / "dist"),
        JSON_AS_ASCII=False,
    )
    if config:
        app.config.update(config)

    # Flask 3 uses app.json instead of the old JSON_AS_ASCII config key.
    app.json.ensure_ascii = False
    app.json.sort_keys = False

    Path(app.config["DATABASE"]).expanduser().resolve().parent.mkdir(parents=True, exist_ok=True)

    from . import db
    from .errors import ApiError

    db.init_app(app)
    with app.app_context():
        db.init_db()

    from .api import bp as api_bp

    app.register_blueprint(api_bp)

    @app.before_request
    def protect_mutations_with_csrf():
        if not request.path.startswith("/api/") or request.method in {"GET", "HEAD", "OPTIONS", "TRACE"}:
            return None
        provided = request.headers.get("X-CSRF-Token", "")
        expected = session.get("csrf_token", "")
        if not provided or not expected or not hmac.compare_digest(provided.encode(), expected.encode()):
            raise ApiError(
                403,
                "csrf_failed",
                "Сессия формы устарела. Обновите страницу и повторите действие.",
            )
        return None

    @app.after_request
    def add_security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "same-origin")
        response.headers.setdefault(
            "Content-Security-Policy",
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data:; font-src 'self' data:; connect-src 'self'; "
            "object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
        )
        if request.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.errorhandler(ApiError)
    def handle_api_error(error: ApiError):
        payload = {"error": {"code": error.code, "message": error.message}}
        if error.fields:
            payload["error"]["fields"] = error.fields
        return jsonify(payload), error.status_code

    @app.errorhandler(HTTPException)
    def handle_http_error(error: HTTPException):
        if request.path.startswith("/api/"):
            messages = {
                404: "Запрошенный ресурс не найден.",
                405: "Метод не поддерживается для этого адреса.",
                413: "Слишком большой объём данных в запросе.",
            }
            message = messages.get(error.code, "Не удалось обработать запрос.")
            return jsonify({"error": {"code": f"http_{error.code}", "message": message}}), error.code
        return error

    @app.errorhandler(Exception)
    def handle_unexpected_error(error: Exception):
        if isinstance(error, HTTPException):
            return handle_http_error(error)
        if not request.path.startswith("/api/"):
            raise error
        app.logger.exception("Unhandled API error")
        return (
            jsonify(
                {
                    "error": {
                        "code": "internal_error",
                        "message": "Внутренняя ошибка сервера. Данные не были изменены.",
                    }
                }
            ),
            500,
        )

    @app.get("/api/csrf", endpoint="csrf_token")
    def get_csrf_token():
        token = session.get("csrf_token")
        if not token:
            token = secrets.token_urlsafe(32)
            session["csrf_token"] = token
            session.permanent = True
        return jsonify({"csrf_token": token})

    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_spa(path: str):
        if path.startswith("api/") or path == "api":
            abort(404)
        dist = Path(app.config["FRONTEND_DIST"]).resolve()
        if path:
            candidate = (dist / path).resolve()
            if dist in candidate.parents and candidate.is_file():
                response = send_from_directory(dist, path)
                if path.startswith("assets/"):
                    response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
                return response
            if path.startswith("assets/"):
                abort(404)
        index_file = dist / "index.html"
        if not index_file.is_file():
            return (
                "<!doctype html><html lang='ru'><meta charset='utf-8'><title>ГарантКонтроль</title>"
                "<body style='font-family:sans-serif;padding:40px'><h1>Интерфейс ещё не собран</h1>"
                "<p>Выполните <code>pnpm --dir frontend install</code> и "
                "<code>pnpm --dir frontend build</code>, затем перезапустите сервер.</p></body></html>",
                503,
                {"Content-Type": "text/html; charset=utf-8"},
            )
        response = send_file(index_file, mimetype="text/html")
        response.headers["Cache-Control"] = "no-cache"
        return response

    return app
