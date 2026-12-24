# AquaGuard AI

A React/TypeScript frontend for a dual-tank water management system. It separates Firebase telemetry from a clearly labeled, in-memory presentation simulator. Physical pump commands and AI model outputs remain unavailable until their integrations are implemented.

## Run locally

1. Install Node.js 18 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add Firebase web-app configuration values.
4. Run `npm run dev`.

Without Firebase settings, the app opens in a read-only preview with no readings by default. You can enable Presentation Demo Mode in System Settings to view illustrative simulated values. Demo data remains in browser memory and is never written to Firebase; physical pump controls remain disabled.

## Presentation demo mode

The simulator starts with illustrative ground and rooftop levels of 75% and 48%, a running pump, and a 12.2 L/min transfer rate. It updates every five seconds while running, keeps levels within 0–100%, and stops flow when the simulated pump is off. The dashboard provides start, pause, reset, low-water, full-tank, pump, and sensor-warning scenarios. Demo values, charts, and events are labeled as simulated; none indicate connected hardware.

## Firebase setup

Enable Email/Password in Firebase Authentication and create a Realtime Database. Populate these Vite environment variables in `.env.local`:

| Variable | Firebase setting |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | Web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Auth domain |
| `VITE_FIREBASE_DATABASE_URL` | Realtime Database URL |
| `VITE_FIREBASE_PROJECT_ID` | Project ID |
| `VITE_FIREBASE_APP_ID` | Web app ID |

These are public client configuration values; do not put service-account keys or other privileged secrets in Vite variables. Deploy `database.rules.json` as the Realtime Database rules. It denies unauthenticated access and scopes account data to its owner.

### Realtime data paths

After sign-in, the client uses Firebase `onValue` listeners for:

- `users/{uid}/telemetry/latest` — live device-reported tank levels, pump state, flow, sensor connectivity, and water quality.
- `users/{uid}/telemetry/history/{pushId}` — historical hardware snapshots read by the dashboard charts, Water-level history, and Historical analytics pages.
- `users/{uid}/settings` — owner-saved tank, pump-threshold, and water-quality settings.
- `users/{uid}/telemetry/alerts/{alertId}` — existing hardware/system alerts read by the Alerts page and dashboard preview.

The hardware record fields and timestamp units are defined in [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md). Pump Management reads `pump.isOn`, `pump.mode`, `pump.updatedAt`, and recorded history; its automation thresholds are saved through the signed-in user's settings path. Missing or invalid readings remain unavailable; the live dashboard never fills them with demo values. Presentation Demo Mode is explicitly labeled and remains in-memory only.

The login screen provides a password reset form that calls Firebase Authentication's email reset flow. Live dashboard readings show the latest available telemetry timestamp and are marked stale after five minutes without a fresh hardware timestamp. Firebase history charts display only stored records marked `source: "hardware"`.

`database.rules.json` denies unauthenticated access, scopes reads to each authenticated user's own node, permits that owner to write validated settings, and denies client writes to telemetry. This supports the live read listeners without granting public access or allowing browser/firmware telemetry writes. Do not broaden these rules to enable device ingestion; use a trusted backend or separately reviewed, narrowly authenticated design. Rules have not been deployed as part of this integration.

Account settings are written only after sign-in. Tank height and capacity begin unset; configure measured values for your installation. Threshold defaults are editable starting values, not verified safety recommendations.
Settings remain read-only until the initial Firebase settings read succeeds. If the settings node is confirmed empty, the documented defaults are loaded and can be safely edited.

## Integrations not implemented

- **ESP32 and pump safety:** No device transport or pump-command endpoint is present. Manual pump actions are deliberately disabled, and the current telemetry contract does not report confirmed overflow or dry-run protection status. Saved thresholds do not operate the pump; an ESP32 or trusted controller must implement automation, report verified protection states, and enforce independent hardware interlocks for overflow, dry-run, and no-flow conditions.
- **AI backend:** No FastAPI endpoint or model is connected. `src/services/ai.ts` defines typed contracts for Random Forest/Linear Regression predictions and Isolation Forest findings; it does not call a backend. Demo forecasts are illustrative only, and no trained-model results or performance scores are fabricated.
- **Historical records:** History and analytics are read-only and use the signed-in user's hardware records. They do not create or estimate live history; water volume is summarized only when cumulative meter totals are present and monotonic.
- **Alerts:** The app displays only existing Firebase alert records in LIVE mode; it does not generate or write hardware alerts. The “mark as read” action is session-only. Durable read receipts require a separately authorized per-user read-state path or a trusted backend; telemetry write rules remain unchanged.
- **Notifications delivery:** The client does not deliver push notifications.

Water-quality sensor readings are for monitoring and anomaly screening only; they do not establish drinking-water safety.
