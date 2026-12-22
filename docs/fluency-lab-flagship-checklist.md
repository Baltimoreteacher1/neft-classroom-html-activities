# Math Fluency Lab flagship: stage checklist

Brief received December 22, 2026: 25 stages. This file records what is done, what was only looked at, and what has
not started. Companion audit of the student front door: `docs/fluency-lab-flagship-audit-20261222.md`.

Status words: **done** (built and checked), **partial** (named gaps), **not started**, **other work** (owned by a
concurrent session; do not duplicate).

| #   | Stage                          | Status           | Notes                                                                                                                                          |
| --- | ------------------------------ | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Architecture and content audit | partial          | Skill graph, grouping evidence, model math, imports and injection audited. Per-grade browser journeys and a performance baseline not recorded. |
| 2   | Correctness and trust          | partial          | Fixed in this pass (below). `studio/*`, most of `explorable-manipulatives.js`, long division and the Moby models were not examined.            |
| 3   | One platform, one navigation   | other work       | A guided-layout branch (`codex/fluency-guided-layout-20261222`) is unshipped.                                                                  |
| 4   | Design system                  | not started      |                                                                                                                                                |
| 5   | Nine grade experiences         | not started      |                                                                                                                                                |
| 6   | Knowledge graph                | partial          | 128 skills, no broken references, cycles or higher-grade prerequisites. 58 skills in Grade 2 and above have no prerequisite edge.              |
| 7   | Visualization engine           | not started      | Existing engines not inventoried against the 28 model families.                                                                                |
| 8   | Deterministic coach            | not started      | Existing hint behavior not audited against six levels.                                                                                         |
| 9   | Optional AI coaching           | not started      | Needs authorization before any live processing or paid API.                                                                                    |
| 10  | Daily plan                     | not started      | Existing daily plan not audited.                                                                                                               |
| 11  | Retention and mastery          | not started      | Existing rules unchanged.                                                                                                                      |
| 12  | Games                          | other work       | Owned by the 3D games session.                                                                                                                 |
| 13  | Investigations                 | not started      | Existing pages not audited.                                                                                                                    |
| 14  | English and Spanish            | partial          | New strings translated. Not reviewed by a Spanish speaker.                                                                                     |
| 15  | Teacher intelligence           | partial          | Small-group kit and receipt suggestions rebuilt from recorded evidence.                                                                        |
| 16  | Assignments and classroom      | not started      |                                                                                                                                                |
| 17  | Family                         | not started      |                                                                                                                                                |
| 18  | Printables                     | not started      |                                                                                                                                                |
| 19  | Portfolio                      | not started      |                                                                                                                                                |
| 20  | Content QA validators          | partial          | Generated problems are now solved independently in tests.                                                                                      |
| 21  | Privacy and security           | partial          | Query strings, backup restore, report and receipt imports checked. See open items.                                                             |
| 22  | Performance and offline        | not started      | New modules are cached by the existing network-first worker.                                                                                   |
| 23  | Verification                   | partial          | Targeted tests and existing gates. No 390/768/1280/1440 sweep of every route.                                                                  |
| 24  | Release                        | see release note | Ships only through `npm run ship`.                                                                                                             |
| 25  | Final deliverables             | partial          |                                                                                                                                                |

## Fixed in this pass

- Small-group kit: groups come only from recorded practice. No invented counts. Teachers see the reason and can edit.
- Mastery receipts: no invented speed or strategy, repeated codes and repeated skills count once, at least three
  receipts before any suggestion, only answered skills listed, a scannable QR code or none.
- Explanation cards, transfer challenge, solver and balance read a problem only when the whole expression matches the
  graded answer.
- Two script injection paths closed (illustration contact sheet query string, restored backup text).
- Accuracy no longer rises when a learner fixes an earlier answer.
- Teacher telemetry restarts with each set and learner, and says "not measured" instead of 100%.
- Stored practice facts are separated by learner profile.
- Class report files are validated before counting.
- The timed ghost race is removed from `fluency-innovations.html` (no timed games). The URL and the other two tools stay.
- A competitor's name removed from the teacher view.

## Open items that need a decision or a later pass

- The class passcode is stored on the device in plain text so a projector can reopen the class.
- Receipt accuracy is one figure for the whole set, so it is labelled as set accuracy.
- Grade 2 and above prerequisite edges (58 skills) need a curriculum decision.
