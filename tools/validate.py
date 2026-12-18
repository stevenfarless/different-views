#!/usr/bin/env python3
"""Validate Different Views data against the schema rules.

Standard library only. Implements the subset of JSON Schema used by
schema/entry.schema.json and schema/topic.schema.json, plus cross-file
checks: entry id matches file path, view ids exist in the topic file,
related entries exist, and each topic's entries.jsonl matches its entry
files.

Exit code 0 means everything is valid.
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

errors = []


def fail(path, message):
    errors.append(f"{path}: {message}")


def check(value, schema, path, where):
    """Check value against the supported JSON Schema subset."""
    types = {
        "object": dict,
        "array": list,
        "string": str,
        "integer": int,
        "number": (int, float),
        "boolean": bool,
        "null": type(None),
    }
    expected = schema.get("type")
    if expected:
        expected_list = expected if isinstance(expected, list) else [expected]
        # bool is a subclass of int; reject it where integer is expected.
        if expected_list == ["integer"] and isinstance(value, bool):
            fail(path, f"{where}: expected integer, got boolean")
            return
        if not any(isinstance(value, types[name]) for name in expected_list):
            fail(path, f"{where}: expected {expected}, got {type(value).__name__}")
            return
    if "enum" in schema and value not in schema["enum"]:
        fail(path, f"{where}: {value!r} not in {schema['enum']}")
    if isinstance(value, str):
        if "minLength" in schema and len(value) < schema["minLength"]:
            fail(path, f"{where}: shorter than minLength {schema['minLength']}")
        if "pattern" in schema and not re.search(schema["pattern"], value):
            fail(path, f"{where}: {value!r} does not match {schema['pattern']}")
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        if "minimum" in schema and value < schema["minimum"]:
            fail(path, f"{where}: {value} below minimum {schema['minimum']}")
    if isinstance(value, list):
        if "minItems" in schema and len(value) < schema["minItems"]:
            fail(path, f"{where}: fewer than {schema['minItems']} items")
        if "items" in schema:
            for i, item in enumerate(value):
                check(item, schema["items"], path, f"{where}[{i}]")
    if isinstance(value, dict):
        for key in schema.get("required", []):
            if key not in value:
                fail(path, f"{where}: missing required field {key!r}")
        props = schema.get("properties", {})
        if schema.get("additionalProperties") is False:
            for key in value:
                if key not in props:
                    fail(path, f"{where}: unknown field {key!r}")
        for key, subschema in props.items():
            if key in value:
                check(value[key], subschema, path, f"{where}.{key}")


def check_further_debate(obj, path):
    """A published debate link needs a url; an unpublished one must not
    carry one, so a private or draft article URL can never leak."""
    for i, item in enumerate(obj.get("further_debate", [])):
        where = f"$.further_debate[{i}]"
        if item.get("status") == "published" and not item.get("url"):
            fail(path, f"{where}: status is published but url is missing")
        if item.get("status") == "coming-soon" and item.get("url"):
            fail(path, f"{where}: status is coming-soon but url is set; "
                       "omit url until the article is published")


def load_json(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        fail(path.relative_to(ROOT), f"cannot load JSON: {exc}")
        return None


def main():
    entry_schema = load_json(ROOT / "schema" / "entry.schema.json")
    topic_schema = load_json(ROOT / "schema" / "topic.schema.json")
    if entry_schema is None or topic_schema is None:
        print("\n".join(errors))
        return 1

    # The example entry must always validate.
    example = load_json(ROOT / "examples" / "example-entry.json")
    if example is not None:
        check(example, entry_schema, "examples/example-entry.json", "$")
        check_further_debate(example, "examples/example-entry.json")

    all_entry_ids = set()
    topics = sorted(p for p in DATA.iterdir() if p.is_dir()) if DATA.exists() else []
    if not topics:
        fail("data", "no topic directories found")

    for topic_dir in topics:
        rel = topic_dir.relative_to(ROOT)
        topic = load_json(topic_dir / "topic.json")
        view_ids = set()
        if topic is not None:
            check(topic, topic_schema, f"{rel}/topic.json", "$")
            check_further_debate(topic, f"{rel}/topic.json")
            if topic.get("id") != topic_dir.name:
                fail(f"{rel}/topic.json", f"id {topic.get('id')!r} does not match directory {topic_dir.name!r}")
            view_ids = {v.get("view_id") for v in topic.get("views", [])}

        entries = {}
        entries_dir = topic_dir / "entries"
        entry_files = sorted(entries_dir.glob("*.json")) if entries_dir.exists() else []
        if not entry_files:
            fail(str(rel), "no entry files found")
        for entry_file in entry_files:
            erel = entry_file.relative_to(ROOT)
            entry = load_json(entry_file)
            if entry is None:
                continue
            check(entry, entry_schema, str(erel), "$")
            check_further_debate(entry, str(erel))
            expected_id = f"{topic_dir.name}/{entry_file.stem}"
            if entry.get("id") != expected_id:
                fail(str(erel), f"id {entry.get('id')!r} does not match path {expected_id!r}")
            if entry.get("topic") != topic_dir.name:
                fail(str(erel), f"topic {entry.get('topic')!r} does not match directory {topic_dir.name!r}")
            if entry.get("id") in all_entry_ids:
                fail(str(erel), f"duplicate entry id {entry.get('id')!r}")
            all_entry_ids.add(entry.get("id"))
            for view in entry.get("views", []):
                if view_ids and view.get("view_id") not in view_ids:
                    fail(str(erel), f"view_id {view.get('view_id')!r} not defined in topic.json")
            entries[entry.get("id")] = entry

        # JSONL export must match the entry files exactly.
        jsonl_path = topic_dir / "entries.jsonl"
        if not jsonl_path.exists():
            fail(str(rel), "entries.jsonl missing; run tools/export_jsonl.py")
        else:
            lines = [ln for ln in jsonl_path.read_text(encoding="utf-8").splitlines() if ln.strip()]
            exported = {}
            for i, line in enumerate(lines, 1):
                try:
                    obj = json.loads(line)
                except json.JSONDecodeError as exc:
                    fail(f"{rel}/entries.jsonl", f"line {i}: invalid JSON: {exc}")
                    continue
                exported[obj.get("id")] = obj
            if exported != entries:
                fail(f"{rel}/entries.jsonl", "out of sync with entry files; run tools/export_jsonl.py")

    # Related-entry references must resolve (checked after all ids known).
    for topic_dir in topics:
        for entry_file in sorted((topic_dir / "entries").glob("*.json")):
            entry = load_json(entry_file)
            if entry is None:
                continue
            for related in entry.get("related_entries", []):
                if related not in all_entry_ids:
                    fail(str(entry_file.relative_to(ROOT)), f"related entry {related!r} does not exist")

    if errors:
        print(f"Validation failed with {len(errors)} error(s):")
        for error in errors:
            print(f"  {error}")
        return 1
    print(f"OK: {len(topics)} topic(s), {len(all_entry_ids)} entries validated.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
