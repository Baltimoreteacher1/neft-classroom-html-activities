"""Narrates Bridge City with the local edu-ai voice engine (Kokoro, Apache-2.0, offline). One MP3 per episode and language.

  ~/hf-lab/.venv/bin/python tools/city/narrate.py 4-5 1        one season
  ~/hf-lab/.venv/bin/python tools/city/narrate.py 4-5 1 --only s1-01

Writes one clip an episode and language, and the times of every spoken line, to ~/.cache/lp-bridge-city-clips.
Then `node tools/city/pack.mjs` builds what the site ships. An episode whose words did not change is skipped. The hash is the same one tools/validate-city-episodes.mjs checks.
"""
import json, re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np, soundfile as sf
sys.path.insert(0, str(Path.home() / "hf-lab"))
from hflab.common import heavy, model  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = Path.home() / ".cache/lp-bridge-city-clips"  # working clips, outside the repo; tools/city/pack.mjs joins them into one file a week
VOICE = {"en": {"": "af_heart", "amara": "af_nova", "mateo": "am_puck", "linh": "af_sky", "yusuf": "am_eric", "nia": "af_bella", "rosa": "af_kore", "okafor": "am_onyx",
                "june": "af_alloy", "haddad": "af_sarah", "bell": "af_aoede", "tran": "am_michael", "tilo": "af_river"},
         "es": {"": "ef_dora", "mateo": "em_alex", "yusuf": "em_alex", "okafor": "em_santa", "tran": "em_santa"}}
SPEED = {"k-1": 0.84, "2-3": 0.88, "4-5": 0.93, "6-8": 0.97}
# How the engine should say names it does not know.
SAY = {"en": {"Galleta": "Guy-yeh-ta", "Golondrina": "Go-lon-dree-na", "Ông Tran": "Ohng Trahn", "Doña Rosa": "Donya Rosa", "Tilo": "Teelo", "Linh": "Lin", "Yusuf": "Yoosuf", "Okafor": "Oh-ka-for", "Puente": "Pwen-teh"},
       "es": {"Linh": "Lin", "Ông Tran": "Ong Tran", "Okafor": "Okafór", "June": "Yun", "Haddad": "Jadad", "Nia": "Nía", "Bell": "Bel"}}
GAP = np.zeros(int(24000 * 0.4), dtype=np.float32)

def fnv(s):
    h = 2166136261
    for b in s.encode():
        h = ((h ^ b) * 16777619) & 0xFFFFFFFF
    return h

def words(text, lang):
    for k, v in SAY[lang].items():
        text = re.sub(rf"(?<!\w){re.escape(k)}(?!\w)", v, text)
    return re.sub(r"_{2,}", "...", text)

def main():
    band, season = sys.argv[1], sys.argv[2]
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else ""
    eps = json.loads(subprocess.run(["node", str(ROOT / "tools/city/pack.mjs"), "--spoken", band, season], capture_output=True, check=True, text=True).stdout)
    OUT.mkdir(parents=True, exist_ok=True)
    marks_file = OUT / f"{band}-s{season}.json"
    marks = json.loads(marks_file.read_text()) if marks_file.exists() else {}
    from kokoro import KPipeline
    with heavy("tts"):
        pipe = {"en": KPipeline(lang_code="a", repo_id=model("tts")["repo"]), "es": KPipeline(lang_code="e", repo_id=model("tts")["repo"])}
        for ep in eps:
            if only and ep["id"] != only:
                continue
            for i, lang in enumerate(("en", "es")):
                name = f"{band}-{ep['id']}-{lang}.mp3"
                lines = [s for s in ep["spoken"] if s.get("only", lang) == lang]
                old = marks.get(ep["id"], {}).get(lang)
                if old and (OUT / name).exists() and {k: v[2] for k, v in old["m"].items()} == {s["key"]: fnv(s["text"][i]) for s in lines}:
                    continue
                parts, m, t = [], {}, 0.0
                for s in lines:
                    voice = VOICE[lang].get(s["who"]) or VOICE[lang][""]
                    audio = np.concatenate([np.asarray(a, dtype=np.float32) for _, _, a in pipe[lang](words(s["text"][i], lang), voice=voice, speed=SPEED[band])])
                    m[s["key"]] = [round(t, 2), round(t + len(audio) / 24000, 2), fnv(s["text"][i])]
                    parts += [audio, GAP]
                    t += (len(audio) + len(GAP)) / 24000
                full = np.concatenate(parts)
                full *= 0.89 / max(0.1, float(np.abs(full).max()))
                with tempfile.NamedTemporaryFile(suffix=".wav") as w:
                    sf.write(w.name, full, 24000)
                    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", w.name, "-ac", "1", "-c:a", "libmp3lame", "-b:a", "24k", "-map_metadata", "-1", "-write_xing", "0", str(OUT / name)], check=True)
                marks.setdefault(ep["id"], {})[lang] = {"f": name, "m": m}
            marks_file.write_text(json.dumps(dict(sorted(marks.items())), separators=(",", ":")) + "\n")
            print(ep["id"], flush=True)

main()
