from typing import Literal

from pydantic import BaseModel

from app.database.connection import DatabaseStatus


class RootResponse(BaseModel):
    message: str
    status: Literal["running"]


class HealthResponse(BaseModel):
    status: Literal["healthy"]
    service: Literal["roadguard-ai"]


class TestResponse(BaseModel):
    message: str
    status: Literal["available"]


class DatabaseStatusResponse(BaseModel):
    status: DatabaseStatus
    message: str
