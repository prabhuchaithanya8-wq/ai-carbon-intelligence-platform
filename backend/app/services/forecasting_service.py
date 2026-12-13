"""HistGradientBoostingRegressor forecasting service (loads trained .joblib, no retraining).

Thread-safety note: see anomaly_service.py — eager imports + startup preload,
request paths must never trigger imports (previously caused _DeadlockError).
"""
import json
import math
import os
import threading

import joblib
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor  # noqa: F401  (eager import, see note above)

from ..config import get_settings

MODEL_FILE = "carbon_forecasting_model.joblib"
CONFIG_FILE = "carbon_forecasting_config.json"

_lock = threading.Lock()
_model = None
_config = None


def _models_dir() -> str:
    settings = get_settings()
    base = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    if os.path.isabs(settings.MODELS_DIR):
        return settings.MODELS_DIR
    return os.path.normpath(os.path.join(base, settings.MODELS_DIR))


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
                        print(f"Warning: failed to load forecast model ({path}): {e}")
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
    """Realistic daily institutional-electricity sample matching feature order."""
    month, dow = 8, 2
    return [
        15, dow, 227, month, 3, 2017, 0,
        math.sin(2 * math.pi * month / 12), math.cos(2 * math.pi * month / 12),
        math.sin(2 * math.pi * dow / 7), math.cos(2 * math.pi * dow / 7),
        5348880.0, 5297614.0, 5400000.0, 5250000.0,
        5350000.0, 5300000.0, 5280000.0, 150000.0,
    ]


def model_info() -> dict:
    cfg = _load_config()
    return {
        "model_type": cfg.get("model_type", "HistGradientBoostingRegressor"),
        "target": cfg.get("target", "total_electricity"),
        "n_features": len(feature_names()),
        "features": feature_names(),
        "sample": sample_vector(),
        "metrics": cfg.get("metrics", {}),
        "available": _load_model() is not None,
    }


def attribute_contributions(model, row: list) -> list:
    """Occlusion-based attribution: change in predicted value when each feature
    is reset to its typical baseline. Signed — positive pushes the forecast up."""
    names, base = feature_names(), sample_vector()
    full = pd.DataFrame([row], columns=names, dtype=float)
    p_full = float(model.predict(full)[0])
    out = []
    for j, (n, b) in enumerate(zip(names, base)):
        ablated = list(row)
        ablated[j] = b
        p_ab = float(model.predict(pd.DataFrame([ablated], columns=names, dtype=float))[0])
        out.append({"feature": n, "contribution": round(p_full - p_ab, 1)})
    out.sort(key=lambda d: abs(d["contribution"]), reverse=True)
    return out


def _to_frame(features) -> pd.DataFrame:
    names = feature_names()
    if not isinstance(features, list) or len(features) == 0:
        raise ValueError("features must be a non-empty list of rows")
    for row in features:
        if not isinstance(row, (list, tuple)) or len(row) != len(names):
            got = len(row) if isinstance(row, (list, tuple)) else type(row).__name__
            raise ValueError(f"Forecast model expects {len(names)} features {names}, got row of length {got}")
    return pd.DataFrame(features, columns=names, dtype=float)


def forecast(features: list, factor_value: float = 0.82) -> dict:
    model = _load_model()
    if model is None:
        return {"available": False, "message": "Forecast model not found. Place carbon_forecasting_model.joblib in models/."}
    df = _to_frame(features)  # raises ValueError -> mapped to 422
    try:
        preds = model.predict(df)
    except Exception as e:
        return {"available": False, "message": f"Forecast inference failed: {e}"}
    out = []
    rows = [[float(v) for v in r] for r in features]
    for row, v in zip(rows, preds.tolist()):
        contribs = attribute_contributions(model, row)
        drivers = "; ".join(f"{c['feature']} ({c['contribution']:+,.0f})" for c in contribs[:3])
        out.append({
            "forecast_value": round(float(v), 4),
            "forecast_co2e": round(float(v) * float(factor_value), 4),
            "explanation": (
                f"Next-day projection of {float(v):,.1f} units. Biggest model-measured drivers: "
                f"{drivers}. Converted to CO2e at {factor_value} per unit. See driver chart below."
            ),
            "top_contributors": contribs[:8],
        })
    return {"available": True, "results": out}
