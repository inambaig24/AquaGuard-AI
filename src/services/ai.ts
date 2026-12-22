import type { TankKey } from "../types";

export type PredictionModel = "random-forest-regression" | "linear-regression";
export type AnomalyModel = "isolation-forest";
export type AnomalySeverity = "info" | "warning" | "critical";
export type AnomalyCategory = "water-flow" | "pump-operation" | "sensor-reading";

export interface LevelObservation {
  timestamp: string;
  levelPercent: number;
}

export interface SensorObservation {
  timestamp: string;
  groundLevelPercent: number | null;
  rooftopLevelPercent: number | null;
  flowLitresPerMinute: number | null;
  pumpOn: boolean | null;
  tdsPpm: number | null;
  turbidityNtu: number | null;
}

export interface LevelPredictionRequest {
  tank: TankKey;
  observations: LevelObservation[];
  horizonHours: number;
}

export interface LevelPredictionResponse {
  model: PredictionModel;
  generatedAt: string;
  predictions: LevelObservation[];
}

export interface AnomalyDetectionRequest {
  observations: SensorObservation[];
}

export interface AnomalyFinding {
  timestamp: string;
  severity: AnomalySeverity;
  category: AnomalyCategory;
  description: string;
}

export interface AnomalyDetectionResponse {
  model: AnomalyModel;
  generatedAt: string;
  findings: AnomalyFinding[];
}

export interface AiService {
  predictLevel(request: LevelPredictionRequest): Promise<LevelPredictionResponse>;
  detectAnomalies(request: AnomalyDetectionRequest): Promise<AnomalyDetectionResponse>;
}
