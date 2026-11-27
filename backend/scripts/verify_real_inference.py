"""Reproduce actual CPU inference through FastAPI, save unrounded JSON and overlay.

Requires requirements-dev.txt (TestClient). This is NOT a mock. Run from backend/:
python scripts/verify_real_inference.py
"""
from datetime import datetime, timezone
import hashlib
import importlib.metadata
import json
from pathlib import Path
import platform
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw
from app.core.config import Settings
from app.main import create_app

ROOT = Path(__file__).resolve().parents[2]
FIXTURE = ROOT / "backend/tests/fixtures/China_Drone_000008.jpg"
OUTPUT = ROOT / "docs/evidence/phase3"


def main():
    photo = FIXTURE.read_bytes()
    app = create_app(Settings("", "roadguard_ai", "verification", ()))
    with TestClient(app) as client:
        started = time.perf_counter()
        response = client.post("/api/v1/detect", files={"image": (FIXTURE.name, photo, "image/jpeg")})
        elapsed = time.perf_counter() - started
        response.raise_for_status()
        result = response.json()
        original_model = app.state.detector.loader._model
        repeat = client.post("/api/v1/detect", files={"image": (FIXTURE.name, photo, "image/jpeg")})
        repeat.raise_for_status()
        assert repeat.json() == result
        assert app.state.detector.loader._model is original_model
    OUTPUT.mkdir(parents=True, exist_ok=True)
    (OUTPUT / "real-inference.json").write_text(json.dumps(result, indent=2)+"\n")
    metadata = {
        "executed_at_utc": datetime.now(timezone.utc).isoformat(), "mocked": False,
        "transport": "FastAPI TestClient multipart endpoint (also separately checked over HTTP)",
        "input": FIXTURE.name, "input_sha256": hashlib.sha256(photo).hexdigest(),
        "dataset_revision": "e26867b906e9f74b7b45b5da77e0bed0e3fd9f7e", "dataset_split": "test (publisher's re-split, not challenge test)",
        "http_status": response.status_code, "first_request_seconds_including_load": elapsed,
        "repeat_response_identical": True, "cached_model_identity_reused": True,
        "python": platform.python_version(),
        "packages": {name: importlib.metadata.version(name) for name in
                     ("torch", "torchvision", "ultralytics", "safetensors", "Pillow", "opencv-python", "numpy", "fastapi")},
        "limitation": "One image is a smoke test, not an accuracy benchmark. Overlapping D00/D10 findings are retained, not confirmed independent defects.",
    }
    (OUTPUT / "execution.json").write_text(json.dumps(metadata, indent=2)+"\n")
    with Image.open(FIXTURE) as original:
        overlay = original.convert("RGB")
        draw = ImageDraw.Draw(overlay)
        draw.rectangle((0, 0, overlay.width, 43), fill="#0b1428")
        draw.text((8, 5), "REAL INFERENCE - NOT GROUND TRUTH", fill="white")
        draw.text((8, 23), "Severity: unvalidated image-area heuristic", fill="white")
        for index, detection in enumerate(result["detections"]):
            bbox = detection["bbox"]
            color = ("#00e4ff", "#ffbf47")[index % 2]
            draw.rectangle(tuple(bbox[k] for k in ("x1", "y1", "x2", "y2")), outline=color, width=3)
            text = f"{detection['class_code']} {detection['confidence']:.2%}"
            y = max(48, bbox["y1"] - 18 - 18*index)
            draw.rectangle((bbox["x1"], y, bbox["x1"]+125, y+17), fill="#0b1428")
            draw.text((bbox["x1"]+3, y+2), text, fill=color)
        overlay.save(OUTPUT / "real-inference-overlay.jpg", quality=95)
        overlay.close()
    print(json.dumps(result, indent=2))
    print(f"Evidence saved; first request {elapsed:.3f}s; repeated request reused model.")


if __name__ == "__main__":
    main()
