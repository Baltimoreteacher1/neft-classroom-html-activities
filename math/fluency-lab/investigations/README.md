# Optional investigations

A short, hands-on activity attached to one existing skill: a hook, a **prediction**, one **manipulable model**, a chance to
**explain or revise**, then a **fresh item** the learner answers alone. The same definition powers two places:

- **Classroom** – an "Investigate this idea" button in the skill's **Try** stage (`shell/skill.js` → `class-adapter.js`).
  Direct link: `/math/fluency-lab/grade-3/mul-0-5/?stage=try&investigate=1` (optionally `&scene=<setting id>`).
  The original Try model, the Practice stage and assigned links are untouched.
- **Family Practice** – `family/investigate.html`, launched from the family grade chooser (`family/home-investigate.js`).
  Link: `investigate.html?grade=3&skill=mul-0-5&scenario=rows&mode=together|own&lang=en|es`. Nothing else on the address is read.

## What counts as evidence (and what does not)

| Source | Used for | Counts as correctness? |
| --- | --- | --- |
| Closed prediction / explanation (after any revision) | the next-step suggestion | a closed response only |
| Fresh item, first try, no hint | the next-step suggestion ("independent") | yes, for this suggestion |
| Fresh item with a hint or worked contrast | "practice this" suggestion | no |
| Returning to a topic, "What if?" chips, open talk or drawing | ordering the alternates only | **never** |

Records live in their own store (`evidence.js`, `ewl-investigations-v1`, per learner, on the device). Attempts have a stable id
that survives a refresh, so a reload never counts twice. **Nothing is written to the tutor, mastery, awards, assignment, SCORM or
Canvas records**, and the family flow records nothing at all (only this tab remembers where you are). Typed answers are checked
and forgotten. The optional subtree carries `data-nsr-ignore`, so shared save/resume does not capture it.

## Files

| File | Role |
| --- | --- |
| `defs/*.js` | One definition per investigation (all authored copy, EN and ES). |
| `registry.js` | The list, looked up by `grade:skill`. |
| `models*.js`, `models.js` | Approved models: `counters`, `tenframe`, `blocks`, `array`, `fracbar`, `fracadd`, `ratetable`, `spinner`, `lines`, `pythagoras`. |
| `content.js` | Scene (settings, family scenario), template slots, canonical answers computed from the model. |
| `flow.js`, `flow-views.js` | The flow state machine and its markup. |
| `next-step.js`, `suggest.js` | The honest next step, and its labelled links and home strip. |
| `validate.js` | Build-time validation of every definition. |
| `family-link.js` | Validation of the family link. |

## Add another investigation

1. Pick an existing skill id (`grade:skill` in `problem-bank.js`) and an approved model (or add one to `models-*.js` with
   `init`, `actions`, `act`, `view`; `view` returns `{ svg, text, facts }`, an `aria-hidden` picture plus the ONE text equivalent).
2. Create `defs/g4-example.js`:

```js
import { bi } from "../engine.js";

export default {
  id: "g4-example-split",                    // stable: lowercase-hyphen, never reused
  grade: 4, skill: "fraction-equiv", scenario: "split",
  title: bi("Cut the parts", "Corta las partes"),
  model: "fracbar",
  params: { num: 2, den: 3, maxSplit: 3 },   // bounded; the model refuses moves outside them
  settings: [ { id: "a", label: bi(…), hook: bi(…) }, { id: "b", label: bi(…), hook: bi(…) } ],  // exactly two
  predict: { prompt: bi(…), after: ["split"], fact: "shaded",
             options: [ { id: "a", value: "3", label: bi("3", "3") }, … ] },   // the model decides which is right
  explain: { prompt: bi(…), options: [ { id: "x", correct: true, text: bi(…) }, … ] },  // 3+, exactly one correct
  hint: bi(…),                                // an actionable step, shown before any contrast
  transfer: { id: "g4-example-transfer", prompt: bi(…), answers: ["6"], kind: "number", contrast: bi(…) },
  misconceptions: [ { id: "added", values: ["7"], feedback: bi(…) } ],   // fire only on that exact wrong value
  family: { id, title, scenario, params, predict, caregiver, noMaterials, check, strategies: [3+], offscreen },
};
```

3. Import it in `registry.js` and add it to `INVESTIGATIONS`.
4. Run `npm run validate:fluency-investigations`. It rejects: Spanish that carries different numbers or `{slots}`, a prediction
   with no (or two) options matching the model, answers the app's own checker does not accept, misconceptions that fire on a
   right answer, a transfer or family check that repeats the numbers of another item, unknown skills, and ids reused.
5. Add the independent answer oracle for your fixtures to `investigations.test.mjs` (`ORACLE`): it re-derives each answer
   from the prompt so an authored answer cannot drift.
6. `npm run validate:fluency-investigations-browser` walks every registered investigation in a browser (both flows, both
   languages, 390px, axe).

## Coverage

Pilots (the broader skill catalog is unchanged and stays browsable; only these ten skills carry the new flow):

| Grade | Skill | Investigation id |
| --- | --- | --- |
| K | `hidden-parts` | `k-hidden-parts-cover` |
| 1 | `make-10` | `g1-make-10-frame` |
| 2 | `place-1000` | `g2-place-1000-trade` |
| 3 | `mul-0-5` | `g3-mul-array-rows` |
| 4 | `fraction-equiv` | `g4-fraction-equiv-split` |
| 5 | `fraction-add` | `g5-fraction-add-units` |
| 7 | `unit-rate` | `g7-unit-rate-table` |
| 7 | `probability` | `g7-probability-spinner` |
| 8 | `slope` | `g8-slope-plans` |
| 8 | `pythagorean` | `g8-pythagorean-squares` |

Grade 6 keeps its own curriculum and the Family Math Studio; no investigation is registered for it.
Standards: no new MCCRS tags are asserted here. Alignment shown anywhere continues to come from the existing `problem-bank.js` maps.
