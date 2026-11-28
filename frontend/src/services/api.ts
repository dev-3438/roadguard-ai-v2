
import axios from "axios";
import type {
  DatabaseStatusResponse,
  HealthResponse,
} from "../types/api";

export const apiBaseUrl =
  import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "") ||
  "/api-proxy";

export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 30000,
  headers: {
    Accept: "application/json",
  },
});

export async function getHealth(
  signal?: AbortSignal,
): Promise<HealthResponse> {
  const { data } = await api.get<HealthResponse>("/health", {
    signal,
  });

  // Any successful HTTP response is accepted here.
  return data;
}

export async function getDatabaseStatus(
  signal?: AbortSignal,
): Promise<DatabaseStatusResponse> {
  const { data } = await api.get<DatabaseStatusResponse>(
    "/api/v1/database/status",
    { signal },
  );

  return data;
}

export function apiUrl(path: string): string {
  return `${apiBaseUrl}${path}`;
}
