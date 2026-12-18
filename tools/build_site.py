#!/usr/bin/env python3
"""Build the preview site into _site/.

Copies site/ and data/ as-is and generates _site/manifest.json from
whatever topics and entries exist under data/. The page reads the
manifest at runtime, so adding an entry JSON file and pushing is all
it takes for new content to appear. Standard library only.
"""

import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "_site"


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(ROOT / "site", OUT)
    shutil.copytree(ROOT / "data", OUT / "data")

    topics = []
    for topic_file in sorted((ROOT / "data").glob("*/topic.json")):
        topic = json.loads(topic_file.read_text(encoding="utf-8"))
        entries = []
        for entry_file in sorted(topic_file.parent.glob("entries/*.json")):
            entry = json.loads(entry_file.read_text(encoding="utf-8"))
            entries.append({
                "id": entry["id"],
                "title": entry.get("title", entry["id"]),
                "question": entry.get("question", ""),
                "status": entry.get("status", "draft"),
                "passages": entry.get("passages", []),
                "path": "data/" + topic_file.parent.name +
                        "/entries/" + entry_file.name,
            })
        topics.append({
            "id": topic["id"],
            "title": topic.get("title", topic["id"]),
            "question": topic.get("question", ""),
            "terminology": topic.get("terminology", []),
            "further_debate": topic.get("further_debate", []),
            "status": topic.get("status", "draft"),
            "entries": entries,
        })

    manifest = {"topics": topics}
    (OUT / "manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8")
    total = sum(len(t["entries"]) for t in topics)
    print(f"Built _site: {len(topics)} topic(s), {total} entries.")


if __name__ == "__main__":
    main()
