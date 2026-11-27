import type { DetectionAnalysis } from "../../types/detection";
import { CATEGORIES } from "../../utils/reports";
import { SeverityBadge } from "../ui/SeverityBadge";
export function DetectionPanel({
  analysis,
  imageUrl,
}: {
  analysis: DetectionAnalysis;
  imageUrl?: string;
}) {
  const { width, height } = analysis.image;
  return (
    <section
      className="panel ai-results"
      aria-label="Actual AI detection results"
    >
      <div className="panel-header">
        <h2 className="panel-title">AI detection results</h2>
        <span className="quiet-chip">REAL MODEL OUTPUT</span>
      </div>
      <div className="panel-body">
        <p>
          <strong>{analysis.summary.total_detections} detections</strong> ·{" "}
          {analysis.model}
        </p>
        {imageUrl && (
          <div
            className="ai-overlay"
            style={{ aspectRatio: `${width}/${height}` }}
          >
            <img
              src={imageUrl}
              alt="Road photograph with model bounding boxes"
            />
            <svg
              viewBox={`0 0 ${width} ${height}`}
              role="img"
              aria-label="Model bounding boxes in original oriented-image coordinates"
            >
              {analysis.detections.map((d, i) => (
                <g key={i}>
                  <rect
                    x={d.bbox.x1}
                    y={d.bbox.y1}
                    width={d.bbox.x2 - d.bbox.x1}
                    height={d.bbox.y2 - d.bbox.y1}
                    fill="none"
                    stroke={i % 2 ? "#ffbf47" : "#00e4ff"}
                    strokeWidth={Math.max(width / 200, 2)}
                  />
                  <text
                    x={d.bbox.x1 + 3}
                    y={Math.max(14, d.bbox.y1 - 5)}
                    fill="white"
                    stroke="#0b1428"
                    strokeWidth={2}
                    paintOrder="stroke"
                    fontSize={Math.max(width / 35, 12)}
                  >
                    {d.class_code} {(d.confidence * 100).toFixed(2)}%
                  </text>
                </g>
              ))}
            </svg>
          </div>
        )}
        {!analysis.detections.length ? (
          <p role="status">
            No road-damage detections above the model threshold. This does not
            certify that the road is safe. You may submit an explicitly labelled
            manual observation.
          </p>
        ) : (
          <ul className="ai-findings">
            {analysis.detections.map((d, i) => (
              <li key={i}>
                <strong>
                  {d.class_code} · {CATEGORIES[d.class_name]}
                </strong>
                <span>Confidence: {(d.confidence * 100).toFixed(2)}%</span>
                <span>
                  Estimated severity:{" "}
                  <SeverityBadge severity={d.estimated_severity} />
                </span>
                <small>
                  Box:{" "}
                  {Object.values(d.bbox)
                    .map((n) => n.toFixed(1))
                    .join(", ")}{" "}
                  px
                </small>
              </li>
            ))}
          </ul>
        )}
        <p className="field-hint">
          {analysis.severity_method.warning} Severity is not engineering
          validated. Overlapping labels may refer to one defect. Human review is
          required.
        </p>
        <p className="field-hint">
          Category and report severity remain the citizen’s manual observations.
          Persisted findings are generated independently by the server at
          submission.
        </p>
      </div>
    </section>
  );
}
