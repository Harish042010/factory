import os
import sys
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))


def main():
    data_path = os.path.join(os.path.dirname(__file__), "..", "models", "training_data.csv")
    df = pd.read_csv(data_path)

    feature_cols = [c for c in df.columns if c not in ["failure_label", "rul_days", "failure_prob"]]
    X = df[feature_cols].values

    scaler = StandardScaler()
    X_s = scaler.fit_transform(X)

    model = IsolationForest(
        n_estimators=200,
        contamination=0.3,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_s)

    scores = model.decision_function(X_s)
    preds = model.predict(X_s)
    n_anomalies = np.sum(preds == -1)
    print(f"Anomalies detected: {n_anomalies} / {len(preds)} ({n_anomalies/len(preds)*100:.1f}%)")

    out_dir = os.path.join(os.path.dirname(__file__), "..", "models")
    joblib.dump(model, os.path.join(out_dir, "anomaly_detector.pkl"))
    joblib.dump(scaler, os.path.join(out_dir, "anomaly_scaler.pkl"))
    print("Model saved to models/anomaly_detector.pkl")


if __name__ == "__main__":
    main()
