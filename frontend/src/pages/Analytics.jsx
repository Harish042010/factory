import React, { useState, useEffect, useCallback } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  Activity,
  Clock,
  ServerCrash,
  PieChart,
  Gauge,
  Zap,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { useMachines } from "../context/MachineContext";
import "./Analytics.css";

const Analytics = () => {
  const { machinesList } = useMachines();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await fetch("http://localhost:3001/api/analytics");
      const data = await res.json();
      setAnalytics(data);
      setLastRefresh(new Date());
    } catch (err) {
      console.error("Failed to fetch analytics", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 30000);
    return () => clearInterval(interval);
  }, [fetchAnalytics]);

  if (loading || !analytics) {
    return (
      <div className="loading-state">
        <div className="loading-spinner" />
        <p>Compiling analytics...</p>
      </div>
    );
  }

  const getOEEColor = (val) => {
    if (val >= 85) return "oee-excellent";
    if (val >= 65) return "oee-good";
    return "oee-poor";
  };

  const getBarColor = (val) => {
    if (val >= 85) return "#22c55e";
    if (val >= 65) return "#3b82f6";
    return "#ef4444";
  };

  const shiftTrends = analytics.shiftTrends || [];

  return (
    <div className="analytics-page">
      <div className="page-header">
        <div className="header-left">
          <h1>Production Analytics</h1>
          <p className="subtitle">
            Overall Equipment Effectiveness (OEE) and operational metrics
          </p>
        </div>
        <div className="header-right">
          <span className="last-refresh">
            <RefreshCw size={14} />
            Updated {lastRefresh.toLocaleTimeString()}
          </span>
        </div>
      </div>

      {/* OEE Master Card */}
      <div className="glass-panel oee-master-card">
        <div className="oee-header">
          <div className="oee-header-icon">
            <PieChart size={24} />
          </div>
          <div>
            <h2>OEE Overview</h2>
            <p className="oee-subtitle">Overall Equipment Effectiveness</p>
          </div>
        </div>
        <div className="oee-main">
          <div className="oee-score-wrapper">
            <div className={`oee-big-score ${getOEEColor(analytics.oee)}`}>
              {analytics.oee}
              <span className="percent">%</span>
            </div>
            <span className="oee-rating">
              {analytics.oee >= 85
                ? "Excellent"
                : analytics.oee >= 65
                  ? "Good"
                  : "Needs Improvement"}
            </span>
          </div>
          <div className="oee-breakdown">
            <div className="breakdown-item">
              <div className="breakdown-bar-track">
                <div
                  className="breakdown-bar-fill availability"
                  style={{ width: `${analytics.availability}%` }}
                />
              </div>
              <div className="breakdown-info">
                <span className="breakdown-label">Availability</span>
                <span className="breakdown-value">{analytics.availability}%</span>
              </div>
            </div>
            <div className="breakdown-item">
              <div className="breakdown-bar-track">
                <div
                  className="breakdown-bar-fill performance"
                  style={{ width: `${analytics.productivity}%` }}
                />
              </div>
              <div className="breakdown-info">
                <span className="breakdown-label">Performance</span>
                <span className="breakdown-value">{analytics.productivity}%</span>
              </div>
            </div>
            <div className="breakdown-item">
              <div className="breakdown-bar-track">
                <div
                  className="breakdown-bar-fill quality"
                  style={{ width: `${analytics.quality || 99}%` }}
                />
              </div>
              <div className="breakdown-info">
                <span className="breakdown-label">Quality</span>
                <span className="breakdown-value">{analytics.quality || 99}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="glass-panel kpi-card">
          <div className="kpi-icon utilization">
            <Gauge size={20} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Machine Utilization</span>
            <span className="kpi-value">
              {analytics.machineUtilization || analytics.utilization || 0}
              <span className="kpi-unit">%</span>
            </span>
          </div>
        </div>

        <div className="glass-panel kpi-card">
          <div className="kpi-icon availability">
            <Activity size={20} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Availability</span>
            <span className="kpi-value">
              {analytics.availability}
              <span className="kpi-unit">%</span>
            </span>
          </div>
        </div>

        <div className="glass-panel kpi-card">
          <div className="kpi-icon productivity">
            <Zap size={20} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Productivity</span>
            <span className="kpi-value">
              {analytics.productivity}
              <span className="kpi-unit">%</span>
            </span>
          </div>
        </div>

        <div className="glass-panel kpi-card">
          <div className="kpi-icon oee">
            <TrendingUp size={20} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">OEE</span>
            <span className="kpi-value">
              {analytics.oee}
              <span className="kpi-unit">%</span>
            </span>
          </div>
        </div>

        <div className="glass-panel kpi-card">
          <div className="kpi-icon downtime">
            <AlertTriangle size={20} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Downtime Today</span>
            <span className="kpi-value">
              {analytics.downtimeToday}
              <span className="kpi-unit">min</span>
            </span>
          </div>
        </div>

        <div className="glass-panel kpi-card">
          <div className="kpi-icon idle">
            <Clock size={20} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Idle Time</span>
            <span className="kpi-value">
              {analytics.idleTimeToday}
              <span className="kpi-unit">min</span>
            </span>
          </div>
        </div>
      </div>

      {/* OEE by Shift Chart */}
      <div className="glass-panel charts-panel">
        <div className="card-header">
          <div className="card-header-icon">
            <Activity size={20} />
          </div>
          <h2>OEE by Shift</h2>
        </div>
        <div className="chart-container-large">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={shiftTrends}
              margin={{ top: 20, right: 30, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.05)"
              />
              <XAxis
                dataKey="shift"
                stroke="rgba(255,255,255,0.2)"
                tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 13 }}
              />
              <YAxis
                domain={[0, 100]}
                stroke="rgba(255,255,255,0.2)"
                tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 13 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#1a1f2b",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: "8px",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                }}
                itemStyle={{ color: "#f1f5f9" }}
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
              />
              <Bar dataKey="oee" radius={[4, 4, 0, 0]} barSize={60}>
                {shiftTrends.map((entry, index) => (
                  <Cell key={index} fill={getBarColor(entry.oee)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Machine Comparison */}
      {machinesList.length > 0 && (
        <div className="glass-panel machine-comparison-panel">
          <div className="card-header">
            <div className="card-header-icon">
              <ServerCrash size={20} />
            </div>
            <h2>Machine Comparison</h2>
          </div>
          <div className="machine-comparison-grid">
            {machinesList.map((machine) => {
              const health = machine.health ?? 0;
              const util = machine.utilization ?? 0;
              return (
                <div key={machine.id} className="machine-comparison-row">
                  <div className="machine-comp-info">
                    <span className="machine-comp-name">
                      <span
                        className={`status-dot ${machine.status === "running" ? "dot-green" : machine.status === "warning" ? "dot-yellow" : "dot-red"}`}
                      />
                      {machine.id}
                    </span>
                    <span className="machine-comp-status">{machine.status}</span>
                  </div>
                  <div className="machine-comp-bars">
                    <div className="comp-bar-group">
                      <span className="comp-bar-label">Health</span>
                      <div className="comp-bar-track">
                        <div
                          className="comp-bar-fill health-bar"
                          style={{ width: `${health}%` }}
                        />
                      </div>
                      <span className="comp-bar-val">{health}%</span>
                    </div>
                    <div className="comp-bar-group">
                      <span className="comp-bar-label">Util.</span>
                      <div className="comp-bar-track">
                        <div
                          className="comp-bar-fill util-bar"
                          style={{ width: `${util}%` }}
                        />
                      </div>
                      <span className="comp-bar-val">{util}%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default Analytics;
