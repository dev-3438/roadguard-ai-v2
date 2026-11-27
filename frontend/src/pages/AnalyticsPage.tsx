import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChartNoAxesCombined,
  CircleCheck,
  Clock3,
  FileText,
  Info,
  Percent,
} from "lucide-react";
import { LoadingSpinner } from "../components/ui/LoadingSpinner";
import { PageHeader } from "../components/ui/PageHeader";
import { StatCard } from "../components/ui/StatCard";
import {
  DataModeBanner,
  DemoFootnote,
} from "../components/reports/DataModeBanner";
import {
  CategoryChart,
  DistributionChart,
  TimelineChart,
} from "../components/charts/ReportCharts";
import { ReportDataState } from "../components/reports/ReportDataState";
import { useReports } from "../hooks/useReports";
import { getStatistics } from "../utils/reports";
import {
  getStatistics as getServerStatistics,
  reportError,
} from "../services/reports";
import type { ReportStatistics } from "../types/report";
import "../styles/analytics.css";
function DataTable({
  caption,
  rows,
}: {
  caption: string;
  rows: { name: string; value: number }[];
}) {
  return (
    <details className="chart-data-table">
      <summary>View accessible data table</summary>
      <div className="table-scroll">
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Group</th>
              <th scope="col">Reports</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}>
                <th scope="row">{r.name}</th>
                <td>{r.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
export function AnalyticsPage() {
  const { reports, mode, state, statistics } = useReports();
  const [range, setRange] = useState("all");
  const [rangeStats, setRangeStats] = useState<ReportStatistics | null>(null);
  const [rangeError, setRangeError] = useState("");
  useEffect(() => {
    setRangeStats(null);
    setRangeError("");
    if (mode !== "live" || range === "all") return;
    const controller = new AbortController();
    getServerStatistics(Number(range), controller.signal)
      .then((s) => {
        if (!controller.signal.aborted) setRangeStats(s);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setRangeError(reportError(e));
      });
    return () => controller.abort();
  }, [mode, range, statistics]);
  const ready =
    state === "ready" &&
    !rangeError &&
    (mode === "demo" || range === "all" || rangeStats !== null);
  const scoped = useMemo(() => {
    if (range === "all") return reports;
    const cutoff = Date.now() - Number(range) * 86400000;
    return reports.filter(
      (r) =>
        Date.parse(r.createdAt) >= cutoff &&
        Date.parse(r.createdAt) <= Date.now(),
    );
  }, [reports, range]);
  const demoStats = useMemo(() => getStatistics(scoped), [scoped]);
  const stats =
    mode === "demo"
      ? demoStats
      : range === "all"
        ? statistics
        : rangeStats || getStatistics([]);
  const open = stats.statuses
    .filter((s) => ["Pending", "Under review", "In progress"].includes(s.name))
    .reduce((n, s) => n + s.value, 0);
  const rate = stats.total
    ? `${Math.round((stats.resolved / stats.total) * 100)}%`
    : "—";
  const most = stats.categories.reduce(
    (a, b) => (b.value > a.value ? b : a),
    stats.categories[0],
  );
  return (
    <div className="page-content">
      <PageHeader
        eyebrow="INFORMATION THAT BRINGS PERSPECTIVE."
        title="See the patterns. Understand the priorities."
        description="A shared view of report categories, severity, and resolution status."
        actions={
          <label className="analytics-range">
            <CalendarDays size={15} />
            <span className="sr-only">Analytics date range</span>
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              disabled={state !== "ready"}
            >
              <option value="all">All available dates</option>
              <option value="7">Past 7 days</option>
              <option value="30">Past 30 days</option>
            </select>
          </label>
        }
      />
      <DataModeBanner />
      <section className="stat-grid" aria-label="Analytics report statistics">
        <StatCard
          label="Report volume"
          value={ready ? stats.total : "—"}
          detail="Created within the selected period"
          icon={FileText}
        />
        <StatCard
          label="Open reports"
          value={ready ? open : "—"}
          detail="Pending + under review + in progress"
          icon={Clock3}
          tone="amber"
        />
        <StatCard
          label="Resolved reports"
          value={ready ? stats.resolved : "—"}
          detail="Current resolved status"
          icon={CircleCheck}
          tone="green"
        />
        <StatCard
          label="Resolution rate"
          value={ready ? rate : "—"}
          detail="Resolved ÷ all scoped reports"
          icon={Percent}
        />
      </section>
      {rangeError && (
        <p className="notice failure" role="alert">
          {rangeError}
        </p>
      )}
      {ready && mode === "live" && (
        <p className="field-hint">
          Average time to current resolved status:{" "}
          {stats.resolution?.average_hours == null
            ? "not available"
            : `${stats.resolution.average_hours.toFixed(1)} hours`}
          . Based on last-update timestamps, not verified repair duration.
        </p>
      )}
      {state === "ready" &&
        mode === "live" &&
        range !== "all" &&
        !rangeStats &&
        !rangeError && (
          <section className="panel">
            <LoadingSpinner label="Loading date-scoped statistics…" />
          </section>
        )}
      {!ready && state !== "ready" && (
        <section className="panel analytics-state">
          <ReportDataState />
        </section>
      )}
      <section className="panel analytics-timeline">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">The reporting journey, over time</h2>
            <p className="panel-description">
              Creation dates and last-update dates for currently resolved
              reports.
            </p>
          </div>
          <ChartNoAxesCombined size={19} />
        </div>
        <TimelineChart data={stats.timeline} />
        <div className="analytics-chart-footer">
          <DemoFootnote />
          <span>
            {mode === "demo"
              ? "Synthetic records · 20–27 Nov 2026"
              : "Current report API dataset"}
          </span>
        </div>
        {stats.timeline.length > 0 && (
          <details className="chart-data-table">
            <summary>View accessible timeline data</summary>
            <div className="table-scroll">
              <table>
                <caption>
                  Creation and resolution events in the selected report cohort
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Created</th>
                    <th scope="col">Resolved</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.timeline.map((d) => (
                    <tr key={d.date}>
                      <th scope="row">{d.date}</th>
                      <td>{d.reports}</td>
                      <td>{d.resolved}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </section>
      <div className="analytics-chart-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Issues by category</h2>
              <p className="panel-description">
                What kinds of issues are being recorded?
              </p>
            </div>
          </div>
          <CategoryChart data={stats.categories} />
          <div className="chart-footer">
            <DemoFootnote />
          </div>
          {stats.total > 0 && (
            <DataTable
              caption="Reports by issue category"
              rows={stats.categories}
            />
          )}
        </section>
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Issues by severity</h2>
              <p className="panel-description">
                Priority classifications in the report dataset.
              </p>
            </div>
          </div>
          <DistributionChart data={stats.severities} />
          <div className="chart-footer">
            <DemoFootnote />
          </div>
          {stats.total > 0 && (
            <DataTable caption="Reports by severity" rows={stats.severities} />
          )}
        </section>
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Resolution status</h2>
              <p className="panel-description">
                The current status of each recorded issue.
              </p>
            </div>
          </div>
          <DistributionChart data={stats.statuses} />
          <div className="chart-footer">
            <DemoFootnote />
          </div>
          {stats.total > 0 && (
            <DataTable
              caption="Reports by resolution status"
              rows={stats.statuses}
            />
          )}
        </section>
        <section className="panel analytics-insight">
          <span className="insight-icon">
            <ChartNoAxesCombined size={25} />
          </span>
          <p className="eyebrow">CONTEXT, NOT ASSUMPTIONS.</p>
          <h2>
            {stats.total
              ? "Every pattern starts with a report."
              : "A clearer picture starts with data."}
          </h2>
          <p>
            {stats.total
              ? `${most.name} is ${stats.categories.filter((c) => c.value === most.value).length > 1 ? "tied for the most represented category" : "the most represented category"} in this dataset, with ${most.value} of ${stats.total} reports. This describes this dataset only, not the prevalence of road damage across a city.`
              : "When reports are available, these charts will reflect their actual categories, severity, and status. No trend or impact statistics are invented."}
          </p>
          <div>
            <Info size={15} />
            <span>
              {mode === "demo"
                ? "Demonstration charts describe synthetic reports, not measured civic impact. Severity is manually assigned in these examples."
                : "Report volume is not an estimate of all road damage. Resolution counts reflect status fields, not independently verified repairs."}
            </span>
          </div>
        </section>
      </div>
      <div className="analytics-method-note">
        <Info size={15} />
        <p>
          <strong>How to read this view.</strong> Date filters select reports by
          creation time using your device clock. Timeline resolution events use
          the last-update date of reports currently marked resolved; this is not
          a full status-history audit. Percentage totals may differ slightly due
          to rounding.
        </p>
      </div>
    </div>
  );
}
