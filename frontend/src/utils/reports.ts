import type {
  IssueCategory,
  Report,
  ReportStatistics,
  ReportStatus,
  Severity,
} from "../types/report";
export const CATEGORIES: Record<IssueCategory, string> = {
  pothole: "Pothole",
  longitudinal_crack: "Longitudinal crack",
  transverse_crack: "Transverse crack",
  alligator_crack: "Alligator crack",
  other: "Other",
  road_crack: "Road crack",
  damaged_road: "Damaged road",
  surface_damage: "Surface damage",
  damaged_manhole: "Damaged manhole",
};
export const SEVERITIES: Record<Severity, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};
export const STATUSES: Record<ReportStatus, string> = {
  pending: "Pending",
  under_review: "Under review",
  in_progress: "In progress",
  resolved: "Resolved",
  rejected: "Rejected",
};
export const SEVERITY_COLORS: Record<Severity, string> = {
  critical: "#fb7185",
  high: "#fbad66",
  medium: "#f6ce70",
  low: "#53d4c2",
};
export const CATEGORY_COLORS = [
  "#5a8dff",
  "#45c8da",
  "#a293ff",
  "#f6ce70",
  "#fbad66",
];
export function formatDate(
  value: string,
  options?: Intl.DateTimeFormatOptions,
): string {
  return new Date(value).toLocaleDateString(
    "en-IN",
    options || { day: "numeric", month: "short", year: "numeric" },
  );
}
export function getStatistics(reports: Report[]): ReportStatistics {
  const days = new Map<
    string,
    { date: string; reports: number; resolved: number }
  >();
  reports.forEach((report) => {
    const date = report.createdAt.slice(0, 10);
    const item = days.get(date) || { date, reports: 0, resolved: 0 };
    item.reports++;
    days.set(date, item);
    // Resolution events use updatedAt, not the report's creation date.
    if (report.status === "resolved") {
      const resolvedDate = report.updatedAt.slice(0, 10);
      const resolvedDay = days.get(resolvedDate) || {
        date: resolvedDate,
        reports: 0,
        resolved: 0,
      };
      resolvedDay.resolved++;
      days.set(resolvedDate, resolvedDay);
    }
  });
  return {
    total: reports.length,
    pending: reports.filter((r) => r.status === "pending").length,
    resolved: reports.filter((r) => r.status === "resolved").length,
    critical: reports.filter((r) => r.severity === "critical").length,
    categories: Object.entries(CATEGORIES).map(([key, name], i) => ({
      name,
      value: reports.filter((r) => r.category === key).length,
      color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
    })),
    severities: Object.entries(SEVERITIES).map(([key, name]) => ({
      name,
      value: reports.filter((r) => r.severity === key).length,
      color: SEVERITY_COLORS[key as Severity],
    })),
    statuses: Object.entries(STATUSES).map(([key, name], i) => ({
      name,
      value: reports.filter((r) => r.status === key).length,
      color: ["#f6ce70", "#a293ff", "#5a8dff", "#53d4c2", "#9ba9c1"][i],
    })),
    timeline: [...days.values()].sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export const LIVE_CATEGORIES = Object.fromEntries(
  [
    "pothole",
    "longitudinal_crack",
    "transverse_crack",
    "alligator_crack",
    "other",
  ].map((key) => [key, CATEGORIES[key as IssueCategory]]),
);
