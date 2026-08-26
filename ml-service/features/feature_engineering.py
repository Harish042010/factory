import numpy as np
import pandas as pd


def extract_features(readings: list[dict]) -> dict:
    """Extract ML features from a list of telemetry readings."""
    if not readings:
        return {}

    df = pd.DataFrame(readings)
    features = {}

    sensor_cols = ["temperature", "vibration", "current", "voltage", "rpm", "humidity", "noise"]

    for col in sensor_cols:
        if col in df.columns:
            vals = df[col].values
            features[f"{col}_mean"] = float(np.mean(vals))
            features[f"{col}_std"] = float(np.std(vals)) if len(vals) > 1 else 0.0
            features[f"{col}_max"] = float(np.max(vals))
            features[f"{col}_min"] = float(np.min(vals))
            features[f"{col}_range"] = float(np.max(vals) - np.min(vals))
            if len(vals) > 1:
                features[f"{col}_delta"] = float(vals[-1] - vals[0])
                features[f"{col}_trend"] = float(np.polyfit(range(len(vals)), vals, 1)[0])
            else:
                features[f"{col}_delta"] = 0.0
                features[f"{col}_trend"] = 0.0

    if "temperature" in df.columns and "vibration" in df.columns:
        features["temp_vibration_ratio"] = float(
            np.mean(df["temperature"]) / max(np.mean(df["vibration"]), 0.001)
        )
    if "current" in df.columns and "voltage" in df.columns:
        features["power_factor"] = float(
            np.mean(df["current"]) * np.mean(df["voltage"])
        )
    if "vibration" in df.columns and len(df) > 1:
        vib = df["vibration"].values
        features["vibration_rms"] = float(np.sqrt(np.mean(vib**2)))
        features["vibration_peak"] = float(np.max(np.abs(vib)))
    if "temperature" in df.columns and len(df) > 1:
        temp = df["temperature"].values
        features["temp_acceleration"] = float(
            np.mean(np.diff(temp)) if len(np.diff(temp)) > 0 else 0.0
        )

    return features


FEATURE_NAMES = [
    "temperature_mean", "temperature_std", "temperature_max", "temperature_min",
    "temperature_range", "temperature_delta", "temperature_trend",
    "vibration_mean", "vibration_std", "vibration_max", "vibration_min",
    "vibration_range", "vibration_delta", "vibration_trend",
    "current_mean", "current_std", "current_max", "current_min",
    "current_range", "current_delta", "current_trend",
    "voltage_mean", "voltage_std", "voltage_max", "voltage_min",
    "voltage_range", "voltage_delta", "voltage_trend",
    "rpm_mean", "rpm_std", "rpm_max", "rpm_min",
    "rpm_range", "rpm_delta", "rpm_trend",
    "humidity_mean", "humidity_std", "humidity_max", "humidity_min",
    "humidity_range", "humidity_delta", "humidity_trend",
    "noise_mean", "noise_std", "noise_max", "noise_min",
    "noise_range", "noise_delta", "noise_trend",
    "temp_vibration_ratio", "power_factor",
    "vibration_rms", "vibration_peak", "temp_acceleration",
]

FAILURE_TYPES = [
    "Normal",
    "Bearing Failure",
    "Motor Failure",
    "Overheating",
    "Lubrication Issue",
    "Mechanical Failure",
]


def features_to_vector(features: dict) -> list[float]:
    """Convert feature dict to ordered vector for model input."""
    return [features.get(name, 0.0) for name in FEATURE_NAMES]
