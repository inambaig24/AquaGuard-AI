import type { SystemSettings, TelemetrySnapshot } from "../types";

export type DemoScenario = "low-water" | "full-tank" | "pump-on" | "pump-off" | "sensor-warning";
export type DemoSeverity = "info" | "warning" | "critical";

export interface DemoHistoryPoint {
  time: string;
  timestamp: number;
  ground: number | null;
  rooftop: number | null;
  flow: number | null;
  consumption: number | null;
  pump: number | null;
  tds: number | null;
  turbidity: number | null;
  forecast: number | null;
}

export interface DemoEvent {
  id: string;
  title: string;
  detail: string;
  recommendation: string;
  severity: DemoSeverity;
  createdAt: string;
  anomaly: boolean;
}

export interface DemoSnapshot {
  telemetry: TelemetrySnapshot;
  tankHeightsCm: { ground: number; rooftop: number };
  consumptionLitres: number;
  pumpRuntimeSeconds: number;
  updatedAt: string;
  history: DemoHistoryPoint[];
  events: DemoEvent[];
}

export interface DemoSimulationState {
  snapshot: DemoSnapshot;
  running: boolean;
}

export const DEMO_INTERVAL_MS = 5000;

const DEMO_TANKS = {
  ground: { capacityLitres: 5000, heightCm: 240 },
  rooftop: { capacityLitres: 1500, heightCm: 160 },
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function makeTank(levelPercent: number, heightCm: number, capacityLitres: number, now: number) {
  const level = clamp(levelPercent, 0, 100);
  return {
    levelPercent: level,
    distanceCm: heightCm * (1 - level / 100),
    capacityLitres,
    updatedAt: new Date(now).toISOString(),
  };
}

function makeHistoryPoint(snapshot: Omit<DemoSnapshot, "history" | "events">, timestamp: number): DemoHistoryPoint {
  return {
    time: formatTime(timestamp),
    timestamp,
    ground: snapshot.telemetry.groundTank?.levelPercent ?? null,
    rooftop: snapshot.telemetry.rooftopTank?.levelPercent ?? null,
    flow: snapshot.telemetry.flowLitresPerMinute,
    consumption: snapshot.consumptionLitres,
    pump: snapshot.telemetry.pumpOn === null ? null : snapshot.telemetry.pumpOn ? 1 : 0,
    tds: snapshot.telemetry.quality?.tdsPpm ?? null,
    turbidity: snapshot.telemetry.quality?.turbidityNtu ?? null,
    forecast: null,
  };
}

function appendEvent(
  snapshot: DemoSnapshot,
  title: string,
  detail: string,
  recommendation: string,
  severity: DemoSeverity,
  anomaly: boolean,
  timestamp: number,
): DemoSnapshot {
  const event: DemoEvent = {
    id: `${timestamp}-${snapshot.events.length}`,
    title,
    detail,
    recommendation,
    severity,
    createdAt: new Date(timestamp).toISOString(),
    anomaly,
  };
  return { ...snapshot, events: [event, ...snapshot.events].slice(0, 20) };
}

export function createDemoSnapshot(now = Date.now()): DemoSnapshot {
  const groundLevel = 75;
  const rooftopLevel = 48;
  const telemetry: TelemetrySnapshot = {
    groundTank: makeTank(groundLevel, DEMO_TANKS.ground.heightCm, DEMO_TANKS.ground.capacityLitres, now),
    rooftopTank: makeTank(rooftopLevel, DEMO_TANKS.rooftop.heightCm, DEMO_TANKS.rooftop.capacityLitres, now),
    pumpOn: true,
    automaticMode: true,
    pumpUpdatedAt: new Date(now).toISOString(),
    flowLitresPerMinute: 12.2,
    totalFlowLitres: null,
    flowUpdatedAt: new Date(now).toISOString(),
    sensorStatus: null,
    quality: {
      tdsPpm: 285,
      turbidityNtu: 1.8,
      updatedAt: new Date(now).toISOString(),
    },
    receivedAt: new Date(now).toISOString(),
  };
  const base = {
    telemetry,
    tankHeightsCm: { ground: DEMO_TANKS.ground.heightCm, rooftop: DEMO_TANKS.rooftop.heightCm },
    consumptionLitres: 26,
    pumpRuntimeSeconds: 0,
    updatedAt: new Date(now).toISOString(),
  };
  const history = Array.from({ length: 8 }, (_, index) => {
    const progress = index / 7;
    const historicalTime = now - (7 - index) * 60 * 60 * 1000;
    const ground = makeTank(76.4 - progress * 1.4, DEMO_TANKS.ground.heightCm, DEMO_TANKS.ground.capacityLitres, historicalTime);
    const rooftop = makeTank(45 + progress * 3, DEMO_TANKS.rooftop.heightCm, DEMO_TANKS.rooftop.capacityLitres, historicalTime);
    return {
      time: formatTime(historicalTime),
      timestamp: historicalTime,
      ground: ground.levelPercent,
      rooftop: rooftop.levelPercent,
      flow: index === 7 ? 12.2 : progress > 0.55 && progress < 0.95 ? 11.6 + progress : 0,
      consumption: progress * 26,
      pump: index === 7 || (progress > 0.55 && progress < 0.95) ? 1 : 0,
      tds: 282 + progress * 3,
      turbidity: 1.6 + progress * 0.2,
      forecast: null,
    };
  });
  return { ...base, history, events: [] };
}

export function createDemoSimulation(): DemoSimulationState {
  return { snapshot: createDemoSnapshot(), running: false };
}

export function advanceDemoSnapshot(
  snapshot: DemoSnapshot,
  settings: SystemSettings,
  now = Date.now(),
): DemoSnapshot {
  const elapsedSeconds = clamp((now - Date.parse(snapshot.updatedAt)) / 1000, 0, DEMO_INTERVAL_MS / 1000);
  const elapsedMinutes = elapsedSeconds / 60;
  const telemetry = snapshot.telemetry;
  const groundLevel = telemetry.groundTank?.levelPercent ?? 68;
  const rooftopLevel = telemetry.rooftopTank?.levelPercent ?? 56;
  const pumpOn = telemetry.pumpOn === true;
  const flow = pumpOn ? clamp(12.2 + Math.sin(now / 9000) * 0.8, 10, 14) : 0;
  const transferredLitres = flow * elapsedMinutes;
  const consumedLitres = 1.6 * elapsedMinutes;
  const nextConsumption = snapshot.consumptionLitres + consumedLitres;
  const nextGroundLevel = groundLevel - (transferredLitres / DEMO_TANKS.ground.capacityLitres) * 100;
  const nextRooftopLevel = rooftopLevel
    + ((transferredLitres - consumedLitres) / DEMO_TANKS.rooftop.capacityLitres) * 100;
  const tds = telemetry.quality?.tdsPpm ?? 285;
  const turbidity = telemetry.quality?.turbidityNtu ?? 1.8;
  const nextTelemetry: TelemetrySnapshot = {
    ...telemetry,
    groundTank: makeTank(nextGroundLevel, DEMO_TANKS.ground.heightCm, DEMO_TANKS.ground.capacityLitres, now),
    rooftopTank: makeTank(nextRooftopLevel, DEMO_TANKS.rooftop.heightCm, DEMO_TANKS.rooftop.capacityLitres, now),
    flowLitresPerMinute: flow,
    totalFlowLitres: null,
    sensorStatus: null,
    quality: {
      tdsPpm: telemetry.quality === null || telemetry.quality.tdsPpm === null ? null : tds + Math.sin(now / 25000) * 2,
      turbidityNtu: telemetry.quality === null || telemetry.quality.turbidityNtu === null ? null : Math.max(0, turbidity + Math.sin(now / 37000) * 0.08),
      updatedAt: new Date(now).toISOString(),
    },
    receivedAt: new Date(now).toISOString(),
  };
  let next: DemoSnapshot = {
    ...snapshot,
    telemetry: nextTelemetry,
    consumptionLitres: nextConsumption,
    pumpRuntimeSeconds: snapshot.pumpRuntimeSeconds + (pumpOn ? elapsedSeconds : 0),
    updatedAt: new Date(now).toISOString(),
  };
  next = { ...next, history: [...snapshot.history, makeHistoryPoint(next, now)].slice(-36) };

  if (
    groundLevel > settings.pumpOnThresholdPercent
    && (nextTelemetry.groundTank?.levelPercent ?? 100) <= settings.pumpOnThresholdPercent
  ) {
    next = appendEvent(
      next,
      "Ground tank low-level threshold reached",
      "The simulated ground tank crossed the configured pump-on threshold.",
      "Review the configured threshold and verify the ground tank sensor.",
      "warning",
      true,
      now,
    );
  }
  if (
    rooftopLevel < settings.pumpOffThresholdPercent
    && (nextTelemetry.rooftopTank?.levelPercent ?? 0) >= settings.pumpOffThresholdPercent
  ) {
    next = appendEvent(
      next,
      "Rooftop tank reached pump-off threshold",
      "The simulated rooftop tank crossed the configured pump-off threshold.",
      "Verify the pump cutoff threshold and rooftop sensor reading.",
      "warning",
      true,
      now,
    );
  }
  return next;
}

export function applyDemoScenario(
  snapshot: DemoSnapshot,
  scenario: DemoScenario,
  settings: SystemSettings,
  now = Date.now(),
): DemoSnapshot {
  const current = snapshot.telemetry;
  let nextTelemetry = { ...current };
  let event: Omit<DemoEvent, "id" | "createdAt">;

  switch (scenario) {
    case "low-water":
      nextTelemetry = {
        ...current,
        groundTank: makeTank(
          clamp(settings.pumpOnThresholdPercent - 7, 0, 18),
          DEMO_TANKS.ground.heightCm,
          DEMO_TANKS.ground.capacityLitres,
          now,
        ),
        pumpOn: false,
        flowLitresPerMinute: 0,
      };
      event = {
        title: "Ground tank low-water warning",
        detail: "The simulated ground tank is at or below its configured pump-on threshold.",
        recommendation: "Inspect the ground tank supply and confirm the level sensor reading.",
        severity: "warning",
        anomaly: true,
      };
      break;
    case "full-tank":
      nextTelemetry = {
        ...current,
        rooftopTank: makeTank(96, DEMO_TANKS.rooftop.heightCm, DEMO_TANKS.rooftop.capacityLitres, now),
        pumpOn: false,
        flowLitresPerMinute: 0,
      };
      event = {
        title: "Rooftop tank near capacity",
        detail: "The simulated rooftop tank has reached 96% capacity.",
        recommendation: "Verify the pump cutoff and rooftop level sensor before operating hardware.",
        severity: "warning",
        anomaly: true,
      };
      break;
    case "pump-on":
      nextTelemetry = {
        ...current,
        groundTank: makeTank(75, DEMO_TANKS.ground.heightCm, DEMO_TANKS.ground.capacityLitres, now),
        rooftopTank: makeTank(48, DEMO_TANKS.rooftop.heightCm, DEMO_TANKS.rooftop.capacityLitres, now),
        pumpOn: true,
        flowLitresPerMinute: 12.2,
        automaticMode: false,
      };
      event = {
        title: "Pump started in presentation simulation",
        detail: "Simulated pump operation is active; no physical pump command was sent.",
        recommendation: "Confirm the pump and pipe status only on the physical system.",
        severity: "info",
        anomaly: false,
      };
      break;
    case "pump-off":
      nextTelemetry = { ...current, pumpOn: false, flowLitresPerMinute: 0, automaticMode: false };
      event = {
        title: "Pump stopped in presentation simulation",
        detail: "Simulated pump operation is stopped; no physical pump command was sent.",
        recommendation: "Physical pump state must be verified independently.",
        severity: "info",
        anomaly: false,
      };
      break;
    case "sensor-warning":
      nextTelemetry = {
        ...current,
        quality: {
          tdsPpm: Math.max(820, settings.tdsWarningPpm * 1.5),
          turbidityNtu: Math.max(7.4, settings.turbidityWarningNtu * 1.5),
          updatedAt: new Date(now).toISOString(),
        },
      };
      event = {
        title: "Water-quality sensor warning",
        detail: "Simulated TDS and turbidity readings exceed the configured screening thresholds.",
        recommendation: "Inspect the water-quality sensors and follow verified water-safety procedures.",
        severity: "critical",
        anomaly: true,
      };
      break;
  }

  const base: DemoSnapshot = {
    ...snapshot,
    telemetry: {
      ...nextTelemetry,
      pumpUpdatedAt: nextTelemetry.pumpOn !== current.pumpOn
        ? new Date(now).toISOString()
        : current.pumpUpdatedAt,
    },
    updatedAt: new Date(now).toISOString(),
  };
  const next = appendEvent(
    base,
    event.title,
    event.detail,
    event.recommendation,
    event.severity,
    event.anomaly,
    now,
  );
  return {
    ...next,
    history: [...snapshot.history, makeHistoryPoint(next, now)].slice(-36),
  };
}

export function createDemoForecast(snapshot: DemoSnapshot): DemoHistoryPoint[] {
  const history: DemoHistoryPoint[] = snapshot.history.map((point) => ({ ...point, forecast: null }));
  const currentLevel = snapshot.telemetry.groundTank?.levelPercent ?? 0;
  const trendPerHour = snapshot.telemetry.pumpOn === true ? -0.9 : -0.25;
  const currentPoint: DemoHistoryPoint = {
    ...makeHistoryPoint(snapshot, Date.parse(snapshot.updatedAt)),
    forecast: currentLevel,
  };
  const future = Array.from({ length: 6 }, (_, index): DemoHistoryPoint => {
    const hoursAhead = index + 1;
    return {
      time: `+${hoursAhead}h`,
      timestamp: Date.parse(snapshot.updatedAt) + hoursAhead * 60 * 60 * 1000,
      ground: null,
      rooftop: null,
      flow: null,
      consumption: null,
      pump: null,
      tds: null,
      turbidity: null,
      forecast: clamp(currentLevel + trendPerHour * hoursAhead, 0, 100),
    };
  });
  if (history.length > 0) history[history.length - 1] = currentPoint;
  else history.push(currentPoint);
  return [...history.slice(-12), ...future];
}
