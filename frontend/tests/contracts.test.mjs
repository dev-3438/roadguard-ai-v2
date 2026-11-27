import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
async function load(path, imports = {}) {
  const source = await readFile(
    new URL("../src/" + path, import.meta.url),
    "utf8",
  );
  let code = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
    },
  }).outputText;
  for (const [key, url] of Object.entries(imports))
    code = code
      .replaceAll(`from "${key}"`, `from "${url}"`)
      .replaceAll(`from '${key}'`, `from '${url}'`);
  const url =
    "data:text/javascript;base64," + Buffer.from(code).toString("base64");
  return { url, module: await import(url) };
}
const utils = await load("utils/reports.ts");
const contract = await load("services/contracts.ts", {
  "../utils/reports": utils.url,
});
const { parseAnalysis, parseStoredReport, parseStatistics } = contract.module;
const actual = JSON.parse(
  await readFile(
    new URL("../../docs/evidence/phase3/real-inference.json", import.meta.url),
    "utf8",
  ),
);
const id = "12345678-abcd-4567-89ab-123456789abc";
const stored = {
  report_id: id,
  title: "Fixture only report",
  description: "Synthetic test fixture; not a real incident.",
  category: "transverse_crack",
  severity: "high",
  status: "under_review",
  location: { latitude: 0, longitude: 0 },
  image_url: `/api/v1/reports/${id}/image`,
  observation_source: "manual_observation",
  created_at: "2026-11-27T00:00:00Z",
  updated_at: "2026-11-27T00:00:00Z",
  detection: { ...actual, ...actual.summary, status: "completed" },
};
const stats = {
  total_reports: 1,
  pending_reports: 0,
  under_review_reports: 1,
  in_progress_reports: 0,
  resolved_reports: 0,
  critical_reports: 0,
  category_distribution: { transverse_crack: 1 },
  severity_distribution: { high: 1 },
  status_distribution: { under_review: 1 },
  resolution_statistics: {
    resolved: 0,
    resolution_rate: 0,
    average_hours: null,
    method: "Current status, not audit history.",
  },
  recent_report_counts: [{ date: "2026-11-27", reports: 1, resolved: 0 }],
};
test("actual saved AI response preserves labels/confidences/boxes without fabrication", () => {
  const p = parseAnalysis(actual);
  assert.deepEqual(p.detections, actual.detections);
  assert.equal(p.model, actual.model);
});
test("forged taxonomy, score, bbox and count are rejected", () => {
  for (const mutate of [
    (x) => (x.detections[0].class_code = "D40"),
    (x) => (x.detections[0].confidence = 1.2),
    (x) => (x.detections[0].bbox.x2 = 9999),
    (x) => (x.summary.total_detections = 88),
    (x) => (x.summary.highest_severity = "critical"),
  ]) {
    const x = structuredClone(actual);
    mutate(x);
    assert.throws(() => parseAnalysis(x));
  }
});
test("empty AI findings valid only with null highest severity", () => {
  const x = {
    ...actual,
    detections: [],
    summary: { total_detections: 0, highest_severity: null },
  };
  assert.equal(parseAnalysis(x).detections.length, 0);
});
test("nested persisted report adapts UUID, zero coordinates, new category/status and image proxy", () => {
  const p = parseStoredReport(stored, (p) => "/api-proxy" + p);
  assert.equal(p.latitude, 0);
  assert.equal(p.longitude, 0);
  assert.equal(p.status, "under_review");
  assert.equal(
    p.detection.analysis.detections[0].confidence,
    actual.detections[0].confidence,
  );
  assert.equal(p.imageUrl, "/api-proxy" + stored.image_url);
});
test("invalid persisted reports cannot be silently coerced into valid ones", () => {
  for (const mutation of [
    { report_id: "DEMO-1" },
    { location: { latitude: 91, longitude: 0 } },
    { category: "road_crack" },
    { status: "secure" },
    { image_url: "https://external.invalid/image" },
    { observation_source: "ai" },
  ])
    assert.throws(() =>
      parseStoredReport({ ...stored, ...mutation }, (p) => p),
    );
});
test("statistics derive only from validated server counts", () => {
  const s = parseStatistics(stats);
  assert.equal(s.total, 1);
  assert.equal(s.statuses.find((s) => s.name === "Under review").value, 1);
  assert.equal(s.pending, 0);
  assert.equal(s.resolution.average_hours, null);
});
test("inconsistent or unknown live statistics rejected", () => {
  assert.throws(() => parseStatistics({ ...stats, total_reports: 9 }));
  assert.throws(() =>
    parseStatistics({ ...stats, category_distribution: { fake: 1 } }),
  );
  assert.throws(() => parseStatistics({ ...stats, critical_reports: 1 }));
});
const stub = {
  get: async () => {
    throw new Error("unset");
  },
  post: async () => {
    throw new Error("unset");
  },
  patch: async () => {
    throw new Error("unset");
  },
};
globalThis.__roadguardTestApi = stub;
const apiUrl =
  "data:text/javascript;base64," +
  Buffer.from(
    'export const api=globalThis.__roadguardTestApi;export const apiUrl=p=>"/api-proxy"+p;',
  ).toString("base64");
const axiosUrl =
  "data:text/javascript;base64," +
  Buffer.from(
    "export default {isAxiosError:e=>e?.isAxiosError===true};",
  ).toString("base64");
const service = (
  await load("services/reports.ts", {
    "./api": apiUrl,
    "./contracts": contract.url,
    axios: axiosUrl,
  })
).module;
test("pagination adapter follows all pages and rejects duplicates/partial responses", async () => {
  stub.get = async (path, { params }) => ({
    data: {
      results:
        params.page === 1
          ? Array.from({ length: 100 }, (_, i) => ({
              ...stored,
              report_id: `12345678-abcd-4567-89ab-${String(i).padStart(12, "0")}`,
              image_url: `/api/v1/reports/12345678-abcd-4567-89ab-${String(i).padStart(12, "0")}/image`,
            }))
          : [stored],
      total: 101,
      page: params.page,
      limit: 100,
      total_pages: 2,
    },
  });
  assert.equal((await service.listReports()).length, 101);
  stub.get = async () => ({
    data: { results: [], total: 1, page: 1, limit: 20, total_pages: 1 },
  });
  await assert.rejects(service.getReports(), /Incomplete/);
});
test("submission serializes manual fields only, never preview detections; PATCH uses detail path", async () => {
  let request;
  stub.post = async (path, body, config) => {
    request = { path, body, config };
    return { data: stored };
  };
  await service.createReport({
    image: new File(["fixture"], "x.jpg", { type: "image/jpeg" }),
    title: "Title",
    description: stored.description,
    category: "pothole",
    severity: "low",
    latitude: 0,
    longitude: 0,
    submissionKey: id,
    detection: actual,
  });
  assert.equal(request.path, "/api/v1/reports");
  assert.equal(request.body.get("latitude"), "0");
  assert.equal(request.body.has("detection"), false);
  assert.equal(request.config.headers["Idempotency-Key"], id);
  stub.patch = async (path, body) => {
    assert.equal(path, `/api/v1/reports/${id}`);
    return { data: { ...stored, status: body.status } };
  };
  await service.updateReportStatus(id, "resolved");
});
test("service failures remain errors, never demo fallback", async () => {
  stub.get = async () => {
    throw new Error("offline fixture");
  };
  await assert.rejects(service.listReports(), /offline fixture/);
  assert.match(
    service.reportError({ isAxiosError: true, response: { status: 503 } }),
    /Service unavailable/,
  );
});
