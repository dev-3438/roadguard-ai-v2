export type Severity = "low" | "medium" | "high" | "critical";
export type ReportStatus =
  | "under_review"
  | "pending"
  | "in_progress"
  | "resolved"
  | "rejected";
export type LiveCategory =
  | "pothole"
  | "longitudinal_crack"
  | "transverse_crack"
  | "alligator_crack"
  | "other";
export type IssueCategory =
  | LiveCategory
  | "pothole"
  | "road_crack"
  | "damaged_road"
  | "surface_damage"
  | "damaged_manhole";
export interface User {
  id: string;
  name: string;
  role: "citizen" | "admin";
}
export interface DetectionResult {
  analysis?: import("./detection").DetectionAnalysis;
  status: "not_requested" | "processing" | "completed" | "failed";
  model?: string;
  predictions: {
    category: IssueCategory;
    confidence: number;
    severity?: Severity;
  }[];
}
export interface Report {
  id: string;
  title: string;
  description: string;
  category: IssueCategory;
  severity: Severity;
  status: ReportStatus;
  latitude: number;
  longitude: number;
  location: string;
  createdAt: string;
  updatedAt: string;
  imageUrl?: string;
  detection?: DetectionResult;
}
export interface ReportInput {
  image: File;
  title: string;
  submissionKey?: string;
  category: IssueCategory;
  description: string;
  latitude: number;
  longitude: number;
  severity: Severity;
}
export interface ReportStatistics {
  total: number;
  pending: number;
  resolved: number;
  critical: number;
  categories: { name: string; value: number; color: string }[];
  severities: { name: string; value: number; color: string }[];
  statuses: { name: string; value: number; color: string }[];
  timeline: { date: string; reports: number; resolved: number }[];
  resolution?: {
    resolved: number;
    resolution_rate: number;
    average_hours: number | null;
    method: string;
  };
}
