# Architecture — Phase 4/5 implementation

**Actual Atlas connection/persistence and full real-database browser acceptance remain blocked by missing private configuration.** Runtime has no mock-database fallback. Phase 3 model weights, all `app/ai` modules, detection schema, original Axios instance and Vite configuration were preserved byte-for-byte against the Phase 3 archive.

## Application boundaries

```text
React routes → existing ReportsProvider / ConnectionProvider
  → services/reports.ts (typed API functions using preserved Axios)
    → services/contracts.ts (runtime validation, snake/nested → domain adapter)
      → existing same-origin Vite /api-proxy → FastAPI

FastAPI lifespan
  ├── DatabaseConnection (one MongoClient, bounded timeouts/pool, ping, shutdown close)
  ├── ReportStore (lazy indexes, acknowledged writes, atomic single-document updates)
  │   └── ImageStorage → GridFS fs.files/fs.chunks
  └── DetectionService (one cached lazy verified model per application/worker)

POST detect: bounded multipart → validated decoded image → trusted detector → JSON
POST reports: bounded multipart → validated fields/image → DB readiness/idempotency
              → trusted detector ONCE → GridFS original bytes → report insert/read-back
GET/PATCH reports, image, stats: repository → actual MongoDB, no in-memory substitution
```

## Preserved detector

`ai/{model_loader,preprocessing,detection_service,class_mapping}.py` remains the Phase 3 implementation: hash-pinned Safetensors, installed YOLOv8n architecture/nc=4, strict state-dict, RGB/EXIF/640 letterbox, CPU inference_mode, class-aware NMS, oriented-image coordinate inversion, checked output and configurable bbox-area severity heuristic. No COCO fallback, remote code, `.pt` deserialization or training. `POST /detect` does not require MongoDB. Full immutable source, taxonomy, licence declarations and real-photo evidence: [Phase 3 verification](phase3-verification.md).

The upload-body guard was extended to `/reports` without changing detection behavior. JPEG/PNG/WebP signatures/MIME/decode and 10 MiB/20MP limits are reused. Blocking decode, inference, database and GridFS work runs off the event loop. A per-worker inference lock returns retryable 503 rather than queueing unbounded model work. This is not a deployment-wide rate limiter.

## Database lifecycle

`Settings` still reads backend-only `MONGODB_URI`/`DATABASE_NAME`. No frontend URI or database credentials are emitted. Missing/unreachable configuration is nonfatal to process startup. Current database status performs ping; report operations also ping and handle failures with sanitized 503. MongoClient is reused with a bounded pool, selection/connect/socket timeouts, timezone-aware BSON reads, retryable writes and majority write concern; shutdown closes it.

`ReportStore.database()` lazily ensures a unique `report_id` index and `created_at`, `status`, `category`, `severity` indexes after real readiness. GridFS creates its native collections/indexes when used. No GeoJSON/2dsphere index is created because location is explicit latitude/longitude, not GeoJSON.

Reports use UUID strings, BSON ObjectId GridFS references and UTC BSON datetimes. Response serialization excludes MongoDB `_id`, GridFS IDs and internal request fingerprints. Image URLs resolve by report UUID, not arbitrary internal IDs. Stored report category/severity are **manual observations**, separately labelled from completed server-generated findings, including successful zero-detection outcomes.

## Persistence and failure semantics

1. Pydantic/form validation, duplicate/unknown-field rejection and bounded image decoding.
2. Check actual database readiness. Optional UUID `Idempotency-Key` becomes the stable report UUID; compare a server-computed image/fields fingerprint on retry. Same key with changed contents gives 409.
3. Run the preserved server detector once for a new report. A browser preview is a separate call and never trusted/sent back. Model unavailable/busy returns 503; inference failure returns 500 before any image/report save.
4. Store original image bytes in GridFS using a generated UUID filename, MIME/length/hash metadata.
5. Insert the report with the generated findings and majority acknowledgement; read back BSON-normalized data before success. Duplicate UUID races remove their redundant image and return the existing matching report.
6. Confirmed insertion failure deletes the uploaded image. Ambiguous write outcomes are reconciled by report UUID before cleanup. If network/cleanup fails, operator reconciliation can be necessary. **No transaction or crash-proof orphan-free guarantee is claimed.**

PATCH is an atomic `find_one_and_update` on one report: status and updated_at change together. No immutable status history is implemented. The route/UI explicitly disclose missing authorization. A public admin page is not access control.

## Statistics and pagination

`GET /reports` validates page/limit/category/severity/status and uses a `$facet` aggregation for page results and total. Sort is creation time with UUID tie-breaker; projections hide internal identifiers. It is not a snapshot spanning several HTTP pages.

`GET /stats` uses MongoDB aggregation facets for status/category/severity distributions, UTC creation dates, last-update dates of currently resolved reports and average elapsed hours for currently resolved records. Optional `days` scopes by creation cohort. Rate, total/pending/under_review/in_progress/resolved/critical counts come from those actual aggregate values. Timeline/resolution is not proof of repair or a historical audit.

## Frontend integration without redesign

- Preserved BrowserRouter layouts/pages, responsive shell, lazy map/charts, focus behavior, self-hosted Inter and original frontend tests.
- `services/reports.ts` owns capability discovery and all report/detection/statistics HTTP calls. Original `services/api.ts` and Vite proxy remain unchanged. Only detector/create calls override the existing 8-second timeout to 60 seconds for CPU inference/upload. Calls support cancellation where appropriate; raw network operations are not scattered into pages.
- `services/contracts.ts` validates UUIDs, nested locations, enum keys, dates, image paths, matching class IDs/codes/names, confidences, boxes/counts/highest severity and distribution totals. Invalid results surface errors, never fake success/demo fallback.
- Domain types keep existing flat UI fields; the adapter translates persisted snake_case/nested responses. New live categories coexist with legacy categories **only for preserved synthetic demo records**. Form submission uses only backend-supported live categories. `under_review` is added consistently.
- `ReportsProvider` loads paginated reports completely (maximum 5,000) plus independent server statistics for live mode. Incomplete, duplicate, changing or oversized workspaces fail visibly. Dashboard/admin use server statistics. Analytics requests server date-scoped aggregates; it computes local aggregates only for explicitly selected demo data.
- `ReportIssuePage` keeps upload/GPS/draft/review behavior and adds title, cancellable actual AI preview, empty/error/busy states and `DetectionPanel`. Image changes/mode changes cancel old analysis and clear stale results. Submission carries only manual fields/image and a stable retry key; success navigation follows a validated server response.
- `DetectionPanel` renders actual labels/confidence/severity/count, SVG boxes scaled to the oriented original dimensions, model identity and unvalidated-heuristic warnings. Cross-class overlaps are not counted as confirmed independent defects.
- `ReportDetailsPage` uses stored image/details and server findings; missing data/image has explicit states. Only creation/last-update timestamps are shown.
- Existing Leaflet map fits stored coordinates and supports category/severity/status filters/popups/details. OSM failures retain report coordinates/list with disclosure. Default view is not a fabricated report location.
- Admin search/filter/export/details and confirmed PATCH refresh are wired. Live endpoint is unauthenticated and warned about; no municipal authority action is claimed.

## Demo/live separation

Fresh tabs start live; explicit preference is session-local. Demo reports remain the original synthetic set; mutations are in memory, reset on reload and do not write to MongoDB. The form disables live submit and analysis while demo mode is selected. Switching mode aborts pending analysis/list requests and clears stale result displays. Failed live responses never select demo automatically or turn failure into an empty-success dataset.

## Verification and production boundary

See [stage report](phase45-verification.md) for real versus mocked tests and pending Atlas acceptance. Test-only mongomock is not imported by application code. Dedicated Atlas tests require explicit opt-in/test URI and a protected database-name prefix; no application/production URI fallback or drop_database operation exists.

Production still needs authenticated/authorized administration, rate limits, slow-upload/request deadlines, data retention/deletion/moderation, privacy controls for original EXIF/images, real reverse proxy/HTTPS/SPA fallback and operational monitoring. CORS does not provide those protections. AGPL/CC BY-SA obligations are documented separately; no proprietary-use or legal-compliance clearance is claimed.
