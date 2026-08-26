import React, { useState, useEffect } from 'react';
import { useMachines } from '../context/MachineContext';
import { ShieldCheck, AlertOctagon, AlertTriangle, ShieldAlert } from 'lucide-react';
import './WorkerSafety.css';

const WorkerSafety = () => {
  const { connected } = useMachines();
  const [safety, setSafety] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSafety = async () => {
      try {
        const res = await fetch('http://localhost:3001/api/safety');
        const data = await res.json();
        setSafety(data);
      } catch (err) {
        console.error("Failed to fetch safety data", err);
      } finally {
        setLoading(false);
      }
    };
    fetchSafety();
    const interval = setInterval(fetchSafety, 15000);
    return () => clearInterval(interval);
  }, []);

  if (loading || !safety) return <div className="loading-state">Loading safety module...</div>;

  const scoreColor =
    safety.score >= 80 ? 'var(--status-healthy)' :
    safety.score >= 50 ? 'var(--status-warning)' : 'var(--status-critical)';

  return (
    <div className="safety-page">
      <div className="page-header">
        <h1>Worker Safety Module</h1>
        <p className="subtitle">
          Real-time hazard detection and personnel tracking
          {connected && <span className="live-dot" />}
        </p>
      </div>

      <div className="safety-grid">
        <div className="glass-panel safety-score-card">
          <div className="safety-score-ring">
            <svg viewBox="0 0 120 120" className="score-svg">
              <circle cx="60" cy="60" r="52" className="score-ring-bg" />
              <circle
                cx="60" cy="60" r="52"
                className="score-ring-fill"
                style={{
                  stroke: scoreColor,
                  strokeDasharray: `${(safety.score / 100) * 326.7} 326.7`,
                }}
              />
            </svg>
            <div className="score-center">
              <span className="safety-score-value" style={{ color: scoreColor }}>
                {safety.score}
              </span>
              <span className="safety-max">/ 100</span>
            </div>
          </div>
          <div className="safety-score-footer">
            <ShieldCheck size={20} style={{ color: scoreColor }} />
            <span style={{ color: scoreColor }}>
              {safety.score >= 80 ? 'System Secure' :
               safety.score >= 50 ? 'Elevated Risk' : 'Critical Status'}
            </span>
          </div>
        </div>

        <div className="glass-panel active-alerts-card">
          <div className="card-header">
            <AlertOctagon size={20} className="text-critical" />
            <h2>Active Alerts</h2>
            {safety.activeAlerts.length > 0 && (
              <span className="alert-count-badge">{safety.activeAlerts.length}</span>
            )}
          </div>
          {safety.activeAlerts.length === 0 ? (
            <div className="no-alerts">
              <ShieldCheck size={32} />
              <p>No active safety alerts</p>
            </div>
          ) : (
            <div className="alert-list">
              {safety.activeAlerts.map(alert => (
                <div key={alert.id} className={`safety-alert ${alert.risk.toLowerCase()}`}>
                  <div className="alert-header">
                    <div className="alert-type-group">
                      <span className={`severity-dot ${alert.risk.toLowerCase()}`} />
                      <span className="alert-type">{alert.type}</span>
                    </div>
                    <span className="alert-time">{alert.time}</span>
                  </div>
                  <div className="alert-body">
                    <span className="alert-machine">{alert.machine}</span>
                    <p>{alert.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="glass-panel event-history">
        <div className="card-header">
          <h2>Event History</h2>
        </div>
        <table className="history-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Type</th>
              <th>Location / Machine</th>
              <th>Risk Level</th>
              <th>Time</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {safety.history.map(event => (
              <tr key={event.id}>
                <td className="td-id">{event.id}</td>
                <td>{event.type}</td>
                <td>{event.machine || event.area}</td>
                <td>
                  <span className={`risk-badge ${event.risk.toLowerCase()}`}>{event.risk}</span>
                </td>
                <td className="td-time">{event.time}</td>
                <td>
                  {event.resolved ? (
                    <span className="resolved-status"><ShieldCheck size={14} /> Resolved</span>
                  ) : (
                    <span className="active-status"><AlertTriangle size={14} /> Active</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default WorkerSafety;
