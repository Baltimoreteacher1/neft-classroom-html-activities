// Mission summaries: the teacher's "what this device saw" (observations kept apart from possible reasons), the family
// prompt, and the downloadable copy of the student's work. Reads the record through mission-model.js; stores nothing.
import { evidenceReport } from "./mission-model.js";

const CODE_TEXT = {
  "where-not-when": "chose a where detail for a when question",
  "stated-detail": "chose something the message already made clear",
  "off-question": "chose a detail that answers a different question",
  "surface-link": "matched a related word (shoes) instead of the cause (gravel)",
};
const QUALITY = {
  strong: "a specific question",
  vague: "a vague question",
  off: "an off-target question",
  unknown: "a question",
};
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** Say only what happened: right first, right later, or not yet right. */
const firstTry = (v, tries, ok) =>
  v === null ? "not tried" : v ? "right on the first try" : ok ? `right on try ${tries}` : `not right yet after ${plural(tries, "try", "tries")}`;

/** Teacher-facing lines in plain English. `observed` are facts from this device; `possible` are reasons to check. */
export function teacherLines(r, content) {
  const e = evidenceReport(r, content);
  const mate = content.teammates[r.teammate];
  const observed = [];
  observed.push(
    e.complete
      ? `Finished the mission${mate ? ` for ${mate.name}` : ""}.`
      : `Not finished. Stopped at the step "${content.steps.find((s) => s.id === e.abandonedAt)?.label.en || e.abandonedAt}".`,
  );
  e.listen.forEach((l, i) => {
    if (!l.tries) return;
    const ok = l.firstTry || l.afterFeedback;
    let line = `Listening question ${i + 1}: ${firstTry(l.firstTry, l.tries, ok)}`;
    if (l.codes.length)
      line += `; first ${l.codes.length === 1 ? "miss" : "misses"}: ${l.codes.map((c) => CODE_TEXT[c] || c).join("; ")}`;
    if (l.pointer) line += "; the line pointer opened after two misses";
    observed.push(`${line}.`);
  });
  if (e.ask.tried.length)
    observed.push(
      `Question to Ms. Rivera: first chose ${QUALITY[e.ask.tried[0]]}${e.ask.revised ? `, then revised to a specific question after seeing the reply` : ""}.`,
    );
  if (e.read.tries)
    observed.push(
      `Evidence: ${e.read.firstTry ? "complete on the first check" : e.read.ok ? `complete after ${plural(e.read.tries, "check", "checks")}` : `not complete yet after ${plural(e.read.tries, "check", "checks")}`}${e.read.incomplete ? "; a check was missing a needed detail" : ""}${e.read.offTopic ? "; a check included a detail that does not answer the question" : ""}${e.read.selectAll ? "; one check selected every sentence" : ""}.`,
    );
  if (e.decide.tries)
    observed.push(
      `Plan: ${e.decide.ok ? (e.decide.conflicts ? `${plural(e.decide.conflicts, "choice", "choices")} the evidence did not support, then a supported plan` : "a supported plan on the first choice") : `the current choice is not supported by the evidence (${plural(e.decide.conflicts, "unsupported choice", "unsupported choices")} so far)`}.`,
    );
  if (r.draft.trim()) {
    const s = e.writing.signals;
    observed.push(
      `Written recommendation (${s.words} words, writing help chosen: ${e.writing.supportsSeen.join(", ") || "none"}${e.writing.supportsSeen.length ? "" : e.writing.support && e.writing.support !== "own" ? ` (sentence help was shown at the start: ${e.writing.support})` : ""}): ${s.recommends ? "states a recommendation" : "no recommendation wording found"}; ${s.evidence.length ? `uses evidence words (${s.evidence.join(", ")})` : "no evidence words found"}; ${s.reason ? "has a reason word" : "no reason word"}.`,
    );
  }
  if (r.talk.checks.some(Boolean) || r.talk.said)
    observed.push(
      `Explanation: ${r.talk.mode === "say" ? "said aloud (self-reported; nothing recorded)" : "typed"}; self-checks ticked by the student: ${r.talk.checks.filter(Boolean).length} of 3 (self-report, not verified).`,
    );
  observed.push(`Supports opened: ${e.supportsUsed.length ? e.supportsUsed.join(", ") : "none"}.`);
  if (e.transfer)
    observed.push(
      e.transfer.done
        ? `New situation (transfer): finished ${e.transfer.help ? "with the sentence starter open" : "without help"}; question ${e.transfer.questionFirst ? "specific on the first try" : "revised"}; evidence ${e.transfer.evidenceFirst ? "right on the first check" : "needed more than one check"}.`
        : e.transfer.attempted
          ? "New situation (transfer): started, not finished."
          : "New situation (transfer): not tried.",
    );
  observed.push(
    `First tries right on scored steps: ${e.firstTryRight} of ${e.firstTryTotal}. Later tries after feedback are practice and are not counted here.`,
  );
  for (const h of e.history)
    observed.push(
      `Earlier run for ${content.teammates[h.teammate]?.name || h.teammate}: ${h.done ? "finished" : "not finished"}; first tries right ${h.right} of ${h.total}.`,
    );
  return { observed, possible: e.recommendations };
}

export function teacherHtml(r, content, esc) {
  const { observed, possible } = teacherLines(r, content);
  return `<h3>Observed on this device</h3><ul>${observed.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
<h3>Possible next steps (to check with the student, not conclusions)</h3>${possible.length ? `<ul>${possible.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "<p>No specific pattern stood out in this run.</p>"}`;
}

/** Plain-text copy of the student's work plus the teacher lines, for "Save my work as a file". */
export function workText(r, content) {
  const mate = content.teammates[r.teammate];
  const q = mate?.questions.find((x) => x.id === r.question);
  const d = mate?.decisions.find((x) => x.id === r.decision);
  const lines = content.notice.lines
    .filter((l) => r.evidence.includes(l.id))
    .map((l) => `  - ${l.text}`);
  const { observed, possible } = teacherLines(r, content);
  return [
    `${content.title.en} (The Language Page, practice: not a score, grade or WIDA level)`,
    `Saved: ${new Date().toLocaleString()}`,
    "",
    `Teammate helped: ${mate?.name || "-"}`,
    `Question asked: ${q?.text || "-"}`,
    "Evidence used:",
    ...(lines.length ? lines : ["  -"]),
    `Explanation prepared: ${r.talk.mode === "say" ? "said aloud (not recorded)" : r.talk.text || "-"}`,
    `Plan chosen: ${d?.text || "-"}`,
    "My recommendation:",
    r.draft || "-",
    ...(r.transfer.done ? ["", "New situation, my sentence for Malia:", r.transfer.text] : []),
    "",
    "For the teacher: observed on this device",
    ...observed.map((x) => `  - ${x}`),
    "Possible next steps (to check, not conclusions)",
    ...(possible.length ? possible.map((x) => `  - ${x}`) : ["  - none stood out"]),
  ].join("\n");
}
