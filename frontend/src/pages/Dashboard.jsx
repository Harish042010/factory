import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useMachines } from "../context/MachineContext";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Activity, Thermometer, Zap, Gauge, AlertTriangle, CheckCircle, ArrowRight } from "lucide-react";
import "./Dashboard.css";

const Dashboard = () => {
  const { machinesList, histories, connected } = useMachines();
  const navigate = useNavigate();
  const [predictions, setPredictions] = useState({});
  const [selectedChartMachine, setSelectedChartMachine] = useState("M-04");

  const fetchPrediction = useCallback(async (machineId) => {
    try {
      const res = await fetch(`http://localhost:3001/api/ml/predict/${machineId}`);
      const data = await res.json();
      setPredictions((prev) => ({ ...prev, [machineId]: data }));
    } catch (err) {
      console.error(`Prediction failed for ${machineId}:`, err);
    }
  }, []);

  useEffect(() => {
    if (machinesList.length === 0) return;
    machinesList.forEach((m) => fetchPrediction(m.id));
    const interval = setInterval(() => {
      machinesList.forEach((m) => fetchPrediction(m.id));
    }, 15000);
    return () => clearInterval(interval);
  }, [machinesList, fetchPrediction]);

  const factoryHealth = machinesList.length > 0
    ? Math.round(machinesList.reduce((s, m) => s + m.health, 0) / machinesList.length)
    : 0;
  const machinesOnline = machinesList.filter((m) => m.status !== "OFFLINE").length;
  const machinesAtRisk = machinesList.filter((m) => m.failureRisk > 40).length;
  const totalPower = machinesList.reduce((s, m) => s + (m.power || 0), 0);

  const chartData = (histories[selectedChartMachine] || []).map((h, i) => ({
    time: i + 1,
    temp: h.temperature,
    vib: h.vibration,
    current: h.current,
    rpm: h.rpm,
  }));

  const getStatusColor = (status) => {
    switch (status) {
      case "HEALTHY": return "var(--accent-green)";
      case "WARNING": return "var(--accent-amber)";
      case "CRITICAL": return "var(--accent-red)";
      case "MAINTENANCE": return "var(--accent-blue)";
      default: return "var(--text-muted)";
    }
  };

  const getHealthColor = (health) => {
    if (health > 80) return "var(--accent-green)";
    if (health > 50) return "var(--accent-amber)";
    return "var(--accent-red)";
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Factory Dashboard</h1>
          <p className="dashboard-subtitle">Real-time factory overview across {machinesList.length} machines</p>
        </div>
        <div className="factory-health-badge" style={{ borderColor: getHealthColor(factoryHealth) }}>
          <span className="health-value">{factoryHealth}%</span>
          <span className="health-label">Factory Health</span>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card kpi-blue">
          <div className="kpi-icon"><Activity size={24} /></div>
          <div className="kpi-info">
            <span className="kpi-value">{factoryHealth}%</span>
            <span className="kpi-label">Factory Health</span>
          </div>
        </div>
        <div className="kpi-card kpi-green">
          <div className="kpi-icon"><CheckCircle size={24} /></div>
          <div className="kpi-info">
            <span className="kpi-value">{machinesOnline}/{machinesList.length}</span>
            <span className="kpi-label">Machines Online</span>
          </div>
        </div>
        <div className="kpi-card kpi-amber">
          <div className="kpi-icon"><AlertTriangle size={24} /></div>
          <div className="kpi-info">
            <span className="kpi-value">{machinesAtRisk}</span>
            <span className="kpi-label">At Risk</span>
          </div>
        </div>
        <div className="kpi-card kpi-purple">
          <div className="kpi-icon"><Zap size={24} /></div>
          <div className="kpi-info">
            <span className="kpi-value">{(totalPower / 1000).toFixed(1)} kW</span>
            <span className="kpi-label">Total Power</span>
          </div>
        </div>
      </div>

      <div className="machine-grid">
        {machinesList.map((m) => {
          const pred = predictions[m.id];
          return (
            <div key={m.id} className={`machine-card status-${m.status?.toLowerCase()}`} onClick={() => navigate(`/twin?machine=${m.id}`)}>
              <div className="machine-card-header">
                <div className="machine-card-icon" style={{ borderColor: getStatusColor(m.status) }}>
                  <Gauge size={20} />
                </div>
                <div className="machine-card-title">
                  <span className="machine-name">{m.name}</span>
                  <span className="machine-id">{m.id} &middot; {m.type}</span>
                </div>
                <span className="status-badge" style={{ background: getStatusColor(m.status) + "22", color: getStatusColor(m.status), border: `1px solid ${getStatusColor(m.status)}44` }}>
                  {m.status}
                </span>
              </div>

              <div className="machine-health-bar">
                <div className="health-bar-track">
                  <div className="health-bar-fill" style={{ width: `${m.health}%`, background: getHealthColor(m.health) }} />
                </div>
                <span className="health-text" style={{ color: getHealthColor(m.health) }}>{m.health.toFixed(1)}%</span>
              </div>

              <div className="machine-card-metrics">
                <div className="metric">
                  <Thermometer size={14} />
                  <span>{m.temperature?.toFixed(1)}°C</span>
                </div>
                <div className="metric">
                  <Activity size={14} />
                  <span>{m.vibration?.toFixed(2)} g</span>
                </div>
                <div className="metric">
                  <Zap size={14} />
                  <span>{m.power || 0} W</span>
                </div>
              </div>

              {pred && (
                <div className="machine-card-prediction">
                  <div className="pred-row">
                    <span className="pred-label">Failure Risk</span>
                    <span className="pred-value" style={{ color: pred.failureProbability > 60 ? "var(--accent-red)" : pred.failureProbability > 30 ? "var(--accent-amber)" : "var(--accent-green)" }}>
                      {pred.failureProbability?.toFixed(0)}%
                    </span>
                  </div>
                  <div className="pred-row">
                    <span className="pred-label">RUL</span>
                    <span className="pred-value">{pred.estimatedRUL}</span>
                  </div>
                  <div className="pred-row">
                    <span className="pred-label">Prediction</span>
                    <span className="pred-value pred-type">{pred.failureType}</span>
                  </div>
                </div>
              )}

              <div className="machine-card-footer">
                <span>View Digital Twin</span>
                <ArrowRight size={14} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="charts-section">
        <div className="chart-panel">
          <div className="chart-header">
            <h3>Trend Analysis</h3>
            <select value={selectedChartMachine} onChange={(e) => setSelectedChartMachine(e.target.value)} className="chart-machine-select">
              {machinesList.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div className="charts-row">
            <div className="chart-container">
              <h4>Temperature Trend</h4>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="time" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                  <YAxis tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
                  <Line type="monotone" dataKey="temp" stroke="#f59e0b" strokeWidth={2} dot={false} name="Temp °C" />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-container">
              <h4>Vibration Trend</h4>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="time" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                  <YAxis tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
                  <Line type="monotone" dataKey="vib" stroke="#3b82f6" strokeWidth={2} dot={false} name="Vibration g" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
