import React, { useState, useEffect } from 'react';
import { useMachines } from '../context/MachineContext';
import { Zap, Leaf, TrendingDown, Lightbulb } from 'lucide-react';
import './EnergySustainability.css';

const EnergySustainability = () => {
  const { connected } = useMachines();
  const [energy, setEnergy] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEnergy = async () => {
      try {
        const res = await fetch('http://localhost:3001/api/energy');
        const data = await res.json();
        setEnergy(data);
      } catch (err) {
        console.error("Failed to fetch energy data", err);
      } finally {
        setLoading(false);
      }
    };
    fetchEnergy();
    const interval = setInterval(fetchEnergy, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading || !energy) return <div className="loading-state">Analyzing grid data...</div>;

  const co2Percent = Math.min((energy.co2Estimate / 25) * 100, 100);
  const co2Color =
    co2Percent < 50 ? 'var(--status-healthy)' :
    co2Percent < 80 ? 'var(--status-warning)' : 'var(--status-critical)';

  return (
    <div className="energy-page">
      <div className="page-header">
        <h1>Energy & Sustainability</h1>
        <p className="subtitle">
          Real-time power monitoring and AI optimization
          {connected && <span className="live-dot" />}
        </p>
      </div>

      <div className="energy-grid top-metrics">
        <div className="glass-panel e-card">
          <div className="e-card-icon zap-icon">
            <Zap size={24} />
          </div>
          <div className="e-card-content">
            <span className="e-card-title">Consumption Today</span>
            <span className="e-card-value">
              {energy.consumptionToday} <span className="e-unit">kWh</span>
            </span>
          </div>
        </div>

        <div className="glass-panel e-card">
          <div className="e-card-icon leaf-icon">
            <Leaf size={24} />
          </div>
          <div className="e-card-content">
            <span className="e-card-title">Green Score</span>
            <span className="e-card-value green">
              {energy.greenScore} <span className="e-unit">/ 100</span>
            </span>
          </div>
        </div>

        <div className="glass-panel e-card">
          <div className="e-card-icon warning-icon">
            <TrendingDown size={24} />
          </div>
          <div className="e-card-content">
            <span className="e-card-title">Power Wastage</span>
            <span className="e-card-value warn">
              {energy.powerWastage} <span className="e-unit">kWh</span>
            </span>
          </div>
        </div>
      </div>

      <div className="energy-grid main-sections">
        <div className="glass-panel ai-optimizer">
          <div className="card-header">
            <div className="optimizer-icon-wrap">
              <Lightbulb size={22} />
            </div>
            <h2>AI Energy Optimizer</h2>
          </div>
          <div className="optimizer-content">
            <div className="opt-recommendation">
              <h3>Recommendation</h3>
              <p>{energy.optimization.recommendation}</p>
            </div>
            <div className="opt-reason">
              <h3>Reasoning</h3>
              <p>{energy.optimization.reason}</p>
            </div>
            <div className="opt-savings">
              <h3>Estimated Savings</h3>
              <span className="savings-val">{energy.optimization.savings}</span>
            </div>
            <button className="apply-btn">Apply Optimization</button>
          </div>
        </div>

        <div className="glass-panel co2-tracker">
          <div className="co2-visual">
            <div className="co2-circle" style={{ borderColor: co2Color }}>
              <svg viewBox="0 0 120 120" className="co2-ring-svg">
                <circle cx="60" cy="60" r="52" className="co2-ring-bg" />
                <circle
                  cx="60" cy="60" r="52"
                  className="co2-ring-fill"
                  style={{
                    stroke: co2Color,
                    strokeDasharray: `${(co2Percent / 100) * 326.7} 326.7`,
                  }}
                />
              </svg>
              <div className="co2-center">
                <span className="co2-val" style={{ color: co2Color }}>
                  {energy.co2Estimate}
                </span>
                <span className="co2-unit">kg CO&#8322;</span>
              </div>
            </div>
          </div>
          <div className="co2-info">
            <h3>Carbon Footprint</h3>
            <p>Estimated emissions based on real-time grid mix and factory load.</p>
            <div className="progress-bar-container">
              <div className="progress-bar-label">
                <span>Daily Limit</span>
                <span>25 kg</span>
              </div>
              <div className="progress-bar-bg">
                <div
                  className="progress-bar-fill"
                  style={{ width: `${co2Percent}%`, background: co2Color }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnergySustainability;
