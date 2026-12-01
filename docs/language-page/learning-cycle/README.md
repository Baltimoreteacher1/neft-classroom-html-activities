# The Language Page Learning Cycle

**Version 1.0.0, 2026-12-01.** A way to teach a subject and the English used to learn it in the same lesson, with an
honest record of what a learner did and with how much help. It is built into the ACCESS Practice Lab at
`/access-practice-lab/learn-cycle`.

**Evidence status:** implemented and checked by software. No teacher, language specialist, bilingual reviewer or
accessibility specialist has reviewed it, and no student has used it in a study. See `evidence-status.md`.

## The problem it addresses

A multilingual learner can understand a mathematical or scientific idea before they can explain it in English. A single
score hides which of the two is missing, and simplifying the task to fix the language removes the thinking. Teachers
need to see the two apart, and learners need help with the language that goes away as they no longer need it.

## The cycle

| Stage       | What the learner does                                                            | Why it is there                                              | Basis (see `research-basis.json`)                 |
| ----------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------- |
| Access      | Meets the situation, a model and the words; checks that the prompt is understood | Lower avoidable language barriers without lowering the task  | `udl`, `multilingual`                             |
| Investigate | Predicts, changes a model, runs trials or marks a source; answers questions      | Build the idea before asking for the explanation             | `math-language-routines`, `disciplinary-literacy` |
| Express     | Rehearses aloud, then explains in writing or in their own transcribed words      | Producing language shows what is understood and what is not  | `output-and-interaction`, `writing`               |
| Refine      | Gets one next step and revises                                                   | Feedback is useful when there is a chance to act on it       | `formative-feedback`                              |
| Transfer    | Uses the same idea in a new situation                                            | One familiar success does not show the idea travels          | `transfer`                                        |
| On my own   | Explains a new case with language supports put away                              | Only unsupported work is evidence of independent performance | `scaffold-fading`                                 |

The cycle is flexible. A teacher's `?path=short` link keeps Investigate, Express, Refine and On my own. A learner can
open any step.

A research basis motivates a design choice. It is not evidence that this product works.

## Four developed lessons

| Lesson                      | Anchor                                                                                          | Interactive model                                                                           | ELD expectations (authored, unreviewed) |
| --------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------- |
| `m6-equivalent-expressions` | Reveal Math Grade 6, lesson 6-6, standard 6.AT.7 (lesson-level, from `lessons/6-6/config.json`) | Area model with grouped and collected views                                                 | ELD-MA 6-8 Explain                      |
| `sc6-particle-motion`       | BCPSS Grade 6 science unit g6-sci-u2, MS-PS1-4 (unit-level)                                     | Particle investigation with a trial table and fair-test check                               | ELD-SC 6-8 Explain                      |
| `la6-character-resilience`  | BCPSS Grade 6 ELA unit g6-ela-u1, RL.6.3 and RL.6.1 (unit-level; original stories)              | Sentence-by-sentence evidence marking                                                       | ELD-LA 6-8 Argue                        |
| `ss6-hammurabi-fairness`    | BCPSS Grade 6 social studies unit g6-ss-u2, C3 D4.1.6-8 (unit-level)                            | Schematic map, timeline and a comparison of laws 196, 198, 199; law 53 for independent work | ELD-SS 6-8 Argue                        |

The social studies source is the L. W. King translation; wording was checked against the Yale Avalon Project page
(`sources.json` S37). Its public-domain status is inferred from its publication date and has had no legal review.

## The language-content model

One record per lesson, `access-practice-lab/content/cycle/<id>.json`, schema `lesson.schema.json`. It holds grade,
discipline, curriculum mapping with the evidence file, content standards, prerequisites, content and language
objectives, ELD standard, Key Language Uses and expectations, language functions, features, discourse, sentence and
word demands, the demand every support level must keep, vocabulary, misconceptions, supports (each marked language,
content or access), stage tasks with their matching rules, family text, provenance and review status. Teacher planning
is a separate record under `content/cycle/teacher/`, which sits behind the teacher password on eduwonderlab.com and
is never requested by a student page. (On thelanguagepage.com teacher paths are open by an existing project decision,
`LAB_HOST_OPEN`, so teacher notes there are not secret.)

`tools/cycle/validate.mjs` refuses a record whose language standard does not match its subject, that names a Key
Language Use the grade band's framework has no expectation for, whose lesson mapping disagrees with the lesson file,
whose math standard is not in `data/ccss-standards.json`, whose frames or word bank would complete the task, whose
independent task offers language help, whose transfer task repeats an earlier one, that removes an access support, or
that is missing Spanish. What a machine cannot judge is listed as "review pending".

## How the engines decide

- Feedback: `feedback-rules.md`.
- Language support: `src/cycle/support.js`. Two different tasks done well at one level suggest one step less help;
  two not yet done well, or two with help requested, suggest one step more. One task never moves the level. A teacher
  link can fix it. Access supports are not inputs. Every suggestion shows its reason and the observations behind it.
- Evidence: `src/cycle/evidence.js`. Eight dimensions reported side by side: content, reasoning, English academic
  language production, comprehension, reliance on language supports, use of feedback, independent performance and
  transfer. Each is "not enough evidence", "not shown yet", "shown on some tasks", "shown with help" or "shown on
  their own" (with equivalents for the last four dimensions). No percentage, score or level exists. Instructional
  readings cite the events they rest on.

No AI model is used at run time. Nothing a learner types or says leaves the device. Recordings stay in the tab, as in
the rest of the lab.

## Pages

| Route                       | For                      | Notes                                                                                                   |
| --------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| `/learn-cycle`              | Anyone                   | Four lessons and the six steps                                                                          |
| `/learn-cycle/<id>`         | Student                  | `?path=short`, `?support=substantial\|light\|independent`, `?stage=`                                    |
| `/learn-cycle/<id>/growth`  | Student, conference      | First and revised, with help and alone, familiar and new, earlier and later; reflection; export; delete |
| `/learn-cycle/<id>/teacher` | Teacher, ESOL specialist | Eight settings, editable Word and print, evidence, class groups from imported files                     |
| `/learn-cycle/<id>/family`  | Family                   | Plain English or Spanish, audio, picture, conversation, practice, print and Word                        |
| `/learn-cycle/demo`         | Evaluator                | A made-up learner replayed through the real engines                                                     |

Entry points inside existing pages: the site directory and search, the Grade 6 Expressions skill page in Math
Literacy Studio, and the learner's portfolio once they have written something.

## Reused, not rebuilt

Writing analysis (`src/lang/analyze.js`), phrase matching (`src/flagship/checks.js`), the fading ladder
(`src/scaffold/fading.js`), the shared evidence ledger (`src/lang/ledger.js`), recorder and speech
(`src/recorder.js`, `src/speech.js`), the Word and print writer (`src/mls/export/`), backup and restore
(`src/store.js`), the design tokens (`ds.css`) and the curriculum files.

One shared fix came out of testing: the writing analyser flagged "…, so …" after any "because" as a joining-word
error. It now does so only when "Because" opens the sentence.

## Known limits

- Matching is by words and symbols. It can miss a correct idea said another way, and a response built from the right
  words without the right meaning can pass. A teacher decides.
- Spanish matching is narrower than English. Other home languages are not matched at all.
- Four lessons, all Grade 6. Science, ELA and social studies are mapped to units, not district lesson numbers.
- Evidence is per device. A teacher sees other learners only by importing files they saved.
- The particle model exaggerates the effect of temperature so it can be seen, and says it is a model.
- Teacher plans are in English.

## Commands

```bash
npm run validate:learning-cycle   # content gate, unit tests, browser journey
npm run report:learning-cycle     # writes evaluation-report.md
node tools/cycle/irr.mjs scores.csv
node tools/cycle/analyze-export.mjs folder-of-evidence-files/ > summary.csv
```
