import numpy as np


NORMAL_RANGES = {
    "temperature": {"min": 25, "max": 40, "critical": 50},
    "vibration": {"min": 0.05, "max": 0.5, "critical": 1.0},
    "current": {"min": 1.5, "max": 4.0, "critical": 5.5},
    "voltage": {"min": 210, "max": 240, "critical": 250},
    "rpm": {"min": 2500, "max": 3500, "critical": 4000},
    "humidity": {"min": 30, "max": 70, "critical": 85},
    "noise": {"min": 45, "max": 75, "critical": 90},
}


def analyze_root_cause(features: dict, prediction_label: int, failure_prob: float) -> list[dict]:
    """Rank possible root causes based on features and prediction."""
    causes = []

    temp_mean = features.get("temperature_mean", 35)
    vib_mean = features.get("vibration_mean", 0.3)
    vib_max = features.get("vibration_max", 0.5)
    current_mean = features.get("current_mean", 2.5)
    current_std = features.get("current_std", 0.1)
    rpm_mean = features.get("rpm_mean", 3000)
    temp_trend = features.get("temperature_trend", 0)
    vib_trend = features.get("vibration_trend", 0)

    if vib_mean > 0.6 or vib_trend > 0.05:
        causes.append({"cause": "Bearing Wear", "confidence": min(90, int(40 + vib_mean * 40 + abs(vib_trend) * 100))})
    if temp_mean > 42 or temp_trend > 1.0:
        causes.append({"cause": "Cooling Fan Failure", "confidence": min(85, int(25 + (temp_mean - 35) * 3 + abs(temp_trend) * 20))})
    if current_std > 0.3 or current_mean > 4.0:
        causes.append({"cause": "Electrical Abnormality", "confidence": min(80, int(20 + current_std * 80 + max(0, current_mean - 3) * 15))})
    if rpm_mean < 2800:
        causes.append({"cause": "High Load", "confidence": min(75, int(15 + (3000 - rpm_mean) * 0.05))})
    if vib_mean > 0.3 and temp_mean < 40:
        causes.append({"cause": "Low Lubrication", "confidence": min(70, int(20 + vib_mean * 50))})
    if temp_mean > 45 and vib_mean > 0.8:
        causes.append({"cause": "Mechanical Failure", "confidence": min(95, int(50 + (temp_mean - 40) * 2 + vib_mean * 20))})

    type_cause_map = {
        1: ("Bearing Wear", 62),
        2: ("Motor Winding Degradation", 58),
        3: ("Cooling System Failure", 55),
        4: ("Lubrication System Blockage", 50),
        5: ("Structural Fatigue", 60),
    }
    if prediction_label in type_cause_map:
        mapped_cause, base_conf = type_cause_map[prediction_label]
        if not any(c["cause"] == mapped_cause for c in causes):
            causes.append({"cause": mapped_cause, "confidence": base_conf})

    if not causes:
        causes.append({"cause": "Normal Operation", "confidence": max(10, 100 - int(failure_prob))})

    causes.sort(key=lambda x: x["confidence"], reverse=True)
    return causes[:5]
