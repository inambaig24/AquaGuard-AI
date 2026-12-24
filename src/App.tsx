import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bell,
  BrainCircuit,
  ChevronDown,
  ChevronRight,
  Droplet,
  Gauge,
  History,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Settings,
  Shield,
  Waves,
  Zap,
} from "lucide-react";
import { firebaseConfigured } from "./firebase";
import { useAuth } from "./contexts/AuthContext";
import { LoginPage, RegistrationPage, DashboardPage, TanksPage, PumpPage, PredictionPage, AnomaliesPage, QualityPage, HistoryPage, AnalyticsPage, AlertsPage, SettingsPage } from "./pages/Pages";
import { BrandMark, Badge } from "./components/Ui";
import {
  watchLiveTelemetry,
  saveSystemSettings,
  watchSystemSettings,
  watchAlerts,
} from "./services/telemetry";
import { EMPTY_TELEMETRY, parseSettings, type NavigationKey, type SettingsLoadStatus, type SystemSettings, type TelemetryAlertEntry, type TelemetrySnapshot } from "./types";
import {
  advanceDemoSnapshot,
  applyDemoScenario,
  createDemoSimulation,
  DEMO_INTERVAL_MS,
  type DemoScenario,
  type DemoSimulationState,
} from "./services/demoSimulation";

const navigation = [
  { section: "WORKSPACE", items: [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { key: "tanks", label: "Tank monitoring", icon: Droplet },
    { key: "pump", label: "Pump management", icon: Zap },
  ] },
  { section: "INTELLIGENCE", items: [
    { key: "prediction", label: "Level prediction", icon: BrainCircuit },
    { key: "anomalies", label: "Anomaly detection", icon: Activity },
    { key: "quality", label: "Water quality", icon: Waves },
  ] },
  { section: "RECORDS", items: [
    { key: "history", label: "Water-level history", icon: History },
    { key: "analytics", label: "Historical analytics", icon: Gauge },
    { key: "alerts", label: "Alerts & notifications", icon: Bell },
  ] },
] as const;

const pageTitles: Record<NavigationKey, string> = {
  dashboard: "Dashboard",
  tanks: "Tank monitoring",
  pump: "Pump management",
  prediction: "Water-level prediction",
  anomalies: "Anomaly detection",
  quality: "Water quality",
  history: "Water-level history",
  analytics: "Historical analytics",
  alerts: "Alerts & notifications",
  settings: "System settings",
};

type LiveStatus = "loading" | "connected" | "error";

function hasLiveReadings(data: TelemetrySnapshot): boolean {
  return [
    data.groundTank?.levelPercent,
    data.groundTank?.distanceCm,
    data.rooftopTank?.levelPercent,
    data.rooftopTank?.distanceCm,
    data.pumpOn,
    data.flowLitresPerMinute,
    data.totalFlowLitres,
    data.quality?.tdsPpm,
    data.quality?.turbidityNtu,
  ].some((value) => value !== null && value !== undefined)
    || (data.sensorStatus !== null && Object.values(data.sensorStatus).some(
      (status) => status !== null && (status.connected !== null || status.lastSeenAt !== null),
    ));
}

function getRealtimeErrorMessage(error: Error): string {
  const code = "code" in error && typeof error.code === "string" ? error.code : "";
  if (code.toUpperCase().includes("PERMISSION_DENIED") || error.message.toUpperCase().includes("PERMISSION_DENIED")) {
    return "Permission denied. Check that you are signed in and that the database rules allow access to this account's data.";
  }
  return error.message || "Unable to read Realtime Database data.";
}

export default function App() {
  const { user, loading: authLoading, logout } = useAuth();
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [page, setPage] = useState<NavigationKey>("dashboard");
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(EMPTY_TELEMETRY);
  const [settings, setSettings] = useState<SystemSettings>(parseSettings(null));
  const [settingsLoadState, setSettingsLoadState] = useState<{
    user: typeof user;
    status: SettingsLoadStatus;
  }>({ user: null, status: "loading" });
  const settingsLoadStatus = user && settingsLoadState.user === user
    ? settingsLoadState.status
    : "loading";
  const [liveStatus, setLiveStatus] = useState<LiveStatus>("loading");
  const [telemetryError, setTelemetryError] = useState("");
  const [settingsError, setSettingsError] = useState("");
  const [alerts, setAlerts] = useState<TelemetryAlertEntry[]>([]);
  const [alertsStatus, setAlertsStatus] = useState<LiveStatus>("loading");
  const [alertsError, setAlertsError] = useState("");
  const [localReadState, setLocalReadState] = useState<{ uid: string | null; ids: string[] }>({ uid: null, ids: [] });
  const [savingSettings, setSavingSettings] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [appError, setAppError] = useState("");
  const [demoMode, setDemoMode] = useState(false);
  const [demoSimulation, setDemoSimulation] = useState<DemoSimulationState>(() => createDemoSimulation());

  useEffect(() => {
    if (!user) {
      setAuthMode("login");
      setTelemetry(EMPTY_TELEMETRY);
      setSettings(parseSettings(null));
      setSettingsLoadState({ user: null, status: "loading" });
      setLiveStatus("loading");
      setTelemetryError("");
      setSettingsError("");
      setAlerts([]);
      setAlertsStatus("loading");
      setAlertsError("");
      setLocalReadState({ uid: null, ids: [] });
      return;
    }
    setTelemetry(EMPTY_TELEMETRY);
    setSettings(parseSettings(null));
    setSettingsLoadState({ user, status: "loading" });
    setLiveStatus("loading");
    setTelemetryError("");
    setSettingsError("");
    setAlerts([]);
    setAlertsStatus("loading");
    setAlertsError("");
    setLocalReadState({ uid: user.uid, ids: [] });
    const reportTelemetryError = (error: Error) => {
      setLiveStatus("error");
      setTelemetryError(getRealtimeErrorMessage(error));
    };
    const reportSettingsError = (error: Error) => {
      setSettingsLoadState({ user, status: "error" });
      setSettingsError(getRealtimeErrorMessage(error));
    };
    const reportAlertsError = (error: Error) => {
      setAlertsStatus("error");
      setAlertsError(getRealtimeErrorMessage(error));
    };
    const stopTelemetry = watchLiveTelemetry(user.uid, (value) => {
      setTelemetry(value);
      setLiveStatus("connected");
      setTelemetryError("");
    }, reportTelemetryError);
    const stopSettings = watchSystemSettings(user.uid, (value, exists) => {
      setSettings(parseSettings(value));
      setSettingsLoadState({ user, status: exists ? "loaded" : "empty" });
      setSettingsError("");
    }, reportSettingsError);
    const stopAlerts = watchAlerts(user.uid, (value) => {
      setAlerts(value);
      setAlertsStatus("connected");
      setAlertsError("");
    }, reportAlertsError);
    return () => {
      stopTelemetry();
      stopSettings();
      stopAlerts();
    };
  }, [user]);

  useEffect(() => {
    if (!demoMode || !demoSimulation.running) return;
    const timer = window.setInterval(() => {
      setDemoSimulation((current) => ({
        ...current,
        snapshot: advanceDemoSnapshot(current.snapshot, settings),
      }));
    }, DEMO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [demoMode, demoSimulation.running, settings]);

  async function handleSignOut() {
    setAppError("");
    setSigningOut(true);
    try {
      await logout();
      setAuthMode("login");
      setPage("dashboard");
      setDemoMode(false);
      setDemoSimulation(createDemoSimulation());
    } catch (reason) {
      setAppError(reason instanceof Error ? reason.message : "Could not sign out.");
    } finally {
      setSigningOut(false);
    }
  }

  async function handleSaveSettings(value: SystemSettings) {
    if (!user) throw new Error("Sign in to save system settings.");
    if (settingsLoadStatus !== "loaded" && settingsLoadStatus !== "empty") {
      throw new Error("Saved system settings have not loaded. Saving is disabled to protect the existing configuration.");
    }
    setSavingSettings(true);
    try {
      await saveSystemSettings(user.uid, value);
      setSettings(value);
    } finally {
      setSavingSettings(false);
    }
  }

  function navigate(key: NavigationKey) {
    setPage(key);
    setMobileOpen(false);
  }

  function changeDemoMode(enabled: boolean) {
    setDemoMode(enabled);
    setDemoSimulation((current) => ({ ...current, running: enabled }));
  }

  function resetDemo() {
    setDemoSimulation(createDemoSimulation());
  }

  function runDemoScenario(scenario: DemoScenario) {
    if (!demoMode) return;
    setDemoSimulation((current) => ({
      ...current,
      snapshot: applyDemoScenario(current.snapshot, scenario, settings),
    }));
  }

  const readAlertIds = localReadState.uid === user?.uid ? localReadState.ids : [];
  const unreadAlertCount = demoMode
    ? demoSimulation.snapshot.events.filter((event) => !readAlertIds.includes(event.id)).length
    : alerts.filter((alert) => !readAlertIds.includes(alert.id)).length;
  const liveReadingsAvailable = hasLiveReadings(telemetry);
  const liveModeLabel = liveStatus === "loading"
    ? "LIVE · CONNECTING"
    : liveStatus === "error"
      ? "LIVE · ACCESS ERROR"
      : liveReadingsAvailable ? "LIVE · TELEMETRY RECEIVED" : "LIVE · NO READINGS";
  const liveModeTone = liveStatus === "error"
    ? "red"
    : liveStatus === "connected" && liveReadingsAvailable ? "green" : "amber";

  if (authLoading) return <div className="app-loading" role="status"><div className="loading-mark"><LoaderCircle className="auth-spinner" size={20} /></div><span>Connecting securely…</span></div>;
  if (!user) {
    return authMode === "register"
      ? <RegistrationPage onLogin={() => setAuthMode("login")} />
      : <LoginPage onRegister={() => setAuthMode("register")} />;
  }

  return (
    <div className={`app-shell${mobileOpen ? " mobile-nav-open" : ""}`}>
      {mobileOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className="sidebar">
        <div className="sidebar-brand"><BrandMark /></div>
        <div className="workspace-switcher">
          <div className="workspace-avatar"><Droplet size={17} /></div>
          <div><strong>My water system</strong><small>Personal workspace</small></div>
          <ChevronDown size={15} />
        </div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map((group) => (
            <div className="nav-group" key={group.section}>
              <span className="nav-section-title">{group.section}</span>
              {group.items.map(({ key, label, icon: Icon }) => (
                <button className={`nav-item${page === key ? " active" : ""}`} key={key} onClick={() => navigate(key)} aria-current={page === key ? "page" : undefined}>
                  <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
                  {key === "alerts" && unreadAlertCount > 0 && <span className="nav-count" aria-label={`${unreadAlertCount} unread ${demoMode ? "simulated " : ""}alerts`}>{unreadAlertCount > 99 ? "99+" : unreadAlertCount}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-connection">
          <div className={`connection-pulse${liveStatus === "connected" ? " is-connected" : liveStatus === "error" ? " is-error" : ""}`} />
          <div><strong>{liveStatus === "connected" ? "Live listener active" : liveStatus === "error" ? "Live access error" : "Connecting to live data"}</strong><small>Realtime Database</small></div>
          <span className={`connection-dot${liveStatus === "connected" ? " is-connected" : liveStatus === "error" ? " is-error" : ""}`} />
        </div>
        <button className={`nav-item settings-nav${page === "settings" ? " active" : ""}`} onClick={() => navigate("settings")} aria-current={page === "settings" ? "page" : undefined}><Settings size={18} /><span>System settings</span></button>
        <div className="profile-area">
          <div className="profile-avatar">{user.email?.slice(0, 1).toUpperCase() ?? "A"}</div>
          <div className="profile-copy"><strong>{user.email ?? "AquaGuard account"}</strong><small>System administrator</small></div>
          <button className="icon-button profile-menu" onClick={handleSignOut} disabled={signingOut} title="Sign out" aria-label="Sign out">{signingOut ? <LoaderCircle className="auth-spinner" size={17} /> : <LogOut size={17} />}</button>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="mobile-menu icon-button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={20} /></button><div className="breadcrumb"><span>AquaGuard AI</span><ChevronRight size={14} /><strong>{pageTitles[page]}</strong></div></div>
          <div className="topbar-right">
            <Badge tone={demoMode ? "blue" : liveModeTone} dot>{demoMode ? "DEMO · SIMULATED" : liveModeLabel}</Badge>
            <button className="topbar-alert icon-button" aria-label={unreadAlertCount > 0 ? `View alerts (${unreadAlertCount} unread)` : "View alerts"} onClick={() => navigate("alerts")}><Bell size={18} />{unreadAlertCount > 0 && <span className="notification-count" aria-hidden="true">{unreadAlertCount > 99 ? "99+" : unreadAlertCount}</span>}</button>
            <div className="topbar-avatar">{user.email?.slice(0, 1).toUpperCase() ?? "A"}</div>
          </div>
        </header>
        <div className="page-content">
          {appError && <div className="global-error" role="alert"><AlertTriangle size={17} /><span>{appError}</span></div>}
          {telemetryError && <div className="global-error" role="alert"><AlertTriangle size={17} /><span>Live telemetry: {telemetryError}</span></div>}
          {settingsError && <div className="global-error" role="alert"><AlertTriangle size={17} /><span>System settings: {settingsError}</span></div>}
          {demoMode && <div className="preview-banner demo-mode-banner"><Shield size={15} /><strong>DEMO MODE — SIMULATED DATA</strong><span>Hardware not connected · Presentation simulation only. No physical hardware is being controlled.</span></div>}
          <PageContent
            page={page}
            uid={user.uid}
            telemetry={telemetry}
            settings={settings}
            settingsLoadStatus={settingsLoadStatus}
            databaseConnected={liveStatus === "connected"}
            liveStatus={liveStatus}
            demoMode={demoMode}
            demoSnapshot={demoSimulation.snapshot}
            demoRunning={demoSimulation.running}
            alerts={alerts}
            alertsLoading={alertsStatus === "loading"}
            alertsError={alertsError}
            readAlertIds={readAlertIds}
            onMarkAlertRead={(id) => {
              if (!user) return;
              setLocalReadState((current) => ({
                uid: user.uid,
                ids: current.uid === user.uid ? [...new Set([...current.ids, id])] : [id],
              }));
            }}
            onDemoModeChange={changeDemoMode}
            onDemoStart={() => setDemoSimulation((current) => ({ ...current, running: true }))}
            onDemoPause={() => setDemoSimulation((current) => ({ ...current, running: false }))}
            onDemoReset={resetDemo}
            onDemoScenario={runDemoScenario}
            onOpenSettings={() => navigate("settings")}
            onSave={handleSaveSettings}
            saving={savingSettings}
            canSave={Boolean(user && firebaseConfigured)}
          />
          <footer className="app-footer"><span>AquaGuard AI <i>•</i> Dual-tank water management</span><span>{demoMode ? "Simulated presentation data · Hardware not connected" : "LIVE mode · Missing sensor readings are not estimated"} · No certified drinking-water assessment</span></footer>
        </div>
      </main>
    </div>
  );
}

function PageContent({
  page,
  uid,
  telemetry,
  settings,
  settingsLoadStatus,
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
  onDemoModeChange,
  onDemoStart,
  onDemoPause,
  onDemoReset,
  onDemoScenario,
  onOpenSettings,
  onSave,
  saving,
  canSave,
}: {
  page: NavigationKey;
  uid: string;
  telemetry: TelemetrySnapshot;
  settings: SystemSettings;
  settingsLoadStatus: SettingsLoadStatus;
  databaseConnected: boolean;
  liveStatus: LiveStatus;
  demoMode: boolean;
  demoSnapshot: DemoSimulationState["snapshot"];
  demoRunning: boolean;
  alerts: TelemetryAlertEntry[];
  alertsLoading: boolean;
  alertsError: string;
  readAlertIds: string[];
  onMarkAlertRead: (id: string) => void;
  onDemoModeChange: (enabled: boolean) => void;
  onDemoStart: () => void;
  onDemoPause: () => void;
  onDemoReset: () => void;
  onDemoScenario: (scenario: DemoScenario) => void;
  onOpenSettings: () => void;
  onSave: (settings: SystemSettings) => Promise<void>;
  saving: boolean;
  canSave: boolean;
}) {
  const activeTelemetry = demoMode ? demoSnapshot.telemetry : telemetry;
  switch (page) {
    case "dashboard": return <DashboardPage uid={uid} data={activeTelemetry} settings={settings} databaseConnected={databaseConnected} liveStatus={liveStatus} demoMode={demoMode} demoSnapshot={demoSnapshot} demoRunning={demoRunning} alerts={alerts} alertsLoading={alertsLoading} alertsError={alertsError} readAlertIds={readAlertIds} onMarkAlertRead={onMarkAlertRead} onDemoStart={onDemoStart} onDemoPause={onDemoPause} onDemoReset={onDemoReset} onDemoScenario={onDemoScenario} onOpenSettings={onOpenSettings} />;
    case "tanks": return <TanksPage data={activeTelemetry} settings={settings} databaseConnected={databaseConnected} demoMode={demoMode} demoSnapshot={demoSnapshot} />;
    case "pump": return <PumpPage uid={uid} data={activeTelemetry} settings={settings} databaseConnected={databaseConnected} demoMode={demoMode} demoSnapshot={demoSnapshot} onDemoScenario={onDemoScenario} onOpenSettings={onOpenSettings} />;
    case "prediction": return <PredictionPage demoMode={demoMode} demoSnapshot={demoSnapshot} />;
    case "anomalies": return <AnomaliesPage demoMode={demoMode} demoSnapshot={demoSnapshot} />;
    case "quality": return <QualityPage data={activeTelemetry} settings={settings} databaseConnected={databaseConnected} demoMode={demoMode} demoSnapshot={demoSnapshot} />;
    case "history": return <HistoryPage uid={uid} demoMode={demoMode} demoSnapshot={demoSnapshot} />;
    case "analytics": return <AnalyticsPage uid={uid} demoMode={demoMode} demoSnapshot={demoSnapshot} />;
    case "alerts": return <AlertsPage alerts={alerts} alertsLoading={alertsLoading} alertsError={alertsError} readAlertIds={readAlertIds} onMarkAlertRead={onMarkAlertRead} demoMode={demoMode} demoSnapshot={demoSnapshot} />;
    case "settings": return <SettingsPage settings={settings} settingsLoadStatus={settingsLoadStatus} onSave={onSave} saving={saving} canSave={canSave} demoMode={demoMode} demoRunning={demoRunning} onDemoModeChange={onDemoModeChange} onDemoReset={onDemoReset} />;
  }
}
