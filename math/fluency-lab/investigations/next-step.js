// The honest next step. A suggestion rests ONLY on what an investigation actually measured:
//   · a closed response (the explanation the learner chose, after any revision),
//   · validated independent work (the new problem, answered with no hint on the first try),
// never on how often someone came back to a topic or tapped a "What if?" chip (those only order the choices).
// Pure: callers pass in the stable skill ids they already trust (the tutor's prerequisites and the curriculum path).

/** @returns {"ready"|"practice"|"foundation"|"reason-ok"|"reason-look"|"none"} */
export function evidenceKind(attempt) {
  const t = attempt?.transfer;
  if (t?.answered) {
    if (t.correct) return t.independent ? "ready" : "practice";
    return "foundation";
  }
  if (attempt?.reason?.final) return attempt.reason.correct ? "reason-ok" : "reason-look";
  return "none";
}

/**
 * @param {object} attempt the evidence record of one attempt
 * @param {{ self: {grade:number,id:string}, prerequisite?: {grade:number,id:string}|null, nextOnPath?: {grade:number,id:string}|null, otherSetting?: boolean, prefersSetting?: boolean }} ctx
 * @returns {{ kind: string, because: string, primary: object, alternate: object|null }}
 *   `because` is a copy key (copy.js) naming the evidence; actions are { type, skill?, stage? } the screen turns into links.
 */
export function nextStep(attempt, ctx) {
  const kind = evidenceKind(attempt);
  const practice = { type: "practice", skill: ctx.self, stage: "practice" };
  const learn = { type: "learn", skill: ctx.self, stage: "see" };
  const resume = { type: "resume" };
  const setting = ctx.otherSetting ? { type: "setting" } : null;
  // A learner who keeps choosing "What if the setting changes?" is offered it first among equals (a preference only).
  const order = (primary, alternate) => (ctx.prefersSetting && setting && alternate && primary.type === "practice" ? { primary: setting, alternate: primary } : { primary, alternate });
  switch (kind) {
    case "ready": {
      const go = ctx.nextOnPath ? { type: "skill", skill: ctx.nextOnPath, stage: "see" } : practice;
      return { kind, because: "nsReady", ...order(go, go === practice ? setting : practice) };
    }
    case "practice":
      return { kind, because: "nsPractice", ...order(practice, setting) };
    case "foundation":
      return ctx.prerequisite
        ? { kind, because: "nsFoundation", primary: { type: "skill", skill: ctx.prerequisite, stage: "see", review: true }, alternate: learn }
        : { kind, because: "nsFoundation", primary: learn, alternate: practice };
    case "reason-ok":
      return { kind, because: "nsReasonOk", ...order(practice, resume) };
    case "reason-look":
      return { kind, because: "nsReasonLook", primary: resume, alternate: learn };
    default:
      return { kind: "none", because: "nsNone", primary: resume, alternate: practice };
  }
}
