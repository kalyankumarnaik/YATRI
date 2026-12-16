"""Feature engineering helpers for YATRI SmartDemand ML."""

import math
from typing import Dict, Iterable, List, Tuple
import numpy as np

FEATURE_NAMES: List[str] = [
    "hour_sin",
    "hour_cos",
    "dow_sin",
    "dow_cos",
    "is_weekend",
    "is_peak_hour",
    "weather_rain",
    "is_campus",
    "is_transit_hub",
    "base_demand",
    "rain_x_base",
]


def encode_single_observation(
    hour: int,
    day_of_week: int,
    weather_rain: float,
    is_campus: int,
    is_transit_hub: int,
    base_demand: float,
) -> List[float]:
    hour_rad = 2.0 * math.pi * (hour % 24) / 24.0
    dow_rad = 2.0 * math.pi * (day_of_week % 7) / 7.0
    is_weekend = 1.0 if (day_of_week % 7) >= 5 else 0.0
    is_peak_hour = 1.0 if (8 <= hour <= 10 or 17 <= hour <= 20) else 0.0
    return [
        round(math.sin(hour_rad), 6),
        round(math.cos(hour_rad), 6),
        round(math.sin(dow_rad), 6),
        round(math.cos(dow_rad), 6),
        is_weekend,
        is_peak_hour,
        float(weather_rain),
        float(is_campus),
        float(is_transit_hub),
        float(base_demand),
        float(weather_rain) * float(base_demand),
    ]


def build_feature_matrix(records: Iterable[Dict]) -> Tuple[np.ndarray, np.ndarray]:
    x_rows: List[List[float]] = []
    y_rows: List[float] = []
    for rec in records:
        x_rows.append(
            encode_single_observation(
                hour=int(rec["hour"]),
                day_of_week=int(rec["day_of_week"]),
                weather_rain=float(rec["weather_rain"]),
                is_campus=int(rec["is_campus"]),
                is_transit_hub=int(rec["is_transit_hub"]),
                base_demand=float(rec["base_demand"]),
            )
        )
        y_rows.append(float(rec["demand_volume"]))
    return np.asarray(x_rows, dtype=np.float64), np.asarray(y_rows, dtype=np.float64)
