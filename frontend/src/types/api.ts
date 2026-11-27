export interface HealthResponse {
  status: "healthy";
  service: "roadguard-ai";
}
export type ConnectionStatus = "checking" | "connected" | "disconnected";
export interface DatabaseStatusResponse {
  status: "not_configured" | "connected" | "unavailable";
  message: string;
}
