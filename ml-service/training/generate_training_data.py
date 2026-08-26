import sys
import os
import numpy as np
import pandas as pd

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

np.random.seed(42)

NUM_SAMPLES = 8000
READINGS_PER_SAMPLE = 10


def generate_normal_readings(n: int) -> list[dict]:
    samples = []
    for _ in range(n):
        base_temp = np.random.uniform(28, 38)
        base_vib = np.random.uniform(0.1, 0.4)
        base_current = np.random.uniform(2.0, 3.5)
        base_voltage = np.random.uniform(220, 235)
        base_rpm = np.random.uniform(2800, 3200)
        base_humidity = np.random.uniform(40, 60)
        base_noise = np.random.uniform(55, 72)

        readings = []
        for _ in range(READINGS_PER_SAMPLE):
            readings.append({
                "temperature": base_temp + np.random.normal(0, 1.0),
                "vibration": max(0.01, base_vib + np.random.normal(0, 0.03)),
                "current": max(0.5, base_current + np.random.normal(0, 0.1)),
                "voltage": base_voltage + np.random.normal(0, 2),
                "rpm": max(100, base_rpm + np.random.normal(0, 30)),
                "humidity": np.clip(base_humidity + np.random.normal(0, 2), 20, 90),
                "noise": max(40, base_noise + np.random.normal(0, 2)),
            })
        samples.append({"readings": readings, "label": 0, "failure_type": "Normal", "rul_days": np.random.uniform(30, 90), "failure_prob": np.random.uniform(0, 15)})
    return samples


def generate_bearing_failure(n: int) -> list[dict]:
    samples = []
    for _ in range(n):
        severity = np.random.uniform(0.3, 1.0)
        base_temp = np.random.uniform(30, 38)
        base_vib = np.random.uniform(0.15, 0.35)

        readings = []
        for i in range(READINGS_PER_SAMPLE):
            progress = (i / READINGS_PER_SAMPLE) * severity
            readings.append({
                "temperature": base_temp + progress * 20 + np.random.normal(0, 1.5),
                "vibration": base_vib + progress * 1.5 + np.random.normal(0, 0.08),
                "current": np.random.uniform(2.5, 4.0) + progress * 0.5,
                "voltage": np.random.uniform(220, 235) + np.random.normal(0, 2),
                "rpm": np.random.uniform(2800, 3200) - progress * 200,
                "humidity": np.random.uniform(40, 55),
                "noise": np.random.uniform(60, 78) + progress * 10,
            })
        rul = max(1, 30 * (1 - severity))
        samples.append({"readings": readings, "label": 1, "failure_type": "Bearing Failure", "rul_days": rul, "failure_prob": min(95, 30 + severity * 65)})
    return samples


def generate_motor_failure(n: int) -> list[dict]:
    samples = []
    for _ in range(n):
        severity = np.random.uniform(0.3, 1.0)
        base_current = np.random.uniform(2.5, 3.5)

        readings = []
        for i in range(READINGS_PER_SAMPLE):
            progress = (i / READINGS_PER_SAMPLE) * severity
            readings.append({
                "temperature": np.random.uniform(32, 40) + progress * 18,
                "vibration": np.random.uniform(0.2, 0.5) + progress * 0.4,
                "current": base_current + progress * 3.0 + np.random.normal(0, 0.3),
                "voltage": np.random.uniform(215, 235) - progress * 10,
                "rpm": np.random.uniform(2800, 3200) - progress * 500,
                "humidity": np.random.uniform(40, 55),
                "noise": np.random.uniform(60, 80) + progress * 15,
            })
        rul = max(1, 25 * (1 - severity))
        samples.append({"readings": readings, "label": 2, "failure_type": "Motor Failure", "rul_days": rul, "failure_prob": min(95, 35 + severity * 60)})
    return samples


def generate_overheating(n: int) -> list[dict]:
    samples = []
    for _ in range(n):
        severity = np.random.uniform(0.3, 1.0)
        base_temp = np.random.uniform(34, 42)

        readings = []
        for i in range(READINGS_PER_SAMPLE):
            progress = (i / READINGS_PER_SAMPLE) * severity
            readings.append({
                "temperature": base_temp + progress * 25 + np.random.normal(0, 2),
                "vibration": np.random.uniform(0.15, 0.45) + progress * 0.2,
                "current": np.random.uniform(2.0, 3.5) + progress * 0.8,
                "voltage": np.random.uniform(220, 235),
                "rpm": np.random.uniform(2800, 3200) - progress * 150,
                "humidity": np.random.uniform(35, 50) - progress * 5,
                "noise": np.random.uniform(58, 75) + progress * 8,
            })
        rul = max(1, 20 * (1 - severity))
        samples.append({"readings": readings, "label": 3, "failure_type": "Overheating", "rul_days": rul, "failure_prob": min(95, 40 + severity * 55)})
    return samples


def generate_lubrication_issue(n: int) -> list[dict]:
    samples = []
    for _ in range(n):
        severity = np.random.uniform(0.2, 1.0)

        readings = []
        for i in range(READINGS_PER_SAMPLE):
            progress = (i / READINGS_PER_SAMPLE) * severity
            readings.append({
                "temperature": np.random.uniform(30, 38) + progress * 12,
                "vibration": np.random.uniform(0.15, 0.35) + progress * 1.0,
                "current": np.random.uniform(2.0, 3.2) + progress * 0.4,
                "voltage": np.random.uniform(222, 235),
                "rpm": np.random.uniform(2800, 3200) - progress * 100,
                "humidity": np.random.uniform(40, 58),
                "noise": np.random.uniform(55, 72) + progress * 12,
            })
        rul = max(2, 40 * (1 - severity))
        samples.append({"readings": readings, "label": 4, "failure_type": "Lubrication Issue", "rul_days": rul, "failure_prob": min(90, 20 + severity * 50)})
    return samples


def generate_mechanical_failure(n: int) -> list[dict]:
    samples = []
    for _ in range(n):
        severity = np.random.uniform(0.4, 1.0)

        readings = []
        for i in range(READINGS_PER_SAMPLE):
            progress = (i / READINGS_PER_SAMPLE) * severity
            readings.append({
                "temperature": np.random.uniform(32, 40) + progress * 22,
                "vibration": np.random.uniform(0.2, 0.5) + progress * 1.8,
                "current": np.random.uniform(2.5, 4.0) + progress * 2.0,
                "voltage": np.random.uniform(215, 235) - progress * 8,
                "rpm": np.random.uniform(2600, 3200) - progress * 400,
                "humidity": np.random.uniform(38, 55),
                "noise": np.random.uniform(62, 82) + progress * 18,
            })
        rul = max(1, 15 * (1 - severity))
        samples.append({"readings": readings, "label": 5, "failure_type": "Mechanical Failure", "rul_days": rul, "failure_prob": min(98, 45 + severity * 53)})
    return samples


def main():
    from features.feature_engineering import extract_features, features_to_vector, FEATURE_NAMES

    all_samples = []
    all_samples.extend(generate_normal_readings(2000))
    all_samples.extend(generate_bearing_failure(1500))
    all_samples.extend(generate_motor_failure(1200))
    all_samples.extend(generate_overheating(1200))
    all_samples.extend(generate_lubrication_issue(1000))
    all_samples.extend(generate_mechanical_failure(1100))

    np.random.shuffle(all_samples)

    rows = []
    for sample in all_samples:
        feat = extract_features(sample["readings"])
        row = features_to_vector(feat)
        row.append(sample["label"])
        row.append(sample["rul_days"])
        row.append(sample["failure_prob"])
        rows.append(row)

    columns = FEATURE_NAMES + ["failure_label", "rul_days", "failure_prob"]
    df = pd.DataFrame(rows, columns=columns)

    out_dir = os.path.join(os.path.dirname(__file__), "..", "models")
    os.makedirs(out_dir, exist_ok=True)
    csv_path = os.path.join(out_dir, "training_data.csv")
    df.to_csv(csv_path, index=False)
    print(f"Generated {len(df)} samples -> {csv_path}")
    print(f"Label distribution:\n{df['failure_label'].value_counts().sort_index()}")


if __name__ == "__main__":
    main()
