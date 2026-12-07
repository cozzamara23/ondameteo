#!/usr/bin/env python3
"""Build static OndaMeteo forecast JSON files from Copernicus Marine and MET Norway.

No credentials or API requests are made by the browser. Secrets are read only from
GitHub Actions environment variables. Existing forecast files are kept if the
marine download/validation fails.
"""
from __future__ import annotations

import json
import math
import os
import sys
import tempfile
import time
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import copernicusmarine
import numpy as np
import pandas as pd
import requests
import xarray as xr

ROOT = Path(__file__).resolve().parents[1]
FORECAST_DIR = ROOT / "public" / "forecasts"
DATASET_ID = "cmems_mod_med_wav_anfc_4.2km_PT1H-i"
PRODUCT_ID = "MEDSEA_ANALYSISFORECAST_WAV_006_017"
PRODUCT_DOI = "10.48670/mds-00373"
SST_DATASET_ID = "SST_MED_SST_L4_NRT_OBSERVATIONS_010_004_c_V2"
SST_PRODUCT_ID = "SST_MED_SST_L4_NRT_OBSERVATIONS_010_004"
SST_PRODUCT_DOI = "10.48670/moi-00172"
SST_VARIABLE = "analysed_sst"
METNO_URL = "https://api.met.no/weatherapi/locationforecast/2.0/compact"
LOCAL_TZ = ZoneInfo("Europe/Rome")
KNOTS_PER_MS = 1.94384

POINTS = [
    {"id": "lipari", "name": "Lipari", "admin1": "Isole Eolie", "lat": 38.4674, "lon": 14.9531},
    {"id": "vulcano", "name": "Vulcano", "admin1": "Isole Eolie", "lat": 38.4170, "lon": 14.9590},
    {"id": "salina", "name": "Salina", "admin1": "Isole Eolie", "lat": 38.5600, "lon": 14.8720},
    {"id": "panarea", "name": "Panarea", "admin1": "Isole Eolie", "lat": 38.6380, "lon": 15.0760},
    {"id": "stromboli", "name": "Stromboli", "admin1": "Isole Eolie", "lat": 38.8000, "lon": 15.2320},
    {"id": "filicudi", "name": "Filicudi", "admin1": "Isole Eolie", "lat": 38.5590, "lon": 14.5740},
    {"id": "alicudi", "name": "Alicudi", "admin1": "Isole Eolie", "lat": 38.5390, "lon": 14.3610},
    {"id": "milazzo", "name": "Milazzo", "admin1": "Sicilia", "lat": 38.2213, "lon": 15.2414},
]

WAVE_VARIABLES = [
    "VHM0", "VTM02", "VTPK", "VMDR",
    "VHM0_WW", "VTM01_WW", "VMDR_WW",
    "VHM0_SW1", "VTM01_SW1", "VMDR_SW1",
    "VHM0_SW2", "VTM01_SW2", "VMDR_SW2",
]


def as_float(value):
    try:
        number = float(value)
        return number if math.isfinite(number) else None
    except (TypeError, ValueError):
        return None


def local_iso(value) -> str:
    stamp = pd.Timestamp(value)
    if stamp.tzinfo is None:
        stamp = stamp.tz_localize("UTC")
    return stamp.tz_convert(LOCAL_TZ).strftime("%Y-%m-%dT%H:%M")


def distance_km(lat1, lon1, lat2, lon2):
    radius = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * radius * math.asin(math.sqrt(a))


def find_coord_name(dataset, candidates):
    for name in candidates:
        if name in dataset.coords:
            return name
    raise RuntimeError(f"Coordinate non trovata: {candidates}")


def download_marine_subset(output_dir: Path) -> Path:
    now = datetime.now(timezone.utc)
    start = (now - timedelta(days=1)).date().isoformat()
    end = (now + timedelta(days=10)).date().isoformat()
    min_lat = min(p["lat"] for p in POINTS) - 0.12
    max_lat = max(p["lat"] for p in POINTS) + 0.12
    min_lon = min(p["lon"] for p in POINTS) - 0.12
    max_lon = max(p["lon"] for p in POINTS) + 0.12

    result = copernicusmarine.subset(
        dataset_id=DATASET_ID,
        variables=WAVE_VARIABLES,
        minimum_longitude=min_lon,
        maximum_longitude=max_lon,
        minimum_latitude=min_lat,
        maximum_latitude=max_lat,
        start_datetime=start,
        end_datetime=end,
        coordinates_selection_method="outside",
        output_directory=str(output_dir),
        output_filename="aeolie_waves.nc",
        disable_progress_bar=True,
    )
    candidate = getattr(result, "file_path", None)
    if candidate and Path(candidate).exists():
        return Path(candidate)
    files = sorted(output_dir.glob("*.nc"))
    if not files:
        raise RuntimeError("Copernicus Marine non ha prodotto un file NetCDF")
    return files[0]


def download_sst_subset(output_dir: Path) -> Path:
    """Scarica l'ultima analisi satellitare giornaliera della temperatura superficiale."""
    now = datetime.now(timezone.utc)
    start = (now - timedelta(days=5)).date().isoformat()
    end = now.date().isoformat()
    min_lat = min(p["lat"] for p in POINTS) - 0.12
    max_lat = max(p["lat"] for p in POINTS) + 0.12
    min_lon = min(p["lon"] for p in POINTS) - 0.12
    max_lon = max(p["lon"] for p in POINTS) + 0.12
    result = copernicusmarine.subset(
        dataset_id=SST_DATASET_ID, variables=[SST_VARIABLE],
        minimum_longitude=min_lon, maximum_longitude=max_lon,
        minimum_latitude=min_lat, maximum_latitude=max_lat,
        start_datetime=start, end_datetime=end,
        coordinates_selection_method="inside",
        output_directory=str(output_dir), output_filename="aeolie_sst.nc",
        disable_progress_bar=True,
    )
    candidate = getattr(result, "file_path", None)
    if candidate and Path(candidate).exists():
        return Path(candidate)
    candidate = output_dir / "aeolie_sst.nc"
    if candidate.exists():
        return candidate
    raise RuntimeError("Copernicus Marine non ha prodotto il file NetCDF della temperatura del mare")


def extract_sst_for_point(dataset, point, lat_name, lon_name):
    """Estrae l'ultima SST valida dalla cella marina più vicina alla località."""
    variable = dataset[SST_VARIABLE]
    time_dim = next((d for d in variable.dims if "time" in d.lower()), None)
    if time_dim:
        times = dataset[time_dim].values
        time_index = len(times) - 1
        field = variable.isel({time_dim: time_index}).squeeze()
        observed_at = local_iso(times[time_index])
    else:
        field = variable.squeeze()
        observed_at = None
    lat_values = np.asarray(dataset[lat_name].values)
    lon_values = np.asarray(dataset[lon_name].values)
    values = np.asarray(field.values)
    if values.ndim != 2:
        raise RuntimeError(f"Dimensioni griglia SST inattese: {values.shape}")
    candidates = np.argwhere(np.isfinite(values))
    if not len(candidates):
        raise RuntimeError(f"Nessun valore SST valido per {point['id']}")
    best = None
    for yi, xi in candidates:
        distance = distance_km(point["lat"], point["lon"], float(lat_values[yi]), float(lon_values[xi]))
        if best is None or distance < best[0]:
            best = (distance, int(yi), int(xi))
    if best[0] > 40:
        raise RuntimeError(f"Cella SST troppo distante da {point['id']}: {best[0]:.1f} km")
    value = as_float(values[best[1], best[2]])
    if value is None:
        raise RuntimeError(f"Temperatura SST non valida per {point['id']}")
    temperature_c = value - 273.15 if value > 150 else value
    return {
        "temperature": round(temperature_c, 1),
        "observedAt": observed_at,
        "gridPoint": {"latitude": float(lat_values[best[1]]), "longitude": float(lon_values[best[2]]), "distanceKm": round(best[0], 2)},
    }


def select_ocean_cell(dataset, point, lat_name, lon_name):
    lat_values = np.asarray(dataset[lat_name].values)
    lon_values = np.asarray(dataset[lon_name].values)
    if lat_values.ndim != 1 or lon_values.ndim != 1:
        raise RuntimeError("La griglia Copernicus non è una griglia lat/lon 1D attesa")

    wave = dataset["VHM0"]
    time_dim = "time" if "time" in wave.dims else next((d for d in wave.dims if "time" in d.lower()), None)
    first = wave.isel({time_dim: 0}).squeeze() if time_dim else wave.squeeze()
    valid = np.isfinite(np.asarray(first.values))
    if valid.ndim != 2:
        raise RuntimeError(f"Dimensioni griglia onde inattese: {valid.shape}")

    lat_dim = dataset[lat_name].dims[0]
    lon_dim = dataset[lon_name].dims[0]
    candidates = np.argwhere(valid)
    if not len(candidates):
        raise RuntimeError("Nessun punto marino valido nel sottoinsieme Copernicus")

    best = None
    for yi, xi in candidates:
        distance = distance_km(point["lat"], point["lon"], float(lat_values[yi]), float(lon_values[xi]))
        if best is None or distance < best[0]:
            best = (distance, int(yi), int(xi))
    return best[1], best[2], lat_dim, lon_dim, float(lat_values[best[1]]), float(lon_values[best[2]]), best[0]


def extract_wave_rows(dataset, point, lat_name, lon_name):
    yi, xi, lat_dim, lon_dim, grid_lat, grid_lon, distance = select_ocean_cell(
        dataset, point, lat_name, lon_name
    )
    times = dataset["time"].values
    rows = []
    for index, timestamp in enumerate(times):
        row = {"time": local_iso(timestamp)}
        for variable in WAVE_VARIABLES:
            if variable not in dataset.variables:
                row[variable] = None
                continue
            series = dataset[variable].isel({lat_dim: yi, lon_dim: xi})
            if "time" in series.dims:
                value = series.isel(time=index).values
            else:
                value = series.values
            row[variable] = as_float(np.asarray(value).squeeze())
        if row.get("VHM0") is not None:
            rows.append(row)
    if len(rows) < 12:
        raise RuntimeError(f"Dati Copernicus insufficienti per {point['id']}: {len(rows)} ore valide")
    return rows, {"latitude": grid_lat, "longitude": grid_lon, "distanceKm": round(distance, 2)}


def wmo_from_symbol(symbol):
    value = str(symbol or "")
    if not value:
        return None
    if "thunder" in value:
        return 95
    if "heavyrain" in value:
        return 65
    if "rainshowers" in value:
        return 82
    if "lightrainshowers" in value:
        return 80
    if "rain" in value:
        return 61
    if "heavysnow" in value:
        return 75
    if "lightsnow" in value:
        return 71
    if "snowshowers" in value:
        return 85
    if "snow" in value:
        return 73
    if "sleet" in value:
        return 66
    if "fog" in value:
        return 45
    if value.startswith("cloudy"):
        return 3
    if value.startswith("partlycloudy"):
        return 2
    if value.startswith("fair"):
        return 1
    if value.startswith("clearsky"):
        return 0
    return 3


def parse_metno_rows(payload):
    rows = []
    for entry in payload.get("properties", {}).get("timeseries", []):
        details = entry.get("data", {}).get("instant", {}).get("details", {})
        next_period = entry.get("data", {}).get("next_1_hours") or entry.get("data", {}).get("next_6_hours") or {}
        next_details = next_period.get("details", {})
        symbol = next_period.get("summary", {}).get("symbol_code")
        stamp = pd.Timestamp(entry["time"])
        rows.append({
            "timeUtc": stamp.isoformat(),
            "time": local_iso(stamp),
            "airTemp": as_float(details.get("air_temperature")),
            "windSpeed": None if details.get("wind_speed") is None else round(float(details["wind_speed"]) * KNOTS_PER_MS, 2),
            "windGusts": None if details.get("wind_speed_of_gust") is None else round(float(details["wind_speed_of_gust"]) * KNOTS_PER_MS, 2),
            "windDirection": as_float(details.get("wind_from_direction")),
            "pressure": as_float(details.get("air_pressure_at_sea_level")),
            "cloudCover": as_float(details.get("cloud_area_fraction")),
            "humidity": as_float(details.get("relative_humidity")),
            "precipitation": as_float(next_details.get("precipitation_amount")),
            "weatherCode": wmo_from_symbol(symbol),
        })
    return rows


def expires_at_from_headers(headers, fetched_at):
    expires = headers.get("Expires")
    if expires:
        try:
            parsed = parsedate_to_datetime(expires)
            if parsed.tzinfo is None:
                parsed = parsed.replace(tzinfo=timezone.utc)
            return parsed.astimezone(timezone.utc).isoformat()
        except (TypeError, ValueError, OverflowError):
            pass
    cache_control = headers.get("Cache-Control", "")
    for item in cache_control.split(","):
        item = item.strip().lower()
        if item.startswith("max-age="):
            try:
                return (fetched_at + timedelta(seconds=int(item.split("=", 1)[1]))).isoformat()
            except ValueError:
                pass
    # The scheduled job runs twice daily; this conservative fallback avoids
    # repeated identical requests during the same update window.
    return (fetched_at + timedelta(hours=12)).isoformat()


def fetch_metno_rows(point, previous_report, session, user_agent):
    now = datetime.now(timezone.utc)
    old_cache = (previous_report or {}).get("sourceCache", {})
    old_rows = old_cache.get("metnoRows") or []
    old_expiry = old_cache.get("metnoExpiresAt")
    if old_rows and old_expiry:
        try:
            if datetime.fromisoformat(old_expiry.replace("Z", "+00:00")) > now:
                return old_rows, old_cache
        except ValueError:
            pass

    url = f"{METNO_URL}?lat={point['lat']:.4f}&lon={point['lon']:.4f}"
    headers = {
        "User-Agent": user_agent,
        "Accept": "application/json",
        "Accept-Encoding": "gzip, deflate",
    }
    if old_cache.get("metnoLastModified"):
        headers["If-Modified-Since"] = old_cache["metnoLastModified"]

    response = session.get(url, headers=headers, timeout=30)
    if response.status_code == 304 and old_rows:
        fetched_at = datetime.now(timezone.utc)
        new_cache = {
            "metnoRows": old_rows,
            "metnoExpiresAt": expires_at_from_headers(response.headers, fetched_at),
            "metnoLastModified": response.headers.get("Last-Modified") or old_cache.get("metnoLastModified"),
        }
        return old_rows, new_cache
    response.raise_for_status()
    payload = response.json()
    rows = parse_metno_rows(payload)
    if not rows:
        raise RuntimeError(f"MET Norway non ha restituito dati per {point['id']}")
    fetched_at = datetime.now(timezone.utc)
    cache = {
        "metnoRows": rows,
        "metnoExpiresAt": expires_at_from_headers(response.headers, fetched_at),
        "metnoLastModified": response.headers.get("Last-Modified"),
    }
    return rows, cache


def nearest_weather_row(rows, time_value):
    if not rows:
        return None
    target = pd.Timestamp(time_value)
    return min(rows, key=lambda row: abs((pd.Timestamp(row["time"]) - target).total_seconds()))


def build_report(point, wave_rows, grid_point, weather_rows, source_cache, fetched_at, water_temp=None, weather_stale=False):
    hourly = []
    for wave in wave_rows:
        weather = nearest_weather_row(weather_rows, wave["time"])
        if weather and abs((pd.Timestamp(weather["time"]) - pd.Timestamp(wave["time"])).total_seconds()) > 4 * 3600:
            weather = None
        hourly.append({
            "time": wave["time"],
            "waveHeight": wave.get("VHM0"),
            "wavePeriod": wave.get("VTM02") or wave.get("VTPK"),
            "waveDirection": wave.get("VMDR"),
            "swellHeight": wave.get("VHM0_SW1"),
            "swellPeriod": wave.get("VTM01_SW1"),
            "swellDirection": wave.get("VMDR_SW1"),
            "windWaveHeight": wave.get("VHM0_WW"),
            "waterTemp": water_temp.get("temperature") if water_temp and wave["time"][:10] == (water_temp.get("observedAt") or "")[:10] else None,
            "windSpeed": weather.get("windSpeed") if weather else None,
            "windDirection": weather.get("windDirection") if weather else None,
            "airTemp": weather.get("airTemp") if weather else None,
            "precipitation": weather.get("precipitation") if weather else None,
        })

    now_local = datetime.now(LOCAL_TZ).replace(minute=0, second=0, microsecond=0)
    current_key = now_local.strftime("%Y-%m-%dT%H:00")
    current_index = min(range(len(hourly)), key=lambda i: abs((pd.Timestamp(hourly[i]["time"]) - pd.Timestamp(current_key)).total_seconds()))
    current_row = hourly[current_index]
    current_weather = nearest_weather_row(weather_rows, current_key)
    if current_weather and abs((pd.Timestamp(current_weather["time"]) - pd.Timestamp(current_key)).total_seconds()) > 4 * 3600:
        current_weather = None

    daily_map = {}
    for row in hourly:
        day = row["time"][:10]
        daily_map.setdefault(day, []).append(row)
    daily = []
    for day, rows in sorted(daily_map.items()):
        heights = [r["waveHeight"] for r in rows if r["waveHeight"] is not None]
        periods = [r["wavePeriod"] for r in rows if r["wavePeriod"] is not None]
        winds = [r["windSpeed"] for r in rows if r["windSpeed"] is not None]
        air = [r["airTemp"] for r in rows if r["airTemp"] is not None]
        daily.append({
            "date": day,
            "waveHeightMax": max(heights) if heights else None,
            "waveHeightMin": min(heights) if heights else None,
            "wavePeriodMax": max(periods) if periods else None,
            "waterMax": next((r["waterTemp"] for r in rows if r.get("waterTemp") is not None), None),
            "windMax": max(winds) if winds else None,
            "windDirection": next((r["windDirection"] for r in rows if r["windSpeed"] == max(winds)), None) if winds else None,
            "airMax": max(air) if air else None,
            "airMin": min(air) if air else None,
            "weatherCode": next((r["weatherCode"] for r in weather_rows if r["time"][:10] == day), None),
            "sunset": None,
        })

    current = {
        "time": current_row["time"],
        "waveHeight": current_row["waveHeight"],
        "wavePeriod": current_row["wavePeriod"],
        "waveDirection": current_row["waveDirection"],
        "swellHeight": current_row["swellHeight"],
        "swellPeriod": current_row["swellPeriod"],
        "swellDirection": current_row["swellDirection"],
        "windWaveHeight": current_row["windWaveHeight"],
        "waterTemp": water_temp.get("temperature") if water_temp else None,
        "waterTempObservedAt": water_temp.get("observedAt") if water_temp else None,
        "windSpeed": current_weather.get("windSpeed") if current_weather else current_row["windSpeed"],
        "windGusts": current_weather.get("windGusts") if current_weather else None,
        "windDirection": current_weather.get("windDirection") if current_weather else current_row["windDirection"],
        "airTemp": current_weather.get("airTemp") if current_weather else current_row["airTemp"],
        "weatherCode": current_weather.get("weatherCode") if current_weather else None,
        "cloudCover": current_weather.get("cloudCover") if current_weather else None,
        "pressure": current_weather.get("pressure") if current_weather else None,
        "humidity": current_weather.get("humidity") if current_weather else None,
        "precipitation": current_weather.get("precipitation") if current_weather else current_row["precipitation"],
    }

    place = {
        "id": point["id"], "name": point["name"], "admin1": point["admin1"], "country": "Italia",
        "latitude": point["lat"], "longitude": point["lon"],
    }
    return {
        "place": place,
        "fetchedAt": fetched_at.isoformat(),
        "updatedAt": current["time"],
        "current": current,
        "hourly": hourly,
        "daily": daily,
        "partial": {
            "marine": False,
            "weather": not bool(weather_rows),
            "weatherStale": bool(weather_stale),
            "marineStale": False,
            "pending": False,
        },
        "marineInfo": {
            "source": "Copernicus Marine",
            "productId": PRODUCT_ID,
            "datasetId": DATASET_ID,
            "doi": PRODUCT_DOI,
            "gridPoint": grid_point,
        },
        "weatherInfo": {
            "source": "MET Norway Locationforecast 2.0" if weather_rows else None,
            "attribution": "MET Norway data under CC BY 4.0" if weather_rows else None,
        },
        "waterTempInfo": {
            "source": "Copernicus Marine satellite SST analysis" if water_temp else None,
            "productId": SST_PRODUCT_ID if water_temp else None,
            "datasetId": SST_DATASET_ID if water_temp else None,
            "doi": SST_PRODUCT_DOI if water_temp else None,
            "observedAt": water_temp.get("observedAt") if water_temp else None,
            "gridPoint": water_temp.get("gridPoint") if water_temp else None,
            "kind": "daily_observation" if water_temp else None,
        },
        "sourceCache": source_cache,
    }


def validate_report(report, point):
    if report.get("place", {}).get("id") != point["id"]:
        raise RuntimeError(f"Località errata nel report {point['id']}")
    hours = report.get("hourly") or []
    valid_waves = [r for r in hours if as_float(r.get("waveHeight")) is not None]
    if len(valid_waves) < 12:
        raise RuntimeError(f"Report non valido per {point['id']}: meno di 12 ore con onde")
    if not report.get("fetchedAt") or not report.get("marineInfo", {}).get("doi"):
        raise RuntimeError(f"Metadati sorgente mancanti per {point['id']}")


def main():
    contact = os.environ.get("METNO_CONTACT", "").strip()
    if not contact:
        raise RuntimeError("Impostare METNO_CONTACT (email o pagina contatti pubblica) nei GitHub Actions Secrets")
    user_agent = f"OndaMeteo/1.0 (https://ondameteo.com; {contact})"

    FORECAST_DIR.mkdir(parents=True, exist_ok=True)
    fetched_at = datetime.now(timezone.utc)
    session = requests.Session()

    with tempfile.TemporaryDirectory(prefix="ondameteo-cmems-") as temp_dir:
        temp_path = Path(temp_dir)
        netcdf_path = download_marine_subset(temp_path)
        sst_by_point = {}
        try:
            sst_path = download_sst_subset(temp_path)
            with xr.open_dataset(sst_path) as sst_dataset:
                sst_lat = find_coord_name(sst_dataset, ["latitude", "lat"])
                sst_lon = find_coord_name(sst_dataset, ["longitude", "lon"])
                for point in POINTS:
                    try:
                        sst_by_point[point["id"]] = extract_sst_for_point(sst_dataset, point, sst_lat, sst_lon)
                        print("OK SST " + point["name"] + ": " + str(sst_by_point[point["id"]]["temperature"]) + " °C")
                    except Exception as error:
                        print("SST non disponibile per " + point["id"] + ": " + str(error), file=sys.stderr)
        except Exception as error:
            print("Copernicus SST non disponibile: " + str(error), file=sys.stderr)

        with xr.open_dataset(netcdf_path) as dataset:
            lat_name = find_coord_name(dataset, ["latitude", "lat"])
            lon_name = find_coord_name(dataset, ["longitude", "lon"])
            reports_to_write = []
            for point in POINTS:
                output_path = FORECAST_DIR / f"{point['id']}.json"
                previous = None
                if output_path.exists():
                    try:
                        previous = json.loads(output_path.read_text(encoding="utf-8"))
                    except (OSError, json.JSONDecodeError):
                        previous = None

                wave_rows, grid_point = extract_wave_rows(dataset, point, lat_name, lon_name)
                weather_rows = []
                source_cache = {}
                weather_stale = False
                try:
                    weather_rows, source_cache = fetch_metno_rows(point, previous, session, user_agent)
                except Exception as error:  # Marine data remain useful if the weather feed is temporarily down.
                    print(f"MET Norway non disponibile per {point['id']}: {error}", file=sys.stderr)
                    old_cache = (previous or {}).get("sourceCache", {})
                    weather_rows = old_cache.get("metnoRows", [])
                    source_cache = old_cache
                    weather_stale = bool(weather_rows)
                report = build_report(point, wave_rows, grid_point, weather_rows, source_cache, fetched_at, sst_by_point.get(point["id"]), weather_stale)
                validate_report(report, point)
                reports_to_write.append((output_path, report))
                print(f"OK {point['name']}: {len(wave_rows)} ore, griglia a {grid_point['distanceKm']} km")
                time.sleep(1.0)  # spread MET Norway requests; total remains far below 20 req/s

            # Publish the set only after every location has passed validation.
            for output_path, report in reports_to_write:
                temporary = output_path.with_suffix(".json.tmp")
                temporary.write_text(json.dumps(report, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
                temporary.replace(output_path)

    index = {
        "schemaVersion": 1,
        "status": "ready",
        "updatedAt": fetched_at.isoformat(),
        "sources": [
            {"name": "Copernicus Marine Service Information", "product": PRODUCT_ID, "dataset": DATASET_ID, "doi": PRODUCT_DOI},
            {"name": "MET Norway Locationforecast 2.0", "license": "CC BY 4.0"},
            {"name": "Copernicus Marine satellite SST analysis", "product": SST_PRODUCT_ID, "dataset": SST_DATASET_ID, "doi": SST_PRODUCT_DOI},
        ],
        "locations": [point["id"] for point in POINTS],
    }
    (FORECAST_DIR / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
