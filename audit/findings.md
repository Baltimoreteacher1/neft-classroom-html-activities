# BCPSS language labs — Phase 0/1 audit findings (Part 1 spec)

Pulled live from `https://thelanguagepage.com/api/bcpss/units` on 2026-12-01. 162 units, 36
grade×subject combos (9 grades K–8 × 4 subjects: ELA, Math, Science, Social Studies), 2,335
activities, 0 fetch errors. Raw JSON in `audit/raw/`, pull log in `audit/raw/_pull-summary.json`.

Reveal Math Grade 6 lesson text was **not supplied** this session. Every fidelity claim below
against publisher content is marked unverified; none is invented.

## Where the real data/UI lives (for Phase 2)

- API source of truth: `functions/_lib/bcpss/db.js` (Neon Postgres primary, `data/bcpss-curriculum-seed.mjs` -> `db/seeds/bcpss/**` fallback). `getUnitDetail` also attaches `studio` (UI-ready per-activity `tip`/`support`/`payload`/`lessons`), `module`, `provenance`, `family`, `writing`, `esol_pack`.
- Student activity engines: `bcpss-teachers/language-studio/studio-kinds/*.js` (generic, data-driven via `ctx.payload`), mounted by `bcpss-teachers/language-studio/studio-app.js`.
- Tier logic (Starter/Core/Stretch = l1_2/l3_4/l5_6): `studio-core.js` (`LEVEL_INFO`), `studio-objective.js`, `studio-app.js`.
- Provenance/review state: `shared/bcpss-provenance.js`, teacher-facing Review Queue UI at `bcpss-teachers/studio/views/review/{queue,detail}.js`, API `functions/api/review/queue.js`, schema `migrations/0022_content_review.sql`. **This already exists** — see premise note below.
- A general-purpose local-only audio record/playback/self-check kind (`speak_and_record`) already exists at `bcpss-teachers/language-studio/studio-kinds/speak_and_record.js` + `_audio.js`, used today only in the **lesson-companion** content layer (`db/seeds/bcpss/v2/lessons-authored/*.mjs`), not in the per-unit **activities** layer (Box Detectives/info_gap, talk_cards, etc.).

## Gap counts (of 2,335 activities / 162 units)

| Category | Count | Note |
|---|---|---|
| Activities that are selection/matching/drag-only (student can finish without producing the target structure) | 1,231 / 2,335 (53%) | `match`, `word_sort`, `clue_game`, `unscramble`, `cloze`, `sequence`, `quiz`, `listen_and_show` |
| Activities that require a constructed response | 1,104 / 2,335 (47%) | `talk_cards`, `info_gap`, `write_scaffold`, `sentence_combine`, `error_analysis`, `read_annotate`, `dictogloss` |
| Units in provenance state "draft" (unreviewed) | 159 / 162 (98%) | 3 are "authored"; **0 are "reviewed"** |
| Units with `family_card.dinner_table_prompts` present | 0 / 162 (0%) | Confirmed universal, not just g6-math-u1 |
| Generic engines (info_gap, cloze) whose feedback/distractor text draws on the unit's own `l1_watchouts`/`common_language_misconception` | 0 (verified by reading source) | Feedback is generic ("Ask again", "needs another look... it is a noun") |
| Starter/Core/Stretch task-structure differentiation | Thin, confirmed by code read | Tiers change the "I can" wording (`studio-objective.js`) and a short `support` hint string (word-for-word -> own words -> recompute); the actual frames/blanks/cards in `payload` do not change |

## Three examples per gap

**1. Distractors/feedback not using the unit's own misconceptions**
- `g6-math-u1-s6` "Box Detectives" (info_gap): wrong answer shows "Ask your partner again... listen for the exact number and unit" — generic, even though the unit's own misconception data is "students say '62' with no unit and no reason" (`teacher_redirect`: "Sixty-two what, and how do you know?"). That exact redirect sentence is in the data (`connections[0].common_language_misconception`) but never surfaces in the activity.
- `cloze.js` engine (used by 157/162 units' Reading cloze items): wrong-gap feedback is "Hint for gap N: it is a [part of speech]" — part-of-speech only, never the unit's `l1_watchouts` (e.g. g6-math-u1's "'net' sounds like 'red' in Spanish").
- No cloze/word_sort/match activity payload inspected (sample of 6 units, one per subject x2 grades) carries an `l1_watchouts`-sourced distractor option; the vocabulary bank items are plain synonyms/near-words, not seeded from the unit's documented friction points.

**2. Draft/unreviewed content shown as-is**
- `g6-math-u1`: `provenance.state = "draft"`, label "Draft: generated from the unit's standards, not yet reviewed" — matches the brief's observation exactly.
- `g1-ela-u4`, `g7-sci-u3`, `gk-ss-u4` (and 156 others): same draft state. Only 3 units in the entire dataset are "authored"; none is "reviewed".
- A real Review Queue UI/API/schema already exists (see above) but, per its own docs (`docs/language-page/bcpss-review-protocol-and-maintenance-2026-11-30.md`), "records no completed human reviews" — the mechanism exists, the review work does not. **This reshapes Part 2 Feature 1 ("Review Queue"): it should extend `bcpss-teachers/studio/views/review/*` and `functions/api/review/queue.js`, not build a new reviewer UI from scratch.**

**3. Starter/Core/Stretch sameness**
- `g6-math-u1-s6` Box Detectives: all three tiers share identical `ask_frames`/`tell_frames`/`needs`; only the printed `support` hint text changes ("Use the ask frames word for word" vs "recompute the surface area").
- `cloze.js`: no tier parameter reaches the engine at all; the same `text`/`answers`/`bank` payload is used regardless of level.
- `studio-objective.js`: the WIDA-band "I can" statement is the one place true language complexity changes (adds a reason clause, then a third element) — but that's the objective display, not the activity task itself.

## Premises that were false or need reshaping

1. **"studio-app.js has no speech or recording calls" — true for that file, false for the codebase.** A complete local-only record/playback/self-check kind (`speak_and_record`) already exists and ships today in the lesson-companion layer (used in `g3-ela-u1`, `g6-math-u2`, `g8-sci-u1`, and others), with graceful no-mic/denied fallback already matching the privacy constraints verbatim ("the recording never leaves the device... With no microphone... the activity becomes a text-only self-check"). **Feature 1 (Say It Back) should reuse `_audio.js`/`speak_and_record` rather than reimplement MediaRecorder handling**, and should be wired into the Speaking-domain `activities` (info_gap/talk_cards), where it does not exist yet.
2. **"Draft: not yet reviewed" is universal (98% of units), not specific to g6-math-u1** — confirmed, premise holds and is stronger than observed.
3. **The Teacher tip panel is not empty.** Box Detectives' tip is "Partners must not show their cards; they ask and answer aloud." — real but purely a logistics reminder, not a look-for/rubric/redirect. Feature 9 (Look-Fors Card) should treat it as present-but-thin, not empty, and add the redirect sentence and look-fors alongside it rather than "filling an empty panel."
4. **A Review Queue with human-only "reviewed" state already exists** (code + schema + docs), unused. Feature 1 of Part 2 is largely a wiring/population task, not new UI.
5. **Activity-type distribution is not fixed at 14** — it ranges 14-16 across the 162 units (104 units have 14, 49 have 15, 9 have 16); g6-math-u1's "14 activities, 3/2/2/3/2/2" split was accurate for that unit but is not the universal shape.

## Standards fidelity — partial only

Official sources fetched into `audit/reference/` (gitignored, not shipped): WIDA ELD Standards
Framework 2020 (`https://wida.wisc.edu/sites/default/files/resource/WIDA-ELD-Standards-Framework-2020.pdf`)
and its Key-Language-Uses FAQ. `corestandards.org`'s own standard-page URLs (e.g.
`/Math/Content/6/RP/A/1/`) now 404 — the org's site has been restructured and was not reachable
in its old form. Used a verbatim state-hosted mirror of the full CCSS-Mathematics document instead:
`https://www.isbe.net/Documents/math-standards.pdf` (Illinois State Board of Education, which
adopted CCSS-M unmodified). Spot-checked one code (6.RP.A.1) against it and the wording matches
exactly. **The other ~131 distinct Math standard codes cited across the 54 Math units were not
individually verified against the official text this pass** — doing so needs a domain/cluster/number
parser against the extracted text, not a flat string match (the document doesn't print codes like
"6.RP.A.1" inline). ELA/Science/Social Studies standards were not checked at all (no official source
fetched for those subjects yet). Flagging this as a real gap rather than claiming full coverage.
