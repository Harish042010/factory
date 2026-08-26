import os
import sys
import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestRegressor

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))


def main():
    data_path = os.path.join(os.path.dirname(__file__), "..", "models", "training_data.csv")
    df = pd.read_csv(data_path)

    feature_cols = [c for c in df.columns if c not in ["failure_label", "rul_days", "failure_prob"]]
    X = df[feature_cols].values
    y = df["rul_days"].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    scaler = StandardScaler()
    X_train_s = scaler.fit_transform(X_train)
    X_test_s = scaler.transform(X_test)

    model = RandomForestRegressor(
        n_estimators=200,
        max_depth=12,
        min_samples_split=5,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train_s, y_train)

    y_pred = model.predict(X_test_s)
    mae = mean_absolute_error(y_test, y_pred)
    rmse = np.sqrt(mean_squared_error(y_test, y_pred))
    r2 = r2_score(y_test, y_pred)

    print(f"MAE:  {mae:.2f} days")
    print(f"RMSE: {rmse:.2f} days")
    print(f"R2:   {r2:.4f}")

    out_dir = os.path.join(os.path.dirname(__file__), "..", "models")
    joblib.dump(model, os.path.join(out_dir, "rul_estimator.pkl"))
    joblib.dump(scaler, os.path.join(out_dir, "rul_scaler.pkl"))
    print("Model saved to models/rul_estimator.pkl")


if __name__ == "__main__":
    main()
