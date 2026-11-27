import type { Report } from "../types/report";
import { CATEGORIES, SEVERITIES, STATUSES } from "./reports";
function cell(value: unknown) {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}
export function exportReports(reports: Report[], demo: boolean) {
  const header = [
    "data_source",
    "report_id",
    "title",
    "category",
    "severity",
    "status",
    "location",
    "latitude",
    "longitude",
    "created_at",
    "updated_at",
  ];
  const rows = reports.map((r) => [
    demo ? "DEMONSTRATION - SYNTHETIC DATA" : "configured_api",
    r.id,
    r.title,
    CATEGORIES[r.category],
    SEVERITIES[r.severity],
    STATUSES[r.status],
    r.location,
    r.latitude,
    r.longitude,
    r.createdAt,
    r.updatedAt,
  ]);
  const csv =
    "\uFEFF" +
    [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8;" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `roadguard-${demo ? "demo-" : ""}reports-${new Date().toISOString().slice(0, 10)}.csv`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
