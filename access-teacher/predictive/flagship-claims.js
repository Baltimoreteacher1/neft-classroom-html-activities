// Claim Check model: "Can I say this?" Scores a statement about growth against the evidence behind it and
// returns Strong, Careful wording or Do not say, with an honest sentence to use. Pure and deterministic.
// It judges evidence strength for DESCRIBING the class. It never supports a causal claim and never uses levels.
import { mean, sd } from "../../access-practice-lab/src/predict/stats.js";
import { radar, wilson } from "./flagship-change.js";
import { finite, tCdf, tQuantile } from "./stat-core.js";
import { median } from "./lab-stats.js";
import { DOMAINS } from "./rules.js";

export const KINDS = Object.freeze({
  grew: "Average growth: “{D} grew”",
  most: "Most students grew beyond noise",
  everyone: "Every student grew",
  outgrew: "One group grew more than another",
});
export const VERDICTS = Object.freeze({
  strong: { label: "Strong", short: "You can say it, as a description of this class." },
  careful: { label: "Careful wording", short: "Say it, with the limits in the sentence." },
  stop: { label: "Do not say", short: "The data does not support it as written." },
});
export const BASELINE_SPLIT = "baseline";

const CAUSAL = /\b(because|caused?|due to|thanks to|result of|proves?|proved|works?|worked|effective|effect of|impact of)\b/i;
const EVERY = /\b(all|every|everyone|each|no one|nobody)\b/i;
const MOST = /\b(most|majority|many)\b/i;
const OUTGREW = /\b(outgrew|outgrow|outgrown|grew more than|more growth than|faster than|outperform\w*)\b/i;

/** Read a pasted sentence. Never final: the teacher confirms the reading before the check runs. */
export function parseClaim(text = "") {
  const t = String(text);
  const domain = DOMAINS.find((d) => new RegExp(`\\b${d}\\b`, "i").test(t)) || null;
  const kind = OUTGREW.test(t) ? "outgrew" : EVERY.test(t) ? "everyone" : MOST.test(t) ? "most" : "grew";
  return { kind, domain, causal: CAUSAL.test(t), thisYear: /\b(this year|last year|since last|past year)\b/i.test(t) };
}

/** Student t paired/one-sample interval for the mean at confidence 1 - alpha. */
export function meanInterval(xs, alpha = 0.05) {
  const n = xs.length;
  if (n < 2) return null;
  const m = mean(xs);
  const se = sd(xs) / Math.sqrt(n);
  const q = tQuantile(1 - alpha / 2, n - 1);
  return { n, mean: m, se, lo: m - q * se, hi: m + q * se, p: 2 * (1 - tCdf(Math.abs(m / se), n - 1)) };
}

/** Welch interval for mean(a) - mean(b). */
export function welch(a, b, alpha = 0.05) {
  if (a.length < 2 || b.length < 2) return null;
  const [va, vb] = [sd(a) ** 2 / a.length, sd(b) ** 2 / b.length];
  const se = Math.sqrt(va + vb);
  const df = (va + vb) ** 2 / (va ** 2 / (a.length - 1) + vb ** 2 / (b.length - 1));
  const d = mean(a) - mean(b);
  const q = tQuantile(1 - alpha / 2, df);
  return { diff: d, se, df, lo: d - q * se, hi: d + q * se, p: 2 * (1 - tCdf(Math.abs(d / se), df)), nA: a.length, nB: b.length };
}

const gate = (id, name, status, detail) => ({ id, name, status, detail });
const rank = { pass: 0, watch: 1, stop: 2 };
const pts = (x) => `${Math.abs(Math.round(x))} point${Math.round(Math.abs(x)) === 1 ? "" : "s"}`;
const signed = (x) => `${x < 0 ? "−" : "+"}${Math.abs(Math.round(x))}`;

function dataGates({ usable, total, excluded, tooFew = 10, minimum = 5 }) {
  const n = usable.length;
  const cover = total ? n / total : 0;
  return [
    gate("n", "Enough students", n < minimum ? "stop" : n < tooFew ? "watch" : "pass",
      `${n} students have a usable comparison.${n < tooFew ? ` Under ${tooFew} students, one student can move the result.` : ""}`),
    gate("missing", "Missing scores", cover < 0.5 ? "stop" : cover < 0.8 ? "watch" : "pass",
      `${n} of ${total} students are included (${Math.round(cover * 100)}%). ${total - n ? "The rest have too few scores or none that compare." : "No one is left out."}`),
    gate("compare", "Same scale and test", excluded.length ? "watch" : "pass",
      excluded.length
        ? `${excluded.length} result${excluded.length === 1 ? " is" : "s are"} not compared because a score sits on a different scale, test or form. They are left out, not guessed.`
        : "Every included change compares scores from the same scale era and test."),
  ];
}

function sentenceFor(kind, verdict, ctx) {
  const { D, n, total, span, interval, up, tested, share, diff, A, B, offScale } = ctx;
  const when = span === "last" ? "between the last two administrations" : "from each student's first comparable score to the latest";
  const left = total - n ? ` ${total - n} student${total - n === 1 ? " is" : "s are"} left out because their scores do not compare or are missing.` : "";
  const off = offScale ? ` For ${offScale} student${offScale === 1 ? "" : "s"}, a newer score on a different scale was not used.` : "";
  const noCause = " This describes the group. It does not show what caused the change.";
  if (verdict === "stop") {
    if (kind === "outgrew") return `We can't say ${A} grew more than ${B} in ${D}. The gap is ${diff ? `${signed(diff.diff)} points, and the range ${signed(diff.lo)} to ${signed(diff.hi)} includes no difference` : "not measurable with these scores"}.`;
    if (kind === "everyone") return `We can't say every student grew in ${D}. ${up} of ${tested} changes were larger than measurement error.`;
    if (kind === "most") return `We can't say most students grew in ${D} yet. ${up} of ${tested} changes were larger than measurement error, and with ${tested} students that share could be as low as ${Math.round((share?.lo ?? 0) * 100)}%.`;
    return `We can't say ${D} grew for this group. The average change was ${interval ? signed(interval.mean) : "unknown"} points${interval ? `, and the range ${signed(interval.lo)} to ${signed(interval.hi)} includes no change` : ""}.`;
  }
  const hedge = verdict === "careful" ? " Treat this as a pattern to keep watching, not a settled result." : "";
  if (kind === "outgrew") return `${A} gained ${pts(diff.diff)} ${diff.diff > 0 ? "more" : "less"} than ${B} in ${D} (range ${signed(diff.lo)} to ${signed(diff.hi)}), based on ${diff.nA} and ${diff.nB} students.${left}${off}${hedge}${noCause}`;
  if (kind === "everyone") return `Every one of ${tested} students with a comparable score grew beyond measurement error in ${D} ${when}.${left}${off}${hedge}${noCause}`;
  if (kind === "most") return `${up} of ${tested} students (${Math.round(share.p * 100)}%, range ${Math.round(share.lo * 100)}% to ${Math.round(share.hi * 100)}%) grew beyond measurement error in ${D} ${when}.${left}${off}${hedge}${noCause}`;
  return `Across ${n} students, average ${D} scale scores rose ${pts(interval.mean)} ${when} (95% range ${signed(interval.lo)} to ${signed(interval.hi)}).${left}${off}${hedge}${noCause}`;
}

/**
 * Check one claim. `claim`: { kind, domain, span, looked (domains scanned before picking this one, default 1),
 * causal, groupA:{name, ids}, groupB:{name, ids} }. `students` are the workspace students.
 */
export function checkClaim(students, claim) {
  const { kind, domain: D, span = "span", looked = 1, causal = false } = claim;
  const alpha = 0.05 / Math.max(1, looked);
  const r = radar(students, { span, domains: DOMAINS });
  const cells = r.rows.map((row) => ({ id: row.id, c: row.cells[D] }));
  const usable = cells.filter((x) => finite(x.c.change));
  const excluded = cells.filter((x) => x.c.note || (x.c.status === "unavailable" && /scale|different|reset/i.test(x.c.reason || "")));
  const tested = usable.filter((x) => x.c.status !== "untested");
  const up = tested.filter((x) => x.c.status === "up").length;
  const down = tested.filter((x) => x.c.status === "down").length;
  const share = wilson(up, tested.length);
  const gates = dataGates({ usable, total: students.length, excluded });
  const ctx = { offScale: excluded.length, D, n: usable.length, total: students.length, span, tested: tested.length, up, share };
  let interval = null;

  if (kind === "outgrew") {
    const pick = (g) => usable.filter((x) => g.ids.includes(x.id)).map((x) => x.c.change);
    const [a, b] = [pick(claim.groupA), pick(claim.groupB)];
    const diff = welch(a, b, alpha);
    const small = Math.min(a.length, b.length);
    gates[0] = gate("n", "Enough students in each group", small < 3 ? "stop" : small < 8 ? "watch" : "pass",
      `${claim.groupA.name}: ${a.length} students. ${claim.groupB.name}: ${b.length} students. Small groups swing with one student.`);
    const ok = diff && diff.lo > 0;
    gates.push(gate("noise", "Gap larger than chance", ok ? "pass" : "stop",
      diff ? `Average change differs by ${signed(diff.diff)} points; range ${signed(diff.lo)} to ${signed(diff.hi)}${looked > 1 ? ` (adjusted for ${looked} looks)` : ""}.` : "Each group needs at least 2 students to compare."));
    if (claim.groupSplit === BASELINE_SPLIT)
      gates.push(gate("rtm", "Starting-score split", "watch", "The groups were split by starting score. Students who start lower tend to gain more partly by chance (regression to the mean), so a gap here is weak evidence."));
    Object.assign(ctx, { diff, A: claim.groupA.name, B: claim.groupB.name });
    interval = diff;
  } else {
    interval = meanInterval(usable.map((x) => x.c.change), alpha);
    if (kind === "grew")
      gates.push(gate("noise", "Average change larger than chance", interval && interval.lo > 0 ? "pass" : "stop",
        interval ? `Average change ${signed(interval.mean)} points; range ${signed(interval.lo)} to ${signed(interval.hi)}${looked > 1 ? ` (adjusted for ${looked} looks)` : ""}.` : "Not enough comparable pairs to estimate an average."));
    const sem = tested.length < usable.length;
    gates.push(gate("measure", "Individual changes beyond measurement error",
      !tested.length ? "stop" : kind === "everyone" ? (up === tested.length ? "pass" : "stop") : kind === "most" ? (share.lo > 0.5 ? "pass" : "stop") : share.p >= 0.5 ? "pass" : "watch",
      `${up} of ${tested.length} students grew beyond measurement error; ${down} fell beyond it.${sem ? " Some changes cannot be tested because the SEM was not reported." : ""}`));
    ctx.interval = interval;
  }
  gates.push(gate("multi", "Looking at several domains", looked <= 1 ? "pass" : "watch",
    looked <= 1 ? "One domain, chosen before looking. No adjustment needed."
      : `You looked at ${looked} domains and chose this one. With ${looked} looks, about ${(100 * (1 - 0.95 ** looked)).toFixed(0)}% of the time at least one shows a gap by chance. Ranges above are widened to match.`));
  gates.push(gate("cause", "Wording about cause", causal ? "stop" : "pass",
    causal ? "The statement says or implies a cause (program, because, thanks to). Scores alone cannot show cause. Describe the change and keep the cause out." : "The statement describes change and does not claim a cause."));

  const worst = gates.reduce((w, g) => Math.max(w, rank[g.status]), 0);
  const verdict = worst === 2 ? "stop" : worst === 1 ? "careful" : "strong";
  const sentenceVerdict = verdict === "stop" && causal && gates.filter((g) => g.status === "stop").length === 1 ? "careful" : verdict;
  const fixable = verdict === "stop" && sentenceVerdict === "careful";
  const sentence = (() => {
    try {
      const need = kind === "outgrew" ? ctx.diff : kind === "grew" ? ctx.interval : tested.length ? share : null;
      return need ? sentenceFor(kind, fixable ? "careful" : sentenceVerdict, ctx) : `There are no comparable ${D} scores to describe.`;
    } catch {
      return "";
    }
  })();
  const medianChange = median(usable.map((x) => x.c.change));
  return { verdict, verdictLabel: VERDICTS[verdict].label, gates, sentence, causalFixed: fixable, alpha, n: usable.length, up, down, tested: tested.length, interval, share, medianChange };
}

/** Candidate groups for "outgrew": saved groups plus a split by starting score. */
export function groupChoices(students, savedGroups = {}, domain = "Writing", span = "span") {
  const choices = Object.entries(savedGroups)
    .filter(([, g]) => Array.isArray(g?.members) && g.members.length)
    .map(([id, g]) => ({ id, name: g.name || id, ids: g.members }));
  const r = radar(students, { span, domains: [domain] });
  const usable = r.rows.filter((row) => finite(row.cells[domain].from));
  if (usable.length >= 4) {
    const cut = median(usable.map((row) => row.cells[domain].from));
    choices.push(
      { id: `${BASELINE_SPLIT}-low`, name: "Lower starting score", ids: usable.filter((x) => x.cells[domain].from < cut).map((x) => x.id), split: BASELINE_SPLIT },
      { id: `${BASELINE_SPLIT}-high`, name: "Higher starting score", ids: usable.filter((x) => x.cells[domain].from >= cut).map((x) => x.id), split: BASELINE_SPLIT },
    );
  }
  return choices;
}
