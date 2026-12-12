# Harborview — the Language Adventures vertical slice

`A World of Words` vertical slice for The Language Page Studios. It is the market
episode from the studio blueprint: a coastal town, seven characters, thirteen
missions, a Language Lens, a living journal, a HarborPhone, local-only evidence
and a bilingual family page.

Open `/language-adventures/harborview/` on eduwonderlab.com.

## What the slice proves

- **Language is the mechanic.** Every mission keeps its content objective
  (sequence, unit rate, variable, argument) and changes only the language access.
- **Two grade bands and six English levels are separate settings.** A Grade 6–8
  mission asks for unit rates and a counterclaim; the same mission at Grade 3–5
  asks for a total and a reason. Level 1–6 changes support wording, not the task.
- **Support escalates, never answers.** Clue → words → frame and model. The model
  is a rehearsal, not an answer key.
- **Evidence is honest.** The game records attempts, support tier, revision,
  transfer and the student's own words. It never reports a score, a percentage or
  an ACCESS prediction. Missing evidence is not failure.
- **Access is built in.** Keyboard and touch, visible focus, no timers, optional
  microphone, read-aloud with captions, reduced motion, text size and contrast
  settings, and a text fallback when WebGL is unavailable.
- **Privacy is local.** No account, no analytics, no network calls, no audio
  retention. Progress lives in `localStorage` under `harborview.save.v1`.

## Missions

The Missing Delivery: Omar's request, read the recipe, find the market, ask
Marisol, compare the labels, the flour is sold out, pay at the cashier, bake and
explain.

Side and transfer work: Kai's festival poster, Dr. Chen's bean trial, the archive
sequence, the council budget, and a new stall that reuses the shopping language.

## Files

| File | Role |
| --- | --- |
| `index.html` | Shell, sheets, start and avatar screen, settings |
| `styles.css` | Palette, world chrome, panel, sheets, responsive and access modes |
| `engine/content.js` | Districts, characters, vocabulary, missions, band variants |
| `engine/world.js` | Three.js low-poly town, avatar builder, movement, interaction |
| `engine/session.js` | Mission runner, support ladder, evidence and completion |
| `engine/store.js` | Versioned local save, evidence log, summary for teachers |
| `engine/speech.js` | Browser speech out and optional speech in |
| `engine/ui.js` | Boot, HUD, navigation, sheets, world wiring |
| `evidence/` | Evidence page, assignment link builder, local data controls |
| `family/` | Bilingual family guide and home adventures |

Three.js is the repo's vendored `assets/vendor/three-0.160.0`. There are no new
dependencies and no third-party hosts.

## Local check

```bash
python3 -m http.server 4813 --bind 127.0.0.1
# open http://127.0.0.1:4813/language-adventures/harborview/
```

Serve the repository root, not this folder: the Three.js import is
root-absolute.

## Not in this slice

The blueprint's full edition needs a funded team and cannot be produced by a web
build. The following are deliberately absent, not forgotten:

- Final 3D art, rigs, animation clips, licensed music and recorded voice. The
  slice uses primitive geometry and browser speech so it can be tested today.
- Fifteen to twenty districts and one hundred and twenty missions. This slice has
  seven districts and thirteen missions.
- NPC schedules and routines, save migration across releases beyond version 1,
  and cloud accounts for rosters.
- Generated dialogue. The blueprint requires an authored fallback for every AI
  interaction, so the slice uses authored lines only.
- A measured Chromebook frame-rate report. The renderer is capped at 30 fps and
  lowers itself to 4 fps behind a sheet, but the benchmark on school hardware is
  still an open gate from the blueprint.
