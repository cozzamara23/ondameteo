import json
import os
import urllib.parse
import urllib.request
import urllib.error

key = os.environ.get("WEATHERAPI_KEY", "")
if not key:
    raise SystemExit("WEATHERAPI_KEY non trovato nei GitHub Secrets")

base = "https://api.weatherapi.com/v1"
for endpoint in ("forecast.json", "marine.json"):
    params = {"key": key, "q": "38.4674,14.9531", "days": 3}
    if endpoint == "forecast.json":
        params.update({"aqi": "no", "alerts": "yes", "lang": "it"})
    url = base + "/" + endpoint + "?" + urllib.parse.urlencode(params)
    request = urllib.request.Request(url, headers={"User-Agent": "OndaMeteo/1.0"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            data = json.loads(response.read().decode("utf-8"))
        days = data.get("forecast", {}).get("forecastday", [])
        hours = sum(len(day.get("hour", [])) for day in days)
        if endpoint == "forecast.json":
            print(f"METEO OK: {len(days)} giorni, {hours} ore; località {data.get('location', {}).get('name', 'Lipari')}")
        else:
            sample = next((h for d in days for h in d.get("hour", [])), {})
            fields = [f for f in ("sig_ht_mt", "swell_ht_mt", "swell_dir", "swell_period_secs", "water_temp_c") if sample.get(f) is not None]
            print(f"MARINO OK: {len(days)} giorni, {hours} ore; campi disponibili: {', '.join(fields) if fields else 'nessun campo marino atteso trovato'}")
    except urllib.error.HTTPError as error:
        try:
            payload = json.loads(error.read().decode("utf-8"))
            detail = payload.get("error", {}).get("message", "errore API")
            code = payload.get("error", {}).get("code", error.code)
        except Exception:
            detail, code = "risposta non leggibile", error.code
        print(f"{endpoint}: NON DISPONIBILE (codice {code}: {detail})")
    except Exception as error:
        print(f"{endpoint}: ERRORE DI CONNESSIONE ({type(error).__name__})")
