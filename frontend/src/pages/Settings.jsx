import React, { useState, useEffect } from "react";
import {
  BrainCircuit,
  Bell,
  PlayCircle,
  MonitorCog,
  Save,
  CheckCircle2,
  User,
} from "lucide-react";
import "./Settings.css";

const DEFAULT_SETTINGS = {
  ai: {
    continuousLearning: true,
    anomalySensitivity: 85,
    llmEngine: "gemini-flash",
  },
  alerts: {
    critical: true,
    warning: true,
    info: false,
    maintenance: true,
  },
  simulation: {
    machineId: "",
    scenario: "normal-operation",
    speed: 1,
  },
  system: {
    factoryName: "ZenX Smart Factory",
    factoryLocation: "Pune, India",
  },
};

const TABS = [
  { key: "ai", label: "AI & ML Engine", icon: BrainCircuit },
  { key: "alerts", label: "Alert Routing", icon: Bell },
  { key: "simulation", label: "Simulation", icon: PlayCircle },
  { key: "system", label: "System", icon: MonitorCog },
];

const Settings = () => {
  const [activeTab, setActiveTab] = useState("ai");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const stored = localStorage.getItem("factorymind_settings");
    if (stored) {
      try {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(stored) });
      } catch {
        /* ignore */
      }
    }
    const u = localStorage.getItem("factorymind_user");
    if (u) {
      try {
        setUser(JSON.parse(u));
      } catch {
        /* ignore */
      }
    }
  }, []);

  const update = (section, key, value) => {
    setSettings((prev) => ({
      ...prev,
      [section]: { ...prev[section], [key]: value },
    }));
    setSaved(false);
  };

  const handleSave = () => {
    localStorage.setItem("factorymind_settings", JSON.stringify(settings));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="settings-page">
      <div className="page-header">
        <h1>Platform Settings</h1>
        <p className="subtitle">
          Configure AI models, alerts, simulation, and system preferences
        </p>
      </div>

      <div className="settings-layout">
        <div className="settings-nav">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              className={`settings-tab ${activeTab === key ? "active" : ""}`}
              onClick={() => setActiveTab(key)}
            >
              <Icon size={18} /> {label}
            </button>
          ))}
        </div>

        <div className="settings-content">
          {/* AI & ML Engine */}
          {activeTab === "ai" && (
            <div className="glass-panel settings-section">
              <div className="section-header">
                <h2>Machine Learning Configuration</h2>
                <p>
                  Adjust how FactoryMind AI processes telemetry and generates
                  predictions.
                </p>
              </div>

              <div className="setting-row">
                <div className="setting-info">
                  <h3>Continuous Learning</h3>
                  <p>
                    Allow the model to dynamically update baselines based on
                    operator feedback.
                  </p>
                </div>
                <div className="setting-control">
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.ai.continuousLearning}
                      onChange={(e) =>
                        update("ai", "continuousLearning", e.target.checked)
                      }
                    />
                    <span className="slider round"></span>
                  </label>
                </div>
              </div>

              <div className="setting-row">
                <div className="setting-info">
                  <h3>Anomaly Sensitivity Threshold</h3>
                  <p>
                    Lower values generate more alerts. Higher values reduce
                    noise.
                  </p>
                </div>
                <div className="setting-control threshold-control">
                  <input
                    type="range"
                    min="50"
                    max="99"
                    value={settings.ai.anomalySensitivity}
                    onChange={(e) =>
                      update("ai", "anomalySensitivity", +e.target.value)
                    }
                    className="range-slider"
                  />
                  <span className="threshold-val">
                    {settings.ai.anomalySensitivity}%
                  </span>
                </div>
              </div>

              <div className="setting-row">
                <div className="setting-info">
                  <h3>LLM Engine</h3>
                  <p>
                    The core reasoning engine used for root cause analysis.
                  </p>
                </div>
                <div className="setting-control">
                  <select
                    className="form-select"
                    value={settings.ai.llmEngine}
                    onChange={(e) =>
                      update("ai", "llmEngine", e.target.value)
                    }
                  >
                    <option value="gemini-flash">
                      Gemini 3.6 Flash (Fast)
                    </option>
                    <option value="gemini-pro">
                      Gemini 3.6 Pro (Deep Reasoning)
                    </option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Alert Routing */}
          {activeTab === "alerts" && (
            <div className="glass-panel settings-section">
              <div className="section-header">
                <h2>Alert Routing</h2>
                <p>Toggle notifications by severity level.</p>
              </div>

              {[
                {
                  key: "critical",
                  title: "Critical Alerts",
                  desc: "SMS and Push for CRITICAL machine states.",
                },
                {
                  key: "warning",
                  title: "Warning Alerts",
                  desc: "Push notifications for WARNING level events.",
                },
                {
                  key: "info",
                  title: "Informational Alerts",
                  desc: "Low-priority informational messages.",
                },
                {
                  key: "maintenance",
                  title: "Maintenance Reminders",
                  desc: "Scheduled maintenance and part replacement alerts.",
                },
              ].map(({ key, title, desc }) => (
                <div className="setting-row" key={key}>
                  <div className="setting-info">
                    <h3>{title}</h3>
                    <p>{desc}</p>
                  </div>
                  <div className="setting-control">
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={settings.alerts[key]}
                        onChange={(e) =>
                          update("alerts", key, e.target.checked)
                        }
                      />
                      <span className="slider round"></span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Simulation */}
          {activeTab === "simulation" && (
            <div className="glass-panel settings-section">
              <div className="section-header">
                <h2>Simulation Controls</h2>
                <p>Configure default simulation parameters.</p>
              </div>

              <div className="setting-row">
                <div className="setting-info">
                  <h3>Target Machine</h3>
                  <p>Select which machine the simulation targets.</p>
                </div>
                <div className="setting-control">
                  <select
                    className="form-select"
                    value={settings.simulation.machineId}
                    onChange={(e) =>
                      update("simulation", "machineId", e.target.value)
                    }
                  >
                    <option value="">All Machines</option>
                    <option value="cnc-01">CNC Mill 01</option>
                    <option value="cnc-02">CNC Mill 02</option>
                    <option value="lathe-01">Lathe 01</option>
                    <option value="press-01">Hydraulic Press 01</option>
                    <option value="conveyor-01">Conveyor Belt 01</option>
                    <option value="robot-01">Robotic Arm 01</option>
                  </select>
                </div>
              </div>

              <div className="setting-row">
                <div className="setting-info">
                  <h3>Default Scenario</h3>
                  <p>Preset fault scenario for simulation runs.</p>
                </div>
                <div className="setting-control">
                  <select
                    className="form-select"
                    value={settings.simulation.scenario}
                    onChange={(e) =>
                      update("simulation", "scenario", e.target.value)
                    }
                  >
                    <option value="normal-operation">Normal Operation</option>
                    <option value="overheating">Overheating</option>
                    <option value="vibration-spike">Vibration Spike</option>
                    <option value="power-surge">Power Surge</option>
                    <option value="tool-wear">Tool Wear</option>
                  </select>
                </div>
              </div>

              <div className="setting-row">
                <div className="setting-info">
                  <h3>Simulation Speed</h3>
                  <p>Multiplier for simulation time progression.</p>
                </div>
                <div className="setting-control threshold-control">
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={settings.simulation.speed}
                    onChange={(e) =>
                      update("simulation", "speed", +e.target.value)
                    }
                    className="range-slider"
                  />
                  <span className="threshold-val">
                    {settings.simulation.speed}x
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* System */}
          {activeTab === "system" && (
            <>
              <div className="glass-panel settings-section">
                <div className="section-header">
                  <h2>Factory Information</h2>
                  <p>Basic details about your facility.</p>
                </div>

                <div className="setting-row">
                  <div className="setting-info">
                    <h3>Factory Name</h3>
                  </div>
                  <div className="setting-control">
                    <input
                      type="text"
                      className="form-input"
                      value={settings.system.factoryName}
                      onChange={(e) =>
                        update("system", "factoryName", e.target.value)
                      }
                    />
                  </div>
                </div>

                <div className="setting-row">
                  <div className="setting-info">
                    <h3>Location</h3>
                  </div>
                  <div className="setting-control">
                    <input
                      type="text"
                      className="form-input"
                      value={settings.system.factoryLocation}
                      onChange={(e) =>
                        update("system", "factoryLocation", e.target.value)
                      }
                    />
                  </div>
                </div>
              </div>

              {user && (
                <div className="glass-panel settings-section">
                  <div className="section-header">
                    <h2>
                      <User size={18} style={{ marginRight: 8 }} />
                      Logged In User
                    </h2>
                  </div>
                  <div className="setting-row">
                    <div className="setting-info">
                      <h3>{user.name || user.email || "User"}</h3>
                      <p>{user.email || "No email set"}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="glass-panel settings-section">
                <div className="section-header">
                  <h2>About</h2>
                </div>
                <div className="setting-row">
                  <div className="setting-info">
                    <h3>FactoryMind Platform</h3>
                    <p>Version 1.0.0 &mdash; Industrial AI Dashboard</p>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="settings-actions">
            <button className="save-btn" onClick={handleSave}>
              {saved ? (
                <>
                  <CheckCircle2 size={18} /> Saved!
                </>
              ) : (
                <>
                  <Save size={18} /> Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
