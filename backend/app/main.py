import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.openapi.docs import get_redoc_html, get_swagger_ui_html
from starlette.concurrency import run_in_threadpool

from app.api.routes.system import api_router, router
from app.api.routes.detection import router as detection_router, DetectionBodyLimit
from app.ai.model_loader import AIConfig
from app.ai.detection_service import DetectionService
from app.core.config import Settings
from app.database.reports import ReportStore
from app.api.routes.reports import router as reports_router
from app.database.connection import DatabaseConnection

logger = logging.getLogger(__name__)


def create_app(settings: Settings | None = None) -> FastAPI:
    config = settings or Settings.from_environment()

    @asynccontextmanager
    async def lifespan(application: FastAPI):
        database = DatabaseConnection(config)
        application.state.database = database
        application.state.reports = ReportStore(database)
        await run_in_threadpool(database.initialize)
        try:
            yield
        finally:
            await run_in_threadpool(database.close)

    application = FastAPI(
        title="RoadGuard AI API",
        version="1.2.0",
        description="RDD2022 inference, MongoDB/GridFS reports and statistics. Unauthenticated admin preview; not a municipal service.",
        lifespan=lifespan,
        docs_url=None,
        redoc_url=None,
        # Relative server URL works both directly and through the dev proxy.
        servers=[{"url": ".", "description": "Current API origin and prefix"}],
    )

    application.state.detector = DetectionService(AIConfig.from_environment())

    @application.get("/docs", include_in_schema=False)
    async def swagger_docs():
        return get_swagger_ui_html(openapi_url="./openapi.json", title="RoadGuard AI API · Swagger")

    @application.get("/redoc", include_in_schema=False)
    async def redoc_docs():
        return get_redoc_html(openapi_url="./openapi.json", title="RoadGuard AI API · ReDoc")
    application.add_middleware(DetectionBodyLimit)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=list(config.cors_origins),
        allow_credentials=False,
        allow_methods=["GET", "POST", "PATCH"],
        allow_headers=["Accept", "Content-Type", "Idempotency-Key"],
    )

    @application.exception_handler(Exception)
    async def unhandled_error(_request: Request, _exc: Exception) -> JSONResponse:
        # Intentionally omit exception text and request data to protect secrets.
        logger.error("Unhandled API error; review server instrumentation.")
        return JSONResponse(status_code=500, content={"detail": "An unexpected server error occurred."})

    application.include_router(router)
    application.include_router(api_router)
    application.include_router(detection_router)
    application.include_router(reports_router)
    return application


app = create_app()
