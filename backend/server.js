const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const { WebSocketServer } = require("ws");
const { GoogleGenAI } = require("@google/genai");
const { SimulationEngine, SCENARIOS } = require("./simulation/engine");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws/machines" });

let ai = null;
try {
  if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
} catch (e) {
  console.log("Gemini not configured:", e.message);
}

// --- Simulation ---
const sim = new SimulationEngine();

sim.onUpdate((data) => {
  const msg = JSON.stringify({ type: "telemetry", data });
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(msg);
    }
  }
});

wss.on("connection", (ws) => {
  console.log("WebSocket client connected");
  ws.send(JSON.stringify({ type: "init", data: sim.getAllData() }));
  ws.on("close", () => console.log("WebSocket client disconnected"));
});

// --- In-memory maintenance tasks ---
let maintenanceTasks = [
  { id: "T-101", machine: "M-04", task: "Inspect Bearing Assembly", priority: "HIGH", time: "45 mins", status: "PENDING", date: "Today" },
  { id: "T-102", machine: "M-02", task: "Lubricate Rails", priority: "MEDIUM", time: "20 mins", status: "PENDING", date: "Today" },
  { id: "T-103", machine: "M-01", task: "Filter Replacement", priority: "LOW", time: "15 mins", status: "UPCOMING", date: "Tomorrow" },
  { id: "T-104", machine: "M-05", task: "Vibration Check", priority: "MEDIUM", time: "30 mins", status: "UPCOMING", date: "In 3 Days" },
  { id: "T-099", machine: "M-03", task: "Hydraulic Fluid Top-up", priority: "LOW", time: "25 mins", status: "COMPLETED", date: "Yesterday" },
  { id: "T-098", machine: "M-06", task: "Belt Tension Check", priority: "LOW", time: "15 mins", status: "COMPLETED", date: "Yesterday" },
];

let taskCounter = 200;

// --- In-memory notifications ---
let notifications = [
  { id: "N-01", title: "System Started", severity: "INFO", machine: null, timestamp: Date.now(), description: "FactoryMind AI simulation started.", read: false },
];

let notifCounter = 10;

function addNotification(title, severity, machine, description) {
  notifCounter++;
  const n = { id: `N-${notifCounter}`, title, severity, machine, timestamp: Date.now(), description, read: false };
  notifications.unshift(n);
  if (notifications.length > 50) notifications.pop();
  broadcast({ type: "notification", data: n });
  return n;
}

function broadcast(msg) {
  const str = JSON.stringify(msg);
  for (const client of wss.clients) {
    if (client.readyState === 1) client.send(str);
  }
}

// --- REST API ---

// Machine endpoints
app.get("/api/machines", (req, res) => {
  res.json(sim.getMachinesList());
});

app.get("/api/machines/:id", (req, res) => {
  const data = sim.getMachineData(req.params.id);
  if (!data.machine) return res.status(404).json({ error: "Machine not found" });
  res.json(data);
});

app.get("/api/machines/:id/readings", (req, res) => {
  const data = sim.getMachineData(req.params.id);
  res.json(data.history);
});

app.post("/api/machines/:id/scenario", (req, res) => {
  const { scenario } = req.body;
  if (!SCENARIOS[scenario]) return res.status(400).json({ error: "Invalid scenario" });
  sim.setScenario(req.params.id, scenario);
  addNotification(
    `Scenario Changed: ${scenario}`,
    scenario === "NORMAL" ? "INFO" : "WARNING",
    req.params.id,
    `Machine ${req.params.id} scenario set to ${scenario}`
  );
  res.json({ success: true, scenario });
});

// Machine status (backward compat)
app.get("/api/machine/status", (req, res) => {
  const data = sim.getMachineData("M-04");
  res.json({ scenario: data.scenario, current: data.machine, history: data.history });
});

app.post("/api/machine/scenario", (req, res) => {
  const { scenario } = req.body;
  if (!SCENARIOS[scenario]) return res.status(400).json({ error: "Invalid scenario" });
  sim.setScenario("M-04", scenario);
  res.json({ success: true, scenario });
});

// Maintenance endpoints
app.get("/api/maintenance", (req, res) => {
  const dueToday = maintenanceTasks.filter((t) => t.status === "PENDING");
  const upcoming = maintenanceTasks.filter((t) => t.status === "UPCOMING");
  const completed = maintenanceTasks.filter((t) => t.status === "COMPLETED");
  res.json({ dueToday, upcoming, completed });
});

app.post("/api/maintenance", (req, res) => {
  taskCounter++;
  const task = {
    id: `T-${taskCounter}`,
    machine: req.body.machine || "M-04",
    task: req.body.task || "AI Recommended Maintenance",
    priority: req.body.priority || "MEDIUM",
    time: req.body.time || "30 mins",
    status: "PENDING",
    date: "Today",
  };
  maintenanceTasks.unshift(task);
  addNotification("Maintenance Scheduled", "WARNING", task.machine, `${task.task} scheduled for ${task.machine}`);
  res.json(task);
});

app.put("/api/maintenance/:id", (req, res) => {
  const task = maintenanceTasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found" });
  if (req.body.status) task.status = req.body.status;
  if (task.status === "COMPLETED") {
    task.completedDate = new Date().toISOString();
    sim.setScenario(task.machine, "NORMAL");
    addNotification("Maintenance Completed", "INFO", task.machine, `${task.task} completed for ${task.machine}`);
  }
  res.json(task);
});

// Safety data
app.get("/api/safety", (req, res) => {
  const allMachines = sim.getMachinesList();
  const activeAlerts = [];
  for (const m of allMachines) {
    if (m.temperature > 45) {
      activeAlerts.push({
        id: `SA-${m.id}-temp`,
        type: "High Temperature",
        machine: m.id,
        risk: m.temperature > 52 ? "CRITICAL" : "HIGH",
        time: "Active",
        message: `Temperature at ${m.temperature}°C`,
      });
    }
    if (m.vibration > 0.8) {
      activeAlerts.push({
        id: `SA-${m.id}-vib`,
        type: "High Vibration",
        machine: m.id,
        risk: m.vibration > 1.2 ? "CRITICAL" : "HIGH",
        time: "Active",
        message: `Vibration at ${m.vibration} g`,
      });
    }
    if (m.failureRisk > 70) {
      activeAlerts.push({
        id: `SA-${m.id}-risk`,
        type: "Machine at Risk",
        machine: m.id,
        risk: "CRITICAL",
        time: "Active",
        message: `Failure risk at ${m.failureRisk}%`,
      });
    }
  }
  res.json({
    score: Math.round(100 - activeAlerts.length * 5),
    activeAlerts,
    history: notifications.filter((n) => n.severity === "CRITICAL" || n.severity === "HIGH").slice(0, 10).map((n) => ({
      id: n.id,
      type: n.title,
      machine: n.machine,
      risk: n.severity,
      time: new Date(n.timestamp).toLocaleTimeString(),
      resolved: n.read,
    })),
  });
});

// Energy data
app.get("/api/energy", (req, res) => {
  const allMachines = sim.getMachinesList();
  const totalPower = allMachines.reduce((sum, m) => sum + (m.power || 0), 0);
  const consumption = (totalPower / 1000 * 2).toFixed(1);
  const co2 = (consumption * 0.43).toFixed(1);
  res.json({
    consumptionToday: parseFloat(consumption),
    co2Estimate: parseFloat(co2),
    greenScore: Math.max(60, Math.round(100 - totalPower / 500)),
    powerWastage: parseFloat((totalPower * 0.005).toFixed(1)),
    optimization: {
      recommendation: "Shift high-load machines to off-peak hours (6 PM - 6 AM).",
      savings: "₹480/day",
      reason: "Off-peak tariff rates and lower ambient cooling load reduce energy cost by ~15%.",
    },
  });
});

// Analytics data
app.get("/api/analytics", (req, res) => {
  const allMachines = sim.getMachinesList();
  const avgHealth = allMachines.reduce((s, m) => s + m.health, 0) / allMachines.length;
  const avgRisk = allMachines.reduce((s, m) => s + m.failureRisk, 0) / allMachines.length;
  res.json({
    utilization: Math.round(80 + Math.random() * 10),
    availability: Math.round(avgHealth),
    productivity: Math.round(75 + Math.random() * 12),
    oee: Math.round(avgHealth * 0.91 * 0.95 / 100 * 100),
    downtimeToday: (Math.random() * 2).toFixed(1) + " hrs",
    idleTimeToday: (Math.random() * 1.5).toFixed(1) + " hrs",
    shiftTrends: [
      { shift: "Morning", oee: 82 },
      { shift: "Afternoon", oee: 78 },
      { shift: "Night", oee: 76 },
    ],
    machineComparison: allMachines.map((m) => ({
      id: m.id,
      name: m.name,
      health: m.health,
      utilization: Math.round(75 + Math.random() * 20),
    })),
  });
});

// Reports data
app.get("/api/reports", (req, res) => {
  const allMachines = sim.getMachinesList();
  const avgHealth = allMachines.reduce((s, m) => s + m.health, 0) / allMachines.length;
  const totalPower = allMachines.reduce((s, m) => s + (m.power || 0), 0);
  res.json({
    factoryHealth: Math.round(avgHealth),
    oee: Math.round(avgHealth * 0.91 * 0.95 / 100 * 100),
    availability: Math.round(avgHealth),
    performance: Math.round(80 + Math.random() * 8),
    quality: 95 + Math.round(Math.random() * 4),
    energyConsumption: ((totalPower / 1000) * 2).toFixed(1) + " kWh",
    co2Estimate: (((totalPower / 1000) * 2) * 0.43).toFixed(1) + " kg",
    safetyScore: Math.max(85, 100 - allMachines.filter((m) => m.failureRisk > 50).length * 5),
    maintenanceReadiness: Math.round(80 + Math.random() * 15),
  });
});

// Notifications
app.get("/api/notifications", (req, res) => {
  res.json(notifications);
});

app.put("/api/notifications/:id/read", (req, res) => {
  const n = notifications.find((n) => n.id === req.params.id);
  if (n) n.read = true;
  res.json({ success: true });
});

app.put("/api/notifications/read-all", (req, res) => {
  notifications.forEach((n) => (n.read = true));
  res.json({ success: true });
});

// --- ML Bridge ---
app.post("/api/ml/predict/:machineId", async (req, res) => {
  try {
    const data = sim.getMachineData(req.params.machineId);
    const readings = data.history.slice(-10).map((h) => ({
      temperature: h.temperature,
      vibration: h.vibration,
      current: h.current,
      voltage: h.voltage,
      rpm: h.rpm,
      humidity: h.humidity,
      noise: h.noise,
    }));

    if (readings.length === 0) {
      return res.json({
        healthScore: 95,
        failureProbability: 5,
        failureType: "Normal",
        estimatedRUL: "60.0 Days",
        rootCauses: [{ cause: "Normal Operation", confidence: 95 }],
        explanation: "Insufficient data for analysis. Machine operating normally.",
        recommendation: { action: "Continue monitoring.", priority: "LOW", estimatedTime: "N/A" },
        modelVersion: "N/A",
      });
    }

    const mlRes = await fetch("http://localhost:8000/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ machine_id: req.params.machineId, readings }),
    });

    if (!mlRes.ok) throw new Error("ML service returned " + mlRes.status);
    const result = await mlRes.json();
    res.json(result);
  } catch (err) {
    console.error("ML bridge error:", err.message);
    // Fallback: compute from current machine state
    const data = sim.getMachineData(req.params.machineId);
    const m = data.machine;
    const healthScore = m.health;
    const failureProb = m.failureRisk;
    const failureType = failureProb > 70 ? "Bearing Failure" : failureProb > 40 ? "Lubrication Issue" : "Normal";
    res.json({
      healthScore,
      failureProbability: failureProb,
      failureType,
      estimatedRUL: failureProb > 70 ? "6.2 Days" : failureProb > 40 ? "14 Days" : "60.0 Days",
      rootCauses: failureProb > 50
        ? [{ cause: "Bearing Wear", confidence: 62 }, { cause: "Cooling Fan Failure", confidence: 21 }, { cause: "High Load", confidence: 11 }, { cause: "Low Lubrication", confidence: 6 }]
        : [{ cause: "Normal Operation", confidence: 90 }],
      explanation: failureProb > 50
        ? `Vibration elevated to ${m.vibration.toFixed(2)} g, temperature at ${m.temperature.toFixed(1)}°C. Pattern matches degradation signature.`
        : "All parameters within normal ranges.",
      recommendation: failureProb > 50
        ? { action: "Inspect bearing assembly", priority: failureProb > 70 ? "HIGH" : "MEDIUM", estimatedTime: "45 minutes" }
        : { action: "Continue monitoring", priority: "LOW", estimatedTime: "N/A" },
      modelVersion: "fallback-1.0",
    });
  }
});

app.post("/api/analyze", async (req, res) => {
  try {
    const data = sim.getMachineData(req.body.machineId || "M-04");
    const readings = data.history.slice(-10);
    const mlRes = await fetch("http://localhost:8000/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ machine_id: req.body.machineId || "M-04", readings }),
    });
    if (!mlRes.ok) throw new Error("ML service unavailable");
    res.json(await mlRes.json());
  } catch (err) {
    res.status(500).json({ error: "ML service unavailable" });
  }
});

// --- Gemini Copilot ---
app.post("/api/copilot", async (req, res) => {
  const { question, machineId } = req.body;
  const targetMachine = machineId || "M-04";
  const data = sim.getMachineData(targetMachine);
  const machineList = sim.getMachinesList();

  if (!ai) {
    // Fallback copilot without Gemini
    const m = data.machine;
    let answer = "";
    const q = question.toLowerCase();
    if (q.includes("vibrat")) {
      answer = `Machine ${m.name} (${m.id}) vibration is at ${m.vibration} g. ` +
        (m.vibration > 0.6 ? "This is above normal. Possible bearing wear. Recommend inspecting bearing housing." : "This is within normal range.");
    } else if (q.includes("temperature") || q.includes("temp") || q.includes("heat")) {
      answer = `Machine ${m.name} temperature is ${m.temperature}°C. ` +
        (m.temperature > 42 ? "Elevated temperature detected. Check cooling system." : "Within normal operating range.");
    } else if (q.includes("health")) {
      answer = `Machine ${m.name} health score is ${m.health.toFixed(1)}%. Status: ${m.status}. Failure risk: ${m.failureRisk.toFixed(1)}%.`;
    } else if (q.includes("risk") || q.includes("fail")) {
      answer = `Machine ${m.name} failure probability is ${m.failureRisk.toFixed(1)}%. ` +
        (m.failureRisk > 50 ? "High risk - immediate attention recommended." : "Risk is within acceptable range.");
    } else if (q.includes("maintenance")) {
      const pending = maintenanceTasks.filter((t) => t.status === "PENDING");
      answer = pending.length > 0
        ? `${pending.length} maintenance tasks pending: ${pending.map((t) => `${t.task} (${t.machine})`).join(", ")}.`
        : "No pending maintenance tasks.";
    } else if (q.includes("energy")) {
      const totalPower = machineList.reduce((s, m) => s + (m.power || 0), 0);
      answer = `Total factory power consumption: ${(totalPower / 1000 * 2).toFixed(1)} kWh today. Recommendation: shift high-load operations to off-peak hours.`;
    } else if (q.includes("all") && (q.includes("machine") || q.includes("status"))) {
      const atRisk = machineList.filter((m) => m.failureRisk > 50);
      answer = atRisk.length > 0
        ? `${atRisk.length} machines at risk: ${atRisk.map((m) => `${m.name} (${m.failureRisk.toFixed(0)}% risk)`).join(", ")}.`
        : "All machines operating normally.";
    } else {
      answer = `Based on current data for ${m.name}: Health ${m.health.toFixed(1)}%, Temperature ${m.temperature}°C, Vibration ${m.vibration} g, RPM ${m.rpm}. ` +
        (m.status === "HEALTHY" ? "Machine is operating normally." : `Machine status: ${m.status}. Monitor closely.`);
    }
    return res.json({ answer });
  }

  try {
    const prompt = `You are FactoryMind Copilot, an expert industrial AI assistant.
Current machine data for ${m.name} (${m.id}):
Temperature: ${data.machine.temperature}°C
Vibration: ${data.machine.vibration} g
Current: ${data.machine.current} A
Voltage: ${data.machine.voltage} V
RPM: ${data.machine.rpm}
Health: ${data.machine.health.toFixed(1)}%
Failure Risk: ${data.machine.failureRisk.toFixed(1)}%
Status: ${data.machine.status}
Scenario: ${data.scenario}

Factory machines: ${machineList.map((m) => `${m.id}=${m.name}(health:${m.health.toFixed(0)}%,risk:${m.failureRisk.toFixed(0)}%)`).join(", ")}

Pending maintenance: ${maintenanceTasks.filter((t) => t.status === "PENDING").map((t) => `${t.task} on ${t.machine}`).join("; ") || "None"}

Answer the user's question concisely. Be specific with numbers. If recommending maintenance, include estimated time and priority.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `${prompt}\n\nUser: ${question}`,
    });
    res.json({ answer: response.text });
  } catch (err) {
    console.error("Copilot error:", err.message);
    res.json({ answer: "I'm having trouble connecting to the AI service. Based on current data, the machine appears to be operating normally. Please try again." });
  }
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`FactoryMind backend running on port ${PORT}`);
  console.log(`WebSocket available at ws://localhost:${PORT}/ws/machines`);
});
