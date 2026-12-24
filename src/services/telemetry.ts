import {
  get,
  limitToLast,
  onValue,
  orderByKey,
  query,
  ref,
  set,
  type DataSnapshot,
  type Database,
} from "firebase/database";
import type {
  SystemSettings,
  TelemetryAlertEntry,
  TelemetryHistoryEntry,
  TelemetrySnapshot,
} from "../types";
import { DEFAULT_SETTINGS, parseSettings, parseTelemetry } from "../types";
import { database } from "../firebase";

const HISTORY_LIMIT_DEFAULT = 100;
const HISTORY_LIMIT_MAX = 1000;

function getDatabase(): Database {
  if (!database) {
    throw new Error("Firebase Realtime Database is not configured.");
  }
  return database;
}

function userPath(uid: string, path: string): string {
  if (!uid.trim()) {
    throw new Error("A signed-in user ID is required to access database data.");
  }
  return `users/${uid}/${path}`;
}

function requireLimit(limit: number): number {
  if (!Number.isInteger(limit) || limit < 1 || limit > HISTORY_LIMIT_MAX) {
    throw new RangeError(`The record limit must be between 1 and ${HISTORY_LIMIT_MAX}.`);
  }
  return limit;
}

function asError(error: unknown): Error {
  return error instanceof Error ? error : new Error("Unable to read Realtime Database data.");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseLiveTelemetry(value: unknown): TelemetrySnapshot {
  if (value !== null && value !== undefined && (!isRecord(value) || value.source !== "hardware")) {
    throw new Error("The live telemetry node must contain hardware data, not simulated data.");
  }
  return parseTelemetry(value);
}

function parseHistory(snapshot: DataSnapshot): TelemetryHistoryEntry[] {
  const entries: TelemetryHistoryEntry[] = [];
  snapshot.forEach((child) => {
    const value: unknown = child.val();
    if (
      !child.key ||
      !isRecord(value) ||
      value.source !== "hardware" ||
      typeof value.timestamp !== "number" ||
      !Number.isFinite(value.timestamp) ||
      Number.isNaN(new Date(value.timestamp).getTime())
    ) {
      throw new Error("A telemetry history record has an invalid key, source, or timestamp.");
    }
    entries.push({
      id: child.key,
      timestamp: value.timestamp,
      telemetry: parseLiveTelemetry(value),
    });
  });
  return entries.sort((left, right) => left.timestamp - right.timestamp);
}

function parseAlerts(snapshot: DataSnapshot): TelemetryAlertEntry[] {
  const alerts: TelemetryAlertEntry[] = [];
  snapshot.forEach((child) => {
    const value: unknown = child.val();
    if (
      !child.key ||
      !isRecord(value) ||
      (value.source !== "hardware" && value.source !== "system") ||
      typeof value.type !== "string" ||
      (value.severity !== "info" && value.severity !== "warning" && value.severity !== "critical") ||
      typeof value.message !== "string" ||
      typeof value.createdAt !== "number" ||
      !Number.isFinite(value.createdAt) ||
      Number.isNaN(new Date(value.createdAt).getTime()) ||
      typeof value.acknowledged !== "boolean" ||
      (value.acknowledgedAt !== undefined &&
        value.acknowledgedAt !== null &&
        (typeof value.acknowledgedAt !== "number" || !Number.isFinite(value.acknowledgedAt)))
    ) {
      throw new Error("An alert record does not match the Realtime Database schema.");
    }
    const alert: TelemetryAlertEntry = {
      id: child.key,
      source: value.source,
      type: value.type,
      severity: value.severity,
      message: value.message,
      createdAt: value.createdAt,
      acknowledged: value.acknowledged,
    };
    if (typeof value.acknowledgedAt === "number") {
      alert.acknowledgedAt = value.acknowledgedAt;
    }
    alerts.push(alert);
  });
  return alerts.sort((left, right) => right.createdAt - left.createdAt);
}

function subscribe<T>(
  path: string,
  parse: (snapshot: DataSnapshot) => T,
  onData: (value: T) => void,
  onError: (error: Error) => void,
  limit?: number,
): () => void {
  let databaseInstance: Database;
  try {
    databaseInstance = getDatabase();
  } catch (error) {
    onError(asError(error));
    return () => undefined;
  }

  const reference = ref(databaseInstance, path);
  const source = limit === undefined
    ? reference
    : query(reference, orderByKey(), limitToLast(limit));
  return onValue(
    source,
    (snapshot) => {
      try {
        onData(parse(snapshot));
      } catch (error) {
        onError(asError(error));
      }
    },
    onError,
  );
}

export async function readLiveTelemetry(uid: string): Promise<TelemetrySnapshot> {
  const snapshot = await get(ref(getDatabase(), userPath(uid, "telemetry/latest")));
  return parseLiveTelemetry(snapshot.val());
}

export function watchLiveTelemetry(
  uid: string,
  onData: (value: TelemetrySnapshot) => void,
  onError: (error: Error) => void,
): () => void {
  let path: string;
  try {
    path = userPath(uid, "telemetry/latest");
  } catch (error) {
    onError(asError(error));
    return () => undefined;
  }
  return subscribe(path, (snapshot) => parseLiveTelemetry(snapshot.val()), onData, onError);
}

export async function readSystemSettings(uid: string): Promise<SystemSettings> {
  const snapshot = await get(ref(getDatabase(), userPath(uid, "settings")));
  return snapshot.exists() ? parseSettings(snapshot.val()) : DEFAULT_SETTINGS;
}

export function watchLatestTelemetry(
  uid: string,
  onData: (value: unknown) => void,
  onError: (error: Error) => void,
): () => void {
  return watchLiveTelemetry(uid, onData, onError);
}

export function watchSystemSettings(
  uid: string,
  onData: (value: unknown, exists: boolean) => void,
  onError: (error: Error) => void,
): () => void {
  let path: string;
  try {
    path = userPath(uid, "settings");
  } catch (error) {
    onError(asError(error));
    return () => undefined;
  }
  return subscribe(
    path,
    (snapshot) => ({ value: snapshot.val(), exists: snapshot.exists() }),
    ({ value, exists }) => onData(value, exists),
    onError,
  );
}

export async function readTelemetryHistory(
  uid: string,
  limit = HISTORY_LIMIT_DEFAULT,
): Promise<TelemetryHistoryEntry[]> {
  const historyQuery = query(
    ref(getDatabase(), userPath(uid, "telemetry/history")),
    orderByKey(),
    limitToLast(requireLimit(limit)),
  );
  return parseHistory(await get(historyQuery));
}

export function watchTelemetryHistory(
  uid: string,
  onData: (entries: TelemetryHistoryEntry[]) => void,
  onError: (error: Error) => void,
  limit = HISTORY_LIMIT_DEFAULT,
): () => void {
  let path: string;
  let boundedLimit: number;
  try {
    path = userPath(uid, "telemetry/history");
    boundedLimit = requireLimit(limit);
  } catch (error) {
    onError(asError(error));
    return () => undefined;
  }
  return subscribe(
    path,
    parseHistory,
    onData,
    onError,
    boundedLimit,
  );
}

export async function readAlerts(uid: string, limit = HISTORY_LIMIT_DEFAULT): Promise<TelemetryAlertEntry[]> {
  const alertsQuery = query(
    ref(getDatabase(), userPath(uid, "telemetry/alerts")),
    orderByKey(),
    limitToLast(requireLimit(limit)),
  );
  return parseAlerts(await get(alertsQuery));
}

export function watchAlerts(
  uid: string,
  onData: (alerts: TelemetryAlertEntry[]) => void,
  onError: (error: Error) => void,
  limit = HISTORY_LIMIT_DEFAULT,
): () => void {
  let path: string;
  let boundedLimit: number;
  try {
    path = userPath(uid, "telemetry/alerts");
    boundedLimit = requireLimit(limit);
  } catch (error) {
    onError(asError(error));
    return () => undefined;
  }
  return subscribe(path, parseAlerts, onData, onError, boundedLimit);
}

export async function saveSystemSettings(uid: string, settings: SystemSettings): Promise<void> {
  await set(ref(getDatabase(), userPath(uid, "settings")), settings);
}
