"""Unit/API tests: mocked _predict rows are fixtures, NOT real AI evidence.

Real weights/photo inference is separately opt-in: RUN_REAL_AI_TESTS=1.
"""
import asyncio
import io
import os
from pathlib import Path
import struct
import tempfile
import unittest
from unittest.mock import Mock, patch
import zlib

import numpy as np
from fastapi.testclient import TestClient
from PIL import Image

from app.ai.class_mapping import CLASSES
from app.ai.detection_service import DetectionService, InferenceError
from app.ai.model_loader import AIConfig, ModelLoader, ModelUnavailable, MODEL_SHA256
from app.ai.preprocessing import MAX_IMAGE_BYTES, DecodedImage, decode_image, letterbox
from app.api.routes.detection import DetectionBodyLimit
from app.core.config import Settings
from app.main import create_app

SETTINGS = Settings("", "roadguard_ai", "test", ("http://localhost:5173",))
FIXTURE = Path(__file__).parent / "fixtures/China_Drone_000008.jpg"


def image_bytes(fmt="PNG", size=(100, 80)):
    with Image.new("RGB", size, (120, 100, 80)) as image:
        buffer = io.BytesIO()
        image.save(buffer, format=fmt)
        return buffer.getvalue()


class DetectionApiTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app(SETTINGS)
        self.context = TestClient(self.app)
        self.client = self.context.__enter__()
        self.predict = patch.object(self.app.state.detector, "_predict", return_value=[])
        self.mock_predict = self.predict.start()

    def tearDown(self):
        self.predict.stop()
        self.context.__exit__(None, None, None)

    def upload(self, data=None, mime="image/png", filename="test.png"):
        return self.client.post("/api/v1/detect", files={"image": (filename, image_bytes() if data is None else data, mime)})

    def test_mocked_empty_detections(self):
        response = self.upload()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["detections"], [])
        self.assertEqual(response.json()["summary"], {"total_detections": 0, "highest_severity": None})
        self.assertFalse(response.json()["severity_method"]["engineering_validated"])

    def test_mocked_all_classes_and_exact_confidences_boxes(self):
        rows = [[1.0, 2.0, 20.0, 30.0, 0.6123456789, i] for i in range(4)]
        self.mock_predict.return_value = rows
        response = self.upload()
        self.assertEqual(response.status_code, 200)
        findings = response.json()["detections"]
        self.assertEqual([d["class_code"] for d in findings], ["D00", "D10", "D20", "D40"])
        self.assertEqual([d["class_name"] for d in findings], [CLASSES[i].name for i in range(4)])
        self.assertTrue(all(d["confidence"] == 0.6123456789 for d in findings))
        self.assertEqual(findings[0]["bbox"], {"x1": 1, "y1": 2, "x2": 20, "y2": 30})
        self.assertEqual(response.json()["summary"]["total_detections"], 4)

    def test_all_supported_formats(self):
        for fmt, mime in [("JPEG", "image/jpeg"), ("PNG", "image/png"), ("WEBP", "image/webp")]:
            with self.subTest(format=fmt):
                self.assertEqual(self.upload(image_bytes(fmt), mime).status_code, 200)

    def test_real_photo_decode_but_mocked_inference(self):
        response = self.upload(FIXTURE.read_bytes(), "image/jpeg")
        self.assertEqual(response.status_code, 200)
        decoded = self.mock_predict.call_args.args[0]
        self.assertEqual((decoded.width, decoded.height), (512, 512))

    def test_empty_image(self):
        self.assertEqual(self.upload(b"").status_code, 400)
        self.mock_predict.assert_not_called()

    def test_unsupported_mime(self):
        self.assertEqual(self.upload(b"<svg/>", "image/svg+xml").status_code, 415)
        self.mock_predict.assert_not_called()

    def test_signature_mismatch(self):
        self.assertEqual(self.upload(image_bytes("JPEG"), "image/png").status_code, 415)

    def test_unknown_signature(self):
        self.assertEqual(self.upload(b"not an image").status_code, 415)

    def test_corrupt_image(self):
        self.assertEqual(self.upload(b"\x89PNG\r\n\x1a\ncorrupt").status_code, 400)

    def test_truncated_image(self):
        self.assertEqual(self.upload(FIXTURE.read_bytes()[:500], "image/jpeg").status_code, 400)

    def test_oversized_image(self):
        self.assertEqual(self.upload(b"x" * (MAX_IMAGE_BYTES + 1)).status_code, 413)
        self.mock_predict.assert_not_called()

    def test_oversized_multipart_envelope(self):
        response = self.client.post("/api/v1/detect", content=b"x"*(MAX_IMAGE_BYTES+65537),
                                    headers={"Content-Type": "multipart/form-data; boundary=test"})
        self.assertEqual(response.status_code, 413)

    def test_oversized_dimensions_before_decode(self):
        # Valid PNG header/CRC, dimensions >20MP; pixel payload intentionally absent.
        def chunk(kind, data):
            return struct.pack(">I", len(data))+kind+data+struct.pack(">I", zlib.crc32(kind+data))
        data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 5000, 4001, 8, 2, 0, 0, 0))
        data += chunk(b"IDAT", b"") + chunk(b"IEND", b"")
        self.assertEqual(self.upload(data).status_code, 413)

    def test_animated_image(self):
        buffer = io.BytesIO()
        with Image.new("RGB", (10, 10), "red") as a, Image.new("RGB", (10, 10), "blue") as b:
            a.save(buffer, format="PNG", save_all=True, append_images=[b], duration=100, loop=0)
        self.assertEqual(self.upload(buffer.getvalue()).status_code, 415)

    def test_missing_field(self):
        self.assertEqual(self.client.post("/api/v1/detect").status_code, 422)

    def test_wrong_field(self):
        response = self.client.post("/api/v1/detect", files={"photo": ("x.png", image_bytes(), "image/png")})
        self.assertEqual(response.status_code, 422)

    def test_filename_never_used_as_a_path(self):
        self.assertEqual(self.upload(filename="../../unsafe.png").status_code, 200)

    def test_model_unavailable_no_fake_predictions(self):
        self.mock_predict.side_effect = ModelUnavailable("Verified model unavailable.")
        response = self.upload()
        self.assertEqual(response.status_code, 503)
        self.assertNotIn("detections", response.json())
        self.assertEqual(self.client.get("/health").status_code, 200)

    def test_inference_failure_is_sanitized(self):
        self.mock_predict.side_effect = RuntimeError("secret internal path")
        response = self.upload()
        self.assertEqual(response.status_code, 500)
        self.assertNotIn("secret", response.text)
        self.assertNotIn("detections", response.json())

    def test_busy_is_retryable(self):
        lock = self.app.state.detector._inference_lock
        with lock:
            response = self.upload()
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.headers["retry-after"], "2")
        self.mock_predict.assert_not_called()

    def test_invalid_detector_outputs_fail_closed(self):
        for row in ([0, 0, 10, 10, 0.5, 4], [10, 0, 0, 10, 0.5, 0],
                    [0, 0, 101, 10, 0.5, 0], [0, 0, 10, 10, float("nan"), 0],
                    [0, 0, 10, 10, 1.1, 0], [0, 0, 10, 10, 0.5, 0.5]):
            with self.subTest(row=row):
                self.mock_predict.return_value = [row]
                self.assertEqual(self.upload().status_code, 500)

    def test_cors_post_preflight(self):
        response = self.client.options("/api/v1/detect", headers={"Origin": "http://localhost:5173",
                                     "Access-Control-Request-Method": "POST"})
        self.assertEqual(response.status_code, 200)
        self.assertIn("POST", response.headers["access-control-allow-methods"])

    def test_openapi_documents_multipart_and_output(self):
        schema = self.client.get("/openapi.json").json()
        operation = schema["paths"]["/api/v1/detect"]["post"]
        self.assertIn("multipart/form-data", operation["requestBody"]["content"])
        self.assertIn("503", operation["responses"])
        self.assertEqual(operation["responses"]["200"]["content"]["application/json"]["schema"]["$ref"],
                         "#/components/schemas/DetectionResponse")


class PreprocessingAndServiceTests(unittest.TestCase):
    def test_letterbox_rgb_normalization_and_padding(self):
        rgb = np.zeros((100, 200, 3), dtype=np.uint8)
        rgb[:, :, 0] = 255
        array, gain, pad = letterbox(DecodedImage(rgb, 200, 100))
        self.assertEqual(array.shape, (1, 3, 640, 640))
        self.assertEqual(array.dtype, np.float32)
        self.assertEqual(gain, 3.2)
        self.assertEqual(pad, (0, 160))
        self.assertEqual(array[0, 0, 320, 320], 1)
        self.assertEqual(array[0, 2, 320, 320], 0)
        self.assertAlmostEqual(float(array[0, 0, 0, 0]), 114/255)

    def test_exif_orientation(self):
        with Image.new("RGB", (20, 10)) as image:
            exif = Image.Exif(); exif[274] = 6
            buffer = io.BytesIO(); image.save(buffer, "JPEG", exif=exif)
        decoded = decode_image(buffer.getvalue(), "image/jpeg")
        self.assertEqual((decoded.width, decoded.height), (10, 20))

    def test_severity_configurable_and_class_floors(self):
        service = DetectionService(AIConfig())
        self.assertEqual([service.severity(0, a) for a in (0.001, 0.01, 0.05, 0.15)],
                         ["low", "medium", "high", "critical"])
        self.assertEqual(service.severity(3, 0.001), "medium")
        self.assertEqual(service.severity(2, 0.001), "medium")
        changed = DetectionService(AIConfig(medium_area=0.1, high_area=0.2, critical_area=0.3))
        self.assertEqual(changed.severity(0, 0.05), "low")

    def test_invalid_ai_configuration_rejected(self):
        for kwargs in ({"confidence": 0}, {"iou": 2}, {"medium_area": 0.2},
                       {"threads": 0}, {"confidence": float("nan")}):
            with self.subTest(kwargs=kwargs), self.assertRaises(ValueError):
                AIConfig(**kwargs)

    def test_missing_checkpoint_failure_cached(self):
        with tempfile.TemporaryDirectory() as directory:
            loader = ModelLoader(AIConfig(model_path=Path(directory)/"missing.safetensors"))
            with patch.object(Path, "read_bytes", side_effect=FileNotFoundError) as read:
                for _ in range(2):
                    with self.assertRaises(ModelUnavailable): loader.get()
                self.assertEqual(read.call_count, 1)

    def test_tampered_checkpoint_rejected_before_deserialization(self):
        loader = ModelLoader(AIConfig())
        with patch.object(Path, "read_bytes", return_value=b"arbitrary executable pickle"), self.assertRaises(ModelUnavailable):
            loader.get()
        self.assertIsNone(loader._model)

    def test_cached_model_identity(self):
        loader = ModelLoader(AIConfig())
        sentinel = object(); loader._model = sentinel
        self.assertIs(loader.get(), sentinel)
        self.assertIs(loader.get(), sentinel)

    def test_mocked_raw_model_letterbox_inverse_and_nms(self):
        # Fixture tensors only: exercises real postprocessing, NOT model accuracy.
        import torch
        # Original 200x100 letterboxes to 640x640, pad y=160.
        # Desired original box [10,20,60,70] -> xywh [112,304,160,160].
        raw = torch.zeros((1, 8, 10))
        raw[0, :4, 0] = torch.tensor([112, 304, 160, 160])
        raw[0, 7, 0] = 0.8125
        raw[0, :, 1] = raw[0, :, 0]  # Duplicate should be suppressed.
        raw[0, 7, 1] = 0.7
        model = Mock(return_value=raw)
        service = DetectionService(AIConfig(), loader=Mock(get=Mock(return_value=model)))
        image = DecodedImage(np.zeros((100,200,3), dtype=np.uint8), 200, 100)
        response = service.detect(image)
        self.assertEqual(len(response["detections"]), 1)
        detection = response["detections"][0]
        self.assertEqual(detection["class_code"], "D40")
        self.assertEqual(detection["confidence"], 0.8125)
        for key, expected in zip(("x1", "y1", "x2", "y2"), (10, 20, 60, 70)):
            self.assertAlmostEqual(detection["bbox"][key], expected, places=4)
        tensor = model.call_args.args[0]
        self.assertEqual(tuple(tensor.shape), (1,3,640,640))

    def test_chunked_body_limit_without_content_length(self):
        reached = []
        async def downstream(scope, receive, send): reached.append(True)
        messages = iter([{"type": "http.request", "body": b"x"*(6*1024*1024), "more_body": True},
                         {"type": "http.request", "body": b"x"*(6*1024*1024), "more_body": False}])
        async def receive(): return next(messages)
        sent = []
        async def send(message): sent.append(message)
        asyncio.run(DetectionBodyLimit(downstream)({"type":"http", "path":"/api/v1/detect", "method":"POST", "headers":[]}, receive, send))
        self.assertFalse(reached)
        self.assertEqual(sent[0]["status"], 413)


@unittest.skipUnless(os.getenv("RUN_REAL_AI_TESTS") == "1", "Opt-in real weights/photo CPU inference")
class RealInferenceTests(unittest.TestCase):
    def test_actual_road_photo_twice_with_single_strictly_loaded_model(self):
        app = create_app(SETTINGS)
        with TestClient(app) as client:
            results = []
            models = []
            for _ in range(2):
                response = client.post("/api/v1/detect", files={"image": (FIXTURE.name, FIXTURE.read_bytes(), "image/jpeg")})
                self.assertEqual(response.status_code, 200, response.text)
                results.append(response.json())
                models.append(app.state.detector.loader._model)
            self.assertIs(models[0], models[1])
            self.assertEqual(results[0], results[1])
            self.assertEqual(results[0]["model_sha256"], MODEL_SHA256)
            self.assertGreater(results[0]["summary"]["total_detections"], 0)
            for detection in results[0]["detections"]:
                self.assertEqual(CLASSES[detection["class_id"]].code, detection["class_code"])
                bbox = detection["bbox"]
                self.assertTrue(0 <= bbox["x1"] < bbox["x2"] <= 512)
                self.assertTrue(0 <= bbox["y1"] < bbox["y2"] <= 512)


if __name__ == "__main__":
    unittest.main()
