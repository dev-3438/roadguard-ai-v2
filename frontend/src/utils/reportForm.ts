import type { IssueCategory, Severity } from "../types/report";
import { LIVE_CATEGORIES as CATEGORIES, SEVERITIES } from "./reports";
export const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
export interface ReportDraft {
  title?: string;
  category: string;
  description: string;
  latitude: string;
  longitude: string;
  severity: string;
}
export const EMPTY_DRAFT: ReportDraft = {
  category: "",
  description: "",
  latitude: "",
  longitude: "",
  severity: "",
};
export const DRAFT_KEY = "roadguard-report-draft-v1";
export async function validateImage(file: File): Promise<string | null> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    return "Choose a JPEG, PNG, or WebP image. Other formats are not supported.";
  if (file.size > MAX_IMAGE_SIZE) return "The image must be 10 MB or smaller.";
  if (file.size === 0) return "This image is empty. Choose another photograph.";
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => bytes[i] === n);
  const webp =
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (
    !(
      (file.type === "image/jpeg" && jpeg) ||
      (file.type === "image/png" && png) ||
      (file.type === "image/webp" && webp)
    )
  )
    return "The image contents don’t match its format. Choose a valid photograph.";
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (img.width === 0 || img.height === 0)
      return "This photograph could not be decoded.";
  } catch {
    return "This photograph could not be decoded. It may be damaged.";
  } finally {
    URL.revokeObjectURL(url);
  }
  return null;
}
export function validateDraft(draft: ReportDraft, hasImage: boolean) {
  const errors: Partial<Record<keyof ReportDraft | "image", string>> = {};
  if (!hasImage)
    errors.image = "Add a road photograph before reviewing your report.";
  if (!Object.hasOwn(CATEGORIES, draft.category))
    errors.category = "Choose an issue category.";
  if (draft.description.trim().length < 20)
    errors.description = "Add at least 20 characters of useful detail.";
  if (draft.description.length > 2000)
    errors.description = "Keep the description within 2,000 characters.";
  const lat = Number(draft.latitude),
    lng = Number(draft.longitude);
  if (!draft.latitude.trim() || !Number.isFinite(lat) || Math.abs(lat) > 90)
    errors.latitude = "Enter a latitude between −90 and 90.";
  if (!draft.longitude.trim() || !Number.isFinite(lng) || Math.abs(lng) > 180)
    errors.longitude = "Enter a longitude between −180 and 180.";
  if (!Object.hasOwn(SEVERITIES, draft.severity))
    errors.severity = "Choose a manual severity level.";
  return errors;
}
export function readSavedDraft(): {
  draft: ReportDraft;
  savedAt: string;
} | null {
  const text = localStorage.getItem(DRAFT_KEY);
  if (!text) return null;
  const value: unknown = JSON.parse(text);
  if (
    !value ||
    typeof value !== "object" ||
    !("draft" in value) ||
    !("savedAt" in value) ||
    typeof value.savedAt !== "string" ||
    !value.draft ||
    typeof value.draft !== "object"
  )
    return null;
  const draft = value.draft as Record<string, unknown>;
  if (!Object.keys(EMPTY_DRAFT).every((key) => typeof draft[key] === "string"))
    return null;
  const result = draft as unknown as ReportDraft;
  return {
    draft: {
      title:
        typeof result.title === "string"
          ? result.title.slice(0, 150)
          : "Road damage report",
      category: Object.hasOwn(CATEGORIES, result.category)
        ? (result.category as IssueCategory)
        : "",
      description: result.description.slice(0, 2000),
      latitude: result.latitude.slice(0, 30),
      longitude: result.longitude.slice(0, 30),
      severity: Object.hasOwn(SEVERITIES, result.severity)
        ? (result.severity as Severity)
        : "",
    },
    savedAt: value.savedAt,
  };
}
