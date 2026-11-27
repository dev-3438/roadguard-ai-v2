import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, MapPin, Plus } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { DataModeBanner } from "../components/reports/DataModeBanner";
import { ReportDataState } from "../components/reports/ReportDataState";
import {
  EMPTY_FILTERS,
  ReportFilters,
} from "../components/reports/ReportFilters";
import { IssueMap } from "../components/reports/IssueMap";
import { SeverityBadge } from "../components/ui/SeverityBadge";
import { StatusBadge } from "../components/ui/StatusBadge";
import { EmptyState } from "../components/ui/EmptyState";
import { useReports } from "../hooks/useReports";
import { filterReports } from "../utils/filters";
import { SEVERITIES, SEVERITY_COLORS } from "../utils/reports";
import "../styles/map.css";
export function MapPage() {
  const { reports, mode, state } = useReports();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selected, setSelected] = useState<string | null>(null);
  const visible = useMemo(
    () => filterReports(reports, filters),
    [reports, filters],
  );
  return (
    <div className="page-content map-page">
      <PageHeader
        eyebrow="THE BIGGER PICTURE, ONE STREET AT A TIME."
        title="Your city. A clearer perspective."
        description="Explore reported road issues by location, category, and severity."
        actions={
          <Link className="button button-primary" to="/report">
            <Plus size={16} />
            Report an issue
          </Link>
        }
      />
      <DataModeBanner />
      <div className="panel map-panel">
        <div className="map-filter-header">
          <div>
            <MapPin size={17} />
            <h2>City issue map</h2>
            <span className="quiet-chip">
              {state === "ready"
                ? `${visible.length} ${mode === "demo" ? "demo " : ""}locations`
                : "No report locations"}
            </span>
          </div>
          <ReportFilters
            value={filters}
            onChange={setFilters}
            showSearch={false}
            showStatus={true}
          />
        </div>
        <div className="map-workspace">
          <IssueMap
            reports={visible}
            selectedId={selected}
            onSelect={setSelected}
            mode={mode}
          />
          <aside className="map-report-list" aria-label="Report locations">
            <div className="map-list-heading">
              <h3>On the map</h3>
              <span>{visible.length} reports</span>
            </div>
            {state !== "ready" ? (
              <ReportDataState />
            ) : !visible.length ? (
              <EmptyState
                title="No matching locations"
                description="Try broadening your category or severity filters."
              />
            ) : (
              visible.map((r) => (
                <article
                  className={`map-report-card ${selected === r.id ? "selected" : ""}`}
                  key={r.id}
                >
                  <button
                    className="map-report-select"
                    onClick={() => setSelected(r.id)}
                    aria-label={`Locate ${r.id} on map`}
                    aria-pressed={selected === r.id}
                  >
                    <span
                      className="map-list-pin"
                      style={{ color: SEVERITY_COLORS[r.severity] }}
                    >
                      <MapPin size={18} />
                    </span>
                    <div>
                      <span className="map-report-id">{r.id}</span>
                      <h3>{r.title}</h3>
                      <p>{r.location}</p>
                    </div>
                  </button>
                  <div className="map-report-card-bottom">
                    <SeverityBadge severity={r.severity} />
                    <StatusBadge status={r.status} />
                    <Link
                      to={`/reports/${encodeURIComponent(r.id)}`}
                      className="icon-button"
                      aria-label={`View report ${r.id}`}
                    >
                      <ArrowUpRight size={14} />
                    </Link>
                  </div>
                </article>
              ))
            )}
          </aside>
        </div>
        <div className="map-legend">
          <span>SEVERITY</span>
          {Object.entries(SEVERITIES).map(([key, label]) => (
            <span key={key}>
              <span
                style={{
                  background:
                    SEVERITY_COLORS[key as keyof typeof SEVERITY_COLORS],
                }}
              />
              {label}
            </span>
          ))}
          <small>
            {mode === "demo"
              ? "Approximate Faridabad coordinates · synthetic incidents"
              : "Coordinates supplied by report API"}
          </small>
        </div>
      </div>
      <p className="map-privacy-note">
        Map tiles are provided by OpenStreetMap and require internet access.
        Viewing this map shares standard tile-request information with the tile
        provider. Demo markers do not identify verified hazards.
      </p>
    </div>
  );
}
