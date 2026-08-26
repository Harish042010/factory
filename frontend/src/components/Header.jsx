import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, User, LogOut, ChevronDown } from "lucide-react";
import { useMachines } from "../context/MachineContext";
import "./Header.css";

const SCENARIOS = ["NORMAL", "HIGH_LOAD", "BEARING_DEGRADATION", "COOLING_FAILURE", "OVERLOAD", "CRITICAL"];

const Header = () => {
  const { selectedMachine, changeScenario, scenarios, connected, alerts } = useMachines();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showUser, setShowUser] = useState(false);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  const notifRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    const stored = localStorage.getItem("factorymind_user");
    if (stored) setUser(JSON.parse(stored));
  }, []);

  useEffect(() => {
    const handleClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifs(false);
      if (userRef.current && !userRef.current.contains(e.target)) setShowUser(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("factorymind_user");
    navigate("/login");
  };

  const currentScenario = scenarios[selectedMachine] || "NORMAL";

  return (
    <header className="header">
      <div className="header-left">
        <div className="header-status">
          <span className={`live-indicator ${connected ? "connected" : "disconnected"}`} />
          <span>{connected ? "Live Telemetry" : "Reconnecting..."}</span>
        </div>
      </div>

      <div className="header-right">
        <div className="scenario-controller">
          <label>M-04 Condition:</label>
          <select
            value={currentScenario}
            onChange={(e) => changeScenario("M-04", e.target.value)}
            className="scenario-select"
          >
            {SCENARIOS.map((sc) => (
              <option key={sc} value={sc}>{sc.replace(/_/g, " ")}</option>
            ))}
          </select>
        </div>

        <div className="header-actions">
          <div className="header-notif-wrap" ref={notifRef}>
            <button className="icon-btn" onClick={() => setShowNotifs(!showNotifs)}>
              <Bell size={20} />
              {alerts.length > 0 && <span className="notif-badge">{alerts.length}</span>}
            </button>
            {showNotifs && (
              <div className="notif-dropdown">
                <div className="notif-header">Notifications</div>
                {alerts.length === 0 ? (
                  <div className="notif-empty">No new notifications</div>
                ) : (
                  alerts.slice(0, 8).map((a) => (
                    <div key={a.id} className={`notif-item notif-${a.data?.severity?.toLowerCase() || "info"}`}>
                      <strong>{a.data?.title || "Alert"}</strong>
                      <span>{a.data?.description || ""}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="header-user-wrap" ref={userRef}>
            <button className="icon-btn user-btn" onClick={() => setShowUser(!showUser)}>
              <User size={20} />
              <span className="user-name">{user?.name || "User"}</span>
              <ChevronDown size={14} />
            </button>
            {showUser && (
              <div className="user-dropdown">
                <div className="user-info">
                  <strong>{user?.name || "Demo User"}</strong>
                  <span>{user?.role?.replace(/_/g, " ") || "Factory Manager"}</span>
                </div>
                <button className="logout-btn" onClick={handleLogout}>
                  <LogOut size={16} /> Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
