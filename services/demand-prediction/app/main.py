"""FastAPI application for YATRI SmartDemand ML predictions and evaluation."""

from typing import Optional
from fastapi import FastAPI, Query
from pydantic import BaseModel, Field

from .synthetic_data import ZONES
from .trainer import build_heatmap, predict_zone_demand, train_smartdemand_bundle

app = FastAPI(
    title="YATRI SmartDemand ML Service",
    version="1.2.0",
    description="Explainable ride-demand forecasting trained on documented synthetic datasets.",
)

MODEL_BUNDLE = train_smartdemand_bundle(seed=42)


class DemandPredictRequest(BaseModel):
    zone_id: str = Field(default="zn-blr-mgroad", min_length=3)
    hour: int = Field(ge=0, le=23)
    day_of_week: int = Field(ge=0, le=6)
    weather_rain: float = Field(default=0.0, ge=0.0, le=1.0)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "demand-prediction",
        "model_version": MODEL_BUNDLE.metrics["model_version"],
        "is_synthetic_model": True,
    }


@app.get("/api/v1/demand/zones")
def list_zones():
    return [
        {
            "zone_id": z.zone_id,
            "zone_name": z.zone_name,
            "city_code": z.city_code,
            "lat": z.lat,
            "lng": z.lng,
        }
        for z in ZONES
    ]


@app.get("/api/v1/demand/metrics")
def get_metrics():
    return {
        "evaluation": MODEL_BUNDLE.metrics,
        "feature_importances": MODEL_BUNDLE.feature_importances,
    }


@app.post("/api/v1/demand/predict")
def predict(req: DemandPredictRequest):
    return predict_zone_demand(
        bundle=MODEL_BUNDLE,
        zone_id=req.zone_id,
        hour=req.hour,
        day_of_week=req.day_of_week,
        weather_rain=req.weather_rain,
    )


@app.get("/api/v1/demand/heatmap")
def heatmap(
    hour: int = Query(default=9, ge=0, le=23),
    day_of_week: int = Query(default=2, ge=0, le=6),
    weather_rain: float = Query(default=0.0, ge=0.0, le=1.0),
    city_code: Optional[str] = Query(default=None),
):
    zones = build_heatmap(MODEL_BUNDLE, hour=hour, day_of_week=day_of_week, weather_rain=weather_rain)
    if city_code:
        zones = [z for z in zones if z["city_code"] == city_code.upper()]
    return {
        "hour": hour,
        "day_of_week": day_of_week,
        "model_version": MODEL_BUNDLE.metrics["model_version"],
        "is_synthetic_model": True,
        "zones": zones,
    }
