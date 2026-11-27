# Phase 3 checkpoint — real road-damage detection

**Completed: AI backend only. STOP before Phase 4 MongoDB/report persistence and before Phase 5 frontend integration.** The existing React UI, Axios settings, Vite proxy and demo/live behavior were preserved byte-for-byte. No report endpoints, GridFS operations, report records or authentication were added. MongoDB still reports `not_configured`; no Atlas persistence claim is made.

## Verified model source and architecture

| Item | Actual implementation |
| --- | --- |
| Publisher/repository | DetectionBench author dronefreak: https://huggingface.co/dronefreak/rdd2022-yolov8n |
| Immutable revision | `8f55222cb7a3e4a9945f6f7543d0583032c60a43` |
| Downloaded artifact | `model.safetensors`, **6,077,072 bytes** |
| Local filename | `backend/models/rdd2022-yolov8n.safetensors` |
| SHA-256 | `e256a706e193e0f4fa1cf01f92326bb0fcfb0ff1819a6d1de8f12e721dfd3a3b` |
| Architecture | Ultralytics YOLOv8n detection architecture, 4-class Detect head, **3,011,628 parameters** |
| Loading | Installed Ultralytics 8.4.220 architecture YAML, nano scale, `nc=4`; Safetensors `load`; **strict=True** state-dict load, all keys/shapes matched; CPU float32/eval/inference_mode |
| Source metadata | Safetensors declares `format=pt`, `source_file=best.pt`, `extracted=['model'] -> DetectionModel.state_dict()` |
| Source licence declaration | Model card/Hub metadata: **AGPL-3.0**; Ultralytics AGPL-3.0 text included under `docs/licenses/` |
| Source training recipe | Publisher card: RDD2022, 50 epochs, 640 pixels, Adam, seed 0; archived upstream training args and cards in `docs/evidence/phase3/` |
| No generic COCO fallback | Architecture initialization is immediately overwritten with the verified strict four-class road-damage weights. No COCO weights, random-weight inference, `.pt` deserialization, remote code or runtime checkpoint download |

The selected artifact is a **third-party fine-tune**, not an official Sekilab release or a model independently certified for safety. Source identity, pinned artifact bytes, architecture compatibility, head size, source taxonomy and licence declarations were checked. The complete historical training run, original YOLO conversion/split and publisher accuracy metrics were not independently audited. The publisher's benchmark is a re-split of publicly labelled data, not the official CRDDC2022 hidden test leaderboard. No publisher accuracy number is presented as our measurement.

Training taxonomy source, inspected at immutable commit `66771615fa4660100e6d8dea5b277cfca2d290bd`:
- https://github.com/dronefreak/DetectionBench/blob/66771615fa4660100e6d8dea5b277cfca2d290bd/src/detectionbench/datasets/rdd2022.py
- https://github.com/dronefreak/DetectionBench/blob/66771615fa4660100e6d8dea5b277cfca2d290bd/configs/dataset/rdd2022.yaml

The tensor header verifies a four-score head but does not itself carry class names. **Ordering is taken from that pinned publisher training adapter/config and corroborated by the linked dataset card**, not guessed from COCO IDs.

| Class ID | Code | API class name |
| --- | --- | --- |
| 0 | D00 | `longitudinal_crack` |
| 1 | D10 | `transverse_crack` |
| 2 | D20 | `alligator_crack` |
| 3 | D40 | `pothole` |

Only those four classes are supported. Repairs/manholes/other damage are not inferred as these labels.

### Licence and attribution boundary

The model publisher declares AGPL-3.0, as does the Ultralytics dependency. Preserve notices and evaluate corresponding-source/network-service and redistribution obligations before deployment; this is **not** a proprietary-use or legal-compliance clearance. No blanket relicensing of the pre-existing project is implied. The RDD2022 dataset and included real photo are attributed to **Deeksha Arya, Hiroya Maeda, Sanjay Kumar Ghosh, Durga Toshniwal and Yoshihide Sekimoto** and contributing institutions, with **CC BY-SA 4.0** terms. See [fixture attribution](../backend/tests/fixtures/ATTRIBUTION.md), [upstream dataset card](evidence/phase3/upstream-dataset-card.md), https://github.com/sekilab/RoadDamageDetector and https://arxiv.org/abs/2209.08538. Model and dataset licences are documented separately; any downstream implications require review.

## Actual-photo inference evidence — NOT mocked

Input: the unaltered 512×512 RDD2022 road-surface photo `China_Drone_000008.jpg`, from the publisher's test re-split. SHA-256 `a9754681705e659d7ba568ce813d40029bf4bb8cdd24bca88df510cb94bd3b46`. Pinned source and conversion limitations are in its attribution file.

- Real `POST /api/v1/detect` via FastAPI TestClient: **HTTP 200**.
- Real Uvicorn HTTP request on port 8000: **HTTP 200**, exact JSON matched.
- Real request through the **unchanged Vite `/api-proxy`** on port 5173: **HTTP 200**, exact JSON matched.
- Repeated actual-photo request returned the same JSON and reused the exact cached model object.
- CPU, 640-square RGB letterbox, confidence 0.25, class-aware NMS IoU 0.7, max 100 detections.

| Actual finding | Actual confidence | Original oriented-pixel box `(x1,y1,x2,y2)` | Heuristic estimate |
| --- | --- | --- | --- |
| D10 transverse crack | `0.5361812710762024` | `(42.469627380371094, 342.4845275878906, 381.21734619140625, 457.1424865722656)` | high |
| D00 longitudinal crack | `0.40451595187187195` | `(61.93425369262695, 341.73455810546875, 372.24127197265625, 456.6128845214844)` | high |

**Important observation:** these are overlapping cross-class hypotheses on the same visible crack, not two confirmed independent defects. The publisher-converted label file contains one D10 annotation. Class-aware NMS does not suppress a competing class label. Results are preserved honestly; a human must review them. This single-photo smoke test does not establish accuracy, recall, pothole performance, Indian-road generalization or an engineering assessment.

Evidence:
- [Unrounded response](evidence/phase3/real-inference.json)
- [Real HTTP response](evidence/phase3/http-inference.json) / [Vite proxy response](evidence/phase3/proxy-inference.json)
- [Execution/version/cache metadata](evidence/phase3/execution.json)
- [Actual prediction overlay](evidence/phase3/real-inference-overlay.jpg) — annotation added to source photo, CC BY-SA 4.0, not ground truth
- [Generated OpenAPI snapshot](evidence/phase3/openapi.json)

Reproduce from `backend/`:

```bash
python scripts/download_model.py  # optional: archive already includes verified weights
python scripts/verify_real_inference.py
RUN_REAL_AI_TESTS=1 python -m unittest discover -s tests -v
python -m pip check
# With server running:
curl --fail -F 'image=@tests/fixtures/China_Drone_000008.jpg;type=image/jpeg' http://localhost:8000/api/v1/detect
```

## Validation, concurrency and failure behavior

- JPEG/PNG/WebP only; required matching MIME, signature and Pillow decoder format; verify and full decode reject corrupt/truncated files.
- Empty: 400; unsupported/mismatched/animated format: 415; missing multipart `image`: 422; >10 MiB image, >20MP decoded dimensions or >10 MiB +64 KiB multipart body: 413.
- Body size enforced before multipart parsing, including chunked bodies with no Content-Length. File content additionally read with a hard bound. Filenames are never used as paths or logged.
- EXIF orientation applied before RGB conversion; normalized float32 NCHW letterbox uses OpenCV interpolation/padding 114. Coordinates inverted and clipped to oriented original dimensions.
- Hash verified before safe tensor loading; no arbitrary executable checkpoints. One cached lazy model per application/worker; failed load cached until process restart. Missing/corrupt/mismatched checkpoint: sanitized 503, health still works. Inference failure/invalid output: sanitized 500, no detections invented. Busy worker: 503 with Retry-After.
- Blocking decode/inference runs in FastAPI's threadpool. A lock prevents simultaneous mutable model inference per worker; competing work is rejected rather than unboundedly queued. This is **not** a global rate limiter.
- Uses bounded memory multipart buffering and standard UploadFile; Starlette may spool files >1 MiB to its temporary directory. Files are closed in `finally` and parser cleanup; no manually named/persistent inference image files are created. Reverse-proxy timeouts/request/concurrency limits remain necessary to prevent slow-upload/many-client exhaustion.
- No image content, filenames, checkpoint paths, exception text or credentials are logged by the detector. Detection does not save the user's image, findings or coordinates to a database.

## Transparent severity — NOT engineering validated

`bbox_area_heuristic_v1` uses box area / oriented image area:
- below 0.01: low; ≥0.01: medium; ≥0.05: high; ≥0.15: critical;
- D20/D40 receive a minimum of medium;
- thresholds are configurable through `AI_SEVERITY_*_AREA`; all thresholds and warning are returned in each success response;
- confidence is not used as a measure of physical severity;
- perspective, crop, distance and overlapping boxes can make the heuristic misleading. No depth, centimetres, structural diagnosis or official priority is measured. Highest severity is null if no detections.

## Verified tests and preserved frontend

- **45 backend tests passed** with real tests enabled: 12 original infrastructure tests +32 new unit/API tests +1 real-photo test (two actual inference calls).
- The 32 new unit/API tests explicitly mock prediction rows or raw tensors where indicated. They cover supported formats, photo decoding, four mappings, unaltered confidences, bboxes/inverse letterbox/NMS, empty detections, invalid/empty/truncated/oversized/animated images, decoded dimension limit, filename safety, missing fields, chunked size limits, bad detector outputs, model integrity/cache/failure, concurrency, configurable severity, EXIF, POST CORS and OpenAPI. Mocked results are not AI validation evidence.
- `python -m pip check`: **No broken requirements found**.
- Frontend: **10/10 unit tests**, TypeScript check and production build passed (2,353 modules, no bundle warnings).
- Existing upstream Starlette TestClient/HTTPX deprecation warning remains; no runtime inference failure.
- Frontend source/package lock/config/env were compared to the Phase 2 ZIP: unchanged. Browser workflow/accessibility checks from Phase 2 were not rerun; they remain historical, not newly claimed.

## Files added/changed

Added:
- `backend/app/ai/{__init__,class_mapping,preprocessing,model_loader,detection_service}.py`
- `backend/app/api/routes/detection.py`, `backend/app/schemas/detection.py`
- `backend/models/rdd2022-yolov8n.safetensors`, `backend/models/manifest.json`
- `backend/scripts/{download_model,verify_real_inference}.py`
- `backend/tests/test_detection.py`, `backend/tests/fixtures/{China_Drone_000008.jpg,China_Drone_000008.txt,ATTRIBUTION.md}`
- `docs/phase3-verification.md`, `docs/evidence/phase3/*`, `docs/licenses/Ultralytics-AGPL-3.0.txt`

Changed:
- `backend/app/main.py`: detector instance/router, bounded-body middleware, POST CORS, accurate API description/version; old health/database lifecycle unchanged.
- `backend/{requirements.txt,requirements-lock.txt,.env.example}`: pinned AI/image/multipart dependencies and documented configuration.
- `README.md`, `docs/{architecture,frontend-api-contract,dependencies,project-tree.txt}`: current Phase 3 state, source/licence/setup/API/testing/limits.

**Checkpoint:** Phase 4 is not started. No Atlas connection verification, report collection/indexes, GridFS, CRUD/stats/status persistence or database UI claims. Phase 5 must explicitly reconcile the old frontend's flat report shape/full-list assumptions and `{id}/status` path with the requested paginated/nested report schema, `{report_id}` path, `under_review`, stats and detection boxes. Preserve explicit demo opt-in and fail visibly in live mode. Review this checkpoint before proceeding.
