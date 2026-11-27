"""Validated report contracts. AI findings are output-only, never a request field."""
from datetime import datetime
from enum import StrEnum
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.detection import DamageDetection, Severity, SeverityMethod


class Category(StrEnum):
    pothole = 'pothole'
    longitudinal_crack = 'longitudinal_crack'
    transverse_crack = 'transverse_crack'
    alligator_crack = 'alligator_crack'
    other = 'other'


class Status(StrEnum):
    pending = 'pending'
    under_review = 'under_review'
    in_progress = 'in_progress'
    resolved = 'resolved'
    rejected = 'rejected'


class ReportFields(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    title: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=20, max_length=2000)
    category: Category
    severity: Severity
    latitude: float = Field(ge=-90, le=90, allow_inf_nan=False)
    longitude: float = Field(ge=-180, le=180, allow_inf_nan=False)


class StatusUpdate(BaseModel):
    model_config = ConfigDict(extra='forbid')
    status: Status


class Location(BaseModel):
    latitude: float
    longitude: float


class StoredDetection(BaseModel):
    status: str = 'completed'
    model: str
    model_sha256: str
    detections: list[DamageDetection]
    total_detections: int
    highest_severity: Severity | None
    severity_method: SeverityMethod
    image: dict


class ReportResponse(BaseModel):
    report_id: UUID
    title: str
    description: str
    category: Category
    severity: Severity
    status: Status
    location: Location
    image_url: str
    observation_source: str
    detection: StoredDetection
    created_at: datetime
    updated_at: datetime


class ReportPage(BaseModel):
    results: list[ReportResponse]
    total: int
    page: int
    limit: int
    total_pages: int


class Statistics(BaseModel):
    total_reports: int
    pending_reports: int
    under_review_reports: int
    in_progress_reports: int
    resolved_reports: int
    critical_reports: int
    category_distribution: dict[str, int]
    severity_distribution: dict[str, int]
    status_distribution: dict[str, int]
    resolution_statistics: dict
    recent_report_counts: list[dict]
    scope_days: int | None
