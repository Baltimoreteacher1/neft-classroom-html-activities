# The Language Page: engagement upgrade audit

Date: 2026-12-16. Base commit: `2e9b72992a`. Branch: `feat/lp-live-engagement-20261216`.

## 1. Stack

| Part | What it is |
| --- | --- |
| Framework | None. Plain ES modules and tagged-template HTML (`access-practice-lab/src/util.js` `html`). Vite plus `tools/bundle-access-js.mjs` make the split, minified chunks |
| Routing | `parseRoute()` and `VIEW_LOADERS` in `access-practice-lab/src/main.js`. Each view is a lazy module with `render`, `mount`, `onClick`, `onChange`, `onInput`, `onKey`, `unmount`. A new lab path also needs `functions/access-practice-lab/[[path]].js`; a root path such as `/live` needs the site routes in `functions/` |
| State | Module variables per view, a full re-render through `ctx.rerender()`, preferences in `ctx.prefs` |
| Language | `src/i18n.js`: `I.T(en, es)` for markup, `I.S(en, es)` for strings. Modes `en`, `es`, `bi` |
| Comfort and read-aloud | `src/comfort.js`, `lp/assets/a11y-panel.js`, `src/speech.js`. Calm motion sets `data-a11y-motion="reduce"` on `<html>` |
| Flags | `shared/flags/registry.js` (default, environment, cohort, kill switch) |
| Build and deploy | `npm run build`, then `npm run ship` pushes to `main` and Cloudflare Pages builds. No manual Pages deploy. Limit of 19,000 files in `dist` |

## 2. Activities

Content lives in `access-practice-lab/content/<band>/<Domain>.json`, in levels A, B and C. An activity such as `main-idea-match-b` has `id, title, skill, time, wida[], directions, vocabulary[], frames[], type, prompt, options[], answer, correct, hint, support, extension, teacher{}`, plus `script` (listening) or `passage` (reading).

Interaction types, all drawn by `src/items.js` (`inputHTML`, `reduceAnswer`, `choiceTarget`):

| Type | Control today |
| --- | --- |
| `multipleChoice`, `multiSelect` | radio or checkbox cards |
| `sort` | a row of group buttons beside each item |
| `order` | up and down buttons |
| `cloze` | drop-down lists |
| `hotText` | sentence buttons |
| `constructed` | text box (Writing) or recorder (Speaking) |
| `worksheet` | print page |

The shared shell is `src/views/activity.js`. Grades K-3 use `src/early/player.js`. `check()` is the one place an answer is judged.

## 3. Progress and identity

| Store | Holds | Where |
| --- | --- | --- |
| `accessPracticeLab:v1:*` | answers, results, Passport, preferences | the device (`src/store.js`), moved by a Passport code |
| Class platform | classes, nicknames, totals, goal, rooms | D1 `neft-student-progress`, `functions/api/class/` |
| Connect (`/connect/`, `/connect/classroom/`) | teacher Google sign-in, student login name and PIN, approved classes | D1 `tlp-connect` |
| Workspace | a teacher's saved weeks and teams | D1 `tlp-workspace` |

Student accounts hold made-up students only until `CONNECT_REAL_STUDENTS` is turned on.

## 4. Realtime

- `/api/class/room/*` is a live room that polls D1 every 3 seconds. It works for one multiple-choice quiz, needs a class code and a saved nickname, and has no place to hold audio in memory.
- `games-live/` is a Durable Object room that was never deployed.

**Decision for Live Mode: one small Worker with a Durable Object per room, reached through a service binding.** A Durable Object holds speaking clips in memory and discards them, which polling D1 cannot do. It pushes a reveal at once, and 35 polling devices would make about 40,000 requests in a lesson. Joel approved building and deploying every phase on 2026-12-16, so this did not wait for a separate answer.

## 5. What already exists and is reused

`src/present-mode.js` (projector text size), `src/engagement.js` (practice days, awards), `src/waveform.js`, `src/voice-mic-level.js`, the class goal in `shared/class-platform/`, `qr` helpers in `src/class/`, the 23 studio games in `src/games/`, the road plan in `content/road.json`. There was no fox component: the fox was a picture in a few scenes.

## 6. File plan

| Phase | Flag | Pilot link | Main files |
| --- | --- | --- | --- |
| Shared | all | `?pilot=pilot-all` | `src/engage/flags.js`, `tokens.js`, `motion.js`, `sound.js`, `fox.js`, `feedback.js`, `engage.css` |
| 1 Feedback | `engage_feedback` | `?pilot=pilot-feedback` | `src/engage/shell.js`, `src/views/activity.js` |
| 2 Interactions | `engage_interactions` | `?pilot=pilot-interactions` | `src/engage/items/*`, `content/interactions.json` |
| 3 Live Mode | `live_class` | `?pilot=pilot-live` | `workers/live-room/`, `functions/api/live/`, `src/live-class/`, `/live` |
| 4 Presenter | `presenter_toolkit` | `?pilot=pilot-presenter` | `src/presenter/` |
| 5 World map | `world_map` | `?pilot=pilot-map` | `src/world-map/`, `src/views/road.js` |
| 6 Quick Builder | `quick_builder` | `?pilot=pilot-builder` | `src/quick-builder/` |
| 7 Class quests | `class_quests` | `?pilot=pilot-quests` | `src/class-quests/`, `shared/class-platform/` |

Every flag is off for everyone by default. A pilot link turns it on for one device, and `?pilot=off` turns it off again.

## 7. Open risk: the student content switch

`live_class` sends nicknames, answers and clips to the room, so the flag rules make it depend on `student_content_egress`, the master switch for student work leaving the device. That switch is off in production. Live Mode opens no room until it is on.
