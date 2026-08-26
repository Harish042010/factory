import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.css";

const ROLES = [
  { value: "ADMIN", label: "Administrator", desc: "Full system access" },
  { value: "FACTORY_MANAGER", label: "Factory Manager", desc: "Analytics & Reports" },
  { value: "MAINTENANCE_MANAGER", label: "Maintenance Manager", desc: "Maintenance & Inventory" },
  { value: "TECHNICIAN", label: "Technician", desc: "Machine repair & diagnosis" },
  { value: "OPERATOR", label: "Operator", desc: "Machine monitoring" },
];

export default function Login() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("FACTORY_MANAGER");
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    const user = {
      name: name || "Demo User",
      email: email || "demo@factorymind.ai",
      role,
      loginTime: new Date().toISOString(),
    };
    localStorage.setItem("factorymind_user", JSON.stringify(user));
    navigate("/dashboard");
  };

  return (
    <div className="login-container">
      <div className="login-backdrop" />
      <div className="login-card">
        <div className="login-brand">
          <div className="login-logo">FM</div>
          <h1>FactoryMind AI</h1>
          <p>Intelligent Industrial Platform</p>
        </div>

        <form onSubmit={handleLogin} className="login-form">
          <div className="login-field">
            <label>Name</label>
            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="login-field">
            <label>Email</label>
            <input
              type="email"
              placeholder="demo@factorymind.ai"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="login-field">
            <label>Role</label>
            <div className="role-grid">
              {ROLES.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  className={`role-card ${role === r.value ? "active" : ""}`}
                  onClick={() => setRole(r.value)}
                >
                  <span className="role-label">{r.label}</span>
                  <span className="role-desc">{r.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="login-btn">
            Sign In to FactoryMind
          </button>
        </form>

        <div className="login-footer">
          <span>Prototype Telemetry Mode</span>
          <span>No real hardware connected</span>
        </div>
      </div>
    </div>
  );
}
