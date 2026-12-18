#!/usr/bin/env python3
"""Regenerate each topic's entries.jsonl from its entry files.

Standard library only. Entries are sorted by id, one complete entry per
line, with keys in file order.
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"


def main():
    topics = sorted(p for p in DATA.iterdir() if p.is_dir()) if DATA.exists() else []
    if not topics:
        print("No topic directories found under data/.", file=sys.stderr)
        return 1
    for topic_dir in topics:
        entries = []
        for entry_file in sorted((topic_dir / "entries").glob("*.json")):
            entries.append(json.loads(entry_file.read_text(encoding="utf-8")))
        entries.sort(key=lambda e: e["id"])
        out = topic_dir / "entries.jsonl"
        with out.open("w", encoding="utf-8") as fh:
            for entry in entries:
                fh.write(json.dumps(entry, ensure_ascii=False) + "\n")
        print(f"{out.relative_to(ROOT)}: {len(entries)} entries")
    return 0


if __name__ == "__main__":
    sys.exit(main())
