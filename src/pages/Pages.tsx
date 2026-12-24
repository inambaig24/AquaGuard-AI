import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  Activity,
  AlertTriangle,
  Bell,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  CircleHelp,
  Clock3,
  Cpu,
  Database,
  Droplet,
  Droplets,
  Gauge,
  LockKeyhole,
  LoaderCircle,
  LogIn,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Waves,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Legend,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge, Card, CardHeading, ConnectionNotice, EmptyState, Field, MetricCard, PageHeading, PumpVisual, TankVisual } from "../components/Ui";
import { getAuthErrorDetails, useAuth, type AuthErrorDetails } from "../contexts/AuthContext";
import type { AlertSeverity, SensorConnectionStatus, SettingsLoadStatus, SystemSettings, TelemetryAlertEntry, TelemetryHistoryEntry, TelemetrySnapshot } from "../types";
import { createDemoForecast, type DemoEvent, type DemoHistoryPoint, type DemoScenario, type DemoSnapshot } from "../services/demoSimulation";
import { watchTelemetryHistory } from "../services/telemetry";

export function LoginPage({ onRegister }: { onRegister: () => void }) {
  return <AuthPage mode="login" onSwitch={onRegister} />;
}

export function RegistrationPage({ onLogin }: { onLogin: () => void }) {
  return <AuthPage mode="register" onSwitch={onLogin} />;
}

function AuthPage({
  mode,
  onSwitch,
}: {
  mode: "login" | "register";
  onSwitch: () => void;
}) {
  const { configured, login, register, resetPassword } = useAuth();
  const isRegistration = mode === "register";
  const [resetMode, setResetMode] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<AuthErrorDetails | null>(null);
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  async function submitReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess("");
    const normalizedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError({ code: null, message: "Enter a valid email address." });
      return;
    }

    setBusy(true);
    try {
      await resetPassword(normalizedEmail);
      setSuccess("If an account exists for this address, Firebase has sent a password reset email.");
    } catch (reason: unknown) {
      setError(getAuthErrorDetails(reason, "reset"));
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess("");

    if (isRegistration && password !== confirmPassword) {
      setError({ code: null, message: "Your passwords don't match." });
      return;
    }

    setBusy(true);
    try {
      if (isRegistration) {
        await register(email, password);
      } else {
        await login(email, password);
      }
    } catch (reason: unknown) {
      setError(getAuthErrorDetails(reason, mode));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-brand">
        <div>
          <div className="brand-icon"><Droplets size={23} /></div>
          <strong>AquaGuard<span> AI</span></strong>
        </div>
        <span className="auth-brand-caption"><i /> SECURE WATER INTELLIGENCE</span>
      </div>
      <div className="auth-layout">
        <section className="auth-intro">
          <span className="eyebrow"><i /> INTELLIGENT WATER MANAGEMENT</span>
          <h1>Water systems,<br /><em>in clear view.</em></h1>
          <p>One secure workspace for your water system. Monitor connected data and make informed decisions with a safety-first platform.</p>
          <div className="auth-feature-list">
            <div><span><Activity size={17} /></span><div><strong>Dual-tank visibility</strong><small>Ground and rooftop monitoring in one place</small></div></div>
            <div><span><ShieldCheck size={17} /></span><div><strong>Safety-led controls</strong><small>Hardware protection remains independent</small></div></div>
            <div><span><BrainCircuit size={17} /></span><div><strong>Insights with context</strong><small>Predictions appear only when a model is connected</small></div></div>
          </div>
        </section>
        <Card className="auth-card">
          <div className="auth-card-kicker">PERSONAL WORKSPACE</div>
          <div className="auth-card-icon"><LockKeyhole size={20} /></div>
          <h2>{resetMode ? "Reset your password" : isRegistration ? "Create your account" : "Welcome back"}</h2>
          <p>{resetMode ? "Enter the email address associated with your AquaGuard account." : isRegistration ? "Set up your secure AquaGuard account." : "Sign in to continue to your AquaGuard workspace."}</p>
          {configured ? (
            resetMode ? (
            <form onSubmit={submitReset} className="auth-form">
              <label className="field">
                <span>Email address</span>
                <input
                  type="email"
                  name="reset-email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>
              {error && <div className="form-error auth-error" role="alert" aria-live="polite"><span>{error.message}</span>{error.code && <small>Firebase error code: <code>{error.code}</code></small>}</div>}
              {success && <div className="auth-success" role="status" aria-live="polite">{success}</div>}
              <button className="button button-primary button-full auth-submit" disabled={busy}>
                {busy ? <><LoaderCircle size={16} className="auth-spinner" /> Sending email…</> : "Send reset email"}
              </button>
              <button type="button" className="text-button auth-switch" onClick={() => { setResetMode(false); setError(null); setSuccess(""); }} disabled={busy}>
                Return to sign in
              </button>
            </form>
            ) : <form onSubmit={submit} className="auth-form">
              <label className="field">
                <span>Email address</span>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Password</span>
                <input
                  type="password"
                  name="password"
                  autoComplete={isRegistration ? "new-password" : "current-password"}
                  minLength={6}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </label>
              {!isRegistration && <button type="button" className="text-button auth-forgot" onClick={() => { setResetMode(true); setError(null); setSuccess(""); }} disabled={busy}>Forgot Password?</button>}
              {isRegistration && (
                <label className="field">
                  <span>Confirm password</span>
                  <input
                    type="password"
                    name="confirm-password"
                    autoComplete="new-password"
                    minLength={6}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    required
                  />
                </label>
              )}
              {error && (
                <div className="form-error auth-error" role="alert" aria-live="polite">
                  <span>{error.message}</span>
                  {error.code && <small>Firebase error code: <code>{error.code}</code></small>}
                </div>
              )}
              <button className="button button-primary button-full auth-submit" disabled={busy}>
                {busy ? <><LoaderCircle size={16} className="auth-spinner" /> {isRegistration ? "Creating account…" : "Signing in…"}</> : <>{isRegistration ? "Create account" : "Sign in"} <LogIn size={16} /></>}
              </button>
              <button type="button" className="text-button auth-switch" onClick={onSwitch} disabled={busy}>
                {isRegistration ? "Already have an account? Sign in" : "New to AquaGuard? Create an account"}
              </button>
            </form>
          ) : (
            <div className="setup-notice" role="alert"><CircleHelp size={18} /><span>Firebase Authentication is not configured. Add the required Firebase variables to <code>.env.local</code> and restart the app.</span></div>
          )}
          <div className="auth-security-note"><ShieldCheck size={14} /><span>Your password is handled securely by Firebase Authentication.</span></div>
        </Card>
      </div>
      <footer className="auth-footer"><span>© AquaGuard AI <i>•</i> Dual-tank water intelligence</span><span>Protected by Firebase Authentication</span></footer>
    </main>
  );
}

function InfoIcon() {
  return <CircleHelp size={18} />;
}

type DisplayAlert = {
  id: string;
  title: string;
  description: string;
  severity: AlertSeverity;
  timestamp: number;
  source: "hardware" | "system" | "simulated";
  acknowledged: boolean;
  recommendation?: string;
};

function alertTitle(type: string): string {
  const normalized = type.toLowerCase().replace(/[-_]+/g, " ");
  if (normalized.includes("overflow") || normalized.includes("overfill")) return "Overflow risk";
  if (normalized.includes("low") && normalized.includes("level")) return "Low water level";
  if (normalized.includes("ultrasonic")) return "Ultrasonic sensor disconnected";
  if (normalized.includes("flow") && (normalized.includes("sensor") || normalized.includes("meter"))) return "Flow sensor disconnected";
  if (normalized.includes("pump")) return "Pump status problem";
  if (normalized.includes("level") && /(unusual|rapid|sudden|change|anomal)/.test(normalized)) return "Unusual water-level change";
  return type.replace(/[-_]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function toDisplayAlert(alert: TelemetryAlertEntry): DisplayAlert {
  return {
    id: alert.id,
    title: alertTitle(alert.type),
    description: alert.message,
    severity: alert.severity,
    timestamp: alert.createdAt,
    source: alert.source,
    acknowledged: alert.acknowledged,
  };
}

function toDemoDisplayAlert(event: DemoEvent): DisplayAlert {
  return {
    id: event.id,
    title: event.title,
    description: event.detail,
    severity: event.severity,
    timestamp: Date.parse(event.createdAt),
    source: "simulated",
    acknowledged: false,
    recommendation: event.recommendation,
  };
}

function severityTone(severity: AlertSeverity): "red" | "amber" | "neutral" {
  return severity === "critical" ? "red" : severity === "warning" ? "amber" : "neutral";
}

function AlertFeed({
  items,
  loading,
  error,
  readAlertIds,
  onMarkAlertRead,
  limit,
  emptyTitle,
  emptyDescription,
}: {
  items: DisplayAlert[];
  loading: boolean;
  error: string;
  readAlertIds: string[];
  onMarkAlertRead: (id: string) => void;
  limit?: number;
  emptyTitle: string;
  emptyDescription: string;
}) {
  const displayedItems = limit === undefined ? items : items.slice(0, limit);
  if (error) return <div className="alert-feed-error" role="alert"><AlertTriangle size={17} /><span>{error}</span></div>;
  if (loading) return <div className="history-loading" role="status"><LoaderCircle className="auth-spinner" size={18} />Loading alerts…</div>;
  if (displayedItems.length === 0) return <EmptyState compact title={emptyTitle} description={emptyDescription} />;

  return (
    <div className="alert-feed">
      {displayedItems.map((item) => {
        const isRead = readAlertIds.includes(item.id);
        return (
          <article className={`alert-item alert-item-${item.severity}${isRead ? " is-read" : ""}`} key={item.id}>
            <div className="alert-item-main">
              <span className={`alert-severity-icon alert-severity-${item.severity}`}>{item.severity === "info" ? <Bell size={17} /> : <AlertTriangle size={17} />}</span>
              <div className="alert-item-content">
                <div className="alert-item-heading">
                  <strong>{item.title}</strong>
                  <Badge tone={severityTone(item.severity)}>{item.severity === "info" ? "INFORMATION" : item.severity.toUpperCase()}</Badge>
                </div>
                <p>{item.description}</p>
                {item.recommendation && <small>Suggested response: {item.recommendation}</small>}
                <div className="alert-item-meta">
                  <Badge tone={item.source === "simulated" ? "blue" : "neutral"}>{item.source === "simulated" ? "DEMO · SIMULATED" : item.source === "hardware" ? "HARDWARE" : "SYSTEM"}</Badge>
                  {item.source !== "simulated" && <Badge tone={item.acknowledged ? "green" : "amber"}>{item.acknowledged ? "ACKNOWLEDGED" : "OPEN"}</Badge>}
                  <Badge tone={isRead ? "green" : "neutral"}>{isRead ? "READ · THIS SESSION" : "UNREAD"}</Badge>
                  <time dateTime={new Date(item.timestamp).toISOString()}>{new Date(item.timestamp).toLocaleString()}</time>
                </div>
              </div>
              {!isRead && <button className="button button-secondary alert-mark-read" type="button" onClick={() => onMarkAlertRead(item.id)}>Mark read</button>}
            </div>
          </article>
        );
      })}
    </div>
  );
}

const TELEMETRY_STALE_AFTER_MS = 5 * 60 * 1000;

export function DashboardPage({
  uid,
  data,
  settings,
  databaseConnected,
  liveStatus,
  demoMode,
  demoSnapshot,
  demoRunning,
  alerts,
  alertsLoading,
  alertsError,
  readAlertIds,
  onMarkAlertRead,
  onDemoStart,
  onDemoPause,
  onDemoReset,
  onDemoScenario,
  onOpenSettings,
}: {
  uid: string;
  data: TelemetrySnapshot;
  settings: SystemSettings;
  databaseConnected: boolean;
  liveStatus: "loading" | "connected" | "error";
  demoMode: boolean;
  demoSnapshot: DemoSnapshot;
  demoRunning: boolean;
  alerts: TelemetryAlertEntry[];
  alertsLoading: boolean;
  alertsError: string;
  readAlertIds: string[];
  onMarkAlertRead: (id: string) => void;
  onDemoStart: () => void;
  onDemoPause: () => void;
  onDemoReset: () => void;
  onDemoScenario: (scenario: DemoScenario) => void;
  onOpenSettings: () => void;
}) {
  const historyState = useHardwareHistory(uid, demoMode);
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const groundLevel = data.groundTank?.levelPercent;
  const rooftopLevel = data.rooftopTank?.levelPercent;
  const telemetryTimes = [
    data.receivedAt,
    data.groundTank?.updatedAt,
    data.rooftopTank?.updatedAt,
    data.pumpUpdatedAt,
    data.flowUpdatedAt,
    data.quality?.updatedAt,
  ]
    .map((value) => value ? Date.parse(value) : Number.NaN)
    .filter(Number.isFinite);
  const lastUpdatedMs = telemetryTimes.length ? Math.max(...telemetryTimes) : null;
  const lastUpdated = lastUpdatedMs === null ? null : new Date(lastUpdatedMs).toISOString();
  const liveDataAvailable = [
    groundLevel,
    rooftopLevel,
    data.pumpOn,
    data.flowLitresPerMinute,
    data.quality?.tdsPpm,
    data.quality?.turbidityNtu,
  ].some((value) => value !== null && value !== undefined);
  const telemetryIsStale = !demoMode
    && liveDataAvailable
    && lastUpdatedMs !== null
    && currentTime - lastUpdatedMs > TELEMETRY_STALE_AFTER_MS;
  const readingTone = (available: boolean): "green" | "blue" | "amber" => demoMode ? "blue" : available ? "green" : "amber";
  const readingLabel = (available: boolean) => demoMode ? "Simulated" : available ? "Data received" : "No reading";
  const liveBadge = liveStatus === "error"
    ? { label: "LIVE · ACCESS ERROR", tone: "red" as const }
    : liveStatus === "loading"
      ? { label: "LIVE · CONNECTING", tone: "amber" as const }
      : liveDataAvailable
        ? { label: "LIVE · TELEMETRY RECEIVED", tone: "green" as const }
        : { label: "LIVE · NO READINGS", tone: "amber" as const };
  return (
    <div className="page-stack">
      <PageHeading eyebrow="AQUAGUARD / OVERVIEW" title="System overview" description="A clear view of your dual-tank system, updated when connected readings are received." action={demoMode ? <Badge tone="blue" dot>DEMO MODE — SIMULATED DATA</Badge> : <Badge tone={telemetryIsStale ? "amber" : liveBadge.tone} dot>{telemetryIsStale ? "LIVE · STALE DATA" : liveBadge.label}</Badge>} />
      <ConnectionNotice connected={!demoMode && liveStatus === "connected" && !telemetryIsStale} message={demoMode ? "DEMO · Presentation simulation only · Hardware is not connected and live Firebase readings are not displayed" : liveStatus === "loading" ? "LIVE · Connecting to your account's Realtime Database…" : liveStatus === "error" ? "LIVE · Firebase could not provide telemetry. Review the access error above; no simulated values are substituted." : telemetryIsStale ? "LIVE · The latest received hardware readings are stale (over 5 minutes old). Values are retained but may no longer reflect current conditions." : liveDataAvailable ? "LIVE · Hardware-reported telemetry · Device heartbeat is not independently verified" : "LIVE · Realtime Database listener is active, but no sensor readings have been reported. Missing values are not estimated."} />
      <SystemDiagram data={data} settings={settings} databaseConnected={databaseConnected} demoMode={demoMode} demoSnapshot={demoSnapshot} demoRunning={demoRunning} />
      <DemoControlPanel demoMode={demoMode} running={demoRunning} liveDataAvailable={liveDataAvailable} lastUpdated={demoMode ? demoSnapshot.updatedAt : lastUpdated} stale={telemetryIsStale} onStart={onDemoStart} onPause={onDemoPause} onReset={onDemoReset} onScenario={onDemoScenario} onOpenSettings={onOpenSettings} />
      <div className="metrics-grid dashboard-metrics-grid">
        <MetricCard label="Ground tank level" value={groundLevel == null ? "—" : `${Math.round(groundLevel)}`} unit={groundLevel == null ? "" : "%"} icon={<Droplet size={18} />} detail={demoMode ? "Illustrative ground-tank level" : groundLevel == null ? "Waiting for ground tank data" : "Latest received sensor reading"} status={{ label: readingLabel(groundLevel != null), tone: readingTone(groundLevel != null) }} />
        <MetricCard label="Rooftop tank level" value={rooftopLevel == null ? "—" : `${Math.round(rooftopLevel)}`} unit={rooftopLevel == null ? "" : "%"} icon={<Waves size={18} />} detail={demoMode ? "Illustrative rooftop-tank level" : rooftopLevel == null ? "Waiting for rooftop tank data" : "Latest received sensor reading"} status={{ label: readingLabel(rooftopLevel != null), tone: readingTone(rooftopLevel != null) }} />
        <MetricCard label="Pump status" value={data.pumpOn === null ? "Unknown" : data.pumpOn ? "Running" : "Stopped"} icon={<Zap size={18} />} detail={demoMode ? "Simulation only · no hardware control" : data.pumpOn === null ? "Waiting for pump telemetry" : "Latest received pump state"} status={{ label: demoMode ? "Simulated" : data.pumpOn === null ? "No reading" : data.pumpOn ? "On" : "Off", tone: demoMode ? "blue" : data.pumpOn === null ? "amber" : data.pumpOn ? "green" : "neutral" }} />
        <MetricCard label="Water flow rate" value={data.flowLitresPerMinute === null ? "—" : `${data.flowLitresPerMinute.toFixed(1)}`} unit={data.flowLitresPerMinute === null ? "" : "L/min"} icon={<Gauge size={18} />} detail={demoMode ? "Illustrative transfer rate" : data.flowLitresPerMinute === null ? "Waiting for flow sensor data" : "Latest received flow reading"} status={{ label: readingLabel(data.flowLitresPerMinute != null), tone: readingTone(data.flowLitresPerMinute != null) }} />
        <MetricCard label="Water consumption" value={demoMode ? demoSnapshot.consumptionLitres.toFixed(1) : "—"} unit={demoMode ? "L" : ""} icon={<Droplets size={18} />} detail={demoMode ? "Estimated demo use · not metered" : "No consumption telemetry available"} status={{ label: demoMode ? "Simulated estimate" : "No reading", tone: demoMode ? "blue" : "amber" }} />
        <MetricCard label="System health" value={demoMode ? "Simulation" : "Unverified"} icon={<Activity size={18} />} detail={demoMode ? "No physical health check is running" : "Hardware health is not independently verified"} status={{ label: demoMode ? "Demo only" : "Unverified", tone: demoMode ? "blue" : "amber" }} />
      </div>
      <div className="dashboard-analytics-grid">
        <Card><CardHeading title="Tank level history" description={demoMode ? "Ground and rooftop · simulated telemetry" : "Recorded sensor levels"} action={demoMode ? <Badge tone="blue">DEMO TREND</Badge> : undefined} />{demoMode ? <ChartEmpty title="No tank history" description="Tank level trends will appear when sensor data is available." data={demoSnapshot.history} demo series={["ground", "rooftop"]} unit="%" /> : <HardwareHistoryChart entries={historyState.entries} loading={historyState.loading} error={historyState.error} series={["ground", "rooftop"]} emptyTitle="No tank history" emptyDescription="Tank level trends will appear when hardware history records are available." />}</Card>
        <Card><CardHeading title="Pump activity" description={demoMode ? "Simulated pump state" : "Recorded pump state"} action={demoMode ? <Badge tone="blue">DEMO</Badge> : undefined} />{demoMode ? <ChartEmpty title="No pump history" description="Pump activity will appear when connected telemetry is available." data={demoSnapshot.history} demo series={["pump"]} /> : <HardwareHistoryChart entries={historyState.entries} loading={historyState.loading} error={historyState.error} series={["pump"]} emptyTitle="No pump history" emptyDescription="Pump activity will appear when timestamped hardware pump records are available." />}</Card>
        <Card><CardHeading title="Water consumption" description={demoMode ? "Estimated · not metered" : "Cumulative flow-meter total"} action={demoMode ? <Badge tone="blue">DEMO</Badge> : undefined} />{demoMode ? <ChartEmpty title="No consumption history" description="Consumption trends require a connected flow meter." data={demoSnapshot.history} demo series={["consumption"]} unit="L" /> : <HardwareHistoryChart entries={historyState.entries} loading={historyState.loading} error={historyState.error} series={["totalFlowLitres"]} emptyTitle="No metered history" emptyDescription="Cumulative water consumption will appear when hardware history includes flow-meter totals." />}</Card>
      </div>
      <div className="dashboard-grid">
        <div className="dashboard-side">
          <Card>
            <CardHeading title="Water quality" description="Sensor screening only" action={demoMode ? <Badge tone="blue">SIMULATED</Badge> : undefined} />
            <div className="quality-pair">
              <div><span>TDS</span><strong>{data.quality?.tdsPpm == null ? "—" : data.quality.tdsPpm.toFixed(1)}<small>{data.quality?.tdsPpm == null ? "" : " ppm"}</small></strong></div>
              <div><span>Turbidity</span><strong>{data.quality?.turbidityNtu == null ? "—" : data.quality.turbidityNtu.toFixed(1)}<small>{data.quality?.turbidityNtu == null ? "" : " NTU"}</small></strong></div>
            </div>
            <p className="card-footnote">Readings do not certify water as safe to drink.</p>
          </Card>
          <Card>
            <CardHeading title="System status" />
            <div className="status-list">
              <StatusRow icon={<Radio size={16} />} label="ESP32 hardware" value={demoMode ? "Not connected" : "Heartbeat unverified"} tone="amber" />
              <StatusRow icon={<Database size={16} />} label="Realtime Database" value={databaseConnected ? "Listener active" : liveStatus === "error" ? "Access error" : "Connecting"} tone={databaseConnected ? "green" : liveStatus === "error" ? "amber" : "neutral"} />
              <SensorStatusRow label="Ground ultrasonic" status={data.sensorStatus?.groundUltrasonic ?? null} />
              <SensorStatusRow label="Rooftop ultrasonic" status={data.sensorStatus?.rooftopUltrasonic ?? null} />
              <SensorStatusRow label="Flow meter" status={data.sensorStatus?.flowMeter ?? null} />
              <SensorStatusRow label="TDS sensor" status={data.sensorStatus?.tds ?? null} />
              <SensorStatusRow label="Turbidity sensor" status={data.sensorStatus?.turbidity ?? null} />
              <StatusRow icon={<BrainCircuit size={16} />} label="AI service" value="Not connected" tone="neutral" />
            </div>
          </Card>
        </div>
        <Card>
          <CardHeading title="Latest predictions" description={demoMode ? "Illustrative projection · not trained AI output" : "Model output will appear when the AI service is connected"} action={demoMode ? <Badge tone="blue">DEMO PROJECTION</Badge> : undefined} />
          {demoMode
            ? <ChartEmpty title="No simulated trend" description="Start the demo to build an illustrative water-level trend." data={createDemoForecast(demoSnapshot)} demo series={["forecast"]} unit="%" />
            : <EmptyState compact title="No predictions yet" description="No AI model is running. Connect the FastAPI service to view forecasts." />}
        </Card>
        <Card>
          <CardHeading title={demoMode ? "Latest demo alerts" : "Latest alerts"} description={demoMode ? "Presentation-only events · not hardware alerts" : "Latest records from this account's Firebase alerts path"} action={demoMode ? <Badge tone="blue">DEMO EVENTS</Badge> : <Badge tone="green">FIREBASE</Badge>} />
          <AlertFeed
            items={demoMode ? demoSnapshot.events.map(toDemoDisplayAlert) : alerts.map(toDisplayAlert)}
            loading={!demoMode && alertsLoading}
            error={demoMode ? "" : alertsError}
            readAlertIds={readAlertIds}
            onMarkAlertRead={onMarkAlertRead}
            limit={3}
            emptyTitle={demoMode ? "No demo alerts" : "No live alerts recorded"}
            emptyDescription={demoMode ? "Use a presentation scenario to create a clearly labeled example alert." : "No alert records were returned from Firebase. Live alerts are never generated by the frontend."}
          />
        </Card>
      </div>
    </div>
  );
}

type HardwareChartSeries = "ground" | "rooftop" | "pump" | "totalFlowLitres";

const hardwareChartLabels: Record<HardwareChartSeries, { name: string; color: string }> = {
  ground: { name: "Ground tank", color: "#0878b9" },
  rooftop: { name: "Rooftop tank", color: "#0d9488" },
  pump: { name: "Pump state", color: "#d99b37" },
  totalFlowLitres: { name: "Meter total", color: "#18a999" },
};

function HardwareHistoryChart({
  entries,
  loading,
  error,
  series,
  emptyTitle,
  emptyDescription,
}: {
  entries: TelemetryHistoryEntry[];
  loading: boolean;
  error: string;
  series: HardwareChartSeries[];
  emptyTitle: string;
  emptyDescription: string;
}) {
  if (loading) {
    return <div className="history-loading" role="status"><LoaderCircle className="auth-spinner" size={18} />Loading hardware history…</div>;
  }
  if (error) {
    return <EmptyState compact title="History could not be loaded" description={error} />;
  }

  const chartData = entries.map((entry) => ({
    timestamp: entry.timestamp,
    ground: entry.telemetry.groundTank?.levelPercent ?? null,
    rooftop: entry.telemetry.rooftopTank?.levelPercent ?? null,
    pump: entry.telemetry.pumpOn === null ? null : Number(entry.telemetry.pumpOn),
    totalFlowLitres: entry.telemetry.totalFlowLitres,
  }));
  const hasData = chartData.some((point) => series.some((key) => point[key] !== null));
  if (!hasData) {
    return <EmptyState compact title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="chart-empty has-chart-data">
      <div className="chart-placeholder">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 12, right: 18, bottom: 3, left: 0 }}>
            <CartesianGrid stroke="#edf1f5" strokeDasharray="4 5" />
            <XAxis dataKey="timestamp" tickFormatter={(value: number) => new Date(value).toLocaleDateString([], { month: "short", day: "numeric" })} minTickGap={24} tick={{ fill: "#91a0b2", fontSize: 11 }} />
            <YAxis domain={series.includes("pump") ? [0, 1] : ["auto", "auto"]} tick={{ fill: "#91a0b2", fontSize: 11 }} width={42} />
            <Tooltip
              labelFormatter={(value) => formatHistoryTimestamp(Number(value))}
              formatter={(value: number | string, name: string) => {
                const key = series.find((item) => hardwareChartLabels[item].name === name);
                if (key === "pump") return [Number(value) === 1 ? "Running" : "Stopped", name];
                const suffix = key === "totalFlowLitres" ? " L" : "%";
                return [`${Number(value).toFixed(1)}${suffix}`, name];
              }}
              wrapperStyle={{ maxWidth: "calc(100vw - 24px)" }}
              contentStyle={{ maxWidth: "calc(100vw - 24px)", overflowWrap: "anywhere", border: "1px solid #dce9ed", borderRadius: 10, boxShadow: "0 8px 24px #0b25451a" }}
            />
            <Legend verticalAlign="bottom" height={28} />
            {series.map((key) => (
              <Area
                key={key}
                type={key === "pump" ? "stepAfter" : "monotone"}
                dataKey={key}
                name={hardwareChartLabels[key].name}
                stroke={hardwareChartLabels[key].color}
                fill={hardwareChartLabels[key].color}
                fillOpacity={0.12}
                strokeWidth={2}
                dot={false}
                connectNulls={false}
                isAnimationActive
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function StatusRow({ icon, label, value, tone }: { icon: ReactNode; label: string; value: string; tone: "amber" | "neutral" | "green" | "blue" }) {
  return <div className="status-row"><span className="status-row-icon">{icon}</span><span>{label}</span><Badge tone={tone} dot>{value}</Badge></div>;
}

function SensorStatusRow({ label, status }: { label: string; status: SensorConnectionStatus | null }) {
  const value = status?.connected === true
    ? "Connected"
    : status?.connected === false
      ? "Disconnected"
      : "Not reported";
  const tone = status?.connected === true ? "green" : status?.connected === false ? "amber" : "neutral";
  return <StatusRow icon={<Radio size={16} />} label={label} value={value} tone={tone} />;
}

function DemoControlPanel({
  demoMode,
  running,
  liveDataAvailable,
  lastUpdated,
  stale,
  onStart,
  onPause,
  onReset,
  onScenario,
  onOpenSettings,
}: {
  demoMode: boolean;
  running: boolean;
  liveDataAvailable: boolean;
  lastUpdated: string | null;
  stale: boolean;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onScenario: (scenario: DemoScenario) => void;
  onOpenSettings: () => void;
}) {
  const updatedAt = lastUpdated ? new Date(lastUpdated) : null;
  const updatedLabel = updatedAt && Number.isFinite(updatedAt.getTime())
    ? updatedAt.toLocaleString()
    : "No timestamp received";
  return (
    <Card className="demo-control-card">
      <CardHeading
        title="Demo Control Panel"
        description="Safe presentation controls for simulated sensor and pump behavior."
        action={<Badge tone={demoMode ? "blue" : stale ? "amber" : liveDataAvailable ? "green" : "amber"} dot>{demoMode ? running ? "DEMO RUNNING" : "DEMO PAUSED" : stale ? "LIVE · STALE DATA" : liveDataAvailable ? "LIVE · TELEMETRY RECEIVED" : "LIVE · WAITING FOR READINGS"}</Badge>}
      />
      <div className="demo-control-toolbar">
        <div className="demo-transport-controls">
          <button className="button button-primary" disabled={!demoMode || running} onClick={onStart}><Play size={15} />Start Demo</button>
          <button className="button button-secondary" disabled={!demoMode || !running} onClick={onPause}><Pause size={15} />Pause Demo</button>
          <button className="button button-secondary" disabled={!demoMode} onClick={onReset}><RotateCcw size={15} />Reset Demo</button>
        </div>
        <span className="demo-updated">Last updated: {updatedLabel}{stale ? " · Stale" : ""}</span>
      </div>
      <div className="demo-scenario-controls" aria-label="Presentation scenarios">
        <button disabled={!demoMode} onClick={() => onScenario("low-water")}>Simulate Low Water</button>
        <button disabled={!demoMode} onClick={() => onScenario("full-tank")}>Simulate Full Tank</button>
        <button disabled={!demoMode} onClick={() => onScenario("pump-on")}>Simulate Pump ON</button>
        <button disabled={!demoMode} onClick={() => onScenario("pump-off")}>Simulate Pump OFF</button>
        <button disabled={!demoMode} onClick={() => onScenario("sensor-warning")}>Simulate Sensor Warning</button>
        {!demoMode && <button className="demo-settings-link" onClick={onOpenSettings}>Enable Demo Mode in Settings</button>}
      </div>
      <p className="demo-safety-copy"><ShieldCheck size={15} />Presentation simulation only. No physical hardware is being controlled.</p>
    </Card>
  );
}

function SystemDiagram({
  data,
  settings,
  databaseConnected,
  demoMode,
  demoSnapshot,
  demoRunning,
}: {
  data: TelemetrySnapshot;
  settings: SystemSettings;
  databaseConnected: boolean;
  demoMode: boolean;
  demoSnapshot: DemoSnapshot;
  demoRunning: boolean;
}) {
  const flowActive = data.pumpOn === true && data.flowLitresPerMinute !== null && data.flowLitresPerMinute > 0;
  const pumpAnimating = data.pumpOn === true;
  const pumpState = data.pumpOn === null ? "Unknown" : data.pumpOn ? "Running" : "Stopped";
  const runtime = demoMode ? formatDuration(demoSnapshot.pumpRuntimeSeconds) : "Not available";
  return (
    <Card className="system-diagram-card">
      <CardHeading title="Dual-tank system" description="Water transfer from the ground tank through the pump to rooftop storage." action={<Badge tone={flowActive ? "green" : "neutral"} dot>{flowActive ? "Water transfer active" : "Flow inactive"}</Badge>} />
      <div className={`system-flow-diagram${flowActive ? " is-flowing" : ""}`} aria-label="Ground tank connected through a pump to rooftop water tank">
        <TankVisual title="Ground Water Tank" kind="ground" level={data.groundTank?.levelPercent ?? null} distance={data.groundTank?.distanceCm ?? null} capacity={data.groundTank?.capacityLitres ?? settings.groundTank.capacityLitres} tankHeightCm={demoMode ? demoSnapshot.tankHeightsCm.ground : settings.groundTank.heightCm} databaseConnected={databaseConnected} demoMode={demoMode} />
        <div className="system-pipe system-pipe-ground" aria-hidden="true"><span /></div>
          <div className={`system-pump${pumpAnimating ? " is-on" : ""}`}>
            <PumpVisual running={pumpAnimating} />
            <strong>Transfer pump</strong>
          <Badge tone={data.pumpOn === true ? "green" : data.pumpOn === false ? "neutral" : "amber"} dot>{demoMode ? `${pumpState} · DEMO` : pumpState}</Badge>
          <small>{demoMode ? demoRunning ? `Runtime ${runtime}` : "Demo paused" : "Runtime unavailable"}</small>
        </div>
        <div className="system-pipe system-pipe-rooftop" aria-hidden="true"><span /></div>
        <TankVisual title="Rooftop Water Tank" kind="rooftop" level={data.rooftopTank?.levelPercent ?? null} distance={data.rooftopTank?.distanceCm ?? null} capacity={data.rooftopTank?.capacityLitres ?? settings.rooftopTank.capacityLitres} tankHeightCm={demoMode ? demoSnapshot.tankHeightsCm.rooftop : settings.rooftopTank.heightCm} databaseConnected={databaseConnected} demoMode={demoMode} />
      </div>
      <div className="system-controller">
        <span className="controller-icon"><Cpu size={18} /></span>
        <div><strong>ESP32 controller</strong><small>{demoMode ? "Hardware not connected · simulated readings only" : "Hardware heartbeat is not verified"}</small></div>
        <Badge tone={demoMode ? "blue" : "amber"} dot>{demoMode ? "DEMO ONLY" : "NOT VERIFIED"}</Badge>
      </div>
    </Card>
  );
}

function formatDuration(seconds: number): string {
  const wholeSeconds = Math.floor(seconds);
  const minutes = Math.floor(wholeSeconds / 60);
  const remainingSeconds = wholeSeconds % 60;
  return minutes > 0 ? `${minutes}m ${remainingSeconds}s` : `${remainingSeconds}s`;
}

function DemoEventList({
  events,
  emptyTitle,
  emptyDescription,
}: {
  events: DemoEvent[];
  emptyTitle: string;
  emptyDescription: string;
}) {
  if (events.length === 0) return <EmptyState compact title={emptyTitle} description={emptyDescription} />;
  return (
    <div className="demo-event-list">
      {events.map((event) => (
        <article className={`demo-event demo-event-${event.severity}`} key={event.id}>
          <div className="demo-event-heading"><strong>{event.title}</strong><Badge tone="blue">DEMO EVENT</Badge></div>
          <div className="demo-event-meta"><Badge tone={event.severity === "critical" ? "red" : event.severity === "warning" ? "amber" : "neutral"}>{event.severity.toUpperCase()}</Badge><time dateTime={event.createdAt}>{new Date(event.createdAt).toLocaleString()}</time></div>
          <p>{event.detail}</p>
          <small>Recommended inspection: {event.recommendation}</small>
        </article>
      ))}
    </div>
  );
}

export function TanksPage({ data, settings, databaseConnected, demoMode, demoSnapshot }: { data: TelemetrySnapshot; settings: SystemSettings; databaseConnected: boolean; demoMode: boolean; demoSnapshot: DemoSnapshot }) {
  return (
    <div className="page-stack">
      <PageHeading eyebrow="MONITORING" title="Tank monitoring" description="Ground and rooftop tank levels, sensor distance, and configured capacity." action={demoMode ? <Badge tone="blue" dot>DEMO MODE — SIMULATED DATA</Badge> : undefined} />
      <ConnectionNotice connected={!demoMode && databaseConnected} message={demoMode ? "Simulated tank values · hardware not connected" : undefined} />
      <div className="tank-grid">
        <TankVisual title="Ground Water Tank" kind="ground" level={data.groundTank?.levelPercent ?? null} distance={data.groundTank?.distanceCm ?? null} capacity={data.groundTank?.capacityLitres ?? settings.groundTank.capacityLitres} tankHeightCm={demoMode ? demoSnapshot.tankHeightsCm.ground : settings.groundTank.heightCm} databaseConnected={databaseConnected} demoMode={demoMode} />
        <TankVisual title="Rooftop Water Tank" kind="rooftop" level={data.rooftopTank?.levelPercent ?? null} distance={data.rooftopTank?.distanceCm ?? null} capacity={data.rooftopTank?.capacityLitres ?? settings.rooftopTank.capacityLitres} tankHeightCm={demoMode ? demoSnapshot.tankHeightsCm.rooftop : settings.rooftopTank.heightCm} databaseConnected={databaseConnected} demoMode={demoMode} />
      </div>
      <Card><CardHeading title="Tank level history" description={demoMode ? "Illustrative simulated ground and rooftop readings" : "Recorded sensor levels"} action={demoMode ? <Badge tone="blue">DEMO TREND</Badge> : undefined} /><ChartEmpty title="No tank history" description="Tank level trends will appear when sensor data is available." data={demoSnapshot.history} demo={demoMode} series={["ground", "rooftop"]} unit="%" /></Card>
      <Card><CardHeading title="Measurement notes" /><div className="info-grid"><InfoTile title="Tank dimensions" text={demoMode ? "Illustrative demo dimensions are isolated from your saved system configuration." : "Tank dimensions and capacity are not assumed. Enter your own measurements in System Settings."} /><InfoTile title="Level calculation" text={demoMode ? "Water depth is calculated from simulated tank dimensions and a simulated distance reading." : "A percentage is shown only when a valid level reading is supplied by the connected sensor."} /><InfoTile title="Sensor health" text={demoMode ? "These values are simulated for presentation and do not indicate connected hardware." : "Invalid or missing readings are displayed as unavailable rather than replaced with estimated values."} /></div></Card>
    </div>
  );
}

type PumpHistoryItem = {
  id: string;
  timestamp: number;
  state: boolean;
  initial: boolean;
  source: "hardware" | "simulated";
};

function pumpHistoryFromHardware(entries: TelemetryHistoryEntry[]): PumpHistoryItem[] {
  let previousState: boolean | null = null;
  const changes: PumpHistoryItem[] = [];
  for (const entry of [...entries].sort((left, right) => left.timestamp - right.timestamp)) {
    const state = entry.telemetry.pumpOn;
    if (state === null) continue;
    const initial = previousState === null;
    if (initial || state !== previousState) {
      const pumpUpdatedAt = entry.telemetry.pumpUpdatedAt ? Date.parse(entry.telemetry.pumpUpdatedAt) : Number.NaN;
      changes.push({
        id: entry.id,
        timestamp: Number.isFinite(pumpUpdatedAt) ? pumpUpdatedAt : entry.timestamp,
        state,
        initial,
        source: "hardware",
      });
    }
    previousState = state;
  }
  return changes.reverse();
}

function pumpHistoryFromDemo(points: DemoHistoryPoint[]): PumpHistoryItem[] {
  let previousState: boolean | null = null;
  const changes: PumpHistoryItem[] = [];
  for (const point of [...points].sort((left, right) => left.timestamp - right.timestamp)) {
    const state = point.pump === null ? null : point.pump > 0;
    if (state === null) continue;
    const initial = previousState === null;
    if (initial || state !== previousState) {
      changes.push({
        id: `demo-pump-${point.timestamp}`,
        timestamp: point.timestamp,
        state,
        initial,
        source: "simulated",
      });
    }
    previousState = state;
  }
  return changes.reverse();
}

function PumpHistoryList({
  items,
  loading,
  error,
}: {
  items: PumpHistoryItem[];
  loading: boolean;
  error: string;
}) {
  if (error) return <div className="global-error" role="alert"><AlertTriangle size={17} /><span>{error}</span></div>;
  if (loading) return <div className="history-loading" role="status"><LoaderCircle className="auth-spinner" size={18} />Loading pump history…</div>;
  if (items.length === 0) {
    return <EmptyState compact title="No pump history available" description="No timestamped pump states were returned for this account. Pump changes are not inferred or generated by the frontend." />;
  }
  return (
    <div className="pump-history-list">
      {items.map((item) => (
        <div className="pump-history-item" key={item.id}>
          <span className={`pump-history-icon${item.state ? " is-on" : ""}`}><Zap size={16} /></span>
          <div className="pump-history-description">
            <strong>{item.initial ? `First recorded state: ${item.state ? "ON" : "OFF"}` : `Pump turned ${item.state ? "ON" : "OFF"}`}</strong>
            <time dateTime={new Date(item.timestamp).toISOString()}>{new Date(item.timestamp).toLocaleString()}</time>
          </div>
          <Badge tone={item.source === "simulated" ? "blue" : "neutral"}>{item.source === "simulated" ? "DEMO · SIMULATED" : "HARDWARE HISTORY"}</Badge>
        </div>
      ))}
    </div>
  );
}

function ProtectionStatusCard({ title }: { title: string }) {
  return (
    <div className="protection-status-card">
      <div className="protection-status-heading"><span><ShieldCheck size={17} /></span><strong>{title}</strong></div>
      <Badge tone="amber" dot>NOT CONFIRMED</Badge>
      <p>No hardware-confirmed protection status is present in the current telemetry schema.</p>
    </div>
  );
}

export function PumpPage({
  uid,
  data,
  settings,
  databaseConnected,
  demoMode,
  demoSnapshot,
  onDemoScenario,
  onOpenSettings,
}: {
  uid: string;
  data: TelemetrySnapshot;
  settings: SystemSettings;
  databaseConnected: boolean;
  demoMode: boolean;
  demoSnapshot: DemoSnapshot;
  onDemoScenario: (scenario: DemoScenario) => void;
  onOpenSettings: () => void;
}) {
  const historyState = useHardwareHistory(uid, demoMode);
  const history = demoMode
    ? pumpHistoryFromDemo(demoSnapshot.history)
    : pumpHistoryFromHardware(historyState.entries);
  const pumpStatus = data.pumpOn === null ? "UNKNOWN" : data.pumpOn ? "ON" : "OFF";
  const pumpTone = demoMode ? "blue" : data.pumpOn === null ? "amber" : data.pumpOn ? "green" : "neutral";
  const pumpUpdatedAt = data.pumpUpdatedAt ? new Date(data.pumpUpdatedAt) : null;
  const pumpUpdatedAtValid = pumpUpdatedAt !== null && Number.isFinite(pumpUpdatedAt.getTime());
  const disconnectedSensors = [
    data.sensorStatus?.groundUltrasonic,
    data.sensorStatus?.rooftopUltrasonic,
    data.sensorStatus?.flowMeter,
  ].some((status) => status?.connected === false);
  return (
    <div className="page-stack">
      <PageHeading eyebrow="CONTROL & SAFETY" title="Pump management" description="Monitor reported pump state, configured automation thresholds, and hardware protection telemetry." action={<Badge tone={demoMode ? "blue" : databaseConnected ? "green" : "amber"} dot>{demoMode ? "DEMO · SIMULATED" : databaseConnected ? "LIVE · HARDWARE TELEMETRY" : "LIVE · NOT CONNECTED"}</Badge>} />
      <ConnectionNotice connected={!demoMode && databaseConnected} message={demoMode ? "DEMO · Simulated pump state only · Hardware is not connected and physical controls remain disabled" : "LIVE · Pump state is read from Firebase telemetry. This dashboard does not issue physical pump commands."} />
      <div className="metrics-grid pump-overview-grid">
        <MetricCard label="Pump status" value={pumpStatus} icon={<Zap size={18} />} detail={demoMode ? "Simulated state · no physical command sent" : data.pumpOn === null ? "No current pump state was reported" : "Latest reported pump state"} status={{ label: demoMode ? "DEMO" : data.pumpOn === null ? "UNKNOWN" : "REPORTED", tone: pumpTone }} />
        <MetricCard label="Operating mode" value={data.automaticMode === null ? "UNKNOWN" : data.automaticMode ? "Automatic" : "Manual"} icon={<SlidersHorizontal size={18} />} detail={demoMode ? "Simulated operating mode" : "Mode reported by telemetry"} status={{ label: demoMode ? "DEMO" : data.automaticMode === null ? "NOT REPORTED" : "REPORTED", tone: demoMode ? "blue" : data.automaticMode === null ? "amber" : "green" }} />
        <MetricCard label="Pump status updated" value={pumpUpdatedAtValid ? pumpUpdatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"} icon={<Clock3 size={18} />} detail={pumpUpdatedAtValid ? pumpUpdatedAt.toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }) : "Pump timestamp not reported"} status={demoMode ? { label: "SIMULATED", tone: "blue" } : undefined} />
        <MetricCard label="Water flow rate" value={data.flowLitresPerMinute === null ? "—" : data.flowLitresPerMinute.toFixed(1)} unit={data.flowLitresPerMinute === null ? "" : "L/min"} icon={<Gauge size={18} />} detail={demoMode ? "Illustrative transfer rate" : "Latest reported flow-meter reading"} status={demoMode ? { label: "SIMULATED", tone: "blue" } : data.flowLitresPerMinute === null ? { label: "NOT REPORTED", tone: "amber" } : { label: "REPORTED", tone: "green" }} />
        {demoMode && <MetricCard label="Pump runtime" value={formatDuration(demoSnapshot.pumpRuntimeSeconds)} icon={<Activity size={18} />} detail="Accumulated simulated run time" status={{ label: "SIMULATED", tone: "blue" }} />}
      </div>
      <div className="two-column">
        <Card>
          <CardHeading title="Physical pump control" description="Pump commands are not available from this frontend." action={<Badge tone="amber">DISABLED</Badge>} />
          <div className="control-panel">
            <div className="control-state"><PumpVisual running={data.pumpOn === true} /><div><strong>{data.pumpOn === null ? "Pump state UNKNOWN" : `Pump is ${data.pumpOn ? "ON" : "OFF"}`}</strong><span>{demoMode ? "Simulated state · Hardware not connected" : "Telemetry display only · no command channel is connected"}</span></div></div>
            <div className="control-actions"><button className="button button-primary" disabled aria-disabled="true">Turn pump on</button><button className="button button-danger" disabled aria-disabled="true">Turn pump off</button></div>
            <p className="safety-note"><ShieldCheck size={16} /> Physical control requires a trusted command service and independent hardware interlocks. This page sends no pump commands.</p>
            {demoMode && <div className={`demo-pump-panel${data.pumpOn === true ? " is-on" : ""}`}><div className="demo-pump-rotor"><Zap size={22} /></div><div><strong>Presentation pump: {data.pumpOn ? "ON" : "OFF"}</strong><span>Simulated only · No physical command sent</span></div><div className="demo-pump-actions"><button className="button button-primary" onClick={() => onDemoScenario("pump-on")}>Simulate ON</button><button className="button button-secondary" onClick={() => onDemoScenario("pump-off")}>Simulate OFF</button></div></div>}
          </div>
        </Card>
        <Card>
          <CardHeading title="Automation settings" description="Saved setpoints for a controller; not a pump command." action={<button className="button button-secondary" type="button" onClick={onOpenSettings}>Edit thresholds</button>} />
          <div className="threshold-list"><Threshold label="Pump ON below" value={`${settings.pumpOnThresholdPercent}%`} /><Threshold label="Pump OFF above" value={`${settings.pumpOffThresholdPercent}%`} /></div>
          <p className="card-footnote">Thresholds are stored in account settings. The ESP32 or trusted controller must implement the automation logic and enforce safe transitions.</p>
        </Card>
      </div>
      <Card>
        <CardHeading title="Protection monitoring" description="Protection is only shown as confirmed when hardware telemetry reports it." action={<Badge tone="amber" dot>UNVERIFIED</Badge>} />
        <div className="protection-status-grid"><ProtectionStatusCard title="Overflow protection" /><ProtectionStatusCard title="Dry-run protection" /></div>
        <div className="notice-banner notice-amber protection-warning"><ShieldCheck size={18} /><div><strong>{demoMode ? "Demo mode cannot verify physical protections" : disconnectedSensors ? "Sensor disconnection reported" : "Protection telemetry is not available"}</strong><p>{demoMode ? "Simulated readings do not confirm hardware interlocks. Verify overflow and dry-run cutoffs on the physical controller." : disconnectedSensors ? "At least one monitored sensor reports disconnected. The frontend cannot enforce a pump stop; inspect hardware interlocks." : "The current telemetry schema does not report overflow or dry-run protection state. Treat both as unverified until the ESP32 or secure controller reports confirmed status."}</p></div></div>
        <div className="pump-sensor-availability">
          <strong>Sensor availability</strong>
          {demoMode ? (
            <p>Sensor connectivity is not simulated as a physical state. Hardware is not connected in DEMO mode.</p>
          ) : (
            <div className="status-list">
              <SensorStatusRow label="Ground ultrasonic" status={data.sensorStatus?.groundUltrasonic ?? null} />
              <SensorStatusRow label="Rooftop ultrasonic" status={data.sensorStatus?.rooftopUltrasonic ?? null} />
              <SensorStatusRow label="Flow meter" status={data.sensorStatus?.flowMeter ?? null} />
            </div>
          )}
        </div>
      </Card>
      <Card>
        <CardHeading title={demoMode ? "Simulated pump history" : "Pump history"} description={demoMode ? "In-memory state changes · not physical pump telemetry" : "Changes derived from the latest timestamped hardware history records"} action={demoMode ? <Badge tone="blue">DEMO HISTORY</Badge> : <Badge tone="neutral">READ ONLY</Badge>} />
        <PumpHistoryList items={history} loading={!demoMode && historyState.loading} error={demoMode ? "" : historyState.error} />
      </Card>
    </div>
  );
}

function Threshold({ label, value }: { label: string; value: string }) {
  return <div className="threshold-row"><span>{label}</span><strong>{value}</strong></div>;
}

export function PredictionPage({ demoMode, demoSnapshot }: { demoMode: boolean; demoSnapshot: DemoSnapshot }) {
  const forecast = demoMode ? createDemoForecast(demoSnapshot) : [];
  const currentLevel = demoSnapshot.telemetry.groundTank?.levelPercent;
  const predictedLevel = forecast[forecast.length - 1]?.forecast ?? null;
  return (
    <div className="page-stack">
      <PageHeading eyebrow="INTELLIGENCE" title="Water-level prediction" description="Forecasting interface for historical tank levels and model comparisons." action={<Badge tone={demoMode ? "blue" : "neutral"} dot>{demoMode ? "DEMO PROJECTION" : "Model offline"}</Badge>} />
      <div className="notice-banner notice-blue"><BrainCircuit size={19} /><div><strong>{demoMode ? "Illustrative demo projection · no trained AI model is connected" : "AI service is not connected"}</strong><p>{demoMode ? "This deterministic forecast is generated from simulated tank behavior for presentation only. It is not Random Forest output or a validated prediction." : "No predictions or model metrics are being generated. Connect the Python FastAPI service before relying on forecasts."}</p></div></div>
      <div className="metrics-grid">
        <MetricCard label="Current ground tank level" value={demoMode && currentLevel != null ? `${currentLevel.toFixed(1)}` : "—"} unit={demoMode && currentLevel != null ? "%" : ""} icon={<Droplet size={18} />} detail={demoMode ? "Simulated current reading" : "Live history is unavailable"} status={demoMode ? { label: "Simulated", tone: "blue" } : undefined} />
        <MetricCard label="Illustrative future level" value={demoMode && predictedLevel != null ? `${predictedLevel.toFixed(1)}` : "—"} unit={demoMode && predictedLevel != null ? "%" : ""} icon={<BrainCircuit size={18} />} detail={demoMode ? "Deterministic demo projection" : "No prediction is being generated"} status={demoMode ? { label: "Not trained AI", tone: "amber" } : undefined} />
        <MetricCard label="Prediction horizon" value={demoMode ? "6" : "—"} unit={demoMode ? "hours" : ""} icon={<CalendarDays size={18} />} detail={demoMode ? "Illustrative horizon" : "Available after backend integration"} status={demoMode ? { label: "Demo", tone: "blue" } : undefined} />
        <MetricCard label="Model status" value="Offline" icon={<Gauge size={18} />} detail="Python AI backend is not connected" />
      </div>
      <Card><CardHeading title="Ground tank trend & forecast" description={demoMode ? "Simulated history and an illustrative projection · clearly separated" : "Actual versus predicted values"} action={<Badge tone={demoMode ? "blue" : "neutral"}>{demoMode ? "NEXT 6 HOURS · DEMO" : "MODEL OFFLINE"}</Badge>} /><ChartEmpty title="No prediction data" description="Historical readings and forecasts will appear here once connected data and a trained model are available." data={forecast} demo={demoMode} series={["ground", "forecast"]} unit="%" /></Card>
      <div className="metrics-grid"><Card><CardHeading title="Model evaluation" description="No validated model metrics are available" /><EmptyState compact title="Evaluation unavailable" description="Connect and validate a trained model before relying on forecasts." /></Card><Card><CardHeading title="Prediction confidence" description="Not calculated" /><EmptyState compact title="No confidence score" description="This demo projection does not estimate model confidence." /></Card></div>
    </div>
  );
}

export function AnomaliesPage({ demoMode, demoSnapshot }: { demoMode: boolean; demoSnapshot: DemoSnapshot }) {
  const demoAnomalies = demoSnapshot.events.filter((event) => event.anomaly);
  const criticalCount = demoAnomalies.filter((event) => event.severity === "critical").length;
  const categories = [
    ["Water-flow deviation", "Flow sensor values outside expected patterns"],
    ["Pump-operation anomaly", "Unexpected pump state or run duration"],
    ["Sensor reading anomaly", "Invalid, missing, or unusual sensor measurements"],
    ["Isolation Forest", "Model-based detection when backend is available"],
  ];
  return (
    <div className="page-stack">
      <PageHeading eyebrow="INTELLIGENCE" title="Anomaly detection" description="Review unusual flow, pump behavior, and sensor readings." action={<Badge tone={demoMode ? "blue" : "neutral"} dot>{demoMode ? "DEMO RULES" : "Detection offline"}</Badge>} />
      <div className={`notice-banner ${demoMode ? "notice-blue" : "notice-amber"}`}><AlertTriangle size={19} /><div><strong>{demoMode ? "Presentation scenarios only · no anomaly model is connected" : "No anomaly detector is running"}</strong><p>{demoMode ? "Use the demo control panel to create clearly labeled low-water, high-level, or sensor-warning events. No live hardware is analyzed." : "Isolation Forest and rule-based checks require a connected backend and validated sensor data."}</p></div></div>
      <div className="metrics-grid">
        <MetricCard label={demoMode ? "Demo anomaly events" : "Active anomalies"} value={demoMode ? `${demoAnomalies.length}` : "—"} icon={<AlertTriangle size={18} />} detail={demoMode ? "Simulated presentation events" : "No connected analysis"} status={demoMode ? { label: "Demo events", tone: "blue" } : undefined} />
        <MetricCard label="Detection model" value={demoMode ? "Demo rules" : "Offline"} icon={<BrainCircuit size={18} />} detail="Isolation Forest is not connected" status={demoMode ? { label: "Not trained AI", tone: "amber" } : undefined} />
        <MetricCard label="Last scan" value={demoMode ? new Date(demoSnapshot.updatedAt).toLocaleTimeString() : "—"} icon={<Activity size={18} />} detail={demoMode ? "Simulation update time" : "No scan has run"} />
        <MetricCard label="Critical events" value={demoMode ? `${criticalCount}` : "—"} icon={<ShieldCheck size={18} />} detail={demoMode ? "Presentation-only severity" : "Severity unavailable"} />
      </div>
      <Card><CardHeading title="Detection coverage" description="Planned signal categories; live analysis is not active" /><div className="coverage-list">{categories.map(([name, description]) => <div className="coverage-item" key={name}><span className="coverage-icon"><Activity size={17} /></span><div><strong>{name}</strong><p>{description}</p></div><Badge>Not active</Badge></div>)}</div></Card>
      <Card><CardHeading title={demoMode ? "Simulated anomaly history" : "Anomaly history"} description={demoMode ? "Scenario events only · explicitly not live detections" : "Detected events and severity"} action={demoMode ? <Badge tone="blue">DEMO EVENTS</Badge> : undefined} />{demoMode ? <DemoEventList events={demoAnomalies} emptyTitle="No demo anomalies" emptyDescription="Choose a low-water, full-tank, or sensor-warning scenario to create a demo event." /> : <EmptyState compact title="No anomaly history" description="There are no connected sensor records to analyze." />}</Card>
    </div>
  );
}

export function QualityPage({ data, settings, databaseConnected, demoMode, demoSnapshot }: { data: TelemetrySnapshot; settings: SystemSettings; databaseConnected: boolean; demoMode: boolean; demoSnapshot: DemoSnapshot }) {
  const qualityEvents = demoSnapshot.events.filter((event) => event.title.includes("Water-quality"));
  const tdsWarning = data.quality?.tdsPpm != null && data.quality.tdsPpm > settings.tdsWarningPpm;
  const turbidityWarning = data.quality?.turbidityNtu != null && data.quality.turbidityNtu > settings.turbidityWarningNtu;
  return (
    <div className="page-stack">
      <PageHeading eyebrow="SENSOR MONITORING" title="Water quality" description="Track TDS and turbidity readings and review configurable warning thresholds." action={demoMode ? <Badge tone="blue" dot>DEMO MODE — SIMULATED DATA</Badge> : undefined} />
      <div className="notice-banner notice-blue"><InfoIcon /><div><strong>Sensor screening is not a drinking-water certification</strong><p>TDS and turbidity readings alone cannot establish that water is safe to drink.</p></div></div>
      <ConnectionNotice connected={!demoMode && databaseConnected} message={demoMode ? "Simulated sensor readings · Hardware not connected · Not a drinking-water safety assessment" : undefined} />
      <div className="metrics-grid">
        <MetricCard label="Total dissolved solids" value={data.quality?.tdsPpm == null ? "—" : `${data.quality.tdsPpm.toFixed(1)}`} unit={data.quality?.tdsPpm == null ? "" : "ppm"} icon={<Droplet size={18} />} detail={`Warning threshold: ${settings.tdsWarningPpm} ppm`} status={{ label: demoMode ? tdsWarning ? "Demo warning" : "Simulated" : data.quality?.tdsPpm == null ? "No reading" : tdsWarning ? "Above threshold" : "Data received", tone: demoMode ? tdsWarning ? "amber" : "blue" : data.quality?.tdsPpm == null ? "amber" : tdsWarning ? "amber" : "green" }} />
        <MetricCard label="Turbidity" value={data.quality?.turbidityNtu == null ? "—" : `${data.quality.turbidityNtu.toFixed(1)}`} unit={data.quality?.turbidityNtu == null ? "" : "NTU"} icon={<Waves size={18} />} detail={`Warning threshold: ${settings.turbidityWarningNtu} NTU`} status={{ label: demoMode ? turbidityWarning ? "Demo warning" : "Simulated" : data.quality?.turbidityNtu == null ? "No reading" : turbidityWarning ? "Above threshold" : "Data received", tone: demoMode ? turbidityWarning ? "amber" : "blue" : data.quality?.turbidityNtu == null ? "amber" : turbidityWarning ? "amber" : "green" }} />
      </div>
      <div className="dashboard-grid quality-trend-grid">
        <Card><CardHeading title="TDS history" description={demoMode ? "Illustrative simulated sensor history" : "Historical readings from connected sensors"} action={demoMode ? <Badge tone="blue">DEMO DATA</Badge> : undefined} /><ChartEmpty title="No TDS history" description="TDS trend data will appear when sensor readings are available." data={demoSnapshot.history} demo={demoMode} series={["tds"]} unit="ppm" /></Card>
        <Card><CardHeading title="Turbidity history" description={demoMode ? "Illustrative simulated sensor history" : "Historical readings from connected sensors"} action={demoMode ? <Badge tone="blue">DEMO DATA</Badge> : undefined} /><ChartEmpty title="No turbidity history" description="Turbidity trend data will appear when sensor readings are available." data={demoSnapshot.history} demo={demoMode} series={["turbidity"]} unit="NTU" /></Card>
      </div>
      <Card><CardHeading title="Water-quality alerts" action={demoMode ? <Badge tone="blue">DEMO EVENTS</Badge> : undefined} />{demoMode ? <DemoEventList events={qualityEvents} emptyTitle="No demo quality alerts" emptyDescription="Use Simulate Sensor Warning in the dashboard demo controls to create an example." /> : <EmptyState compact title="No alerts to show" description="No quality readings are currently available to evaluate." />}</Card>
    </div>
  );
}

type WaterHistoryPoint = {
  id: string;
  timestamp: number;
  ground: number | null;
  rooftop: number | null;
  totalFlowLitres: number | null;
  source: "hardware" | "simulated";
};

function useHardwareHistory(uid: string, demoMode: boolean) {
  const [entries, setEntries] = useState<TelemetryHistoryEntry[]>([]);
  const [loading, setLoading] = useState(!demoMode);
  const [error, setError] = useState("");

  useEffect(() => {
    if (demoMode) {
      setEntries([]);
      setError("");
      setLoading(false);
      return;
    }

    setEntries([]);
    setError("");
    setLoading(true);
    return watchTelemetryHistory(
      uid,
      (value) => {
        setEntries(value);
        setLoading(false);
        setError("");
      },
      (reason) => {
        const code = "code" in reason && typeof reason.code === "string" ? reason.code : "";
        setError(
          code.toUpperCase().includes("PERMISSION_DENIED") || /permission denied/i.test(reason.message)
            ? "Permission denied while reading this account's telemetry history. Check the Firebase database rules for the signed-in user."
            : reason.message || "Unable to read telemetry history from Firebase.",
        );
        setLoading(false);
      },
    );
  }, [demoMode, uid]);

  return { entries, loading, error };
}

function toWaterHistoryPoints(entries: TelemetryHistoryEntry[]): WaterHistoryPoint[] {
  return entries.map((entry) => ({
    id: entry.id,
    timestamp: entry.timestamp,
    ground: entry.telemetry.groundTank?.levelPercent ?? null,
    rooftop: entry.telemetry.rooftopTank?.levelPercent ?? null,
    totalFlowLitres: entry.telemetry.totalFlowLitres,
    source: "hardware",
  }));
}

function toDemoHistoryPoints(snapshot: DemoSnapshot): WaterHistoryPoint[] {
  return snapshot.history.map((point) => ({
    id: `demo-${point.timestamp}`,
    timestamp: point.timestamp,
    ground: point.ground,
    rooftop: point.rooftop,
    totalFlowLitres: null,
    source: "simulated",
  }));
}

function formatHistoryTimestamp(timestamp: number): string {
  return new Date(timestamp).toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function localDateKey(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function matchesDateRange(point: WaterHistoryPoint, from: string, to: string): boolean {
  const start = from ? new Date(`${from}T00:00:00`).getTime() : Number.NEGATIVE_INFINITY;
  const endDate = to ? new Date(`${to}T00:00:00`) : null;
  if ((from && !Number.isFinite(start)) || (to && (!endDate || Number.isNaN(endDate.getTime())))) return false;
  if (endDate) endDate.setDate(endDate.getDate() + 1);
  return point.timestamp >= start && point.timestamp < (endDate?.getTime() ?? Number.POSITIVE_INFINITY);
}

function HistoryDateFilters({
  from,
  to,
  onFromChange,
  onToChange,
  onClear,
}: {
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  onClear: () => void;
}) {
  return (
    <div className="history-filters">
      <label><span>From</span><input type="date" value={from} max={to || undefined} onChange={(event) => onFromChange(event.target.value)} /></label>
      <label><span>To</span><input type="date" value={to} min={from || undefined} onChange={(event) => onToChange(event.target.value)} /></label>
      {(from || to) && <button className="button button-secondary" type="button" onClick={onClear}>Clear dates</button>}
    </div>
  );
}

export function HistoryPage({
  uid,
  demoMode,
  demoSnapshot,
}: {
  uid: string;
  demoMode: boolean;
  demoSnapshot: DemoSnapshot;
}) {
  const historyState = useHardwareHistory(uid, demoMode);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const points = demoMode ? toDemoHistoryPoints(demoSnapshot) : toWaterHistoryPoints(historyState.entries);
  const filtered = points
    .filter((point) => matchesDateRange(point, from, to))
    .sort((left, right) => right.timestamp - left.timestamp);

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="SYSTEM RECORDS"
        title="Water-level history"
        description="Review timestamped Ground Tank and Rooftop Tank readings recorded for this account."
        action={<Badge tone={demoMode ? "blue" : "green"} dot>{demoMode ? "DEMO · SIMULATED" : "HARDWARE HISTORY"}</Badge>}
      />
      {historyState.error && !demoMode && <div className="global-error" role="alert"><AlertTriangle size={17} /><span>{historyState.error}</span></div>}
      <Card>
        <CardHeading
          title="Recorded readings"
          description={demoMode ? "In-memory presentation readings only; these are not Firebase or hardware records." : "Read-only records from users/{uid}/telemetry/history."}
          action={<span className="history-count">{filtered.length} {filtered.length === 1 ? "reading" : "readings"}</span>}
        />
        <HistoryDateFilters from={from} to={to} onFromChange={setFrom} onToChange={setTo} onClear={() => { setFrom(""); setTo(""); }} />
        {historyState.loading && !demoMode ? (
          <div className="history-loading" role="status"><LoaderCircle className="auth-spinner" size={18} />Loading telemetry history…</div>
        ) : historyState.error && !demoMode ? (
          <EmptyState title="History could not be loaded" description="Resolve the Firebase access issue above and try again." />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={demoMode ? "No demo readings in this range" : "No recorded readings"}
            description={demoMode ? "Adjust the date filters or wait for the presentation simulation to add readings." : "No hardware history records were returned for this date range. Readings appear here only after trusted hardware ingestion records them in Firebase."}
          />
        ) : (
          <div className="history-table-scroll">
            <table className="history-table">
              <thead><tr><th scope="col">Recorded at</th><th scope="col">Ground Tank</th><th scope="col">Rooftop Tank</th><th scope="col">Source</th></tr></thead>
              <tbody>
                {filtered.map((point) => (
                  <tr key={point.id}>
                    <td><time dateTime={new Date(point.timestamp).toISOString()}>{formatHistoryTimestamp(point.timestamp)}</time></td>
                    <td>{point.ground === null ? "—" : `${point.ground.toFixed(1)}%`}</td>
                    <td>{point.rooftop === null ? "—" : `${point.rooftop.toFixed(1)}%`}</td>
                    <td><Badge tone={point.source === "simulated" ? "blue" : "green"}>{point.source === "simulated" ? "DEMO · SIMULATED" : "HARDWARE"}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

type TrendPoint = {
  timestamp: number;
  ground: number | null;
  rooftop: number | null;
};

function average(values: number[]): number | null {
  return values.length ? values.reduce((total, value) => total + value, 0) / values.length : null;
}

function LevelLineChart({
  data,
  dataKey,
  color,
  title,
}: {
  data: TrendPoint[];
  dataKey: "ground" | "rooftop";
  color: string;
  title: string;
}) {
  const hasData = data.some((point) => point[dataKey] !== null);
  return hasData ? (
    <div className="history-chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 12, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="#edf1f5" strokeDasharray="4 5" />
          <XAxis dataKey="timestamp" tickFormatter={(value: number) => new Date(value).toLocaleDateString([], { month: "short", day: "numeric" })} minTickGap={24} tick={{ fill: "#8294a5", fontSize: 10 }} />
          <YAxis domain={[0, 100]} tickFormatter={(value: number) => `${value}%`} width={42} tick={{ fill: "#8294a5", fontSize: 10 }} />
          <Tooltip labelFormatter={(value) => formatHistoryTimestamp(Number(value))} formatter={(value: number | string) => [`${Number(value).toFixed(1)}%`, title]} />
          <Line type="monotone" dataKey={dataKey} name={title} stroke={color} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} connectNulls={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  ) : (
    <EmptyState compact title={`No ${title.toLowerCase()} readings`} description="This chart will populate when the selected period contains recorded level measurements." />
  );
}

function DailyTrendChart({ data }: { data: TrendPoint[] }) {
  const hasData = data.some((point) => point.ground !== null || point.rooftop !== null);
  return hasData ? (
    <>
      <div className="history-chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid stroke="#edf1f5" strokeDasharray="4 5" />
            <XAxis dataKey="timestamp" tickFormatter={(value: number) => new Date(value).toLocaleDateString([], { month: "short", day: "numeric" })} minTickGap={24} tick={{ fill: "#8294a5", fontSize: 10 }} />
            <YAxis domain={[0, 100]} tickFormatter={(value: number) => `${value}%`} width={42} tick={{ fill: "#8294a5", fontSize: 10 }} />
            <Tooltip labelFormatter={(value) => new Date(Number(value)).toLocaleDateString()} formatter={(value: number | string, name: string) => [`${Number(value).toFixed(1)}%`, name]} />
            <Line type="monotone" dataKey="ground" name="Ground Tank" stroke="#0878b9" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} connectNulls={false} />
            <Line type="monotone" dataKey="rooftop" name="Rooftop Tank" stroke="#0d9488" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} connectNulls={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="trend-legend"><span><i className="trend-ground" />Ground Tank daily average</span><span><i className="trend-rooftop" />Rooftop Tank daily average</span></div>
    </>
  ) : (
    <EmptyState compact title="No daily trend data" description="Daily averages will appear when the selected period contains recorded tank levels." />
  );
}

function dailyAverages(points: WaterHistoryPoint[]): TrendPoint[] {
  const byDay = new Map<string, { timestamp: number; ground: number[]; rooftop: number[] }>();
  for (const point of points) {
    const key = localDateKey(point.timestamp);
    let day = byDay.get(key);
    if (!day) {
      const date = new Date(point.timestamp);
      date.setHours(0, 0, 0, 0);
      day = { timestamp: date.getTime(), ground: [], rooftop: [] };
      byDay.set(key, day);
    }
    if (point.ground !== null) day.ground.push(point.ground);
    if (point.rooftop !== null) day.rooftop.push(point.rooftop);
  }
  return [...byDay.values()]
    .sort((left, right) => left.timestamp - right.timestamp)
    .map((day) => ({ timestamp: day.timestamp, ground: average(day.ground), rooftop: average(day.rooftop) }));
}

function levelExtremum(points: WaterHistoryPoint[], direction: "highest" | "lowest") {
  const readings = points.flatMap((point) => [
    point.ground === null ? null : { value: point.ground, tank: "Ground Tank", timestamp: point.timestamp },
    point.rooftop === null ? null : { value: point.rooftop, tank: "Rooftop Tank", timestamp: point.timestamp },
  ]).filter((reading): reading is { value: number; tank: string; timestamp: number } => reading !== null);
  return readings.reduce<typeof readings[number] | null>((selected, reading) => {
    if (!selected || (direction === "highest" ? reading.value > selected.value : reading.value < selected.value)) return reading;
    return selected;
  }, null);
}

export function AnalyticsPage({
  uid,
  demoMode,
  demoSnapshot,
}: {
  uid: string;
  demoMode: boolean;
  demoSnapshot: DemoSnapshot;
}) {
  const historyState = useHardwareHistory(uid, demoMode);
  const [range, setRange] = useState<"1" | "7" | "30" | "all">("7");
  const allPoints = demoMode ? toDemoHistoryPoints(demoSnapshot) : toWaterHistoryPoints(historyState.entries);
  const chartHistory = useMemo(() => {
    const duration = range === "all" ? Number.POSITIVE_INFINITY : Number(range) * 24 * 60 * 60 * 1000;
    const cutoff = duration === Number.POSITIVE_INFINITY ? Number.NEGATIVE_INFINITY : Date.now() - duration;
    return allPoints.filter((point) => point.timestamp >= cutoff).sort((left, right) => left.timestamp - right.timestamp);
  }, [allPoints, range]);
  const groundLevels = chartHistory.flatMap((point) => point.ground === null ? [] : [point.ground]);
  const rooftopLevels = chartHistory.flatMap((point) => point.rooftop === null ? [] : [point.rooftop]);
  const highest = levelExtremum(chartHistory, "highest");
  const lowest = levelExtremum(chartHistory, "lowest");
  const dailyTrend = dailyAverages(chartHistory);
  const volumeReadings = chartHistory
    .filter((point) => point.totalFlowLitres !== null)
    .sort((left, right) => left.timestamp - right.timestamp);
  const hasReliableVolume = volumeReadings.length >= 2 && volumeReadings.every(
    (point, index) => index === 0 || point.totalFlowLitres! >= volumeReadings[index - 1].totalFlowLitres!,
  );
  const meteredVolume = hasReliableVolume
    ? volumeReadings[volumeReadings.length - 1].totalFlowLitres! - volumeReadings[0].totalFlowLitres!
    : null;

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="SYSTEM RECORDS"
        title="Historical analytics"
        description="Summarize measured tank levels and daily trends from recorded telemetry."
        action={<div className="analytics-heading-actions"><Badge tone={demoMode ? "blue" : "green"} dot>{demoMode ? "DEMO · SIMULATED" : "HARDWARE RECORDS"}</Badge><label className="range-select"><CalendarDays size={16} /><span className="sr-only">Date range</span><select value={range} onChange={(event) => { const value = event.target.value; if (value === "1" || value === "7" || value === "30" || value === "all") setRange(value); }}><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="all">All loaded records</option></select></label></div>}
      />
      {historyState.error && !demoMode && <div className="global-error" role="alert"><AlertTriangle size={17} /><span>{historyState.error}</span></div>}
      {historyState.loading && !demoMode && <div className="history-loading" role="status"><LoaderCircle className="auth-spinner" size={18} />Loading telemetry history…</div>}
      <div className="metrics-grid">
        <MetricCard label="Ground Tank average" value={average(groundLevels)?.toFixed(1) ?? "—"} unit={groundLevels.length ? "%" : ""} icon={<Droplet size={18} />} detail={groundLevels.length ? `${groundLevels.length} recorded level readings` : "No ground-tank level readings in this range"} />
        <MetricCard label="Rooftop Tank average" value={average(rooftopLevels)?.toFixed(1) ?? "—"} unit={rooftopLevels.length ? "%" : ""} icon={<Droplets size={18} />} detail={rooftopLevels.length ? `${rooftopLevels.length} recorded level readings` : "No rooftop-tank level readings in this range"} />
        <MetricCard label="Highest recorded level" value={highest?.value.toFixed(1) ?? "—"} unit={highest ? "%" : ""} icon={<Gauge size={18} />} detail={highest ? `${highest.tank} · ${new Date(highest.timestamp).toLocaleDateString()}` : "No level readings in this range"} />
        <MetricCard label="Lowest recorded level" value={lowest?.value.toFixed(1) ?? "—"} unit={lowest ? "%" : ""} icon={<Activity size={18} />} detail={lowest ? `${lowest.tank} · ${new Date(lowest.timestamp).toLocaleDateString()}` : "No level readings in this range"} />
      </div>
      <div className="metrics-grid analytics-level-grid">
        <Card><CardHeading title="Ground Tank level" description={demoMode ? "Simulated readings · not hardware data" : "Recorded hardware level percentages"} action={demoMode ? <Badge tone="blue">DEMO</Badge> : undefined} /><LevelLineChart data={chartHistory} dataKey="ground" color="#0878b9" title="Ground Tank" /></Card>
        <Card><CardHeading title="Rooftop Tank level" description={demoMode ? "Simulated readings · not hardware data" : "Recorded hardware level percentages"} action={demoMode ? <Badge tone="blue">DEMO</Badge> : undefined} /><LevelLineChart data={chartHistory} dataKey="rooftop" color="#0d9488" title="Rooftop Tank" /></Card>
      </div>
      <Card>
        <CardHeading title="Daily water-level trend" description="Daily average of recorded level measurements." action={demoMode ? <Badge tone="blue">SIMULATED</Badge> : undefined} />
        <DailyTrendChart data={dailyTrend} />
      </Card>
      <Card>
        <CardHeading title="Metered water volume" description={demoMode ? "The presentation simulation does not provide a cumulative meter total." : "Calculated from cumulative flow-meter totals in the selected records."} action={demoMode ? <Badge tone="blue">DEMO</Badge> : undefined} />
        {meteredVolume !== null ? (
          <div className="volume-summary"><strong>{meteredVolume.toLocaleString(undefined, { maximumFractionDigits: 1 })}<small> L</small></strong><span>Metered volume transferred between the first and last cumulative readings in this range.</span></div>
        ) : (
          <EmptyState compact title="Reliable volume data unavailable" description={demoMode ? "No estimated demo consumption is presented as metered usage." : "A cumulative flow-meter total from at least two non-decreasing hardware readings is required. Flow rates alone are not treated as measured consumption."} />
        )}
      </Card>
    </div>
  );
}

export function AlertsPage({
  alerts,
  alertsLoading,
  alertsError,
  readAlertIds,
  onMarkAlertRead,
  demoMode,
  demoSnapshot,
}: {
  alerts: TelemetryAlertEntry[];
  alertsLoading: boolean;
  alertsError: string;
  readAlertIds: string[];
  onMarkAlertRead: (id: string) => void;
  demoMode: boolean;
  demoSnapshot: DemoSnapshot;
}) {
  const [severityFilter, setSeverityFilter] = useState<"all" | AlertSeverity>("all");
  const [readFilter, setReadFilter] = useState<"all" | "read" | "unread">("all");
  const items = demoMode ? demoSnapshot.events.map(toDemoDisplayAlert) : alerts.map(toDisplayAlert);
  const unreadCount = items.filter((item) => !readAlertIds.includes(item.id)).length;
  const criticalCount = items.filter((item) => item.severity === "critical").length;
  const warningCount = items.filter((item) => item.severity === "warning").length;
  const informationCount = items.filter((item) => item.severity === "info").length;
  const filteredItems = items.filter((item) => {
    const matchesSeverity = severityFilter === "all" || item.severity === severityFilter;
    const isRead = readAlertIds.includes(item.id);
    const matchesReadState = readFilter === "all" || (readFilter === "read" ? isRead : !isRead);
    return matchesSeverity && matchesReadState;
  });
  const alertTypes = [
    "Low water level",
    "Overflow risk",
    "Ultrasonic sensor disconnected",
    "Flow sensor disconnected",
    "Pump status problem",
    "Unusual water-level change",
  ];
  const visibleUnread = filteredItems.filter((item) => !readAlertIds.includes(item.id));
  const markVisibleRead = () => visibleUnread.forEach((item) => onMarkAlertRead(item.id));
  return (
    <div className="page-stack">
      <PageHeading eyebrow="SYSTEM EVENTS" title="Alerts & notifications" description="Review safety, sensor, pump, and level-change alerts recorded for this account." action={<Badge tone={demoMode ? "blue" : alertsError ? "red" : "green"} dot>{demoMode ? "DEMO · SIMULATED" : alertsError ? "FIREBASE ACCESS ERROR" : "FIREBASE ALERTS"}</Badge>} />
      <div className={`notice-banner ${demoMode ? "notice-blue" : "notice-amber"}`}><Bell size={19} /><div><strong>{demoMode ? "Demo alerts are simulated and isolated" : "Live alerts are read-only; read status is temporary"}</strong><p>{demoMode ? "The alert list below contains only in-memory presentation events. It does not include Firebase alerts." : "Marking an alert as read applies only in this browser session. Persistent read receipts need a separately authorized per-user read-state path or trusted backend; telemetry alert writes remain disabled."}</p></div></div>
      <div className="metrics-grid alert-metrics">
        <MetricCard label={demoMode ? "Demo alerts" : "Recorded alerts"} value={alertsLoading && !demoMode ? "…" : `${items.length}`} icon={<Bell size={18} />} detail={demoMode ? "In-memory simulated events only" : "Firebase records for this account"} status={{ label: demoMode ? "Demo only" : "Read-only", tone: demoMode ? "blue" : "green" }} />
        <MetricCard label="Critical" value={`${criticalCount}`} icon={<AlertTriangle size={18} />} detail="Recorded critical severity" status={demoMode ? { label: "Simulated", tone: "blue" } : undefined} />
        <MetricCard label="Unread" value={`${unreadCount}`} icon={<Bell size={18} />} detail={demoMode ? "Unread in this session's demo" : "Unread in this browser session"} status={{ label: demoMode ? "Demo" : "Session only", tone: demoMode ? "blue" : "amber" }} />
      </div>
      <Card>
        <CardHeading title="Alert history" description={demoMode ? "Simulated events, labeled individually" : "Live records from users/{uid}/telemetry/alerts"} action={<button className="button button-secondary" type="button" onClick={markVisibleRead} disabled={visibleUnread.length === 0}>Mark visible as read</button>} />
        <div className="alert-filters">
          <div className="alert-severity-filters" role="group" aria-label="Filter alerts by severity">
            {([
              ["all", "All", items.length],
              ["critical", "Critical", criticalCount],
              ["warning", "Warning", warningCount],
              ["info", "Information", informationCount],
            ] as const).map(([value, label, count]) => (
              <button className={`alert-filter-button${severityFilter === value ? " is-active" : ""}`} type="button" key={value} aria-pressed={severityFilter === value} onClick={() => setSeverityFilter(value)}>{label}<span>{count}</span></button>
            ))}
          </div>
          <label className="alert-read-filter"><span>Read status</span><select value={readFilter} onChange={(event) => { const value = event.target.value; if (value === "all" || value === "read" || value === "unread") setReadFilter(value); }}><option value="all">All alerts</option><option value="unread">Unread</option><option value="read">Read</option></select></label>
        </div>
        <AlertFeed
          items={filteredItems}
          loading={!demoMode && alertsLoading}
          error={demoMode ? "" : alertsError}
          readAlertIds={readAlertIds}
          onMarkAlertRead={onMarkAlertRead}
          emptyTitle={demoMode ? "No demo alerts" : "No recorded alerts"}
          emptyDescription={demoMode ? "Use a presentation scenario to create an example alert." : "No alerts were returned from Firebase for this account and filter. Hardware alerts are not fabricated in the frontend."}
        />
      </Card>
      <Card><CardHeading title="Alert categories" description="Alert types this interface recognizes; these labels do not imply an active alert." /><div className="alert-category-grid">{alertTypes.map((name) => <div className="alert-category" key={name}><span><Bell size={16} /></span>{name}<Badge tone="neutral">SUPPORTED</Badge></div>)}</div></Card>
    </div>
  );
}

export function SettingsPage({
  settings,
  settingsLoadStatus,
  onSave,
  saving,
  canSave,
  demoMode,
  demoRunning,
  onDemoModeChange,
  onDemoReset,
}: {
  settings: SystemSettings;
  settingsLoadStatus: SettingsLoadStatus;
  onSave: (settings: SystemSettings) => Promise<void>;
  saving: boolean;
  canSave: boolean;
  demoMode: boolean;
  demoRunning: boolean;
  onDemoModeChange: (enabled: boolean) => void;
  onDemoReset: () => void;
}) {
  const [form, setForm] = useState<SystemSettings>(settings);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const settingsReady = settingsLoadStatus === "loaded" || settingsLoadStatus === "empty";
  useEffect(() => {
    if (!dirty) setForm(settings);
  }, [dirty, settings]);
  function update<K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
    setDirty(true);
    setSaved(false);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaved(false);
    if (!settingsReady) return;
    const pumpThresholds = [form.pumpOnThresholdPercent, form.pumpOffThresholdPercent];
    if (pumpThresholds.some((value) => !Number.isFinite(value) || value < 0 || value > 100)) {
      setError("Pump thresholds must be between 0 and 100%.");
      return;
    }
    if (form.pumpOnThresholdPercent >= form.pumpOffThresholdPercent) {
      setError("Pump ON threshold must be lower than the pump OFF threshold.");
      return;
    }
    if ([form.groundTank.heightCm, form.groundTank.capacityLitres, form.rooftopTank.heightCm, form.rooftopTank.capacityLitres].some((value) => value !== null && value <= 0)) {
      setError("Tank dimensions and capacities must be greater than zero.");
      return;
    }
    if (form.tdsWarningPpm <= 0 || form.turbidityWarningNtu <= 0) {
      setError("Water-quality warning thresholds must be greater than zero.");
      return;
    }
    try {
      await onSave(form);
      setDirty(false);
      setSaved(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save settings.");
    }
  }
  const updateTank = (tank: "groundTank" | "rooftopTank", field: "heightCm" | "capacityLitres", value: number | "") => {
    update(tank, { ...form[tank], [field]: value === "" ? null : value });
  };

  return (
    <div className="page-stack">
      <PageHeading eyebrow="CONFIGURATION" title="System settings" description="Configure your actual tank dimensions, pump thresholds, and sensor warning limits." action={<div className="settings-heading-badges">{demoMode && <Badge tone="blue" dot>DEMO MODE</Badge>}<Badge tone={canSave ? "green" : "amber"} dot>{canSave ? "Account connected" : "Read-only preview"}</Badge></div>} />
      <div className="notice-banner notice-blue"><SlidersHorizontal size={19} /><div><strong>Use measured system values</strong><p>Tank dimensions and capacities are not pre-filled. Set thresholds only after verifying your sensors and pump behavior.</p></div></div>
      {settingsLoadStatus === "loading" && <div className="history-loading" role="status"><LoaderCircle className="auth-spinner" size={18} />Loading saved system settings. Editing and saving are disabled until the initial read completes.</div>}
      {settingsLoadStatus === "loaded" && <div className="connection-notice is-connected" role="status"><CheckCircle2 size={16} /><span>Saved Firebase settings loaded. Editing and saving are enabled.</span></div>}
      {settingsLoadStatus === "empty" && <div className="connection-notice" role="status"><InfoIcon /><span>No saved settings were found. The documented defaults are loaded and can be safely configured.</span></div>}
      {settingsLoadStatus === "error" && <div className="global-error" role="alert"><AlertTriangle size={17} /><span>Saved settings could not be loaded. Editing and saving are disabled to protect the existing configuration.</span></div>}
      <Card className={`demo-settings-card${demoMode ? " is-enabled" : ""}`}>
        <CardHeading title="Presentation demo mode" description="Use isolated simulated values for a supervisor demonstration. Simulation starts automatically; live Firebase telemetry remains untouched." action={<Badge tone={demoMode ? "blue" : "neutral"} dot>{demoMode ? demoRunning ? "RUNNING" : "PAUSED" : "OFF"}</Badge>} />
        <div className="demo-toggle-row">
          <div><strong>Demo Mode — simulated data</strong><p>Simulation data exists only in this browser session and is never saved to Firebase.</p></div>
          <button type="button" className={`demo-switch${demoMode ? " is-on" : ""}`} role="switch" aria-checked={demoMode} aria-label="Demo Mode" onClick={() => onDemoModeChange(!demoMode)}><span /></button>
        </div>
        {demoMode && <div className="demo-settings-note"><Badge tone="blue">DEMO MODE — SIMULATED DATA</Badge><span>Hardware not connected. Tank capacities and dimensions shown in the demo are illustrative.</span><button className="button button-secondary" onClick={onDemoReset}><RotateCcw size={14} />Reset demo values</button></div>}
      </Card>
      <form className="settings-form" onSubmit={submit}>
        <fieldset className="settings-fieldset" disabled={!settingsReady}>
          <Card>
            <CardHeading title="Tank dimensions" description="Enter dimensions and capacity from your installed tanks." />
            <div className="settings-tanks">
              <div className="settings-tank"><h3>Ground Water Tank</h3><div className="field-row"><Field label="Tank height" value={form.groundTank.heightCm ?? ""} suffix="cm" step={0.1} onChange={(value) => updateTank("groundTank", "heightCm", value)} /><Field label="Tank capacity" value={form.groundTank.capacityLitres ?? ""} suffix="L" onChange={(value) => updateTank("groundTank", "capacityLitres", value)} /></div></div>
              <div className="settings-tank"><h3>Rooftop Water Tank</h3><div className="field-row"><Field label="Tank height" value={form.rooftopTank.heightCm ?? ""} suffix="cm" step={0.1} onChange={(value) => updateTank("rooftopTank", "heightCm", value)} /><Field label="Tank capacity" value={form.rooftopTank.capacityLitres ?? ""} suffix="L" onChange={(value) => updateTank("rooftopTank", "capacityLitres", value)} /></div></div>
            </div>
          </Card>
          <Card>
            <CardHeading title="Pump automation thresholds" description="Save the level setpoints used by the connected automation controller. Saving settings does not issue a pump command." />
            <div className="field-row settings-thresholds">
              <Field label="Turn pump ON below" value={form.pumpOnThresholdPercent} suffix="%" min={0} max={100} step={1} onChange={(value) => update("pumpOnThresholdPercent", value === "" ? 0 : value)} help="0–100% · lower level trigger" />
              <Field label="Turn pump OFF above" value={form.pumpOffThresholdPercent} suffix="%" min={0} max={100} step={1} onChange={(value) => update("pumpOffThresholdPercent", value === "" ? 0 : value)} help="0–100% · upper level trigger" />
            </div>
            <p className="card-footnote">ON must be lower than OFF. This frontend stores settings only; the ESP32 or secure controller must enforce them and the independent safety interlocks.</p>
          </Card>
          <Card>
            <CardHeading title="Water-quality warning thresholds" description="Screening limits for sensor notifications only; not drinking-water standards." />
            <div className="field-row settings-thresholds">
              <Field label="TDS warning" value={form.tdsWarningPpm} suffix="ppm" min={0.1} step={1} onChange={(value) => update("tdsWarningPpm", value === "" ? 0 : value)} />
              <Field label="Turbidity warning" value={form.turbidityWarningNtu} suffix="NTU" min={0.1} step={0.1} onChange={(value) => update("turbidityWarningNtu", value === "" ? 0 : value)} />
            </div>
          </Card>
          {error && <div className="form-error" role="alert">{error}</div>}
          {saved && <div className="form-success" role="status"><CheckCircle2 size={17} />Settings saved.</div>}
          <div className="settings-actions"><span>{!settingsReady ? "Settings cannot be edited or saved until their initial read completes." : canSave ? "Settings will be saved to your Firebase account." : "Sign in and connect Firebase to save settings."}</span><button className="button button-primary" disabled={!canSave || !settingsReady || saving}>{saving ? "Saving…" : <>Save settings <Save size={16} /></>}</button></div>
        </fieldset>
      </form>
      <Card><CardHeading title="Integrations" description="Connection state for project services" /><div className="status-list"><StatusRow icon={<Database size={16} />} label="Firebase Realtime Database" value={canSave ? "Configured" : "Not configured"} tone={canSave ? "green" : "amber"} /><StatusRow icon={<Radio size={16} />} label="ESP32 telemetry" value="Not connected" tone="amber" /><StatusRow icon={<BrainCircuit size={16} />} label="Python AI backend" value="Not connected" tone="neutral" /></div></Card>
    </div>
  );
}

function InfoTile({ title, text }: { title: string; text: string }) {
  return <div className="info-tile"><CheckCircle2 size={17} /><div><strong>{title}</strong><p>{text}</p></div></div>;
}

type DemoSeriesKey = "ground" | "rooftop" | "flow" | "consumption" | "pump" | "tds" | "turbidity" | "forecast";

const demoSeries: Record<DemoSeriesKey, { name: string; color: string }> = {
  ground: { name: "Ground tank", color: "#0878b9" },
  rooftop: { name: "Rooftop tank", color: "#0d9488" },
  flow: { name: "Water flow", color: "#126782" },
  consumption: { name: "Estimated consumption", color: "#18a999" },
  pump: { name: "Pump state", color: "#d99b37" },
  tds: { name: "TDS", color: "#0878b9" },
  turbidity: { name: "Turbidity", color: "#0d9488" },
  forecast: { name: "Illustrative forecast", color: "#7b72c7" },
};

function ChartEmpty({
  title,
  description,
  data = [],
  demo = false,
  series = ["ground"],
  unit,
}: {
  title: string;
  description: string;
  data?: DemoHistoryPoint[];
  demo?: boolean;
  series?: DemoSeriesKey[];
  unit?: string;
}) {
  const chartData = demo ? data : [];
  const hasData = chartData.length > 0;
  const chartId = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return (
    <div className={`chart-empty${hasData ? " has-chart-data" : ""}`}>
      <div className="chart-placeholder">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 12, right: 18, bottom: 3, left: 0 }}>
            <CartesianGrid stroke="#edf1f5" strokeDasharray="4 5" />
            <XAxis dataKey="time" interval="preserveStartEnd" tick={{ fill: "#91a0b2", fontSize: 11 }} />
            <YAxis domain={series.includes("pump") ? [0, 1] : ["auto", "auto"]} tick={{ fill: "#91a0b2", fontSize: 11 }} width={42} />
            <Tooltip
              formatter={(value: number | string, name: string) => {
                const displayValue = typeof value === "number" && !Number.isInteger(value)
                  ? Number(value.toFixed(1))
                  : value;
                return [unit ? `${displayValue} ${unit}` : displayValue, name];
              }}
              wrapperStyle={{ maxWidth: "calc(100vw - 24px)" }}
              contentStyle={{ maxWidth: "calc(100vw - 24px)", overflowWrap: "anywhere", border: "1px solid #dce9ed", borderRadius: 10, boxShadow: "0 8px 24px #0b25451a" }}
            />
            <Legend verticalAlign="bottom" height={28} />
            {series.map((key) => (
              <Area
                key={`${chartId}-${key}`}
                type={key === "pump" ? "stepAfter" : "monotone"}
                dataKey={key}
                name={demo ? `${demoSeries[key].name} (demo)` : demoSeries[key].name}
                stroke={demoSeries[key].color}
                fill={demoSeries[key].color}
                fillOpacity={0.12}
                strokeWidth={2}
                dot={false}
                connectNulls
                isAnimationActive
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {demo && hasData && <span className="chart-data-badge"><Badge tone="blue">SIMULATED DATA</Badge></span>}
      {!hasData && <div className="chart-empty-overlay"><div className="empty-icon"><Waves size={20} /></div><strong>{title}</strong><p>{description}</p></div>}
    </div>
  );
}
