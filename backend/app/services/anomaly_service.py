"""Isolation Forest anomaly detection service (loads trained .joblib, no retraining).

Thread-safety note: sklearn submodules are imported eagerly at module top and the
model is preloaded once at app startup (see preload()). Lazy unpickling inside
concurrent request threads previously caused a CPython import-lock deadlock
(_DeadlockError), so request paths must never trigger imports.
"""
import json
import math
import os
import threading

import joblib
import pandas as pd
from sklearn.ensemble import IsolationForest  # noqa: F401  (eager import, see note above)

from ..config import get_settings

MODEL_FILE = "carbon_anomaly_model.joblib"
CONFIG_FILE = "carbon_anomaly_config.json"

_lock = threading.Lock()
_model = None
_config = None


def _models_dir() -> str:
    settings = get_settings()
    base = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    configured = settings.MODELS_DIR
    if os.path.isabs(configured):
        return configured
    return os.path.normpath(os.path.join(base, configured))


def _load_config() -> dict:
    global _config
    if _config is None:
        with _lock:
            if _config is None:
                path = os.path.join(_models_dir(), CONFIG_FILE)
                _config = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {}
    return _config


def _load_model():
    global _model
    if _model is None:
        with _lock:
            if _model is None:
                path = os.path.join(_models_dir(), MODEL_FILE)
                if os.path.exists(path):
                    try:
                        _model = joblib.load(path)
                    except Exception as e:
                        print(f"Warning: failed to load anomaly model ({path}): {e}")
                        return None
    return _model


def preload() -> None:
    """Warm the model in the startup thread. Safe to call when the file is missing."""
    try:
        _load_config()
        _load_model()
    except Exception:
        pass


def feature_names() -> list:
    return _load_config().get("features", [])


def sample_vector() -> list:
    """Realistic hourly household-power sample matching feature order."""
    hour, dow = 19, 5
    return [
        4.2, 5.8, 0.45, 239.0, 17.6, 0.0, 0.4, 17.4,
        hour, dow, 12, 1,
        math.sin(2 * math.pi * hour / 24), math.cos(2 * math.pi * hour / 24),
        math.sin(2 * math.pi * dow / 7), math.cos(2 * math.pi * dow / 7),
        4.18, 3.9, 4.0, 0.5, 3.8, 0.02,
    ]


def model_info() -> dict:
    cfg = _load_config()
    return {
        "model_type": cfg.get("model_type", "IsolationForest"),
        "n_features": len(feature_names()),
        "features": feature_names(),
        "sample": sample_vector(),
        "available": _load_model() is not None,
    }


def _to_frame(features) -> pd.DataFrame:
    names = feature_names()
    if not isinstance(features, list) or len(features) == 0:
        raise ValueError("features must be a non-empty list of rows")
    for row in features:
        if not isinstance(row, (list, tuple)) or len(row) != len(names):
            got = len(row) if isinstance(row, (list, tuple)) else type(row).__name__
            raise ValueError(f"Anomaly model expects {len(names)} features {names}, got row of length {got}")
    return pd.DataFrame(features, columns=names, dtype=float)


def attribute_contributions(model, row: list) -> list:
    """Occlusion-based attribution: for each feature, reset it to its typical
    baseline value and measure how much the anomaly score improves.
    Positive contribution = that reading is driving the anomaly.
    This is model-measured (not a heuristic), so the explanation reflects
    what the Isolation Forest actually reacted to."""
    names, base = feature_names(), sample_vector()
    full = pd.DataFrame([row], columns=names, dtype=float)
    s_full = float(model.decision_function(full)[0])
    out = []
    for j, (n, b) in enumerate(zip(names, base)):
        ablated = list(row)
        ablated[j] = b
        s_ab = float(model.decision_function(pd.DataFrame([ablated], columns=names, dtype=float))[0])
        out.append({"feature": n, "contribution": round(s_ab - s_full, 4)})
    out.sort(key=lambda d: d["contribution"], reverse=True)
    return out


def explain_anomaly(contribs: list, is_anomaly: bool) -> str:
    if not is_anomaly:
        return "Pattern matches typical baseline behaviour — no action needed."
    top = [c for c in contribs[:3] if c["contribution"] > 0.0005]
    if not top:
        return "Flagged with low confidence; no single reading stands out — keep monitoring this period."
    parts = "; ".join(f"{c['feature']} (+{c['contribution']:.3f} score lift if normal)" for c in top)
    return (
        f"Flagged because {len(top)} readings push the anomaly score down. "
        f"Top drivers: {parts}. "
        "Check the corresponding equipment or habit first — driver chart below."
    )


def detect_anomaly(features: list) -> dict:
    model = _load_model()
    if model is None:
        return {"available": False, "message": "Anomaly model not found. Place carbon_anomaly_model.joblib in models/."}
    df = _to_frame(features)  # raises ValueError -> mapped to 422
    try:
        preds = model.predict(df)  # 1 normal, -1 anomaly
        scores = model.decision_function(df)
    except Exception as e:
        return {"available": False, "message": f"Anomaly inference failed: {e}"}
    results = []
    rows = [[float(v) for v in r] for r in features]
    for row, p, s in zip(rows, preds.tolist(), scores.tolist()):
        s = float(s)
        is_anomaly = bool(p == -1)
        severity = "high" if s < -0.05 else ("medium" if s < 0 else "low")
        contribs = attribute_contributions(model, row)
        results.append({
            "anomaly_detected": is_anomaly,
            "anomaly_score": round(s, 4),
            "severity": severity,
            "explanation": explain_anomaly(contribs, is_anomaly),
            "top_contributors": contribs[:8],
        })
    return {"available": True, "results": results}
