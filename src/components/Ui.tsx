import { useId, type ReactNode } from "react";
import { Droplets, Info, Radio, Waves } from "lucide-react";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand-mark" aria-label="AquaGuard AI">
      <div className="brand-icon"><Droplets size={20} strokeWidth={2.2} /></div>
      {!compact && (
        <div className="brand-wordmark">
          <strong>AquaGuard<span> AI</span></strong>
          <small>WATER INTELLIGENCE</small>
        </div>
      )}
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
  dot = false,
}: {
  children: ReactNode;
  tone?: "neutral" | "green" | "amber" | "red" | "blue";
  dot?: boolean;
}) {
  return <span className={`badge badge-${tone}`}>{dot && <i />}{children}</span>;
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={`card ${className}`}>{children}</section>;
}

export function CardHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card-heading">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="page-heading-action">{action}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  compact = false,
}: {
  title: string;
  description: string;
  compact?: boolean;
}) {
  return (
    <div className={`empty-state${compact ? " empty-state-compact" : ""}`}>
      <div className="empty-icon"><Waves size={21} /></div>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

export function MetricCard({
  label,
  value,
  unit,
  icon,
  detail,
  status,
}: {
  label: string;
  value: string;
  unit?: string;
  icon: ReactNode;
  detail?: string;
  status?: { label: string; tone: "neutral" | "green" | "amber" | "red" | "blue" };
}) {
  return (
    <Card className="metric-card">
      <div className="metric-top">
        <span className="metric-icon">{icon}</span>
        <span className="metric-label">{label}</span>
      </div>
      <div className="metric-value">{value}<small>{unit}</small></div>
      <div className="metric-foot">
        <p>{detail ?? "Waiting for connected sensor data"}</p>
        {status && <Badge tone={status.tone} dot>{status.label}</Badge>}
      </div>
    </Card>
  );
}

export function ConnectionNotice({
  connected,
  message,
}: {
  connected: boolean;
  message?: string;
}) {
  return (
    <div className={`connection-notice ${connected ? "is-connected" : ""}`} role="status">
      {connected ? <Radio size={16} /> : <Info size={16} />}
      <span>{message ?? (connected ? "Connected to Realtime Database" : "No live hardware data is available")}</span>
    </div>
  );
}

export function TankVisual({
  title,
  kind,
  level,
  distance,
  capacity,
  tankHeightCm,
  databaseConnected,
  demoMode = false,
}: {
  title: string;
  kind: "ground" | "rooftop";
  level: number | null;
  distance: number | null;
  capacity: number | null;
  tankHeightCm: number | null;
  databaseConnected: boolean;
  demoMode?: boolean;
}) {
  const tankId = useId().replace(/:/g, "");
  const safeLevel = level !== null && Number.isFinite(level) ? Math.min(100, Math.max(0, level)) : null;
  const status = safeLevel === null
    ? "NO READING"
    : safeLevel === 0 ? "EMPTY" : safeLevel <= 30 ? "LOW" : safeLevel < 80 ? "MEDIUM" : "FULL";
  const statusTone = status === "LOW" || status === "EMPTY" ? "amber" : status === "FULL" ? "green" : "neutral";
  const hasReading = safeLevel !== null || distance !== null;
  const sensorStatus = demoMode
    ? hasReading ? "Simulated data" : "No demo reading"
    : hasReading ? "Data received" : databaseConnected ? "Waiting for sensor data" : "Not connected";
  const waterDepth = tankHeightCm !== null && distance !== null && distance <= tankHeightCm
    ? tankHeightCm - distance
    : null;
  const waterTop = 257 - (safeLevel ?? 0) * 2.17;
  return (
    <Card className={`tank-card tank-card-${kind}${safeLevel === null ? " tank-card-unavailable" : ""}${demoMode ? " tank-card-demo" : ""}`}>
      <div className="tank-card-head">
        <div><h3>{title}</h3><span>Tank level</span></div>
        <Badge tone={statusTone} dot={safeLevel !== null}>{status}</Badge>
      </div>
      <div className="tank-content">
        <div className={`tank-visual-shell tank-visual-${kind}`}>
          <svg className="tank-vessel" viewBox="0 0 240 300" role="img" aria-label={`${title} ${demoMode ? "simulated " : ""}level ${safeLevel === null ? "unknown" : `${Math.round(safeLevel)}%`}`}>
            <defs>
              <linearGradient id={`${tankId}-shell`} x1="0" x2="1">
                <stop offset="0" stopColor="#92b5c2" />
                <stop offset=".13" stopColor="#eff8fa" />
                <stop offset=".5" stopColor="#dcecf0" />
                <stop offset=".88" stopColor="#f8fcfd" />
                <stop offset="1" stopColor="#91b5c2" />
              </linearGradient>
              <linearGradient id={`${tankId}-water`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#48d5ea" />
                <stop offset=".38" stopColor="#139dce" />
                <stop offset="1" stopColor="#08618f" />
              </linearGradient>
              <clipPath id={`${tankId}-cutaway`}>
                <path d="M37 67 C37 51 74 40 120 40 C166 40 203 51 203 67 L203 226 C203 243 166 257 120 257 C74 257 37 243 37 226 Z" />
              </clipPath>
            </defs>
            {kind === "rooftop" && (
              <g className="tank-stand" aria-hidden="true">
                <path d="M58 218 L47 287 M182 218 L193 287 M64 244 H176 M53 278 H187" />
                <path d="M40 289 H200" />
              </g>
            )}
            <path className="tank-body" d="M37 67 C37 51 74 40 120 40 C166 40 203 51 203 67 L203 226 C203 243 166 257 120 257 C74 257 37 243 37 226 Z" fill={`url(#${tankId}-shell)`} />
            <g clipPath={`url(#${tankId}-cutaway)`}>
              <rect className="tank-water-fill" x="30" y={waterTop} width="180" height={260 - waterTop} fill={`url(#${tankId}-water)`} />
              {safeLevel !== null && safeLevel > 0 && (
                <path className="tank-water-surface" d={`M29 ${waterTop} C57 ${waterTop - 5} 82 ${waterTop + 4} 111 ${waterTop} C141 ${waterTop - 5} 168 ${waterTop + 4} 211 ${waterTop} V${waterTop + 9} C173 ${waterTop + 13} 142 ${waterTop + 5} 111 ${waterTop + 9} C80 ${waterTop + 13} 55 ${waterTop + 5} 29 ${waterTop + 9} Z`} />
              )}
            </g>
            {kind === "ground" && (
              <g className="tank-ground-context" aria-hidden="true">
                <path d="M8 112 H232" />
                <path d="M10 120 H48 M190 120 H230 M12 129 H34 M205 129 H230" />
              </g>
            )}
            <ellipse className="tank-top-rim" cx="120" cy="67" rx="83" ry="27" />
            <path className="tank-bottom-rim" d="M37 226 C37 243 74 257 120 257 C166 257 203 243 203 226" />
            <path className="tank-highlight" d="M51 75 V218 M61 77 V212" />
            <path className="tank-rib" d="M45 113 H195 M43 159 H197 M41 205 H199" />
            <path className="tank-sight-line" d="M187 90 V225" />
            <path className="tank-mark-ticks" d="M180 98 H190 M183 129 H190 M180 160 H190 M183 191 H190 M180 222 H190" />
            <path className="tank-sensor-stem" d="M120 32 V49" />
            <rect className="tank-sensor-housing" x="105" y="12" width="30" height="22" rx="6" />
            <circle className="tank-sensor-lens" cx="120" cy="23" r="4" />
            <path className="tank-sonar" d="M108 38 Q120 48 132 38 M102 40 Q120 57 138 40" />
          </svg>
          <div className={`tank-level${safeLevel === null ? " tank-level-unavailable" : ""}`}>{safeLevel === null ? "—" : `${Math.round(safeLevel)}%`}</div>
        </div>
        <div className="tank-details">
          <div><span>Water depth</span><strong>{waterDepth === null ? "Not available" : `${waterDepth.toLocaleString()} cm`}</strong></div>
          <div><span>Sensor distance</span><strong>{distance === null ? "—" : `${distance.toLocaleString()} cm`}</strong></div>
          <div><span>{demoMode ? "Demo capacity" : "Tank capacity"}</span><strong>{capacity === null ? "Not set" : `${capacity.toLocaleString()} L`}</strong></div>
          <div className="tank-sensor-status"><span>Sensor status</span><strong>{sensorStatus}</strong></div>
        </div>
      </div>
      {safeLevel === null && <p className="tank-footnote">{demoMode ? "Start the presentation simulation to view illustrative tank readings." : "Waiting for sensor data. Values appear here only after a reading is received."}</p>}
    </Card>
  );
}

export function PumpVisual({ running }: { running: boolean }) {
  return (
    <svg className={`pump-illustration${running ? " is-running" : ""}`} viewBox="0 0 190 120" role="img" aria-label={`Water pump ${running ? "running" : "stopped"}`}>
      <path className="pump-pipework" d="M12 43 H47 M143 43 H178 V22 M18 43 V74 H50 M153 74 H178" />
      <path className="pump-base" d="M35 99 H158 M47 92 V104 M145 92 V104" />
      <rect className="pump-motor" x="39" y="48" width="67" height="36" rx="8" />
      <path className="pump-motor-ribs" d="M51 54 V78 M60 52 V80 M69 52 V80 M78 52 V80 M87 52 V80" />
      <path className="pump-motor-cap" d="M36 58 H29 V74 H39" />
      <path className="pump-volute" d="M105 42 C124 34 146 44 151 61 C157 80 144 94 127 92 C111 91 103 80 103 67 C103 58 106 49 105 42 Z" />
      <g className="pump-impeller">
        <circle cx="128" cy="66" r="17" />
        <path d="M128 50 C138 53 141 60 130 65 C123 68 122 60 128 50 Z M144 66 C141 76 134 79 129 68 C126 61 134 60 144 66 Z M128 82 C118 79 115 72 126 67 C133 64 134 72 128 82 Z M112 66 C115 56 122 53 127 64 C130 71 122 72 112 66 Z" />
      </g>
      <circle className="pump-bolt" cx="110" cy="48" r="2" />
      <circle className="pump-bolt" cx="145" cy="66" r="2" />
      <circle className="pump-bolt" cx="111" cy="83" r="2" />
      <path className="pump-outlet" d="M164 44 V21 H178" />
    </svg>
  );
}

export function Field({
  label,
  value,
  onChange,
  suffix,
  min = 0,
  max,
  step = 1,
  help,
}: {
  label: string;
  value: number | "";
  onChange: (value: number | "") => void;
  suffix: string;
  min?: number;
  max?: number;
  step?: number;
  help?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <div className="input-with-suffix">
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(event.target.value === "" ? "" : Number(event.target.value))}
        />
        <span>{suffix}</span>
      </div>
      {help && <small>{help}</small>}
    </label>
  );
}
