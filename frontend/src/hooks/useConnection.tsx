import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { getDatabaseStatus, getHealth } from "../services/api";
import type { ConnectionStatus, DatabaseStatusResponse } from "../types/api";
interface ConnectionState {
  status: ConnectionStatus;
  database: DatabaseStatusResponse | null;
  lastChecked: Date | null;
  latency: number | null;
  checkConnection: () => void;
}
const ConnectionContext = createContext<ConnectionState | null>(null);
export function ConnectionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<ConnectionStatus>("checking");
  const [database, setDatabase] = useState<DatabaseStatusResponse | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [latency, setLatency] = useState<number | null>(null);
  const controller = useRef<AbortController | null>(null);
  const checkConnection = useCallback(async () => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setStatus("checking");
    setDatabase(null);
    setLatency(null);
    const started = performance.now();
    try {
      await getHealth(current.signal);
      if (current.signal.aborted) return;
      setStatus("connected");
      setLatency(Math.round(performance.now() - started));
      setLastChecked(new Date());
      // Database configuration is independent of process liveness.
      try {
        const result = await getDatabaseStatus(current.signal);
        if (!current.signal.aborted) setDatabase(result);
      } catch {
        /* The UI explicitly labels unavailable database status as unknown. */
      }
    } catch {
      if (current.signal.aborted) return;
      setStatus("disconnected");
      setLatency(null);
      setLastChecked(new Date());
    }
  }, []);
  useEffect(() => {
    void checkConnection();
    const interval = window.setInterval(() => void checkConnection(), 30_000);
    return () => {
      controller.current?.abort();
      window.clearInterval(interval);
    };
  }, [checkConnection]);
  return (
    <ConnectionContext.Provider
      value={{ status, database, lastChecked, latency, checkConnection }}
    >
      {children}
    </ConnectionContext.Provider>
  );
}
export function useConnection(): ConnectionState {
  const context = useContext(ConnectionContext);
  if (!context) throw new Error("useConnection requires ConnectionProvider");
  return context;
}
