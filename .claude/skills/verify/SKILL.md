---
name: verify
description: Check a change to eduwonderlab.com end to end before calling it done. Use after editing any lesson, activity, engine component, generator, function or shared style in this repo, and before shipping.
---

# Verify a change

Green gates do not show what a student sees. Run the narrow checks, then open the page.

1. `git rev-list --count HEAD..origin/main` - a stale checkout gives false failures.
2. `npm run qa:fast` - change-scoped checks. `npm run typecheck` if code changed.
3. Open the changed page: follow the `student-experience-review` skill (build, preview on 4499,
   identity gate, Learn It pacing). Check the mathematics, a wrong answer, a reload, 390px width,
   keyboard only, and the console.
4. A gate is red: follow `qa-gate-triage`. Never weaken a test or use `--no-verify`.
5. Generated or shared files: follow `generated-files` and check more than one lesson.
6. After a ship: `npm run ship:verify`, then open the changed route on eduwonderlab.com.

Report what ran, what you saw, and what did not run. A check that did not run is unknown.
