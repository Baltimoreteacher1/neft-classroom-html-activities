# Math to Writing handoff

A learner who has worked a math problem can write about it without typing the problem again.

## Where it starts

- **Math Literacy Studio skill page** and every **learn/play activity** page: a "Write about the math" card shows one
  seeded problem, an answer box with the Studio's own answer check (a wrong answer gets the conceptual hint, never the
  answer), and links to the writing moves that apply.
- **Fluency Lab player in the Studio** (`src/mls/fluency-player.js`): the practice finish screen links to writing about
  the last problem of the set; the investigation stage links to "Report the investigation".
- The Math Literacy builder is unchanged.

## The moves

| Move | Offered when | Key Language Use checked by the feedback |
| --- | --- | --- |
| Explain your thinking in writing | always | Explain |
| Justify with evidence | the learner typed an answer | Argue |
| Compare two strategies | the problem has a model (tape diagram, array, ...) | Explain |
| Analyze an error | the skill has an authored error case | Argue |
| Interpret the graph | the model is a data display | Inform |
| Report the investigation | from an investigation or the Modeling Workshop | Inform |

## Where it lands

- Grades 3-8: `/write/wrt-math-<move>-<35|68>-<hash>?math=<token>`, a Writing Studio task built from the template in
  `content/studio/writing.json` (`mathMoves.templates`) plus the problem. The problem is the source; evidence cards
  (problem, answer and its check result, model, the student work for an error, the investigation) each add a sentence
  starter; math language routines (by support band) and the skill's words are insertable chips; the sentence frames come
  from the Studio's frame bank (`src/mls/lang.js`). Feedback is the Writing Studio's own (`src/lang/analyze.js`): no score,
  no rewriting, no AI call. Dictation is optional; typing always works.
- Grades K-2: the quick-write room (`/write?tab=quick&math=<token>`, open to K-2 per `src/early/gate.js`): say it first
  with oral frames, then write a sentence with tap-to-add starters (`mathMoves.early`). Nothing is checked. A link goes
  to the TWR because-but-so practice for the band.
- Every page has "Back to the math", rebuilt from validated fields to the same skill, seed and level.

## The contract (`src/bridge/math-write.js`)

The token carries ids only: source, skill, grade, seed, item, level, context, move, support, language, return route,
and the learner's short answer (24 characters from a math-only character set). Unknown, repeated or malformed fields
reject the whole token. The writing page regenerates the problem, model and vocabulary from the lab's content
(`math-write-facts.js`) and re-checks the answer with the Studio's or the Fluency Lab's own rules, so a link cannot
inject text, markup or URLs and cannot claim a wrong answer was right. A token for another problem cannot be attached to
a task route (the route carries the problem hash).

## Privacy

Nothing is sent to a server. The token rides in the link; the last 12 tokens are kept in this tab's `sessionStorage`
(`accessPracticeLab:v1:math-write`) so a reload keeps the evidence. The writing is saved like any other draft, on this
device. The privacy page says so.

## Limits

- Studio problem text is English; with Spanish chosen, frames and words show Spanish glosses marked as an unreviewed draft.
- A comparison answer such as `<` is not carried; the learner types it in their writing.
- K-2 math quick writes are saved on the device but are not listed among the quick-write picture prompts.

Tests: `node --test tools/mls-write-bridge.test.mjs`. Browser check: `node tools/mls-write-bridge-e2e.mjs`.
