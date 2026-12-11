#!/usr/bin/env python3
"""Narrate every Case File line with the local Kokoro engine (hf-lab) and write assets/casefile/audio/<key>.mp3.

Run: ~/hf-lab/.venv/bin/python tools/casefile/build-audio.py
Cached by text+voice: unchanged lines are not re-rendered. No network, no paid service, no student data.
"""
import json, re, subprocess, sys, shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets/casefile/audio"
CACHE = Path.home() / "casefile-kit/work/narration"
sys.path.insert(0, str(Path.home() / "hf-lab"))
from hflab.engines import narrate  # noqa: E402

def speech(text, lang):
    t = text
    en = lang == "en"
    # "3(x + 4)" must be heard as a product, never as "3x plus 4".
    t = re.sub(r"(\d)\(([^)]+)\)", (r"\1 times the quantity \2") if en else r"\1 por la cantidad \2", t)
    t = re.sub(r"(\d+):(\d+)", r"\1 to \2" if en else r"\1 a \2", t)
    t = t.replace("÷ 1/2", "divided by one half" if en else "dividido entre un medio")
    t = re.sub(r"÷ 1/(\d+)", (r"divided by 1 over \1") if en else r"dividido entre 1 sobre \1", t)
    t = t.replace(" + ", " plus " if en else " más ")
    t = t.replace("%", " percent" if en else " por ciento")
    t = re.sub(r"(\d)x\b", r"\1 x", t)
    t = t.replace(" = ", " equals " if en else " es igual a ").replace("−", "minus " if en else "menos ")
    t = re.sub(r"\$(\d+)", (r"\1 dollars") if en else r"\1 dólares", t)
    return t

lines = json.loads(subprocess.run(["node", str(ROOT / "tools/casefile/export-lines.mjs")], capture_output=True, text=True, check=True).stdout)
OUT.mkdir(parents=True, exist_ok=True)
manifest = {}
for ln in lines:
    r = narrate(speech(ln["text"], ln["lang"]), lang=ln["lang"], out_dir=str(CACHE))
    mp3 = OUT / f"{ln['key']}.mp3"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", r["wav"], "-ac", "1", "-ar", "24000", "-b:a", "40k", str(mp3)], check=True)
    secs = json.loads(Path(r["manifest"]).read_text())["seconds"]
    manifest[ln["key"]] = secs
(OUT / "manifest.json").write_text(json.dumps(manifest, indent=1, sort_keys=True) + "\n")
print(len(lines), "clips,", round(sum(manifest.values())), "s total,", sum(p.stat().st_size for p in OUT.glob("*.mp3")) // 1024, "KB")
