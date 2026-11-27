/* Browser verification. Positive persistence paths use EXPLICIT HTTP fixtures,
   never Atlas evidence. Real AI/no-database paths use the actual running API. */
const { chromium, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const ROOT = path.resolve(__dirname, "../.."),
  BASE = process.env.ROADGUARD_TEST_URL || "http://127.0.0.1:5173";
const OUTPUT = path.join(ROOT, "docs/evidence/phase45");
(async () => {
  await fs.mkdir(OUTPUT, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Avoid depending on public tile-server availability in API/UI tests.
  await context.route("**/*.tile.openstreetmap.org/**", (r) => r.abort());
  const photo = path.join(
    ROOT,
    "backend/tests/fixtures/China_Drone_000008.jpg",
  );
  async function form() {
    await page.getByLabel("Upload road photograph").setInputFiles(photo);
    await expect(
      page.getByRole("img", { name: "Your selected road photograph" }),
    ).toBeVisible();
    await page.getByLabel("Report title").fill("Browser TEST observation");
    await page.getByLabel("Issue category").selectOption("transverse_crack");
    await page
      .getByLabel("Describe the issue")
      .fill(
        "Synthetic browser verification only. No citizen incident or government action.",
      );
    await page.getByRole("radio", { name: "High", exact: true }).check();
    await page.getByLabel("Latitude", { exact: false }).fill("0");
    await page.getByLabel("Longitude", { exact: false }).fill("0");
  }
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (_success, failure) => failure({ code: 1 }),
      },
    });
  });
  await page.goto(BASE + "/report");
  await page.getByRole("button", { name: "Use my current location" }).click();
  await expect(page.getByText(/Location permission was denied/)).toBeVisible();
  await form();
  await page
    .getByRole("button", { name: "Analyze Road Damage", exact: true })
    .click();
  await expect(page.getByLabel("Actual AI detection results")).toContainText(
    "D10",
  );
  await expect(page.getByLabel("Actual AI detection results")).toContainText(
    "53.62%",
  );
  await expect(
    page.getByLabel(
      "Model bounding boxes in original oriented-image coordinates",
    ),
  ).toBeVisible();
  await page.screenshot({
    path: path.join(OUTPUT, "real-ai-browser.png"),
    fullPage: true,
  });
  // This path must NOT claim a successful report with the currently unconfigured DB.
  const db = await (
    await page.request.get(BASE + "/api-proxy/api/v1/database/status")
  ).json();
  if (db.status !== "connected") {
    await page
      .getByRole("button", { name: "Review report", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Submit report", exact: true })
      .click();
    await expect(
      page.locator("[role=alert]").filter({ hasText: "Service unavailable" }),
    ).toBeVisible();
    expect(page.url()).toContain("/report");
    console.log(
      "PASS REAL API: photo preview, genuine YOLO labels/confidence/boxes, zero coordinates, honest DB-unavailable submission failure.",
    );
  } else
    console.log(
      "REAL DB connected: no production fixture submission attempted. Dedicated Atlas suite is required.",
    );
  // Below: explicit browser API fixtures only, held in this test process.
  const actual = JSON.parse(
    await fs.readFile(
      path.join(ROOT, "docs/evidence/phase3/real-inference.json"),
      "utf8",
    ),
  );
  let records = [],
    writes = 0,
    failCreate = false,
    patchFailure = false,
    analysisMode = "real";
  function statistics() {
    const categories = {},
      severities = {},
      statuses = {},
      days = {};
    for (const r of records) {
      categories[r.category] = (categories[r.category] || 0) + 1;
      severities[r.severity] = (severities[r.severity] || 0) + 1;
      statuses[r.status] = (statuses[r.status] || 0) + 1;
      const date = r.created_at.slice(0, 10);
      days[date] ??= { date, reports: 0, resolved: 0 };
      days[date].reports++;
      if (r.status === "resolved") days[date].resolved++;
    }
    return {
      total_reports: records.length,
      pending_reports: statuses.pending || 0,
      under_review_reports: statuses.under_review || 0,
      in_progress_reports: statuses.in_progress || 0,
      resolved_reports: statuses.resolved || 0,
      critical_reports: severities.critical || 0,
      category_distribution: categories,
      severity_distribution: severities,
      status_distribution: statuses,
      resolution_statistics: {
        resolved: statuses.resolved || 0,
        resolution_rate: records.length
          ? (statuses.resolved || 0) / records.length
          : 0,
        average_hours: statuses.resolved ? 0 : null,
        method: "BROWSER FIXTURE ONLY",
      },
      recent_report_counts: Object.values(days),
      scope_days: null,
    };
  }
  const reply = (route, data, status = 200) =>
    route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(data),
    });
  await context.route("**/api-proxy/api/v1/stats*", (r) =>
    reply(r, statistics()),
  );
  await context.route("**/api-proxy/api/v1/detect", (r) =>
    analysisMode === "real"
      ? r.continue()
      : analysisMode === "unavailable"
        ? reply(r, { detail: "Fixture model unavailable" }, 503)
        : reply(r, {
            ...actual,
            detections: [],
            summary: { total_detections: 0, highest_severity: null },
          }),
  );
  await context.route("**/api-proxy/api/v1/reports**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      id = url.pathname.split("/")[5],
      method = req.method();
    if (url.pathname.endsWith("/image"))
      return route.fulfill({
        contentType: "image/jpeg",
        body: await fs.readFile(photo),
      });
    if (method === "POST") {
      writes++;
      if (failCreate)
        return reply(route, { detail: "Fixture persistence failure" }, 503);
      const body = req.postData();
      expect(body).not.toContain('name="detection"');
      expect(req.headers()["idempotency-key"]).toBeTruthy();
      const now = new Date().toISOString();
      const record = {
        report_id: req.headers()["idempotency-key"] || randomUUID(),
        title: "Browser TEST observation",
        description:
          "Synthetic browser verification only. No citizen incident or government action.",
        category: "transverse_crack",
        severity: "high",
        status: "pending",
        location: { latitude: 0, longitude: 0 },
        image_url: "",
        observation_source: "manual_observation",
        created_at: now,
        updated_at: now,
        detection: { ...actual, ...actual.summary, status: "completed" },
      };
      record.image_url = `/api/v1/reports/${record.report_id}/image`;
      records.push(record);
      return reply(route, record, 201);
    }
    if (method === "PATCH") {
      writes++;
      if (patchFailure)
        return reply(route, { detail: "Fixture failed update" }, 503);
      const record = records.find((r) => r.report_id === id);
      if (!record) return reply(route, { detail: "Not found" }, 404);
      record.status = req.postDataJSON().status;
      record.updated_at = new Date().toISOString();
      return reply(route, record);
    }
    if (id) {
      const record = records.find((r) => r.report_id === id);
      return reply(
        route,
        record || { detail: "Not found" },
        record ? 200 : 404,
      );
    }
    const limit = Number(url.searchParams.get("limit") || 20),
      p = Number(url.searchParams.get("page") || 1);
    return reply(route, {
      results: records.slice((p - 1) * limit, p * limit),
      total: records.length,
      page: p,
      limit,
      total_pages: Math.ceil(records.length / limit),
    });
  });
  await page.goto(BASE + "/report");
  await form();
  analysisMode = "unavailable";
  await page
    .getByRole("button", { name: "Analyze Road Damage", exact: true })
    .click();
  await expect(page.getByText(/AI analysis unavailable:/)).toBeVisible();
  analysisMode = "empty";
  await page
    .getByRole("button", { name: "Analyze Road Damage", exact: true })
    .click();
  await expect(page.getByText(/No road-damage detections above/)).toBeVisible();
  failCreate = true;
  await page
    .getByRole("button", { name: "Review report", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Submit report", exact: true })
    .click();
  await expect(
    page.locator("[role=alert]").filter({ hasText: "Service unavailable" }),
  ).toBeVisible();
  failCreate = false;
  await page
    .getByRole("button", { name: "Submit report", exact: true })
    .click();
  await expect(page).toHaveURL(/\/reports\/[0-9a-f-]+$/);
  await expect(page.getByText(/The API confirmed submission/)).toBeVisible();
  await expect(page.getByLabel("Actual AI detection results")).toContainText(
    "53.62%",
  );
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "Browser TEST observation",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", {
      name: "Road photograph for Browser TEST observation",
    }),
  ).toBeVisible();
  await page.goto(BASE + "/dashboard");
  await expect(page.locator(".stat-card strong").first()).toHaveText("1");
  await page.goto(BASE + "/map");
  await expect(page.locator(".leaflet-marker-icon")).toHaveCount(1);
  await page.getByLabel("Filter by status").selectOption("resolved");
  await expect(page.locator(".leaflet-marker-icon")).toHaveCount(0);
  await page.getByLabel("Filter by status").selectOption("pending");
  await expect(page.locator(".leaflet-marker-icon")).toHaveCount(1);
  await page.goto(BASE + "/admin");
  await page
    .getByRole("button", { name: /Manage/ })
    .first()
    .click();
  await page.getByLabel("New status").selectOption("under_review");
  patchFailure = true;
  await page.getByRole("button", { name: /Update status/ }).click();
  await expect(
    page.locator("[role=alert]").filter({ hasText: /Service unavailable/ }),
  ).toBeVisible();
  patchFailure = false;
  await page.getByRole("button", { name: /Update status/ }).click();
  await expect(page.getByText(/The API confirmed status/)).toBeVisible();
  await page.reload();
  await expect(page.locator(".reports-table")).toContainText("Under review");
  await page.goto(BASE + "/analytics");
  await expect(page.locator(".stat-card strong").first()).toHaveText("1");
  await page.getByLabel("Analytics date range").selectOption("7");
  await expect(page.locator(".stat-card strong").first()).toHaveText("1");
  await page.getByLabel("Analytics date range").selectOption("all");
  const liveWrites = writes;
  await page.getByRole("button", { name: "Demo data", exact: true }).click();
  await expect(page.locator(".stat-card strong").first()).toHaveText("12");
  await page.goto(BASE + "/report");
  await form();
  await page
    .getByRole("button", { name: "Review report", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Submit report", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Analyze Road Damage", exact: true }),
  ).toBeDisabled();
  expect(writes).toBe(liveWrites);
  await page.getByRole("button", { name: "Live data", exact: true }).click();
  for (const route of [
    "/",
    "/dashboard",
    "/report",
    "/map",
    "/admin",
    "/analytics",
    "/reports/" + records[0].report_id,
    "/reports/" + randomUUID(),
  ]) {
    await page.goto(BASE + route);
    await page.getByRole("heading", { level: 1 }).waitFor();
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.waitForTimeout(50);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        route + " overflow " + width,
      ).toBeFalsy();
    }
  }
  expect(errors).toEqual([]);
  console.log(
    "PASS BROWSER FIXTURES (NOT ATLAS): empty/unavailable AI; submission failure/success; details/image/reload; dashboard totals; map markers/status filters; admin failed/successful status and reload; analytics/date range; demo/live isolation; missing detail; 8 routes x 4 widths; no uncaught JS errors.",
  );
  await fs.writeFile(
    path.join(OUTPUT, "browser-result.json"),
    JSON.stringify(
      {
        real_ai_browser: true,
        database_status: db.status,
        positive_persistence_tests:
          "EXPLICIT BROWSER HTTP FIXTURES ONLY — NOT ATLAS",
        uncaught_errors: errors,
        fixture_report_count: records.length,
        viewport_widths: [320, 390, 768, 1440],
      },
      null,
      2,
    ),
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
