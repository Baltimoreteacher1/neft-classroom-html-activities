# Language Missions (thelanguagepage.com pilot)

A Language Mission is one short situation in which a student uses listening, reading, speaking and writing to get
something done for a group, and sees what their work changed. The pilot is _The Community Garden Problem_ for grades
6–8. This file is the plan, the contracts and the acceptance list. The teacher pilot guide is
[`community-garden-pilot-guide.md`](community-garden-pilot-guide.md).

## Where it lives

| Piece                                    | Path                                                                                             |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Route                                    | `/practice/grades-6-8/missions/community-garden/` (generated, static)                            |
| Content (one JSON per mission)           | `tools/lp/data/missions/<cluster>/<slug>.json`                                                   |
| Renderer (page shell, no-script content) | `tools/lp/site/missions.mjs`                                                                     |
| Runtime (student mode, state, feedback)  | `lp/assets/mission.js`, model `lp/assets/mission-model.js`                                       |
| Styles                                   | `lp/assets/mission.css`                                                                          |
| 6–8 entry "Your next step" panel         | rendered by `tools/lp/site/missions.mjs` (`nextStepPanel`), upgraded by `lp/assets/next-step.js` |
| Tests                                    | `tools/lp/mission.test.mjs` (model), `tools/lp/mission-e2e.mjs` (browser)                        |

Source of the scenario: the grades 6–8 lesson _Join in and ask for help_ (`access-practice-lab/src/sequence/curriculum.js`,
unit `belong`) asks students to clarify what _access_ includes: reaching a space and also using it. The mission keeps that
goal in a new situation. The lesson itself is not modified (Unit 1 stays untouched); the mission links to it as a next step.

## Contracts (unchanged and reused)

- Storage goes through `lp/assets/lib.js` `store` (keys prefixed `lp:`, memory fallback when storage is blocked).
  - `lp:mission:<id>`: the mission record, `{ v: 1, step, teammate, listen, question, evidence, talk, decision, support, draft, startedAt, doneAt }`.
    The `lp/assets/mission-model.js` `clean()` function validates it; a malformed or unknown-version record becomes a fresh one.
  - `lp:pos:<id>` (step index, only when > 0) and `lp:done:<id>` (`{ at }`), the same keys practice sets write. The
    playlist, My practice and the 6–8 entry read them without changes to their contract.
  - `lp:playlist` is read, never written, by the mission (written by `/practice/playlist/`).
- The mission joins the sets index (`setsIndex`) as skill `mission`, so a teacher can put it on a playlist, and
  My practice lists it. Mission id: `grades-6-8-mission-community-garden`.
- Guest practice keeps work on the device and reads aloud through the shared access profile (`speech` in `lib.js`).
  The activity does not record speech or emit analytics. Authorized classroom launches can sync progress
  and play approved instructional directions through [Connect](connect-progress.md).
- No SCORM on the front layer (the SCORM/Canvas bridge belongs to the lab and the classroom site); nothing there changes.

## Plan

1. Content JSON for the mission, original text, English scenario with Spanish directions and feedback marked
   machine-drafted (`review: "machine-draft"`).
2. Pure model (`mission-model.js`): record cleaning and migration, step gating, listening and evidence checks,
   outcome derivation. Unit tests first.
3. Renderer: page shell with the full scenario readable without JavaScript, progress list, SVG garden map.
4. Runtime: one step per screen, focus to the step heading, a polite live region, draft autosave, resume.
5. Entry: a "Your next step" panel at the top of `/practice/grades-6-8/` (assigned → resumable → recommended
   mission + Explore activities). The skill list below stays as it is.
6. Teacher pilot guide.
7. Verify: model tests, browser e2e (path through both teammates, wrong answers, reload, resume, playlist, narrow and
   wide, keyboard, reduced motion), `check:lp` gates, axe, screenshots, diff review.

Technology: HTML plus one inline SVG map that redraws from state. No Rive: the student acts by choosing, selecting
evidence and writing, and a character animation would not explain access or evidence any better
(skills `educational-interactive-engine`, `rive-education`).

## Acceptance criteria

1. From `/practice/grades-6-8/` a student reaches the mission in one click and can finish all 7 steps.
2. The teammate choice changes the questions, the evidence that counts, the decisions and the final map; the
   question choice changes the reply the student sees; the decision changes the map.
3. Every scored response (2 listening questions, evidence check, decision) has feedback specific to the choice and a retry.
4. Audio is optional, the transcript is always available, and no step needs a microphone.
5. Leaving, refreshing and returning restores step, choices and drafts.
6. Existing set pages, playlist, My practice, and the cluster skill list behave as before.
7. Keyboard, 320–1280 px, focus, labels, contrast, reduced motion and announcements checked.
8. No accuracy percentage, score, level or WIDA claim on the mission. The end screen says it is practice.
9. Spanish is labeled as a machine draft awaiting review.
10. `check:lp`, model tests and the browser e2e pass.

## Instructional quality conventions (reusable)

These came out of the pilot and its independent review (2026-12-12). They apply to any scored practice that keeps
progress: EduWonderLab Practice HTML, interactive Labs, Family Practice, and The Language Page activities. Each one
names the test that holds it for the mission.

| Convention | Why | Mission test |
| --- | --- | --- |
| Keep every try in order; the first try is the independent one | Guessing through choices must never read as success | `guesser`, `review #4` |
| A repeated choice, double click or re-check of the same selection is not a new try | Clicking fast is not a second mistake | `review #4`, e2e "double click" |
| Feedback is written per wrong choice and does not state the right answer; a stronger pointer opens only after two misses and is recorded as support | Retry must take thinking, and the record must show the help | `content: …feedback`, `guesser` |
| Misconception codes label a choice, never a student; teacher text says "possible" and "to check" | One click is not a diagnosis | `misconceptions…` |
| Help the student opens is logged; help shown by default is not | Otherwise "needed help" is overstated | `review #6` |
| Supports fade from evidence (first tries right → start with none) and can be reopened at any time | Fading must be reversible | `strong student`, `writing support` |
| Progress can only be where the answers allow: undoing earlier work locks later steps and the result | A finished screen must never show contradictory work | `review #1`, `review #3` |
| A new run (new branch, new teammate) starts clean and archives the old run's first tries | A clean second run cannot erase an earlier guessed one | `switching teammate…` |
| Selecting everything gets a count, not per-item answers | Otherwise feedback becomes an answer key | `review #8` |
| Self-reports (said aloud, self-checks) are labelled self-reported | Nothing listens or scores speech | `talk step…` |
| Transfer is a new situation with help closed; "independent" needs help closed and first tries right | Completion is not transfer | `transfer…` |
| No %, score, level or WIDA claim; the end says it is practice | Site rule 1 (PLATFORM.md) | `content: no score…`, e2e "strong" |
| Stored state is cleaned on read: wrong version, unknown ids or tampered steps become safe defaults | Old or edited storage must not break the page | `resume: malformed…`, e2e "tampered" |
| Same `pos:` / `done:` keys as existing sets, so playlists and My practice work unchanged | No parallel progress system | e2e "playlist", "My practice" |

**When to use the mission pattern:** a short task where one situation honestly needs listening, reading, speaking
and writing, and a choice can change a visible result. **When not to:** single-skill drills (use a practice set),
anything needing a scored speaking or writing judgment (not built here), Units 1 and 10, or a task where the
"choice" would lead to the same result (do not fake branching).

To add a mission: write `tools/lp/data/missions/<cluster>/<slug>.json` with the same shape, run
`node tools/lp/build-site.mjs`, and copy the content tests in `tools/lp/mission.test.mjs` for the new file.
`mission.js` reads everything it shows from the JSON. Three things are still specific to this mission: the map
(`mission-map.js`), the result's gate wording and the learning-path link. A second mission should generalise those
only when it needs to.

## Verification (pilot)

`node --test tools/lp/mission.test.mjs` (model, content, review regressions) and `node tools/lp/mission-e2e.mjs`
(browser profiles, entry states, playlist, My practice, existing routes, 320/390/768/1280/1366 px, ES, no voice,
reduced motion, axe). Gates: `npm run check:lp`.
