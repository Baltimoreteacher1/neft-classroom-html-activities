# Grade 6 curiosity pilot

Students can optionally predict, test a bounded change, explain what the model shows, and check a fresh example. The model and transfer activity run in the page. The practice assignment keeps its existing items, pathways, feedback and completion.

| Lesson | Standard | Challenge | Family Practice |
| --- | --- | --- | --- |
| 3.8 Unit-rate problems | `/math/practice-studio/3-8/` | `/math/practice-studio/3-8/challenge/` | `/lessons/3-8/homework.html` |
| 4.4 Find and compare with percentages | `/math/unit-4/4-4-practice-studio/` | `/math/unit-4/4-4-practice-studio-challenging/` | `/lessons/4-4/homework.html` |
| 6.6 Identify equivalent expressions | `/math/practice-studio/6-6/` | `/math/practice-studio/6-6/challenge/` | `/lessons/6-6/homework.html` |

The corresponding Part II Family Practice pages link to the same optional investigation and keep their own homework. In Family Math Studio, open `/curriculum/family-connections/math-studio/?lesson=4-4&world=example&lang=es` and substitute an allowlisted pilot ID, `household` or `example`, and `en` or `es`. Unmapped Practice lessons keep the regular workflow. Unmapped family launches use the existing general Studio worlds.

## Add a lesson

1. Confirm the canonical lesson, standard, routes, and representation in `data/practice-studio/skill-graph.json`. Update the graph using `node scripts/generate-practice-skill-graph.mjs` if its inventory is stale.
2. Add a canonical record under `lessons` in `data/practice-studio/curiosity.json`. Start with the closest of `unit-rate`, `discount`, or `tile-groups`. Give the bounded parameter a purpose in the decision and author both languages for instructions, choices, hints, caregiver prompts and the off-screen idea.
3. Enter a distinct transfer and a distinct repair example. Use numeric evaluator keys for amount checks and authored choices for structural reasoning and rate units. A named wrong choice or number must reproduce one specific mistake. Use a neutral hint when different mistakes yield the same response. For a practice engine tag, confirm the exact distractor and item in both variants before adding any bridge.
4. Add only reviewed relations to the graph layer in the manifest. Use the canonical route and rationale. Give an actual learning dependency the `prerequisite` type. Use `related` for another model or context without a readiness claim.
5. For Family Math Studio, add the bilingual caregiver strategy and worked comparison alongside the lesson context adapter and verify the classroom language links. A new model category requires a renderer, evaluator, and operand validation.
6. Run `node scripts/generate-practice-studios.mjs`, `node scripts/inject-u4-lab-bench.mjs` for applicable hand-built routes, and `node scripts/generate-homework-html.mjs`. Use their check modes and run `node --test tools/studio-curiosity.test.mjs`. The test injects a temporary catalog record in memory and verifies both generated variants without modifying checked-in HTML.

An optional check treats a first valid unaided answer as independent within that check. A shown comparison, verified repair scaffold or repeat excludes independent credit. The optional results do not feed practice scoring, learner mastery, or SCORM. The family recap includes authored prompts and general strategy text. Existing personal replay controls and the assignment bridge remain separate.
