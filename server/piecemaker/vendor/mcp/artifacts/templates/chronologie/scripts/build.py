"""Call artifacts.ArtifactTemplates.run to make data.js from a JSON or CSV event file."""
from datetime import date
import csv
import json
import os
import re
import sys

DATE = re.compile(r"^\d{4}(-\d{2}(-\d{2})?)?$")
TYPES = {"fait", "procedure", "echeance"}


def read(path):
    if path.lower().endswith(".csv"):
        with open(path, encoding="utf-8-sig", newline="") as handle:
            header = handle.readline()
            handle.seek(0)
            reader = csv.DictReader(handle, delimiter=";" if ";" in header else ",", strict=True)
            if not header.strip():
                raise ValueError("empty CSV file. Add a header with date and titre")
            missing = [key for key in ("date", "titre") if key not in reader.fieldnames]
            if missing:
                raise ValueError(f"missing columns: {', '.join(missing)}. Columns found: {', '.join(reader.fieldnames)}")
            return list(reader)
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def field(row, key):
    value = row.get(key)
    return "" if value is None else str(value).strip()


def valid_date(value):
    try:
        date.fromisoformat(value + "-01" * (2 - value.count("-")))
        return True
    except ValueError:
        return False


def main(argv):
    if len(argv) != 1:
        print("Usage: build.py <file.json|file.csv>", file=sys.stderr)
        return 2
    try:
        rows = read(argv[0])
    except OSError as error:
        print(f"Cannot read {argv[0]}: {error.strerror}. Give a path relative to the case folder.", file=sys.stderr)
        return 1
    except UnicodeError:
        print(f"{argv[0]}: not UTF-8. Save the file in UTF-8.", file=sys.stderr)
        return 1
    except json.JSONDecodeError as error:
        print(f"{argv[0]}: invalid JSON at line {error.lineno}, column {error.colno}.", file=sys.stderr)
        return 1
    except csv.Error as error:
        print(f"{argv[0]}: invalid CSV: {error}.", file=sys.stderr)
        return 1
    except ValueError as error:
        print(f"{argv[0]}: {error}.", file=sys.stderr)
        return 1
    if not isinstance(rows, list):
        print(f"{argv[0]}: expected a JSON array of objects.", file=sys.stderr)
        return 1
    events, errors = [], []
    for index, row in enumerate(rows, 1):
        if not isinstance(row, dict):
            errors.append(f"Event {index}: expected an object. Got {json.dumps(row)}.")
            continue
        day = field(row, "date")
        title = field(row, "titre")
        kind = field(row, "type") or "fait"
        if not day:
            errors.append(f"Event {index}: date is missing.")
        elif not DATE.fullmatch(day):
            errors.append(f"Event {index}: invalid date {day!r}. Use YYYY, YYYY-MM or YYYY-MM-DD.")
        elif not valid_date(day):
            errors.append(f"Event {index}: date {day!r} does not exist.")
        if not title:
            errors.append(f"Event {index}: titre is missing.")
        if kind not in TYPES:
            errors.append(f"Event {index}: invalid type {kind!r}. Use fait, procedure or echeance.")
        events.append({
            "date": day,
            "titre": title,
            "piece": field(row, "piece") or None,
            "detail": field(row, "detail") or None,
            "type": kind,
        })
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    events.sort(key=lambda event: event["date"])
    out = os.environ.get("PIECEMAKER_ARTIFACT_OUT", os.path.join("Artifacts", "chronologie"))
    os.makedirs(out, exist_ok=True)
    target = os.path.join(out, "data.js")
    with open(target, "w", encoding="utf-8") as handle:
        handle.write("window.CHRONOLOGIE = ")
        json.dump(events, handle, ensure_ascii=False, indent=1)
        handle.write(";\n")
    relative = os.path.relpath(target, os.environ.get("PIECEMAKER_CASE", ".")).replace(os.sep, "/")
    url = os.environ.get("PIECEMAKER_ARTIFACT_URL")
    params = {"url": url} if url else {"type_url": "piecemaker://template/chronologie"}
    params["files"] = {"data.js": relative}
    print(f"Wrote {relative}. Events: {len(events)}.")
    print(f"Call artifacts.Artifact.publish with {json.dumps(params)}.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
