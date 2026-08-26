import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { MachineProvider } from "./context/MachineContext";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Machines from "./pages/Machines";
import Copilot from "./pages/Copilot";
import DigitalTwin from "./pages/DigitalTwin";
import PredictiveMaintenance from "./pages/PredictiveMaintenance";
import MaintenanceScheduler from "./pages/MaintenanceScheduler";
import Reports from "./pages/Reports";
import WorkerSafety from "./pages/WorkerSafety";
import EnergySustainability from "./pages/EnergySustainability";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import "./index.css";

function ProtectedRoute({ children }) {
  const user = localStorage.getItem("factorymind_user");
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AppLayout() {
  return (
    <MachineProvider>
      <div className="app-container">
        <Sidebar />
        <main className="main-content">
          <Header />
          <div className="page-content">
            <Routes>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/machines" element={<Machines />} />
              <Route path="/predictive" element={<PredictiveMaintenance />} />
              <Route path="/twin" element={<DigitalTwin />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/maintenance" element={<MaintenanceScheduler />} />
              <Route path="/safety" element={<WorkerSafety />} />
              <Route path="/energy" element={<EnergySustainability />} />
              <Route path="/copilot" element={<Copilot />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </MachineProvider>
  );
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
