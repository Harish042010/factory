import os
import sys
import joblib
import numpy as np
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

sys.path.insert(0, os.path.dirname(__file__))

from features.feature_engineering import extract_features, features_to_vector, FEATURE_NAMES, FAILURE_TYPES
from analysis.root_cause import analyze_root_cause
from analysis.explainability import generate_explanation
from analysis.recommendations import generate_recommendation

app = FastAPI(title="FactoryMind ML Service", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

MODELS_DIR = os.path.join(os.path.dirname(__file__), "models")

failure_model = None
failure_scaler = None
rul_model = None
rul_scaler = None
anomaly_model = None
anomaly_scaler = None
model_info = {"failure": {}, "rul": {}, "anomaly": {}}


def load_models():
    global failure_model, failure_scaler, rul_model, rul_scaler, anomaly_model, anomaly_scaler

    fc_path = os.path.join(MODELS_DIR, "failure_classifier.pkl")
    if os.path.exists(fc_path):
        failure_model = joblib.load(fc_path)
        failure_scaler = joblib.load(os.path.join(MODELS_DIR, "failure_scaler.pkl"))
        model_info["failure"] = {"name": "FactoryMind-XGB", "version": "1.0.0", "type": "XGBClassifier"}
        print("Loaded failure classifier")

    rul_path = os.path.join(MODELS_DIR, "rul_estimator.pkl")
    if os.path.exists(rul_path):
        rul_model = joblib.load(rul_path)
        rul_scaler = joblib.load(os.path.join(MODELS_DIR, "rul_scaler.pkl"))
        model_info["rul"] = {"name": "FactoryMind-RF-RUL", "version": "1.0.0", "type": "RandomForestRegressor"}
        print("Loaded RUL estimator")

    ano_path = os.path.join(MODELS_DIR, "anomaly_detector.pkl")
    if os.path.exists(ano_path):
        anomaly_model = joblib.load(ano_path)
        anomaly_scaler = joblib.load(os.path.join(MODELS_DIR, "anomaly_scaler.pkl"))
        model_info["anomaly"] = {"name": "FactoryMind-IF", "version": "1.0.0", "type": "IsolationForest"}
        print("Loaded anomaly detector")


@app.on_event("startup")
def startup():
    load_models()


class Reading(BaseModel):
    temperature: float = 35.0
    vibration: float = 0.3
    current: float = 2.5
    voltage: float = 228.0
    rpm: float = 3000.0
    humidity: float = 50.0
    noise: float = 65.0


class PredictRequest(BaseModel):
    machine_id: str = "M-04"
    readings: list[Reading]


class AnalyzeRequest(BaseModel):
    machine_id: str = "M-04"
    readings: list[Reading]
    scenario: str = "NORMAL"


@app.get("/health")
def health():
    return {
        "status": "ok",
        "models_loaded": {
            "failure": failure_model is not None,
            "rul": rul_model is not None,
            "anomaly": anomaly_model is not None,
        },
    }


@app.get("/model/info")
def get_model_info():
    return model_info


@app.post("/predict")
def predict(req: PredictRequest):
    readings_dicts = [r.model_dump() for r in req.readings]
    features = extract_features(readings_dicts)
    vec = features_to_vector(features)
    X = np.array([vec])

    # Anomaly detection
    is_anomaly = False
    anomaly_score = 0.0
    if anomaly_model is not None and anomaly_scaler is not None:
        X_scaled = anomaly_scaler.transform(X)
        anomaly_pred = anomaly_model.predict(X_scaled)[0]
        anomaly_score = float(anomaly_model.decision_function(X_scaled)[0])
        is_anomaly = anomaly_pred == -1

    # Failure classification
    failure_label = 0
    failure_prob = 0.0
    failure_confidence = 0.0
    if failure_model is not None and failure_scaler is not None:
        X_scaled = failure_scaler.transform(X)
        failure_label = int(failure_model.predict(X_scaled)[0])
        probs = failure_model.predict_proba(X_scaled)[0]
        failure_confidence = float(np.max(probs))
        failure_prob = float(probs[failure_label] * 100)

    # If anomaly detected but classifier says normal, boost probability
    if is_anomaly and failure_label == 0:
        failure_prob = min(75, 30 + abs(anomaly_score) * 20)
        failure_label = 1

    # RUL estimation
    rul_days = 60.0
    rul_confidence = 0.7
    if rul_model is not None and rul_scaler is not None:
        X_scaled = rul_scaler.transform(X)
        rul_days = max(0.5, float(rul_model.predict(X_scaled)[0]))
        rul_confidence = min(0.95, 0.6 + failure_confidence * 0.3)

    # Health score (inverse of failure probability with noise)
    health_score = max(5, min(100, 100 - failure_prob + np.random.normal(0, 2)))

    # Root cause
    root_causes = analyze_root_cause(features, failure_label, failure_prob)

    # Explanation
    explanation = generate_explanation(features, failure_label, failure_prob, root_causes)

    # Recommendation
    recommendation = generate_recommendation(failure_label, failure_prob, root_causes)

    return {
        "machineId": req.machine_id,
        "healthScore": round(health_score, 1),
        "anomalyDetected": is_anomaly,
        "anomalyScore": round(anomaly_score, 4),
        "failureProbability": round(failure_prob, 1),
        "failureType": FAILURE_TYPES[failure_label],
        "failureConfidence": round(failure_confidence * 100, 1),
        "estimatedRUL": f"{rul_days:.1f} Days",
        "rulConfidence": round(rul_confidence * 100, 1),
        "rootCauses": root_causes,
        "explanation": explanation,
        "recommendation": recommendation,
        "modelVersion": model_info.get("failure", {}).get("version", "N/A"),
        "features": {k: round(v, 4) for k, v in features.items()},
    }


@app.post("/analyze")
def analyze(req: AnalyzeRequest):
    return predict(PredictRequest(machine_id=req.machine_id, readings=req.readings))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
