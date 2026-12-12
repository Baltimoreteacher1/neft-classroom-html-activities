# Harborview — Language Adventures: A World of Words

The browser game for The Language Page Studios, built from the studio
blueprint: a coastal town of eighteen districts, twenty-nine characters,
seventeen campaigns and one hundred and twenty-one missions, with a Language
Lens, a living journal, a HarborPhone, local-only evidence and a bilingual
family page.

Open `/language-adventures/harborview/` on eduwonderlab.com.

## What the game proves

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

## The world

Eighteen districts on one island, each with its own place, props and people.
Travel is free from the Map sheet; the mission chain decides what is next.

| District | People |
| --- | --- |
| Home | Lumi, the guide |
| Neighborhood | Kai |
| Market | Marisol |
| Café | Omar |
| Bakery | Noor, Benji |
| Town hall | Mayor Bennett |
| Academy and library | Ms. Rivera |
| Innovation garden | Dr. Chen |
| Harborview School | Ms. Osei, Pablo |
| Health center | Nurse Amara, Felix |
| Fire station | Captain Ruiz, Tomas |
| Ferry terminal | Priya, Captain Nils |
| Harbor docks | Sal, Ada |
| Radio studio | Dev, Lena |
| Beach and tideline | Ranger Tavi, Millie |
| Sports field | Coach Bell, Jun |
| Repair workshop | Rafa, Ida |
| Maritime museum | Ms. Okonkwo, Theo |

## Campaigns

The Missing Delivery (8 missions), Festival of Cultures (2), Innovation
Challenge, Harborview Mystery, The City Council, then nine-mission campaigns in
each new district: Ferry Lines, School Days, Health Center, Fire Station,
Bakery Orders, Radio Voice, Tide Team, Game Plan, Fix It, Museum Story, Harbor
Routines and Festival Finale. Every campaign ends with a transfer mission that
reuses the same skills in a new setting.

## Files

| File | Role |
| --- | --- |
| `index.html` | Shell, sheets, start and avatar screen, settings |
| `styles.css` | Palette, world chrome, panel, sheets, responsive and access modes |
| `engine/content.js` | World layout, characters, vocabulary, the core missions, merged campaigns |
| `engine/world-data.js` | The eleven districts and twenty-two characters beyond the original seven |
| `engine/missions/*.js` | One campaign per file, each with its own vocabulary |
| `engine/world.js` | Three.js low-poly town for all eighteen districts, avatars, movement |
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

## Not built yet

- Final 3D art, rigs, animation clips, licensed music and recorded voice. The
  game uses primitive geometry and browser speech so it runs in any classroom
  browser today.
- NPC schedules and routines, and generated dialogue. Every line is authored, as
  the blueprint requires for AI fallback.
- Cloud accounts for rosters. Progress stays in one browser, by design.
- A measured Chromebook frame-rate report. The renderer is capped at 30 fps and
  lowers itself to 4 fps behind a sheet, but the benchmark on school hardware is
  still an open gate from the blueprint.
- Grades K–2 and 9–12 bands. The build covers the two bands the blueprint names
  for the first release, 3–5 and 6–8.
