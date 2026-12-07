#!/usr/bin/env python3
"""Download an independent Open-Meteo marine forecast for OndaMeteo locations."""
import json
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "forecasts" / "open-meteo"
POINTS = [
    ("lipari", 38.4674, 14.9531), ("vulcano", 38.4170, 14.9590),
    ("salina", 38.5600, 14.8720), ("panarea", 38.6380, 15.0760),
    ("stromboli", 38.8000, 15.2320), ("filicudi", 38.5590, 14.5740),
    ("alicudi", 38.5390, 14.3610), ("milazzo", 38.2213, 15.2414),
]
URL = "https://marine-api.open-meteo.com/v1/marine"
WEATHER_URL = "https://api.open-meteo.com/v1/forecast"
WEATHER_DAILY = ",".join([
    "weather_code", "precipitation_sum", "precipitation_probability_max",
    "sunshine_duration", "cloud_cover_mean", "wind_speed_10m_max",
    "wind_gusts_10m_max", "wind_direction_10m_dominant",
])
HOURLY = ",".join([
    "wave_height", "wave_direction", "wave_period",
    "swell_wave_height", "swell_wave_direction", "swell_wave_period",
    "sea_surface_temperature",
])

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    session = requests.Session()
    session.headers.update({"User-Agent": "OndaMeteo/1.0 (https://ondameteo.com)"})
    successes = 0
    for place_id, lat, lon in POINTS:
        path = OUT / f"{place_id}.json"
        try:
            response = session.get(URL, params={
                "latitude": lat, "longitude": lon,
                "hourly": HOURLY, "forecast_days": 11,
                "timezone": "Europe/Rome", "length_unit": "metric",
                "cell_selection": "sea",
            }, timeout=45)
            response.raise_for_status()
            payload = response.json()
            hourly = payload.get("hourly") or {}
            times = hourly.get("time") or []
            waves = hourly.get("wave_height") or []
            if len(times) < 24 or len(waves) != len(times) or not any(v is not None for v in waves):
                raise ValueError("Risposta marina incompleta o senza onde")
            weather_daily = None
            try:
                weather_response = session.get(WEATHER_URL, params={
                    "latitude": lat, "longitude": lon,
                    "daily": WEATHER_DAILY, "forecast_days": 11,
                    "timezone": "Europe/Rome", "wind_speed_unit": "kmh",
                    "precipitation_unit": "mm",
                }, timeout=45)
                weather_response.raise_for_status()
                weather_payload = weather_response.json()
                candidate = weather_payload.get("daily") or {}
                if len(candidate.get("time") or []) >= 7:
                    weather_daily = candidate
                else:
                    print(f"Previsioni meteo giornaliere incomplete per {place_id}")
            except Exception as weather_exc:
                print(f"Open-Meteo meteo non disponibile per {place_id}: {weather_exc}")

            data = {
                "placeId": place_id,
                "source": "Open-Meteo Marine API",
                "attribution": "Dati marini: modelli ECMWF, NOAA/NCEP, DWD e Meteo-France tramite Open-Meteo",
                "fetchedAt": datetime.now(timezone.utc).isoformat(),
                "timezone": payload.get("timezone", "Europe/Rome"),
                "latitude": payload.get("latitude"),
                "longitude": payload.get("longitude"),
                "hourly": hourly,
                "weatherDaily": weather_daily,
                "weatherUnits": {"windSpeed": "km/h", "precipitation": "mm", "sunshine": "h"},
            }
            fd, temp_name = tempfile.mkstemp(prefix=path.name, suffix=".tmp", dir=OUT)
            with os.fdopen(fd, "w", encoding="utf-8") as handle:
                json.dump(data, handle, ensure_ascii=False, separators=(",", ":"))
                handle.write("\n")
            os.replace(temp_name, path)
            successes += 1
            print(f"OK Open-Meteo {place_id}: {len(times)} ore")
        except Exception as exc:
            print(f"Open-Meteo non disponibile per {place_id}: {exc}")
            # Keep the last successfully published alternative forecast.
    if successes == 0:
        raise RuntimeError("Open-Meteo non ha restituito dati validi per nessuna località")
    print(f"Open-Meteo aggiornato per {successes}/{len(POINTS)} località")

if __name__ == "__main__":
    main()
