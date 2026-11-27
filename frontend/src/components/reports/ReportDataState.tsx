import { FlaskConical, RefreshCw } from "lucide-react";
import { useReports } from "../../hooks/useReports";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { LoadingSpinner } from "../ui/LoadingSpinner";
export function ReportDataState() {
  const { state, error, refresh, setMode } = useReports();
  if (state === "loading") return <LoadingSpinner />;
  if (state === "error")
    return <ErrorState message={error} onRetry={refresh} />;
  if (state === "unavailable")
    return (
      <EmptyState
        title="Your reports will have a home here."
        description="The configured API does not advertise report endpoints. Explore an explicitly labeled demonstration, or check the API again."
        action={
          <div className="state-actions">
            <button
              className="button button-primary"
              onClick={() => setMode("demo")}
            >
              <FlaskConical size={15} />
              Explore demo reports
            </button>
            <button className="button button-secondary" onClick={refresh}>
              <RefreshCw size={14} />
              Check API
            </button>
          </div>
        }
      />
    );
  return <EmptyState />;
}
