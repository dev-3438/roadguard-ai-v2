import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CircleCheck,
  Clock3,
  FileText,
  MapPin,
  Plus,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { StatCard } from "../components/ui/StatCard";
import {
  DataModeBanner,
  DemoFootnote,
} from "../components/reports/DataModeBanner";
import { ReportsTable } from "../components/reports/ReportsTable";
import { ReportDataState } from "../components/reports/ReportDataState";
import {
  CategoryChart,
  DistributionChart,
} from "../components/charts/ReportCharts";
import { useReports } from "../hooks/useReports";

export function DashboardPage() {
  const { reports, state, mode, statistics: stats } = useReports();
  const available = state === "ready";
  return (
    <div className="page-content">
      <PageHeader
        eyebrow="YOUR CITY. YOUR COMMUNITY."
        title="Every report is a step forward."
        description="See what’s been reported. Understand what matters. Help shape better roads."
        actions={
          <Link className="button button-primary" to="/report">
            <Plus size={16} />
            Report an issue
          </Link>
        }
      />
      <DataModeBanner />
      <section className="dashboard-welcome">
        <div>
          <span className="welcome-label">
            <Sparkles size={13} />
            SMALL ACTIONS. STRONGER COMMUNITIES.
          </span>
          <h2>A safer journey starts with you.</h2>
          <p>
            Notice a pothole or damaged road? Give it a location. Give it a
            voice.
          </p>
          <Link to="/report" className="text-link">
            Create a report
            <ArrowRight size={14} />
          </Link>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <div className="welcome-road" />
          <span className="welcome-pin">
            <MapPin size={32} />
          </span>
          <span className="welcome-orbit" />
        </div>
      </section>
      <section
        className="stat-grid"
        aria-label={
          mode === "demo"
            ? "Demonstration report statistics"
            : "Live report statistics"
        }
      >
        <StatCard
          label="Total reports"
          value={available ? stats.total : "—"}
          detail="All reports in this dataset"
          icon={FileText}
        />
        <StatCard
          label="Pending review"
          value={available ? stats.pending : "—"}
          detail="Awaiting initial review"
          icon={Clock3}
          tone="amber"
        />
        <StatCard
          label="Resolved reports"
          value={available ? stats.resolved : "—"}
          detail="Marked as resolved"
          icon={CircleCheck}
          tone="green"
        />
        <StatCard
          label="Critical issues"
          value={available ? stats.critical : "—"}
          detail="Across all report statuses"
          icon={ShieldAlert}
          tone="rose"
        />
      </section>
      <div className="dashboard-chart-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Issues by category</h2>
              <p className="panel-description">
                Understanding the road challenges around us.
              </p>
            </div>
            <span className="quiet-chip">
              {available ? `${reports.length} reports` : "Awaiting data"}
            </span>
          </div>
          <CategoryChart data={stats.categories} />
          <div className="chart-footer">
            <DemoFootnote />
          </div>
        </section>
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Citizen-observed severity</h2>
              <p className="panel-description">
                Manual observations, not engineering-validated priorities.
              </p>
            </div>
          </div>
          <DistributionChart data={stats.severities} />
          <div className="chart-footer">
            <DemoFootnote />
          </div>
        </section>
      </div>
      <section className="panel recent-panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Recent reports</h2>
            <p className="panel-description">
              The latest observations in your workspace.
            </p>
          </div>
          <Link className="text-link" to="/map">
            View city map
            <ArrowUpRight size={14} />
          </Link>
        </div>
        {available && reports.length > 0 ? (
          <ReportsTable reports={reports} compact />
        ) : (
          <ReportDataState />
        )}
      </section>
      <div className="workspace-bottom-note">
        <span>
          <ShieldAlert size={14} />
          Not an emergency reporting service. For immediate danger, contact
          local emergency services.
        </span>
        <Link className="text-link" to="/analytics">
          Explore analytics
          <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  );
}
