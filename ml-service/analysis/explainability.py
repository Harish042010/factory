NORMAL_RANGES = {
    "temperature": {"min": 25, "max": 40},
    "vibration": {"min": 0.05, "max": 0.5},
    "current": {"min": 1.5, "max": 4.0},
    "voltage": {"min": 210, "max": 240},
    "rpm": {"min": 2500, "max": 3500},
}

FAILURE_TYPE_NAMES = {
    0: "Normal",
    1: "Bearing Failure",
    2: "Motor Failure",
    3: "Overheating",
    4: "Lubrication Issue",
    5: "Mechanical Failure",
}


def generate_explanation(features: dict, prediction_label: int, failure_prob: float, root_causes: list[dict]) -> str:
    """Generate human-readable explanation for the prediction."""
    parts = []

    temp_mean = features.get("temperature_mean", 35)
    vib_mean = features.get("vibration_mean", 0.3)
    vib_delta = features.get("vibration_delta", 0)
    current_mean = features.get("current_mean", 2.5)
    temp_trend = features.get("temperature_trend", 0)
    vib_trend = features.get("vibration_trend", 0)

    if vib_mean > NORMAL_RANGES["vibration"]["max"]:
        pct = int((vib_mean / NORMAL_RANGES["vibration"]["max"] - 1) * 100)
        parts.append(f"Vibration {pct}% above normal baseline ({vib_mean:.2f} vs {NORMAL_RANGES['vibration']['max']} g max)")
    if vib_trend > 0.02:
        parts.append(f"Vibration trending upward at {vib_trend:.3f} g/sample")
    if temp_mean > NORMAL_RANGES["temperature"]["max"]:
        parts.append(f"Temperature {temp_mean:.1f}°C exceeds normal maximum ({NORMAL_RANGES['temperature']['max']}°C)")
    if temp_trend > 0.5:
        parts.append(f"Temperature rising at {temp_trend:.2f}°C per reading")
    if current_mean > NORMAL_RANGES["current"]["max"]:
        parts.append(f"Current draw {current_mean:.1f}A above normal range")

    if prediction_label != 0 and root_causes:
        top = root_causes[0]
        fail_name = FAILURE_TYPE_NAMES.get(prediction_label, "Unknown")
        parts.append(f"Pattern matches {fail_name} signature ({top['confidence']}% confidence)")

    if prediction_label == 0:
        return "All parameters within normal operating ranges. No anomalies detected. Machine operating normally."

    return ". ".join(parts) + "." if parts else f"Anomaly detected. Failure probability: {failure_prob:.0f}%."
