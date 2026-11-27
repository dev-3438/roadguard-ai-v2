# Phase 4 + Phase 5 implementation and verification

## Acceptance status: implemented and exercised; real Atlas acceptance BLOCKED

**No Atlas credentials have been configured in this workspace.** Initial and subsequent checks found no backend `.env`, no `MONGODB_URI` and no `MONGODB_TEST_URI`. The real database status is `not_configured`. A deliberately invoked real Atlas test failed its safety prerequisite `MONGODB_TEST_URI is required; no production URI fallback.` before making any connection/write.

Therefore **we do not claim** a successful Atlas ping, real Atlas report/GridFS/index creation, durable refresh/status persistence in Atlas, a managed database restart, or completion of the full 15-step acceptance flow. Positive persistence tests below are explicitly mocked/in-browser fixtures. The actual running AI and real database-unavailable path were separately exercised. The user chose to configure a private backend/test environment; completion is awaiting that configuration, not a request to paste credentials into chat.

## Stage A — connection and verification

Changed `backend/app/database/connection.py` and `api/routes/system.py`:
- Preserved backend-only environment configuration and optional lifecycle/shutdown close.
- Reused MongoClient, bounded pool/selection/connect/socket timeouts, timezone-aware reads, retryable writes and majority write concern.
- Current database-status ping plus readiness pings before persistence; no connectivity inferred merely from client construction.
- Missing/unavailable database is nonfatal to health/AI and produces sanitized 503 for persistence.

**Executed:** real configuration/ping check → `not_configured`; original connection success/unavailable tests use mocks and pass. No real Atlas success is claimed.

## Stage B — GridFS and report APIs

Added `database/images.py`, `database/reports.py`, `schemas/reports.py`, `api/routes/reports.py`; changed `main.py`, extended upload-body guard in `api/routes/detection.py`, added test-only `mongomock` in requirements-dev and test environment examples.

Implemented:
- `reports` documents: UUID report_id, validated manual title/description/category/severity, five-status enum, nested finite coordinates (including zero), BSON GridFS ObjectId, complete server-generated findings, UTC BSON dates.
- Lazy unique report_id and created_at/status/category/severity indexes. Native `fs.files`/`fs.chunks` storage and GridFS indexes on first image write. No claimed GeoJSON index.
- Original validated JPEG/PNG/WebP bytes, generated UUID filenames, MIME/byte/hash metadata, bounded safe image retrieval, no base64 document storage.
- Create: validate fields/image → actual DB readiness → idempotency lookup → trusted detector once → GridFS → acknowledged insert/read-back. Browser findings/unknown form fields are rejected.
- Completed empty AI findings remain explicitly distinct from manual category/severity; unavailable inference is an error and no image/report is saved.
- Same UUID retry key + same server-computed fingerprint returns existing report; conflicting contents →409. Unique index handles races; redundant GridFS upload is compensated.
- Confirmed failed insertion deletes its image; ambiguous network commit is reconciled first. Failed reconciliation/cleanup or process crash may require orphan cleanup; **no transaction/crash-proof orphan-free guarantee** is claimed.
- Paginated/filtered list, UUID detail, atomic single-document status+timestamp update, image API and MongoDB aggregate statistics.
- CORS now includes PATCH/Idempotency-Key. Admin is explicitly unauthenticated, not a protected civic console.

**Executed:** direct route/unit tests with explicit mock MongoDB/GridFS. A BSON timestamp-normalization mismatch was caught and fixed by reading back the acknowledged created document. Image cleanup, indexes, request validation, no client detections and idempotent retries pass mocked tests. Real MongoDB pipeline/Atlas/index behavior is still unverified.

## Stage C — backend tests and real Atlas attempt

Added `tests/test_reports.py` and `tests/test_atlas_integration.py`.

With `RUN_REAL_AI_TESTS=1`:
- **62 discovered tests: 61 passed, 1 skipped** (the opt-in Atlas test).
- Original Phase 1/3 infrastructure/detection tests preserved.
- New report tests cover creation/read, BSON reference/UTC dates, GridFS bytes/MIME/generated names, indexes, pagination/filters, all five statuses, malformed IDs/queries/fields/coords, unknown/forged detections, bad/empty/corrupt/oversized images, missing GridFS image, cleanup after insertion failure, unavailable database/AI, failed inference and same-key retries/conflicts.
- Aggregation API contract uses explicitly mocked aggregate output; it is **not a real MongoDB statistics query validation**.
- An additional opt-in test uses the **real model** with the **mock database/GridFS** to verify server-create orchestration and that a completed retry does not invoke inference twice. It is not Atlas persistence evidence.
- `python -m pip check`: **No broken requirements found**.

Normal `python -m unittest discover -s tests -v` leaves the two real-model test cases and the real Atlas case explicitly skipped unless their opt-in flags are supplied. The preserved upstream Starlette/HTTPX TestClient deprecation warning is not an inference failure. An initial CPU-concurrent browser check exceeded its default 5-second assertion while actual model loading was still in progress; the inference assertion now allows the endpoint’s documented 60-second budget.

Real Atlas attempt:

```bash
RUN_ATLAS_TESTS=1 python -m unittest discover -s tests -p test_atlas_integration.py -v
```

**Observed failure:** missing `MONGODB_TEST_URI`, before connection/writes. [Attempt log](evidence/phase45/atlas-attempt-blocked.txt). The dedicated test refuses a missing/unsafe test database name, the application database name and non-Atlas hosts; no production URI fallback or drop_database operation exists. When configured it will verify real ping, actual AI create, BSON/GridFS/indexes/filters/stats/status and persistence through a new application/MongoClient lifecycle, then clean only its UUID record/image. This is not a managed Atlas-cluster restart test.

## Stage D — typed services and adapters

Changed `frontend/src/services/reports.ts`, added `services/contracts.ts`, `types/detection.ts`; extended `types/report.ts`, `hooks/useReports.tsx`, `utils/reports.ts` and `utils/reportForm.ts`.

- Typed detect/create/paginated-list/detail/PATCH/image/statistics functions use the **unchanged Axios instance**. Existing Vite config/proxy unchanged. Only detect/create override timeout to 60 seconds.
- Runtime checks include UUID/nested report fields/enums/dates/image paths, model taxonomy/confidence/box/count/highest-severity consistency and aggregate distribution/count consistency.
- OpenAPI discovery matches `{report_id}` and PATCH on the detail path, not the old `{id}/status` contract.
- New live categories/five statuses supported. Original legacy demo categories are retained only for synthetic records; report submission accepts live categories only.
- All pages are loaded for a complete bounded map/search/export workspace, maximum 5,000 records. Duplicate/inconsistent/changed/oversized datasets fail visibly, not silent partial city totals.
- Live statistics come from `/stats`, not a single list page; demo statistics are local to the explicit synthetic dataset.
- Landing-page copy was updated from obsolete “future AI” claims to actual inference and conditional Atlas readiness, without changing the layout.

**Executed:** TypeScript and unit tests pass; no new npm dependency or original Axios/Vite edit.

## Stage E — actual AI/report form

Changed `pages/ReportIssuePage.tsx`; added `components/reports/DetectionPanel.tsx`; extended shared CSS.

- Actual photo upload/preview → explicit **Analyze Road Damage** → real model labels/confidence/count/boxes/estimated severity, unvalidated-heuristic warning and no-detection/unavailable states.
- Image/mode changes abort old analysis and clear stale results; object URLs are cleaned up.
- Title + manual category/severity/description, preserved opt-in GPS/manual coordinates (including zero), validation, local draft title/text/coords and review.
- Browser preview detections are not submitted. Server create independently runs the verified model once.
- Demo mode disables analysis and persistence writes; no automatic switch to live on a demo submission.
- Confirmed valid API creation only → details navigation. On actual unconfigured DB, submission remains on the form with explicit failure, no success claim.

**Executed real browser/API:** actual RDD2022 photograph produced D10 **53.62%** and D00 **40.45%** with SVG boxes. Confidence comes from genuine inference, not browser fixtures. The boxes overlap on one crack, not two confirmed defects. [Actual browser screenshot](evidence/phase45/real-ai-browser.png). Real API submission with no database returned an honest failure. Permission-denied GPS behavior was browser-fixtured; no GPS coordinate was invented. Manual zero coordinates worked.

## Stage F — dashboards, map, admin, details and analytics

Changed existing `pages/{DashboardPage,MapPage,AdminDashboardPage,ReportDetailsPage,AnalyticsPage}.tsx`, `components/reports/ReportDataState.tsx`, shared report hooks/types/utilities/CSS.

- Dashboard/admin use validated server counts/distributions; visible loading/error/empty states and refresh after confirmed updates.
- Existing Leaflet markers/popups/details/fit logic uses loaded stored coordinates; status filter added alongside category/severity.
- Admin search/filter/export/details/PATCH and refresh wired. Warnings now accurately say there is **no authentication or authorization**; stale text implying enforced authorization was removed.
- Details show stored image/manual metadata/GPS/server findings/confidence/status/timestamps and handle missing data/images. No fabricated status history.
- Recharts live analytics uses server category/severity/status/timeline/resolution data; date scopes request server stats. Resolution time is explicitly based on current status/last update, not proof of repair duration.

**Executed:** positive-path browser HTTP fixtures confirm rendering/navigation/update/reload behavior. These are not real durable records; no Atlas verification claim.

## Stage G — full UI testing, with explicit evidence boundary

- **20 frontend unit tests passed**: all 10 original tests unchanged +10 runtime contract/service tests, including pagination, nested zero-coordinate reports, real saved inference parsing, invalid mappings/boxes/confidence/counts, bad stats, manual-only submit serialization and failure propagation.
- `npm run typecheck`: passed.
- `npm run build`: passed (2,355 modules, no bundle-size warnings; exact build log is authoritative).
- `frontend/tests/integration.browser.cjs` uses the running actual API for real AI and database-unavailable submission. It then explicitly intercepts positive persistence responses **inside that browser test**; no application fallback server or demo MongoDB service was added.
- Fixture browser coverage: empty/unavailable AI; submission failure/success; details/image/reload; dashboard totals; map markers/status filters; admin failed/successful status changes and reload; analytics/date scopes; no live writes in demo; missing report; eight public/workspace/detail routes at 320/390/768/1440 widths; no uncaught JavaScript errors or horizontal overflow in those checks.
- External axe rules on the actual AI-results form at desktop/mobile: **0 violations**. This is not full accessibility certification.

Evidence: [backend tests](evidence/phase45/backend-tests.txt), [frontend checks](evidence/phase45/frontend-checks.txt), [browser log](evidence/phase45/browser-tests.txt), [browser fixture disclosure](evidence/phase45/browser-result.json), [axe](evidence/phase45/axe-real-ai.json), [OpenAPI](evidence/phase45/openapi.json).

**Not passed:** real Atlas/browser persistence workflow, DB restart/durability checks, a real deployment or production authorization/security validation. The test fixture reloads exercise UI behavior only, not Atlas durability.

## Stage H — documentation/build and changed files

Updated README, architecture, API contract, dependency inventory and project tree. Added this verification report and evidence, preserved historical Phase 1/2/3 reports/licences/attribution. Runtime Python/npm package versions and model identity are preserved; only the test-only mongomock dependency was added. Transient formatting/external browser QA dependencies were not added to app runtime.

Backend changes/additions:
- `app/main.py`, `app/database/connection.py`, `app/api/routes/system.py`
- `app/database/{images,reports}.py`, `app/schemas/reports.py`, `app/api/routes/reports.py`
- `app/api/routes/detection.py`: body-limit path expansion only; inference route behavior preserved
- `.env.example`, `requirements-dev.txt`, `requirements-lock.txt`
- `tests/{test_reports,test_atlas_integration}.py`

Frontend changes/additions:
- `services/{reports,contracts}.ts`, `types/{report,detection}.ts`, `hooks/useReports.tsx`
- `utils/{reports,reportForm}.ts`
- `pages/{HomePage,ReportIssuePage,ReportDetailsPage,DashboardPage,MapPage,AdminDashboardPage,AnalyticsPage}.tsx`
- `components/reports/{DetectionPanel,ReportDataState}.tsx`, `components/layout/Sidebar.tsx` (obsolete phase label only), `index.css`
- `tests/{contracts.test.mjs,integration.browser.cjs}`

Preservation check against Phase 3 archive: original `services/api.ts`, `vite.config.ts`, model bytes, every `app/ai` source and `schemas/detection.py` match byte-for-byte. Original frontend test file and backend system/detection test files are preserved. No secrets/dependencies/build caches are included in the source archive.

## Required next verification — private configuration, then real acceptance

1. Configure backend-only `MONGODB_URI` and `DATABASE_NAME`; configure **separate** `MONGODB_TEST_URI` and `MONGODB_TEST_DATABASE=roadguard_ai_test_<suffix>`, with least-privilege users and backend network access. Do not paste credentials into chat/frontend/Git.
2. Restart the backend so configuration is read, confirm a successful real ping. Run the isolated opt-in Atlas suite and inspect results; do not point tests at production records.
3. For browser acceptance, run an isolated backend configured to the dedicated test database, point the dev proxy to it, and use a clearly labelled TEST photograph/report. Do not run the fixture browser test and call its mocked successes Atlas evidence.
4. Through the actual UI: upload/analyze, title/manual category/severity/description, real permitted GPS or explicit test coordinates, submit → confirmed UUID; inspect BSON report/GridFS in Atlas; reload dashboard/details/map; change status in admin; reload and inspect Atlas/statistics again.
5. Restart the application/backend client and verify the same committed UUID/image/status remains. A managed Atlas cluster restart requires separate operator permission and has not been tested.
6. Exercise invalid image/coordinates and temporary test-DB failure, confirming visible error/no silent demo substitution. Clean only the test report/image after verification.

Until those steps pass, the full acceptance criteria remain **partially verified, not complete**. Production additionally needs real authorization, rate limiting/deadlines, HTTPS/proxy/security/operations, privacy/EXIF/retention/moderation and an orphan-reconciliation policy. Model/source/data licence obligations are documented, not legally certified.
