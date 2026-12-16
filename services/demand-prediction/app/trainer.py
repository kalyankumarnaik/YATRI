"""Model training, baseline comparison, and prediction API for SmartDemand."""

from dataclasses import dataclass
from typing import Dict, List
import math
import numpy as np
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

from .features import FEATURE_NAMES, build_feature_matrix, encode_single_observation
from .synthetic_data import ZONES, generate_synthetic_records

MODEL_VERSION = "smartdemand-v1.2.0"
SYNTHETIC_LIMITATIONS = (
    "Trained exclusively on YATRI synthetic urban demand simulations for engineering validation; "
    "do not represent as real-world historical dispatch telemetry."
)


@dataclass
class SmartDemandModelBundle:
    primary_model: GradientBoostingRegressor
    baseline_model: Ridge
    metrics: Dict
    feature_importances: Dict[str, float]


def train_smartdemand_bundle(seed: int = 42) -> SmartDemandModelBundle:
    records = generate_synthetic_records(num_days=30, seed=seed)
    X, y = build_feature_matrix(records)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=seed)

    primary = GradientBoostingRegressor(
        n_estimators=120,
        max_depth=4,
        learning_rate=0.08,
        random_state=seed,
    )
    primary.fit(X_train, y_train)

    baseline = Ridge(alpha=1.0)
    baseline.fit(X_train, y_train)

    p_preds = primary.predict(X_test)
    b_preds = baseline.predict(X_test)

    metrics = {
        "model_version": MODEL_VERSION,
        "dataset_type": "SYNTHETIC_DEVELOPMENT",
        "train_samples": int(len(y_train)),
        "test_samples": int(len(y_test)),
        "primary_mae": round(float(mean_absolute_error(y_test, p_preds)), 3),
        "primary_rmse": round(float(math.sqrt(mean_squared_error(y_test, p_preds))), 3),
        "primary_r2": round(float(r2_score(y_test, p_preds)), 4),
        "baseline_ridge_mae": round(float(mean_absolute_error(y_test, b_preds)), 3),
        "baseline_ridge_rmse": round(float(math.sqrt(mean_squared_error(y_test, b_preds))), 3),
        "baseline_ridge_r2": round(float(r2_score(y_test, b_preds)), 4),
        "limitations": SYNTHETIC_LIMITATIONS,
    }

    importances = {
        name: round(float(val), 4)
        for name, val in zip(FEATURE_NAMES, primary.feature_importances_)
    }
    return SmartDemandModelBundle(
        primary_model=primary,
        baseline_model=baseline,
        metrics=metrics,
        feature_importances=importances,
    )


def predict_zone_demand(
    bundle: SmartDemandModelBundle,
    zone_id: str,
    hour: int,
    day_of_week: int,
    weather_rain: float = 0.0,
) -> Dict:
    zone = next((z for z in ZONES if z.zone_id == zone_id), ZONES[0])
    vec = np.asarray(
        [
            encode_single_observation(
                hour=hour,
                day_of_week=day_of_week,
                weather_rain=weather_rain,
                is_campus=1 if zone.is_campus else 0,
                is_transit_hub=1 if zone.is_transit_hub else 0,
                base_demand=zone.base_demand,
            )
        ],
        dtype=np.float64,
    )
    pred_volume = max(1, int(round(float(bundle.primary_model.predict(vec)[0]))))
    baseline_volume = max(1, int(round(float(bundle.baseline_model.predict(vec)[0]))))

    demand_level = "HIGH" if pred_volume >= 55 else "NORMAL" if pred_volume >= 28 else "LOW"
    # Higher confidence during consistent corridor profiles; reduced on strong weather uncertainty
    confidence = round(max(0.62, min(0.94, 0.91 - 0.12 * weather_rain)), 2)

    return {
        "zone_id": zone.zone_id,
        "zone_name": zone.zone_name,
        "city_code": zone.city_code,
        "hour": hour,
        "day_of_week": day_of_week,
        "predicted_rides": pred_volume,
        "baseline_ridge_rides": baseline_volume,
        "demand_level": demand_level,
        "is_peak_period": demand_level == "HIGH",
        "confidence": confidence,
        "recommended_driver_action": (
            f"Reposition nearby EV/Mini supply toward {zone.zone_name}"
            if demand_level == "HIGH"
            else f"Maintain standard patrol coverage in {zone.zone_name}"
        ),
        "model_version": MODEL_VERSION,
        "is_synthetic_model": True,
        "limitations": SYNTHETIC_LIMITATIONS,
    }


def build_heatmap(bundle: SmartDemandModelBundle, hour: int, day_of_week: int, weather_rain: float = 0.0) -> List[Dict]:
    items: List[Dict] = []
    for zone in ZONES:
        pred = predict_zone_demand(bundle, zone.zone_id, hour, day_of_week, weather_rain)
        items.append(
            {
                **pred,
                "lat": zone.lat,
                "lng": zone.lng,
                "intensity": round(min(1.0, pred["predicted_rides"] / 85.0), 3),
            }
        )
    return items
