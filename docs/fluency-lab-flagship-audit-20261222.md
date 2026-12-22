# Math Fluency Lab flagship audit · December 22, 2026

## Scope and findings

Reviewed the live front door, the student shell, skill screens, tutor and evidence rules,
route handling, offline worker, and the lab's existing model and language documentation.
The lab contains 128 skills across Kindergarten through Grade 8. Its existing learning
engine already offers worked examples, manipulatives, guided practice, hints, mistake
repair, games, and local progress. The full lab also serves family and teacher workflows.

| Area | Finding | Action |
| --- | --- | --- |
| First visit | The live front door showed only introductory text and two actions before grade selection. The rest of the first screen was empty. | Added a responsive model studio and visible grade selection. |
| Models | Rich models were available after entering a skill, but the front door did not let students manipulate a mathematical idea. | Added arrays, ten frames, fraction bars, ratio tiles and signed number lines with synchronized controls and explanations. |
| Reasoning | Existing practice already distinguishes independent and supported work. A visitor could leave the front door without explaining a model. | Added three construction challenges and a final reasoning choice for each model. Array challenges require two different rectangles with the same area. |
| Review | Tutor evidence already tracks spaced review; a due review was not prominent on the home screen. | Added a review card when the existing mastery evidence marks a skill due. It opens that skill's practice stage. |
| Language | The existing app supports English and Spanish, with some English-only content explicitly marked. | Added bilingual studio directions, feedback, accessible control names and reflection prompts. |
| Access | Existing shell supports keyboard, comfort settings and reduced motion. | Added labeled native controls, live feedback, visible focus, responsive layouts and text equivalents for models. |
| Continuity | Clean skill URLs, local profiles, practice evidence, offline caching and teacher/family entry points are established contracts. | Reused the existing routes and evidence. Studio mission state is temporary; practice continues to use the existing local progress system. |

## Instructional decisions

The model and question use the same bounded quantities. Students predict, build, compare,
and explain. The studio does not use speed as a success criterion. Fraction bars share the
same whole; ratio scaling multiplies both parts; signed moves stay within the displayed
number line. A rotated rectangle does not count as a second area construction.

The design follows the representation-to-notation and mathematical language guidance in
the [What Works Clearinghouse elementary math intervention guide](https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/WWC2021006-Math-PG.pdf).
The [Math Learning Center number frames](https://www.mathlearningcenter.org/apps/number-frames)
provide a useful comparison for structured counting. These are design references, not
evidence that this implementation improves learning outcomes.

## Verification scope

The studio has deterministic tests for all bounded array splits, signed moves, fraction
comparisons, scaling and challenge solvability. Browser flows cover model changes,
mission completion and retries, language switching, skill navigation, practice feedback
and refresh at 390, 768 and 1440 pixels. Automated accessibility checks are sampled;
manual screen reader testing and a classroom learning study remain outstanding.

The audit does not certify every generated problem, every legacy game, or every device.
Existing lab validators and the repository gate provide broader regression coverage.
