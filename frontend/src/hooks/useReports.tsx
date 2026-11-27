import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { ReactNode } from "react";
import { DEMO_REPORTS } from "../data/demoReports";
import {
  discoverReportCapabilities,
  EMPTY_CAPABILITIES,
  listReports,
  reportError,
  getStatistics as getServerStatistics,
} from "../services/reports";
import type { ReportCapabilities } from "../services/reports";
import { getStatistics } from "../utils/reports";
import type { ReportStatistics } from "../types/report";
import type { Report, ReportStatus } from "../types/report";
export type DataMode = "live" | "demo";
type LoadState = "loading" | "ready" | "unavailable" | "error";
interface ReportsContextType {
  mode: DataMode;
  setMode: (mode: DataMode) => void;
  reports: Report[];
  statistics: ReportStatistics;
  state: LoadState;
  error: string;
  capabilities: ReportCapabilities;
  capabilitiesReady: boolean;
  refresh: () => void;
  updateLocalDemo: (id: string, status: ReportStatus) => void;
  replaceLiveReport: (report: Report) => void;
}
const Context = createContext<ReportsContextType | null>(null);
export function ReportsProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<DataMode>(() => {
    try {
      return sessionStorage.getItem("roadguard-data-mode") === "demo"
        ? "demo"
        : "live";
    } catch {
      return "live";
    }
  });
  const [liveStats, setLiveStats] = useState<ReportStatistics | null>(null);
  const [live, setLive] = useState<Report[]>([]);
  const [demo, setDemo] = useState<Report[]>(() =>
    structuredClone(DEMO_REPORTS),
  );
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [capabilities, setCapabilities] = useState(EMPTY_CAPABILITIES);
  const [capabilitiesReady, setCapabilitiesReady] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (mode === "demo") return;
    const controller = new AbortController();
    setCapabilitiesReady(false);
    setState("loading");
    setError("");
    setLive([]);
    setLiveStats(null);
    setCapabilities(EMPTY_CAPABILITIES);
    async function load() {
      try {
        const discovered = await discoverReportCapabilities(controller.signal);
        if (controller.signal.aborted) return;
        setCapabilities(discovered);
        setCapabilitiesReady(true);
        if (!discovered.list) {
          setState("unavailable");
          return;
        }
        const [reports, stats] = await Promise.all([
          listReports(controller.signal),
          getServerStatistics(undefined, controller.signal),
        ]);
        if (!controller.signal.aborted) {
          if (reports.length !== stats.total)
            throw new Error(
              "Reports changed while loading; refresh the workspace.",
            );
          setLive(reports);
          setLiveStats(stats);
          setState("ready");
        }
      } catch (e) {
        if (!controller.signal.aborted) {
          setState("error");
          setError(reportError(e));
          setCapabilitiesReady(true);
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [revision, mode]);
  const setMode = useCallback((value: DataMode) => {
    setModeState(value);
    try {
      sessionStorage.setItem("roadguard-data-mode", value);
    } catch {
      /* Session-only preference if storage is unavailable. */
    }
  }, []);
  const refresh = useCallback(() => setRevision((v) => v + 1), []);
  const updateLocalDemo = useCallback(
    (id: string, status: ReportStatus) =>
      setDemo((items) =>
        items.map((r) =>
          r.id === id
            ? { ...r, status, updatedAt: new Date().toISOString() }
            : r,
        ),
      ),
    [],
  );
  const replaceLiveReport = useCallback((report: Report) => {
    setRevision((v) => v + 1);
    setLive((items) =>
      [report, ...items.filter((r) => r.id !== report.id)].sort(
        (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
      ),
    );
  }, []);
  return (
    <Context.Provider
      value={{
        mode,
        setMode,
        reports: mode === "demo" ? demo : live,
        statistics:
          mode === "demo"
            ? getStatistics(demo)
            : liveStats || getStatistics([]),
        state: mode === "demo" ? "ready" : state,
        error,
        capabilities,
        capabilitiesReady,
        refresh,
        updateLocalDemo,
        replaceLiveReport,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useReports() {
  const value = useContext(Context);
  if (!value) throw new Error("useReports requires ReportsProvider");
  return value;
}
