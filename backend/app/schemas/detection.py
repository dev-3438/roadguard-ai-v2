"""Response contract for server-generated model findings, distinct from observations."""
from typing import Literal
from pydantic import BaseModel, Field

Severity = Literal["low", "medium", "high", "critical"]


class BoundingBox(BaseModel):
    x1: float = Field(ge=0, allow_inf_nan=False)
    y1: float = Field(ge=0, allow_inf_nan=False)
    x2: float = Field(gt=0, allow_inf_nan=False)
    y2: float = Field(gt=0, allow_inf_nan=False)


class DamageDetection(BaseModel):
    class_id: int = Field(ge=0, le=3)
    class_code: Literal["D00", "D10", "D20", "D40"]
    class_name: Literal["longitudinal_crack", "transverse_crack", "alligator_crack", "pothole"]
    confidence: float = Field(ge=0, le=1, allow_inf_nan=False)
    bbox: BoundingBox
    estimated_severity: Severity
    bbox_area_ratio: float = Field(gt=0, le=1, allow_inf_nan=False)


class DetectionSummary(BaseModel):
    total_detections: int = Field(ge=0)
    highest_severity: Severity | None


class ImageDimensions(BaseModel):
    width: int = Field(gt=0)
    height: int = Field(gt=0)
    coordinates: Literal["exif_oriented_pixels"]


class InferenceSettings(BaseModel):
    confidence_threshold: float
    iou_threshold: float
    input_size: int
    device: Literal["cpu"]
    max_detections: int


class SeverityMethod(BaseModel):
    name: Literal["bbox_area_heuristic_v1"]
    engineering_validated: Literal[False]
    area_thresholds: dict[str, float]
    medium_floor_classes: list[str]
    warning: str


class DetectionResponse(BaseModel):
    success: Literal[True]
    model: str
    model_sha256: str
    image: ImageDimensions
    inference: InferenceSettings
    detections: list[DamageDetection]
    summary: DetectionSummary
    severity_method: SeverityMethod
