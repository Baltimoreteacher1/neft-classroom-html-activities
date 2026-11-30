# Tonight flow (Family Practice feature 1)

Contract for the one-card-at-a-time flow on `/lessons/*/homework.html`. Flag: `family_tonight_flow` (default false).
Per-device preview: `?tonight=on` (remembered), `?tonight=off` (remembered; beats the flag). Gate: `npm run validate:tonight-flow`.
Behaviour: `npm run verify:tonight-browser`.

## What a family sees (flag on)
- **Start:** the hero with the existing 3 / 5 / 10 minute chooser and Start, plus one "More for tonight" entry. The long page is not shown.
- **Flow:** one authored problem at a time. Top bar: progress ring (SVG, `role="img"`, named "Problem 2 of 5", fills as cards are passed, no motion when reduced), language toggle, More. Bottom bar: Back, a whole-card peek button, Next (56px tall, bottom reach zone, safe-area aware). Next is never gated on an answer: it is optional, nothing is graded.
- **Finished card:** thanks, "Keep practicing" (3 -> 5 -> 10 -> every core problem) and "Back to the start". No score, no streak, no timer.
- **More (one entry, a modal sheet):** change the time, Words, Games, Print, Help for grown-ups, More practice, reading and sharing options, see the whole page. A "Tonight view" pill returns from the whole page.
- **Language:** English / Español / Side by side. Single language is the default (the device language on first visit, as before); side by side only when chosen. The page's own `hw_lang_mode` remembers it. In a single language, any phrase that has a counterpart (outside buttons, labels, summaries) is a keyboard-focusable `role="button"`: tap, Enter or Space shows the other language in place and announces it in a polite live region; the bar's peek button does the whole card. A peek closes on the next card or a language change.

## Decisions
- **Reuse, never reselect.** The page's `setHomeworkRoute` / `selectFamilyPracticeTime` choose which authored problems are active; the flow shows `fpGetAllActiveProblems()` in order. No problem, answer or distractor is written here. Start opens at the first card not yet answered right.
- **In place, not moved.** The flow hides every sibling off the path to the current card (`data-tn-off`), so scoring, hints, scratchpad, resume and print are untouched; print and `beforeprint` drop the marks.
- **One runtime, loaded on demand.** A stub inside the shared core bundle (engine rules inlined, so the decision is the tested code) fetches `homework-tonight-<hash>.bundle.js` only when the flow is on. No page gains a byte (`validate:family-performance` is unchanged), and a dark page downloads nothing. The flag is read once per tab session from the origin's own `/api/flags`; a device's own choice never asks the server.
- **No-JS:** unchanged. The flow adds nothing to the markup, so the page reads top to bottom exactly as before.
- **Privacy:** the runtime makes no request. Storage keys: `ewl-tonight` (on/off), the page's own `hw_lang_mode` and `hw_practice_minutes_<lesson>`.
- **Cascade:** hiding and peek rules are `!important` inside `@layer reset`: among important declarations the earliest layer wins, and `body.css` removes the language not picked with its own `!important`.
- **Spanish:** `data/tonight-flow/strings.json`, family (ustedes) register, every string `es_status: needs_review`.

## Not in this feature
Parent coach, narration and the per-card warm-up (features 4, 8, 13) hook in later; the flow exposes `window.EWLTonight` (`view()`, `index()`, `total()`) for them.
