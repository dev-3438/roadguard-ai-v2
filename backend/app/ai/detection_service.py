"""Cached real YOLO inference with class-aware NMS and transparent severity estimates."""
import math
from threading import Lock

from app.ai.class_mapping import CLASSES, SEVERITIES
from app.ai.model_loader import AIConfig, MODEL_ID, MODEL_SHA256, ModelLoader, ModelUnavailable
from app.ai.preprocessing import DecodedImage, letterbox


class InferenceError(RuntimeError):
    pass


class DetectionBusy(RuntimeError):
    pass


class DetectionService:
    def __init__(self, config: AIConfig, loader: ModelLoader | None = None):
        self.config = config
        self.loader = loader or ModelLoader(config)
        self._inference_lock = Lock()

    def _predict(self, image: DecodedImage):
        model = self.loader.get()
        import torch
        from ultralytics.utils.nms import non_max_suppression
        array, gain, (left, top) = letterbox(image)
        with torch.inference_mode():
            predictions = model(torch.from_numpy(array))
            boxes = non_max_suppression(predictions, conf_thres=self.config.confidence,
                                        iou_thres=self.config.iou, nc=4, max_det=100)[0]
        boxes = boxes.clone()  # Normal tensor for coordinate scaling outside inference_mode.
        # Convert from square letterbox pixels to EXIF-oriented original-image pixels.
        boxes[:, [0, 2]] = (boxes[:, [0, 2]] - left) / gain
        boxes[:, [1, 3]] = (boxes[:, [1, 3]] - top) / gain
        boxes[:, [0, 2]] = boxes[:, [0, 2]].clamp(0, image.width)
        boxes[:, [1, 3]] = boxes[:, [1, 3]].clamp(0, image.height)
        return boxes.cpu().tolist()

    def severity(self, class_id: int, area_ratio: float):
        level = sum(area_ratio >= threshold for threshold in
                    (self.config.medium_area, self.config.high_area, self.config.critical_area))
        # Potholes/alligator cracks get a medium floor; no confidence-as-severity shortcut.
        if class_id in (2, 3):
            level = max(level, 1)
        return SEVERITIES[level]

    def detect(self, image: DecodedImage) -> dict:
        # Reject concurrent work instead of sharing mutable model state or growing a queue.
        if not self._inference_lock.acquire(blocking=False):
            raise DetectionBusy("Detector is busy; retry shortly.")
        try:
            rows = self._predict(image)
            detections = []
            for x1, y1, x2, y2, confidence, raw_class in rows:
                if (not all(math.isfinite(x) for x in (x1, y1, x2, y2, confidence, raw_class))
                        or raw_class != int(raw_class) or int(raw_class) not in CLASSES
                        or not 0 <= confidence <= 1):
                    raise ValueError("Invalid detector output.")
                if not (0 <= x1 < x2 <= image.width and 0 <= y1 < y2 <= image.height):
                    raise ValueError("Invalid detector bounding box.")
                class_id = int(raw_class)
                entry = CLASSES[class_id]
                area_ratio = (x2-x1)*(y2-y1)/(image.width*image.height)
                detections.append({
                    "class_id": class_id, "class_code": entry.code, "class_name": entry.name,
                    "confidence": confidence,
                    "bbox": {"x1": x1, "y1": y1, "x2": x2, "y2": y2},
                    "estimated_severity": self.severity(class_id, area_ratio),
                    "bbox_area_ratio": area_ratio,
                })
            highest = max((d["estimated_severity"] for d in detections), key=SEVERITIES.index, default=None)
            return {
                "success": True, "model": MODEL_ID, "model_sha256": MODEL_SHA256,
                "image": {"width": image.width, "height": image.height, "coordinates": "exif_oriented_pixels"},
                "inference": {"confidence_threshold": self.config.confidence, "iou_threshold": self.config.iou,
                              "input_size": 640, "device": "cpu", "max_detections": 100},
                "detections": detections,
                "summary": {"total_detections": len(detections), "highest_severity": highest},
                "severity_method": {
                    "name": "bbox_area_heuristic_v1", "engineering_validated": False,
                    "area_thresholds": {"medium": self.config.medium_area, "high": self.config.high_area,
                                        "critical": self.config.critical_area},
                    "medium_floor_classes": ["D20", "D40"],
                    "warning": "Image-area estimate only; not depth, physical size, structural condition or repair priority.",
                },
            }
        except (ModelUnavailable, DetectionBusy):
            raise
        except Exception as exc:
            raise InferenceError("Road-damage inference failed; no predictions were returned.") from exc
        finally:
            self._inference_lock.release()
