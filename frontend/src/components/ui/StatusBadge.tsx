import type { ReportStatus } from "../../types/report";
import { STATUSES } from "../../utils/reports";
export function StatusBadge({ status }: { status: ReportStatus }) {
  return (
    <span className={`badge status-${status}`}>
      <span />
      {STATUSES[status]}
    </span>
  );
}
