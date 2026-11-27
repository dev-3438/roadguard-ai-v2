import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCheck,
  Crosshair,
  FileCheck2,
  ImagePlus,
  Info,
  LoaderCircle,
  MapPin,
  RotateCcw,
  Save,
  ScanLine,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { ImageUpload } from "../components/reports/ImageUpload";
import { SeverityBadge } from "../components/ui/SeverityBadge";
import { useReports } from "../hooks/useReports";
import { CATEGORIES, LIVE_CATEGORIES, SEVERITIES } from "../utils/reports";
import {
  DRAFT_KEY,
  EMPTY_DRAFT,
  readSavedDraft,
  validateDraft,
} from "../utils/reportForm";
import type { ReportDraft } from "../utils/reportForm";
import type { IssueCategory, Severity } from "../types/report";
import { DetectionPanel } from "../components/reports/DetectionPanel";
import { DataModeBanner } from "../components/reports/DataModeBanner";
import type { DetectionAnalysis } from "../types/detection";
import {
  createReport,
  detectRoadDamage,
  reportError,
} from "../services/reports";
import "../styles/form.css";
export function ReportIssuePage() {
  const { capabilities, capabilitiesReady, replaceLiveReport, setMode, mode } =
    useReports();
  const navigate = useNavigate();
  const [title, setTitle] = useState("Road damage report");
  const [analysis, setAnalysis] = useState<DetectionAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [analysisUrl, setAnalysisUrl] = useState("");
  const analysisController = useRef<AbortController | null>(null);
  const submissionKey = useRef(crypto.randomUUID());
  const [draft, setDraft] = useState<ReportDraft>(EMPTY_DRAFT);
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<
    Partial<Record<keyof ReportDraft | "image", string>>
  >({});
  const [saved, setSaved] = useState<ReturnType<typeof readSavedDraft>>(null);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const [gps, setGps] = useState(false);
  const [gpsError, setGpsError] = useState("");
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [review, setReview] = useState(false);
  const [sending, setSending] = useState(false);
  useEffect(() => {
    analysisController.current?.abort();
    setAnalysis(null);
    setAnalysisError("");
    setAnalyzing(false);
    submissionKey.current = crypto.randomUUID();
    if (!file) {
      setAnalysisUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setAnalysisUrl(url);
    return () => {
      analysisController.current?.abort();
      URL.revokeObjectURL(url);
    };
  }, [file, mode]);
  async function analyze() {
    if (!file || analyzing || mode !== "live") return;
    const controller = new AbortController();
    analysisController.current = controller;
    setAnalyzing(true);
    setAnalysisError("");
    setAnalysis(null);
    try {
      const result = await detectRoadDamage(file, controller.signal);
      if (!controller.signal.aborted) setAnalysis(result);
    } catch (error) {
      if (!controller.signal.aborted) setAnalysisError(reportError(error));
    } finally {
      if (!controller.signal.aborted) setAnalyzing(false);
    }
  }
  useEffect(() => {
    submissionKey.current = crypto.randomUUID();
  }, [draft, title]);
  const reviewRef = useRef<HTMLElement>(null);
  const mounted = useRef(true);
  const gpsRequest = useRef(0);
  useEffect(() => {
    mounted.current = true;
    try {
      setSaved(readSavedDraft());
    } catch {
      /* Invalid or blocked local storage is optional, never a form blocker. */
    }
    return () => {
      mounted.current = false;
      gpsRequest.current++;
    };
  }, []);
  useEffect(() => {
    if (review) reviewRef.current?.focus();
  }, [review]);
  function change<K extends keyof ReportDraft>(key: K, value: ReportDraft[K]) {
    submissionKey.current = crypto.randomUUID();
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setReview(false);
    setNotice("");
    if (key === "latitude" || key === "longitude") {
      setAccuracy(null);
      gpsRequest.current++;
      setGps(false);
    }
  }
  function saveDraft() {
    try {
      const payload = {
        draft: { ...draft, title },
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
      setSaved(payload);
      setNotice(
        "Draft saved on this device. Your photo is not stored. Nothing has been submitted.",
      );
      setFailure("");
    } catch {
      setFailure(
        "Draft storage is unavailable in this browser. Your current form is still on screen.",
      );
    }
  }
  function restoreDraft() {
    if (saved) {
      setDraft(saved.draft);
      setTitle(saved.draft.title || "Road damage report");
      setReview(false);
      setNotice(
        "Draft restored. Please reattach a photograph before reviewing.",
      );
      setErrors({});
      setAccuracy(null);
      gpsRequest.current++;
      setGps(false);
    }
  }
  function deleteDraft() {
    try {
      localStorage.removeItem(DRAFT_KEY);
      setSaved(null);
      setNotice("Saved draft deleted from this device.");
    } catch {
      setFailure(
        "The saved draft could not be deleted. Check your browser storage permissions.",
      );
    }
  }
  function locate() {
    setGpsError("");
    if (!window.isSecureContext) {
      setGpsError(
        "GPS requires HTTPS or localhost. Please enter coordinates manually.",
      );
      return;
    }
    if (!navigator.geolocation) {
      setGpsError(
        "This browser does not support location access. Enter coordinates manually.",
      );
      return;
    }
    const token = ++gpsRequest.current;
    setGps(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!mounted.current || token !== gpsRequest.current) return;
        setDraft((d) => ({
          ...d,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
        }));
        setAccuracy(Math.round(position.coords.accuracy));
        setGps(false);
        setReview(false);
        setErrors((e) => ({ ...e, latitude: undefined, longitude: undefined }));
      },
      (error) => {
        if (!mounted.current || token !== gpsRequest.current) return;
        setGps(false);
        setGpsError(
          error.code === 1
            ? "Location permission was denied. You can still enter coordinates manually."
            : error.code === 3
              ? "Location lookup timed out. Try again or enter coordinates manually."
              : "Your location could not be determined. Enter coordinates manually.",
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }
  function reviewReport(event: FormEvent) {
    event.preventDefault();
    setFailure("");
    setNotice("");
    const validation = validateDraft(draft, !!file);
    setErrors(validation);
    if (Object.keys(validation).length) {
      setReview(false);
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    if (title.trim().length < 3 || title.trim().length > 150) {
      setFailure("Enter a title between 3 and 150 characters.");
      return;
    }
    setReview(true);
  }
  async function submit() {
    if (
      !capabilities.create ||
      !file ||
      sending ||
      mode !== "live" ||
      analyzing
    )
      return;
    const validation = validateDraft(draft, !!file);
    if (Object.keys(validation).length) {
      setErrors(validation);
      setReview(false);
      return;
    }
    setSending(true);
    setFailure("");
    try {
      const report = await createReport({
        image: file,
        title: title.trim(),
        submissionKey: submissionKey.current,
        category: draft.category as IssueCategory,
        description: draft.description.trim(),
        latitude: Number(draft.latitude),
        longitude: Number(draft.longitude),
        severity: draft.severity as Severity,
      });
      if (!mounted.current) return;
      replaceLiveReport(report);
      setMode("live");
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        /* Submission is already confirmed; storage cleanup must not change that result. */
      }
      navigate(`/reports/${encodeURIComponent(report.id)}`, {
        state: { submitted: true },
      });
    } catch (e) {
      if (mounted.current) setFailure(reportError(e));
    } finally {
      if (mounted.current) setSending(false);
    }
  }
  const coordsValid =
    !validateDraft(
      {
        ...draft,
        category: "pothole",
        severity: "low",
        description: "Coordinates validation only.",
      },
      true,
    ).latitude &&
    !validateDraft(
      {
        ...draft,
        category: "pothole",
        severity: "low",
        description: "Coordinates validation only.",
      },
      true,
    ).longitude;
  return (
    <div className="page-content">
      <PageHeader
        eyebrow="SMALL OBSERVATIONS. MEANINGFUL CHANGE."
        title="Report a road issue"
        description="Help make the road ahead safer. Start with what you see."
        actions={
          <Link to="/dashboard" className="text-link">
            <ArrowLeft size={14} />
            Back to dashboard
          </Link>
        }
      />
      <DataModeBanner />
      <div className="report-capability-note">
        <Info size={17} />
        <p>
          <strong>
            {!capabilitiesReady
              ? "Checking submission availability…"
              : capabilities.create
                ? "Live report API available; database availability is checked on submission."
                : "Report submission is not connected yet."}
          </strong>{" "}
          {!capabilities.create
            ? "You can prepare, review, and save a draft locally. No report will be sent."
            : "Submission sends your image, coordinates, and entered details to the configured API."}{" "}
          Demo mode never creates live reports automatically.
        </p>
      </div>
      {saved && (
        <div className="draft-banner">
          <div>
            <Save size={16} />
            <span>
              A draft is saved on this device.
              <small>Photographs are not stored.</small>
            </span>
          </div>
          <div>
            <button type="button" className="text-link" onClick={restoreDraft}>
              <RotateCcw size={13} />
              Restore
            </button>
            <button
              className="icon-button"
              aria-label="Delete saved draft"
              onClick={deleteDraft}
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      )}
      {notice && (
        <div className="notice success" role="status">
          <Check size={16} />
          {notice}
        </div>
      )}
      {failure && (
        <div className="notice failure" role="alert">
          <Info size={16} />
          {failure}
        </div>
      )}
      <div className="report-layout">
        <form className="report-form" noValidate onSubmit={reviewReport}>
          <section className="panel form-section">
            <div className="form-section-title">
              <span>01</span>
              <div>
                <h2>A picture of the problem</h2>
                <p>A clear photograph gives your observation context.</p>
              </div>
              <ImagePlus size={20} />
            </div>
            <div className="form-section-body">
              <ImageUpload
                file={file}
                onChange={(value) => {
                  setFile(value);
                  setReview(false);
                  setErrors((e) => ({ ...e, image: undefined }));
                }}
                error={errors.image}
                onError={(value) =>
                  setErrors((e) => ({ ...e, image: value || undefined }))
                }
              />
            </div>
          </section>
          <section className="panel form-section">
            <div className="form-section-title">
              <span>02</span>
              <div>
                <h2>Tell us what you see</h2>
                <p>A little detail can make a big difference.</p>
              </div>
              <FileCheck2 size={20} />
            </div>
            <div className="form-section-body">
              <div className="form-field">
                <label htmlFor="report-title">Report title *</label>
                <input
                  id="report-title"
                  type="text"
                  minLength={3}
                  maxLength={150}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setReview(false);
                    submissionKey.current = crypto.randomUUID();
                  }}
                  required
                />
              </div>
              <div className="form-field">
                <label htmlFor="category">
                  Issue category <span>*</span>
                </label>
                <select
                  id="category"
                  value={draft.category}
                  onChange={(e) => change("category", e.target.value)}
                  aria-invalid={!!errors.category}
                  aria-describedby="category-error"
                >
                  <option value="">Select an issue category</option>
                  {Object.entries(LIVE_CATEGORIES).map(([key, label]) => (
                    <option value={key} key={key}>
                      {label}
                    </option>
                  ))}
                </select>
                <p className="field-error" id="category-error">
                  {errors.category}
                </p>
              </div>
              <div className="form-field">
                <label htmlFor="description">
                  Describe the issue <span>*</span>
                </label>
                <textarea
                  id="description"
                  rows={4}
                  value={draft.description}
                  onChange={(e) => change("description", e.target.value)}
                  maxLength={2000}
                  placeholder="What did you notice? Include nearby landmarks or details that could help someone find the issue."
                  aria-invalid={!!errors.description}
                  aria-describedby="description-hint description-error"
                />
                <div className="field-under">
                  <p id="description-hint" className="field-hint">
                    Minimum 20 characters. Don’t include personal information.
                  </p>
                  <span>{draft.description.length}/2000</span>
                </div>
                <p className="field-error" id="description-error">
                  {errors.description}
                </p>
              </div>
              <fieldset className="severity-fieldset">
                <legend>
                  How serious does it look? <span>*</span>
                  <small>YOUR MANUAL ASSESSMENT — NOT AN AI RESULT</small>
                </legend>
                <div className="severity-options">
                  {Object.entries(SEVERITIES).map(([key, label]) => (
                    <label
                      key={key}
                      className={`severity-option ${draft.severity === key ? "selected" : ""}`}
                    >
                      <input
                        type="radio"
                        name="severity"
                        value={key}
                        checked={draft.severity === key}
                        onChange={() => change("severity", key)}
                        aria-describedby="severity-error"
                        aria-invalid={!!errors.severity}
                      />
                      <span className={`severity-choice-dot ${key}`} />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
                <p id="severity-error" className="field-error">
                  {errors.severity}
                </p>
              </fieldset>
            </div>
          </section>
          <section className="panel form-section">
            <div className="form-section-title">
              <span>03</span>
              <div>
                <h2>Put it in the right place</h2>
                <p>Use your current location or enter coordinates manually.</p>
              </div>
              <MapPin size={20} />
            </div>
            <div className="form-section-body">
              <button
                type="button"
                onClick={locate}
                disabled={gps}
                className="button button-secondary gps-button"
              >
                {gps ? (
                  <LoaderCircle size={16} className="spin" />
                ) : (
                  <Crosshair size={16} />
                )}{" "}
                {gps ? "Finding your location…" : "Use my current location"}
              </button>
              {gpsError && (
                <p className="field-error gps-error" role="alert">
                  {gpsError}
                </p>
              )}
              {accuracy !== null && (
                <p className="field-hint gps-accuracy" role="status">
                  Location captured. Estimated accuracy: ±{accuracy} m. Confirm
                  this is the issue’s location.
                </p>
              )}
              <div className="coordinate-fields">
                <div className="form-field">
                  <label htmlFor="latitude">
                    Latitude <span>*</span>
                  </label>
                  <input
                    id="latitude"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="-90"
                    max="90"
                    placeholder="e.g. 28.4089"
                    value={draft.latitude}
                    onChange={(e) => change("latitude", e.target.value)}
                    aria-invalid={!!errors.latitude}
                    aria-describedby="latitude-error"
                  />
                  <p className="field-error" id="latitude-error">
                    {errors.latitude}
                  </p>
                </div>
                <div className="form-field">
                  <label htmlFor="longitude">
                    Longitude <span>*</span>
                  </label>
                  <input
                    id="longitude"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="-180"
                    max="180"
                    placeholder="e.g. 77.3178"
                    value={draft.longitude}
                    onChange={(e) => change("longitude", e.target.value)}
                    aria-invalid={!!errors.longitude}
                    aria-describedby="longitude-error"
                  />
                  <p className="field-error" id="longitude-error">
                    {errors.longitude}
                  </p>
                </div>
              </div>
              {coordsValid && (
                <a
                  className="text-link coordinate-link"
                  href={`https://www.openstreetmap.org/?mlat=${encodeURIComponent(draft.latitude)}&mlon=${encodeURIComponent(draft.longitude)}#map=17/${encodeURIComponent(draft.latitude)}/${encodeURIComponent(draft.longitude)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MapPin size={13} />
                  Verify coordinates on OpenStreetMap
                  <ArrowRight size={13} />
                </a>
              )}
              <p className="field-hint">
                <ShieldCheck size={12} />
                Your coordinates are only sent when you submit to an available
                reporting API.
              </p>
            </div>
          </section>
          <div className="form-actions">
            <button
              type="button"
              onClick={saveDraft}
              className="button button-secondary"
            >
              <Save size={15} />
              Save draft locally
            </button>
            <button type="submit" className="button button-primary">
              Review report
              <ArrowRight size={16} />
            </button>
          </div>
          <p className="form-privacy">
            Nothing is submitted during review. Draft text and coordinates stay
            in this browser until you delete them; photographs are not saved.
          </p>
          {review && (
            <section
              className="panel review-panel"
              tabIndex={-1}
              ref={reviewRef}
              aria-labelledby="review-heading"
            >
              <div className="panel-header">
                <div>
                  <p className="eyebrow">READY FOR A SECOND LOOK</p>
                  <h2 id="review-heading" className="panel-title">
                    Review your report
                  </h2>
                </div>
                <CheckCheck size={23} />
              </div>
              <div className="panel-body">
                <p>
                  <strong>{title}</strong>
                </p>
                <p className="field-hint">
                  Manual observation: category and severity are your selections.
                  The server runs its own trusted AI once during creation;
                  preview scores are not submitted.
                </p>
                <dl className="review-details">
                  <div>
                    <dt>Photograph</dt>
                    <dd>{file?.name}</dd>
                  </div>
                  <div>
                    <dt>Category</dt>
                    <dd>{CATEGORIES[draft.category as IssueCategory]}</dd>
                  </div>
                  <div>
                    <dt>Manual severity</dt>
                    <dd>
                      <SeverityBadge severity={draft.severity as Severity} />
                    </dd>
                  </div>
                  <div>
                    <dt>Coordinates</dt>
                    <dd>
                      {draft.latitude}, {draft.longitude}
                    </dd>
                  </div>
                </dl>
                <p className="review-description">{draft.description}</p>
                <p id="submission-reason" className="field-hint">
                  {capabilities.create
                    ? "Submitting sends this photograph, location, and description to the configured reporting API."
                    : "The backend has no submission endpoint yet. Your report has not been uploaded. Save your draft locally to keep the text and coordinates."}
                </p>
                <button
                  className="button button-primary submit-button"
                  type="button"
                  onClick={() => void submit()}
                  disabled={
                    !capabilities.create ||
                    sending ||
                    mode !== "live" ||
                    analyzing
                  }
                  aria-describedby="submission-reason"
                >
                  {sending ? (
                    <LoaderCircle size={15} className="spin" />
                  ) : (
                    <ArrowRight size={15} />
                  )}{" "}
                  {sending ? "Submitting report…" : "Submit report"}
                </button>
              </div>
            </section>
          )}
        </form>
        <aside className="report-guidance">
          <section className="panel detection-card">
            <div className="detection-icon">
              <ScanLine size={27} />
            </div>
            <h2>Analyze your road photograph</h2>
            <p>
              Runs the verified RDD2022 detector. This preview does not create a
              report or send coordinates.
            </p>
            <div className="ai-preview-actions">
              <button
                type="button"
                className="button button-primary"
                disabled={!file || analyzing || sending || mode !== "live"}
                onClick={() => void analyze()}
              >
                {analyzing ? (
                  <>
                    <LoaderCircle size={16} className="spin" /> Analyzing
                    photograph…
                  </>
                ) : (
                  "Analyze Road Damage"
                )}
              </button>
              {mode === "demo" && (
                <p>
                  Demo mode never submits reports. Switch to Live data to
                  request actual AI analysis or persist a report.
                </p>
              )}
              {!analysis && !analyzing && !analysisError && (
                <p>No AI analysis performed.</p>
              )}
              {analysisError && (
                <p role="alert" className="field-error">
                  AI analysis unavailable: {analysisError} No predictions have
                  been substituted.
                </p>
              )}
            </div>
          </section>
          {analysis && (
            <DetectionPanel analysis={analysis} imageUrl={analysisUrl} />
          )}
          <section className="panel report-tips">
            <h2>Make your report count.</h2>
            <ul>
              {[
                "Take a clear, well-lit photograph.",
                "Keep a safe distance from traffic.",
                "Confirm the exact issue location.",
                "Describe what you see, not personal details.",
              ].map((text) => (
                <li key={text}>
                  <Check size={13} />
                  {text}
                </li>
              ))}
            </ul>
            <div>
              <ShieldCheck size={18} />
              <p>
                Not an emergency service.
                <small>
                  If there’s immediate danger, contact local emergency services.
                </small>
              </p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
