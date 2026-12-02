# LAB-ACT: practice experiences in the ACCESS Practice Lab

Scope: activity shell, every quick-practice item type, listening player, recorder, reading page, writing canvas, hint and
feedback states, practice tests, comfort sheet. Presentation only. Scoring, hint logic, save/resume, offline, audio and
recording code are untouched.

## Diagnosis (baseline, `~/reports/lp-atlas-evidence/LAB-ACT/before/`)

- Every domain looked the same: a white passage card beside a white answer card, a thin room-coloured top rule, and
  nothing that said "listening" or "speaking". Colour was the only domain signal.
- Answer cards were flat 2px outlines. Selected, correct, wrong and shown differed by tint and a small icon; there was
  no weight, depth or shape change, so a pressed card and a resting card read alike.
- The listening player was a button plus 24 faint bars in a tinted box. The record button was a red pill with a dot, and
  the level meter had an invalid `background` declaration (`calc(var(--lvl, 0) *)`), so it never drew.
- The reading passage was a left rule and serif text. No page edge, no lead-in, glossary and learner underlines used
  similar weights, and the question had no relationship to the page.
- The writing box was a plain textarea; revision feedback was the same flat panel as a multiple-choice miss.
- Grades 2-3 used a separate player (`early.css`) with the guide bubble, pick tiles and feedback in neutral boxes.
- Practice tests used square, ink-on-white chrome: a flat bar, flat dots, flat cards, and a results hero with no
  identity. The test passage column was a grey slab.
- Feedback and progress had no motion language: panels appeared instantly, progress fill jumped.

## What changed

Files (all inside LAB-ACT ownership except the one-line `test.js` fix):

| File                                    | Change                                                                                                  |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `access-practice-lab/activity.css`      | Appended "Language Atlas: practice environments" block (about 700 lines): tokens, shell, answers, rooms |
| `access-practice-lab/tests.css`         | Appended Atlas block for chooser, intro, running screen, results                                        |
| `access-practice-lab/comfort.css`       | Appended Atlas block for the comfort sheet                                                              |
| `access-practice-lab/src/views/test.js` | Passage column gets `tabindex="0" role="region"` and an EN/ES name (axe `scrollable-region-focusable`)  |

Nothing was added to `ds.css`, `index.html` or any shared shell; no new `<link>`. Every existing class and hook is kept.

**Shared device system** (in `activity.css`, `:root`)

- Motion tokens: `--act-settle-dur` (360ms), `--act-settle-ease`, `--act-press-dur` (90ms). One keyframe,
  `act-settle`: a 6px move only. There is no fade, no overshoot and no bounce, so a wrong answer lands gently and
  feedback text never passes through a low-contrast frame (this removed an axe `.fb-title` contrast flake).
- Domain motifs (`--motif-listening|reading|speaking|writing`) are SVG masks, so one shape takes any `--room-bright`.
  They sit behind the activity header at 16% opacity and are hidden under `forced-colors`.
- Stacked paper: `--act-paper` is the lab's `--paper-step` (a hard 3px offset, no blur).

**Shell and progress.** The header is a paper sheet with an 8px domain ribbon and the domain motif. The step bar is a
rounded domain-tinted ribbon that animates its width. Work panels, the task card and the practice-mode switch share the
radius and paper step.

**Answer cards** (`.choice .hot .order-row .sort-row .cloze`): stacked paper that lifts 2px on hover and presses 2px on
click. Every state changes shape or mark as well as colour:

| State    | Shape and mark                                                                     | Words                                      |
| -------- | ---------------------------------------------------------------------------------- | ------------------------------------------ |
| Selected | 8px solid bar on the leading edge, filled letter chip, paper shadow in room colour | (the letter and option text)               |
| Correct  | solid border, check icon, green shadow, filled letter                              | feedback title "Correct" and a check stamp |
| Wrong    | solid border, X icon, red shadow, filled letter                                    | feedback title "Not quite"                 |
| Shown    | 3px dashed border, check icon, no shadow                                           | feedback title "Here is the answer"        |
| Hint     | dashed hint rung (`.ak-hint`), amber                                               | rung tier label                            |

**Feedback.** `.feedback`, `.ak-feedback` and the grades 2-3 `.early-feedback` share a 8px leading bar, asymmetrical
corners and the settle. A correct result also gets a round check stamp. A writing result reads as a margin note
(serif italic lead, tinted by the room).

**Listening.** A sound-arc player: concentric rings radiate from a pill play button with a 3.4rem disc, a waveform tray
holds the bars and the status text, the speed switch is a capsule. The rings pulse only while `is-playing` is set by the
real audio state. The transcript stays hidden until allowed, as before.

**Reading.** The stimulus is a tinted desk; the passage is a sheet with a folded corner, Source Serif 4 at a 68ch
measure, a Plus Jakarta title with a short rule, a serif drop cap on the first paragraph, and paragraph numbers in the
room ink. Glossary words are a thin dotted underline, a learner's underline is a thick solid line, cognates stay wavy: three
distinct shapes. The question sits in a margin rail with an 8px room bar. Grades 2-3 gets the same page treatment for its
sentences.

**Speaking.** The prompt is a bubble card with a tail. The record control is a pill with a white disc and a dot (ready),
a square stop with a breathing ring (recording, honest, tied to `.is-recording`) and a calm one-colour level meter
that now actually draws from the real `--lvl` (the old declaration was invalid). Saved takes get a check icon.
No steps were added.

**Writing.** The canvas is a ruled sheet: coral margin line, room-colour rules on `line-height: 2.1rem`, Source Serif
text, a room-colour frame. Starter chips and the word bank are pills. The word meter is the room ribbon.

**Grades 2-3** (`.early-player`): warmer and rounder; paper header with ribbon and motif, a guide bubble that points
back at the guide, picks that fill and gain a check badge, 4px-bordered scene art, large check/record keys.
Grades 6-8 keep the same structure with tighter radii and no extra illustration in the chrome.

**Practice tests** (`tests.css`): the four-square ribbon on chooser, intro and results heroes; the running bar carries
the domain ribbon and a domain-tinted progress ribbon; the question card, answer cards, dots and test cards are stacked
paper; the passage is the editorial page; guided (dashed) and independent (solid) mode badges are unchanged, so the two
modes are still told apart by shape and words. The Atlas listening player is reused in test passage columns and stacks.

**Comfort sheet**: four-square ribbon, display heading, stacked-paper options.

**Reduced motion and other modes.** The settle, hover lifts, ring pulses and bar transitions are all inside
`prefers-reduced-motion: no-preference` or are switched off under `reduce`. `forced-colors` drops motifs and shadows
and uses `CanvasText` borders (selected gets 4px). Comfort themes (paper, calm, contrast) still work because every
surface reads the lab's tokens.

**Completion art.** `pictures/atlas/state-complete.svg` had not landed when this was built, and the existing
`pictures/ds/complete.svg` is a trophy that reads childish at grades 6-8. Completion is a CSS check stamp plus the Next
action for now; the test results hero still uses the existing `test-complete.svg`. Swap in the Atlas state art at
`.activity .feedback.is-right::after` and `.report-art` once it exists.

## Rubric (1-5, honest)

| Criterion              | Score | Evidence                                                                                           |
| ---------------------- | ----- | -------------------------------------------------------------------------------------------------- |
| Brand distinctiveness  | 4     | Each room has its own motif, ribbon and device; `~/reports/lp-atlas-evidence/LAB-ACT/after/g45_R_start_1280.jpg` vs `~/reports/lp-atlas-evidence/LAB-ACT/before/`          |
| Graphic craftsmanship  | 4     | Bubble tail, fold corner, ring player; the tail and fold are CSS shapes, not illustration          |
| Colour harmony         | 4     | Tokens only; four room colours; no hue in 255-335                                                  |
| Typography             | 4     | Plus Jakarta titles, Source Serif passage and canvas, drop cap; helper rows still plain Inter      |
| Editorial composition  | 3     | Passage page is strong; the toolbar, annotate row and organizers above it are still a busy stack   |
| Visual hierarchy       | 4     | One focal object per room; header chrome (download, mode bars) from other sheets still competes    |
| Instructional clarity  | 4     | States use icon + shape + words; feedback unchanged in wording                                     |
| Interaction quality    | 4     | Lift, press, settle; real-state rings and meter; keyboard focus ring clear (`~/reports/lp-atlas-evidence/LAB-ACT/after-extra/focus_*`) |
| Age appropriateness    | 4     | Grades 2-5 warm and rounded; 6-8 restrained; trophy art deliberately dropped                       |
| Accessibility          | 4     | axe: 0 serious/critical on 15 screens x 2 states x 2 widths (see below); 44px; 3px focus           |
| Navigation efficiency  | 3     | Unchanged by design; the lesson-frame rail and mode bars above the task are not in this scope      |
| Cross-site consistency | 4     | Same ribbon, display type and paper step as the foundation block and the lead's header/footer      |

## Checks

- `node --test tools/access-activity-kit.test.mjs tools/access-design-system.test.mjs`: 15 pass, 0 fail.
- `node tools/access-activity-kit-e2e.mjs`: all checks passed.
- `npm run e2e:access-lab`: PASS.
- `npm run e2e:access-studio`: 3 failures, all "no horizontal overflow at 375px" on teacher hub pages (alignment matrix,
  conference plans). They reproduce identically with this block removed (checked against a server that trims it), so they
  are not LAB-ACT. The one failure that was ours (`.fb-title` contrast mid-animation) is fixed.
- axe (WCAG 2.2 AA, serious and critical) on the 12 activities, the test chooser and two test questions, start and
  after-answer, at 390 and 1280: 0 remain from LAB-ACT. Two flags from the same run are explained: `target-size` on a
  help chip only when the page had scrolled it under the sticky header (clean after `scrollTo(0,0)`), and
  `scrollable-region-focusable` on `.test-passage-col`, which was already present at 390 and is now fixed in `test.js`.
- `npm run validate:no-purple`: red on 41 findings, none in LAB-ACT files (language-studio sources and docs); the same
  files are red on a tree without this work. `node tools/sync-atlas.mjs --check` and
  `npm run validate:self-hosted-fonts`: pass.
- Spanish: `~/reports/lp-atlas-evidence/LAB-ACT/after-es/` (grade 4-5 Reading, grade 6-8 Listening). Strings fit at 390 and 1280; the "Intentar de nuevo"
  button wraps under its title on phones, which is intended.
- Keyboard focus: `~/reports/lp-atlas-evidence/LAB-ACT/after-extra/focus_choice_1280.jpg`, `focus_early_1280.jpg`. Reduced motion:
  `~/reports/lp-atlas-evidence/LAB-ACT/after-extra/g45_R_*_1280.jpg` and `reduced_motion_feedback_1280.jpg`. Recorder states:
  `~/reports/lp-atlas-evidence/LAB-ACT/after-extra/rec_ready|recording|saved_*.jpg`.

## Before and after

All shots are outside the repo (under `~/reports/lp-atlas-evidence/LAB-ACT/`), named `<band>_<domain>_<state>_<width>.jpg` (`g23`, `g45`, `g68`; `L R S W`; states
`start mid wrong right complete`). Full-page at start; the working panel (`.activity-workspace` or the early player) for
the other states.

- Before: `~/reports/lp-atlas-evidence/LAB-ACT/before/` (baseline: the same tree with the LAB-ACT blocks trimmed). Start at 390, 768, 1280 for every activity;
  1440 and 1920 for `g23_L`, `g45_R`, `g68_W`.
- After: `~/reports/lp-atlas-evidence/LAB-ACT/after/` (same names).
- Practice test: `~/reports/lp-atlas-evidence/LAB-ACT/before/test_*` and `~/reports/lp-atlas-evidence/LAB-ACT/after/test_*` for chooser, intro, question, answered, review, results, listening.
- Spanish: `~/reports/lp-atlas-evidence/LAB-ACT/after-es/`. Focus, reduced motion, recorder: `~/reports/lp-atlas-evidence/LAB-ACT/after-extra/`.

Grades 2-3 writing is a print-on-paper task with no on-screen interaction, so it has start only. Grades 2-3 speaking has
no right or wrong state.

## Remaining weaknesses

- The lesson-frame stack above the task (mode bar, download buttons, step rail, goal card) belongs to other sheets and
  still pushes the activity below the fold on 6-8; this is the largest remaining composition issue.
- Grades 6-8 Reading shows the annotate row, toolbar and pin tool above the page. They are restyled but not rationalised.
- No Atlas illustration appears in completion yet (see "Completion art").
- Hint ladder (`.ak-hints`) and the strategy chips are restyled lightly; they were not redesigned.
