#!/usr/bin/env python3
"""Valida i file di previsione in public/forecasts/ prima della pubblicazione.

Solo stdlib, nessuna rete e nessuna credenziale: legge i JSON gia' presenti
in locale e verifica che siano completi, validi e freschi.

Uso:
    python3 scripts/validate_forecasts.py
    python  scripts/validate_forecasts.py
    python3 scripts/validate_forecasts.py --forecasts-dir public/forecasts
    python3 scripts/validate_forecasts.py --max-age-hours 12

Esce con codice 0 se tutti i controlli passano, 1 se anche uno solo fallisce.
In caso di fallimento stampa TUTTI gli errori raccolti, non solo il primo.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from datetime import datetime, timezone
from pathlib import Path

EXPECTED_LOCATIONS = [
    "lipari",
    "vulcano",
    "salina",
    "panarea",
    "stromboli",
    "filicudi",
    "alicudi",
    "milazzo",
]

MAX_AGE_HOURS_DEFAULT = 12
MIN_HOURLY_ENTRIES = 24
WAVE_HEIGHT_MIN_M = 0.0
WAVE_HEIGHT_MAX_M = 15.0


def parse_iso(value):
    """Parsa una data ISO 8601; le date senza fuso sono trattate come UTC."""
    if not isinstance(value, str) or not value.strip():
        return None
    text = value.strip()
    if text.endswith(("Z", "z")):
        text = text[:-1] + "+00:00"
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def age_hours(value, now):
    """Ore trascorse da `value` (stringa ISO) a `now`; None se non parsabile."""
    parsed = parse_iso(value)
    if parsed is None:
        return None
    return (now - parsed).total_seconds() / 3600.0


def is_valid_wave_height(value):
    """True se `value` e' un numero finito tra 0 e 15 m (i booleani non valgono)."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return False
    return math.isfinite(value) and WAVE_HEIGHT_MIN_M <= value <= WAVE_HEIGHT_MAX_M


def load_json(path, errors, label):
    """Carica un JSON; in caso di errore aggiunge un messaggio a `errors`."""
    if not path.is_file():
        errors.append(f"{label}: file mancante ({path})")
        return None
    try:
        text = path.read_text(encoding="utf-8")
    except OSError as exc:
        errors.append(f"{label}: impossibile leggere il file ({exc})")
        return None
    if not text.strip():
        errors.append(f"{label}: file vuoto")
        return None
    try:
        data = json.loads(text)
    except json.JSONDecodeError as exc:
        errors.append(f"{label}: JSON non valido ({exc})")
        return None
    return data


def check_freshness(label, value, now, max_age_hours, errors):
    """Verifica che una data ISO sia parsabile e non piu' vecchia di max_age_hours."""
    if value is None:
        errors.append(f"{label}: data mancante")
        return None
    parsed = parse_iso(value)
    if parsed is None:
        errors.append(f"{label}: data non parsabile: {value!r}")
        return None
    age = (now - parsed).total_seconds() / 3600.0
    if age < -1:
        errors.append(f"{label}: data nel futuro ({value}, {age:.1f} ore)")
        return age
    if age > max_age_hours:
        errors.append(
            f"{label}: dati vecchi di {age:.1f} ore "
            f"(limite {max_age_hours} ore, data: {value})"
        )
    return age


def validate_index(forecasts_dir, now, max_age_hours, errors):
    """Controlla public/forecasts/index.json."""
    print("index.json:")
    data = load_json(forecasts_dir / "index.json", errors, "index.json")
    if data is None:
        return
    if not isinstance(data, dict):
        errors.append("index.json: il contenuto non e' un oggetto JSON")
        return
    status = data.get("status")
    if status != "ready":
        errors.append(f"index.json: status = {status!r}, atteso 'ready'")
    else:
        print("  OK status = 'ready'")
    check_freshness("index.json updatedAt", data.get("updatedAt"), now, max_age_hours, errors)
    locations = data.get("locations")
    if not isinstance(locations, list):
        errors.append("index.json: locations mancante o non e' una lista")
        return
    missing = [loc for loc in EXPECTED_LOCATIONS if loc not in locations]
    extra = [loc for loc in locations if loc not in EXPECTED_LOCATIONS]
    if missing:
        errors.append(f"index.json: localita' mancanti: {', '.join(missing)}")
    if extra:
        errors.append(f"index.json: localita' inattese: {', '.join(extra)}")
    if not missing and not extra:
        print(f"  OK locations: le {len(EXPECTED_LOCATIONS)} localita' attese")


def validate_location(forecasts_dir, location, now, max_age_hours, errors):
    """Controlla public/forecasts/<localita>.json. Restituisce True se passa."""
    label = f"{location}.json"
    start_errors = len(errors)
    data = load_json(forecasts_dir / f"{location}.json", errors, label)
    if data is None:
        print(f"  {location}: ERRORE")
        return False
    if not isinstance(data, dict):
        errors.append(f"{label}: il contenuto non e' un oggetto JSON")
        print(f"  {location}: ERRORE")
        return False

    place = data.get("place")
    place_id = place.get("id") if isinstance(place, dict) else None
    if place_id != location:
        errors.append(f"{label}: place.id = {place_id!r}, atteso {location!r}")

    check_freshness(f"{label} fetchedAt", data.get("fetchedAt"), now, max_age_hours, errors)

    current = data.get("current")
    if not isinstance(current, dict):
        errors.append(f"{label}: current mancante o non e' un oggetto")
    else:
        wave = current.get("waveHeight")
        if not is_valid_wave_height(wave):
            errors.append(
                f"{label}: current.waveHeight non valido: {wave!r} "
                "(atteso un numero finito tra 0 e 15 m)"
            )

    hourly = data.get("hourly")
    if not isinstance(hourly, list):
        errors.append(f"{label}: hourly mancante o non e' una lista")
    else:
        if len(hourly) < MIN_HOURLY_ENTRIES:
            errors.append(
                f"{label}: hourly ha solo {len(hourly)} voci "
                f"(minimo {MIN_HOURLY_ENTRIES})"
            )
        valid = sum(
            1
            for entry in hourly
            if isinstance(entry, dict) and is_valid_wave_height(entry.get("waveHeight"))
        )
        if valid == 0:
            errors.append(f"{label}: hourly non ha nessuna waveHeight valida")
        else:
            print(f"  {location}: {len(hourly)} voci orarie, {valid} con waveHeight valida")

    if len(errors) == start_errors:
        wave = current.get("waveHeight") if isinstance(current, dict) else None
        print(f"  {location}: OK (onda attuale {wave} m)")
        return True
    print(f"  {location}: ERRORE")
    return False


def validate_open_meteo(forecasts_dir, errors):
    """Se presente, verifica che public/forecasts/open-meteo/ non sia vuota."""
    open_meteo_dir = forecasts_dir / "open-meteo"
    if not open_meteo_dir.exists():
        print("open-meteo: cartella assente (AVVISO, non bloccante)")
        return
    files = sorted(open_meteo_dir.glob("*.json"))
    if not files:
        errors.append("open-meteo: cartella presente ma vuota (nessun file .json)")
        return
    bad = []
    for path in files:
        try:
            json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            bad.append(f"{path.name} ({exc})")
    if bad:
        errors.append(f"open-meteo: file JSON non validi: {', '.join(bad)}")
        return
    print(f"open-meteo: OK ({len(files)} file JSON validi)")


def main(argv=None):
    parser = argparse.ArgumentParser(
        description="Valida i file di previsione in public/forecasts/."
    )
    parser.add_argument(
        "--forecasts-dir",
        default=None,
        help="Cartella con i JSON delle previsioni "
        "(predefinita: public/forecasts/ nella radice del repo)",
    )
    parser.add_argument(
        "--max-age-hours",
        type=float,
        default=MAX_AGE_HOURS_DEFAULT,
        help=f"Eta' massima dei dati in ore (predefinita: {MAX_AGE_HOURS_DEFAULT})",
    )
    args = parser.parse_args(argv)

    if args.forecasts_dir:
        forecasts_dir = Path(args.forecasts_dir)
    else:
        repo_root = Path(__file__).resolve().parent.parent
        forecasts_dir = repo_root / "public" / "forecasts"

    now = datetime.now(timezone.utc)
    errors: list[str] = []

    print("Validazione previsioni OndaMeteo")
    print(f"Cartella: {forecasts_dir}")
    print(f"Limite eta' dati: {args.max_age_hours} ore")
    print()

    validate_index(forecasts_dir, now, args.max_age_hours, errors)
    print()
    print("Localita':")
    ok_count = 0
    for location in EXPECTED_LOCATIONS:
        if validate_location(forecasts_dir, location, now, args.max_age_hours, errors):
            ok_count += 1
    print()
    validate_open_meteo(forecasts_dir, errors)
    print()

    if errors:
        print(f"VALIDAZIONE FALLITA: {len(errors)} errore/i")
        for error in errors:
            print(f"  - {error}")
        print("I dati NON devono essere pubblicati.")
        return 1

    print(
        f"VALIDAZIONE OK: index + {ok_count}/{len(EXPECTED_LOCATIONS)} localita' "
        "fresche e valide."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
