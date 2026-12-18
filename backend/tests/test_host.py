"""Host contract tests for the loopback FastAPI shell."""

import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from api.main import REBUILD_MESSAGE, create_app


def _write_build_fixture(tmp_path: Path) -> Path:
    frontend_dist = tmp_path / "dist"
    assets_dir = frontend_dist / "assets"
    assets_dir.mkdir(parents=True)
    (frontend_dist / "index.html").write_text(
        '<!doctype html><html><body><div id="root"></div></body></html>',
        encoding="utf-8",
    )
    (assets_dir / "index.css").write_text(
        "body { margin: 0; }",
        encoding="utf-8",
    )
    (assets_dir / "index.js").write_text(
        "globalThis.__todoTrackerLoaded = true;",
        encoding="utf-8",
    )

    return frontend_dist


def test_health_contracts_are_available_without_frontend_build(
    tmp_path: Path,
) -> None:
    # run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-006; AC-011.
    # Verifies both documented host health checks exercise the fixed JSON contract.
    test_case = unittest.TestCase()
    client = TestClient(create_app(tmp_path / "missing-build"))

    for route in ("/health", "/api/health"):
        response = client.get(route)

        test_case.assertEqual(response.status_code, 200)
        test_case.assertTrue(
            response.headers["content-type"].startswith("application/json"),
        )
        test_case.assertEqual(response.json(), {"status": "ok"})


def test_static_shell_and_asset_mime_types_use_isolated_build(
    tmp_path: Path,
) -> None:
    # run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-006; AC-011.
    # Verifies the documented host tests cover shell and emitted asset MIME types.
    test_case = unittest.TestCase()
    client = TestClient(create_app(_write_build_fixture(tmp_path)))

    shell_response = client.get("/")
    client_route_response = client.get("/dashboard")
    css_response = client.get("/assets/index.css")
    js_response = client.get("/assets/index.js")

    test_case.assertEqual(shell_response.status_code, 200)
    test_case.assertTrue(
        shell_response.headers["content-type"].startswith("text/html"),
    )
    test_case.assertEqual(client_route_response.status_code, 200)
    test_case.assertTrue(
        client_route_response.headers["content-type"].startswith("text/html"),
    )
    test_case.assertEqual(css_response.status_code, 200)
    test_case.assertTrue(
        css_response.headers["content-type"].startswith("text/css"),
    )
    test_case.assertEqual(js_response.status_code, 200)
    test_case.assertTrue(
        js_response.headers["content-type"].startswith(
            ("text/javascript", "application/javascript"),
        ),
    )


def test_missing_assets_and_api_paths_return_404(tmp_path: Path) -> None:
    # run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-006; AC-011.
    # Verifies missing static assets and unknown API paths are not routed to React.
    test_case = unittest.TestCase()
    client = TestClient(create_app(_write_build_fixture(tmp_path)))

    missing_asset_response = client.get("/assets/missing.css")
    traversal_response = client.get("/assets/%2E%2E/index.html")
    missing_api_response = client.get("/api/tasks")

    test_case.assertEqual(missing_asset_response.status_code, 404)
    test_case.assertEqual(traversal_response.status_code, 404)
    test_case.assertEqual(missing_api_response.status_code, 404)


def test_missing_build_reports_rebuild_guidance(tmp_path: Path) -> None:
    # run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-006; AC-011.
    # Verifies missing built output fails browser shell checks with actionable text.
    test_case = unittest.TestCase()
    client = TestClient(create_app(tmp_path / "not-built"))

    shell_response = client.get("/")
    client_route_response = client.get("/dashboard")

    test_case.assertEqual(shell_response.status_code, 503)
    test_case.assertIn(REBUILD_MESSAGE, shell_response.text)
    test_case.assertEqual(client_route_response.status_code, 503)
    test_case.assertIn("frontend/", client_route_response.text)
