import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  ZoomControl,
  useMap,
} from "react-leaflet";
import { divIcon, latLngBounds } from "leaflet";
import { ArrowUpRight, Crosshair, Info, Layers3 } from "lucide-react";
import type { Report } from "../../types/report";
import { CATEGORIES, SEVERITY_COLORS } from "../../utils/reports";
import { SeverityBadge } from "../ui/SeverityBadge";
import { StatusBadge } from "../ui/StatusBadge";
import "leaflet/dist/leaflet.css";
function ViewController({
  reports,
  selected,
  revision,
}: {
  reports: Report[];
  selected: Report | undefined;
  revision: number;
}) {
  const map = useMap();
  useEffect(() => {
    const size = new ResizeObserver(() => map.invalidateSize());
    size.observe(map.getContainer());
    return () => size.disconnect();
  }, [map]);
  useEffect(() => {
    if (reports.length) {
      const bounds = latLngBounds(
        reports.map((r) => [r.latitude, r.longitude]),
      );
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 15, animate: false });
    } else map.setView([28.4089, 77.3178], 12, { animate: false });
  }, [map, reports, revision]);
  useEffect(() => {
    if (selected)
      map.setView([selected.latitude, selected.longitude], 16, {
        animate: false,
      });
  }, [map, selected]);
  return null;
}
export function IssueMap({
  reports,
  selectedId,
  onSelect,
  mode,
}: {
  reports: Report[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  mode: "live" | "demo";
}) {
  const [revision, setRevision] = useState(0);
  const [tileError, setTileError] = useState(false);
  const selected = reports.find((r) => r.id === selectedId);
  const icons = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(SEVERITY_COLORS).map(([severity, color]) => [
          severity,
          divIcon({
            className: "issue-marker-wrapper",
            html: `<span class="issue-marker" style="--marker-color:${color}"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true"><path d="M10 4v7m0 3h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>`,
            iconSize: [30, 36],
            iconAnchor: [15, 33],
            popupAnchor: [0, -35],
          }),
        ]),
      ),
    [],
  );
  return (
    <div className="issue-map-wrap">
      <MapContainer
        center={[28.4089, 77.3178]}
        zoom={12}
        zoomControl={false}
        scrollWheelZoom={false}
        className="issue-map"
        aria-label={`${mode === "demo" ? "Demonstration" : "Live"} report locations on OpenStreetMap`}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{ tileerror: () => setTileError(true) }}
        />
        <ZoomControl position="bottomright" />
        <ViewController
          reports={reports}
          selected={selected}
          revision={revision}
        />
        {reports.map((r) => (
          <Marker
            key={r.id}
            position={[r.latitude, r.longitude]}
            icon={icons[r.severity]}
            title={`${r.id}: ${r.title}`}
            alt={`${r.title}, ${r.latitude}, ${r.longitude}`}
            eventHandlers={{ click: () => onSelect(r.id) }}
          >
            <Popup>
              <div className="report-map-popup">
                <span>{mode === "demo" ? "DEMONSTRATION REPORT" : r.id}</span>
                <h3>{r.title}</h3>
                <p>{r.location}</p>
                <div>
                  <SeverityBadge severity={r.severity} />
                  <StatusBadge status={r.status} />
                </div>
                <small>
                  {CATEGORIES[r.category]} · {r.latitude.toFixed(4)},{" "}
                  {r.longitude.toFixed(4)}
                </small>
                <Link to={`/reports/${encodeURIComponent(r.id)}`}>
                  View report details
                  <ArrowUpRight size={13} />
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      <div className="map-overlay-label">
        <Layers3 size={13} />
        {mode === "demo" ? "DEMO REPORT LOCATIONS" : "REPORT LOCATIONS"}
      </div>
      <button
        className="map-fit-button"
        onClick={() => setRevision((v) => v + 1)}
        aria-label="Fit all report locations"
        disabled={!reports.length}
      >
        <Crosshair size={17} />
      </button>
      {tileError && (
        <div className="map-tile-error" role="status">
          <Info size={14} />
          Some map tiles could not load. Check your network; report coordinates
          remain available in the list.
        </div>
      )}
    </div>
  );
}
