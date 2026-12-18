"""Local entry point. The server intentionally listens on 127.0.0.1 only."""

from __future__ import annotations

import os

from backend import create_app

app = create_app()

if __name__ == "__main__":
    host = os.environ.get("WARRANTY_HOST", "127.0.0.1")
    if host not in {"127.0.0.1", "localhost"}:
        raise SystemExit("Учебное приложение должно слушать только 127.0.0.1.")
    port = int(os.environ.get("WARRANTY_PORT", "5000"))
    app.run(host="127.0.0.1", port=port, debug=False, use_reloader=False)
