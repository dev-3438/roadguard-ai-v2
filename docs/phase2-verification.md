# Phase 2 frontend — verification and handoff

Verified in the supplied Linux workspace on 2026-11-27. This is frontend development on the unchanged Phase 1 backend, not reporting/AI backend integration.

## Incremental milestones

A successful `npm run build` followed every major implementation milestone. TypeScript errors were not bypassed.

| Milestone | Main files added/changed | Functionality and result |
| --- | --- | --- |
| 1. Shared layout/routes | `components/layout/*`, shared `components/ui/*`, `App.tsx`, domain types, `index.css`, local Inter assets | Desktop/tablet/mobile shell, reusable named controls, all requested routes; build passed. |
| 2. Landing | `pages/HomePage.tsx`, `styles/landing.css` | Marketing sections, working navigation/CTAs, explicit frontend-preview/AI caveats, illustrative schematic; build passed. |
| 3. Citizen dashboard | `DashboardPage`, shared table/charts/data mode, `useReports`, synthetic dataset, report adapter | Statistics, charts, pagination, unavailable live state and explicit demo choice; build passed. Initial Recharts chunk warning recorded. |
| 4. Report interface | `ReportIssuePage`, `ImageUpload`, `utils/reportForm`, `styles/form.css`, lazy route imports | Validation, preview, GPS/manual coordinates, review and local drafts; build passed. Route splitting resolved the bundle warning. |
| 5. Map/details | `MapPage`, `IssueMap`, `ReportDetailsPage`, filters and scoped styles | Real OSM tiles, markers, filters, popups/detail navigation and honest missing-image/detection states; build passed. |
| 6. Administration | `AdminDashboardPage`, shared filters/table, CSV exporter, status controls | Search/filter/pagination/export, detail links, prepared live controls and explicit local-only demo status changes; build passed. |
| 7. Analytics | `AnalyticsPage`, shared charts, `styles/analytics.css` | Category/severity/status/timeline, date filters, accessible data tables, no fabricated impact claims; build passed. |
| 8. API hardening | `services/reports.ts`, provider, validators, unit tests | Strict response validation, stale-request cleanup, complete-list integrity and confirmation checks; 10 unit tests and build passed. |
| 9. Responsive/failure QA | Layout/controls/styles fixes, final documentation | Browser journeys, 56 route/width combinations, failure branches, accessibility and preservation checks; final tests/build passed. |

## Preservation

A byte-for-byte comparison against the Phase 1 source archive confirmed these remain unchanged:

- All checked-in backend source, tests, requirements and environment example.
- `frontend/src/services/api.ts` (Axios base URL, timeout, health validation, database status request).
- `frontend/vite.config.ts` (Tailwind/React plugins, host allowance, proxy target and rewrite).
- Frontend environment example.

Phase 2 added **no npm or Python dependencies**. The self-hosted Inter font is an asset with its license. Temporary Playwright/Chromium and axe-core QA tools stayed outside the project. Unit tests use built-in Node testing plus the existing TypeScript dependency.

## Automated checks

- `npm run test`: **10/10 frontend tests pass**.
  - Statistics and group totals match supplied records.
  - Resolution dates use `updatedAt`, including same-day creation/resolution.
  - Empty dataset stays empty; no fabricated history.
  - Search/category/severity/status filters combine correctly.
  - Required form fields, zero/boundary coordinates and invalid ranges.
  - Unsupported/empty/oversize/spoofed image rejection.
  - Saved-draft sanitization, length limits and inherited enum-key rejection.
- `npm run typecheck`: passed with strict TypeScript settings.
- `npm run build`: passed; route-split production output, no bundle-size warnings at final verification.
- `npm audit`: zero known vulnerabilities reported at verification time. This is a point-in-time result, not a security guarantee.
- Existing backend: **12/12 tests pass** when run from `backend/`; `pip check` reports no broken requirements.
- Existing Starlette TestClient emits an upstream HTTPX deprecation warning. It does not affect frontend or application runtime.

## Browser workflows — current backend, no report fixtures

Headless Chromium verified:

- Marketing heading, labeled illustration, navigation and CTA destinations.
- Real `/health` response and visible Backend Connected state.
- Fresh live mode shows missing reporting capability and `—` totals, not invented reports or fake success.
- Explicit demo selection produces the synthetic 12-report dataset and consistent counts: 4 pending, 4 resolved, 2 critical; 7 open (pending + in progress).
- Recent-report pagination and report-details navigation.
- Leaflet displays 12 coordinate markers. Severity filter narrows to 2 critical records; combining category narrows to 1 pothole. Popup details navigation works.
- Admin search returns an empty-results state; severity filters narrow rows; reset restores the dataset.
- CSV download contains explicit demonstration data-source labels and the selected rows.
- Demo status update changes the shared in-memory dataset, with an explicit no-API/no-authority-action message. Full reload resets record mutations.
- Analytics counts, date selection and expandable accessible timeline table.
- Required field errors; SVG, spoofed JPEG and over-10-MB image rejection.
- Valid decoded PNG preview/removal.
- Browser geolocation success with test-context coordinates; manual coordinate override, including latitude/longitude zero.
- Actual browser permission denial and manual-entry recovery. GPS coordinates in automated success tests are browser test-context fixtures, not measurements of the user’s location.
- Draft save, full reload, explicit restore without photograph, and deletion from localStorage.
- Review does not submit; Submit report is disabled with the current backend; no AI output appears.
- Mobile drawer open/close, Escape with focus return, link-navigation dismissal, and desktop-breakpoint dismissal without leaving the page inert.
- All eight route views (including unknown-route handling) at widths **320, 390, 600, 768, 1024, 1440, 1920**: no page-level horizontal overflow. Wide tables scroll within their labeled regions.
- Switching back to live removes demo rows and retains an honest unavailable state.
- **No POST/PATCH/PUT/DELETE requests to the API** during this current-backend workflow.
- **No uncaught JavaScript errors or browser console warnings/errors** during the normal workflow.

## Isolated frontend contract and failure tests

Separate browser-only request interception exercised the proposed report API contract. These fixtures were temporary QA tooling, not application fallback code and not a real reporting-backend claim.

Verified loading, valid live-data precedence, a valid empty list, invalid coordinates, partial-list count mismatch, duplicate IDs, HTTP 503, network failure, and the actual eight-second Axios timeout. Errors stayed errors; no automatic switch to demo occurred.

Deliberately blocking OSM tile requests produced a visible tile-error notice while preserving 12 markers and the report list. Forced browser network failures can naturally emit resource-error messages; the no-console-errors result above applies to the normal successful workflow, not artificially broken networks.

## Accessibility and responsive corrections

axe-core with WCAG 2 A/AA and WCAG 2.1 AA tags reported **zero automatically detected violations** on:

- All eight route views at desktop width, with demo records where appropriate.
- All eight route views at mobile width.
- Open mobile navigation drawer.
- Mobile report form with a valid photograph preview.

Corrections made during QA: primary-button contrast, an icon-only mobile link’s accessible name, radio hit areas, persistent upload-input naming after preview, and the containing block for an offscreen table-header label that caused narrow-screen overflow.

These checks are not a full manual screen-reader, cross-browser or WCAG certification. The run used Chromium; Safari/Firefox/device testing remains advisable before production.

## Incomplete configuration / out of scope

- Reporting, report-detail, create and status-update backend endpoints remain absent. Read-only live health is real; operational report backend integration is not implemented.
- Submit and live status changes cannot be verified end-to-end against a real service in this phase. Future backend work must add authorization, write CORS, validation, durable storage and uploads.
- No AI model, detection API, authentication, geocoding, authority assignment, notification delivery or full status audit history exists.
- MongoDB Atlas remains unconfigured; no report collections or credentials were added.
- Demo reports, classifications and statuses are synthetic; no real safety hazard, repair or government action is claimed.
- OSM tiles require internet and external provider availability; no offline map is promised.
- Local drafts are browser storage, not server persistence. Photographs are not retained in drafts.
- Production API hosting, reverse proxy, HTTPS and deployment security remain unconfigured. Vite’s proxy is development-only.

## Reproduce

Use the current README for setup, `npm run test`, `npm run typecheck`, `npm run build`, backend tests from the backend working directory, and the manual walkthrough. Future backend implementers should start with `frontend-api-contract.md` rather than assuming that UI capability controls provide security.
