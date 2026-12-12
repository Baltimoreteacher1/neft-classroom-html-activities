// Progress monitoring for the MSTAR lab.
//
// One short record per observation: what the student did, on which demand, in which subject, and whether it was
// an observation, a formative check or an independent transfer attempt. Three levels only, so a teacher can
// record it in a minute. Scores here are classroom judgements against the plan's criteria; they are never
// combined with WIDA scores and never turned into a forecast.
export const PROGRESS_VERSION = "2026-12-12.1";

export const OBSERVATION_KINDS = Object.freeze([
  { id: "observation", label: "Observation", help: "What you saw in class today." },
  { id: "formative", label: "Formative check", help: "The plan's short task, with the supports in place." },
  { id: "transfer", label: "Independent transfer", help: "A similar task, unaided. This is the one that counts as independent." },
]);

export const SCORES = Object.freeze([
  { value: 1, label: "Beginning", help: "Needs the model or a direct prompt." },
  { value: 2, label: "Developing", help: "Does it with the support." },
  { value: 3, label: "Independent", help: "Does it without the support." },
]);

export function newObservationId() {
  return `obs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Validate a teacher's entry. Returns { ok, problems, record }. */
export function validateObservation(input, { today = new Date().toISOString().slice(0, 10) } = {}) {
  const problems = [];
  if (!input?.studentId) problems.push("Choose a student.");
  if (!OBSERVATION_KINDS.some((k) => k.id === input?.kind)) problems.push("Choose the kind of evidence.");
  if (input?.score != null && !SCORES.some((s) => s.value === Number(input.score)))
    problems.push("Score must be 1, 2 or 3.");
  const date = String(input?.date || today);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) problems.push("Date must be YYYY-MM-DD.");
  else if (date > today) problems.push("The date is in the future.");
  const note = String(input?.note || "").trim().slice(0, 400);
  return {
    ok: problems.length === 0,
    problems,
    record: {
      id: input?.id || newObservationId(),
      studentId: input?.studentId || null,
      subject: input?.subject || null,
      demandId: input?.demandId || null,
      kind: input?.kind || null,
      score: input?.score != null ? Number(input.score) : null,
      date,
      note,
      createdAt: new Date().toISOString(),
    },
  };
}

export const addObservation = (store, record) => ({ ...store, [record.studentId]: [...(store[record.studentId] || []), record] });

export const observationsFor = (store, studentId) => (store?.[studentId] || []).slice();

/** Everything the progress panel needs, without any claim about cause. */
export function progressSummary(observations = []) {
  const sorted = [...observations].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const transfers = sorted.filter((o) => o.kind === "transfer");
  const last = sorted.at(-1) || null;
  return {
    n: sorted.length,
    transfers: transfers.length,
    last,
    lastTransfer: transfers.at(-1) || null,
    needsMoreEvidence: sorted.length < 2,
    statement:
      sorted.length === 0
        ? "No classroom evidence recorded yet. Record one observation after the first lesson."
        : transfers.length === 0
          ? "No independent transfer attempt yet. The plan's own check does not count as independence."
          : `Latest independent transfer: ${transfers.at(-1).score}/3 on ${transfers.at(-1).date}.`,
  };
}

/** Fading decision, kept advisory: the teacher decides. */
export function fadeAdvice(plan, observations = []) {
  const transfers = observations.filter((o) => o.kind === "transfer" && o.score != null);
  const strong = transfers.filter((o) => o.score === 3);
  if (!transfers.length)
    return { status: "keep", text: "Keep the supports. No independent attempt has been recorded yet." };
  if (strong.length >= 2)
    return {
      status: "fade",
      text: "Two independent attempts at 3/3. The plan's fade criterion looks met; remove one support and check again next week.",
    };
  if (strong.length === 1)
    return { status: "adjust", text: "One independent attempt at 3/3. Keep the content task and remove only the sentence frame." };
  return { status: "keep", text: "Independent attempts are still supported. Keep the supports and teach the language function again." };
}
