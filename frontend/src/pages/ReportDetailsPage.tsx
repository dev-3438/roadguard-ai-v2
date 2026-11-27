import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Clock3,
  FileImage,
  ImageOff,
  Info,
  MapPin,
  ScanLine,
} from "lucide-react";
import type { Report } from "../types/report";
import { useReports } from "../hooks/useReports";
import { getReport, reportError } from "../services/reports";
import { PageHeader } from "../components/ui/PageHeader";
import { DataModeBanner } from "../components/reports/DataModeBanner";
import { DetectionPanel } from "../components/reports/DetectionPanel";
import { SeverityBadge } from "../components/ui/SeverityBadge";
import { StatusBadge } from "../components/ui/StatusBadge";
import { LoadingSpinner } from "../components/ui/LoadingSpinner";
import { ErrorState } from "../components/ui/ErrorState";
import { EmptyState } from "../components/ui/EmptyState";
import { CATEGORIES, formatDate } from "../utils/reports";
import "../styles/details.css";
export function ReportDetailsPage() {
  const { id = "" } = useParams();
  const { mode, reports, state, capabilities, capabilitiesReady, setMode } =
    useReports();
  const location = useLocation();
  const [remote, setRemote] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const local = reports.find((r) => r.id === id);
  const report =
    local || (mode === "live" && remote?.id === id ? remote : null);
  useEffect(() => {
    setRemote(null);
    setError("");
    setImageFailed(false);
    setLoading(false);
    if (local || mode === "demo" || !capabilitiesReady || !capabilities.detail)
      return;
    const controller = new AbortController();
    setLoading(true);
    getReport(id, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setRemote(value);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(reportError(e));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, local, mode, capabilities.detail, capabilitiesReady, retry]);
  const pending =
    loading || (mode === "live" && (!capabilitiesReady || state === "loading"));
  return (
    <div className="page-content">
      <PageHeader
        eyebrow="EVERY OBSERVATION HAS A STORY."
        title="Report details"
        description="A closer look at the issue, its location, and current status."
        actions={
          <Link to="/dashboard" className="text-link">
            <ArrowLeft size={14} />
            Back to dashboard
          </Link>
        }
      />
      <DataModeBanner />
      {location.state?.submitted && mode === "live" && report && (
        <div className="notice success" role="status">
          <Check size={16} />
          The API confirmed submission of report {report.id}.
        </div>
      )}
      {pending ? (
        <div className="panel">
          <LoadingSpinner label="Loading report details…" />
        </div>
      ) : error ? (
        <div className="panel">
          <ErrorState message={error} onRetry={() => setRetry((v) => v + 1)} />
        </div>
      ) : !report ? (
        <div className="panel">
          <EmptyState
            title="This report isn’t available"
            description={
              mode === "demo"
                ? "That ID isn’t in the demonstration dataset. Switch to live data if it is a real report."
                : id.startsWith("DEMO-")
                  ? "This link points to a demonstration report. Choose demo data to view it."
                  : "The report may not exist, or the report API is not yet connected."
            }
            action={
              id.startsWith("DEMO-") && mode === "live" ? (
                <button
                  className="button button-secondary"
                  onClick={() => setMode("demo")}
                >
                  View demonstration report
                </button>
              ) : (
                <Link className="button button-secondary" to="/dashboard">
                  Return to dashboard
                </Link>
              )
            }
          />
        </div>
      ) : (
        <>
          <section className="panel report-detail-heading">
            <div>
              <p className="detail-reference">
                {mode === "demo" ? "DEMONSTRATION REPORT" : "REPORT REFERENCE"}{" "}
                <span>/ {report.id}</span>
              </p>
              <h2>{report.title}</h2>
              <p>
                <MapPin size={13} />
                {report.location}
                <span>·</span>Reported {formatDate(report.createdAt)}
              </p>
            </div>
            <div>
              <SeverityBadge severity={report.severity} />
              <StatusBadge status={report.status} />
            </div>
          </section>
          <div className="details-layout">
            <div>
              <section className="panel detail-photo-panel">
                <div className="panel-header">
                  <h2 className="panel-title">Road photograph</h2>
                  <FileImage size={17} />
                </div>
                {report.imageUrl && !imageFailed ? (
                  <img
                    src={report.imageUrl}
                    alt={`Road photograph for ${report.title}`}
                    onError={() => setImageFailed(true)}
                  />
                ) : (
                  <div className="detail-photo-empty">
                    <ImageOff size={35} />
                    <h3>
                      {imageFailed
                        ? "Photograph unavailable"
                        : "No photograph supplied"}
                    </h3>
                    <p>
                      {imageFailed
                        ? "The image URL could not be loaded. Other report details remain available."
                        : mode === "demo"
                          ? "This synthetic example has no photograph. No road damage imagery is being represented as real."
                          : "The API did not provide an image for this report."}
                    </p>
                  </div>
                )}
              </section>
              <section className="panel detail-description">
                <div className="panel-header">
                  <h2 className="panel-title">Issue description</h2>
                  <span className="quiet-chip">
                    {CATEGORIES[report.category]}
                  </span>
                </div>
                <p>{report.description}</p>
              </section>
              <section className="panel detail-timeline">
                <div className="panel-header">
                  <h2 className="panel-title">Report activity</h2>
                  <Clock3 size={17} />
                </div>
                <div className="timeline-event">
                  <span />
                  <div>
                    <h3>
                      Report created{mode === "demo" ? " · demo record" : ""}
                    </h3>
                    <p>
                      {formatDate(report.createdAt)} ·{" "}
                      {new Date(report.createdAt).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
                {report.updatedAt !== report.createdAt && (
                  <div className="timeline-event">
                    <span />
                    <div>
                      <h3>Last recorded update</h3>
                      <p>
                        {formatDate(report.updatedAt)} · Current status:{" "}
                        {report.status.replace("_", " ")}
                      </p>
                    </div>
                  </div>
                )}
                <p className="timeline-caveat">
                  Only creation and last-update timestamps are available. No
                  assignment, inspection, or repair milestones are inferred.
                </p>
              </section>
            </div>
            <aside>
              <section className="panel detail-metadata">
                <div className="panel-header">
                  <h2 className="panel-title">Report information</h2>
                </div>
                <dl>
                  <div>
                    <dt>Report ID</dt>
                    <dd className="mono">{report.id}</dd>
                  </div>
                  <div>
                    <dt>Category</dt>
                    <dd>{CATEGORIES[report.category]}</dd>
                  </div>
                  <div>
                    <dt>Manual observation severity</dt>
                    <dd>
                      <SeverityBadge severity={report.severity} />
                    </dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>
                      <StatusBadge status={report.status} />
                    </dd>
                  </div>
                  <div>
                    <dt>Latitude</dt>
                    <dd>{report.latitude.toFixed(6)}</dd>
                  </div>
                  <div>
                    <dt>Longitude</dt>
                    <dd>{report.longitude.toFixed(6)}</dd>
                  </div>
                </dl>
                <a
                  className="text-link"
                  href={`https://www.openstreetmap.org/?mlat=${report.latitude}&mlon=${report.longitude}#map=17/${report.latitude}/${report.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MapPin size={13} />
                  Open location in OpenStreetMap
                  <ArrowUpRight size={13} />
                </a>
              </section>
              {report.detection?.analysis ? (
                <DetectionPanel analysis={report.detection.analysis} />
              ) : (
                <section className="panel detail-detection">
                  <div className="panel-header">
                    <h2 className="panel-title">AI findings</h2>
                    <ScanLine size={17} />
                  </div>
                  <p className="panel-body">
                    No AI analysis is available for this report. Category and
                    severity are manual observations.
                  </p>
                </section>
              )}
              {mode === "demo" && (
                <div className="detail-demo-note">
                  <Info size={16} />
                  <p>
                    Synthetic report for interface exploration. The location,
                    status, and severity do not represent a verified incident or
                    government response.
                  </p>
                </div>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
