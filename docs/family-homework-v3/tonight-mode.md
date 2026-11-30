# Family Practice Tonight Mode

The existing homework route already shows one active lesson stop at a time, keeps an English/Spanish language choice on the device, and prints the lesson's static family practice when JavaScript is unavailable. The new time chooser fills the missing duration selection on every generated `/lessons/*/homework.html` route.

- **3 minutes:** show the first authored practice problem.
- **5 minutes (default):** show up to the existing five-problem Quick Practice set.
- **10 minutes:** show up to ten authored practice problems.

Problems retain their lesson-authored order. The quick optional disclosure can reveal the remaining problems; the existing extended-practice choice remains under “More ways to practice.” A family can stop at any point. The duration preference uses the lesson-scoped `hw_practice_minutes_<lesson>` local-storage key; the default is not written until a family makes a choice. The time controls are omitted from printed pages, and no-JavaScript users see the existing static practice plus a note that the interactive duration control requires JavaScript.

Focused coverage: `tools/homework-family-experience.test.mjs` checks selection, problem counts, preference restoration, and fallback markup. `tools/verify-family-experience-browser.mjs --lesson=6-6` checks the phone flow, all three problem sets, local restoration after reload, Spanish, the single-stop layout, and desktop rendering.

The step navigation remains a linear progress track here. The single-card flow with a circular progress ring, bottom Back / Next, one More entry and the English / Español / side-by-side toggle with tap-to-peek is the flagged layer `family_tonight_flow` that builds on these time choices: see `docs/specs/tonight-flow.md`.
