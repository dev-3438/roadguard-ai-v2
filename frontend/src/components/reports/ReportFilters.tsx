import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { CATEGORIES, SEVERITIES, STATUSES } from "../../utils/reports";
export interface ReportFilterValues {
  search: string;
  category: string;
  severity: string;
  status: string;
}
export const EMPTY_FILTERS: ReportFilterValues = {
  search: "",
  category: "",
  severity: "",
  status: "",
};
export function ReportFilters({
  value,
  onChange,
  showSearch = true,
  showStatus = true,
}: {
  value: ReportFilterValues;
  onChange: (value: ReportFilterValues) => void;
  showSearch?: boolean;
  showStatus?: boolean;
}) {
  function change(key: keyof ReportFilterValues, next: string) {
    onChange({ ...value, [key]: next });
  }
  const dirty = Object.values(value).some(Boolean);
  return (
    <div className="report-filters">
      {showSearch && (
        <label className="search-control">
          <Search size={16} />
          <span className="sr-only">Search reports</span>
          <input
            value={value.search}
            onChange={(e) => change("search", e.target.value)}
            type="search"
            placeholder="Search by report, location or ID…"
          />
        </label>
      )}
      <div className="filter-selects">
        <SlidersHorizontal size={15} className="filter-icon" />
        <label>
          <span className="sr-only">Filter by category</span>
          <select
            value={value.category}
            onChange={(e) => change("category", e.target.value)}
          >
            <option value="">All categories</option>
            {Object.entries(CATEGORIES).map(([v, n]) => (
              <option value={v} key={v}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Filter by severity</span>
          <select
            value={value.severity}
            onChange={(e) => change("severity", e.target.value)}
          >
            <option value="">All severities</option>
            {Object.entries(SEVERITIES).map(([v, n]) => (
              <option value={v} key={v}>
                {n}
              </option>
            ))}
          </select>
        </label>
        {showStatus && (
          <label>
            <span className="sr-only">Filter by status</span>
            <select
              value={value.status}
              onChange={(e) => change("status", e.target.value)}
            >
              <option value="">All statuses</option>
              {Object.entries(STATUSES).map(([v, n]) => (
                <option value={v} key={v}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          className="icon-button reset-filters"
          onClick={() => onChange(EMPTY_FILTERS)}
          disabled={!dirty}
          aria-label="Reset filters"
        >
          <RotateCcw size={14} />
        </button>
      </div>
    </div>
  );
}
