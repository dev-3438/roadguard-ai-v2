# Phase 1 verification

Verified in the supplied Linux workspace on 2026-11-27.

## Acceptance results

| # | Requirement | Observed result |
| --- | --- | --- |
| 1 | Frontend starts with `npm run dev` | PASS — Vite bound to `0.0.0.0:5173`. |
| 2 | Backend starts with Uvicorn | PASS — FastAPI lifespan completed and Uvicorn bound to `0.0.0.0:8000`. |
| 3 | React loads in browser | PASS — headless Chromium rendered the overview and real service status. |
| 4 | React Router works | PASS — all configured routes, sidebar links, direct reloads, and unknown-route fallback tested. |
| 5 | API root responds | PASS — HTTP 200 with requested welcome message and `running`. |
| 6 | Health responds | PASS — HTTP 200 with exact `healthy` / `roadguard-ai` contract. |
| 7 | Frontend calls backend | PASS — real request through Vite `/api-proxy/health`, validated in Chromium. |
| 8 | Connection states correct | PASS — checking state, real Uvicorn outage, disconnected state, restart, manual retry, and recovered connected state. No mocked successful responses. |
| 9 | No hardcoded credentials | PASS — no private configuration supplied; examples have blank MongoDB URI; environment/venv/dependency/build ignore rules checked. |
| 10 | README setup instructions | PASS — prerequisite, install, environment, run, API, proxy, connectivity, tests, and deployment caveats documented. |

## Additional checks

- `npm run build`: TypeScript project build and Vite production bundle succeeded.
- `npm run typecheck`: strict TypeScript configuration is part of the build; separate script is available.
- `npm audit`: zero known vulnerabilities reported at verification time, including development dependencies. This is a point-in-time tool result, not a permanent security guarantee.
- `python -m pip check`: no broken requirements.
- `python -m unittest discover -s tests -v`: **12 tests passed**.
  - Root, health without MongoDB, API v1 availability, missing database configuration, generated docs, allowed and untrusted CORS origins, unknown routes.
  - Missing MongoDB URI, invalid URI, mocked driver connection failure, successful driver initialization and cleanup.
  - Driver success/failure are unit tests, **not a claim of a real Atlas connection**.
- Headless Chromium browser checks:
  - Initial overview, validated real backend response, and visible `200 OK`.
  - All sidebar routes and direct page refreshes.
  - 404 fallback and working home navigation.
  - Mobile open/close, Escape dismissal with focus return, navigation closes drawer.
  - No horizontal overflow at widths 320, 390, 600, 768, 900, 1024, 1440, 1920 pixels.
  - No uncaught JavaScript errors in the navigation smoke test.
  - Uvicorn deliberately stopped: checking → disconnected. Restarted: manual retry → checking → connected, in the same browser page.
  - For the loading-state check, forwarding a real request was delayed briefly; no successful payloads were fabricated.
  - Proxied Swagger rendered the generated schema and **Try it out** called the real health endpoint successfully.
- axe-core checks against WCAG 2 A/AA + WCAG 2.1 AA tags: **zero automatically detected violations** across all six pages and the open mobile drawer after muted text contrast corrections. This is not a full manual accessibility certification.
- Git repository initialized on `main`; no commits were made. `.env` variants, backend virtual environment, frontend dependencies, and build output verified as ignored. Example environment files remain trackable.

Browser checks used temporary Playwright/Chromium and axe-core tooling outside the source project; these are not required application dependencies. Reproduce the documented manual browser checks in the README, or add an ongoing browser test runner in a future engineering phase.

## Incomplete configuration and intentional omissions

- **MongoDB Atlas is not provisioned/connected.** Current startup state is `not_configured`, not `connected`. Provide a private URI and Atlas network access when ready. Real Atlas credential, DNS, TLS, firewall, and reconnection behavior have not been integration-tested against a cluster.
- Database status is the startup probe only; process health is not database readiness.
- No production deployment, managed service, domain, HTTPS certificate, production CORS origin, or production reverse proxy is configured. Vite's proxy exists only in development.
- No AI/YOLO installation, detection, auth, image uploads, citizen submissions, GPS, live map tiles, administrative operations, issue records, analytics, or charts.
- The admin page is explicitly public and nonfunctional.
- The installed Starlette TestClient emits an upstream deprecation warning for HTTPX. Tests currently pass; the warning does not affect application runtime.
- Swagger/ReDoc need internet access for their standard CDN UI assets; offline API schema JSON and the frontend application remain available.

## Recheck

See README sections **Verify API connectivity** and **Build and automated backend tests**. Retain `package-lock.json` and the pinned Python dependency snapshots so install results remain reproducible during the buildathon.
