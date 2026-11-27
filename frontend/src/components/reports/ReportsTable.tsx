import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Settings2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { Report } from "../../types/report";
import { CATEGORIES, formatDate } from "../../utils/reports";
import { SeverityBadge } from "../ui/SeverityBadge";
import { StatusBadge } from "../ui/StatusBadge";
import { EmptyState } from "../ui/EmptyState";
export function ReportsTable({
  reports,
  pageSize = 6,
  compact = false,
  onManage,
}: {
  reports: Report[];
  pageSize?: number;
  compact?: boolean;
  onManage?: (report: Report) => void;
}) {
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [reports]);
  const pages = Math.max(1, Math.ceil(reports.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;
  const rows = reports.slice(start, start + pageSize);
  if (!reports.length)
    return (
      <EmptyState
        title="No matching reports"
        description="Try a different search or broaden your filters."
      />
    );
  return (
    <>
      <div
        className="table-scroll"
        tabIndex={0}
        role="region"
        aria-label="Reports table, scroll horizontally on small screens"
      >
        <table className="reports-table">
          <thead>
            <tr>
              <th scope="col">REPORT / LOCATION</th>
              <th scope="col">CATEGORY</th>
              <th scope="col">SEVERITY</th>
              <th scope="col">STATUS</th>
              {!compact && <th scope="col">REPORTED</th>}
              <th scope="col">
                <span className="sr-only">View report</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link
                    to={`/reports/${encodeURIComponent(r.id)}`}
                    className="report-title"
                  >
                    {r.title}
                  </Link>
                  <div className="report-location">
                    <MapPin size={10} />
                    {r.location}
                    <span>·</span>
                    <span className="mono">{r.id}</span>
                  </div>
                </td>
                <td>
                  <span className="category-label">
                    {CATEGORIES[r.category]}
                  </span>
                </td>
                <td>
                  <SeverityBadge severity={r.severity} />
                </td>
                <td>
                  <StatusBadge status={r.status} />
                </td>
                {!compact && (
                  <td className="table-date">
                    {formatDate(r.createdAt, {
                      day: "numeric",
                      month: "short",
                    })}
                  </td>
                )}
                <td>
                  <div className="table-row-actions">
                    {onManage && (
                      <button
                        className="icon-button table-detail-link"
                        onClick={() => onManage(r)}
                        aria-label={`Manage report ${r.id}`}
                      >
                        <Settings2 size={15} />
                      </button>
                    )}
                    <Link
                      className="icon-button table-detail-link"
                      to={`/reports/${encodeURIComponent(r.id)}`}
                      aria-label={`View report ${r.id}`}
                    >
                      <ArrowUpRight size={16} />
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-pagination">
        <span>
          Showing {start + 1}–{Math.min(start + pageSize, reports.length)} of{" "}
          {reports.length} reports
        </span>
        <div>
          <button
            className="icon-button"
            aria-label="Previous page"
            disabled={current === 1}
            onClick={() => setPage((v) => v - 1)}
          >
            <ChevronLeft size={15} />
          </button>
          <span>
            {current} / {pages}
          </span>
          <button
            className="icon-button"
            aria-label="Next page"
            disabled={current === pages}
            onClick={() => setPage((v) => v + 1)}
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </>
  );
}
