import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
// TypeScript is already a build dependency. No additional test runner is needed.
async function loadSource(path, imports = {}) {
  let source = await readFile(
    new URL(`../src/${path}`, import.meta.url),
    "utf8",
  );
  let code = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
    },
  }).outputText;
  for (const [name, url] of Object.entries(imports))
    code = code
      .replaceAll(`from '${name}'`, `from '${url}'`)
      .replaceAll(`from "${name}"`, `from "${url}"`);
  const url = `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;
  return { url, module: await import(url) };
}
const reportUtils = await loadSource("utils/reports.ts");
const { getStatistics } = reportUtils.module;
const {
  module: { filterReports },
} = await loadSource("utils/filters.ts");
const {
  module: { validateDraft, EMPTY_DRAFT, validateImage, readSavedDraft },
} = await loadSource("utils/reportForm.ts", { "./reports": reportUtils.url });
const report = {
  id: "TEST-1",
  title: "Synthetic test pothole",
  description: "Synthetic issue for automated tests only.",
  category: "pothole",
  severity: "critical",
  status: "resolved",
  latitude: 0,
  longitude: 0,
  location: "Test location",
  createdAt: "2026-11-20T00:00:00Z",
  updatedAt: "2026-11-22T00:00:00Z",
};
test("statistics reflect the supplied dataset, not invented metrics", () => {
  const stats = getStatistics([
    report,
    { ...report, id: "TEST-2", severity: "low", status: "pending" },
  ]);
  assert.equal(stats.total, 2);
  assert.equal(stats.pending, 1);
  assert.equal(stats.resolved, 1);
  assert.equal(stats.critical, 1);
  assert.equal(
    stats.categories.reduce((n, d) => n + d.value, 0),
    2,
  );
  assert.equal(
    stats.severities.reduce((n, d) => n + d.value, 0),
    2,
  );
  assert.equal(
    stats.statuses.reduce((n, d) => n + d.value, 0),
    2,
  );
});
test("resolution event uses updatedAt rather than creation date", () => {
  const { timeline } = getStatistics([report]);
  assert.deepEqual(timeline, [
    { date: "2026-11-20", reports: 1, resolved: 0 },
    { date: "2026-11-22", reports: 0, resolved: 1 },
  ]);
});
test("same-day creation and resolution count once each", () => {
  const { timeline } = getStatistics([
    { ...report, updatedAt: report.createdAt },
  ]);
  assert.deepEqual(timeline, [{ date: "2026-11-20", reports: 1, resolved: 1 }]);
});
test("empty dataset has zero counts and no fabricated timeline", () => {
  const stats = getStatistics([]);
  assert.equal(stats.total, 0);
  assert.deepEqual(stats.timeline, []);
  assert.ok(stats.categories.every((d) => d.value === 0));
});
test("search and all filters combine without changing input", () => {
  const input = [
    report,
    { ...report, id: "TEST-2", category: "road_crack", status: "pending" },
  ];
  assert.deepEqual(
    filterReports(input, {
      search: "test-1",
      category: "pothole",
      severity: "critical",
      status: "resolved",
    }),
    [report],
  );
  assert.equal(
    filterReports(input, {
      search: "missing",
      category: "",
      severity: "",
      status: "",
    }).length,
    0,
  );
  assert.equal(input.length, 2);
});
test("empty draft reports all required fields", () => {
  assert.equal(Object.keys(validateDraft(EMPTY_DRAFT, false)).length, 6);
});
test("zero and geographic boundary coordinates are accepted", () => {
  const draft = {
    category: "pothole",
    description: "A meaningful road issue description.",
    severity: "critical",
    latitude: "0",
    longitude: "0",
  };
  assert.deepEqual(validateDraft(draft, true), {});
  assert.deepEqual(
    validateDraft({ ...draft, latitude: "-90", longitude: "180" }, true),
    {},
  );
});
test("out-of-range, NaN, whitespace and inherited enum keys are rejected", () => {
  const result = validateDraft(
    {
      category: "toString",
      description: "Too short",
      severity: "__proto__",
      latitude: "91",
      longitude: "not-a-number",
    },
    false,
  );
  assert.ok(
    result.category &&
      result.severity &&
      result.latitude &&
      result.longitude &&
      result.image &&
      result.description,
  );
  assert.ok(
    validateDraft({ ...EMPTY_DRAFT, latitude: " ", longitude: " " }, true)
      .latitude,
  );
});
test("unsupported, empty, oversize and spoofed image files are rejected", async () => {
  assert.match(
    await validateImage(new File(["x"], "bad.svg", { type: "image/svg+xml" })),
    /JPEG/,
  );
  assert.match(
    await validateImage(new File([], "empty.png", { type: "image/png" })),
    /empty/,
  );
  assert.match(
    await validateImage(
      new File([new Uint8Array(10 * 1024 * 1024 + 1)], "large.png", {
        type: "image/png",
      }),
    ),
    /10 MB/,
  );
  assert.match(
    await validateImage(
      new File(["not a jpeg"], "fake.jpg", { type: "image/jpeg" }),
    ),
    /contents/,
  );
});
test("saved drafts discard unknown enum values and cap description length", () => {
  globalThis.localStorage = {
    getItem: () =>
      JSON.stringify({
        draft: {
          category: "toString",
          severity: "__proto__",
          description: "x".repeat(2500),
          latitude: "0",
          longitude: "0",
        },
        savedAt: "2026-11-27T00:00:00Z",
      }),
  };
  const saved = readSavedDraft();
  assert.equal(saved.draft.category, "");
  assert.equal(saved.draft.severity, "");
  assert.equal(saved.draft.description.length, 2000);
  delete globalThis.localStorage;
});
