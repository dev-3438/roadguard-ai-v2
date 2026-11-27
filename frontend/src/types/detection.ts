import type { Severity } from "./report";
export interface DamageFinding {
  class_id: 0 | 1 | 2 | 3;
  class_code: "D00" | "D10" | "D20" | "D40";
  class_name:
    | "longitudinal_crack"
    | "transverse_crack"
    | "alligator_crack"
    | "pothole";
  confidence: number;
  bbox: { x1: number; y1: number; x2: number; y2: number };
  estimated_severity: Severity;
  bbox_area_ratio: number;
}
export interface DetectionAnalysis {
  model: string;
  model_sha256: string;
  image: { width: number; height: number; coordinates: "exif_oriented_pixels" };
  detections: DamageFinding[];
  summary: { total_detections: number; highest_severity: Severity | null };
  severity_method: {
    name: string;
    engineering_validated: false;
    area_thresholds: Record<string, number>;
    medium_floor_classes: string[];
    warning: string;
  };
}
