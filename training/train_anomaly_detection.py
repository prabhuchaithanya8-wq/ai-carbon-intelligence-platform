# ============================================================
# AI-ENABLED PERSONAL & INSTITUTIONAL CARBON INTELLIGENCE
# AI MODEL 1 — ANOMALY DETECTION
# ============================================================

import os
import json
import warnings

import joblib
import numpy as np
import pandas as pd

from sklearn.ensemble import IsolationForest

warnings.filterwarnings("ignore")


# ============================================================
# CONFIGURATION
# ============================================================

BASE_DIR = os.path.dirname(
    os.path.dirname(
        os.path.abspath(__file__)
    )
)

DATA_PATH = os.path.join(
    BASE_DIR,
    "datasets",
    "household_power_consumption.txt"
)

MODEL_DIR = os.path.join(
    BASE_DIR,
    "training",
    "models"
)

os.makedirs(MODEL_DIR, exist_ok=True)

MODEL_PATH = os.path.join(
    MODEL_DIR,
    "carbon_anomaly_model.joblib"
)

CONFIG_PATH = os.path.join(
    MODEL_DIR,
    "carbon_anomaly_config.json"
)

OUTPUT_PATH = os.path.join(
    MODEL_DIR,
    "anomaly_results.csv"
)


# ============================================================
# 1. LOAD DATASET
# ============================================================

print("=" * 70)
print("ANOMALY DETECTION MODEL TRAINING")
print("=" * 70)

print("\n[1/7] Loading household power dataset...")

df = pd.read_csv(
    DATA_PATH,
    sep=";",
    na_values=["?"],
    low_memory=False
)

print("Original shape:", df.shape)


# ============================================================
# 2. CREATE TIMESTAMP
# ============================================================

print("\n[2/7] Preparing date and time...")

df["timestamp"] = pd.to_datetime(
    df["Date"].astype(str) + " " + df["Time"].astype(str),
    dayfirst=True,
    errors="coerce"
)

df = df.dropna(
    subset=["timestamp"]
)

df = df.sort_values(
    "timestamp"
).reset_index(drop=True)


# ============================================================
# 3. CONVERT NUMERIC COLUMNS
# ============================================================

numeric_columns = [
    "Global_active_power",
    "Global_reactive_power",
    "Voltage",
    "Global_intensity",
    "Sub_metering_1",
    "Sub_metering_2",
    "Sub_metering_3"
]

print("\nConverting numeric columns...")

for col in numeric_columns:
    df[col] = pd.to_numeric(
        df[col],
        errors="coerce"
    )


# ============================================================
# 4. MISSING VALUE HANDLING
# ============================================================

print("\n[3/7] Handling missing values...")

print(
    "Missing values before cleaning:",
    int(df[numeric_columns].isna().sum().sum())
)

# Time interpolation
df[numeric_columns] = (
    df[numeric_columns]
    .interpolate(method="linear")
)

# Fill remaining values
df[numeric_columns] = (
    df[numeric_columns]
    .ffill()
    .bfill()
)

print(
    "Missing values after cleaning:",
    int(df[numeric_columns].isna().sum().sum())
)


# ============================================================
# 5. HOURLY AGGREGATION
# ============================================================

print("\n[4/7] Creating hourly electricity data...")

df = df.set_index("timestamp")

hourly = pd.DataFrame()

hourly["active_power_mean"] = (
    df["Global_active_power"]
    .resample("1h")
    .mean()
)

hourly["active_power_max"] = (
    df["Global_active_power"]
    .resample("1h")
    .max()
)

hourly["reactive_power_mean"] = (
    df["Global_reactive_power"]
    .resample("1h")
    .mean()
)

hourly["voltage_mean"] = (
    df["Voltage"]
    .resample("1h")
    .mean()
)

hourly["current_mean"] = (
    df["Global_intensity"]
    .resample("1h")
    .mean()
)

hourly["submeter_1"] = (
    df["Sub_metering_1"]
    .resample("1h")
    .mean()
)

hourly["submeter_2"] = (
    df["Sub_metering_2"]
    .resample("1h")
    .mean()
)

hourly["submeter_3"] = (
    df["Sub_metering_3"]
    .resample("1h")
    .mean()
)


# ============================================================
# 6. FEATURE ENGINEERING
# ============================================================

print("\n[5/7] Creating anomaly-detection features...")

hourly["hour"] = hourly.index.hour

hourly["day_of_week"] = (
    hourly.index.dayofweek
)

hourly["month"] = (
    hourly.index.month
)

hourly["is_weekend"] = (
    hourly["day_of_week"] >= 5
).astype(int)


# Cyclic time features
hourly["hour_sin"] = np.sin(
    2 * np.pi * hourly["hour"] / 24
)

hourly["hour_cos"] = np.cos(
    2 * np.pi * hourly["hour"] / 24
)

hourly["dow_sin"] = np.sin(
    2 * np.pi * hourly["day_of_week"] / 7
)

hourly["dow_cos"] = np.cos(
    2 * np.pi * hourly["day_of_week"] / 7
)


# Lag features
hourly["power_lag_1"] = (
    hourly["active_power_mean"]
    .shift(1)
)

hourly["power_lag_24"] = (
    hourly["active_power_mean"]
    .shift(24)
)


# Rolling statistics
hourly["power_rolling_mean_24"] = (
    hourly["active_power_mean"]
    .shift(1)
    .rolling(24)
    .mean()
)

hourly["power_rolling_std_24"] = (
    hourly["active_power_mean"]
    .shift(1)
    .rolling(24)
    .std()
)

hourly["power_rolling_mean_168"] = (
    hourly["active_power_mean"]
    .shift(1)
    .rolling(168)
    .mean()
)


# Difference from previous hour
hourly["power_change"] = (
    hourly["active_power_mean"]
    .diff()
)


# Remove rows created by lag / rolling features
hourly = (
    hourly
    .replace([np.inf, -np.inf], np.nan)
    .dropna()
)


print("Hourly dataset shape:", hourly.shape)


# ============================================================
# 7. SELECT FEATURES
# ============================================================

FEATURE_COLUMNS = [
    "active_power_mean",
    "active_power_max",
    "reactive_power_mean",
    "voltage_mean",
    "current_mean",

    "submeter_1",
    "submeter_2",
    "submeter_3",

    "hour",
    "day_of_week",
    "month",
    "is_weekend",

    "hour_sin",
    "hour_cos",
    "dow_sin",
    "dow_cos",

    "power_lag_1",
    "power_lag_24",

    "power_rolling_mean_24",
    "power_rolling_std_24",
    "power_rolling_mean_168",

    "power_change"
]

X = hourly[
    FEATURE_COLUMNS
]


# ============================================================
# 8. TRAIN ISOLATION FOREST
# ============================================================

print("\n[6/7] Training Isolation Forest...")

model = IsolationForest(
    n_estimators=200,
    max_samples="auto",
    contamination=0.01,
    random_state=42,
    n_jobs=-1
)

model.fit(X)


# ============================================================
# 9. DETECT ANOMALIES
# ============================================================

print("\nDetecting anomalies...")

hourly["anomaly_prediction"] = (
    model.predict(X)
)

hourly["anomaly_score"] = (
    model.decision_function(X)
)

hourly["is_anomaly"] = (
    hourly["anomaly_prediction"] == -1
).astype(int)


# ============================================================
# 10. ANOMALY SEVERITY
# ============================================================

def calculate_severity(score):

    if score < -0.15:
        return "High"

    elif score < -0.05:
        return "Medium"

    else:
        return "Low"


hourly["severity"] = (
    hourly["anomaly_score"]
    .apply(calculate_severity)
)


# ============================================================
# 11. DISPLAY RESULTS
# ============================================================

total_records = len(hourly)

anomaly_count = int(
    hourly["is_anomaly"].sum()
)

anomaly_percentage = (
    anomaly_count / total_records
) * 100


print("\n" + "=" * 70)
print("ANOMALY DETECTION RESULTS")
print("=" * 70)

print("Records analyzed :", total_records)
print("Anomalies found   :", anomaly_count)
print(
    "Anomaly percentage:",
    f"{anomaly_percentage:.2f}%"
)


# ============================================================
# 12. SAVE RESULTS
# ============================================================

results = hourly[
    [
        "active_power_mean",
        "active_power_max",
        "voltage_mean",
        "current_mean",
        "submeter_1",
        "submeter_2",
        "submeter_3",
        "anomaly_score",
        "anomaly_prediction",
        "is_anomaly",
        "severity"
    ]
].copy()

results.index.name = "timestamp"

results.to_csv(
    OUTPUT_PATH
)


# ============================================================
# 13. SAVE MODEL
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
    "model_type": "IsolationForest",

    "n_estimators": 200,

    "contamination": 0.01,

    "aggregation": "hourly",

    "source_dataset": (
        "household_power_consumption.txt"
    ),

    "features": FEATURE_COLUMNS,

    "records_analyzed": int(total_records),

    "anomalies_detected": int(anomaly_count),

    "anomaly_percentage": float(
        anomaly_percentage
    )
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
# 15. SHOW TOP ANOMALIES
# ============================================================

print("\nTop detected anomalies:")

top_anomalies = (
    hourly[
        hourly["is_anomaly"] == 1
    ]
    .sort_values("anomaly_score")
    .head(10)
)

print(
    top_anomalies[
        [
            "active_power_mean",
            "anomaly_score",
            "severity"
        ]
    ]
)


# ============================================================
# FINAL
# ============================================================

print("\n" + "=" * 70)
print("ANOMALY DETECTION TRAINING COMPLETED")
print("=" * 70)

print("\nModel:")
print(MODEL_PATH)

print("\nConfig:")
print(CONFIG_PATH)

print("\nResults:")
print(OUTPUT_PATH)