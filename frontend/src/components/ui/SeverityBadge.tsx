import type { Severity } from "../../types/report";
import { SEVERITIES } from "../../utils/reports";
export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span className={`badge severity-${severity}`}>
      <span />
      {SEVERITIES[severity]}
    </span>
  );
}
