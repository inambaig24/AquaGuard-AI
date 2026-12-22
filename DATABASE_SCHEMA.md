# AquaGuard AI Realtime Database schema

This schema keeps the existing per-user settings and live telemetry path while separating hardware history, alerts, and simulated sessions. It defines a data contract; it does not seed readings or change Firebase rules.

## Paths

```text
users/{uid}/
  settings
  telemetry/
    latest
    history/{pushId}
    alerts/{alertId}
  simulated/{sessionId}
```

`uid` is the authenticated Firebase user's UID. The existing dashboard reads `telemetry/latest`; its Firebase service converts persisted records to the dashboard's display model.

## Live hardware record

`users/{uid}/telemetry/latest` stores the latest device-reported snapshot:

| Field | Type | Meaning |
|---|---|---|
| `source` | `"hardware"` | Required discriminator; never use `"simulated"` here. |
| `receivedAt` | number | UTC Unix epoch milliseconds when the snapshot was produced. |
| `groundTank`, `rooftopTank` | object or absent | Each reading contains `distanceCm`, `levelPercent` (0–100), and `updatedAt` (epoch ms). |
| `pump` | object or absent | `isOn`, `mode` (`"automatic"` or `"manual"`), and `updatedAt`. |
| `flow` | object or absent | `litresPerMinute`, optional `totalLitres`, and `updatedAt`. |
| `sensorStatus` | object | Connection status and `lastSeenAt` for ground/rooftop ultrasonic sensors, flow meter, TDS, and turbidity sensors. |
| `waterQuality` | object or absent | `tdsPpm`, `turbidityNtu`, and `updatedAt`. |

Unavailable readings should be omitted rather than replaced with invented values. A sensor status of `false` means disconnected; a missing status means not yet reported.

`users/{uid}/telemetry/history/{pushId}` stores a historical hardware snapshot with the same fields plus `timestamp` (epoch ms). Use Firebase push IDs for entries; the service limits history reads and sorts the returned records by timestamp.

`users/{uid}/telemetry/alerts/{alertId}` stores `source` (`"hardware"` or `"system"`), `type`, `severity` (`"info"`, `"warning"`, or `"critical"`), `message`, `createdAt`, `acknowledged`, and optional `acknowledgedAt`.

The client reads and validates alerts from this path only. It does not create alerts or change the `acknowledged` field. The UI's read/unread marker is temporary browser-session state and is not an acknowledgement. Durable per-user read receipts would need a separate, owner-scoped read-state path with explicitly reviewed permissions, or a trusted backend; the current telemetry write denial must not be weakened for this feature.

## Simulated data

`users/{uid}/simulated/{sessionId}` is a separate namespace. Its session, current snapshot, history, and alerts are represented by `SimulatedSessionRecord` and use the explicit discriminator `source: "simulated"`. The existing dashboard demo remains client-side and does not write simulated data into the live telemetry path.

## Safe initialization and permissions

1. Do not initialize `telemetry/latest` with sample readings. Create/update it only when the device or trusted ingestion service has real measurements.
2. Keep sensor timestamps in UTC epoch milliseconds. Ensure the ESP32 clock is synchronized (for example, with NTP) before publishing.
3. Append history with a push ID for each real sample. Update `latest` separately; do not use demo values as device data.
4. The current [database.rules.json](./database.rules.json) grants each signed-in user read access to their own user node, permits owner-only settings writes, and denies telemetry writes. No rules were changed. The new read/subscription functions therefore work for authorized owners, but an ESP32 cannot write these paths under the current rules.
5. To enable device ingestion later, choose a trusted backend/Cloud Function or design narrowly scoped device authentication and rules first. Do not embed service-account credentials in firmware, and do not make the database public.
6. Pump thresholds are account settings, not pump commands. The frontend does not operate the pump. The current telemetry contract does not contain confirmed overflow or dry-run interlock statuses; add these only when the hardware or trusted controller can report verified states, and continue treating missing status as unverified.

The TypeScript contracts are in `src/types.ts`; reusable reads and subscriptions are in `src/services/telemetry.ts`.
