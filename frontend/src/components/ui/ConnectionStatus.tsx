import { useConnection } from "../../hooks/useConnection";
const labels = {
  checking: "Checking Connection",
  connected: "Backend Connected",
  disconnected: "Backend Disconnected",
};
export function ConnectionStatus({ compact = false }: { compact?: boolean }) {
  const { status } = useConnection();
  return (
    <span
      className={`connection-badge ${status} ${compact ? "compact" : ""}`}
      role="status"
      aria-live="polite"
    >
      <span className="status-dot" aria-hidden="true" />
      <span>{labels[status]}</span>
    </span>
  );
}
