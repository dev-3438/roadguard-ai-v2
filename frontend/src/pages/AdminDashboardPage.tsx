import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Check,
  CircleCheck,
  Clock3,
  Download,
  FileText,
  Info,
  LoaderCircle,
  Settings2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { StatCard } from "../components/ui/StatCard";
import {
  DataModeBanner,
  DemoFootnote,
} from "../components/reports/DataModeBanner";
import {
  ReportFilters,
  EMPTY_FILTERS,
} from "../components/reports/ReportFilters";
import { ReportsTable } from "../components/reports/ReportsTable";
import { ReportDataState } from "../components/reports/ReportDataState";
import { SeverityBadge } from "../components/ui/SeverityBadge";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useReports } from "../hooks/useReports";
import { filterReports } from "../utils/filters";
import { STATUSES } from "../utils/reports";
import { exportReports } from "../utils/exportReports";
import { reportError, updateReportStatus } from "../services/reports";
import type { Report, ReportStatus } from "../types/report";

export function AdminDashboardPage() {
  const {
    reports,
    state,
    mode,
    capabilities,
    updateLocalDemo,
    replaceLiveReport,
    statistics: stats,
  } = useReports();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selectedId, setSelectedId] = useState("");
  const [nextStatus, setNextStatus] = useState<ReportStatus>("pending");
  const [updating, setUpdating] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const statusRef = useRef<HTMLElement>(null);
  const generation = useRef(0);
  const visible = useMemo(
    () => filterReports(reports, filters),
    [reports, filters],
  );
  const selected = reports.find((r) => r.id === selectedId);
  const ready = state === "ready";
  useEffect(() => {
    generation.current++;
    setSelectedId("");
    setNotice("");
    setError("");
    setUpdating(false);
  }, [mode]);
  useEffect(
    () => () => {
      generation.current++;
    },
    [],
  );
  function manage(report: Report) {
    setSelectedId(report.id);
    setNextStatus(report.status);
    setNotice("");
    setError("");
    statusRef.current?.focus();
    statusRef.current?.scrollIntoView({
      behavior: "instant",
      block: "nearest",
    });
  }
  async function update(event: FormEvent) {
    event.preventDefault();
    if (!selected || nextStatus === selected.status || updating) return;
    setNotice("");
    setError("");
    if (mode === "demo") {
      updateLocalDemo(selected.id, nextStatus);
      setNotice(
        "Demo status updated for this browser session only. No API request or authority action occurred.",
      );
      return;
    }
    if (!capabilities.update) {
      setError(
        "The backend does not advertise a status-update endpoint. Nothing was changed.",
      );
      return;
    }
    setUpdating(true);
    const token = generation.current;
    try {
      const result = await updateReportStatus(selected.id, nextStatus);
      if (token !== generation.current) return;
      replaceLiveReport(result);
      setNotice(
        `The API confirmed status “${STATUSES[result.status]}” for ${result.id}.`,
      );
    } catch (e) {
      if (token === generation.current) setError(reportError(e));
    } finally {
      if (token === generation.current) setUpdating(false);
    }
  }
  return (
    <div className="page-content">
      <PageHeader
        eyebrow="CIVIC OPERATIONS / FRONTEND WORKSPACE"
        title="A focused view. Better-informed action."
        description="Review reports, understand priorities, and explore resolution workflows."
        actions={
          <button
            className="button button-secondary"
            disabled={!visible.length || !ready}
            onClick={() => exportReports(visible, mode === "demo")}
          >
            <Download size={15} />
            Export {mode === "demo" ? "demo " : ""}CSV
          </button>
        }
      />
      <div className="admin-disclosure">
        <ShieldCheck size={17} />
        <p>
          <strong>Administration interface preview.</strong> No sign-in or role
          enforcement is implemented. This platform is independent and not
          affiliated with a government agency.
        </p>
      </div>
      <DataModeBanner />
      <section
        className="stat-grid"
        aria-label="Administration report statistics"
      >
        <StatCard
          label="Reported issues"
          value={ready ? stats.total : "—"}
          detail="All reports in this dataset"
          icon={FileText}
        />
        <StatCard
          label="Critical issues"
          value={ready ? stats.critical : "—"}
          detail="Across all report statuses"
          icon={ShieldAlert}
          tone="rose"
        />
        <StatCard
          label="Pending reports"
          value={ready ? stats.pending : "—"}
          detail="Awaiting initial review"
          icon={Clock3}
          tone="amber"
        />
        <StatCard
          label="Resolved reports"
          value={ready ? stats.resolved : "—"}
          detail="Marked as resolved"
          icon={CircleCheck}
          tone="green"
        />
      </section>
      <section className="panel management-panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Reports management</h2>
            <p className="panel-description">
              A clear view of each issue, from observation to current status.
            </p>
          </div>
          <span className="quiet-chip">
            {ready ? `${visible.length} matching` : "Awaiting report API"}
          </span>
        </div>
        <ReportFilters value={filters} onChange={setFilters} />
        {ready ? (
          <ReportsTable reports={visible} pageSize={8} onManage={manage} />
        ) : (
          <ReportDataState />
        )}
        <div className="admin-table-source">
          <DemoFootnote />
        </div>
      </section>
      <div className="admin-bottom-grid">
        <section
          className="panel status-editor"
          ref={statusRef}
          tabIndex={-1}
          aria-labelledby="status-editor-title"
        >
          <div className="panel-header">
            <div>
              <h2 className="panel-title" id="status-editor-title">
                Update report status
              </h2>
              <p className="panel-description">
                {mode === "demo"
                  ? "Try a session-only demonstration update."
                  : "Unauthenticated admin preview — not protected civic administration."}
              </p>
            </div>
            <Settings2 size={19} />
          </div>
          <form className="panel-body" onSubmit={(e) => void update(e)}>
            <div className="editor-fields">
              <label>
                Choose a report
                <select
                  value={selectedId}
                  disabled={!reports.length || updating}
                  onChange={(e) => {
                    const report = reports.find((r) => r.id === e.target.value);
                    setSelectedId(e.target.value);
                    if (report) setNextStatus(report.status);
                    setNotice("");
                    setError("");
                  }}
                >
                  <option value="">Select a report</option>
                  {reports.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.id} · {r.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                New status
                <select
                  value={nextStatus}
                  disabled={!selected || updating}
                  onChange={(e) =>
                    setNextStatus(e.target.value as ReportStatus)
                  }
                >
                  {Object.entries(STATUSES).map(([value, name]) => (
                    <option key={value} value={value}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {selected && (
              <div className="selected-report-summary">
                <div>
                  <SeverityBadge severity={selected.severity} />
                  <StatusBadge status={selected.status} />
                </div>
                <Link
                  className="text-link"
                  to={`/reports/${encodeURIComponent(selected.id)}`}
                >
                  View details
                  <ArrowUpRight size={13} />
                </Link>
              </div>
            )}
            <p className="editor-disclaimer" id="status-control-reason">
              <Info size={14} />
              {mode === "demo"
                ? "Demo changes update this dataset in memory only and reset on page refresh. No government action is implied."
                : capabilities.update
                  ? "WARNING: this MVP endpoint has no authorization. Anyone with API access can update status. The UI changes only after a valid API response."
                  : "Status updates are disabled because the backend has no update endpoint. No administrative change can be made."}
            </p>
            {notice && (
              <div className="editor-message success" role="status">
                <Check size={15} />
                {notice}
              </div>
            )}
            {error && (
              <div className="editor-message failure" role="alert">
                <Info size={15} />
                {error}
              </div>
            )}
            <button
              className="button button-primary"
              type="submit"
              disabled={
                !selected ||
                nextStatus === selected.status ||
                updating ||
                (mode === "live" && !capabilities.update)
              }
              aria-describedby="status-control-reason"
            >
              {updating ? (
                <LoaderCircle size={14} className="spin" />
              ) : (
                <Check size={15} />
              )}{" "}
              {updating
                ? "Updating…"
                : mode === "demo"
                  ? "Update demo status"
                  : "Update status"}
            </button>
          </form>
        </section>
        <section className="panel admin-principles">
          <span className="principle-icon">
            <ShieldCheck size={25} />
          </span>
          <p className="eyebrow">ACCOUNTABILITY BY DESIGN</p>
          <h2>
            Clear information.
            <br />
            Honest boundaries.
          </h2>
          <p>
            This workspace is built to make reports easier to review, not to
            imply an official response.
          </p>
          <ul>
            <li>
              <Check size={13} />
              Every demo record is explicitly labeled.
            </li>
            <li>
              <Check size={13} />
              Status updates never fake API success.
            </li>
            <li>
              <Check size={13} />
              No inspection or repair history is invented.
            </li>
          </ul>
          <Link to="/analytics" className="text-link">
            Explore the report patterns
            <ArrowUpRight size={14} />
          </Link>
        </section>
      </div>
    </div>
  );
}
