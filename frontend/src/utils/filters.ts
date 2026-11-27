import type { Report } from "../types/report";
import type { ReportFilterValues } from "../components/reports/ReportFilters";
export function filterReports(reports: Report[], filters: ReportFilterValues) {
  const query = filters.search.trim().toLowerCase();
  return reports.filter(
    (r) =>
      (!query ||
        [r.id, r.title, r.description, r.location].some((v) =>
          v.toLowerCase().includes(query),
        )) &&
      (!filters.category || r.category === filters.category) &&
      (!filters.severity || r.severity === filters.severity) &&
      (!filters.status || r.status === filters.status),
  );
}
