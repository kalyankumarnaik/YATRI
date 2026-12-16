"""Deterministic synthetic ride-demand data generator for YATRI SmartDemand development."""

from dataclasses import dataclass
from typing import List
import math
import numpy as np


@dataclass(frozen=True)
class ZoneMeta:
    zone_id: str
    zone_name: str
    city_code: str
    lat: float
    lng: float
    base_demand: float
    is_campus: bool
    is_transit_hub: bool


ZONES: List[ZoneMeta] = [
    ZoneMeta("zn-blr-mgroad", "MG Road & CBD", "BLR", 12.9756, 77.6066, 36.0, False, True),
    ZoneMeta("zn-blr-indiranagar", "Indiranagar 100ft Rd", "BLR", 12.9784, 77.6408, 32.0, False, False),
    ZoneMeta("zn-blr-koramangala", "Koramangala 4th Block", "BLR", 12.9352, 77.6245, 34.0, False, False),
    ZoneMeta("zn-blr-iisc", "IISc Campus & Malleswaram", "BLR", 13.0219, 77.5671, 24.0, True, False),
    ZoneMeta("zn-hyd-hitec", "HITEC City & Mindspace", "HYD", 17.4435, 78.3772, 30.0, False, True),
    ZoneMeta("zn-del-cp", "Connaught Place Gate 4", "DEL", 28.6328, 77.2197, 38.0, False, True),
]


def generate_synthetic_records(num_days: int = 30, seed: int = 42) -> List[dict]:
    """Generate hourly synthetic demand observations (explicitly synthetic, non-production telemetry)."""
    rng = np.random.default_rng(seed)
    records: List[dict] = []

    for day in range(num_days):
        day_of_week = day % 7  # 0=Mon .. 6=Sun
        is_weekend = 1 if day_of_week >= 5 else 0
        weather_rain = float(rng.choice([0.0, 0.25, 0.7], p=[0.7, 0.2, 0.1]))

        for z_idx, zone in enumerate(ZONES):
            for hour in range(24):
                morning_peak = math.exp(-0.5 * ((hour - 9.0) / 1.6) ** 2) * (0.45 if is_weekend else 1.2)
                evening_peak = math.exp(-0.5 * ((hour - 18.5) / 1.9) ** 2) * (0.85 if is_weekend else 1.25)
                night_dip = -0.55 if (hour >= 0 and hour <= 5) else 0.0
                campus_surge = 0.22 if (zone.is_campus and not is_weekend and hour in (8, 9, 17)) else 0.0
                rain_boost = 0.32 * weather_rain

                multiplier = max(0.25, 0.8 + morning_peak + evening_peak + night_dip + campus_surge + rain_boost)
                noise = float(rng.normal(0.0, 2.4))
                volume = max(2, int(round(zone.base_demand * multiplier + noise)))

                records.append(
                    {
                        "zone_id": zone.zone_id,
                        "zone_idx": z_idx,
                        "hour": hour,
                        "day_of_week": day_of_week,
                        "is_weekend": is_weekend,
                        "weather_rain": weather_rain,
                        "is_campus": 1 if zone.is_campus else 0,
                        "is_transit_hub": 1 if zone.is_transit_hub else 0,
                        "base_demand": zone.base_demand,
                        "demand_volume": volume,
                    }
                )
    return records
