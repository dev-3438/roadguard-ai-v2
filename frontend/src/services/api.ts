import axios from "axios";
import type { DatabaseStatusResponse, HealthResponse } from "../types/api";
export const apiBaseUrl =
  import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "") || "/api-proxy";
export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 8000,
  headers: { Accept: "application/json" },
});
export async function getHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const { data } = await api.get<HealthResponse>("/health", { signal });
  // An unrelated service or SPA fallback is not a healthy RoadGuard backend.
  if (data?.status !== "healthy" || data?.service !== "roadguard-ai")
    throw new Error("Unexpected health response");
  return data;
}
export async function getDatabaseStatus(
  signal?: AbortSignal,
): Promise<DatabaseStatusResponse> {
  const { data } = await api.get<DatabaseStatusResponse>(
    "/api/v1/database/status",
    { signal },
  );
  if (
    !["not_configured", "connected", "unavailable"].includes(data?.status) ||
    typeof data?.message !== "string"
  )
    throw new Error("Unexpected database status response");
  return data;
}
export function apiUrl(path: string): string {
  return `${apiBaseUrl}${path}`;
}
