import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import machineWS from "../services/websocket";

const MachineContext = createContext(null);

export function MachineProvider({ children }) {
  const [machines, setMachines] = useState({});
  const [histories, setHistories] = useState({});
  const [scenarios, setScenarios] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [connected, setConnected] = useState(false);
  const [selectedMachine, setSelectedMachine] = useState("M-04");

  useEffect(() => {
    machineWS.connect();

    const unsubInit = machineWS.on("init", (data) => {
      setMachines(data.machines);
      setHistories(data.histories);
      setScenarios(data.scenarios);
      setConnected(true);
    });

    const unsubTel = machineWS.on("telemetry", (data) => {
      setMachines(data.machines);
      setHistories(data.histories);
      setScenarios(data.scenarios);
    });

    const unsubNotif = machineWS.on("notification", (data) => {
      setAlerts((prev) => [data, ...prev].slice(0, 20));
    });

    const unsubConn = machineWS.on("connected", (val) => {
      setConnected(val);
    });

    return () => {
      unsubInit();
      unsubTel();
      unsubNotif();
      unsubConn();
      machineWS.disconnect();
    };
  }, []);

  const changeScenario = useCallback(async (machineId, scenario) => {
    try {
      await fetch(`http://localhost:3001/api/machines/${machineId}/scenario`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario }),
      });
    } catch (err) {
      console.error("Failed to change scenario:", err);
    }
  }, []);

  const getMachine = useCallback(
    (id) => machines[id] || null,
    [machines]
  );

  const getMachineHistory = useCallback(
    (id) => histories[id] || [],
    [histories]
  );

  const value = {
    machines,
    histories,
    scenarios,
    alerts,
    connected,
    selectedMachine,
    setSelectedMachine,
    changeScenario,
    getMachine,
    getMachineHistory,
    machinesList: Object.values(machines),
  };

  return <MachineContext.Provider value={value}>{children}</MachineContext.Provider>;
}

export function useMachines() {
  const ctx = useContext(MachineContext);
  if (!ctx) throw new Error("useMachines must be used within MachineProvider");
  return ctx;
}
