# RoadGuard AI

**Making Every Road Safer With AI.** Independent CityFix Buildathon civic-tech MVP; not a government service, emergency channel or authenticated administration system.

## Current state — Phase 4 + 5 implementation, Atlas verification pending

The existing React UI now integrates with the verified RDD2022 detector and MongoDB/GridFS report APIs. **The implementation has been run and tested, but live Atlas persistence and the complete citizen-to-database acceptance flow are NOT verified:** no `MONGODB_URI` or `MONGODB_TEST_URI` has been supplied in this workspace. A real Atlas test was explicitly attempted and failed its configuration safety check before connecting/writing. Do not confuse mocked database/browser tests with real persistence.

- [Phase 4–5 stage report, evidence and remaining acceptance](docs/phase45-verification.md)
- [API contract](docs/frontend-api-contract.md) · [Architecture](docs/architecture.md) · [Dependencies](docs/dependencies.md)
- [Phase 3 verified model source/licence/inference](docs/phase3-verification.md)

### What is implemented

- Preserved React 19/TypeScript/Vite/Tailwind 4 routing, responsive shell, Axios instance, Vite proxy, image validation, explicit demo/live mode, map, charts and original frontend unit tests.
- Actual AI preview: upload → **Analyze Road Damage** → real labels/confidences/oriented-pixel boxes, estimated severity, count, no-detection and error states. Analysis is independent of MongoDB.
- Report form: title, 20–2,000-character description, manual category/severity, opt-in GPS/manual coordinates (including zero), review, local drafts, live submission and confirmed-report navigation.
- Report creation runs the trusted server detector **once per new request**, independently of the optional browser preview. Browser detections are not sent or trusted. No-detection reports are explicitly manual observations; unavailable AI is an error, not fake empty findings.
- Reused, bounded, ping-verified PyMongo connection; unique report UUID/indexes; original image bytes in GridFS; generated filenames; compensation after confirmed failed insertion; safe original-image retrieval.
- Paginated/filterable list, detail, atomic per-document status updates and MongoDB aggregation statistics.
- Live dashboard/map/admin/analytics consume API data. Explicit demo mode uses the existing 12 synthetic records and never issues report writes or silently replaces failed live data.

**Security boundary:** the admin page and PATCH endpoint have **no authentication/authorization**. Their preview labels are not protection. Anyone who can reach this API can change status. Do not expose it publicly with real citizen data until access control, abuse protection, deployment security and privacy handling are implemented. No report is forwarded to a municipality.

## Technology and prerequisites

- React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router, Axios, Lucide, Recharts, Leaflet/React Leaflet; self-hosted Inter/OFL font.
- Python 3.13.18 on Linux x86_64 verified; FastAPI, Uvicorn, Pydantic, PyMongo, python-dotenv.
- Verified AI runtime: torch 2.9.1+cpu, torchvision 0.24.1+cpu, Ultralytics 8.4.220, Safetensors, OpenCV, Pillow, NumPy. No new npm runtime dependencies in this phase.
- Node 20.19+ (verified 20.20.2), npm 10.8.2. Other Python/platform wheel combinations have not been verified.
- Internet is needed for installation, Atlas and OpenStreetMap tiles. Model/font/UI assets are included; inference makes no external AI call or runtime model download.

## Setup

Do not overwrite an existing `.env`, put credentials in chat, or commit local configuration.

### Backend

```bash
cd roadguard-ai/backend
python -m venv .venv
source .venv/bin/activate
# Recommended CPU wheels first, avoiding unnecessary CUDA downloads:
python -m pip install torch==2.9.1+cpu torchvision==0.24.1+cpu --index-url https://download.pytorch.org/whl/cpu
python -m pip install -r requirements.txt
# Copy only when absent; then edit privately:
test -f .env || cp .env.example .env
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

PowerShell: activate `.venv\Scripts\Activate.ps1`. Use `python3` if needed. The verified model is included; if omitted deliberately, `python scripts/download_model.py` downloads only the pinned Safetensors artifact and checks its hash.

### Atlas configuration — still required

Create an Atlas deployment, least-privilege database user and network access entry for the backend host. Use TLS and narrowly scoped network access; do not open all addresses merely to bypass setup. In **backend environment only**:

```dotenv
MONGODB_URI=
DATABASE_NAME=roadguard_ai
ENVIRONMENT=development
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
# Separate least-privilege test environment; NEVER the application database:
MONGODB_TEST_URI=
MONGODB_TEST_DATABASE=roadguard_ai_test_integration
```

Set URI values privately. Restart Uvicorn after changing the environment. `GET /api/v1/database/status` performs a real bounded ping; a constructed MongoClient is not proof of a connection. Missing credentials do not crash startup: persistence/statistics return 503, while `/health` and `/detect` remain independent. Reports/indexes are created lazily after a successful ping; `fs.files`/`fs.chunks` and GridFS indexes appear on the first successful image write. No GeoJSON/2dsphere index is claimed.

### Frontend

```bash
cd roadguard-ai/frontend
npm ci
test -f .env || cp .env.example .env
npm run dev
```

Local-machine browser: the supplied example `VITE_API_URL=http://localhost:8000` is suitable. **Hosted/remote preview: leave `VITE_API_URL` blank/unset** so the preserved Axios instance uses `/api-proxy` and Vite forwards to the server's port 8000. Browser-facing code must not call its own localhost in a remote preview. Restart Vite after changes. Optional server-only `API_PROXY_TARGET` controls the upstream. Open port 5173's preview.

## APIs

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/`, `/health`, `/api/v1/test` | Preserved welcome/liveness/availability |
| GET | `/api/v1/database/status` | Current bounded MongoDB ping result |
| POST | `/api/v1/detect` | Independent real AI; required multipart `image` |
| POST | `/api/v1/reports` | Validated multipart fields + server AI + GridFS + acknowledged MongoDB insert/read-back |
| GET | `/api/v1/reports` | `page`, `limit` 1–100, `category`, `severity`, `status`; `results/total/page/limit/total_pages` |
| GET | `/api/v1/reports/{report_id}` | UUID detail |
| PATCH | `/api/v1/reports/{report_id}` | JSON `status`; **unauthenticated admin preview** |
| GET | `/api/v1/reports/{report_id}/image` | Original GridFS image with validated MIME/nosniff |
| GET | `/api/v1/stats` | Database aggregates; optional `days` creation-cohort filter |
| GET | `/docs`, `/redoc`, `/openapi.json` | Generated documentation/schema |

```bash
# From backend/:
curl --fail http://localhost:8000/api/v1/database/status
curl --fail -F 'image=@tests/fixtures/China_Drone_000008.jpg;type=image/jpeg' http://localhost:8000/api/v1/detect
# Report create requires working MongoDB; fixture coordinates are test-only:
curl --fail -F 'image=@tests/fixtures/China_Drone_000008.jpg;type=image/jpeg' \
  -F 'title=TEST ONLY road observation' -F 'description=Isolated test observation, not a citizen incident.' \
  -F 'category=transverse_crack' -F 'severity=low' -F 'latitude=0' -F 'longitude=0' \
  http://localhost:8000/api/v1/reports
```

Run test submissions only against the dedicated test deployment. Detailed payloads, idempotency and errors: [contract](docs/frontend-api-contract.md).

## UI behavior

| Route | Current integration |
| --- | --- |
| `/` | Preserved public marketing page |
| `/report` | Validated photo, optional real AI preview/boxes, title/manual fields/GPS, local draft/review, server-confirmed live submission |
| `/dashboard` | Server statistics, complete bounded report list, recent reports, categories/severity |
| `/map` | Stored coordinates, category/severity/status filters, marker/detail navigation and fit-to-visible |
| `/admin` | Explicit unauthenticated preview, search/filter/export/details, API-confirmed PATCH and refresh |
| `/analytics` | Server category/severity/status/timeline/resolution aggregates; date scopes request server statistics |
| `/reports/:id` | Stored image, description/category/manual severity, GPS, server findings/confidence, status and timestamps |

A fresh tab starts live. Demo is opt-in and labelled; its status changes stay in memory and reset on reload. No live writes are allowed from demo mode. Demonstration coordinates are not verified incidents. Failed live requests show errors, not zero-report success or demo records.

The map/admin currently load all pages for a complete client-filterable workspace, bounded to **5,000 reports**. Incomplete/duplicate/changing pagination is rejected visibly; large deployments need server-side search/map queries. Dashboard/analytics counts come from `/stats`, not the first page. List and stats are separate reads, not a multi-request snapshot.

## AI provenance and limits — preserved Phase 3

- Source: https://huggingface.co/dronefreak/rdd2022-yolov8n, revision `8f55222cb7a3e4a9945f6f7543d0583032c60a43`.
- Upstream `model.safetensors`; local `backend/models/rdd2022-yolov8n.safetensors`; SHA-256 `e256a706e193e0f4fa1cf01f92326bb0fcfb0ff1819a6d1de8f12e721dfd3a3b`.
- YOLOv8n, four-class Detect head, 3,011,628 parameters; strict safe state-dict load, cached CPU model per worker. No `.pt` pickle, generic COCO fallback, training or remote code.
- IDs: **0 D00 longitudinal, 1 D10 transverse, 2 D20 alligator cracks, 3 D40 pothole**. Other/manual categories are not model classes.
- `AI_MODEL_PATH`, `AI_CONFIDENCE=0.25`, `AI_IOU=0.7`, `AI_THREADS=2` and severity thresholds are in `.env.example`. Paths must resolve to the same verified artifact; failed loading is cached until restart.
- Severity is explicitly **not engineering validated**. Bbox/image-area thresholds: medium 0.01, high 0.05, critical 0.15; D20/D40 minimum medium. Perspective/crop can mislead it. Confidence does not measure physical severity, depth or repair priority.
- Real-photo smoke testing returned overlapping D10/D00 hypotheses; one image is not an accuracy benchmark. See unrounded [Phase 3 evidence](docs/evidence/phase3/real-inference.json).

**Licences:** model publisher and Ultralytics declare **AGPL-3.0**; review corresponding-source/network-use/redistribution obligations before deployment. No legal-compliance/proprietary-use clearance is implied or blanket relicensing of pre-existing code asserted. RDD2022/photo/overlay are attributed to Arya, Maeda, Ghosh, Toshniwal, Sekimoto and contributing institutions under **CC BY-SA 4.0**; [attribution](backend/tests/fixtures/ATTRIBUTION.md), [included licence](docs/licenses/Ultralytics-AGPL-3.0.txt). Training history/publisher benchmark metrics were not independently audited.

## Tests

```bash
# frontend/
npm run test
npm run typecheck
npm run build
# backend/ with virtual environment activated
python -m pip install -r requirements-dev.txt
python -m unittest discover -s tests -v
RUN_REAL_AI_TESTS=1 python -m unittest discover -s tests -v
python -m pip check
# Real Atlas, explicit opt-in; refuses missing/unsafe dedicated test configuration:
RUN_ATLAS_TESTS=1 python -m unittest discover -s tests -p test_atlas_integration.py -v
```

`mongomock` is **test-only** and is never an application fallback. Its GridFS/record tests and mocked aggregation output cannot establish Atlas behavior. The real Atlas test uses the dedicated test URI/database, runs real AI, checks BSON/GridFS/indexes/stats/status and reads data with a new application/MongoClient lifecycle. It cleans only its UUID record/image; it does not drop a database or restart a managed Atlas cluster. It has not passed here because configuration is absent.

`frontend/tests/integration.browser.cjs` additionally verifies real running AI and the database-unavailable path, then explicitly intercepts positive persistence HTTP responses as **browser fixtures**, not Atlas. For optional browser QA, install Playwright outside application runtime (verified `@playwright/test` 1.65.1), install Chromium, run the app, then run that script with the package on Node's module path. See the verification report for exact observed coverage and pending real end-to-end steps.

## Reliability, privacy and deployment limitations

- JPEG/PNG/WebP ≤10 MiB, ≤20MP, matching MIME/signature/full decoding; no animations. Multipart envelope ≤10 MiB +64 KiB before parsing. Standard UploadFile may temporarily spool; uploads are closed. Generated storage names never trust client paths.
- MongoDB UUID unique index plus optional UUID `Idempotency-Key` prevents duplicate records for retries with the same key. The UI reuses a key for an unchanged form during its current mount. Reload/new key can create another report; this is not perceptual duplicate detection.
- GridFS and report writes are **not a multi-document transaction**. Confirmed failed insertion compensates by deleting its image. Ambiguous network failure reconciles by report ID; if reconciliation/cleanup is itself unavailable, an orphan may require operator cleanup. No crash-proof orphan-free guarantee is claimed.
- Original image bytes may contain EXIF/personally identifying content. Obtain consent, minimize personal information, establish retention/deletion/moderation policies and protect image access before collecting real citizen data. Draft title/text/coordinates remain in localStorage; photos are not saved locally. Remove drafts on shared devices.
- GPS is requested only by a user click. Public OSM tiles expose standard tile-request data; attribution/error handling remain. No offline tile downloads.
- Use a real HTTPS reverse proxy, SPA fallback after API routes, backend-only secrets, exact allowed CORS origins, request deadlines/size limits, worker/concurrency bounds and rate limiting. Vite proxy is development-only; static `npm run preview` is not an API proxy.
- CORS is not authentication. Add authentication, role authorization, CSRF strategy where appropriate, audit logging and operational monitoring before public deployment. No fake login or municipal forwarding is implemented.
- Current activity/resolution metrics use creation and last-update timestamps/current status, not an immutable status/inspection/repair audit history.

Historical Phase 1/2/3 reports remain in `docs/`; the current implementation and outstanding Atlas acceptance are in [Phase 4–5 verification](docs/phase45-verification.md).
# roadguard-ai
# roadguard-ai-
# roadguard-ai-
# road-gaurd
# road_gaurd
