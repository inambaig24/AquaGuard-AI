export type TankKey = "groundTank" | "rooftopTank";

export interface SensorConnectionStatus {
  connected: boolean | null;
  lastSeenAt: number | null;
}

export interface SensorStatusRecord {
  groundUltrasonic: SensorConnectionStatus | null;
  rooftopUltrasonic: SensorConnectionStatus | null;
  flowMeter: SensorConnectionStatus | null;
  tds: SensorConnectionStatus | null;
  turbidity: SensorConnectionStatus | null;
}

export interface HardwareTankReading {
  distanceCm: number;
  levelPercent: number;
  updatedAt: number;
}

export interface HardwarePumpState {
  isOn: boolean;
  mode: "automatic" | "manual" | null;
  updatedAt: number;
}

export interface HardwareFlowReading {
  litresPerMinute: number;
  totalLitres: number | null;
  updatedAt: number;
}

export interface HardwareWaterQualityReading {
  tdsPpm: number | null;
  turbidityNtu: number | null;
  updatedAt: number;
}

export interface LiveHardwareTelemetryRecord {
  source: "hardware";
  receivedAt: number;
  groundTank: HardwareTankReading | null;
  rooftopTank: HardwareTankReading | null;
  pump: HardwarePumpState | null;
  flow: HardwareFlowReading | null;
  sensorStatus: SensorStatusRecord;
  waterQuality: HardwareWaterQualityReading | null;
}

export interface HardwareHistoryRecord extends LiveHardwareTelemetryRecord {
  timestamp: number;
}

export type AlertSeverity = "info" | "warning" | "critical";

export interface AlertRecord {
  source: "hardware" | "system";
  type: string;
  severity: AlertSeverity;
  message: string;
  createdAt: number;
  acknowledged: boolean;
  acknowledgedAt?: number;
}

export interface TelemetryAlertEntry extends AlertRecord {
  id: string;
}

export type SimulatedTelemetryRecord = Omit<LiveHardwareTelemetryRecord, "source"> & {
  source: "simulated";
  sessionId: string;
};

export interface SimulatedHistoryRecord extends SimulatedTelemetryRecord {
  timestamp: number;
}

export type SimulatedAlertRecord = Omit<AlertRecord, "source"> & {
  source: "simulated";
};

export interface SimulatedSessionRecord {
  source: "simulated";
  startedAt: number;
  updatedAt: number;
  current: SimulatedTelemetryRecord;
  history: Record<string, SimulatedHistoryRecord>;
  alerts: Record<string, SimulatedAlertRecord>;
}

export interface TankReading {
  levelPercent: number | null;
  distanceCm: number | null;
  capacityLitres: number | null;
  updatedAt: string | null;
}

export interface WaterQualityReading {
  tdsPpm: number | null;
  turbidityNtu: number | null;
  updatedAt: string | null;
}

export interface TelemetrySnapshot {
  groundTank: TankReading | null;
  rooftopTank: TankReading | null;
  pumpOn: boolean | null;
  automaticMode: boolean | null;
  pumpUpdatedAt: string | null;
  flowLitresPerMinute: number | null;
  totalFlowLitres: number | null;
  flowUpdatedAt: string | null;
  sensorStatus: SensorStatusRecord | null;
  quality: WaterQualityReading | null;
  receivedAt: string | null;
}

export interface TelemetryHistoryEntry {
  id: string;
  timestamp: number;
  telemetry: TelemetrySnapshot;
}

export interface TankConfiguration {
  heightCm: number | null;
  capacityLitres: number | null;
}

export interface SystemSettings {
  groundTank: TankConfiguration;
  rooftopTank: TankConfiguration;
  pumpOnThresholdPercent: number;
  pumpOffThresholdPercent: number;
  tdsWarningPpm: number;
  turbidityWarningNtu: number;
}

export type SettingsLoadStatus = "loading" | "loaded" | "empty" | "error";

export interface UserRealtimeDatabase {
  settings?: SystemSettings;
  telemetry?: {
    latest?: LiveHardwareTelemetryRecord;
    history?: Record<string, HardwareHistoryRecord>;
    alerts?: Record<string, AlertRecord>;
  };
  simulated?: Record<string, SimulatedSessionRecord>;
}

export type NavigationKey =
  | "dashboard"
  | "tanks"
  | "pump"
  | "prediction"
  | "anomalies"
  | "quality"
  | "history"
  | "analytics"
  | "alerts"
  | "settings";

export const EMPTY_TELEMETRY: TelemetrySnapshot = {
  groundTank: null,
  rooftopTank: null,
  pumpOn: null,
  automaticMode: null,
  pumpUpdatedAt: null,
  flowLitresPerMinute: null,
  totalFlowLitres: null,
  flowUpdatedAt: null,
  sensorStatus: null,
  quality: null,
  receivedAt: null,
};

export const DEFAULT_SETTINGS: SystemSettings = {
  groundTank: { heightCm: null, capacityLitres: null },
  rooftopTank: { heightCm: null, capacityLitres: null },
  pumpOnThresholdPercent: 25,
  pumpOffThresholdPercent: 90,
  tdsWarningPpm: 500,
  turbidityWarningNtu: 5,
};

function finiteOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function nonNegativeOrNull(value: unknown): number | null {
  const number = finiteOrNull(value);
  return number !== null && number >= 0 ? number : null;
}

function timestampString(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function parseSensorConnectionStatus(value: unknown): SensorConnectionStatus | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  return {
    connected: typeof record.connected === "boolean" ? record.connected : null,
    lastSeenAt: nonNegativeOrNull(record.lastSeenAt),
  };
}

function parseSensorStatus(value: unknown): SensorStatusRecord | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  return {
    groundUltrasonic: parseSensorConnectionStatus(record.groundUltrasonic),
    rooftopUltrasonic: parseSensorConnectionStatus(record.rooftopUltrasonic),
    flowMeter: parseSensorConnectionStatus(record.flowMeter),
    tds: parseSensorConnectionStatus(record.tds),
    turbidity: parseSensorConnectionStatus(record.turbidity),
  };
}

function parseTank(value: unknown): TankReading | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const levelPercent = finiteOrNull(record.levelPercent);
  const capacityLitres = finiteOrNull(record.capacityLitres);
  return {
    levelPercent: levelPercent !== null && levelPercent >= 0 && levelPercent <= 100 ? levelPercent : null,
    distanceCm: nonNegativeOrNull(record.distanceCm),
    capacityLitres: capacityLitres !== null && capacityLitres > 0 ? capacityLitres : null,
    updatedAt: timestampString(record.updatedAt),
  };
}

export function parseTelemetry(value: unknown): TelemetrySnapshot {
  if (!value || typeof value !== "object") return EMPTY_TELEMETRY;
  const record = value as Record<string, unknown>;
  const pump = record.pump && typeof record.pump === "object"
    ? record.pump as Record<string, unknown>
    : null;
  const flow = record.flow && typeof record.flow === "object"
    ? record.flow as Record<string, unknown>
    : null;
  const qualityValue = record.waterQuality ?? record.quality;
  const quality = qualityValue && typeof qualityValue === "object"
    ? qualityValue as Record<string, unknown>
    : null;
  const mode = pump?.mode;

  return {
    groundTank: parseTank(record.groundTank),
    rooftopTank: parseTank(record.rooftopTank),
    pumpOn: typeof record.pumpOn === "boolean"
      ? record.pumpOn
      : typeof pump?.isOn === "boolean" ? pump.isOn : null,
    automaticMode: typeof record.automaticMode === "boolean"
      ? record.automaticMode
      : mode === "automatic" ? true : mode === "manual" ? false : null,
    pumpUpdatedAt: timestampString(pump?.updatedAt ?? record.pumpUpdatedAt),
    flowLitresPerMinute: nonNegativeOrNull(record.flowLitresPerMinute ?? flow?.litresPerMinute),
    totalFlowLitres: nonNegativeOrNull(record.totalFlowLitres ?? flow?.totalLitres),
    flowUpdatedAt: timestampString(flow?.updatedAt ?? record.flowUpdatedAt),
    sensorStatus: parseSensorStatus(record.sensorStatus),
    quality: quality
      ? {
          tdsPpm: nonNegativeOrNull(quality.tdsPpm),
          turbidityNtu: nonNegativeOrNull(quality.turbidityNtu),
          updatedAt: timestampString(quality.updatedAt),
        }
      : null,
    receivedAt: timestampString(record.receivedAt),
  };
}

export function parseSettings(value: unknown): SystemSettings {
  if (!value || typeof value !== "object") return DEFAULT_SETTINGS;
  const record = value as Record<string, unknown>;
  const tank = (input: unknown, fallback: TankConfiguration): TankConfiguration => {
    if (!input || typeof input !== "object") return fallback;
    const config = input as Record<string, unknown>;
    const positiveOrNull = (number: unknown) => {
      const parsed = finiteOrNull(number);
      return parsed !== null && parsed > 0 ? parsed : null;
    };
    return {
      heightCm: positiveOrNull(config.heightCm),
      capacityLitres: positiveOrNull(config.capacityLitres),
    };
  };
  const numberSetting = (key: keyof SystemSettings, fallback: number, min: number, max = Number.POSITIVE_INFINITY) => {
    const number = record[key];
    return typeof number === "number" && Number.isFinite(number) && number >= min && number <= max ? number : fallback;
  };
  const pumpOnThresholdPercent = numberSetting("pumpOnThresholdPercent", DEFAULT_SETTINGS.pumpOnThresholdPercent, 0, 100);
  const pumpOffThresholdPercent = numberSetting("pumpOffThresholdPercent", DEFAULT_SETTINGS.pumpOffThresholdPercent, 0, 100);
  return {
    groundTank: tank(record.groundTank, DEFAULT_SETTINGS.groundTank),
    rooftopTank: tank(record.rooftopTank, DEFAULT_SETTINGS.rooftopTank),
    pumpOnThresholdPercent: pumpOnThresholdPercent < pumpOffThresholdPercent ? pumpOnThresholdPercent : DEFAULT_SETTINGS.pumpOnThresholdPercent,
    pumpOffThresholdPercent: pumpOnThresholdPercent < pumpOffThresholdPercent ? pumpOffThresholdPercent : DEFAULT_SETTINGS.pumpOffThresholdPercent,
    tdsWarningPpm: numberSetting("tdsWarningPpm", DEFAULT_SETTINGS.tdsWarningPpm, Number.MIN_VALUE),
    turbidityWarningNtu: numberSetting("turbidityWarningNtu", DEFAULT_SETTINGS.turbidityWarningNtu, Number.MIN_VALUE),
  };
}
