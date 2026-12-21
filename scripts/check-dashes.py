#!/usr/bin/env python3
"""Fail if an em dash or en dash appears in copy, comments, docs, scripts, or tests (spec rule)."""
import pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
SKIP = {"node_modules", "dist", ".git", ".wrangler", "assets-src", "package-lock.json"}
EXT = {".ts", ".tsx", ".json", ".md", ".mjs", ".py", ".css", ".html", ".jsonc", ".txt", ".svg"}
BAD = {"\u2014": "em dash", "\u2013": "en dash"}
hits = 0
for p in ROOT.rglob("*"):
    if not p.is_file() or p.suffix not in EXT or any(s in p.parts for s in SKIP):
        continue
    if p.name == "map-dots.svg" or p.parent.name == "img":
        continue
    try:
        text = p.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        continue
    for n, line in enumerate(text.splitlines(), 1):
        for ch, name in BAD.items():
            if ch in line:
                hits += 1
                print(f"{p.relative_to(ROOT)}:{n}: {name}: {line.strip()[:100]}")
print(f"check-dashes: {hits} hit(s)")
sys.exit(1 if hits else 0)
