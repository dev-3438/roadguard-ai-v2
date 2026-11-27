from fastapi import APIRouter, Request

from app.schemas.system import DatabaseStatusResponse, HealthResponse, RootResponse, TestResponse

router = APIRouter(tags=["System"])
api_router = APIRouter(prefix="/api/v1", tags=["API v1"])


@router.get("/", response_model=RootResponse)
def root() -> RootResponse:
    return RootResponse(message="Welcome to RoadGuard AI API", status="running")


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    """Process liveness only. Does not require MongoDB."""
    return HealthResponse(status="healthy", service="roadguard-ai")


@api_router.get("/test", response_model=TestResponse)
def test_connection() -> TestResponse:
    return TestResponse(message="RoadGuard AI API v1 is available", status="available")


@api_router.get("/database/status", response_model=DatabaseStatusResponse)
def database_status(request: Request) -> DatabaseStatusResponse:
    """Bounded current database ping; independent of process liveness."""
    status = request.app.state.database.probe()
    messages = {
        "not_configured": "MongoDB is not configured. Set MONGODB_URI in the backend environment.",
        "connected": "MongoDB connection verified by a successful ping.",
        "unavailable": "MongoDB connection failed. Check backend configuration and Atlas network access.",
    }
    return DatabaseStatusResponse(status=status, message=messages[status])
