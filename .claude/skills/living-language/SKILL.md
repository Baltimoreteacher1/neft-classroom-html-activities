---
name: living-language
description: Read before building or changing a thelanguagepage.com (access-practice-lab) activity where language should drive the interaction - a guide or character that reacts, directions that move something, a message the student revises, evidence that unlocks the next step, branching talk, or scaffolds that fade. Covers the character-state foundation, support fading, the Language Museum reference implementation and the checks. Not for the protected WIDA ACCESS practice tests.
---

# Living language experiences (Phase II)

Language is the mechanism: what the student says, writes or chooses changes what happens on screen. A quiz with
nicer art is not a living experience.

## Use the shared foundation, do not copy it

| Need | Module |
| --- | --- |
| A character that greets, listens, thinks, clarifies, demonstrates, invites revision, reacts, acknowledges, concludes | `access-practice-lab/src/ui/character-state.js` (`characterHTML`, `createCharacter`, `characterStatusHTML`, `stateForEvent`, `stateForReply`) + `living.css` |
| Supports that fade with independence and can be restored | `access-practice-lab/src/ui/support-fade.js` (`recordAttempt`, `restoreSupport`, `readSupport`) |
| Activity zones, hint ladders, feedback panels | `access-practice-lab/src/activity-kit.js` (extend it; do not fork it) |
| Room-level "try it without help" offer | `access-practice-lab/src/practice-fade.js` |

Reference implementation: the Language Museum (`src/views/museum.js`, `src/views/museum-living.js`,
`src/museum/living.js`, `museum.css`). Pure rules live in a DOM-free module with a node test
(`tools/museum-living.test.mjs`); the view only draws and stores.

## Design rules

1. **Language changes the outcome.** The boat sails exactly the message; Mae reads the draft as written; the next
   case opens only after evidence is pinned. The outcome must never depend on speed, accuracy of a drag, or luck.
2. **Unclear input gets a reaction, not a red X.** The character says what it understood and what is still
   missing ("It still needs to go 2 squares east"), then the student revises. Keep earlier drafts visible.
3. **Characters are scripted and say so.** `characterHTML` and `characterStatusHTML` print the disclosure; never
   remove it or describe a character as AI, smart or "understanding" the student.
4. **Every state has words.** The state label and the line carry the meaning; the animation is decoration. Calm
   motion (`html[data-a11y-motion="reduce"]`) and the OS setting hold a still pose. Use `characterMotionAllowed()`.
5. **Environments remember.** Store what the student built (pins, logs, lit windows) in the activity's existing
   key as additive fields. A changed shape needs a migration in the reader.
6. **Branches are authored and equivalent.** Every path reaches the same language goal; students can reconsider
   a choice; no path is a dead end or a penalty.
7. **Scaffolds live inside the task and fade.** A worked model at full support, frames at lighter support, help
   on request at "on your own". Two misses bring a level back; "Bring back my supports" is always visible.
8. **Each world has its own art direction** from the palette only: navy `#17324D`, teal `#1FA6A2`, off-white
   `#F7F4EC`, amber `#F2C15B`, text `#24323F` (darker/lighter steps of these are fine). No violet, purple, indigo.
9. **No requirement for** a mouse or drag, microphone, sound, WebGL or animation. No autoplay audio. No new
   external services or tracking.
10. **Key Language Uses.** Name the WIDA use each mechanism practices (Narrate, Inform, Explain, Argue) in the
    code comment or content, and make no proficiency or score claims.

## Protected

Never change the WIDA ACCESS practice tests or the shared modules they import (list in the repo `CLAUDE.md`
task notes and `tools/wida-practice-e2e.mjs`). Run `node tools/wida-practice-e2e.mjs` before and after.

## Checks

`node tools/museum-living.test.mjs`, `node tools/access-museum-living-e2e.mjs` (browser: flow, keyboard, calm
motion, reload resume, axe, 390/820/1440 overflow), `node tools/sync-access-shell.mjs` after any module change,
`npm run qa:fast`. Classroom observation: `docs/language-platform/classroom-validation-protocol.md`.
