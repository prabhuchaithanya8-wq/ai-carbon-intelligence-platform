# ============================================================
# AI-ENABLED PERSONAL & INSTITUTIONAL CARBON INTELLIGENCE
# AI MODEL 2 — CARBON FORECASTING
# ============================================================

import os
import json
import joblib
import warnings

import numpy as np
import pandas as pd

from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

warnings.filterwarnings("ignore")


# ============================================================
# CONFIGURATION
# ============================================================

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

DATA_PATH = os.path.join(
    BASE_DIR,
    "datasets",
    "electricity_cleaned.csv"
)

MODEL_DIR = os.path.join(
    BASE_DIR,
    "training",
    "models"
)

os.makedirs(MODEL_DIR, exist_ok=True)

MODEL_PATH = os.path.join(
    MODEL_DIR,
    "carbon_forecasting_model.joblib"
)

CONFIG_PATH = os.path.join(
    MODEL_DIR,
    "carbon_forecasting_config.json"
)


# ============================================================
# 1. LOAD DATA
# ============================================================

print("=" * 70)
print("CARBON FORECASTING MODEL TRAINING")
print("=" * 70)

print("\n[1/7] Loading dataset...")

df = pd.read_csv(DATA_PATH)

print("Original shape:", df.shape)

if "timestamp" not in df.columns:
    raise ValueError("Column 'timestamp' was not found in electricity_cleaned.csv")


# ============================================================
# 2. PREPARE TIMESTAMP
# ============================================================

print("\n[2/7] Preparing timestamp...")

df["timestamp"] = pd.to_datetime(
    df["timestamp"],
    errors="coerce"
)

df = df.dropna(subset=["timestamp"])

df = df.sort_values("timestamp").reset_index(drop=True)

print("Date range:")
print("Start:", df["timestamp"].min())
print("End  :", df["timestamp"].max())


# ============================================================
# 3. IDENTIFY BUILDING / METER COLUMNS
# ============================================================

meter_columns = [
    col for col in df.columns
    if col != "timestamp"
]

print("\nNumber of electricity meter columns:", len(meter_columns))

if len(meter_columns) == 0:
    raise ValueError("No electricity meter columns found.")


# ============================================================
# 4. CONVERT METER DATA TO NUMERIC
# ============================================================

print("\n[3/7] Converting meter values to numeric...")

for col in meter_columns:
    df[col] = pd.to_numeric(
        df[col],
        errors="coerce"
    )


# ============================================================
# 5. CREATE TOTAL INSTITUTIONAL ELECTRICITY
# ============================================================

print("\n[4/7] Creating total institutional electricity series...")

# Sum all building/meter consumption for every timestamp.
# skipna=True prevents one missing meter from deleting the
# entire timestamp.

df["total_electricity"] = df[meter_columns].sum(
    axis=1,
    skipna=True
)

# Keep only timestamp and total consumption
hourly = df[
    ["timestamp", "total_electricity"]
].copy()


# ============================================================
# 6. DAILY AGGREGATION
# ============================================================

print("Aggregating hourly data into daily consumption...")

hourly["date"] = hourly["timestamp"].dt.date

daily = (
    hourly
    .groupby("date", as_index=False)["total_electricity"]
    .sum()
)

daily["date"] = pd.to_datetime(daily["date"])

daily = daily.sort_values("date").reset_index(drop=True)

print("Daily dataset shape:", daily.shape)


# ============================================================
# 7. FEATURE ENGINEERING
# ============================================================

print("\n[5/7] Creating forecasting features...")

data = daily.copy()

# Calendar features
data["day"] = data["date"].dt.day
data["day_of_week"] = data["date"].dt.dayofweek
data["day_of_year"] = data["date"].dt.dayofyear
data["month"] = data["date"].dt.month
data["quarter"] = data["date"].dt.quarter
data["year"] = data["date"].dt.year
data["is_weekend"] = (
    data["day_of_week"] >= 5
).astype(int)

# Cyclic features
data["month_sin"] = np.sin(
    2 * np.pi * data["month"] / 12
)

data["month_cos"] = np.cos(
    2 * np.pi * data["month"] / 12
)

data["dow_sin"] = np.sin(
    2 * np.pi * data["day_of_week"] / 7
)

data["dow_cos"] = np.cos(
    2 * np.pi * data["day_of_week"] / 7
)

# Lag features
data["lag_1"] = data["total_electricity"].shift(1)
data["lag_7"] = data["total_electricity"].shift(7)
data["lag_14"] = data["total_electricity"].shift(14)
data["lag_30"] = data["total_electricity"].shift(30)

# Rolling features
data["rolling_7_mean"] = (
    data["total_electricity"]
    .shift(1)
    .rolling(7)
    .mean()
)

data["rolling_14_mean"] = (
    data["total_electricity"]
    .shift(1)
    .rolling(14)
    .mean()
)

data["rolling_30_mean"] = (
    data["total_electricity"]
    .shift(1)
    .rolling(30)
    .mean()
)

data["rolling_7_std"] = (
    data["total_electricity"]
    .shift(1)
    .rolling(7)
    .std()
)

# Remove rows where lag/rolling values are unavailable
data = data.dropna().reset_index(drop=True)


# ============================================================
# 8. FEATURES AND TARGET
# ============================================================

FEATURE_COLUMNS = [
    "day",
    "day_of_week",
    "day_of_year",
    "month",
    "quarter",
    "year",
    "is_weekend",

    "month_sin",
    "month_cos",
    "dow_sin",
    "dow_cos",

    "lag_1",
    "lag_7",
    "lag_14",
    "lag_30",

    "rolling_7_mean",
    "rolling_14_mean",
    "rolling_30_mean",
    "rolling_7_std"
]

TARGET_COLUMN = "total_electricity"

X = data[FEATURE_COLUMNS]
y = data[TARGET_COLUMN]


# ============================================================
# 9. CHRONOLOGICAL TRAIN / TEST SPLIT
# ============================================================

print("\n[6/7] Creating chronological train/test split...")

# Never randomly shuffle time-series data.

split_index = int(len(data) * 0.80)

X_train = X.iloc[:split_index]
X_test = X.iloc[split_index:]

y_train = y.iloc[:split_index]
y_test = y.iloc[split_index:]

print("Training samples:", len(X_train))
print("Testing samples :", len(X_test))

print(
    "Training period:",
    data["date"].iloc[0],
    "to",
    data["date"].iloc[split_index - 1]
)

print(
    "Testing period :",
    data["date"].iloc[split_index],
    "to",
    data["date"].iloc[-1]
)


# ============================================================
# 10. TRAIN MODEL
# ============================================================

print("\nTraining HistGradientBoostingRegressor...")

model = HistGradientBoostingRegressor(
    learning_rate=0.05,
    max_iter=300,
    max_leaf_nodes=31,
    min_samples_leaf=20,
    l2_regularization=1.0,
    random_state=42
)

model.fit(
    X_train,
    y_train
)


# ============================================================
# 11. EVALUATION
# ============================================================

print("\nEvaluating model...")

predictions = model.predict(X_test)

mae = mean_absolute_error(
    y_test,
    predictions
)

rmse = np.sqrt(
    mean_squared_error(
        y_test,
        predictions
    )
)

r2 = r2_score(
    y_test,
    predictions
)

# Avoid division by zero for MAPE
non_zero_mask = y_test != 0

if non_zero_mask.sum() > 0:

    mape = (
        np.mean(
            np.abs(
                (
                    y_test[non_zero_mask]
                    - predictions[non_zero_mask]
                )
                / y_test[non_zero_mask]
            )
        )
        * 100
    )

else:
    mape = None


print("\n" + "=" * 70)
print("MODEL PERFORMANCE")
print("=" * 70)

print(f"MAE  : {mae:.4f}")
print(f"RMSE : {rmse:.4f}")
print(f"R²   : {r2:.4f}")

if mape is not None:
    print(f"MAPE : {mape:.4f}%")
else:
    print("MAPE : N/A")


# ============================================================
# 12. SAVE TEST PREDICTIONS
# ============================================================

results = data.iloc[split_index:].copy()

results["predicted_electricity"] = predictions

results = results[
    [
        "date",
        "total_electricity",
        "predicted_electricity"
    ]
]

PREDICTIONS_PATH = os.path.join(
    MODEL_DIR,
    "forecast_test_predictions.csv"
)

results.to_csv(
    PREDICTIONS_PATH,
    index=False
)


# ============================================================
# 13. SAVE TRAINED MODEL
# ============================================================

print("\nSaving trained model...")

joblib.dump(
    model,
    MODEL_PATH
)


# ============================================================
# 14. SAVE CONFIGURATION
# ============================================================

config = {
    "model_type": "HistGradientBoostingRegressor",
    "target": TARGET_COLUMN,
    "aggregation": "daily_total_institutional_electricity",
    "meter_count": len(meter_columns),
    "features": FEATURE_COLUMNS,
    "train_samples": int(len(X_train)),
    "test_samples": int(len(X_test)),
    "metrics": {
        "MAE": float(mae),
        "RMSE": float(rmse),
        "R2": float(r2),
        "MAPE": None if mape is None else float(mape)
    }
}

with open(
    CONFIG_PATH,
    "w",
    encoding="utf-8"
) as f:

    json.dump(
        config,
        f,
        indent=4
    )


# ============================================================
# 15. FINAL OUTPUT
# ============================================================

print("\n" + "=" * 70)
print("TRAINING COMPLETED")
print("=" * 70)

print("\nModel:")
print(MODEL_PATH)

print("\nConfig:")
print(CONFIG_PATH)

print("\nTest predictions:")
print(PREDICTIONS_PATH)

print("\nThe trained model predicts future electricity consumption.")
print("Predicted CO2e will be calculated later using the configured")
print("electricity emission factor.")