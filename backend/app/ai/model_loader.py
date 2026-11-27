"""Hash-pinned Safetensors only. Never deserializes pickle or downloads at runtime."""
import hashlib
import math
import os
from dataclasses import dataclass
from pathlib import Path
from threading import Lock

from app.ai.class_mapping import CLASSES

MODEL_REPO = "dronefreak/rdd2022-yolov8n"
MODEL_REVISION = "8f55222cb7a3e4a9945f6f7543d0583032c60a43"
MODEL_SHA256 = "e256a706e193e0f4fa1cf01f92326bb0fcfb0ff1819a6d1de8f12e721dfd3a3b"
MODEL_ID = f"{MODEL_REPO}@{MODEL_REVISION[:12]}"
DEFAULT_MODEL_PATH = Path(__file__).resolve().parents[2] / "models/rdd2022-yolov8n.safetensors"


class ModelUnavailable(RuntimeError):
    pass


@dataclass(frozen=True)
class AIConfig:
    model_path: Path = DEFAULT_MODEL_PATH
    confidence: float = 0.25
    iou: float = 0.7
    medium_area: float = 0.01
    high_area: float = 0.05
    critical_area: float = 0.15
    threads: int = 2

    def __post_init__(self):
        if not all(math.isfinite(x) for x in (self.confidence, self.iou, self.medium_area,
                                               self.high_area, self.critical_area)):
            raise ValueError("AI thresholds must be finite.")
        if not (0 < self.confidence < 1 and 0 < self.iou <= 1):
            raise ValueError("AI confidence/IoU thresholds are out of range.")
        if not 0 < self.medium_area < self.high_area < self.critical_area <= 1:
            raise ValueError("Severity area thresholds must be increasing in (0,1].")
        if not 1 <= self.threads <= 8:
            raise ValueError("AI_THREADS must be between 1 and 8.")

    @classmethod
    def from_environment(cls):
        path = Path(os.getenv("AI_MODEL_PATH", str(DEFAULT_MODEL_PATH)))
        if not path.is_absolute():
            path = DEFAULT_MODEL_PATH.parent.parent / path
        return cls(
            model_path=path,
            confidence=float(os.getenv("AI_CONFIDENCE", "0.25")),
            iou=float(os.getenv("AI_IOU", "0.7")),
            medium_area=float(os.getenv("AI_SEVERITY_MEDIUM_AREA", "0.01")),
            high_area=float(os.getenv("AI_SEVERITY_HIGH_AREA", "0.05")),
            critical_area=float(os.getenv("AI_SEVERITY_CRITICAL_AREA", "0.15")),
            threads=int(os.getenv("AI_THREADS", "2")),
        )


class ModelLoader:
    """One lazily loaded model per application/worker. Cache failure until restart."""
    def __init__(self, config: AIConfig):
        self.config = config
        self._model = None
        self._failed = False
        self._lock = Lock()

    def get(self):
        with self._lock:
            if self._model is not None:
                return self._model
            if self._failed:
                raise ModelUnavailable("Verified road-damage model is unavailable; restart after fixing configuration.")
            try:
                data = self.config.model_path.read_bytes()
                if hashlib.sha256(data).hexdigest() != MODEL_SHA256:
                    raise ValueError("Checkpoint integrity mismatch.")
                import torch
                from safetensors.torch import load
                from ultralytics.nn.tasks import DetectionModel
                from ultralytics.utils import ROOT, YAML
                torch.set_num_threads(self.config.threads)
                # Only the architecture shipped by the pinned installed package is read.
                cfg = YAML.load(ROOT / "cfg/models/v8/yolov8.yaml")
                cfg["scale"] = "n"
                model = DetectionModel(cfg, nc=4, verbose=False)
                model.load_state_dict(load(data), strict=True)
                model.names = {i: entry.name for i, entry in CLASSES.items()}
                model = model.float().cpu().eval()
                if model.model[-1].nc != 4 or sum(p.numel() for p in model.parameters()) != 3_011_628:
                    raise ValueError("Unexpected model architecture.")
                self._model = model
            except Exception as exc:
                self._failed = True
                raise ModelUnavailable("Verified road-damage model is unavailable; check installation and checkpoint integrity.") from exc
            return self._model
