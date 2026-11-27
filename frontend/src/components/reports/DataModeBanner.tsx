import { CircleHelp, FlaskConical, Radio, RefreshCw } from "lucide-react";
import { useReports } from "../../hooks/useReports";
export function DataModeBanner() {
  const { mode, setMode, state, refresh } = useReports();
  return (
    <div className={`data-banner ${mode === "demo" ? "demo" : "live"}`}>
      <div className="data-banner-copy">
        {mode === "demo" ? <FlaskConical size={18} /> : <Radio size={18} />}
        <div>
          <strong>
            {mode === "demo"
              ? "Demonstration workspace"
              : "Live data workspace"}
          </strong>
          <p>
            {mode === "demo"
              ? "Synthetic reports at approximate Faridabad coordinates. Not real incidents or civic outcomes."
              : state === "unavailable"
                ? "The API is connected, but reporting endpoints are not implemented yet."
                : state === "error"
                  ? "Live reports could not be loaded. No demo data has been substituted."
                  : state === "loading"
                    ? "Checking report API availability…"
                    : "Showing reports returned by the configured API."}
          </p>
        </div>
      </div>
      <div className="data-banner-actions">
        <div className="segmented" role="group" aria-label="Report data source">
          <button
            aria-pressed={mode === "live"}
            onClick={() => setMode("live")}
          >
            Live data
          </button>
          <button
            aria-pressed={mode === "demo"}
            onClick={() => setMode("demo")}
          >
            Demo data
          </button>
        </div>
        {mode === "live" && state !== "loading" && (
          <button
            className="icon-button"
            onClick={refresh}
            aria-label="Refresh reports"
          >
            <RefreshCw size={15} />
          </button>
        )}
      </div>
    </div>
  );
}
export function DemoFootnote() {
  const { mode } = useReports();
  return (
    <span className="chart-source">
      <CircleHelp size={11} />
      {mode === "demo"
        ? "Demonstration data · not real civic records"
        : "Source: configured report API"}
    </span>
  );
}
