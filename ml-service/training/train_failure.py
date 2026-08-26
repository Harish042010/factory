import os
import sys
import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))


def main():
    data_path = os.path.join(os.path.dirname(__file__), "..", "models", "training_data.csv")
    df = pd.read_csv(data_path)

    feature_cols = [c for c in df.columns if c not in ["failure_label", "rul_days", "failure_prob"]]
    X = df[feature_cols].values
    y = df["failure_label"].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    scaler = StandardScaler()
    X_train_s = scaler.fit_transform(X_train)
    X_test_s = scaler.transform(X_test)

    model = XGBClassifier(
        n_estimators=200,
        max_depth=8,
        learning_rate=0.1,
        subsample=0.8,
        colsample_bytree=0.8,
        use_label_encoder=False,
        eval_metric="mlogloss",
        random_state=42,
    )
    model.fit(X_train_s, y_train)

    y_pred = model.predict(X_test_s)
    acc = accuracy_score(y_test, y_pred)
    f1 = f1_score(y_test, y_pred, average="weighted")

    print(f"Accuracy: {acc:.4f}")
    print(f"Weighted F1: {f1:.4f}")

    labels = ["Normal", "Bearing Failure", "Motor Failure", "Overheating", "Lubrication Issue", "Mechanical Failure"]
    print(classification_report(y_test, y_pred, target_names=labels))

    out_dir = os.path.join(os.path.dirname(__file__), "..", "models")
    joblib.dump(model, os.path.join(out_dir, "failure_classifier.pkl"))
    joblib.dump(scaler, os.path.join(out_dir, "failure_scaler.pkl"))
    print("Model saved to models/failure_classifier.pkl")


if __name__ == "__main__":
    main()
