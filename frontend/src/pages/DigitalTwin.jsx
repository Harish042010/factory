import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useMachines } from "../context/MachineContext";
import {
  Activity,
  Thermometer,
  AlertTriangle,
  CheckCircle,
  Settings,
  Zap,
  Gauge,
  Droplets,
  Volume2,
  Brain,
  TrendingUp,
  Clock,
  Shield,
  Play,
  ChevronDown,
  X,
} from "lucide-react";
import "./DigitalTwin.css";

const MACHINE_IDS = ["M-01", "M-02", "M-03", "M-04", "M-05", "M-06"];
const MACHINE_NAMES = {
  "M-01": "CNC Lathe Alpha",
  "M-02": "Milling Station Beta",
  "M-03": "Robotic Arm Gamma",
  "M-04": "Press Machine Delta",
  "M-05": "Conveyor System Epsilon",
  "M-06": "Assembly Unit Zeta",
};

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "live", label: "Live Data" },
  { id: "ai", label: "AI Prediction" },
  { id: "history", label: "Maintenance History" },
];

function getHealthState(health) {
  if (health > 80) return "healthy";
  if (health > 40) return "warning";
  return "critical";
}

function formatScenario(s) {
  if (!s) return "N/A";
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function StatusBadge({ state }) {
  const labels = { healthy: "HEALTHY", warning: "WARNING", critical: "CRITICAL" };
  const Icon = state === "healthy" ? CheckCircle : AlertTriangle;
  return (
    <div className={`twin-status-badge twin-badge-${state}`}>
      <Icon size={14} />
      <span>{labels[state]}</span>
    </div>
  );
}

function TelemetryItem({ icon: Icon, label, value, unit, state }) {
  return (
    <div className="tel-item">
      <div className={`tel-icon-wrap tel-icon-${state}`}>
        <Icon size={16} />
      </div>
      <span className="tel-label">{label}</span>
      <span className={`tel-value tel-value-${state}`}>
        {value}
        <span className="tel-unit">{unit}</span>
      </span>
    </div>
  );
}

function AIResultCard({ result }) {
  if (!result) return null;

  return (
    <div className="ai-results">
      <div className="ai-results-grid">
        <div className="ai-metric-card">
          <span className="ai-metric-label">Health Score</span>
          <span className={`ai-metric-value ai-score-${getHealthState(result.health_score)}`}>
            {result.health_score}%
          </span>
        </div>
        <div className="ai-metric-card">
          <span className="ai-metric-label">Failure Probability</span>
          <span
            className={`ai-metric-value ${
              result.failure_probability > 50 ? "ai-critical" : result.failure_probability > 20 ? "ai-warning" : "ai-healthy"
            }`}
          >
            {result.failure_probability}%
          </span>
        </div>
        <div className="ai-metric-card">
          <span className="ai-metric-label">Failure Type</span>
          <span className="ai-metric-value ai-type">{result.failure_type || "None Detected"}</span>
        </div>
        <div className="ai-metric-card">
          <span className="ai-metric-label">Remaining Useful Life</span>
          <span className="ai-metric-value ai-rul">{result.rul_hours ?? "N/A"}h</span>
        </div>
      </div>

      {result.root_causes && result.root_causes.length > 0 && (
        <div className="ai-section">
          <h4><AlertTriangle size={14} /> Root Causes</h4>
          <ul className="ai-list">
            {result.root_causes.map((cause, i) => (
              <li key={i}>{cause}</li>
            ))}
          </ul>
        </div>
      )}

      {result.explanation && (
        <div className="ai-section">
          <h4><Brain size={14} /> Explanation</h4>
          <p className="ai-text">{result.explanation}</p>
        </div>
      )}

      {result.recommendation && (
        <div className="ai-section ai-recommendation">
          <h4><Shield size={14} /> Recommendation</h4>
          <p className="ai-text">{result.recommendation}</p>
        </div>
      )}
    </div>
  );
}

function MaintenanceHistoryTab({ history }) {
  if (!history || history.length === 0) {
    return (
      <div className="maintenance-empty">
        <Clock size={40} />
        <p>No maintenance records found for this machine.</p>
      </div>
    );
  }

  return (
    <div className="maintenance-timeline">
      {history.map((entry, i) => (
        <div key={i} className="maintenance-entry">
          <div className="maintenance-dot" />
          <div className="maintenance-content">
            <div className="maintenance-header">
              <span className="maintenance-type">{entry.type || "Maintenance"}</span>
              <span className="maintenance-date">{entry.date || "Unknown date"}</span>
            </div>
            <p className="maintenance-desc">{entry.description || "No description"}</p>
            {entry.technician && (
              <span className="maintenance-tech">Technician: {entry.technician}</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function DigitalTwin() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { machines, scenarios, getMachineHistory, machinesList } = useMachines();

  const urlMachine = searchParams.get("machine");
  const [selectedId, setSelectedId] = useState(urlMachine && MACHINE_IDS.includes(urlMachine) ? urlMachine : "M-04");
  const [activeTab, setActiveTab] = useState("overview");
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const machine = machines[selectedId] || null;
  const scenario = scenarios[selectedId] || "NORMAL_OPERATION";
  const history = getMachineHistory(selectedId);

  useEffect(() => {
    if (urlMachine && MACHINE_IDS.includes(urlMachine)) {
      setSelectedId(urlMachine);
    }
  }, [urlMachine]);

  const selectMachine = useCallback(
    (id) => {
      setSelectedId(id);
      setSearchParams({ machine: id });
      setAiResult(null);
      setAiError(null);
      setDropdownOpen(false);
    },
    [setSearchParams]
  );

  const runAIAnalysis = useCallback(async () => {
    setAiLoading(true);
    setAiError(null);
    setAiResult(null);
    try {
      const res = await fetch(`http://localhost:3001/api/ml/predict/${selectedId}`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(`Server responded with ${res.status}`);
      const data = await res.json();
      setAiResult(data);
    } catch (err) {
      setAiError(err.message || "Failed to run AI analysis");
    } finally {
      setAiLoading(false);
    }
  }, [selectedId]);

  const current = machine?.current || null;
  const health = current?.health ?? 0;
  const healthState = getHealthState(health);

  const defaultTelemetry = useMemo(
    () => ({
      temperature: 0,
      vibration: 0,
      rpm: 0,
      current: 0,
      voltage: 0,
      humidity: 0,
      noise: 0,
    }),
    []
  );
  const t = current || defaultTelemetry;

  if (!machine) {
    return (
      <div className="digital-twin-page">
        <div className="twin-loading">
          <div className="twin-loading-spinner" />
          <p>Connecting to machine network...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="digital-twin-page">
      <div className="twin-header">
        <div className="twin-header-top">
          <div>
            <h1>Digital Twin</h1>
            <p className="twin-subtitle">Live virtual representation</p>
          </div>

          <div className="twin-machine-selector">
            <button
              className="selector-trigger"
              onClick={() => setDropdownOpen(!dropdownOpen)}
            >
              <span className="selector-id">{selectedId}</span>
              <span className="selector-name">{MACHINE_NAMES[selectedId]}</span>
              <ChevronDown size={16} className={`selector-arrow ${dropdownOpen ? "open" : ""}`} />
            </button>
            {dropdownOpen && (
              <div className="selector-dropdown">
                {MACHINE_IDS.map((id) => (
                  <button
                    key={id}
                    className={`selector-option ${id === selectedId ? "active" : ""}`}
                    onClick={() => selectMachine(id)}
                  >
                    <span className="option-id">{id}</span>
                    <span className="option-name">{MACHINE_NAMES[id]}</span>
                    {machines[id] && (
                      <span className={`option-dot dot-${getHealthState(machines[id].current?.health ?? 80)}`} />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="twin-tabs">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              className={`twin-tab ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "overview" && (
        <div className="twin-container">
          <div className="glass-panel twin-visualizer">
            <StatusBadge state={healthState} />

            <div className={`machine-model twin-${healthState}`}>
              <div className="machine-base">
                <div className="machine-core">
                  <div className="rotor-assembly">
                    <div className="rotor-blade" />
                    <div className="rotor-blade" />
                    <div className="rotor-blade" />
                    <div className="rotor-blade" />
                    <div className="rotor-center" />
                  </div>
                </div>
                <div className="machine-casing" />
              </div>

              <div className="hologram-rings">
                <div className="ring ring-1" />
                <div className="ring ring-2" />
                <div className="ring ring-3" />
              </div>

              {t.temperature > 40 && <div className="heat-overlay" />}
            </div>

            <div className="visualizer-label">
              <span className="vis-machine-id">{selectedId}</span>
              <span className="vis-machine-name">{MACHINE_NAMES[selectedId]}</span>
            </div>
          </div>

          <div className="twin-sidebar">
            <div className="glass-panel twin-card twin-health-card">
              <div className="health-header">
                <span className="health-label">Overall Health</span>
                <span className={`health-value health-${healthState}`}>{health}%</span>
              </div>
              <div className="health-bar-track">
                <div
                  className={`health-bar-fill health-bar-${healthState}`}
                  style={{ width: `${health}%` }}
                />
              </div>
              <div className="health-meta">
                <span className={`status-pill status-${healthState}`}>
                  {healthState === "healthy" && <CheckCircle size={12} />}
                  {healthState === "warning" && <AlertTriangle size={12} />}
                  {healthState === "critical" && <AlertTriangle size={12} />}
                  {formatScenario(scenario)}
                </span>
              </div>
            </div>

            <div className="glass-panel twin-card">
              <h3>Live Telemetry</h3>
              <div className="telemetry-list">
                <TelemetryItem icon={Thermometer} label="Temperature" value={t.temperature} unit=" °C" state={healthState} />
                <TelemetryItem icon={Activity} label="Vibration" value={t.vibration} unit=" g" state={healthState} />
                <TelemetryItem icon={Zap} label="Current" value={t.current} unit=" A" state={healthState} />
                <TelemetryItem icon={Zap} label="Voltage" value={t.voltage} unit=" V" state={healthState} />
                <TelemetryItem icon={Gauge} label="RPM" value={t.rpm} unit="" state={healthState} />
                <TelemetryItem icon={Droplets} label="Humidity" value={t.humidity} unit=" %" state={healthState} />
                <TelemetryItem icon={Volume2} label="Noise" value={t.noise} unit=" dB" state={healthState} />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "live" && (
        <div className="twin-live-grid">
          <div className="glass-panel twin-live-visual">
            <StatusBadge state={healthState} />
            <div className={`machine-model twin-${healthState}`}>
              <div className="machine-base">
                <div className="machine-core">
                  <div className="rotor-assembly">
                    <div className="rotor-blade" />
                    <div className="rotor-blade" />
                    <div className="rotor-blade" />
                    <div className="rotor-blade" />
                    <div className="rotor-center" />
                  </div>
                </div>
                <div className="machine-casing" />
              </div>
              <div className="hologram-rings">
                <div className="ring ring-1" />
                <div className="ring ring-2" />
                <div className="ring ring-3" />
              </div>
              {t.temperature > 40 && <div className="heat-overlay" />}
            </div>
          </div>

          <div className="twin-live-data">
            <div className="glass-panel twin-card">
              <h3>Telemetry Readings</h3>
              <div className="telemetry-grid">
                {[
                  { icon: Thermometer, label: "Temperature", value: t.temperature, unit: " °C", max: 80 },
                  { icon: Activity, label: "Vibration", value: t.vibration, unit: " g", max: 10 },
                  { icon: Zap, label: "Current", value: t.current, unit: " A", max: 50 },
                  { icon: Zap, label: "Voltage", value: t.voltage, unit: " V", max: 400 },
                  { icon: Gauge, label: "RPM", value: t.rpm, unit: "", max: 5000 },
                  { icon: Droplets, label: "Humidity", value: t.humidity, unit: " %", max: 100 },
                  { icon: Volume2, label: "Noise", value: t.noise, unit: " dB", max: 120 },
                ].map(({ icon: Ic, label, value, unit, max }) => {
                  const pct = Math.min((value / max) * 100, 100);
                  const valState = pct > 80 ? "critical" : pct > 50 ? "warning" : "healthy";
                  return (
                    <div key={label} className="live-metric-card">
                      <div className="live-metric-header">
                        <Ic size={16} className={`live-metric-icon live-icon-${valState}`} />
                        <span className="live-metric-label">{label}</span>
                        <span className={`live-metric-val live-val-${valState}`}>
                          {value}{unit}
                        </span>
                      </div>
                      <div className="live-bar-track">
                        <div className={`live-bar-fill live-bar-${valState}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "ai" && (
        <div className="twin-ai-panel">
          <div className="glass-panel twin-card ai-control-card">
            <div className="ai-control-header">
              <Brain size={24} className="ai-brain-icon" />
              <div>
                <h3>AI Predictive Analysis</h3>
                <p className="ai-sub">Machine Learning model for failure prediction & diagnostics</p>
              </div>
            </div>

            <button
              className={`ai-run-btn ${aiLoading ? "loading" : ""}`}
              onClick={runAIAnalysis}
              disabled={aiLoading}
            >
              {aiLoading ? (
                <>
                  <div className="btn-spinner" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Play size={16} />
                  Run AI Analysis
                </>
              )}
            </button>

            {aiError && (
              <div className="ai-error">
                <AlertTriangle size={16} />
                <span>{aiError}</span>
                <button onClick={() => setAiError(null)}><X size={14} /></button>
              </div>
            )}

            {aiResult && <AIResultCard result={aiResult} />}
          </div>
        </div>
      )}

      {activeTab === "history" && (
        <div className="twin-history-panel">
          <div className="glass-panel twin-card">
            <h3>Maintenance History — {selectedId}</h3>
            <MaintenanceHistoryTab history={history} />
          </div>
        </div>
      )}
    </div>
  );
}
