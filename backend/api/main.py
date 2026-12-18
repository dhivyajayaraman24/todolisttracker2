"""Local FastAPI host for the React build and health contract."""

from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, status
from fastapi.responses import FileResponse, PlainTextResponse, Response
from pydantic import BaseModel

PROJECT_ROOT = Path(__file__).resolve().parents[2]
FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"
REBUILD_MESSAGE = (
    "React build not found. Run `npm install` and `npm run build` in "
    "frontend/, then restart or retry the FastAPI smoke check."
)


class HealthResponse(BaseModel):
    """Fixed health response contract."""

    status: Literal["ok"]


def _health_payload() -> HealthResponse:
    return HealthResponse(status="ok")


def _index_response(frontend_dist: Path) -> Response:
    index_path = frontend_dist / "index.html"
    if not index_path.is_file():
        return PlainTextResponse(
            REBUILD_MESSAGE,
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    return FileResponse(index_path, media_type="text/html")


def _asset_response(frontend_dist: Path, asset_path: str) -> Response:
    assets_dir = (frontend_dist / "assets").resolve()
    requested_asset = (assets_dir / asset_path).resolve()

    is_outside_asset_dir = assets_dir not in requested_asset.parents
    if is_outside_asset_dir or not requested_asset.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)

    return FileResponse(requested_asset)


def create_app(frontend_dist: Path = FRONTEND_DIST) -> FastAPI:
    """Create the ASGI app with an explicit frontend build directory."""

    application = FastAPI(title="To-Do List Tracker Local Host")

    @application.get(
        "/health",
        response_model=HealthResponse,
        tags=["health"],
        summary="Local service health",
    )
    async def health() -> HealthResponse:
        return _health_payload()

    @application.get(
        "/api/health",
        response_model=HealthResponse,
        tags=["health"],
        summary="Preview service health",
    )
    async def api_health() -> HealthResponse:
        return _health_payload()

    @application.get("/", include_in_schema=False)
    async def root() -> Response:
        return _index_response(frontend_dist)

    @application.get("/assets/{asset_path:path}", include_in_schema=False)
    async def assets(asset_path: str) -> Response:
        return _asset_response(frontend_dist, asset_path)

    @application.get("/{path_name:path}", include_in_schema=False)
    async def react_shell(path_name: str) -> Response:
        if path_name.startswith("api/"):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)

        return _index_response(frontend_dist)

    return application


app = create_app()
