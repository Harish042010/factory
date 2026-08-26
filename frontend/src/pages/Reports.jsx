import React, { useState, useEffect } from "react";
import { useMachines } from "../context/MachineContext";
import {
  Activity,
  ShieldCheck,
  Wrench,
  Zap,
  Factory,
  Download,
  Loader2,
} from "lucide-react";
import "./Reports.css";

const Reports = () => {
  const { machines } = useMachines();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await fetch("http://localhost:3001/api/reports");
        const data = await res.json();
        setReport(data);
      } catch (err) {
        console.error("Failed to fetch reports", err);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const handleExport = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      factoryHealth: report?.factoryHealth,
      oee: report?.oee,
      safetyScore: report?.safetyScore,
      maintenanceReadiness: report?.maintenanceReadiness,
      energyConsumption: report?.energyConsumption,
      co2Estimate: report?.co2Estimate,
      machines: machines.map((m) => ({
        id: m.id,
        name: m.name,
        status: m.status,
        health: m.health,
        temperature: m.temperature,
        vibration: m.vibration,
        lastMaintenance: m.lastMaintenance,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `factory-report-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (loading || !report)
    return (
      <div className="loading-state">
        <Loader2 size={32} className="spin" />
        Generating reports...
      </div>
    );

  const ReportCard = ({ title, value, subtitle, icon: Icon, colorClass }) => (
    <div className="glass-panel report-card">
      <div className="report-header">
        <span className="report-title">{title}</span>
        <div className={`report-icon ${colorClass}`}>
          <Icon size={20} />
        </div>
      </div>
      <div className={`report-value ${colorClass}`}>{value}</div>
      <div className="report-subtitle">{subtitle}</div>
    </div>
  );

  const statusColor = (s) => {
    if (s === "healthy") return "text-healthy";
    if (s === "warning") return "text-warning";
    if (s === "critical") return "text-critical";
    return "text-muted";
  };

  return (
    <div className="reports-page">
      <div className="page-header">
        <h1>Factory Performance Reports</h1>
        <p className="subtitle">
          Overall equipment effectiveness and plant health summary
        </p>
      </div>

      <div className="reports-grid main-report">
        <div className="glass-panel main-health-card">
          <div className="health-icon-wrap">
            <Factory size={48} className="text-blue" />
          </div>
          <div className="main-health-info">
            <h2>Factory Digital Health</h2>
            <div className="main-health-score">
              <span className="score-val">{report.factoryHealth}</span>
              <span className="score-max">/ 100</span>
            </div>
            <p>
              Based on aggregated machine data, energy, and maintenance
              readiness.
            </p>
          </div>
        </div>
      </div>

      <h3 className="section-title mt-4">Key Performance Indicators</h3>
      <div className="reports-grid kpi-grid">
        <ReportCard
          title="Overall Equipment Effectiveness (OEE)"
          value={`${report.oee}%`}
          subtitle="Availability 91% | Performance 83% | Quality 99%"
          icon={Activity}
          colorClass="text-blue"
        />
        <ReportCard
          title="Worker Safety Score"
          value={`${report.safetyScore} / 100`}
          subtitle="0 incidents in the last 30 days"
          icon={ShieldCheck}
          colorClass="text-healthy"
        />
        <ReportCard
          title="Maintenance Readiness"
          value={`${report.maintenanceReadiness}%`}
          subtitle="Spare parts availability and schedule adherence"
          icon={Wrench}
          colorClass="text-warning"
        />
        <ReportCard
          title="Energy Consumption Today"
          value={report.energyConsumption}
          subtitle={`Estimated CO2: ${report.co2Estimate}`}
          icon={Zap}
          colorClass="text-critical"
        />
      </div>

      <h3 className="section-title mt-4">Machine Health Summary</h3>
      <div className="glass-panel machine-table-wrap">
        <table className="machine-table">
          <thead>
            <tr>
              <th>Machine</th>
              <th>Status</th>
              <th>Health</th>
              <th>Temp (C)</th>
              <th>Vibration</th>
              <th>Last Maintenance</th>
            </tr>
          </thead>
          <tbody>
            {machines.map((m) => (
              <tr key={m.id}>
                <td className="machine-name">{m.name}</td>
                <td>
                  <span className={`status-badge ${statusColor(m.status)}`}>
                    {m.status}
                  </span>
                </td>
                <td>{m.health}%</td>
                <td>{m.temperature}</td>
                <td>{m.vibration}</td>
                <td>{m.lastMaintenance || "N/A"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="report-actions">
        <button className="download-btn" onClick={handleExport}>
          <Download size={16} /> Export Data
        </button>
      </div>
    </div>
  );
};

export default Reports;
