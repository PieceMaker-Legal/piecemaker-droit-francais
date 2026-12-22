#!/usr/bin/env python3
"""
Convert & Scan Pipeline — orchestrates document conversion and PII scanning.

This script chains smart_converter.py (conversion to Markdown) and
scanner_worker.py (PII scanning) for batch processing of multiple documents.

Usage:
    python3 convert_and_scan_pipeline.py <file1> [file2 ...] -o <output_dir> --database <auth.db> [options] < case-mapping

Options:
    -o, --output DIR       Output directory for all generated files
    --database PATH        PieceMaker database; codes held by every case are reserved
    --engine ENGINE        Conversion engine: auto|markitdown|small (default: auto)

Progress Format:
    PROGRESS:CONVERT:percentage:current:total    (Phase 1: Converting documents)
    PROGRESS:SCAN:percentage:current:total       (Phase 2: Scanning for PII)
    MAPPING:<json>                               (merged case mapping, written to the database by PieceMaker)
    CONVERSION_FAILED:<json>                     ({"file", "reason"} per document that could not be converted; the run continues)

Persistent Output Structure:
    {output_dir}/
    ├── document1.md
    ├── document2.md
    └── .piecemaker/anonymization-state.json

The per-document sensitive maps are transient scanner payloads. They are
created in a private temporary directory, merged into the case mapping sent
back on stdout, then removed automatically. No mapping file is written.

Exit Codes:
    0: Run finished; documents that could not be converted are reported, never abort the run
    1: Scans ran but none could be merged
"""

import sys
import os
import time
import argparse
import subprocess
import json
import hashlib
import sqlite3
import tempfile
import unicodedata
import re
from collections import Counter
from contextlib import closing
from pathlib import Path
from typing import List, Optional, Tuple, Dict, Set

from smart_converter import ocr_available, needs_ocr
from legal_forms import (
    _FORM_NATIONALITY,
    cluster_indexes_by_stem,
    company_key,
    extract_legal_form,
    resolve_company_occurrences,
)
from scan_utils import normalize_document_date


EXIT_OCR_REQUIRED = 3
GLINER_CHUNK_SIZE = 384
GLINER_CHUNK_OVERLAP = 64
GLINER_WORD_RE = re.compile(
    r"(?:https?://[^\s]+|www\.[^\s]+)|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|@[a-z0-9_]+|\w+(?:[-_]\w+)*|\S",
    re.IGNORECASE,
)


def print_progress(phase: str, current: int, total: int) -> None:
    """Print standardized progress message.

    Args:
        phase: 'CONVERT' or 'SCAN'
        current: Current file index (1-based)
        total: Total number of files
    """
    percentage = int((current / total) * 100)
    print(f"PROGRESS:{phase}:{percentage}:{current}:{total}", flush=True)


def start_scanner_worker() -> Optional[subprocess.Popen]:
    """Start the long-lived scanner worker subprocess.

    The worker loads the GLiNER2 model once and stays alive to process
    multiple files via a JSON-line stdin/stdout protocol.  Launch this at the
    start of the pipeline so model loading overlaps with Phase 1 (conversion).

    Returns:
        Worker subprocess handle, or None if the launch failed.
    """
    script_dir = Path(__file__).parent
    worker_script = script_dir / "presidio-gliner" / "scanner_worker.py"

    if not worker_script.exists():
        print(f"⚠️  scanner_worker.py not found at {worker_script}", file=sys.stderr)
        return None

    try:
        proc = subprocess.Popen(
            [sys.executable, str(worker_script)],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            bufsize=1,  # Line buffered
        )
        print(f"🔄 Scanner worker starting in background (PID {proc.pid})...")
        return proc
    except Exception as e:
        print(f"⚠️  Failed to start scanner worker: {e}", file=sys.stderr)
        return None


def wait_for_worker_ready(
    proc: Optional[subprocess.Popen],
    progress_context: Dict,
    timeout: int = 500,
) -> bool:
    """Wait for the scanner worker to print READY on stdout.

    While waiting, streams stderr output (model loading progress) in real-time.

    Args:
        proc: Worker subprocess
        timeout: Max seconds to wait

    Returns:
        True if worker is ready, False on failure/timeout.
    """
    if proc is None:
        return False

    import queue
    import threading
    progress_context["event"] = threading.Event()

    _chunk_re = re.compile(r"^PROGRESS:CHUNKS:\d+:\d+:\d+")

    # Stream stderr in a background thread so we see model loading progress. The
    # thread lives for the whole process, so it also carries the worker's per-chunk
    # progress during a scan. A CHUNKS line is re-emitted CLEAN on stdout: the Node
    # parent only reads stdout and requires a leading "PROGRESS:", so the "[worker]"
    # prefix otherwise hid it and the admin bar stayed frozen on a long file. Only
    # lines matching the strict pattern reach stdout — never arbitrary worker stderr,
    # which can carry document text under PIECEMAKER_DEBUG_ENTITIES.
    def _stream_stderr():
        try:
            for line in proc.stderr:
                stripped = line.strip()
                if _chunk_re.match(stripped):
                    _, _, _, current, raw_total = stripped.split(":")
                    global_total = progress_context.get("total", 0)
                    if global_total:
                        global_current = min(global_total, progress_context.get("offset", 0) + int(current))
                        global_percent = int(global_current * 100 / global_total)
                        print(
                            f"PROGRESS:CHUNKS:{global_percent}:{global_current}:{global_total}",
                            flush=True,
                        )
                    else:
                        print(stripped, flush=True)
                    if int(current) >= int(raw_total):
                        progress_context["event"].set()
                else:
                    # Keep diagnostics on stderr. The Node parent deliberately
                    # ignores non-PROGRESS stdout because it may contain document
                    # text, while it retains a bounded stderr tail on failure.
                    print(f"  [worker] {line}", end="", file=sys.stderr, flush=True)
        except (ValueError, OSError):
            pass  # Pipe closed

    stderr_thread = threading.Thread(target=_stream_stderr, daemon=True)
    stderr_thread.start()

    ready_outcomes = queue.Queue()

    def _read_until_ready():
        for line in proc.stdout:
            if line.strip() == "READY":
                ready_outcomes.put(True)
                return
        ready_outcomes.put(False)

    threading.Thread(target=_read_until_ready, daemon=True).start()

    start = time.time()
    while time.time() - start < timeout:
        if proc.poll() is not None:
            print(f"⚠️  Scanner worker exited prematurely (exit {proc.returncode})", file=sys.stderr)
            return False

        try:
            outcome = ready_outcomes.get(timeout=0.1)
        except queue.Empty:
            continue

        if outcome:
            print("✅ Scanner worker ready (models loaded)")
            return True
        break

    # Timeout
    print("⚠️  Scanner worker timed out waiting for READY", file=sys.stderr)
    proc.kill()
    try:
        proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        pass
    return False


def scan_file_via_worker(
    proc: subprocess.Popen,
    md_file: str,
    output_dir: str,
    progress_context: Optional[Dict] = None,
    chunk_offset: int = 0,
) -> bool:
    """Send a scan command to the worker and wait for the result.

    Args:
        proc: Worker subprocess
        md_file: Path to markdown file
        output_dir: Directory for output JSON

    Returns:
        True if scan succeeded, False otherwise.
    """
    if progress_context is not None:
        progress_context["offset"] = chunk_offset
        progress_context["event"].clear()
    cmd = json.dumps({"cmd": "scan", "md_file": md_file, "output_dir": output_dir})
    try:
        proc.stdin.write(cmd + "\n")
        proc.stdin.flush()
    except (BrokenPipeError, OSError) as e:
        print(f"⚠️  Failed to send command to worker: {e}", file=sys.stderr)
        return False

    # Read the JSON-line response (blocking)
    try:
        response_line = proc.stdout.readline()
    except (IOError, OSError) as e:
        print(f"⚠️  Failed to read response from worker: {e}", file=sys.stderr)
        return False

    if not response_line:
        print("⚠️  Worker closed stdout unexpectedly", file=sys.stderr)
        return False

    try:
        response = json.loads(response_line.strip())
    except json.JSONDecodeError as e:
        print(f"⚠️  Invalid JSON from worker: {response_line.strip()}", file=sys.stderr)
        return False

    if progress_context is not None and progress_context.get("active_chunks", 0):
        progress_context["event"].wait(timeout=5)

    if response.get("status") == "ok":
        return True
    else:
        print(f"⚠️  Worker scan error: {response.get('message', 'unknown')}", file=sys.stderr)
        return False


def stop_scanner_worker(proc: Optional[subprocess.Popen]) -> None:
    """Gracefully stop the scanner worker."""
    if proc is None:
        return

    try:
        if proc.poll() is None:
            proc.stdin.write(json.dumps({"cmd": "quit"}) + "\n")
            proc.stdin.flush()
            proc.wait(timeout=10)
    except Exception:
        try:
            proc.kill()
            proc.wait(timeout=5)
        except Exception:
            pass
    finally:
        for stream in (proc.stdin, proc.stdout, proc.stderr):
            try:
                stream.close()
            except (AttributeError, OSError):
                pass


class PipelineResources:
    """Owns every heavyweight or sensitive transient pipeline resource."""

    def __init__(self) -> None:
        self.scanner_worker: Optional[subprocess.Popen] = None
        self.scan_workspace: Optional[tempfile.TemporaryDirectory] = None

    def close(self) -> None:
        # The temporary maps contain raw PII and must be removed even when
        # worker shutdown itself encounters a broken pipe or a dead process.
        try:
            stop_scanner_worker(self.scanner_worker)
        finally:
            if self.scan_workspace is not None:
                self.scan_workspace.cleanup()


def _source_digest(source: str, case_root: str) -> str:
    resolved = Path(source).resolve()
    try:
        key = resolved.relative_to(Path(case_root).resolve()).as_posix()
    except ValueError:
        key = resolved.as_posix()
    return hashlib.sha256(unicodedata.normalize("NFC", key).encode("utf-8")).hexdigest()[:16]


def markdown_stems_for_batch(input_files: List[str], case_root: str) -> Dict[str, str]:
    return {
        source: f"{Path(source).stem[:80]}-{_source_digest(source, case_root)}"
        for source in input_files
    }


def convert_file(
    input_file: str,
    output_dir: str,
    engine: Optional[str] = None,
    output_name: Optional[str] = None,
) -> Tuple[bool, Optional[str], Optional[str]]:
    """Run smart_converter.py subprocess to convert a file to Markdown with real-time output streaming.

    Args:
        input_file: Path to input document
        output_dir: Directory for output markdown
        engine: Conversion engine (auto/markitdown/small)
        output_name: Markdown file stem, defaults to the input stem

    Returns:
        (success, md_path, reason): success flag, path to generated .md file, and on
        failure the last diagnostic line of the converter
    """
    script_dir = Path(__file__).parent
    converter_script = script_dir / "smart_converter.py"

    if not converter_script.exists():
        print(f"❌ smart_converter.py not found at {converter_script}", file=sys.stderr)
        return False, None, "smart_converter.py introuvable"

    # Build command
    cmd = [sys.executable, str(converter_script), input_file, "-o", output_dir]

    if engine:
        cmd.extend(["--engine", engine])

    if output_name:
        cmd.extend(["--output-name", output_name])

    try:
        # Run converter with real-time output streaming
        process = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            bufsize=1,  # Line buffered
        )

        # Stream output in real-time
        os.set_blocking(process.stdout.fileno(), False)
        os.set_blocking(process.stderr.fileno(), False)

        return_code = None
        last_error = ""
        while return_code is None:
            # Check if process has finished
            return_code = process.poll()

            # Read available output without blocking
            try:
                # Read stdout
                while True:
                    line = process.stdout.readline()
                    if not line:
                        break
                    print(line, end="", flush=True)

                # Read stderr
                while True:
                    line = process.stderr.readline()
                    if not line:
                        break
                    print(line, end="", file=sys.stderr, flush=True)
                    if line.strip():
                        last_error = line.strip()

            except (IOError, OSError):
                pass

            # Small delay to prevent CPU spinning
            if return_code is None:
                time.sleep(0.01)

        # Ensure we read any remaining output
        try:
            remaining_stdout, remaining_stderr = process.communicate(timeout=1)
            if remaining_stdout:
                print(remaining_stdout, end="", flush=True)
            if remaining_stderr:
                print(remaining_stderr, end="", file=sys.stderr, flush=True)
                remaining_lines = [line.strip() for line in remaining_stderr.splitlines() if line.strip()]
                if remaining_lines:
                    last_error = remaining_lines[-1]
        except subprocess.TimeoutExpired:
            pass

        if return_code != 0:
            print(f"⚠️  Conversion failed with exit code {return_code}", file=sys.stderr)
            return False, None, last_error or f"code de sortie {return_code}"

        # Determine generated .md file path
        md_path = Path(output_dir) / f"{output_name or Path(input_file).stem}.md"

        if not md_path.exists():
            print(f"⚠️  Expected output file not found: {md_path}", file=sys.stderr)
            return False, None, "fichier Markdown absent"

        return True, str(md_path), None

    except subprocess.TimeoutExpired:
        print(f"❌ Conversion timeout (>10 minutes): {input_file}", file=sys.stderr)
        return False, None, "délai dépassé (10 minutes)"
    except Exception as e:
        print(f"❌ Conversion error: {e}", file=sys.stderr)
        return False, None, str(e)


def read_mapping_seed() -> Dict:
    """Mapping of the case being scanned, sent by PieceMaker on stdin."""
    if sys.stdin.isatty():
        return {}
    raw = sys.stdin.read().strip()
    seed = json.loads(raw) if raw else {}
    print(f"✅ Loaded case mapping: {len(seed.get('mapping', {}))} entries")
    return seed


def load_reserved_codes(database_path: str) -> Set[str]:
    """Every code already held by any case: a new code must never reuse one."""
    database = Path(database_path).resolve()
    if not database.exists():
        raise FileNotFoundError(f"PieceMaker database not found: {database}")
    with closing(sqlite3.connect(f"{database.as_uri()}?mode=ro", uri=True)) as connection:
        tables = {row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        codes: Set[str] = set()
        if "piecemaker_mappings" in tables:
            codes |= {row[0] for row in connection.execute("SELECT masked_value FROM piecemaker_mappings")}
        if "piecemaker_nodes" in tables:
            codes |= {row[0][len("entity:"):] for row in connection.execute("SELECT id FROM piecemaker_nodes WHERE id LIKE 'entity:%'")}
            for (data_json,) in connection.execute("SELECT data_json FROM piecemaker_nodes WHERE data_json LIKE '%\"code%'"):
                try:
                    data = json.loads(data_json or "{}")
                    retired = data.get("codes_retires") or []
                except (ValueError, AttributeError):
                    continue
                codes |= {code for code in [data.get("code"), *retired] if isinstance(code, str) and code}
    print(f"✅ Codes reserved by every case: {len(codes)}")
    return codes


def read_individual_mappings(json_files: List[str]) -> Dict:
    """Read and consolidate multiple individual _sensitive_map.json files.

    Args:
        json_files: List of paths to individual sensitive map files

    Returns:
        Consolidated entities dictionary
    """
    consolidated = {
        "entities": {},
        "summary": {
            "total_entities_found": 0,
            "entity_types": set(),
            "source_files": []
        }
    }

    for json_file in json_files:
        if not os.path.exists(json_file):
            print(f"⚠️  Sensitive map not found: {json_file}", file=sys.stderr)
            continue

        with open(json_file, 'r', encoding='utf-8') as f:
            data = json.load(f)

        source = data.get("source_file") or json_file
        for entity_type, entities in data.get("entities", {}).items():
            if entity_type not in consolidated["entities"]:
                consolidated["entities"][entity_type] = []
            for entity in entities:
                if isinstance(entity, dict):
                    entity.setdefault("source_file", source)
                consolidated["entities"][entity_type].append(entity)

        consolidated["summary"]["source_files"].append(source)
        consolidated["summary"]["entity_types"].update(data.get("summary", {}).get("entity_types", []))

    # Convert set to list for JSON serialization
    consolidated["summary"]["entity_types"] = sorted(list(consolidated["summary"]["entity_types"]))
    consolidated["summary"]["total_entities_found"] = sum(
        len(entities) for entities in consolidated["entities"].values()
    )

    return consolidated


def normalize_name(text: str) -> str:
    """Normalize a name for comparison purposes.

    Removes diacritics, converts to lowercase, removes honorifics/titles,
    and normalizes whitespace.

    Args:
        text: Name to normalize

    Returns:
        Normalized name string (for comparison only)
    """
    # Remove diacritics (é → e, à → a, etc.)
    nfkd_form = unicodedata.normalize('NFKD', text)
    text_no_accents = ''.join([c for c in nfkd_form if not unicodedata.combining(c)])

    # Convert to lowercase
    text_lower = text_no_accents.lower()

    # Remove leading civilities (French and English): same vocabulary as strip_civility()
    # A title without dot needs whitespace after it, so "Marie", "Meunier" stay intact
    text_no_titles = CIVILITY_PREFIX.sub('', text_lower.strip())

    # Normalize whitespace (multiple spaces/newlines → single space)
    text_normalized = ' '.join(text_no_titles.split())

    return text_normalized.strip()


def cluster_person_groups(groups: List[List[str]]) -> List[List[int]]:
    """Decide which groups of PERSON texts are the same person (whole tokens only).

    A group's tokens are the whitespace tokens of its normalized texts. Groups
    with identical tokens are one person; a group whose tokens are strictly
    contained in those of exactly one maximal group joins it. When several
    maximal groups contain it ("Dumas" with "Laurent Dumas" and "Sophie Dumas")
    it stays alone. Returns clusters of group indices, in order of appearance.
    """
    tokens = [
        frozenset(token for text in texts for token in normalize_name(text).split())
        or frozenset(text.casefold() for text in texts)
        for texts in groups
    ]
    maximal = {own for own in tokens if not any(own < other for other in tokens)}
    clusters: Dict[frozenset, List[int]] = {}
    for index, own in enumerate(tokens):
        supersets = [other for other in maximal if own < other]
        clusters.setdefault(supersets[0] if len(supersets) == 1 else own, []).append(index)
    return list(clusters.values())


def count_gliner_chunks(md_file: str) -> int:
    try:
        word_count = sum(1 for _ in GLINER_WORD_RE.finditer(Path(md_file).read_text(encoding="utf-8")))
    except (OSError, UnicodeError):
        return 1
    if not word_count:
        return 1
    step = max(1, GLINER_CHUNK_SIZE - GLINER_CHUNK_OVERLAP)
    return (max(0, word_count - GLINER_CHUNK_SIZE) + step - 1) // step + 1


def emit_chunk_progress(current: int, total: int) -> None:
    if total <= 0:
        return
    bounded_current = min(total, max(0, current))
    percent = int(bounded_current * 100 / total)
    print(f"PROGRESS:CHUNKS:{percent}:{bounded_current}:{total}", flush=True)


def consolidate_duplicate_entities(entities: List[Dict]) -> List[Dict]:
    """Consolidate duplicate entities into single entries with variants.

    Groups entities that are the same person (see cluster_person_groups, e.g.
    "Mr. Dupont" vs "Jean Dupont"), choosing the longest variant as canonical
    and storing all unique variants.

    Args:
        entities: List of entity dictionaries with 'text', 'score', etc.

    Returns:
        Deduplicated entity list with consolidated variants
    """
    if not entities:
        return []

    groups = [
        [entities[index] for index in cluster]
        for cluster in cluster_person_groups([[entity['text']] for entity in entities])
    ]

    # Consolidate each group
    consolidated = []

    for group in groups:
        # Choose longest variant as canonical text
        canonical = max(group, key=lambda e: len(e['text']))

        # Get highest score
        best_score = max(e.get('score', 0.0) for e in group)

        # Collect all unique variants (remove duplicates while preserving order)
        all_variants = [e['text'] for e in group]
        unique_variants = list(dict.fromkeys(all_variants))  # Preserves order, removes duplicates

        # Create consolidated entry
        consolidated_entity = {
            'text': canonical['text'],
            'score': best_score,
            'recognizer': canonical.get('recognizer', 'unknown'),
            'variants': unique_variants
        }

        consolidated.append(consolidated_entity)

    return consolidated


CIVILITY_TITLE = (
    r"(?:monsieur|madame|mademoiselle|messieurs|mesdames|ma[iî]tre|docteure|doctoresse|docteur|professeure|professeur"
    r"|mmes|mlles|mme|mlle|mm|m|me|mrs|mr|ms|miss|dr|pr|prof)(?:\.\s*|\s+)"  # "M.Dupont" accepted (OCR), "Meunier" not
)
CIVILITY_PREFIX = re.compile(
    rf"^(?:{CIVILITY_TITLE}(?:(?:le|la|les)\s+(?={CIVILITY_TITLE}))?)+",
    re.IGNORECASE,
)


def strip_civility(text: str) -> str:
    """« Monsieur Jean Dupont » → « Jean Dupont » ; « Maître Prunelle » → « Prunelle »."""
    bare = CIVILITY_PREFIX.sub("", text.strip()).strip()
    if re.match(r"(?:le|la|les)\s|l['’]", bare, re.IGNORECASE):
        return ""
    return bare if re.search(r"[^\W\d_]{2,}", bare) else ""


def _is_person_code(code: str, person_codes: Set[str]) -> bool:
    return code in person_codes or "PERSONNE_PHYSIQUE_" in code or code.startswith(("DIRIGEANT_", "AVOCAT_"))


def add_bare_person_variants(merged_mapping: Dict, merged_reverse: Dict,
                             merged_extracted: Dict, ignored_lower: Set[str]) -> None:
    """Every titled name also gets its title-less variant, under the same code."""
    person_entries = merged_extracted.setdefault("personnes_physiques", {})
    person_codes = set(person_entries)
    known_lower = {text.lower() for text in merged_mapping}
    for text, code in list(merged_mapping.items()):
        if not _is_person_code(str(code), person_codes):
            continue
        bare = strip_civility(text)
        if not bare or bare == text or bare.lower() in known_lower or bare.lower() in ignored_lower:
            continue
        merged_mapping[bare] = code
        known_lower.add(bare.lower())
        merged_reverse[code] = list(dict.fromkeys([*(merged_reverse.get(code) or [text]), bare]))
        entry = person_entries.get(code)
        if entry is not None:
            entry["variants"] = list(dict.fromkeys([*(entry.get("variants") or []), bare]))


NAME_PARTICLES = frozenset({
    "de", "du", "des", "d", "le", "la", "les", "van", "von", "der", "den",
    "di", "da", "del", "della", "dos", "das", "y", "et",
})


def person_name_parts(text: str) -> List[str]:
    """« Jean Dupont » → « Jean », « Dupont » ; « Jean de La Fontaine » → « Jean », « Fontaine », « de La Fontaine »."""
    bare = strip_civility(text)
    tokens = [token.strip(".,;:()[]") for token in bare.split()]
    tokens = [token for token in tokens if token]
    if len(tokens) < 2:
        return []
    words = [
        token for token in tokens
        if token.lower().rstrip("'’") not in NAME_PARTICLES
        and len(re.findall(r"[^\W\d_]", token)) >= 3
    ]
    tail = [" ".join(tokens[1:])] if len(tokens) > 2 else []
    return [part for part in dict.fromkeys([*words, *tail]) if part != bare]


def add_person_name_part_variants(merged_mapping: Dict, merged_reverse: Dict,
                                  merged_extracted: Dict, ignored_lower: Set[str]) -> None:
    """Every part of a person's name (first name, surname) becomes a variant of that person.

    A part found in several persons' names goes to each of them, so the
    proxy resolves it by context as any shared variant. A part already
    held by another entity, or removed by the lawyer, is left alone.
    """
    person_entries = merged_extracted.setdefault("personnes_physiques", {})
    person_codes = set(person_entries)
    mapping_texts: Dict[str, List[str]] = {}
    for text, code in merged_mapping.items():
        mapping_texts.setdefault(code, []).append(text)
    codes = [
        code for code in dict.fromkeys([*person_entries, *merged_reverse, *merged_mapping.values()])
        if _is_person_code(str(code), person_codes)
    ]
    owners: Dict[str, Dict[str, List[str]]] = {}
    for code in codes:
        texts = _person_entry_texts(code, person_entries.get(code, {}), merged_reverse, mapping_texts.get(code))
        for text in texts:
            for part in person_name_parts(text):
                owners.setdefault(part.lower(), {}).setdefault(code, []).append(part)
    holder_by_lower = {text.lower(): code for text, code in merged_mapping.items()}
    for folded, parts_by_code in owners.items():
        if folded in ignored_lower:
            continue
        holder = holder_by_lower.get(folded)
        if holder is not None and holder not in parts_by_code:
            continue
        for code, parts in parts_by_code.items():
            part = parts[0]
            if holder is None:
                merged_mapping[part] = code
                holder = code
            known = merged_reverse.get(code) or mapping_texts.get(code) or []
            if any(str(value).lower() == folded for value in known):
                continue
            merged_reverse[code] = list(dict.fromkeys([*known, part]))
            entry = person_entries.get(code)
            if entry is not None:
                entry["variants"] = list(dict.fromkeys([*(entry.get("variants") or []), part]))


def _person_entry_texts(code: str, entry: Dict, reverse_mapping: Dict,
                        mapping_texts: Optional[List[str]] = None) -> List[str]:
    values = [entry.get("original", ""), *(entry.get("variants") or [])]
    values.extend(reverse_mapping.get(code, []) or [])
    values.extend(mapping_texts or [])
    return list(dict.fromkeys(
        value for value in values
        if isinstance(value, str) and value.strip()
    ))


def _merge_person_entry(merged_mapping: Dict, merged_reverse: Dict,
                        merged_extracted: Dict, code: str, texts: List[str],
                        source_entry: Optional[Dict] = None,
                        bucket: str = "personnes_physiques") -> None:
    entries = merged_extracted.setdefault(bucket, {})
    entry = entries.setdefault(code, {
        "original": texts[0] if texts else "",
        "code": code,
        "variants": [],
    })
    current_texts = _person_entry_texts(code, entry, merged_reverse)
    combined = list(dict.fromkeys([*current_texts, *texts]))
    if combined:
        entry["original"] = max(combined, key=len)
        entry["variants"] = combined
        merged_reverse[code] = list(dict.fromkeys([
            *(merged_reverse.get(code, []) or []), *combined
        ]))
        for text in combined:
            merged_mapping[text] = code
    if source_entry:
        entry["score"] = max(entry.get("score", 0.0), source_entry.get("score", 0.0))
        entry.setdefault("recognizer", source_entry.get("recognizer", "unknown"))
        if source_entry.get("legalForm") and not entry.get("legalForm"):
            entry["legalForm"] = source_entry["legalForm"]


def _record_retired_code(entries: Dict, survivor: str, dropped_code: str,
                         dropped_entry: Optional[Dict] = None) -> None:
    """Remember in the survivor's entry that `dropped_code` was merged into it.

    To call from every merge that drops a code (persons, companies...), with
    `entries` the extracted_data bucket holding the survivor. The retired codes
    (the dropped one plus those it had itself retired) are stored, deduplicated
    and in order, under `codes_retires`: merge_with_existing_mapping never
    reissues them (older AI conversations may still contain them) and the
    Node side moves the dropped code's SQLite rows onto the survivor.
    """
    entry = entries.setdefault(survivor, {"code": survivor})
    entry["codes_retires"] = list(dict.fromkeys([
        *(entry.get("codes_retires") or []),
        *((dropped_entry or {}).get("codes_retires") or []),
        dropped_code,
    ]))


def _merge_person_clusters(merged_mapping: Dict, merged_reverse: Dict, merged_extracted: Dict,
                           new_groups: Dict[str, List[str]]) -> Dict[str, str]:
    """Apply cluster_person_groups to every existing person code and every new group.

    Existing codes of a cluster collapse into one survivor (party code first,
    then DIRIGEANT_/AVOCAT_..., then the lowest PERSONNE_PHYSIQUE_; distinct party
    codes are never merged). Returns {new group code: survivor} for the new groups
    that join an existing code.
    """
    entries = merged_extracted.setdefault("personnes_physiques", {})
    mapping_texts: Dict[str, List[str]] = {}
    for text, code in merged_mapping.items():
        mapping_texts.setdefault(code, []).append(text)
    person_codes = set(entries)
    codes = [
        code for code in dict.fromkeys([*entries, *merged_reverse, *merged_mapping.values()])
        if _is_person_code(str(code), person_codes)
    ]
    texts = {code: _person_entry_texts(code, entries.get(code, {}), merged_reverse, mapping_texts.get(code))
             for code in codes}
    codes = [code for code in codes if texts[code]]
    groups = [texts[code] for code in codes] + list(new_groups.values())
    new_codes = list(new_groups)

    def is_party(code: str) -> bool:
        return bool(re.match(r"(CLIENT|ADVERSAIRE)_", code))

    def rank(code: str):
        number = re.search(r"_(\d+)$", code)
        kind = 0 if is_party(code) else 2 if code.startswith("PERSONNE_PHYSIQUE_") else 1
        return kind, int(number.group(1)) if number else 0, code

    attached: Dict[str, str] = {}
    for cluster in cluster_person_groups(groups):
        members = [codes[index] for index in cluster if index < len(codes)]
        if not members:
            continue
        survivor = min(members, key=rank)
        attached.update({new_codes[index - len(codes)]: survivor for index in cluster if index >= len(codes)})
        for code in members:
            if code == survivor or is_party(code):
                continue
            entry = entries.get(code, {})
            _merge_person_entry(merged_mapping, merged_reverse, merged_extracted, survivor, texts[code], entry)
            for text, mapped_code in list(merged_mapping.items()):
                if mapped_code == code:
                    merged_mapping[text] = survivor
            merged_reverse.pop(code, None)
            entries.pop(code, None)
            _record_retired_code(entries, survivor, code, entry)
    return attached


_STREET_TYPE_RE = re.compile(
    r"\b(?:rue|avenue|av|boulevard|bd|place|pl|chemin|allée|impasse|passage|quai|cours|route|voie|square)\b",
    re.IGNORECASE,
)


def is_city_or_country_only(text: str) -> bool:
    """Check if text is only a city or country name (no street number).

    Args:
        text: Address text to check

    Returns:
        True if text appears to be only a city/country (no street address)
    """
    return not re.search(r'\d', text) and not _STREET_TYPE_RE.search(text)


def parse_address(address_text: str) -> Dict:
    """Parse address into street, city, postal, country components.

    Supports French and basic international patterns (Belgium, Switzerland, Luxembourg).

    Args:
        address_text: Full address string

    Returns:
        Dictionary with parsing results:
        {
            "success": bool,              # True if parsing succeeded
            "is_city_only": bool,         # True if only city/country (no street)
            "street_part": Optional[str], # Street to anonymize
            "postal_code": Optional[str],
            "city": Optional[str],
            "country": Optional[str],
            "anonymization_strategy": "none" | "partial" | "full"
        }
    """
    # Check if it's ONLY a city/country name (no street number)
    if is_city_or_country_only(address_text):
        # Extract city name (simple approach for known cities)
        city_name = address_text.strip()
        return {
            "success": True,
            "is_city_only": True,
            "street_part": None,
            "postal_code": None,
            "city": city_name,
            "country": None,
            "anonymization_strategy": "none"  # Keep visible
        }

    # French address pattern
    # Pattern: [Number] [Type] [Name], [Postal] [City], [Country]
    # Examples:
    #   "123 Rue de Rivoli, 75001 Paris, France"
    #   "11 rue Heinrich, Lyon"
    #   "20 Bis rue de la Princesse"
    french_pattern = re.compile(
        r'''
        # Street number (required): 123, 20 Bis, 11 ter
        (?P<street_number>\d+(?:\s*(?:[Bb]is|[Tt]er|[Qq]uater|[AaBb]))?)
        \s+

        # Street type: rue, avenue, boulevard, etc.
        (?P<street_type>
            (?:[Rr]ue|[Aa]venue|[Aa]v|[Bb]oulevard|[Bb]d|[Pp]lace|[Pp]l|
               [Cc]hemin|[Aa]llée|[Ii]mpasse|[Pp]assage|[Qq]uai|[Cc]ours|
               [Rr]oute|[Vv]oie|[Ss]quare)
        )
        \s+

        # Street name: everything until postal/city marker (greedy until comma or end)
        (?P<street_name>
            (?:[Dd]e\s+|[Ll]a\s+|[Ll]'\s*|[Dd]u\s+|[Dd]es\s+)?  # Articles
            [A-ZÀ-Ÿa-zà-ÿ0-9\s'-]+  # Name (greedy - captures until comma or end)
        )
        (?=,|\s*$|\s+\d{5})  # Lookahead: stop at comma, end of string, or postal code

        # Optional: Postal code + City OR just City
        (?:
            ,?\s*
            (?:
                # Option 1: Postal code + City
                (?P<postal_code>\d{5})
                \s+
                (?P<city>[A-ZÀ-Ÿ][A-ZÀ-Ÿa-zà-ÿ-]+(?:\s+[A-ZÀ-Ÿa-zà-ÿ-]+)*)
                |
                # Option 2: Just City (no postal code)
                (?P<city_only>[A-ZÀ-Ÿ][A-ZÀ-Ÿa-zà-ÿ-]+(?:\s+[A-ZÀ-Ÿa-zà-ÿ-]+)*)
            )
        )?

        # Optional: Country
        (?:
            ,?\s*
            (?P<country>France|Belgique|Suisse|Luxembourg)
        )?
        ''',
        re.VERBOSE
    )

    # Belgian pattern: "Rue de la Loi 123, 1000 Bruxelles, Belgique"
    belgian_pattern = re.compile(
        r'''
        ^  # Must start at beginning (prevents matching after French number)
        # Street type + name first (Belgian style)
        (?P<street_type>
            (?:[Rr]ue|[Aa]venue|[Bb]oulevard|[Pp]lace|[Cc]haussée)
        )
        \s+
        (?P<street_name>
            (?:[Dd]e\s+|[Ll]a\s+|[Dd]u\s+|[Dd]es\s+)?
            [A-ZÀ-Ÿa-zà-ÿ0-9\s'-]+  # Greedy
        )
        \s+
        # Street number at the end
        (?P<street_number>\d+(?:\s*(?:[Bb]is|[A-Za-z])?)?)
        (?=,|\s*$)  # Lookahead: stop at comma or end

        # Optional: Postal code + City
        (?:
            ,?\s*
            (?P<postal_code>\d{4})
            \s+
            (?P<city>[A-ZÀ-Ÿ][A-ZÀ-Ÿa-zà-ÿ-]+(?:\s+[A-ZÀ-Ÿa-zà-ÿ-]+)*)
        )?

        # Optional: Country
        (?:
            ,?\s*
            (?P<country>Belgique|Belgium)
        )?
        ''',
        re.VERBOSE
    )

    # Swiss pattern: "Rue du Rhône 50, 1204 Genève, Suisse"
    swiss_pattern = re.compile(
        r'''
        ^  # Must start at beginning
        # Street type + name first
        (?P<street_type>
            (?:[Rr]ue|[Aa]venue|[Cc]hemin|[Pp]lace)
        )
        \s+
        (?P<street_name>
            (?:[Dd]e\s+|[Ll]a\s+|[Dd]u\s+|[Dd]es\s+)?
            [A-ZÀ-Ÿa-zà-ÿ0-9\s'-]+  # Greedy
        )
        \s+
        # Street number
        (?P<street_number>\d+(?:\s*[A-Za-z])?)
        (?=,|\s*$)  # Lookahead: stop at comma or end

        # Optional: Postal code + City
        (?:
            ,?\s*
            (?P<postal_code>\d{4})
            \s+
            (?P<city>[A-ZÀ-Ÿ][A-ZÀ-Ÿa-zà-ÿ-]+(?:\s+[A-ZÀ-Ÿa-zà-ÿ-]+)*)
        )?

        # Optional: Country
        (?:
            ,?\s*
            (?P<country>Suisse|Switzerland)
        )?
        ''',
        re.VERBOSE
    )

    # Luxembourg pattern: "Avenue de la Liberté 10, L-1931 Luxembourg"
    luxembourg_pattern = re.compile(
        r'''
        ^  # Must start at beginning
        # Street type + name first
        (?P<street_type>
            (?:[Aa]venue|[Rr]ue|[Bb]oulevard|[Pp]lace)
        )
        \s+
        (?P<street_name>
            (?:[Dd]e\s+|[Ll]a\s+|[Dd]u\s+|[Dd]es\s+)?
            [A-ZÀ-Ÿa-zà-ÿ0-9\s'-]+  # Greedy
        )
        \s+
        # Street number
        (?P<street_number>\d+(?:\s*[A-Za-z])?)
        (?=,|\s*$)  # Lookahead: stop at comma or end

        # Optional: Postal code + City
        (?:
            ,?\s*
            (?P<postal_code>L-\d{4})
            \s+
            (?P<city>[A-ZÀ-Ÿ][A-ZÀ-Ÿa-zà-ÿ-]+(?:\s+[A-ZÀ-Ÿa-zà-ÿ-]+)*)
        )?

        # Optional: Country
        (?:
            ,?\s*
            (?P<country>Luxembourg)
        )?
        ''',
        re.VERBOSE
    )

    # Smart pattern ordering based on distinguishing features
    # This prevents Belgian pattern from matching Swiss/Luxembourg addresses
    pattern_configs = []

    # Check for distinguishing features to prioritize patterns
    if 'L-' in address_text and re.search(r'L-\d{4}', address_text):
        # Luxembourg postal code detected
        pattern_configs = [
            (luxembourg_pattern, 'luxembourg'),
            (belgian_pattern, 'belgian'),
            (swiss_pattern, 'swiss'),
            (french_pattern, 'french')
        ]
    elif 'Suisse' in address_text or 'Switzerland' in address_text:
        # Swiss country detected
        pattern_configs = [
            (swiss_pattern, 'swiss'),
            (belgian_pattern, 'belgian'),
            (luxembourg_pattern, 'luxembourg'),
            (french_pattern, 'french')
        ]
    elif 'Belgique' in address_text or 'Belgium' in address_text:
        # Belgian country detected
        pattern_configs = [
            (belgian_pattern, 'belgian'),
            (swiss_pattern, 'swiss'),
            (luxembourg_pattern, 'luxembourg'),
            (french_pattern, 'french')
        ]
    else:
        # Default order: Belgian/Swiss/Luxembourg first (number at end), then French (number first)
        pattern_configs = [
            (belgian_pattern, 'belgian'),
            (swiss_pattern, 'swiss'),
            (luxembourg_pattern, 'luxembourg'),
            (french_pattern, 'french')
        ]

    for pattern, pattern_type in pattern_configs:
        match = pattern.search(address_text)
        if match and match.group('street_number'):
            # SUCCESS: Partial anonymization
            groups = match.groupdict()

            # Build street part (what gets anonymized)
            # Belgian/Swiss/Luxembourg: street_type + street_name + number
            # French: number + street_type + street_name
            if pattern_type in ('belgian', 'swiss', 'luxembourg'):
                # Number at the end
                street_components = []
                if groups.get('street_type'):
                    street_components.append(groups['street_type'])
                if groups.get('street_name'):
                    street_components.append(groups['street_name'].strip())
                if groups.get('street_number'):
                    street_components.append(groups['street_number'])
            else:
                # French: Number at the beginning
                street_components = []
                if groups.get('street_number'):
                    street_components.append(groups['street_number'])
                if groups.get('street_type'):
                    street_components.append(groups['street_type'])
                if groups.get('street_name'):
                    street_components.append(groups['street_name'].strip())

            street_part = ' '.join(street_components)

            # Handle French pattern's city_only capture group
            city = groups.get('city') or groups.get('city_only')

            return {
                "success": True,
                "is_city_only": False,
                "street_part": street_part,
                "postal_code": groups.get('postal_code'),
                "city": city,
                "country": groups.get('country'),
                "anonymization_strategy": "partial"
            }

    # FAILURE: Full anonymization (safest - prevents accidental exposure)
    return {
        "success": False,
        "is_city_only": False,
        "street_part": address_text,
        "postal_code": None,
        "city": None,
        "country": None,
        "anonymization_strategy": "full"
    }


# ---------------------------------------------------------------------------
# Société codes : le sigle sert de préfixe (SA_01, SARL_01, SCI_01, GMBH_01…)
# ---------------------------------------------------------------------------
# Après le scan, les variantes d'une même société sont réunies, puis la forme est
# lue dans les mots qui entourent chaque mention. Une forme donne <sigle>_01.
# Sans forme, le code est PERS_MORALE_01. Chaque sigle a son compteur.

def _societe_form_key(entity_type: str) -> str:
    """Clé de compteur / préfixe de code d'une organisation.

    ORGANIZATION_SA → 'SA' (code SA_01) ; ORGANIZATION nu → 'PERS_MORALE'.
    """
    if entity_type.startswith("ORGANIZATION_"):
        return entity_type.split("_", 1)[1] or "PERS_MORALE"
    return "PERS_MORALE"


def _societe_counter_key_of_code(code: str) -> str:
    """Clé de compteur d'un code société déjà attribué (legacy compris).

    SA_3 → 'SA' ; ORBEX SA → 'SA' ; role-préfixé CLIENT_DEMANDEUR_SA_1 → 'SA' ;
    PERS_MORALE_2 / PERSONNE_MORALE_01 → 'PERS_MORALE'. On lit le dernier segment
    avant le numéro, sauf présence de MORALE (repli sans sigle).
    """
    body = re.sub(r"_\d+$", "", str(code)).upper()
    tokens = [t for t in body.split("_") if t]
    if "MORALE" in tokens:
        return "PERS_MORALE"
    return tokens[-1] if tokens else "PERS_MORALE"


def _next_societe_code(entity_type: str, societe_counters: Dict[str, int]) -> str:
    """Prochain code société pour *entity_type*, en incrémentant son compteur propre."""
    key = _societe_form_key(entity_type)
    n = societe_counters.get(key, 0) + 1
    societe_counters[key] = n
    return f"{key}_{n:02d}"


# Même société : clé identique, ou clé plus courte qui est un préfixe de mots
# (« Calice », « Calice SA », « Calice International »). Deux formes lues dans
# les mots voisins restent deux sociétés. Le code retenu est, dans l'ordre, un
# code de partie, puis le code de forme (SA_01), puis PERS_MORALE_01.


def _known_legal_form(token: str) -> Optional[str]:
    """`token` s'il désigne une forme juridique connue (SA, GMBH…), sinon None."""
    token = str(token).upper()
    return token if token in _FORM_NATIONALITY else None


def _societe_code_form(code: str) -> Optional[str]:
    """Forme juridique que porte un code (SA_3, ORBEX SA, CLIENT_DEMANDEUR_SA_1) ; None pour PERS_MORALE."""
    return _known_legal_form(_societe_counter_key_of_code(code))


def _societe_text_form(texts: List[str]) -> Optional[str]:
    """Première forme juridique lue dans les textes."""
    return next((form for form in (extract_legal_form(text)[0] for text in texts) if form), None)


def cluster_company_groups(groups: List[List[str]], forms: List[Optional[str]]) -> List[List[int]]:
    """Decide which groups of ORGANIZATION texts are the same company."""
    keys = [[key for key in (company_key(text) for text in texts) if key] for texts in groups]
    return cluster_indexes_by_stem(keys, forms)


def _merge_societe_clusters(merged_mapping: Dict, merged_reverse: Dict, merged_extracted: Dict,
                            new_groups: Dict[str, List[str]], mint_code) -> Dict[str, str]:
    """Apply cluster_company_groups to every existing company code and every new group.

    The survivor of a cluster is its party code, else its legal-form code, else
    PERS_MORALE_<n>; the lowest number within a kind, an existing code before a new
    one. Existing codes of a cluster collapse into it (distinct party codes are
    never merged). When the survivor is a new group's code (a form code over an
    existing PERS_MORALE), `mint_code(new code)` issues its real code. Returns
    {new group code: survivor} for the new groups that join a code.
    """
    entries = merged_extracted.setdefault("societes", {})
    mapping_texts: Dict[str, List[str]] = {}
    for text, code in merged_mapping.items():
        mapping_texts.setdefault(code, []).append(text)
    texts = {code: _person_entry_texts(code, entry, merged_reverse, mapping_texts.get(code))
             for code, entry in entries.items()}
    codes = [code for code in entries if texts[code]]
    new_codes = list(new_groups)
    all_codes = codes + new_codes
    groups = [texts[code] for code in codes] + list(new_groups.values())
    forms = [_societe_code_form(code) or _societe_text_form(group) for code, group in zip(all_codes, groups)]

    def is_party(code: str) -> bool:
        return bool(re.match(r"(CLIENT|ADVERSAIRE)_", code))

    def rank(index: int):
        code = all_codes[index]
        kind = 0 if is_party(code) else 1 if _societe_code_form(code) else 2
        number = re.search(r"_(\d+)$", code)
        return kind, index >= len(codes), int(number.group(1)) if number else 0, code

    attached: Dict[str, str] = {}
    for cluster in cluster_company_groups(groups, forms):
        if len(cluster) < 2:
            continue
        best = min(cluster, key=rank)
        joining = [all_codes[index] for index in cluster if index >= len(codes)]
        if not joining:
            survivor = all_codes[best]
        elif best >= len(codes):
            survivor = mint_code(all_codes[best])
        else:
            survivor = all_codes[best]
        attached.update({code: survivor for code in joining})
        for index in cluster:
            code = all_codes[index]
            if index >= len(codes) or code == survivor or is_party(code):
                continue
            entry = entries.get(code, {})
            _merge_person_entry(merged_mapping, merged_reverse, merged_extracted, survivor, texts[code], entry, "societes")
            for text, mapped_code in list(merged_mapping.items()):
                if mapped_code == code:
                    merged_mapping[text] = survivor
            merged_reverse.pop(code, None)
            entries.pop(code, None)
            _record_retired_code(entries, survivor, code, entry)
    return attached


# ---------------------------------------------------------------------------
# Même valeur écrite de plusieurs façons : un seul code
# ---------------------------------------------------------------------------
# Deux écritures d'un même identifiant, du même type, partagent un code ; la nouvelle
# écriture devient une variante de l'entrée existante. Le type se lit sur le radical
# du code, numéro final ôté (CREDIT_01 reste reconnu). Les personnes, les sociétés
# et les adresses ne sont pas concernées.

IDENTIFIER_KINDS = (
    "TELEPHONE", "SIREN", "SIRET", "NIR", "TVA", "IBAN", "CREDIT_CARD", "IMMATRICULATION",
    "COURRIEL", "ADRESSE_IP", "ADRESSE_MAC", "LIEN", "CRYPTO_ACTIF",
)
_CODE_PREFIX_KIND = {kind: kind for kind in IDENTIFIER_KINDS}
_CODE_PREFIX_KIND.update({
    "PHONE": "TELEPHONE",
    "CREDIT": "CREDIT_CARD",
    "CARTE": "CREDIT_CARD",
    "EMAIL": "COURRIEL",
    "EMAIL_ADDRESS": "COURRIEL",
    "IP": "ADRESSE_IP",
    "IP_ADDRESS": "ADRESSE_IP",
    "MAC": "ADRESSE_MAC",
    "MAC_ADDRESS": "ADRESSE_MAC",
    "URL": "LIEN",
    "CRYPTO": "CRYPTO_ACTIF",
    "IBAN_CODE": "IBAN",
})
_PSEUDONYM = {
    "DATE_OF_BIRTH": "DATE_NAISSANCE",
    "SENSITIVE_DATE": "DATE_SENSIBLE",
    "DOCUMENT_DATE": "DATE_PIECE",
    "EXPIRATION_DATE": "DATE_ECHEANCE",
    "TRANSACTION_DATE": "DATE_OPERATION",
    "EMAIL_ADDRESS": "COURRIEL",
    "CREDIT_CARD": "CARTE",
    "IBAN_CODE": "IBAN",
    "IP_ADDRESS": "ADRESSE_IP",
    "MAC_ADDRESS": "ADRESSE_MAC",
    "URL": "LIEN",
    "CRYPTO": "CRYPTO_ACTIF",
}
UNMASKED_CODE_STEMS = {
    "DATE", "DATE_PIECE", "DATE_SENSIBLE", "DATE_ECHEANCE", "DATE_OPERATION",
    "VILLE", "PAYS", "REGION", "CODE_POSTAL",
}
CHRONOLOGY_DATE_TYPES = ("DATE", "SENSITIVE_DATE", "DOCUMENT_DATE", "EXPIRATION_DATE", "TRANSACTION_DATE")
_PHONE_INTERNATIONAL = re.compile(r"(?:\+|00)(?:33|262|590|594|596)(.*)", re.DOTALL)


def _code_stem(code: str) -> str:
    return re.sub(r"_\d+$", "", str(code)).upper()


def identifier_kind(code: str) -> Optional[str]:
    """Type d'identifiant d'un code (TELEPHONE_01, CARTE_02, COURRIEL_03...), sinon None."""
    stem = _code_stem(code)
    return _CODE_PREFIX_KIND.get(stem) or _CODE_PREFIX_KIND.get(stem.split("_")[0])


def identifier_key(kind: str, text: str) -> Optional[str]:
    """Clé de comparaison d'un identifiant : deux écritures de même type et de même clé sont la même valeur.

    Téléphone : chiffres seuls, +33 / 0033 / +262 / +590 / +594 / +596 ramenés à « 0 » (un « (0) »
    éventuel retiré). Autres identifiants : lettres et chiffres en majuscules. None pour un
    autre type, ou si rien ne reste.
    """
    kind = _CODE_PREFIX_KIND.get(str(kind).upper(), kind)
    if kind == "TELEPHONE":
        compact = re.sub(r"\s", "", text)
        international = _PHONE_INTERNATIONAL.match(compact)
        digits = re.sub(r"\D", "", international.group(1).replace("(0)", "") if international else compact)
        return ("0" if international and digits else "") + digits or None
    if kind in IDENTIFIER_KINDS:
        return re.sub(r"[\W_]", "", text).upper() or None
    return None


def _prepare_company_entities(consolidated_entities: Dict) -> None:
    entities = consolidated_entities.setdefault("entities", {})
    org_types = [
        key for key in list(entities)
        if key == "ORGANIZATION" or str(key).startswith("ORGANIZATION_")
    ]
    occurrences = []
    for key in org_types:
        occurrences.extend(entities.pop(key) or [])
    if not occurrences:
        return
    corpora: Dict[str, str] = {}
    for entity in occurrences:
        path = entity.get("source_file") if isinstance(entity, dict) else None
        if not path or path in corpora:
            continue
        try:
            corpora[path] = Path(path).read_text(encoding="utf-8")
        except (OSError, UnicodeError):
            corpora[path] = ""
    for entity in resolve_company_occurrences(occurrences, corpora):
        entities.setdefault(entity["entity_type"], []).append(entity)


def convert_to_anonymization_format(consolidated_entities: Dict) -> Dict:
    """Convert consolidated entities to anonymization mapping format.

    Expected output format matches what showMappingValidation() expects:
    {
        mapping: { "original_text": "CODE_01", ... },
        reverse_mapping: { "CODE_01": ["original_text"], ... },
        extracted_data: {
            personnes_physiques: { "CODE_01": {...}, ... },
            societes: { "CODE_02": {...}, ... },
            adresses: { "CODE_03": {...}, ... },
            siren: { "CODE_04": {...}, ... }
        }
    }
    """
    mapping = {}
    reverse_mapping = {}
    # Texts deliberately left readable (city-only locations, the non-street part
    # of a partially anonymised address). They go to `ignored` so that the admin
    # rebuild (originals-pipeline.cjs) does not code them back from the raw scan.
    left_visible: List[str] = []
    extracted_data = {
        "personnes_physiques": {},
        "societes": {},
        "adresses": {},
        "siren": {},
        "autres": {}  # For emails, phones, etc.
    }

    # Entity type to category mapping
    # ORGANIZATION_* variants (e.g. ORGANIZATION_SA, ORGANIZATION_GMBH) are handled
    # by the startswith fallback below — no need to enumerate every legal form here.
    category_map = {
        "PERSON": "personnes_physiques",
        "ORGANIZATION": "societes",
        "LOCATION": "adresses",
        "SIREN": "siren",
        "EMAIL": "autres",
        "PHONE": "autres",
        "CREDIT_CARD": "autres",
        "IBAN": "autres",
        "IP_ADDRESS": "autres",
        "URL": "autres",
    }

    # Code counters per category
    counters = {
        "personnes_physiques": 1,
        "societes": 1,
        "adresses": 1,
        "siren": 1,
        "autres": 1
    }
    # Sociétés : un compteur par sigle (SA, SARL, GMBH…) et un pour PERS_MORALE,
    # séparé de `counters["societes"]` qui n'est plus utilisé pour les coder.
    societe_counters: Dict[str, int] = {}

    # Track seen entities to avoid duplicates across files
    seen_entities = {}  # text -> code
    seen_identifiers = {}  # (type, identifier_key) -> code

    _prepare_company_entities(consolidated_entities)

    for entity_type in consolidated_entities.get("entities", {}).keys():
        if entity_type == "PERSON":
            consolidated_entities["entities"][entity_type] = consolidate_duplicate_entities(
                consolidated_entities["entities"][entity_type]
            )

    for entity_type, entities in consolidated_entities.get("entities", {}).items():
        # Scalable fallback: ORGANIZATION_SA, ORGANIZATION_GMBH, etc. → societes
        category = category_map.get(entity_type) or (
            "societes" if entity_type.startswith("ORGANIZATION_") else "autres"
        )

        for entity in entities:
            text = entity["text"]
            text_lower = text.lower()
            seen_key = text_lower if category != "societes" else f"{entity.get('legalForm') or ''}\n{text_lower}"

            if seen_key in seen_entities:
                mapping[text] = seen_entities[seen_key]
                continue

            # Same identifier written another way: a variant of the code of the first spelling
            identifier = identifier_key(entity_type, text)
            if identifier is not None and (entity_type, identifier) in seen_identifiers:
                code = seen_identifiers[(entity_type, identifier)]
                mapping[text] = code
                seen_entities[text_lower] = code
                extracted_data[category][code]["variants"].append(text)
                continue

            # Generate code based on category
            if category == "personnes_physiques":
                code = f"PERSONNE_PHYSIQUE_{counters[category]:02d}"
                counters[category] += 1
            elif category == "societes":
                code = _next_societe_code(entity_type, societe_counters)
            elif category == "adresses":
                code = f"ADRESSE_{counters[category]:02d}"
                counters[category] += 1
            elif category == "siren":
                code = f"SIREN_{counters[category]:02d}"
                counters[category] += 1
            else:
                code = f"{_PSEUDONYM.get(entity_type, entity_type)}_{counters[category]:02d}"
                counters[category] += 1

            # Get variants from entity (pre-consolidated for PERSON entities)
            variants = entity.get("variants", [text])

            # Store mappings for all variants (no lowercase duplicates)
            for variant in variants:
                previous = mapping.get(variant)
                if previous and previous != code:
                    continue
                mapping[variant] = code

            reverse_mapping[code] = [text]
            seen_entities[seen_key] = code
            if identifier is not None:
                seen_identifiers[(entity_type, identifier)] = code

            # Store in extracted_data
            extracted_data[category][code] = {
                "original": text,
                "code": code,
                "variants": variants,
                "score": entity.get("score", 1.0),
                "recognizer": entity.get("recognizer", "unknown")
            }
            if category == "societes" and entity.get("legalForm"):
                extracted_data[category][code]["legalForm"] = entity["legalForm"]
            if entity_type in CHRONOLOGY_DATE_TYPES and normalize_document_date(text):
                extracted_data[category][code]["doc_date_iso"] = normalize_document_date(text)

            # Parse addresses for partial anonymization
            if category == "adresses":
                parsed_result = parse_address(text)
                extracted_data[category][code]["parsed"] = parsed_result

                # If city-only, don't add to mapping (no anonymization needed)
                if parsed_result.get("is_city_only"):
                    # Remove from mapping - city names stay visible
                    for variant in variants:
                        mapping.pop(variant, None)
                    left_visible.extend(variants)
                    reverse_mapping.pop(code, None)
                    seen_entities.pop(seen_key, None)
                    del extracted_data[category][code]
                    counters[category] -= 1  # Revert counter
                elif parsed_result.get("anonymization_strategy") == "partial":
                    # Update mapping to only anonymize street part
                    # Remove full address from mapping
                    for variant in variants:
                        mapping.pop(variant, None)
                    # Add only street part to mapping
                    street_part = parsed_result.get("street_part")
                    if street_part:
                        mapping[street_part] = code
                        # Update variants to only include street part
                        extracted_data[category][code]["variants"] = [street_part]
                        reverse_mapping[code] = [street_part]
                        left_visible.extend(v for v in variants if v != street_part)

    return {
        "mapping": mapping,
        "reverse_mapping": reverse_mapping,
        "extracted_data": extracted_data,
        **({"ignored": list(dict.fromkeys(left_visible))} if left_visible else {}),
    }


def merge_with_existing_mapping(new_mapping: Dict, existing_mapping: Optional[Dict], reserved_codes: Set[str] = frozenset()) -> Dict:
    """Merge new mapping with existing mapping, avoiding duplicates.

    Args:
        new_mapping: Newly generated mapping from current batch
        existing_mapping: Existing mapping data (or None)
        reserved_codes: Codes held by any case, never handed out again

    Returns:
        Merged mapping data
    """
    existing_mapping = existing_mapping or {}

    # `ignored` is written by the admin editor (originals-pipeline.cjs): entities
    # the lawyer removed by hand are false positives and must not come back.
    ignored = [str(text).strip() for text in existing_mapping.get('ignored', []) if str(text).strip()]
    ignored_lower = {text.lower() for text in ignored}
    left_visible: List[str] = []

    merged_mapping = {**existing_mapping.get('mapping', {})}
    merged_reverse = {**existing_mapping.get('reverse_mapping', {})}
    merged_extracted = {
        "personnes_physiques": {**existing_mapping.get('extracted_data', {}).get('personnes_physiques', {})},
        "societes": {**existing_mapping.get('extracted_data', {}).get('societes', {})},
        "adresses": {**existing_mapping.get('extracted_data', {}).get('adresses', {})},
        "siren": {**existing_mapping.get('extracted_data', {}).get('siren', {})},
        "autres": {**existing_mapping.get('extracted_data', {}).get('autres', {})}
    }

    new_texts: Dict[str, List[str]] = {}
    for text, code in new_mapping.get('mapping', {}).items():
        new_texts.setdefault(code, []).append(text)
    new_person_groups = {}
    for code, entry in new_mapping.get('extracted_data', {}).get('personnes_physiques', {}).items():
        texts = [
            text for text in _person_entry_texts(code, entry, new_mapping.get('reverse_mapping', {}), new_texts.get(code))
            if text.lower() not in ignored_lower
        ]
        if texts:
            new_person_groups[code] = texts
    person_survivors = _merge_person_clusters(merged_mapping, merged_reverse, merged_extracted, new_person_groups)

    new_societe_groups = {}
    for code, entry in new_mapping.get('extracted_data', {}).get('societes', {}).items():
        texts = [
            text for text in _person_entry_texts(code, entry, new_mapping.get('reverse_mapping', {}), new_texts.get(code))
            if text.lower() not in ignored_lower
        ]
        if texts:
            new_societe_groups[code] = texts

    # Find highest existing code numbers per category
    code_counters = {
        "personnes_physiques": 1,
        "adresses": 1,
        "siren": 1,
        "autres": 1
    }
    # Sociétés : un compteur par sigle (SA, SARL, GMBH…) + PERS_MORALE, amorcé
    # depuis les codes déjà présents. Le bucket `societes` d'extracted_data donne
    # les codes société quelle que soit leur forme (bare SA_3 comme legacy
    # ORBEX SA), là où un test par sous-chaîne ne reconnaîtrait pas SA_3.
    societe_counters: Dict[str, int] = {}

    # Codes retired by a merge no longer appear anywhere else but must never be
    # reissued to another entity.
    def retired_in(*buckets: str) -> set:
        return {
            retired
            for bucket in buckets
            for entry in merged_extracted.get(bucket, {}).values()
            for retired in (entry.get("codes_retires") or [])
        }

    retired_codes = retired_in(*merged_extracted)
    used_codes = set(merged_reverse) | set(merged_mapping.values()) | set(reserved_codes) | retired_codes
    used_codes.update(code for entries in merged_extracted.values() for code in entries)
    for code in used_codes:
        if not re.search(r"_\d+$", code):
            continue
        if "PERSONNE_PHYSIQUE_" in code or code.startswith("DIRIGEANT_"):
            num = int(code.split("_")[-1])
            code_counters["personnes_physiques"] = max(code_counters["personnes_physiques"], num + 1)
        elif code.startswith("ADRESSE_"):
            num = int(code.split("_")[-1])
            code_counters["adresses"] = max(code_counters["adresses"], num + 1)
        elif code.startswith("SIREN_"):
            num = int(code.split("_")[-1])
            code_counters["siren"] = max(code_counters["siren"], num + 1)

    for code in set(merged_extracted.get("societes", {}).keys()) | set(reserved_codes) | retired_in("societes"):
        match = re.search(r"_(\d+)$", code)
        if not match:
            continue
        key = _societe_counter_key_of_code(code)
        societe_counters[key] = max(societe_counters.get(key, 0), int(match.group(1)))

    # Sociétés : même société = même code (cf. cluster_company_groups). Un code de
    # forme (SA_n) l'emporte sur PERS_MORALE_n ; les codes écartés sont retirés.
    def next_societe_code(source_code: str) -> str:
        key = _societe_counter_key_of_code(source_code)
        n = societe_counters.get(key, 0) + 1
        societe_counters[key] = n
        return f"{key}_{n:02d}"

    def mint_societe_code(source_code: str) -> str:
        new_code = next_societe_code(source_code)
        while new_code in used_codes:
            new_code = next_societe_code(source_code)
        used_codes.add(new_code)
        return new_code

    societe_survivors = _merge_societe_clusters(
        merged_mapping, merged_reverse, merged_extracted, new_societe_groups, mint_societe_code
    )

    seen_entities_lower = {k.lower(): v for k, v in merged_mapping.items()}
    for entries in merged_extracted.values():
        for code, entry in entries.items():
            if _code_stem(code.strip()) in UNMASKED_CODE_STEMS:
                for text in [entry.get("original"), *(entry.get("variants") or [])]:
                    if text:
                        seen_entities_lower.setdefault(text.lower(), code)

    # Identifiants (téléphone, SIREN...) : (type, clé) -> code existant, d'après le préfixe du code.
    # Une nouvelle écriture de la même valeur rejoint ce code ; les doublons déjà présents restent.
    identifier_codes: Dict[tuple, str] = {}
    for code, texts in [*((c, [t]) for t, c in merged_mapping.items()), *merged_reverse.items()]:
        kind = identifier_kind(code)
        for text in texts if kind else ():
            key = identifier_key(kind, text)
            if key is not None:
                identifier_codes.setdefault((kind, key), code)
    # Une écriture supprimée par l'utilisateur écarte les autres écritures de la même valeur.
    ignored_keys = {
        kind: {key for key in (identifier_key(kind, text) for text in ignored) if key is not None}
        for kind in IDENTIFIER_KINDS
    }

    def is_ignored(kind: Optional[str], text: str) -> bool:
        return text.lower() in ignored_lower or (
            kind is not None and identifier_key(kind, text) in ignored_keys[kind])

    # Merge new entries
    for text, code in new_mapping.get('mapping', {}).items():
        text_lower = text.lower()

        category = None
        for cat_key in merged_extracted.keys():
            if code in new_mapping.get('extracted_data', {}).get(cat_key, {}):
                category = cat_key
                break

        if not category:
            category = "autres"

        old_entry = new_mapping.get('extracted_data', {}).get(category, {}).get(code, {})
        variants = old_entry.get("variants", [text])
        candidate_texts = list(dict.fromkeys([text, *variants]))

        if category == "personnes_physiques":
            existing_code = person_survivors.get(code)
            if existing_code:
                accepted_texts = [candidate for candidate in candidate_texts if candidate.lower() not in ignored_lower]
                _merge_person_entry(
                    merged_mapping,
                    merged_reverse,
                    merged_extracted,
                    existing_code,
                    accepted_texts,
                    old_entry,
                )
                for candidate in accepted_texts:
                    seen_entities_lower[candidate.lower()] = existing_code
                continue

        if category == "societes":
            existing_code = societe_survivors.get(code)
            if existing_code:
                accepted_texts = [candidate for candidate in candidate_texts if candidate.lower() not in ignored_lower]
                _merge_person_entry(
                    merged_mapping,
                    merged_reverse,
                    merged_extracted,
                    existing_code,
                    accepted_texts,
                    old_entry,
                    "societes",
                )
                for candidate in accepted_texts:
                    seen_entities_lower[candidate.lower()] = existing_code
                continue

        # Skip if already exists (use existing code)
        if text_lower in seen_entities_lower:
            continue

        # Skip entities the lawyer discarded from the mapping
        kind = identifier_kind(code) if category in ("siren", "autres") else None
        if is_ignored(kind, text):
            continue

        # Same identifier as an existing code, written another way: one more variant of that code
        key = identifier_key(kind, text) if kind else None
        existing_code = identifier_codes.get((kind, key)) if key is not None else None
        if existing_code:
            bucket = next((name for name, entries in merged_extracted.items() if existing_code in entries), "autres")
            entry = merged_extracted[bucket].get(existing_code, {})
            known_texts = [t for t, c in merged_mapping.items() if c == existing_code]
            original = entry.get("original") or next(iter(known_texts), text)
            accepted_texts = [candidate for candidate in candidate_texts if not is_ignored(kind, candidate)]
            _merge_person_entry(
                merged_mapping,
                merged_reverse,
                merged_extracted,
                existing_code,
                [*_person_entry_texts(existing_code, entry, merged_reverse, known_texts), *accepted_texts],
                None,
                bucket,
            )
            merged_extracted[bucket][existing_code]["original"] = original
            for candidate in accepted_texts:
                seen_entities_lower[candidate.lower()] = existing_code
            continue

        # Generate new code with incremented counter
        def next_code() -> str:
            if category == "societes":
                return next_societe_code(code)
            prefix = {
                "personnes_physiques": "PERSONNE_PHYSIQUE",
                "adresses": "ADRESSE",
                "siren": "SIREN",
            }.get(category) or _code_stem(code) or "AUTRE"
            candidate = f"{prefix}_{code_counters[category]:02d}"
            code_counters[category] += 1
            return candidate

        new_code = next_code()
        while new_code in used_codes:
            new_code = next_code()
        used_codes.add(new_code)

        # Add all variants to merged structures (no lowercase duplicates)
        accepted_variants = [variant for variant in variants if not is_ignored(kind, variant)]
        for variant in accepted_variants:
            merged_mapping[variant] = new_code
            seen_entities_lower[variant.lower()] = new_code
            variant_key = identifier_key(kind, variant) if kind else None
            if variant_key is not None:
                identifier_codes.setdefault((kind, variant_key), new_code)

        seen_entities_lower[text_lower] = new_code

        # Update reverse mapping
        original = new_mapping.get('reverse_mapping', {}).get(code, [text])[0]
        merged_reverse[new_code] = [original]

        # Update extracted_data
        merged_extracted[category][new_code] = {
            "original": original,
            "code": new_code,
            "variants": accepted_variants,
            "score": old_entry.get("score", 1.0),
            "recognizer": old_entry.get("recognizer", "unknown")
        }
        if old_entry.get("legalForm"):
            merged_extracted[category][new_code]["legalForm"] = old_entry["legalForm"]
        if old_entry.get("doc_date_iso"):
            merged_extracted[category][new_code]["doc_date_iso"] = old_entry["doc_date_iso"]

        # Parse addresses for partial anonymization (same logic as convert_to_anonymization_format)
        if category == "adresses":
            parsed_result = parse_address(original)
            merged_extracted[category][new_code]["parsed"] = parsed_result

            # If city-only, don't add to mapping (no anonymization needed)
            if parsed_result.get("is_city_only"):
                # Remove from merged structures
                for variant in variants:
                    merged_mapping.pop(variant, None)
                left_visible.extend(variants)
                merged_reverse.pop(new_code, None)
                del merged_extracted[category][new_code]
                # Don't increment counter since we're removing this entry
            elif parsed_result.get("anonymization_strategy") == "partial":
                # Update mapping to only anonymize street part
                # Remove full address from mapping
                for variant in variants:
                    merged_mapping.pop(variant, None)
                # Add only street part to mapping
                street_part = parsed_result.get("street_part")
                if street_part:
                    merged_mapping[street_part] = new_code
                    # Update variants to only include street part
                    merged_extracted[category][new_code]["variants"] = [street_part]
                    merged_reverse[new_code] = [street_part]
                    left_visible.extend(v for v in variants if v != street_part)

    merged_ignored = list(dict.fromkeys(
        ignored + [str(text).strip() for text in new_mapping.get('ignored', []) if str(text).strip()] + left_visible
    ))
    add_bare_person_variants(merged_mapping, merged_reverse, merged_extracted, ignored_lower)
    add_person_name_part_variants(merged_mapping, merged_reverse, merged_extracted, ignored_lower)
    return {
        "mapping": merged_mapping,
        "reverse_mapping": merged_reverse,
        "extracted_data": merged_extracted,
        **({"ignored": merged_ignored} if merged_ignored else {}),
    }


def merge_existing_duplicates(current_mapping: Dict, reserved_codes: Set[str] = frozenset()) -> Optional[Dict]:
    if not current_mapping:
        return None
    merged = merge_with_existing_mapping({}, current_mapping, reserved_codes)
    if set(merged["reverse_mapping"]) == set(current_mapping.get("reverse_mapping", {})):
        return None
    return merged


def emit_mapping(mapping_data: Dict) -> None:
    """Send the merged mapping to PieceMaker, which writes it to its database."""
    payload = {
        **mapping_data,
        "mapping": dict(sorted(
            mapping_data.get("mapping", {}).items(),
            key=lambda item: (-len(item[0]), item[0].casefold()),
        )),
    }
    print("MAPPING:" + json.dumps(payload, ensure_ascii=False, separators=(",", ":")), flush=True)


def load_anonymization_state(state_path: Path) -> Dict:
    """Load the non-sensitive per-file processing manifest."""
    try:
        with open(state_path, "r", encoding="utf-8") as state_file:
            raw = json.load(state_file)
    except (FileNotFoundError, json.JSONDecodeError, OSError):
        raw = {}
    source_files = raw.get("files", {}) if isinstance(raw, dict) else {}
    files = {}
    if isinstance(source_files, dict):
        for key, entry in source_files.items():
            if not isinstance(entry, dict):
                continue
            if "size" in entry and "mtimeMs" in entry:
                legacy = {
                    "size": entry["size"],
                    "mtimeMs": entry["mtimeMs"],
                    **({"updatedAt": entry["scannedAt"]} if entry.get("scannedAt") else {}),
                }
                files[key] = {"converted": legacy, "scanned": legacy}
            else:
                files[key] = {
                    phase: value for phase, value in entry.items()
                    if phase in ("converted", "scanned") and isinstance(value, dict)
                }
    return {"version": 1, "files": files}


def anonymization_state_key(source_file: str, case_root: str) -> Optional[str]:
    """Hash source identity so the manifest itself contains no filename."""
    source = Path(source_file).resolve()
    try:
        identity = source.relative_to(Path(case_root).resolve()).as_posix()
    except ValueError:
        # Standalone CLI use can place outputs outside the input tree. Hashing
        # the absolute identity preserves --skip-existing without persisting it.
        identity = f"absolute:{source.as_posix()}"
    # Match the Node side (anonymization-state.cjs): an accented filename must
    # hash identically whether it reaches us as NFC or NFD, or the document-index
    # join drops it. Normalise to NFC on both sides, independent of the OS.
    identity = unicodedata.normalize("NFC", identity)
    return hashlib.sha256(identity.encode("utf-8")).hexdigest()


def source_fingerprint(source_file: str) -> Dict:
    stat = os.stat(source_file)
    return {"size": stat.st_size, "mtimeMs": stat.st_mtime_ns // 1_000_000}


def source_state_entry(state: Dict, source_file: str, case_root: str) -> Optional[Dict]:
    key = anonymization_state_key(source_file, case_root)
    return state.get("files", {}).get(key) if key else None


def source_is_processed(state: Dict, source_file: str, case_root: str, phase: str) -> bool:
    entry = source_state_entry(state, source_file, case_root)
    if not isinstance(entry, dict):
        return False
    phase_entry = entry.get(phase)
    # Backward compatibility with the first, flat state format.
    if not isinstance(phase_entry, dict):
        phase_entry = entry if "size" in entry and "mtimeMs" in entry else None
    if not phase_entry:
        return False
    fingerprint = source_fingerprint(source_file)
    return phase_entry.get("size") == fingerprint["size"] and phase_entry.get("mtimeMs") == fingerprint["mtimeMs"]


def source_is_converted(state: Dict, source_file: str, case_root: str) -> bool:
    return source_is_processed(state, source_file, case_root, "converted")


def source_is_anonymized(state: Dict, source_file: str, case_root: str) -> bool:
    return source_is_processed(state, source_file, case_root, "scanned")


def update_processing_state(
    state_path: Path, case_root: str, source_files: List[str], phase: str, ocr_missing: bool = False
) -> None:
    """Atomically add successful conversions/scans without paths or entities."""
    if not source_files:
        return
    state = load_anonymization_state(state_path)
    updated_at = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    for source_file in source_files:
        key = anonymization_state_key(source_file, case_root)
        if not key:
            continue
        fingerprint = {**source_fingerprint(source_file), "updatedAt": updated_at}
        entry = state["files"].get(key, {})
        previous_ocr = entry.get("converted", {}).get("ocr")
        entry[phase] = fingerprint
        if phase == "converted" and ocr_missing:
            entry["converted"] = {**fingerprint, "ocr": "missing"}
        if phase == "scanned":
            entry["converted"] = {**fingerprint, **({"ocr": previous_ocr} if previous_ocr else {})}
        state["files"][key] = entry
    state_path.parent.mkdir(parents=True, exist_ok=True)
    temporary = state_path.with_name(f"{state_path.name}.piecemaker-{os.getpid()}.tmp")
    with open(temporary, "w", encoding="utf-8") as state_file:
        json.dump(state, state_file, indent=2, ensure_ascii=False)
        state_file.write("\n")
    os.chmod(temporary, 0o600)
    os.replace(temporary, state_path)


def update_anonymization_state(state_path: Path, case_root: str, source_files: List[str]) -> None:
    update_processing_state(state_path, case_root, source_files, "scanned")


# ---------------------------------------------------------------------------
# Per-document index — chronology / nature / entity attribution
# ---------------------------------------------------------------------------
# The individual sensitive maps are the only place that knows which entities and
# which document_meta belong to a given file; they are deleted right after the
# merge, so the attribution has to be captured here. The persistent index keys
# each document by the SAME hash the scan-state manifest uses (a filename can
# carry a client's name), and stores only entity CODES plus the non-PII
# nature/date/juridiction. It is never a source of clear PII on disk.

def load_document_index(index_path: Path) -> Dict:
    try:
        with open(index_path, "r", encoding="utf-8") as handle:
            raw = json.load(handle)
    except (FileNotFoundError, json.JSONDecodeError, OSError):
        raw = {}
    documents = raw.get("documents", {}) if isinstance(raw, dict) else {}
    index = {"version": 2, "documents": documents if isinstance(documents, dict) else {}}
    for pending_root in ("overrides", "entityDecisions"):
        pending = raw.get(pending_root) if isinstance(raw, dict) else None
        if isinstance(pending, dict) and pending:
            index[pending_root] = pending
    return index


def _mapping_code_lookup(final_mapping_data: Dict) -> Dict[str, str]:
    """Case-insensitive {variant -> code}, longest variant first so a short name
    that is a substring of a stored variant does not shadow the longer code."""
    lookup: Dict[str, str] = {}
    items = sorted(
        final_mapping_data.get("mapping", {}).items(),
        key=lambda kv: len(kv[0]),
        reverse=True,
    )
    for variant, code in items:
        key = str(variant).strip().lower()
        if key:
            lookup.setdefault(key, code)
    return lookup


# Legal-form / generic tokens shared by company names and court names alike —
# excluded from the sensitive set so a real "Tribunal de commerce" is not scrubbed
# because some mapped company is a "... SA".
_FREE_TEXT_STOPWORDS = frozenset({
    "sarl", "sasu", "société", "societe", "compagnie", "groupe", "group",
    "holding", "association", "syndicat", "france",
})


def _sensitive_tokens(final_mapping_data: Dict) -> Set[str]:
    """Distinctive tokens (>=4 chars) of every mapped entity.

    Used to scrub free-text metadata (the juridiction): GLiNER's extract_json
    "juridiction" head routinely mis-captures a litigant's name as the court, and
    that name must never reach the non-PII index. Any free-text field sharing a
    token with a mapped entity is dropped rather than stored in clear.
    """
    tokens: Set[str] = set()
    for variant in final_mapping_data.get("mapping", {}):
        for token in re.findall(r"[a-zà-ÿ0-9]{4,}", str(variant).lower()):
            if token not in _FREE_TEXT_STOPWORDS:
                tokens.add(token)
    return tokens


def _scrub_free_text(value, sensitive_tokens: Set[str]) -> Optional[str]:
    """Return the text, or None if it carries any mapped-entity token (PII)."""
    if not value:
        return None
    text = str(value).strip()
    if not text:
        return None
    found = set(re.findall(r"[a-zà-ÿ0-9]{4,}", text.lower()))
    # Noise-only extraction ("SA", "n/a", "RCS") carries no court name — drop it.
    if not found:
        return None
    if found & sensitive_tokens:
        return None
    return text


def _codes_for_entities(entities: Dict, code_lookup: Dict[str, str]) -> List[str]:
    codes: Set[str] = set()
    for entity_list in (entities or {}).values():
        if not isinstance(entity_list, list):
            continue
        for entity in entity_list:
            text = entity.get("text") if isinstance(entity, dict) else None
            if not text:
                continue
            code = code_lookup.get(str(text).strip().lower())
            if code:
                codes.add(code)
    return sorted(codes)


def write_document_index(
    index_path: Path,
    case_root: str,
    scan_records: List[Dict],
    final_mapping_data: Dict,
) -> int:
    """Merge this run's scanned documents into <case>/.piecemaker/document-index.json.

    Returns the number of document entries written/updated.
    """
    if not scan_records:
        return 0
    code_lookup = _mapping_code_lookup(final_mapping_data)
    sensitive_tokens = _sensitive_tokens(final_mapping_data)
    index = load_document_index(index_path)
    updated_at = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    written = 0
    for record in scan_records:
        source = record.get("source")
        if not source:
            continue
        # The payload fields are captured in-memory before the transient scan
        # workspace is cleaned; fall back to re-reading json_path for standalone
        # callers (and tests) that pass the file directly.
        if "entities" in record or "document_meta" in record:
            entities = record.get("entities") or {}
            meta = record.get("document_meta") or {}
        else:
            try:
                with open(record.get("json_path"), "r", encoding="utf-8") as handle:
                    data = json.load(handle)
            except (FileNotFoundError, json.JSONDecodeError, OSError, TypeError):
                continue
            entities = data.get("entities") or {}
            meta = data.get("document_meta") or {}
        key = anonymization_state_key(source, case_root)
        if not key:
            continue
        index["documents"][key] = {
            "nature": meta.get("nature"),
            "nature_confidence": meta.get("nature_confidence"),
            "doc_date": meta.get("doc_date"),
            "doc_date_iso": meta.get("doc_date_iso"),
            "localisation": _scrub_free_text(meta.get("juridiction"), sensitive_tokens),
            "personnes_visees": _codes_for_entities(entities, code_lookup),
            "updatedAt": updated_at,
        }
        written += 1
    if not written:
        return 0
    index_path.parent.mkdir(parents=True, exist_ok=True)
    temporary = index_path.with_name(f"{index_path.name}.piecemaker-{os.getpid()}.tmp")
    with open(temporary, "w", encoding="utf-8") as handle:
        # Index interne compact : moins de volume et de tokens à la lecture.
        json.dump(index, handle, ensure_ascii=False, separators=(",", ":"))
        handle.write("\n")
    os.chmod(temporary, 0o600)
    os.replace(temporary, index_path)
    return written


def run_pipeline(resources: PipelineResources):
    """Main pipeline orchestration."""
    parser = argparse.ArgumentParser(
        description="Convert documents to Markdown and scan for sensitive data",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=__doc__,
    )

    parser.add_argument(
        "files", nargs="+", help="Input files to process (PDF, DOCX, images, etc.)"
    )
    parser.add_argument(
        "-o",
        "--output",
        required=True,
        help="Output directory for Markdown files",
    )
    parser.add_argument(
        "--engine",
        choices=["auto", "markitdown", "small", "mineru"],
        default="auto",
        help="Conversion engine (default: auto)",
    )
    parser.add_argument(
        "--ocr-missing",
        choices=["ask", "continue"],
        default="continue",
        help=(
            "When scanned documents need OCR but PP-OCRv6 Small is not installed: 'ask' stops before "
            "any work and prints OCR_REQUIRED:<json>; 'continue' converts them from their text layer only"
        ),
    )
    parser.add_argument(
        "--document-id",
        default="default",
        help=argparse.SUPPRESS,
    )
    parser.add_argument(
        "--database",
        required=True,
        help="PieceMaker database (auth.db): codes held by every case are reserved; the case mapping comes on stdin",
    )
    parser.add_argument(
        "--state-file",
        default=None,
        help="Technical scan-state manifest (default: <output>/.piecemaker/anonymization-state.json)",
    )
    parser.add_argument(
        "--case-root",
        default=None,
        help=(
            "Legal-case root used to key the scan-state manifest. Defaults to "
            "--output for standalone CLI use; the admin pipeline passes the case "
            "directory so state keys match even when --output is a subfolder."
        ),
    )
    parser.add_argument(
        "--skip-existing",
        action="store_true",
        help="Reuse existing Markdown and scans whose source fingerprint is unchanged",
    )
    parser.add_argument(
        "--rescan",
        action="store_true",
        help="With --skip-existing, reuse Markdown but scan every file again (case without entities)",
    )
    args = parser.parse_args()
    progress_context = {"offset": 0, "total": 0, "active_chunks": 0}

    # Validate input files
    input_files = []
    for f in args.files:
        if not os.path.exists(f):
            print(f"⚠️  File not found: {f}", file=sys.stderr)
        else:
            input_files.append(f)

    if not input_files:
        print("❌ No valid input files provided", file=sys.stderr)
        return 1

    # Ensure output directory exists
    os.makedirs(args.output, exist_ok=True)
    reserved_codes = load_reserved_codes(args.database)
    current_mapping = read_mapping_seed()
    state_target = Path(args.state_file) if args.state_file else Path(args.output) / ".piecemaker" / "anonymization-state.json"
    # Base pour les clés du manifeste : le dossier juridique, découplé de --output
    # (désormais un sous-dossier). Les sources vivent sous le dossier, pas sous la
    # sortie ; sans ce découplage leur clé ne correspondrait plus à celle du Node.
    state_case_root = args.case_root or args.output
    anonymization_state = load_anonymization_state(state_target)

    print(f"🚀 Starting Convert & Scan Pipeline")
    print(f"   Files: {len(input_files)}")
    print(f"   Output: {args.output}")
    print(f"   Engine: {args.engine}")
    print()

    markdown_stems = markdown_stems_for_batch(input_files, state_case_root)

    # What is left to do, decided before anything runs: the scanner worker loads
    # ~1.2GB of GLiNER2-PII weights, so it must only start when at least one
    # file actually needs a PII scan.
    def stem_key(stem: str) -> str:
        return unicodedata.normalize("NFC", stem).casefold()

    owners = Counter(stem_key(Path(source).stem) for source in input_files)
    owners.update(stem_key(stem) for stem in markdown_stems.values())

    ocr_ready = args.engine in ("small", "mineru") or (args.engine == "auto" and ocr_available())

    def converted_without_ocr(input_file: str) -> bool:
        entry = source_state_entry(anonymization_state, input_file, state_case_root) or {}
        return entry.get("converted", {}).get("ocr") == "missing"

    def reusable_markdown(input_file: str) -> Optional[Path]:
        if ocr_ready and converted_without_ocr(input_file):
            return None
        current = Path(args.output) / f"{markdown_stems[input_file]}.md"
        if current.exists():
            entry = source_state_entry(anonymization_state, input_file, state_case_root)
            return current if entry is None or source_is_converted(anonymization_state, input_file, state_case_root) else None
        stem = Path(input_file).stem
        if owners[stem_key(stem)] != 1 or not source_is_converted(anonymization_state, input_file, state_case_root):
            return None
        legacy = Path(args.output) / f"{stem}.md"
        return legacy if legacy.is_file() else None

    def case_relative_name(input_file: str) -> str:
        try:
            return Path(input_file).resolve().relative_to(Path(state_case_root).resolve()).as_posix()
        except ValueError:
            return Path(input_file).name

    reusable = {f: reusable_markdown(f) for f in input_files} if args.skip_existing else {}
    conversions = [f for f in input_files if reusable.get(f) is None]
    ocr_fallback = set() if ocr_ready else {f for f in conversions if needs_ocr(f)}
    reconverted_with_ocr = {f for f in conversions if ocr_ready and converted_without_ocr(f)}

    if ocr_fallback and args.engine == "auto" and args.ocr_missing == "ask":
        files = sorted(case_relative_name(f) for f in ocr_fallback)
        print(f"OCR_REQUIRED:{json.dumps({'files': files}, ensure_ascii=False)}", flush=True)
        return EXIT_OCR_REQUIRED

    scan_needed = bool(reconverted_with_ocr) or any(
        not (args.skip_existing and not args.rescan and source_is_anonymized(anonymization_state, f, state_case_root))
        for f in input_files
    )

    # Start scanner worker immediately so model loading overlaps with Phase 1.
    if scan_needed:
        resources.scanner_worker = start_scanner_worker()
        scanner_worker = resources.scanner_worker
    else:
        scanner_worker = None
        print("✅ Every PII scan is already up to date — GLiNER not started")
    print()

    # Phase 1: Convert all files to Markdown
    print("=" * 70)
    print("PHASE 1: CONVERTING DOCUMENTS TO MARKDOWN")
    print("=" * 70)
    print()

    md_files = []
    md_sources = {}
    convert_success_count = 0
    failed_documents = []

    for i, input_file in enumerate(input_files, start=1):
        print_progress("CONVERT", i, len(input_files))
        existing_md = reusable.get(input_file)

        if existing_md is not None:
            print(f"📄 [{i}/{len(input_files)}] Already converted, reusing: {existing_md.name}")
            md_files.append(str(existing_md))
            md_sources[str(existing_md)] = input_file
            update_processing_state(
                state_target, state_case_root, [input_file], "converted",
                ocr_missing=converted_without_ocr(input_file),
            )
            convert_success_count += 1
            print()
            continue

        print(f"📄 [{i}/{len(input_files)}] Converting: {Path(input_file).name}")
        without_ocr = input_file in ocr_fallback
        if without_ocr:
            print("   ⚠️  Scanned document converted without OCR (PP-OCRv6 Small not installed): text layer only")

        success, md_path, reason = convert_file(
            input_file,
            args.output,
            engine="markitdown" if without_ocr else args.engine,
            output_name=markdown_stems[input_file],
        )

        if success and md_path:
            print(f"   ✅ Markdown generated: {Path(md_path).name}")
            md_files.append(md_path)
            md_sources[md_path] = input_file
            update_processing_state(
                state_target, state_case_root, [input_file], "converted", ocr_missing=without_ocr
            )
            convert_success_count += 1
        else:
            failure = {"file": case_relative_name(input_file), "reason": reason or "conversion échouée"}
            failed_documents.append(failure)
            print(f"CONVERSION_FAILED:{json.dumps(failure, ensure_ascii=False)}", flush=True)
            print(f"   ❌ Conversion failed, skipping: {failure['reason']}")

        print()

    for md_file in md_files:
        source = md_sources[md_file]
        ready = {
            "file": case_relative_name(source),
            "markdown": Path(md_file).name,
            "reused": reusable.get(source) is not None,
        }
        print(f"CONVERSION_READY:{json.dumps(ready, ensure_ascii=False)}", flush=True)

    if failed_documents:
        print(
            f"⚠️  {len(failed_documents)} document(s) non converti(s) : le traitement continue avec les autres",
            file=sys.stderr,
        )
        print()

    print(
        f"✅ Phase 1 complete: {convert_success_count}/{len(input_files)} files converted"
    )
    print()

    # Phase 2: Scan all Markdown files for PII
    print("=" * 70)
    print("PHASE 2: SCANNING FOR SENSITIVE DATA")
    print("=" * 70)
    print()

    pending_scans = [
        md_file
        for md_file in md_files
        if md_sources[md_file] in reconverted_with_ocr
        or not (
            args.skip_existing
            and not args.rescan
            and source_is_anonymized(anonymization_state, md_sources[md_file], state_case_root)
        )
    ]
    skipped_scans = len(md_files) - len(pending_scans)
    if skipped_scans:
        print(f"⏭️  {skipped_scans} file(s) already scanned, left untouched")

    chunk_counts = {md_file: count_gliner_chunks(md_file) for md_file in pending_scans}
    total_chunks = sum(chunk_counts.values())
    progress_context["total"] = total_chunks

    # Wait for the scanner worker to finish loading models. One retry cleans up
    # and relaunches a stalled/dead worker; a second failure aborts the job so
    # the heavyweight model is never reloaded once per document.
    worker_ready = wait_for_worker_ready(scanner_worker, progress_context) if pending_scans else False

    if pending_scans and not worker_ready:
        print("⚠️  Scanner worker not ready — cleaning up and retrying once", file=sys.stderr)
        stop_scanner_worker(scanner_worker)
        resources.scanner_worker = start_scanner_worker()
        scanner_worker = resources.scanner_worker
        worker_ready = wait_for_worker_ready(scanner_worker, progress_context)

    if pending_scans and not worker_ready:
        raise RuntimeError(
            "Scanner GLiNER indisponible après deux tentatives ; "
            "le traitement est arrêté pour éviter de recharger le modèle pour chaque fichier."
        )
    print()

    scan_success_count = 0
    final_mapping_data = None
    index_path = state_target.parent / "document-index.json"
    # Raw detections contain PII. They live only in a private OS temporary
    # directory and are deleted individually as each file is merged.
    resources.scan_workspace = tempfile.TemporaryDirectory(prefix="piecemaker-scans-")
    scan_workspace = resources.scan_workspace
    scan_output_dir = scan_workspace.name

    emit_chunk_progress(0, total_chunks)
    completed_chunks = 0
    for i, md_file in enumerate(pending_scans, start=1):
        print(f"🔍 [{i}/{len(pending_scans)}] Scanning: {Path(md_file).name}")

        progress_context["active_chunks"] = chunk_counts[md_file]
        success = scan_file_via_worker(
            scanner_worker,
            md_file,
            scan_output_dir,
            progress_context,
            completed_chunks,
        )
        if success:
            completed_chunks += chunk_counts[md_file]
            emit_chunk_progress(completed_chunks, total_chunks)

        if not success:
            print(f"   ⚠️  Scan failed, markdown preserved")
            print()
            continue

        json_path = Path(scan_output_dir) / f"{Path(md_file).stem}_sensitive_map.json"
        if not json_path.exists():
            print(f"   ⚠️  Scanner reported success without a payload", file=sys.stderr)
            print()
            continue

        print(f"   ✅ Sensitive entities collected")

        try:
            with open(json_path, "r", encoding="utf-8") as handle:
                payload = json.load(handle)
            entities = payload.get("entities") or {}
            document_meta = payload.get("document_meta") or {}
        except (FileNotFoundError, json.JSONDecodeError, OSError, KeyError):
            entities = {}
            document_meta = {}

        source = md_sources[md_file]
        consolidated = read_individual_mappings([str(json_path)])
        new_mapping_data = convert_to_anonymization_format(consolidated)
        final_mapping_data = merge_with_existing_mapping(new_mapping_data, current_mapping, reserved_codes)
        current_mapping = final_mapping_data
        emit_mapping(final_mapping_data)
        update_anonymization_state(state_target, state_case_root, [source])

        record = {
            "source": source,
            "json_path": str(json_path),
            "entities": entities,
            "document_meta": document_meta,
        }
        try:
            indexed = write_document_index(index_path, state_case_root, [record], final_mapping_data)
            if indexed:
                print(f"   🗂️  Document index updated")
        except Exception as exc:  # noqa: BLE001
            print(f"   ⚠️  Document index update skipped: {exc}", file=sys.stderr)

        json_path.unlink(missing_ok=True)
        scan_success_count += 1
        print()

    print(f"✅ Phase 2 complete: {scan_success_count}/{len(pending_scans)} files scanned")
    print()

    if not pending_scans:
        merged_duplicates = merge_existing_duplicates(current_mapping, reserved_codes)
        if merged_duplicates:
            emit_mapping(merged_duplicates)
            print("✅ Duplicate entities merged in the existing mapping")
        print("✅ No new scan to merge; mapping and processing state are already up to date")
        return 0

    if scan_success_count == 0:
        print("⚠️  No successful PII scan to merge", file=sys.stderr)
        print(f"✅ Pipeline complete: {convert_success_count}/{len(input_files)} files converted")
        print()
        return 1

    print("✅ Mapping sent to PieceMaker")
    print(f"   • Total entities: {len(final_mapping_data['mapping'])} variants")
    print(f"   • Unique codes: {len(final_mapping_data['reverse_mapping'])}")
    print()

    # Summary
    print("=" * 70)
    print("PIPELINE COMPLETE")
    print("=" * 70)
    print(f"📊 Results:")
    print(f"   • Converted: {convert_success_count}/{len(input_files)} files")
    print(f"   • Scanned: {scan_success_count}/{len(pending_scans)} files")
    print(f"   • Entities mapped: {len(final_mapping_data['mapping'])} variants")
    print(f"   • Unique entities: {len(final_mapping_data['reverse_mapping'])} codes")
    print(f"📂 Output directory: {args.output}")
    print()

    # Exit with success if at least one file was fully processed
    if scan_success_count > 0 or not pending_scans:
        return 0
    elif convert_success_count > 0:
        print(
            "⚠️  Warning: All scans failed, but markdown files are available",
            file=sys.stderr,
        )
        return 0
    else:
        return 1


def main():
    resources = PipelineResources()
    try:
        return run_pipeline(resources)
    finally:
        resources.close()


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        print("\n🛑 Pipeline cancelled by user", file=sys.stderr)
        sys.exit(130)
    except Exception as e:
        print(f"\n❌ Unexpected error: {e}", file=sys.stderr)
        import traceback

        traceback.print_exc()
        sys.exit(1)
