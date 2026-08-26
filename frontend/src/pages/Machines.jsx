import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMachines } from '../context/MachineContext';
import {
  Server,
  Activity,
  Thermometer,
  Gauge,
  AlertTriangle,
  ArrowRight,
  Cpu,
  Zap,
} from 'lucide-react';
import './Machines.css';

const FILTER_OPTIONS = [
  { key: 'ALL', label: 'All' },
  { key: 'HEALTHY', label: 'Healthy' },
  { key: 'WARNING', label: 'Warning' },
  { key: 'CRITICAL', label: 'Critical' },
];

const statusBorderClass = (status) => {
  switch (status) {
    case 'CRITICAL':
      return 'card-border-critical';
    case 'WARNING':
      return 'card-border-warning';
    default:
      return 'card-border-healthy';
  }
};

const healthBarClass = (score) => {
  if (score < 50) return 'critical';
  if (score < 80) return 'warning';
  return 'healthy';
};

const scenarioLabel = (machine) => {
  return machine.scenario || machine.currentScenario || 'Normal';
};

const Machines = () => {
  const { machines, loading } = useMachines();
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState('ALL');

  const counts = useMemo(() => {
    let total = machines.length;
    let online = 0;
    let critical = 0;
    machines.forEach((m) => {
      if (m.status !== 'OFFLINE') online++;
      if (m.status === 'CRITICAL') critical++;
    });
    return { total, online, critical };
  }, [machines]);

  const filtered = useMemo(() => {
    if (activeFilter === 'ALL') return machines;
    return machines.filter((m) => m.status === activeFilter);
  }, [machines, activeFilter]);

  const handleViewDetails = (machineId) => {
    navigate(`/twin?machine=${machineId}`);
  };

  if (loading) {
    return (
      <div className="machines-loading">
        <Cpu size={40} className="spin-icon" />
        <p>Loading machine fleet...</p>
      </div>
    );
  }

  return (
    <div className="machines-page">
      <div className="page-header">
        <h1 className="page-title">Machine Fleet</h1>
        <p className="page-subtitle">
          Real-time monitoring and diagnostics across all factory assets
        </p>
      </div>

      <div className="machines-toolbar glass-panel">
        <div className="toolbar-stats">
          <div className="stat-item">
            <Server size={16} className="stat-icon" />
            <span className="stat-label">Total</span>
            <span className="stat-value">{counts.total}</span>
          </div>
          <div className="stat-item stat-online">
            <Activity size={16} className="stat-icon" />
            <span className="stat-label">Online</span>
            <span className="stat-value">{counts.online}</span>
          </div>
          <div className="stat-item stat-critical">
            <AlertTriangle size={16} className="stat-icon" />
            <span className="stat-label">Critical</span>
            <span className="stat-value">{counts.critical}</span>
          </div>
        </div>

        <div className="toolbar-filters">
          {FILTER_OPTIONS.map((f) => (
            <button
              key={f.key}
              className={`filter-btn ${activeFilter === f.key ? 'active' : ''} filter-${f.key.toLowerCase()}`}
              onClick={() => setActiveFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="machines-empty glass-panel">
          <Server size={48} />
          <p>No machines match the selected filter.</p>
        </div>
      ) : (
        <div className="machines-grid">
          {filtered.map((machine) => (
            <div
              key={machine.id}
              className={`machine-card glass-panel ${statusBorderClass(machine.status)}`}
            >
              <div className="machine-card-header">
                <div className={`machine-icon ${statusBorderClass(machine.status)}`}>
                  <Server size={24} />
                </div>
                <span className={`status-badge status-${machine.status.toLowerCase()}`}>
                  {machine.status}
                </span>
              </div>

              <div className="machine-card-body">
                <div className="machine-id">{machine.id}</div>
                <h3 className="machine-name">{machine.name}</h3>
                <p className="machine-type">{machine.type}</p>

                <div className="health-section">
                  <div className="health-label">
                    <span>Health Score</span>
                    <span className="health-score">{machine.health}%</span>
                  </div>
                  <div className="health-track">
                    <div
                      className={`health-fill ${healthBarClass(machine.health)}`}
                      style={{ width: `${machine.health}%` }}
                    />
                  </div>
                </div>

                <div className="readouts">
                  <div className="readout">
                    <Thermometer size={14} className="readout-icon" />
                    <span className="readout-label">Temp</span>
                    <span className="readout-value">
                      {machine.temperature ?? machine.metrics?.temperature ?? '--'}°C
                    </span>
                  </div>
                  <div className="readout">
                    <Activity size={14} className="readout-icon" />
                    <span className="readout-label">Vibration</span>
                    <span className="readout-value">
                      {machine.vibration ?? machine.metrics?.vibration ?? '--'} mm/s
                    </span>
                  </div>
                  <div className="readout">
                    <Gauge size={14} className="readout-icon" />
                    <span className="readout-label">RPM</span>
                    <span className="readout-value">
                      {machine.rpm ?? machine.metrics?.rpm ?? '--'}
                    </span>
                  </div>
                </div>

                <div className="machine-scenario">
                  <Zap size={14} />
                  <span>Scenario: <strong>{scenarioLabel(machine)}</strong></span>
                </div>

                <div className="risk-row">
                  <span className="risk-label">Failure Risk</span>
                  <span className={`risk-value risk-${healthBarClass(machine.risk ?? 0)}`}>
                    {machine.risk ?? machine.failureRisk ?? 0}%
                  </span>
                </div>
              </div>

              <div className="machine-card-footer">
                <button
                  className="details-btn"
                  onClick={() => handleViewDetails(machine.id)}
                >
                  View Details <ArrowRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Machines;
