"""Contract tests for the local FastAPI preview host."""

import json
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from api.main import REBUILD_MESSAGE, create_app


def test_preview_manifest_identifies_processes() -> None:
    # run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-001; AC-001.
    # Verifies the v1 preview manifest exposes the required process contract.
    test_case = unittest.TestCase()
    project_root = Path(__file__).resolve().parents[2]
    manifest_path = project_root / "buildiq.preview.json"

    test_case.assertEqual(
        json.loads(manifest_path.read_text(encoding="utf-8")),
        {
            "version": 1,
            "processes": [
                {
                    "type": "fastapi",
                    "workdir": "backend",
                    "entrypoint": "api.main:app",
                    "healthPath": "/api/health",
                },
                {
                    "type": "react",
                    "workdir": "frontend",
                },
            ],
        },
    )


def test_health_routes_share_the_same_json_contract() -> None:
    # run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-001; AC-001.
    # Verifies both health routes return 200 application/json {"status":"ok"}.
    test_case = unittest.TestCase()
    client = TestClient(create_app())

    for route in ("/health", "/api/health"):
        response = client.get(route)

        test_case.assertEqual(response.status_code, 200)
        test_case.assertTrue(
            response.headers["content-type"].startswith("application/json"),
        )
        test_case.assertEqual(response.json(), {"status": "ok"})


def test_built_app_serves_shell_asset_and_missing_asset_404(
    tmp_path: Path,
) -> None:
    # run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-001; AC-002.
    # Verifies the loopback host serves the built shell/assets and 404s misses.
    test_case = unittest.TestCase()
    frontend_dist = tmp_path / "dist"
    assets_dir = frontend_dist / "assets"
    assets_dir.mkdir(parents=True)
    (frontend_dist / "index.html").write_text(
        "<!doctype html><div id=\"root\"></div>",
        encoding="utf-8",
    )
    (assets_dir / "app.css").write_text(
        "body { color: #172033; }",
        encoding="utf-8",
    )
    client = TestClient(create_app(frontend_dist))

    shell_response = client.get("/")
    asset_response = client.get("/assets/app.css")
    missing_asset_response = client.get("/assets/missing.css")

    test_case.assertEqual(shell_response.status_code, 200)
    test_case.assertTrue(
        shell_response.headers["content-type"].startswith("text/html"),
    )
    test_case.assertIn("root", shell_response.text)
    test_case.assertEqual(asset_response.status_code, 200)
    test_case.assertTrue(
        asset_response.headers["content-type"].startswith("text/css"),
    )
    test_case.assertEqual(missing_asset_response.status_code, 404)


def test_missing_react_build_fails_shell_smoke_with_guidance(
    tmp_path: Path,
) -> None:
    # run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-001; AC-002.
    # Verifies missing shell requests fail clearly while health can still pass.
    test_case = unittest.TestCase()
    client = TestClient(create_app(tmp_path / "missing-dist"))

    health_response = client.get("/api/health")
    shell_response = client.get("/")

    test_case.assertEqual(health_response.status_code, 200)
    test_case.assertEqual(health_response.json(), {"status": "ok"})
    test_case.assertEqual(shell_response.status_code, 503)
    test_case.assertIn(REBUILD_MESSAGE, shell_response.text)
