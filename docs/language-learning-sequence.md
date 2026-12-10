# Language Page learning path

Entry: `/access-practice-lab/learning-path`. The home page, student hub, family start page, early learners' hub, existing language-evidence page, teacher hub, classroom unit finder, and site directory link here. The WIDA Data Studio student profile and Statistical Lab offer an editable recommendation.

## Scope and pacing

The course has eight units with four weekly lessons per unit. It contains 160 grade-band lessons: Kindergarten, Grade 1, Grades 2–3, Grades 4–5, and Grades 6–8. Upper elementary retains the existing `3-5` content/storage key; its visible picker is `4-5`.

| Suggested weeks | Unit | Language purpose | Revisit |
| --- | --- | --- | --- |
| 1–4 | Join in and ask for help | Inform: request, clarify, paraphrase | Existing words, gestures, home languages |
| 5–8 | Describe with useful details | Inform: identify, locate, specify | Requests for needed vocabulary |
| 9–12 | Tell it in order | Narrate: order, connect, check directions | Precise nouns and actions |
| 13–16 | Find and explain the main idea | Inform: group, summarize, support | Description and sequence |
| 17–20 | Compare and connect ideas | Explain: use consistent comparison criteria | Main ideas and relevant details |
| 21–24 | Explain how and why | Explain: connect causes, qualify explanations | Sequence and comparison |
| 25–28 | Use clues and evidence | Explain/Argue: connect a bounded claim to a source | Relevant detail, cause and limits |
| 29–32 | Make a case and hear another view | Argue: recommend, support, respond, evaluate | Evidence and competing needs |

Use one lesson across a week in short sessions. Four additional flex weeks can support entry conversations, review, unfinished work, and a portfolio celebration in a 36-week calendar. The sequence is an authored instructional proposal, not a validated placement scale or a required calendar. Teachers may begin later, revisit a unit, or increase the challenge while keeping the grade-level idea.

Each unit moves from noticing a language move to using it, revising its meaning, and transferring it. Every lesson includes listening, reading, oral/alternative communication, and writing/dictation. Forty initial sources and forty distinct transfer sources are authored by unit and band. Week 4 uses the supplied transfer source, so independent students do not need a teacher to find another text. Catalog extensions are exact, checked references; missing early-grade extensions are not replaced with unrelated tasks.

## What changes by grade

- Kindergarten: adult-read text; pointing, gesture, drawing, labels, and exact adult dictation are valid responses. Independent reading is never required.
- Grade 1: a clear sentence with oral rehearsal, drawing, dictation, or a frame.
- Grades 2–3: connected sentences, useful detail, and simple explanations.
- Grades 4–5: an organized paragraph, explicit connections, and relevant details.
- Grades 6–8: coherent source-based reasoning, competing explanations, and qualifications where the evidence is limited.

Home-language planning and communication devices remain valid supports in every band. Response length does not establish mastery. Frames are used to connect ideas and invite revision, consistent with the site's sentence-to-response writing routines.

## Student, family, and teacher use

Students see one saved step at a time. Comprehension questions provide feedback and retries; drafts save while typing. Editing a reviewed response clears its review checks and completion state. A lesson is labeled practiced and self-checked only after both comprehension checks, communication practice, a response, and three self-review criteria. Speaking and writing are not automatically graded. Unit and lesson navigation remain available without locking content.

Families get the same unit's five-minute conversation in English/Spanish, what to notice, and a direct link to the connected lesson. Conversations may use any home language. A family check never completes a student's lesson. Progress is visible only on the browser/device holding that work, unless the family moves it with Passport.

Teachers get the scope and sequence, weekly teaching notes and observation criteria, grade/support controls, a student preview, and copyable student/family links. Printing expands the weekly outline. A copied link carries instructional choices only; it neither submits work nor creates an assignment. Teachers can collect the lesson's downloaded response through their existing classroom process.

Observe meaning, organization, precise language, the relevance of evidence, and the support actually used. Give one useful revision target, rehearse again, and later use a new source to check transfer. Practice counts and self-checks remain separate from demonstrations of independent skill.

## ACCESS data connection

`access-teacher/predictive/sequence-recommendation.js` reads only the teacher's selected workspace/student. An active classroom learning cycle or saved teacher goal takes priority for the emphasis. Otherwise, the lowest available reported ACCESS domain proficiency level suggests a domain to discuss; tied domains are disclosed. All four domains remain in each lesson.

The editable starting-support heuristic is a site planning choice: reported levels below 3 suggest a model/frame/word bank; 3 to below 5 suggest a frame and optional help; 5–6 suggest trying first with help available. These thresholds are not WIDA placement rules. Missing/invalid domain data is never treated as zero; scale scores and composite scores never become a domain proficiency level. Non-ACCESS assessments are excluded. Old, unverified, or undated results prompt teacher review. Score differences may reflect measurement error, and current classwork can change the plan.

Scores do not determine the content's age level or prove that a unit is mastered. A current learning cycle can suggest a unit by its language use; otherwise the path starts at the beginning. Teachers can edit the grade, unit, week, domain emphasis, and support before sharing. Same-student classroom observations are summarized for review; another learner's device-local ledger is not attributed to the selected roster student.

WIDA's [ACCESS scores and reports guidance](https://wida.wisc.edu/assess/access/scores-reports) informs the distinction between reported domain results and instructional use. WIDA language-use labels describe this course's organization; the course has not been independently validated for efficacy or official alignment. The initial local research search returned no matching indexed studies, so no research-effectiveness claim is made.

## Persistence and privacy

The `accessPracticeLab:v1:sequence` record holds band-specific plans, saved step, drafts, comprehension attempts, self-review, family conversations, and support-opened status. No names, roster IDs, official scores, recordings, or teacher notes are added to this record or to shared links. The existing Passport and Save/Resume boundary exports it; import merges absent lessons and preserves local responses. Existing activity progress and assessment records are unchanged.

Storage errors use the site's recoverable in-memory fallback and warning. Downloading a text response provides a local copy. Shared-device users are reminded to export/move work before another learner starts. Data never transfers automatically from a teacher's device to a student's device.

## Verification

`node --test tools/access-sequence.test.mjs tools/access-sequence-recommendation.test.mjs`

`node tools/access-sequence-e2e.mjs` exercises all 160 combinations, retry, reload, resumed choices, edits after review, teacher/family modes, native controls, responsive widths, axe, and print output. `SEQUENCE_DIST=1` exercises the built output; `SEQUENCE_WEBKIT=1` uses WebKit.

`node tools/access-sequence-teacher-e2e.mjs` tests the synthetic teacher recommendation panel, overrides, keyboard order, safe URLs, responsive sizes, and its analysis/profile entry points. Test records are fictional.

Automated accessibility checks and browser samples do not establish full WCAG conformance or usability for every assistive-technology user. Spanish guidance has had an editorial pass but still follows the site's pending-human-review policy.
