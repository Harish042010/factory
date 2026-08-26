const { MACHINE_PROFILES } = require("./machines");

const SCENARIOS = {
  NORMAL: "NORMAL",
  HIGH_LOAD: "HIGH_LOAD",
  BEARING_DEGRADATION: "BEARING_DEGRADATION",
  COOLING_FAILURE: "COOLING_FAILURE",
  OVERLOAD: "OVERLOAD",
  CRITICAL: "CRITICAL",
};

const SCENARIO_DEFS = {
  NORMAL: {
    tempRange: [0, 2],
    vibRange: [-0.05, 0.05],
    currentRange: [-0.1, 0.1],
    voltageRange: [-1, 1],
    rpmRange: [-30, 30],
    humidityRange: [-2, 2],
    noiseRange: [-2, 2],
    healthRange: [92, 99],
    failureRiskRange: [1, 8],
  },
  HIGH_LOAD: {
    tempRange: [2, 8],
    vibRange: [0.05, 0.3],
    currentRange: [0.3, 1.0],
    voltageRange: [-3, 0],
    rpmRange: [50, 200],
    humidityRange: [-1, 1],
    noiseRange: [3, 10],
    healthRange: [70, 88],
    failureRiskRange: [12, 35],
  },
  BEARING_DEGRADATION: {
    tempRange: [4, 15],
    vibRange: [0.2, 0.9],
    currentRange: [0.3, 1.2],
    voltageRange: [-2, 0],
    rpmRange: [0, 100],
    humidityRange: [-1, 1],
    noiseRange: [5, 15],
    healthRange: [45, 72],
    failureRiskRange: [35, 80],
  },
  COOLING_FAILURE: {
    tempRange: [10, 22],
    vibRange: [0.05, 0.25],
    currentRange: [0.2, 0.8],
    voltageRange: [-1, 1],
    rpmRange: [-50, 50],
    humidityRange: [-5, -1],
    noiseRange: [2, 8],
    healthRange: [35, 58],
    failureRiskRange: [45, 82],
  },
  OVERLOAD: {
    tempRange: [8, 18],
    vibRange: [0.1, 0.5],
    currentRange: [1.0, 2.5],
    voltageRange: [-8, -2],
    rpmRange: [-300, 300],
    humidityRange: [-2, 2],
    noiseRange: [8, 20],
    healthRange: [25, 48],
    failureRiskRange: [55, 90],
  },
  CRITICAL: {
    tempRange: [12, 25],
    vibRange: [0.5, 1.5],
    currentRange: [1.5, 3.0],
    voltageRange: [-10, -3],
    rpmRange: [-400, -100],
    humidityRange: [-3, 1],
    noiseRange: [10, 25],
    healthRange: [8, 40],
    failureRiskRange: [70, 98],
  },
};

class SimulationEngine {
  constructor() {
    this.machines = {};
    this.scenarios = {};
    this.histories = {};
    this.listeners = new Set();

    for (const profile of MACHINE_PROFILES) {
      const mid = profile.id;
      this.scenarios[mid] = SCENARIOS.NORMAL;
      this.histories[mid] = [];
      this.machines[mid] = this._initMachineState(profile);
    }

    this._interval = setInterval(() => this.tick(), 2000);
  }

  _initMachineState(profile) {
    const nr = profile.normalRanges;
    const pick = (r) => r.min + Math.random() * (r.max - r.min);
    return {
      machineId: profile.id,
      name: profile.name,
      type: profile.type,
      manufacturer: profile.manufacturer,
      model: profile.model,
      location: profile.location,
      installDate: profile.installDate,
      temperature: pick(nr.temperature),
      vibration: pick(nr.vibration),
      current: pick(nr.current),
      voltage: pick(nr.voltage),
      rpm: pick(nr.rpm),
      humidity: pick(nr.humidity),
      noise: pick(nr.noise),
      power: 0,
      health: 95 + Math.random() * 4,
      failureRisk: 2 + Math.random() * 5,
      status: "HEALTHY",
      timestamp: Date.now(),
    };
  }

  _step(current, minOffset, maxOffset, maxStep) {
    const target = current + minOffset + Math.random() * (maxOffset - minOffset);
    const diff = target - current;
    if (Math.abs(diff) < maxStep) return target;
    return current + Math.sign(diff) * maxStep;
  }

  tick() {
    for (const profile of MACHINE_PROFILES) {
      const mid = profile.id;
      const m = this.machines[mid];
      const scenario = this.scenarios[mid];
      const def = SCENARIO_DEFS[scenario];
      const nr = profile.normalRanges;

      m.temperature = this._step(m.temperature, def.tempRange[0], def.tempRange[1], 1.2);
      m.vibration = Math.max(0.01, this._step(m.vibration, def.vibRange[0], def.vibRange[1], 0.08));
      m.current = Math.max(0.5, this._step(m.current, def.currentRange[0], def.currentRange[1], 0.2));
      m.voltage = this._step(m.voltage, def.voltageRange[0], def.voltageRange[1], 2);
      m.rpm = Math.max(100, this._step(m.rpm, def.rpmRange[0], def.rpmRange[1], 50));
      m.humidity = Math.max(20, Math.min(95, this._step(m.humidity, def.humidityRange[0], def.humidityRange[1], 1)));
      m.noise = Math.max(40, this._step(m.noise, def.noiseRange[0], def.noiseRange[1], 2));
      m.health = Math.max(5, Math.min(100, this._step(m.health, def.healthRange[0] - 95, def.healthRange[1] - 95, 1.5)));
      m.failureRisk = Math.max(0, Math.min(100, this._step(m.failureRisk, def.failureRiskRange[0] - 4, def.failureRiskRange[1] - 4, 2)));
      m.power = Math.round(m.current * m.voltage * 0.85);
      m.timestamp = Date.now();

      // Clamp values to plausible ranges
      m.temperature = Math.max(nr.temperature.min - 5, Math.min(nr.temperature.max + 30, m.temperature));
      m.vibration = Math.max(0.01, Math.min(3.0, m.vibration));
      m.current = Math.max(0.5, Math.min(8.0, m.current));
      m.voltage = Math.max(200, Math.min(250, m.voltage));

      // Round
      for (const key of ["temperature", "vibration", "current", "voltage", "rpm", "humidity", "noise", "health", "failureRisk"]) {
        m[key] = parseFloat(m[key].toFixed(2));
      }

      // Derive status
      if (m.health > 80) m.status = "HEALTHY";
      else if (m.health > 50) m.status = "WARNING";
      else m.status = "CRITICAL";

      if (scenario === "MAINTENANCE") m.status = "MAINTENANCE";

      // History (keep last 50)
      this.histories[mid].push({
        temperature: m.temperature,
        vibration: m.vibration,
        current: m.current,
        voltage: m.voltage,
        rpm: m.rpm,
        humidity: m.humidity,
        noise: m.noise,
        power: m.power,
        timestamp: m.timestamp,
      });
      if (this.histories[mid].length > 50) {
        this.histories[mid].shift();
      }
    }

    this._notifyListeners();
  }

  _notifyListeners() {
    const data = this.getAllData();
    for (const cb of this.listeners) {
      try { cb(data); } catch (e) { /* ignore */ }
    }
  }

  onUpdate(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  setScenario(machineId, scenario) {
    if (!SCENARIO_DEFS[scenario]) return false;
    this.scenarios[machineId] = scenario;
    return true;
  }

  getMachineData(machineId) {
    return {
      machine: { ...this.machines[machineId] },
      scenario: this.scenarios[machineId],
      history: [...this.histories[machineId]],
    };
  }

  getAllData() {
    const machines = {};
    const allHistory = {};
    for (const mid of Object.keys(this.machines)) {
      machines[mid] = { ...this.machines[mid] };
      allHistory[mid] = [...this.histories[mid]];
    }
    return { machines, scenarios: { ...this.scenarios }, histories: allHistory };
  }

  getMachinesList() {
    return MACHINE_PROFILES.map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      manufacturer: p.manufacturer,
      model: p.model,
      location: p.location,
      installDate: p.installDate,
      status: this.machines[p.id].status,
      health: this.machines[p.id].health,
      failureRisk: this.machines[p.id].failureRisk,
      temperature: this.machines[p.id].temperature,
      vibration: this.machines[p.id].vibration,
      current: this.machines[p.id].current,
      voltage: this.machines[p.id].voltage,
      rpm: this.machines[p.id].rpm,
      power: this.machines[p.id].power,
      scenario: this.scenarios[p.id],
    }));
  }

  destroy() {
    clearInterval(this._interval);
  }
}

module.exports = { SimulationEngine, SCENARIOS };
