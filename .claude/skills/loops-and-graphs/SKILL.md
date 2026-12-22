---
name: loops-and-graphs
description: Read before planning or running any multi-step or multi-agent task in this repo — a bulk edit across lessons, a generator run, a sweep, a refactor, or anything where you would otherwise check every step by hand or fan work out to subagents. Covers writing the check first, splitting work into independent units, returning one failed unit instead of the batch, and which actions never auto-approve here.
---

# Loops and graphs: approve the last step, not every step

Source: Hanako, "Loops and Graphs" (X, 2026-08-23). Adapted to this repo's gates.

A **loop** makes one unit of work correct without a human: produce, check,
correct, repeat until green. A **graph** decides which units exist, which run in
parallel, and where results go back. Build both; the loop lives inside a node,
the graph lives between nodes.

## 1. Write the check first

A check is something a program can fail while nobody is watching. In this repo
it is already written — pick it before you start work, not after:

| GREEN (a check) | NOT a check |
| --- | --- |
| `npm run qa:fast` / `npm run validate` exits 0 | "the output looks right" |
| the scoped validator named in CLAUDE.md for the files you touch | "I am confident" |
| `git diff --stat` touches only files in the plan | "no errors were printed" |
| a self-tested gate that reports a non-zero sweep count | another model reviewing the output |

Absence of an error is not evidence. A gate that swept zero files has verified
nothing (this repo's gates already fail on that; do the same in anything you
write). Do not add a review step where a second model agrees with the first.

## 2. Draw the graph before a bulk task

- **Node** = one bounded job, one input, one output. **Edge** = a variable that
  actually crosses. If you cannot name the variable, there is no edge — run the
  two steps in parallel (independent tool calls in one message, or parallel
  agents).
- **Split by blast radius or by independent surface**, never by folder when the
  folders share files. Four workers on the same three files is one opinion
  paid for four times.
- **Workers get their own context.** Do not hand parallel auditors a shared
  window; they converge.
- **Anything with exactly one correct answer is code, not an agent**: merging,
  ranking, de-duplicating, before/after diffs, counting. If you can describe it
  without "judge", "decide", "assess" or "summarize", write a script or use an
  existing validator.

## 3. Return the unit, not the batch

When one unit fails, send back only that unit. Rewriting the passing ones
changes them without improving them and forces a full re-verify.

A return carries five things:

```
UNIT      the file / lesson id / slice
VERDICT   red
REASON    the named check that failed
EVIDENCE  the line, the value, the output (e.g. expected 302, got 200, file:88)
SCOPE     fix this unit only; do not touch other units
```

Keep the SCOPE line. Without it a one-file fix grows into an unreviewed
multi-file diff. **Cap corrections at three per unit.** A unit that fails three
times means the plan that produced it is wrong — stop and re-plan, do not loop
a fourth time. This matches `qa-gate-triage`: a repeating red is a claim to
investigate, not a thing to retry.

## 4. Gate on blast radius, not confidence

Confidence is the one input the model controls, so it is the weakest. Sort by
how hard the mistake is to undo:

1. **Reversible and contained** — a copy fix, a test, one lesson `config.json`
   with its scoped validators. Open lane: proceed on green gates.
2. **Reversible but wide** — shared engine/components, `assets/*` used by many
   pages, generators, injectors, schema additions. Gate on deterministic checks
   (`qa:fast` escalates to the full gate on its own) plus a clean diff scope.
3. **Hard to reverse — CLOSED LANE. Never auto-approve; ask Joel.** Deploy
   (`npm run ship`), anything on `main`, D1 migrations or `wrangler d1 execute`,
   deleting or moving folders, adding/changing a redirect or gate on an
   existing URL, auth files (`validate:auth-contract`), student data, pushes
   and PRs. A closed lane is not a high threshold; no score opens it. A plain
   "deploy" from Joel is the approval for that one deploy, per CLAUDE.md.

Evidence order inside an open lane: deterministic results, then this run's
trajectory, then how often this surface has been rolled back, and your own
assessment last.

## 5. The learning edge: turn a failure into a constraint

A fix that is not recorded will be met again. After a confirmed cause, write it
down where the next planner reads it:

- a product decision → `data/product-decisions.json` (person, date, their words)
- a gate-worthy defect → a mutation-proven check, per the "regression pins vs
  product decisions" rule in CLAUDE.md (never invent a decision as a pin)
- a workflow trap → the relevant skill in `.claude/skills/`

Put it in the brief that shapes how the next task is split, not only in the
worker's instructions.

## 6. Where the human sits

One step: the point of highest consequence and lowest reversibility — the
merge, the deploy, which fixes ship. Not intermediate output, not each step.
Run the loop to green, then hand back the CLAUDE.md "Proof Before Handoff"
block (files changed, commands run, pass/fail, remaining risks).

## Starting a task, in order

1. Name the check (section 1) and run it once to see it can fail.
2. Draw splitter → units → merge → gate → back edge (section 2); parallelize
   edge-free steps.
3. Classify each action into a lane (section 4); stop at the closed lane.
4. Run, returning single failed units with the five-field return (section 3).
5. Record any confirmed cause (section 5), then hand back for approval.
