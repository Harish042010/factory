import React, { useState, useMemo } from "react";
import {
  AlertTriangle,
  Activity,
  Wrench,
  Brain,
  ChevronDown,
  ChevronUp,
  Shield,
  Clock,
  CalendarClock,
  Loader2,
  Zap,
} from "lucide-react";
import { useMachines } from "../context/MachineContext";
import "./PredictiveMaintenance.css";

const PredictiveMaintenance = () => {
  const { machinesList } = useMachines();
  const [analyses, setAnalyses] = useState({});
  const [loadingAnalysis, setLoadingAnalysis] = useState({});
  const [expandedId, setExpandedId] = useState(null);
  const [scheduling, setScheduling] = useState({});

  const ranked = useMemo(() => {
    return [...machinesList].sort((a, b) => (b.failureRisk || 0) - (a.failureRisk || 0));
  }, [machinesList]);

  const totalMachines = machinesList.length;
  const criticalCount = machinesList.filter((m) => m.health < 40).length;
  const warningCount = machinesList.filter((m) => m.health >= 40 && m.health < 70).length;
  const anomalyCount = machinesList.filter((m) => m.failureRisk > 60).length;

  const runAnalysis = async (machineId) => {
    setLoadingAnalysis((prev) => ({ ...prev, [machineId]: true }));
    try {
      const res = await fetch(`http://localhost:3001/api/ml/predict/${machineId}`, {
        method: "POST",
      });
      const data = await res.json();
      setAnalyses((prev) => ({ ...prev, [machineId]: data }));
      setExpandedId(machineId);
    } catch (err) {
      console.error("ML analysis failed:", err);
    } finally {
      setLoadingAnalysis((prev) => ({ ...prev, [machineId]: false }));
    }
  };

  const scheduleMaintenance = async (machine, analysis) => {
    setScheduling((prev) => ({ ...prev, [machine.id]: true }));
    try {
      await fetch("http://localhost:3001/api/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          machine: machine.id,
          task: analysis?.recommendation?.action || "AI Recommended Inspection",
          priority: analysis?.recommendation?.priority || "MEDIUM",
          time: analysis?.recommendation?.estimatedTime || "30 mins",
        }),
      });
    } catch (err) {
      console.error("Schedule failed:", err);
    } finally {
      setScheduling((prev) => ({ ...prev, [machine.id]: false }));
    }
  };

  const getHealthColor = (health) => {
    if (health < 40) return "var(--status-critical)";
    if (health < 70) return "var(--status-warning)";
    return "var(--accent-primary)";
  };

  const getHealthClass = (health) => {
    if (health < 40) return "health-critical";
    if (health < 70) return "health-warning";
    return "health-good";
  };

  const getStatusBadge = (machine) => {
    if (machine.health < 40) return { label: "CRITICAL", cls: "status-critical" };
    if (machine.health < 70) return { label: "WARNING", cls: "status-warning" };
    return { label: machine.status || "ONLINE", cls: "status-normal" };
  };

  return (
    <div className="predictive-page">
      <div className="page-header">
        <h1>Predictive Maintenance</h1>
        <p className="subtitle">AI-powered failure prediction and anomaly detection</p>
      </div>

      <div className="risk-overview">
        <div className="glass-panel summary-card card-total">
          <div className="summary-icon"><Activity size={22} /></div>
          <div className="summary-val">{totalMachines}</div>
          <div className="summary-label">Total Machines</div>
        </div>
        <div className="glass-panel summary-card card-critical">
          <div className="summary-icon"><AlertTriangle size={22} /></div>
          <div className="summary-val">{criticalCount}</div>
          <div className="summary-label">Critical Risk</div>
        </div>
        <div className="glass-panel summary-card card-warning">
          <div className="summary-icon"><Zap size={22} /></div>
          <div className="summary-val">{warningCount}</div>
          <div className="summary-label">Warning</div>
        </div>
        <div className="glass-panel summary-card card-anomaly">
          <div className="summary-icon"><Brain size={22} /></div>
          <div className="summary-val">{anomalyCount}</div>
          <div className="summary-label">Anomalies Detected</div>
        </div>
      </div>

      <div className="machine-list-container">
        <h3 className="section-title">
          <Shield size={20} />
          Failure Risk Ranking
        </h3>

        <div className="machine-cards">
          {ranked.map((machine) => {
            const analysis = analyses[machine.id];
            const isLoading = loadingAnalysis[machine.id];
            const isScheduling = scheduling[machine.id];
            const isExpanded = expandedId === machine.id;
            const badge = getStatusBadge(machine);
            const healthColor = getHealthColor(machine.health);

            return (
              <div
                key={machine.id}
                className={`glass-panel pm-machine-card ${getHealthClass(machine.health)} ${isExpanded ? "expanded" : ""}`}
              >
                <div className="pm-card-header" onClick={() => isExpanded ? setExpandedId(null) : null}>
                  <div className="pm-machine-info">
                    <span className="pm-machine-id">{machine.id}</span>
                    <h4>{machine.name}</h4>
                  </div>
                  <div className="pm-header-right">
                    <span className={`status-badge ${badge.cls}`}>{badge.label}</span>
                    {isExpanded && (
                      <button className="pm-collapse-btn" onClick={() => setExpandedId(null)}>
                        <ChevronUp size={18} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="pm-card-body">
                  <div className="pm-health-row">
                    <span className="pm-health-label">Health Score</span>
                    <span className="pm-health-value" style={{ color: healthColor }}>
                      {machine.health}%
                    </span>
                  </div>
                  <div className="pm-health-bar-track">
                    <div
                      className="pm-health-bar-fill"
                      style={{ width: `${machine.health}%`, backgroundColor: healthColor }}
                    />
                  </div>

                  {analysis && !isExpanded && (
                    <div className="pm-mini-preview">
                      <span className="pm-mini-item">
                        Risk: <strong>{analysis.failureProbability}%</strong>
                      </span>
                      <span className="pm-mini-item">
                        RUL: <strong>{analysis.estimatedRUL}</strong>
                      </span>
                    </div>
                  )}
                </div>

                <div className="pm-card-actions">
                  <button
                    className="pm-btn pm-btn-ai"
                    onClick={() => runAnalysis(machine.id)}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <><Loader2 size={16} className="spin" /> Analyzing...</>
                    ) : (
                      <><Brain size={16} /> Run AI Analysis</>
                    )}
                  </button>

                  {!isExpanded && analysis && (
                    <button className="pm-btn pm-btn-expand" onClick={() => setExpandedId(machine.id)}>
                      <ChevronDown size={16} /> Details
                    </button>
                  )}
                </div>

                {isExpanded && analysis && (
                  <div className="pm-analysis-panel">
                    <div className="pm-analysis-grid">
                      <div className="pm-analysis-stat">
                        <span className="pm-a-label">Failure Probability</span>
                        <span className={`pm-a-value prob-${analysis.failureProbability > 70 ? "high" : analysis.failureProbability > 40 ? "med" : "low"}`}>
                          {analysis.failureProbability}%
                        </span>
                      </div>
                      <div className="pm-analysis-stat">
                        <span className="pm-a-label">Predicted Failure</span>
                        <span className="pm-a-value">{analysis.failureType}</span>
                      </div>
                      <div className="pm-analysis-stat">
                        <span className="pm-a-label">Remaining Useful Life</span>
                        <span className="pm-a-value rul">
                          <Clock size={14} /> {analysis.estimatedRUL}
                        </span>
                      </div>
                      <div className="pm-analysis-stat">
                        <span className="pm-a-label">Model Version</span>
                        <span className="pm-a-value model">{analysis.modelVersion}</span>
                      </div>
                    </div>

                    {analysis.rootCauses && analysis.rootCauses.length > 0 && (
                      <div className="pm-root-causes">
                        <h5>Root Cause Breakdown</h5>
                        {analysis.rootCauses.map((rc, i) => (
                          <div key={i} className="pm-rc-item">
                            <div className="pm-rc-header">
                              <span className="pm-rc-name">{rc.cause}</span>
                              <span className="pm-rc-conf">{rc.confidence}%</span>
                            </div>
                            <div className="pm-rc-bar-track">
                              <div
                                className="pm-rc-bar-fill"
                                style={{ width: `${rc.confidence}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="pm-explanation">
                      <h5>AI Explanation</h5>
                      <p>{analysis.explanation}</p>
                    </div>

                    {analysis.recommendation && (
                      <div className="pm-recommendation">
                        <div className="pm-rec-header">
                          <Wrench size={16} />
                          <span className={`pm-priority-badge pri-${(analysis.recommendation.priority || "MEDIUM").toLowerCase()}`}>
                            {analysis.recommendation.priority}
                          </span>
                        </div>
                        <p className="pm-rec-action">{analysis.recommendation.action}</p>
                        <div className="pm-rec-meta">
                          <span><Clock size={14} /> Est. {analysis.recommendation.estimatedTime}</span>
                        </div>
                        <button
                          className="pm-btn pm-btn-schedule"
                          onClick={() => scheduleMaintenance(machine, analysis)}
                          disabled={isScheduling}
                        >
                          {isScheduling ? (
                            <><Loader2 size={16} className="spin" /> Scheduling...</>
                          ) : (
                            <><CalendarClock size={16} /> Schedule Maintenance</>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default PredictiveMaintenance;
