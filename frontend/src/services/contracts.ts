/** Runtime contracts: invalid/partial server responses fail closed, never demo fallback. */
import type {
  Report,
  ReportStatistics,
  Severity,
  IssueCategory,
  ReportStatus,
} from "../types/report";
import type { DamageFinding, DetectionAnalysis } from "../types/detection";
import {
  SEVERITIES,
  STATUSES,
  CATEGORY_COLORS,
  SEVERITY_COLORS,
  LIVE_CATEGORIES,
} from "../utils/reports";
export function object(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function fail(): never {
  throw new Error(
    "The API returned invalid data. No successful result was confirmed.",
  );
}
function text(v: unknown): string {
  if (typeof v !== "string" || !v.trim()) return fail();
  return v;
}
function number(v: unknown): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return fail();
  return v;
}
function count(v: unknown): number {
  const n = number(v);
  if (n < 0 || !Number.isInteger(n)) return fail();
  return n;
}
const names = [
  "longitudinal_crack",
  "transverse_crack",
  "alligator_crack",
  "pothole",
];
const codes = ["D00", "D10", "D20", "D40"];
function severity(v: unknown): Severity {
  if (typeof v !== "string" || !Object.hasOwn(SEVERITIES, v)) return fail();
  return v as Severity;
}
export function parseAnalysis(v: unknown, stored = false): DetectionAnalysis {
  if (
    !object(v) ||
    !object(v.image) ||
    !Array.isArray(v.detections) ||
    !object(v.severity_method)
  )
    return fail();
  if (!stored && v.success !== true) return fail();
  if (stored && v.status !== "completed") return fail();
  const width = number(v.image.width),
    height = number(v.image.height);
  if (
    width <= 0 ||
    height <= 0 ||
    v.image.coordinates !== "exif_oriented_pixels"
  )
    return fail();
  const detections = v.detections.map((d): DamageFinding => {
    if (!object(d) || !object(d.bbox)) return fail();
    const id = count(d.class_id),
      confidence = number(d.confidence),
      area = number(d.bbox_area_ratio);
    if (
      id > 3 ||
      d.class_name !== names[id] ||
      d.class_code !== codes[id] ||
      confidence < 0 ||
      confidence > 1 ||
      area <= 0 ||
      area > 1
    )
      return fail();
    const box = {
      x1: number(d.bbox.x1),
      y1: number(d.bbox.y1),
      x2: number(d.bbox.x2),
      y2: number(d.bbox.y2),
    };
    if (
      !(
        0 <= box.x1 &&
        box.x1 < box.x2 &&
        box.x2 <= width &&
        0 <= box.y1 &&
        box.y1 < box.y2 &&
        box.y2 <= height
      )
    )
      return fail();
    return {
      class_id: id as DamageFinding["class_id"],
      class_code: codes[id] as DamageFinding["class_code"],
      class_name: names[id] as DamageFinding["class_name"],
      confidence,
      bbox: box,
      estimated_severity: severity(d.estimated_severity),
      bbox_area_ratio: area,
    };
  });
  const summary = stored ? v : v.summary;
  if (!object(summary) || count(summary.total_detections) !== detections.length)
    return fail();
  const highest =
    summary.highest_severity === null
      ? null
      : severity(summary.highest_severity);
  const order = ["low", "medium", "high", "critical"];
  const expected = detections.reduce<Severity | null>(
    (a, d) =>
      a === null || order.indexOf(d.estimated_severity) > order.indexOf(a)
        ? d.estimated_severity
        : a,
    null,
  );
  if (highest !== expected) return fail();
  const method = v.severity_method;
  if (
    method.engineering_validated !== false ||
    !object(method.area_thresholds) ||
    !Array.isArray(method.medium_floor_classes)
  )
    return fail();
  return {
    model: text(v.model),
    model_sha256: text(v.model_sha256),
    image: { width, height, coordinates: "exif_oriented_pixels" },
    detections,
    summary: { total_detections: detections.length, highest_severity: highest },
    severity_method: {
      name: text(method.name),
      engineering_validated: false,
      area_thresholds: Object.fromEntries(
        Object.entries(method.area_thresholds).map(([k, n]) => [k, number(n)]),
      ),
      medium_floor_classes: method.medium_floor_classes.map(text),
      warning: text(method.warning),
    },
  };
}
export function parseStoredReport(
  v: unknown,
  imageUrl: (path: string) => string,
): Report {
  if (!object(v) || !object(v.location)) return fail();
  const id = text(v.report_id);
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) return fail();
  const category = text(v.category),
    status = text(v.status),
    latitude = number(v.location.latitude),
    longitude = number(v.location.longitude);
  if (
    !Object.hasOwn(LIVE_CATEGORIES, category) ||
    !Object.hasOwn(STATUSES, status) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  )
    return fail();
  const createdAt = text(v.created_at),
    updatedAt = text(v.updated_at);
  if (
    !Number.isFinite(Date.parse(createdAt)) ||
    !Number.isFinite(Date.parse(updatedAt))
  )
    return fail();
  if (
    text(v.image_url) !== `/api/v1/reports/${id}/image` ||
    v.observation_source !== "manual_observation"
  )
    return fail();
  const analysis = parseAnalysis(v.detection, true);
  return {
    id,
    title: text(v.title),
    description: text(v.description),
    category: category as IssueCategory,
    status: status as ReportStatus,
    severity: severity(v.severity),
    latitude,
    longitude,
    location: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
    createdAt,
    updatedAt,
    imageUrl: imageUrl(v.image_url as string),
    detection: {
      status: "completed",
      model: analysis.model,
      analysis,
      predictions: analysis.detections.map((d) => ({
        category: d.class_name,
        confidence: d.confidence,
        severity: d.estimated_severity,
      })),
    },
  };
}
export function parseStatistics(v: unknown): ReportStatistics {
  if (
    !object(v) ||
    !object(v.category_distribution) ||
    !object(v.severity_distribution) ||
    !object(v.status_distribution) ||
    !Array.isArray(v.recent_report_counts) ||
    !object(v.resolution_statistics)
  )
    return fail();
  const total = count(v.total_reports);
  const groups = [
    v.category_distribution,
    v.severity_distribution,
    v.status_distribution,
  ];
  const enums = [LIVE_CATEGORIES, SEVERITIES, STATUSES];
  groups.forEach((g, i) => {
    if (
      Object.entries(g).some(
        ([k, n]) => !Object.hasOwn(enums[i], k) || count(n) < 0,
      ) ||
      Object.values(g).reduce<number>((a, n) => a + count(n), 0) !== total
    )
      fail();
  });
  const status = v.status_distribution;
  for (const key of ["pending", "under_review", "in_progress", "resolved"])
    if (count(v[key + "_reports"]) !== (status[key] ?? 0)) return fail();
  if (count(v.critical_reports) !== (v.severity_distribution.critical ?? 0))
    return fail();
  const map = (
    g: Record<string, unknown>,
    labels: Record<string, string>,
    colors: string[],
  ) =>
    Object.entries(labels).map(([key, name], i) => ({
      name,
      value: count(g[key] ?? 0),
      color: colors[i % colors.length],
    }));
  const r = v.resolution_statistics;
  const average = r.average_hours === null ? null : number(r.average_hours);
  const rate = number(r.resolution_rate);
  if (rate < 0 || rate > 1 || count(r.resolved) !== (status.resolved ?? 0))
    return fail();
  return {
    total,
    pending: count(v.pending_reports),
    resolved: count(v.resolved_reports),
    critical: count(v.critical_reports),
    categories: map(v.category_distribution, LIVE_CATEGORIES, CATEGORY_COLORS),
    severities: map(
      v.severity_distribution,
      SEVERITIES,
      Object.values(SEVERITY_COLORS).reverse(),
    ),
    statuses: map(status, STATUSES, [
      "#f6ce70",
      "#a293ff",
      "#5a8dff",
      "#53d4c2",
      "#9ba9c1",
    ]),
    timeline: v.recent_report_counts.map((d) => {
      if (!object(d) || !/^\d{4}-\d{2}-\d{2}$/.test(text(d.date)))
        return fail();
      return {
        date: d.date as string,
        reports: count(d.reports),
        resolved: count(d.resolved),
      };
    }),
    resolution: {
      resolved: count(r.resolved),
      resolution_rate: rate,
      average_hours: average,
      method: text(r.method),
    },
  };
}
