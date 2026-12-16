"""Automated Pytest evaluation suite for YATRI SmartDemand ML."""

from fastapi.testclient import TestClient

from app.main import MODEL_BUNDLE, app
from app.synthetic_data import ZONES, generate_synthetic_records


client = TestClient(app)


def test_synthetic_generator_covers_all_zones():
    rows = generate_synthetic_records(num_days=5, seed=42)
    assert len(rows) == 5 * 24 * len(ZONES)
    assert all(r["demand_volume"] >= 2 for r in rows)


def test_gradient_boosting_outperforms_linear_ridge_baseline():
    m = MODEL_BUNDLE.metrics
    assert m["dataset_type"] == "SYNTHETIC_DEVELOPMENT"
    assert m["primary_r2"] > 0.85
    assert m["primary_mae"] < m["baseline_ridge_mae"]
    assert "synthetic" in m["limitations"].lower()


def test_predict_peak_vs_offpeak_and_heatmap_api():
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["is_synthetic_model"] is True

    peak = client.post(
        "/api/v1/demand/predict",
        json={"zone_id": "zn-blr-mgroad", "hour": 9, "day_of_week": 2, "weather_rain": 0.5},
    )
    assert peak.status_code == 200
    peak_data = peak.json()

    off_peak = client.post(
        "/api/v1/demand/predict",
        json={"zone_id": "zn-blr-mgroad", "hour": 3, "day_of_week": 2, "weather_rain": 0.0},
    )
    assert off_peak.status_code == 200
    assert peak_data["predicted_rides"] > off_peak.json()["predicted_rides"]
    assert 0.5 <= peak_data["confidence"] <= 1.0
    assert peak_data["is_synthetic_model"] is True

    hm = client.get("/api/v1/demand/heatmap?hour=18&day_of_week=4&city_code=BLR")
    assert hm.status_code == 200
    assert len(hm.json()["zones"]) == 4


def test_invalid_hour_rejected():
    bad = client.post(
        "/api/v1/demand/predict",
        json={"zone_id": "zn-blr-mgroad", "hour": 29, "day_of_week": 1},
    )
    assert bad.status_code == 422
