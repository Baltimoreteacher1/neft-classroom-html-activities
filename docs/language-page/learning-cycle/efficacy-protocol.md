# Learning Cycle efficacy protocol

**Status:** a protocol and instruments, written 2026-12-01. **No study has been run, no data have been collected and
there are no results.** It adds the lesson-level design to `../efficacy-plan.md`, which covers the whole product.
Nothing here is a claim.

## Theory of change

| Instructional problem                                     | Mechanism                                                               | Observable behaviour                                                   | Short-term outcome                         | Independent performance                  | Longer term (hypothesis)             |
| --------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------ | ---------------------------------------- | ------------------------------------ |
| Understanding and English explanation are judged together | Content and language feedback and evidence kept apart                   | Teacher chooses a language move or a concept move, not "more practice" | Instruction matches the actual gap         | Learner explains without frames          | Stronger access to grade-level tasks |
| Help is either absent or permanent                        | Level suggestion after two tasks, reversible, access supports untouched | Learner uses fewer language supports over tasks                        | Same quality of explanation with less help | Success at "On my own"                   | Less reliance on frames in class     |
| Feedback arrives without a chance to use it               | One next step and immediate revision                                    | Revised answer adds the missing move                                   | Better second draft                        | The move appears in the next first draft | Writing habit                        |
| Success on a familiar item is mistaken for learning       | Transfer and independent tasks, later re-check                          | Idea used in a new case                                                | Transfer score                             | Delayed score                            | Retention                            |

## Research questions

1. Do teachers read the eight dimensions the same way a trained scorer rates the same work?
2. How often does the automatic check agree with trained human scorers, by dimension and by response language?
3. After the lesson, do learners explain a parallel task better than before it, scored blind by humans?
4. Do learners use the idea on a transfer task, and a week or more later?
5. How often is language help used, and does explanation quality hold when it is removed?
6. Can a teacher plan a setting and read the evidence without training, and in how long?
7. Can learners who use a keyboard, screen reader, magnification or Spanish supports complete every step?

## Constructs and measures

| Construct                                   | Measure                                   | Instrument                 | Scorer                 |
| ------------------------------------------- | ----------------------------------------- | -------------------------- | ---------------------- |
| Content understanding                       | 0-3                                       | `instruments.md`, rubric A | Two trained humans     |
| Disciplinary reasoning                      | 0-3                                       | rubric B                   | Two trained humans     |
| Academic language for explaining or arguing | 0-3                                       | rubric C                   | Two trained humans     |
| Transfer                                    | rubrics A-C on an unseen context          | transfer form              | Two trained humans     |
| Retention                                   | same rubrics, 7 to 14 days later          | delayed form               | Two trained humans     |
| Scaffold use                                | level and help requests                   | product export             | automatic              |
| Teacher usability                           | time on task, errors, SUS                 | `../usability-protocol.md` | observer               |
| Accessibility                               | task completion with assistive technology | manual script, H-10        | accessibility reviewer |

Product usage, engagement, instructional quality, observed growth and causal effect are different things and are
reported separately. Time spent, activities completed and improvement between non-equivalent tasks are never reported
as learning.

## Designs, in order

1. **Content review (no student data).** A content teacher and a WIDA-trained educator score each record against the
   review checklist in `evaluation-report.md`; a bilingual reviewer checks Spanish. Nothing moves to students before
   this.
2. **Think-aloud usability**, 5 to 8 learners across proficiency ranges and 3 to 5 teachers, with consent.
3. **Scoring agreement.** At least 100 consented or teacher-written anonymised responses, two human scorers, then
   compare the automatic check with the agreed human score.
4. **Classroom pilot** (descriptive): baseline, lesson, immediate parallel post, transfer, delayed.
5. **Comparison study**, only with district approval and a researcher: classes assigned to the lesson or to the
   teacher's usual lesson on the same standard, matched or randomised by class, outcomes scored blind.

## Analysis plan (fixed before data collection)

- Report each dimension separately: counts and distributions of 0-3 scores at baseline, post, transfer and delayed.
- Baseline and post forms are parallel and counterbalanced across classes. No change score is computed between forms
  that are not parallel, or between lesson tasks.
- Agreement: percent, Cohen's kappa and linear-weighted kappa (`tools/cycle/irr.mjs`). Target before using a rubric:
  weighted kappa of at least 0.70 on a calibration set of 20 responses; below that, revise the anchors and recalibrate.
- Automatic check against human score: report the confusion table and the rates of missed correct ideas and accepted
  wrong ones, separately for English and Spanish and by proficiency range supplied by the school.
- Missing data: report how many learners lack each measure and why; analyse available cases and state it; impute
  nothing. A learner who requested help on an independent task is reported as supported, not dropped.
- Pilot results are descriptive with intervals. No significance or causal claim from designs 2 to 4.
- For design 5: pre-register; mixed model with learners in classes; report the effect with its interval and say
  whether it can be distinguished from zero. State attrition by arm.

## Confounders to record

Prior instruction on the standard, teacher experience, minutes of use, home language support available, attendance,
testing-window timing, and novelty. Self-selected teachers limit generalisation.

## Privacy and consent

District and school approval, parent notice or consent as the district requires, student assent. Learner codes, never
names; the key stays with the teacher. Learner words leave a device only when the export box is ticked, and only to
the approved recipient. Retention period and deletion date set in the approval. Legal review required (H-08).

## What would change a claim

| Claim someone might want            | Minimum before it may be made                                                    |
| ----------------------------------- | -------------------------------------------------------------------------------- |
| "Reviewed by educators"             | Named reviewers recorded in each lesson's `review.reviewers`                     |
| "The feedback agrees with teachers" | Design 3 completed and reported, with both error rates                           |
| "Students improved"                 | Design 4 with parallel forms and human scoring, worded as observed in that group |
| "Improves learning"                 | Design 5, independently analysed                                                 |
