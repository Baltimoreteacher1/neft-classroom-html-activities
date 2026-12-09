# Rive for labs and practice pages (2026-12-09)

Scope: `eduwonderlab.com` (this repo) labs and practice pages. thelanguagepage.com is served from `lp/` in this same
repo and already has its Rive set (Luma, Future Language, ACCESS Practice Lab); no separate checkout was needed.

## What already exists (not rebuilt)

The repo ships a Rive layer: 37 assets in `assets/rive/manifest.json`, one shared mount helper
(`assets/rive/rive-stage.js`: lazy load, pause offscreen, reduced motion, fallback on failure, view model writes) and a
curriculum companion on 62 of 84 lessons (`docs/rive/CURRICULUM_INVENTORY.md`). A second `rive-helper.js` would
duplicate `rive-stage.js` and break the one-runtime rule in `docs/rive/README.md`, so none was added.

## Gap audit

| Surface | Pages | Answer feedback today | Decision |
| --- | --- | --- | --- |
| `math-lab-missions`, `games`, `ratiolab`, `cosmic-gravity-lab`, `spectral-waves-lab`, unit game folders (about 25 roots) | ~100 | Shared coach toast in `assets/game-fx.js` (emoji + text + aria-live) | **Built:** `answer-cue` replaces the toast emoji with a star (right) or lightbulb (tip) |
| `access-practice-lab` | 8 | Rive hosts already mounted (mic, progress, gate, story, talk, word parts) | Done earlier |
| Lessons 5-3, 5-4, 5-7..5-10, 8-4..8-7 | 12 | None (no companion asset draws this math) | Deferred: figures are JSXGraph/Three.js territory; needs a mockup and host event |
| Units 1 and 10 labs | 12 | Left as they were | Skipped at Joel's word |
| `mstar-practice` | 33 | Assessment forms and answer keys | Skipped: no per-answer feedback by design |
| `fluency-adventures` | 96 | Compiled Next.js export (`_next/`), no source here | Deferred: edit the source project, not the build |
| `language-studio` | 67 | Compiled Next.js export (`_next/`), no source here | Deferred: edit the source project |
| `wida-access` | 10 | Does not load `game-fx.js`, so the toast mark does not reach it | Deferred: needs its own host and a named page event |
| Streak, combo and timer visuals | n/a | game-fx combo HUD | Skipped: streak and timer pressure rules |

## Build list

- [x] `answer-cue` (`rive/answer-cue/`, 1010 bytes): triggers `good`, `tip`; no text drawn by Rive.
- [x] `assets/game-fx-rive.js`: lazy ES module, called from `showCoachToast`; reduced motion, `?rive=off` and load failure keep the emoji.
- [x] Contract, manifest, ledger entry, CLAUDE.md Rive section.
- [ ] Deferred rows above.

## Verified on production (2026-12-09)

Live on eduwonderlab.com/math-lab-missions/mission-1: Rive draws in the toast; `?rive=off` and a blocked `answer-cue.riv` both keep the emoji with no canvas; no horizontal overflow at 390px. Not run: Safari, a real device.
