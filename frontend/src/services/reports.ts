import axios from "axios";
import { api, apiUrl } from "./api";
import type {
  Report,
  ReportInput,
  ReportStatus,
  ReportStatistics,
} from "../types/report";
import {
  object,
  parseStoredReport,
  parseAnalysis,
  parseStatistics,
} from "./contracts";
import type { DetectionAnalysis } from "../types/detection";
export interface ReportCapabilities {
  list: boolean;
  detail: boolean;
  create: boolean;
  update: boolean;
}
export const EMPTY_CAPABILITIES: ReportCapabilities = {
  list: false,
  detail: false,
  create: false,
  update: false,
};
export const parseReport = (v: unknown) => parseStoredReport(v, apiUrl);
export async function discoverReportCapabilities(
  signal?: AbortSignal,
): Promise<ReportCapabilities> {
  const { data } = await api.get("/openapi.json", { signal });
  if (!object(data) || !object(data.paths))
    throw new Error("The API schema could not be read.");
  const paths = data.paths;
  const has = (p: string, m: string) =>
    object(paths[p]) && Object.hasOwn(paths[p], m);
  return {
    list: has("/api/v1/reports", "get"),
    detail: has("/api/v1/reports/{report_id}", "get"),
    create: has("/api/v1/reports", "post"),
    update: has("/api/v1/reports/{report_id}", "patch"),
  };
}
export interface ReportQuery {
  page?: number;
  limit?: number;
  category?: string;
  severity?: string;
  status?: string;
}
export async function getReports(
  params: ReportQuery = {},
  signal?: AbortSignal,
) {
  const { data } = await api.get("/api/v1/reports", { params, signal });
  if (
    !object(data) ||
    !Array.isArray(data.results) ||
    !Number.isInteger(data.total) ||
    !Number.isInteger(data.page) ||
    !Number.isInteger(data.limit) ||
    !Number.isInteger(data.total_pages)
  )
    throw new Error("Invalid paginated report response.");
  const total = data.total as number,
    page = data.page as number,
    limit = data.limit as number,
    total_pages = data.total_pages as number;
  if (
    total < 0 ||
    page !== (params.page ?? 1) ||
    limit !== (params.limit ?? 20) ||
    total_pages !== Math.ceil(total / limit)
  )
    throw new Error("Inconsistent report pagination.");
  const results = data.results.map(parseReport);
  if (
    results.length !== Math.max(0, Math.min(limit, total - (page - 1) * limit))
  )
    throw new Error("Incomplete report page.");
  return { results, total, page, limit, total_pages };
}
/** Fetch complete bounded workspace for map/filter/export; never treat one page as a city total. */
export async function listReports(signal?: AbortSignal): Promise<Report[]> {
  const first = await getReports({ page: 1, limit: 100 }, signal);
  if (first.total > 5000)
    throw new Error(
      "Workspace exceeds 5,000 reports. Server-side map/search pagination is required; no partial dataset is shown.",
    );
  const reports = [...first.results];
  for (let page = 2; page <= first.total_pages; page++) {
    const next = await getReports({ page, limit: 100 }, signal);
    if (next.total !== first.total)
      throw new Error(
        "Reports changed while loading. Refresh for a consistent view.",
      );
    reports.push(...next.results);
  }
  if (
    new Set(reports.map((r) => r.id)).size !== reports.length ||
    reports.length !== first.total
  )
    throw new Error(
      "Duplicate or incomplete reports returned. Refresh the workspace.",
    );
  return reports;
}
export async function getReportById(
  id: string,
  signal?: AbortSignal,
): Promise<Report> {
  const { data } = await api.get(`/api/v1/reports/${encodeURIComponent(id)}`, {
    signal,
  });
  const report = parseReport(data);
  if (report.id !== id)
    throw new Error("The API returned a different report ID.");
  return report;
}
export const getReport = getReportById;
export async function detectRoadDamage(
  image: File,
  signal?: AbortSignal,
): Promise<DetectionAnalysis> {
  const form = new FormData();
  form.append("image", image);
  const { data } = await api.post("/api/v1/detect", form, {
    signal,
    timeout: 60000,
  });
  return parseAnalysis(data);
}
export async function createReport(
  input: ReportInput | FormData,
): Promise<Report> {
  let body: FormData;
  let key: string;
  if (input instanceof FormData) {
    body = input;
    key = crypto.randomUUID();
  } else {
    body = new FormData();
    body.append("image", input.image);
    for (const field of [
      "title",
      "category",
      "description",
      "severity",
      "latitude",
      "longitude",
    ] as const)
      body.append(field, String(input[field]));
    key = input.submissionKey ?? crypto.randomUUID();
  }
  const { data } = await api.post("/api/v1/reports", body, {
    timeout: 60000,
    headers: { "Idempotency-Key": key },
  });
  return parseReport(data);
}
export async function updateReportStatus(
  id: string,
  status: ReportStatus,
): Promise<Report> {
  const { data } = await api.patch(
    `/api/v1/reports/${encodeURIComponent(id)}`,
    { status },
  );
  const report = parseReport(data);
  if (report.id !== id || report.status !== status)
    throw new Error("The API did not confirm the requested status.");
  return report;
}
export async function getReportImage(
  id: string,
  signal?: AbortSignal,
): Promise<Blob> {
  const { data } = await api.get<Blob>(
    `/api/v1/reports/${encodeURIComponent(id)}/image`,
    { responseType: "blob", signal },
  );
  return data;
}
export async function getStatistics(
  days?: number,
  signal?: AbortSignal,
): Promise<ReportStatistics> {
  const { data } = await api.get("/api/v1/stats", {
    params: days ? { days } : {},
    signal,
  });
  return parseStatistics(data);
}
export function reportError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED")
      return "The request timed out. A write may have completed; retry the unchanged form to reuse its submission key.";
    if (!error.response)
      return "The backend could not be reached. No successful result was confirmed.";
    const status = error.response.status;
    if (status === 503)
      return "Service unavailable: the database or verified detector is not ready. No successful submission was confirmed.";
    if (status === 404) return "The requested report or image was not found.";
    if (status === 409)
      return "Submission key conflicts with different contents. Change the form before submitting again.";
    if (status === 422)
      return "The server rejected invalid report fields. Check title, description, category, severity and coordinates.";
    if (status === 413)
      return "The photograph exceeds the upload or decoded-dimension limit.";
    if (status === 415)
      return "The photograph format is unsupported or does not match its contents.";
    if (status === 401 || status === 403)
      return "This operation is not authorized. No change was confirmed.";
    return `The API returned HTTP ${status}. No successful result was confirmed.`;
  }
  return error instanceof Error
    ? error.message
    : "The request failed. Please try again.";
}
