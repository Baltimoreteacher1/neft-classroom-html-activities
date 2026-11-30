# BCPSS lesson and activity review protocol

As of 2026-11-30. This is the review procedure for completing the human checks represented in the activity queue. It records no completed human reviews.

## Scope and evidence states

Keep these evidence states distinct:

- **Contractor-confirmed lesson sequence:** the operator reports that lesson sequence verification was completed. Exact district map, publisher edition, academic year, and source locator are not archived in this repository.
- **Repository lesson companion:** an authored or generated companion in this project. Generated companions are standards-based drafts, not publisher-authored lessons.
- **Supplemental activity relationship:** a discovery link from an activity to one or more lesson companions. Link existence, shared terms, and shared topic do not establish alignment.
- **Human-reviewed activity:** only after a reviewer completes the transfer test and records evidence in the item-level CSV.

## Activity transfer test

For each row in `bcpss-activity-specificity-review-queue-2026-11-30.csv`:

1. Open the activity from the named unit and activity number. Read its full student prompt, interaction, answer logic, feedback, and any teacher-facing setup.
2. Open each linked lesson companion. Identify its specific language/content objective, task purpose, and expected student evidence. If the relationship is broad or there are many lessons, choose one link at a time and evaluate separately.
3. Ask: **Could this activity be moved unchanged to a different lesson without changing its prompt, examples, answer logic, feedback, or success criteria?** If yes, classify it as transferable supplemental practice. If not, record the exact lesson-dependent feature and evidence.
4. Check content accuracy, curriculum/source alignment, lesson specificity, cognitive demand, language-development value, proficiency differentiation, sequence fit, accessibility, and classroom usability. Cite the prompt/example/answer/feedback that supports each finding; use `not_applicable` only with a brief reason.
5. Record reviewer, date, disposition, rationale, and any correction needed. Do not elevate a resource to lesson-aligned status on lexical overlap, topic similarity, or relationship-builder output alone.

Suggested disposition values: `lesson_specific_supported`, `transferable_supplemental`, `misaligned`, `inaccurate_or_broken`, `needs_revision`, `insufficient_evidence`. Use the first only when the reviewer can name the lesson-specific feature and explain the alignment. A failed or inconclusive transfer test is not proof of poor instructional quality; it means the claimed lesson fit is unsupported.

For reliability, have two educators independently review an initial calibration set spanning all four subjects, multiple grades, and each relationship basis (`uses`, `terms`, `topic`). Discuss disagreements, refine rubric examples, and repeat calibration before dividing the remaining queue. Preserve both initial ratings and the adjudicated disposition. This calibration is recommended; it has not been performed or timed.

## Static triage observations (not human ratings)

An independent read-only code/data inspection found 2,335 activities, 4,242 relationship edges, 1,584 lesson companions, and 162 units. 1,712 activities (73.4%) point to more than one lesson. The relationship bases are 1,390 `uses`, 2,800 `terms`, and 52 `topic` edges. The builder's `uses` rule matches activity kind and title to lesson arcs; it does not compare the activity's full task to the lesson objectives. Term and topic rules are similarity signals. Full link coverage therefore cannot be presented as evidence that all activities fit their linked lesson.

Examples selected for reviewer triage, not scored:

- Kindergarten ELA, unit `gk-ela-u1`, “Harbor Sounds” dictogloss contains a character at the Inner Harbor and sensory/sequence details. This may connect to a lesson about listening and retelling, but an educator must check the actual objective and expected retell evidence.
- “Sense Match-Up” uses sensory word/picture pairs and has term links to more than one lesson function. It appears broadly transferable from static structure; this is not a human disposition.
- Similar likely transferable term-match examples appear in Kindergarten Math (“Counting Word Match”), Science (“Weather Word Match”), and Social Studies (“Citizen Word Match”). These are candidates for applying the transfer test, not completed findings.

The static review cannot determine accuracy, answer quality, feedback, classroom usability, differentiation, or whether the task preserves the lesson's cognitive demand. No item has been marked human-verified in the generated queue.

## Source registry maintenance

When the district or publisher source packet is available, update the source registry with the exact title, issuing organization, edition, academic year, direct locator (page/lesson/map section), access date, and any school-specific adoption limitation. Keep a copy or stable internal reference to the source according to district permissions. Do not infer exact BCPSS adoption from public publisher pages or individual school pages.

Then:

1. Update the curriculum source map in `tools/generate-bcpss-curriculum-registry.mjs`.
2. Regenerate with `npm run generate:bcpss-curriculum-registry` and `npm run generate:bcpss-activity-audit`.
3. Run `npm run validate:bcpss-curriculum-registry` and `npm run validate:bcpss-activity-audit`.
4. Run `npm run validate:bcpss-activity-lessons` after changing relationship data; this verifies structural links, not instructional fit.
5. Review the generated JSON, coverage matrix, and CSV diff. Update the date-stamped filenames when publishing a new dated audit snapshot.
6. For application changes, follow the repository QA and production ship workflow in `AGENTS.md`; do not hand-edit generated registry or queue outputs.

## Teacher-facing summary

The Language Page now lets teachers select and navigate a lesson companion, keep lesson context while using Studio tools, and share lesson-aware family resources. Lesson sequences are marked confirmed from contractor verification. Activities shown beside a lesson are supplemental recommendations: their links help teachers discover potentially useful practice, but each item still needs an educator transfer and quality review before it can be described as aligned to that exact lesson. Generated companions are clearly distinct from publisher source lessons. The source register names curriculum organizations and public context pages while leaving exact editions and map locators unresolved where those records are not in the repository.
