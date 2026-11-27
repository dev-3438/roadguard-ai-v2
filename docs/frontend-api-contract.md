# API and frontend contract — Phase 4/5

The original Axios instance/URL/proxy is preserved. `services/reports.ts` is the report/detection/statistics HTTP boundary; `services/contracts.ts` validates data and adapts the API's nested/snake_case report into the preserved flat UI domain model. No live synthetic fallback exists. **Atlas-backed execution is not yet verified in this workspace.**

## Shared enums

- Category: `pothole | longitudinal_crack | transverse_crack | alligator_crack | other`.
- Severity: `low | medium | high | critical`.
- Status: `pending | under_review | in_progress | resolved | rejected`.
- Model taxonomy: 0 D00 longitudinal_crack, 1 D10 transverse_crack, 2 D20 alligator_crack, 3 D40 pothole. `other` is manual only.

Legacy frontend categories (`road_crack`, `damaged_road`, `surface_damage`, `damaged_manhole`) remain solely to render the original synthetic demonstration records; they are not accepted for new backend reports.

## Health and readiness

Preserved `/`, `/health`, `/api/v1/test`, `/docs`, `/redoc`, `/openapi.json`. Health is process liveness, not database/model readiness. `GET /api/v1/database/status` performs a bounded real ping and returns sanitized `not_configured`, `connected`, or `unavailable` plus message. Credentials are never returned.

## Detection — preserved POST `/api/v1/detect`

Required multipart field `image`, JPEG/PNG/WebP ≤10 MiB, decoded ≤20MP, matching MIME/signature/decoder, no animation. This endpoint performs genuine inference independently of MongoDB; it neither creates a report nor stores an image. The browser must set its own multipart boundary.

```ts
interface DetectionAnalysis {
  model: string; model_sha256: string;
  image: { width: number; height: number; coordinates: 'exif_oriented_pixels' };
  detections: {
    class_id: 0 | 1 | 2 | 3;
    class_code: 'D00' | 'D10' | 'D20' | 'D40';
    class_name: 'longitudinal_crack' | 'transverse_crack' | 'alligator_crack' | 'pothole';
    confidence: number; // actual [0,1] score, not physical severity
    bbox: {x1:number; y1:number; x2:number; y2:number};
    estimated_severity: 'low' | 'medium' | 'high' | 'critical';
    bbox_area_ratio: number;
  }[];
  summary: { total_detections:number; highest_severity: Severity | null };
  severity_method: {
    name:'bbox_area_heuristic_v1'; engineering_validated:false;
    area_thresholds:{medium:number; high:number; critical:number};
    medium_floor_classes:string[]; warning:string;
  };
}
```

The actual API response also includes `success:true` and `inference` configuration (confidence/IoU/input_size/device/max_detections). The frontend validates success and maps the shared analysis fields. Empty findings mean count 0/highest null, not proof of a safe road. Model unavailable/busy is 503, not a fake empty response. Boxes reference EXIF-oriented original pixels. [Actual unrounded response](evidence/phase3/real-inference.json), [source/licence](phase3-verification.md).

## Create — POST `/api/v1/reports`

Multipart fields, each exactly once; unknown/duplicate fields are rejected:

| Field | Validation |
| --- | --- |
| `image` | Required original photo with same validation/limits as detection |
| `title` | Trimmed 3–150 characters |
| `description` | Trimmed 20–2,000 characters |
| `category` | Category enum (citizen manual observation) |
| `severity` | Severity enum (citizen manual observation) |
| `latitude` | Finite −90…90, including 0 |
| `longitude` | Finite −180…180, including 0 |

Optional header `Idempotency-Key: <UUID>`. A server-computed fields+image fingerprint is compared against the same report UUID. Same key/body returns the stored report; same key with different contents returns 409. UI retries reuse their unchanged current-form key. Reloads/new keys are not content-based duplicate prevention. A successful create/retry returns **201** with the persisted report read back after acknowledgement.

`detection`, `confidence`, `status`, client IDs/timestamps/GridFS IDs are not accepted form fields. The backend validates, checks DB readiness, runs the trusted model once for a new create, saves original image bytes in GridFS, inserts the report and reads it back. A preview through `/detect` is a separate convenience call; it is neither reused nor trusted as persisted AI evidence.

No-detection reports require the same manual category/severity and return `observation_source: manual_observation` with completed, explicitly empty server findings. AI unavailable/busy/failure is a service error, not silent manual-only success. No separate AI-unavailable manual bypass is implemented.

```ts
interface PersistedReport {
  report_id: string; // UUID string
  title: string; description: string;
  category: Category; severity: Severity; status: Status;
  location: {latitude:number; longitude:number};
  image_url: string; // /api/v1/reports/<UUID>/image
  observation_source: 'manual_observation';
  detection: {
    status:'completed'; model:string; model_sha256:string;
    detections: DetectionAnalysis['detections'];
    total_detections:number; highest_severity:Severity|null;
    severity_method:DetectionAnalysis['severity_method'];
    image:DetectionAnalysis['image'];
  };
  created_at:string; updated_at:string; // UTC ISO-8601 responses; BSON dates in DB
}
```

MongoDB `_id`, `image_file_id` (BSON ObjectId) and internal request digest are not exposed. Response category/severity remain manual, separate from each finding's estimated severity. No government forwarding occurs.

GridFS compensation deletes images after confirmed failed inserts. Ambiguous network outcomes are reconciled first; failed reconciliation/cleanup/crashes can require operator orphan cleanup. **No multi-document transaction guarantee is implemented or claimed.**

## List — GET `/api/v1/reports`

Query: `page` default 1, range 1–100000; `limit` default 20, range 1–100; optional enum `category`, `severity`, `status` combined with AND.

```ts
{results: PersistedReport[]; total:number; page:number; limit:number; total_pages:number}
```

Sort: `created_at` descending then report UUID. Empty collection: results [], total 0, total_pages 0. Out-of-range page can validly return no results while retaining total/page metadata. A MongoDB aggregation facet calculates page/total from the same input; there is no cross-page HTTP snapshot.

The current workspace loads all pages, maximum 5,000 records, for the existing client-filterable map/search/export architecture. It rejects inconsistent page lengths/totals, duplicates and oversized datasets rather than silently truncating data or inventing totals. Server-side search/geospatial pagination is needed for larger deployments.

## Detail — GET `/api/v1/reports/{report_id}`

Validated UUID → full persisted report; valid missing UUID →404, malformed UUID →422. Current adapter recognizes the exact OpenAPI `{report_id}` keys. The old `{id}/status` contract is no longer used.

## Status — PATCH `/api/v1/reports/{report_id}`

```json
{"status":"under_review"}
```

Only the status field is accepted; unknown fields/statuses →422. Atomic per-document status+updated_at mutation returns the updated report. No imaginary assignment, inspection, repair event or immutable history is generated. The UI confirms success only after valid matching UUID/status response and then refreshes report/statistics data.

**UNAUTHENTICATED ADMIN PREVIEW:** no role/login enforcement exists; any caller with API access can update status. CORS/UI labels do not protect the endpoint. Protect this before public deployment or use with real citizen data. No official civic authority action is claimed.

## Image — GET `/api/v1/reports/{report_id}/image`

Resolve the report's GridFS reference, read bounded original bytes and return stored validated `image/jpeg`, `image/png` or `image/webp`, inline generated response filename, `X-Content-Type-Options:nosniff`, private short caching. Missing report/image →404. No arbitrary GridFS ID/path lookup, base64 document storage or untrusted storage filename. Original bytes can retain EXIF; privacy/retention controls remain necessary.

UI image paths use the preserved configured base URL, retaining the hosted `/api-proxy` prefix. `getReportImage()` also exposes a typed Blob service for consumers; details currently render the validated same-API URL directly with explicit load-error handling.

## Statistics — GET `/api/v1/stats`

Optional `days` (1–3650) scopes records by `created_at >= now-days`; default all records. Aggregates come exclusively from MongoDB:

```ts
{
 total_reports:number; pending_reports:number; under_review_reports:number;
 in_progress_reports:number; resolved_reports:number; critical_reports:number;
 category_distribution:Record<Category,number>; // zero-count groups may be omitted
 severity_distribution:Record<Severity,number>;
 status_distribution:Record<Status,number>;
 resolution_statistics:{
   resolved:number; resolution_rate:number; // fraction 0–1
   average_hours:number|null;
   method:string;
 };
 recent_report_counts:{date:string; reports:number; resolved:number}[];
 scope_days:number|null;
}
```

UTC date buckets cover available creation dates plus last-update dates of currently resolved reports, not only the first report page. Resolution hours are updated_at − created_at for currently resolved records; not independently verified repair duration/history. The frontend validates distribution totals, key enums, counters and timeline values, then supplies the existing Recharts view models. Live analytics date ranges request `/stats?days=...`; local aggregation is reserved for labelled demo records.

## Errors, cancellation, deployment

- Errors use `detail` (FastAPI field validation can be a structured array).
- 400 empty/corrupt image; 413 image/body/dimension limit; 415 unsupported/mismatched/animated image; 422 invalid fields/queries/UUID; 404 missing report/image; 409 retry-key conflict; sanitized 503 unavailable persistence/model/busy detector; sanitized 500 inference/unexpected failure.
- A write timeout is not proof a write failed. Retry an unchanged form with the same key; no client optimistic success or automatic create retry is performed.
- Requests support cancellation where applicable; stale/aborted preview results are not applied. Existing default Axios timeout stays 8s; create/detect override 60s for CPU inference/upload.
- CORS allows GET/POST/PATCH and Content-Type/Accept/Idempotency-Key only for configured origins. No authentication is implied. Production requires a real HTTPS proxy/API origin and SPA fallback; Vite proxy is dev-only.
- Synthetic demo records never enter live API analytics or write requests. Errors remain errors; missing data is not a zero-report success.
