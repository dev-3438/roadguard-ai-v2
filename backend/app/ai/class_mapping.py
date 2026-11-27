"""Pinned DetectionBench RDD2022 taxonomy, NOT COCO class ids."""
from dataclasses import dataclass


@dataclass(frozen=True)
class DamageClass:
    code: str
    name: str
    label: str


CLASSES = {
    0: DamageClass("D00", "longitudinal_crack", "Longitudinal crack"),
    1: DamageClass("D10", "transverse_crack", "Transverse crack"),
    2: DamageClass("D20", "alligator_crack", "Alligator crack"),
    3: DamageClass("D40", "pothole", "Pothole"),
}
SEVERITIES = ("low", "medium", "high", "critical")
