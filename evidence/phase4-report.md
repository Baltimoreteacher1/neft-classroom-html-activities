# Math Literacy Studio: Language Engine — Phase 4 Report

Branch: `feat/math-language-engine` (off `origin/main`, not pushed/merged at time of writing).
Scope: build Layers 0/1 + features F1–F5 + teacher tool T1 on top of the existing,
already-shipped Math Literacy Studio (K–8, 95 skills), reusing its generators and
content wherever they already exist rather than rebuilding them. Full send authorized:
synthetic corpus, Tier A explicitly unreachable and not attempted.

## What this build actually is

The existing product (`access-practice-lab/src/mls/`) turned out to be far more complete
than the original brief assumed: deterministic seeded problem generation
(`mls/families.js`), a WIDA-style general writing analyzer (`lang/analyze.js`), 12 working
interactive engines, author-written misconceptions with Error Detective cases
(`content/mls/skills/g*.json`), and — for many families — an already-authored `structure`
field (`happening/known/unknown/relationship/model/reasonable`) consumed by the existing
"Word Problem Anatomy" engine. The actual gap was narrower and more specific than
"build a semantic reasoning engine from scratch": there was no module that takes a
**student's own free-text explanation** and judges math correctness and language quality
as two separate, independently computed dials. That is what got built.

## Layer / feature matrix

| Layer / Feature         | Tier              | What it does                                                                                                                                                                                              | Coverage                                                                                                                                                                   | Tested                                                       |
| ----------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Layer 0 `situation.js`  | B                 | Wraps `generate()`; native `structure` for families that author one, a conservative adapter (never invents a known quantity) for families that don't                                                      | All 95 skills reachable; **11/95 native at seed 1/level 1** (`evidence/skills.tsv`, regenerate with `node tools/generate-skills-tsv.mjs`), the rest adapter                | 6 tests: regression (20 seeds), invariance, adapter fallback |
| Layer 1 `classify.js`   | B                 | Rule-based math/language dual verdict on a student's own text; delegates language entirely to the existing `analyzeResponse()`                                                                            | Any family/problem (numeric-answer extraction is general)                                                                                                                  | 6 tests incl. 1 negative control                             |
| F1 Trap Hunter          | B                 | Names the specific authored misconception a wrong pick represents                                                                                                                                         | Wired as a 13th engine, live on all 95 skills (generic — degrades to "no mapped route" where a skill has no spec mapping)                                                  | 4 tests + live browser verification                          |
| F2 Stronger-and-Clearer | B                 | Before/after math class + `compareDrafts()` language delta; flags a revision that breaks a correct answer                                                                                                 | Wired as a 15th engine (write a draft, revise, compare), live on all 95 skills                                                                                             | 2 tests + `validate:mls` after wiring                        |
| F3 Say It               | B                 | Three-step speaking ladder derived from a Situation; wired as a 14th engine with Hear-it-aloud and self-report                                                                                            | General (ladder content quality depends on Layer 0 source: better for native families)                                                                                     | 2 tests + live browser verification                          |
| F4 Bridge cards         | B, **0 reviewed** | Review gate in front of the existing `cognateEs` field; nothing renders until a bilingual speaker reviews a skill                                                                                         | Data exists for every skill with vocab; **renders nothing right now, by design**; status now also surfaced per-skill on T1's X-ray page                                    | 2 tests                                                      |
| F5 Diagnose-and-route   | B                 | Routes a named trap to the SAME skill's authored Error Detective case, via an explicit per-skill mapping file                                                                                             | **Only g6.ratios has a mapping** (`specs/g6.ratios.js`, 3 of 4 misconceptions confidently mapped, 1 left unmapped)                                                         | 3 tests                                                      |
| T1 Language X-ray       | B                 | Assembles Situation + routed traps + bridge status + tier notes for a teacher                                                                                                                             | Wired as a real page (`/math-literacy/x-ray/<skillId>`, linked from every skill page's "Around this skill"); Grade 6 first, as scoped, works for any skill with a familyId | 2 tests + reachable route                                    |
| Verification            | —                 | V1 independent oracle (g6.ratios "equiv" spec, cross-multiplication, 20 seeds), V2 mutation controls (2), V4 axe-core (0 violations/3 pages), V6 regression, V7 invariance, V8 no-network (static + live) | —                                                                                                                                                                          | 31/31 passing, `tools/math-language-engine.test.mjs`         |

**V3 (two-human validation against real student explanations) was never attempted.**
Per the tier system (`math-language/tier.js`), every feature above is Tier B and the code
says so in its own comments and in T1's output. No UI anywhere claims Tier A.

## What needs a colleague before it can go further

- **F5's per-skill mapping (`specs/<skillId>.js`) exists for exactly one skill**, g6.ratios.
  Extending F5's real routing value to the other 94 skills means authoring one spec file per
  skill, each entry citing the two texts compared (the pattern is established and fast to
  repeat, but it is a judgment call per skill, not something to batch-generate).
- **F4's bridge cards need an actual bilingual-speaker review** before `REVIEWED` gains a
  single entry. The `cognateEs` data already exists and already ships elsewhere (Vocabulary
  Explorer); this feature's own bar is higher because the original brief named it explicitly.
- **Layer 0's adapter path** (gk.js, g78.js, parts of g12/g34) would benefit from those
  families authoring a native `structure` field, the same way g56.js's families already do —
  that is generator work, not language-engine work, and belongs with whoever owns those files.

## Confirmed bugs, fixed

- **O8** — literal `"[object Object]"` on the Spanish Passport page (4 occurrences).
  Root-caused precisely (two call sites in `views/passport.js` nested a markup-aware `T()`
  result inside a plain template literal), fixed, verified at 0 occurrences in a real browser
  against the full production build.
- **O2 (partial)** — the "Write about the math" block showed a fixed default problem unrelated
  to whatever the student actually just worked in an engine. Two separate causes, found in that
  order -- the first fix was necessary but not sufficient, confirmed by re-testing in a real
  browser after each one, not assumed from the diff:
  1. `math-literacy-play.js` (the host for every `learn`/`play` engine) resolves its own
     `seed`/`level`/`ctx` into `pending.opts` to render the engine's problem, but was calling
     `writeCardHTML` with the raw, unresolved URL query values instead of `pending.opts`.
     Fixed (one call site). Also fixed two adjacent bugs found alongside it: the write-card's
     own Check button was never wired on engine/play pages (`mountWriteCards` was only called
     on the skill page), and a "Start over" click advanced the engine's seed without refreshing
     the write-card section.
  2. Even after (1), most engines still didn't match, because `engines-a.js`'s shared
     `makeEnv` computes the problem a student actually SEES as `E.problem(round) =>
E.gen((E.seed * 7919 + round) % 2147483000 || 1)` -- a per-round transform of the base
     seed the write-card has no way to know, since the write-card is built server-side as part
     of the initial page HTML, before the engine (client-side) ever picks a round or calls
     `E.problem`. Trap Hunter (new this session, `engines-c.js`) had reimplemented the same
     pattern independently (`E.seed * 101 + round`) and had the identical symptom.
     Fixed for **Trap Hunter only** via a new opt-in channel: `math-literacy-play.js` now passes
     `pending.opts.onProblem(effectiveSeed)`, which an engine may call whenever it shows a new
     problem; Trap Hunter calls it. Verified in a real browser: Trap Hunter's displayed problem
     and the write-card below it now show the identical flour/sugar-6:7/91 problem, byte for byte.
     **Still NOT fixed for the ~10 pre-existing engines in `engines-a.js`/`engines-b.js`**
     (Reading Lab, Sentence Studio, Vocabulary Explorer, Listening Lab, Error Detective, Story
     Studio, Modeling Workshop, Concept Comics, Translator, Transfer Lab) -- none of them call
     `onProblem` yet, so their write-card still shows a different problem than what's on screen.
     Closing that needs one added call (`opts.onProblem?.(seed)`) at the point each of those
     engines picks a round, which is a real but mechanical change across ~10 already-shipped,
     working files -- judged not worth the regression risk to rush through at the end of this
     session, versus doing it carefully one engine at a time with its own re-verification.
     Say It and Stronger-and-Clearer (both new this session) don't need `onProblem`: neither
     transforms the seed per round, so they already matched `pending.opts.seed` without it.
     (Caught my own regression while fixing this: the first version of `onProblem`'s write-card
     refresh assigned the `html` tagged-template's markup-safe object straight to `.outerHTML`,
     producing a literal `"[object Object]"` -- the exact O8 bug class, self-inflicted. Fixed with
     `toHtml()`, the same stringifier the codebase already uses elsewhere for this, and
     re-verified in a real browser before calling it done.)

## Confirmed bugs, documented but NOT fixed this session

- **O3** — the Spanish toggle does not translate lab interiors (content stays English inside
  every interactive engine). Fixing this honestly requires real bilingual-speaker-reviewed
  translation of engine copy across 14 engines × up to 95 skills — far beyond what this
  session can produce or verify, and exactly the kind of "unreviewed translation" the
  project's own ground rules forbid rendering to a student. Not attempted.
- **O4** — Error Detective shows 3 cases interactively but only 1 in its printable packet.
  Likely a straightforward fix in the printable generator's case-count limit, not investigated
  further this session.
- **O7** — the Kindergarten "write about the math" block uses the identical typed-text input
  widget as grade 6, with no picture-based or oral-first alternative. This is a design gap
  needing an actual K-appropriate interaction built (not a bug fix), out of scope this session.

## Deliberately not built

Per the spec's own "do not build" list and the ground rules that stayed in force under
"full send": no runtime LLM calls anywhere in this engine (classify.js is entirely
deterministic pattern matching), no accounts or stored/sent student data (everything in
F1–F5/T1 lives in the closure or is recomputed on demand), no fabricated Spanish translation
rendered to a student, no claim stronger than Tier B anywhere in the UI or teacher tool.

## Visual redesign (separate, earlier work this session)

The skill page's six content sections got a colored zone system (reusing the existing
navy/teal/coral/amber/sage tokens, no new colors) and a compact multi-column resource list,
replacing an undifferentiated "wall of identical cards"; the landing hero gained a subject-
grounded tape-diagram motif. Verified against production screenshots. The landing page's
"three doors" cards and grade-picker grid were flagged as still-generic card-kit styling and
were **not** redesigned this session — a clearly scoped next increment, not forgotten.
