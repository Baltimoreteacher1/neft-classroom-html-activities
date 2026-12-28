#!/usr/bin/env python3
"""Narrate "Math at the table" with the local Kokoro engine: one MP3 per group and language plus cues.json.

Run: ~/hf-lab/.venv/bin/python tools/family-table/build-audio.py
Cached by text and voice. No network, no paid service, no student data.
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets/family-table/audio"
CACHE = Path.home() / "casefile-kit/work/narration"
sys.path.insert(0, str(Path.home() / "hf-lab"))
from hflab.engines import narrate  # noqa: E402

RATE, GAP = 24000, 0.3

def speech(text, lang):
    en = lang == "en"
    t = re.sub(r"(\d+):(\d+)", r"\1 to \2" if en else r"\1 a \2", text)
    for mark, say_en, say_es in (("×", " times ", " por "), ("⁴", " to the fourth power", " a la cuarta potencia"),
                                 ("½", "one half", "un medio"), (" = ", " equals ", " es igual a "), ("___", "blank", "espacio")):
        t = t.replace(mark, say_en if en else say_es)
    return t

lines = json.loads(subprocess.run(["node", str(ROOT / "tools/family-table/export-lines.mjs")], capture_output=True, text=True, check=True).stdout)
OUT.mkdir(parents=True, exist_ok=True)
groups = {}
for ln in lines:
    bucket = groups.setdefault((ln["group"], ln["lang"]), [])
    if ln["text"] not in bucket:
        bucket.append(ln["text"])
cues = {"en": {}, "es": {}}
silence = b"\x00\x00" * int(RATE * GAP)
for (group, lang), texts in sorted(groups.items()):
    pcm, at, name = bytearray(), 0.0, f"{group}-{lang}.mp3"
    for text in texts:
        wav = narrate(speech(text, lang), lang=lang, out_dir=str(CACHE))["wav"]
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-f", "s16le", "-ac", "1", "-ar", str(RATE), "-"], capture_output=True, check=True).stdout
        secs = len(raw) / 2 / RATE
        cues[lang][text] = [name, round(at, 2), round(at + secs + 0.05, 2)]
        pcm += raw + silence
        at += secs + GAP
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ac", "1", "-ar", str(RATE), "-i", "-", "-b:a", "40k", str(OUT / name)], input=bytes(pcm), check=True)
(OUT / "cues.json").write_text(json.dumps(cues, ensure_ascii=False, separators=(",", ":")) + "\n")
print(sum(len(v) for v in cues.values()), "clips,", sum(p.stat().st_size for p in OUT.glob("*.mp3")) // 1024, "KB")
