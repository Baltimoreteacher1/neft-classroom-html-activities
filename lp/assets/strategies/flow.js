// "Find an activity for my class": one definition of the questions, used by the step-by-step page, the whole-map view and
// the printable guide. Fixed rules over the shared catalog: no AI, no ranking by popularity, no guess from a title.
export const START = "grade";
/** id -> {options: [{id, next}]}. "results" and "access" are the only ends. */
export const NODES = {
  grade: { options: ["K", "1", "2-3", "4-5", "6-8"].map((id) => ({ id, next: "do" })).concat([{ id: "access", next: "access" }]) },
  do: { options: ["listen", "read", "discuss", "write", "subject"].map((id) => ({ id, next: id === "subject" ? "subject" : "results" })) },
  subject: { options: ["math", "science", "ela", "social-studies"].map((id) => ({ id, next: "results" })) },
};
export const ENDS = ["results", "access"];
export const GRADE_RANGE = { K: [0, 0], 1: [1, 1], "2-3": [2, 3], "4-5": [4, 5], "6-8": [6, 8] };
export const DOMAIN = { listen: "Listening", read: "Reading", discuss: "Speaking", write: "Writing" };
export const FILTERS = {
  subject: ["math", "science", "ela", "social-studies"],
  support: ["pictures", "frames", "independent"],
  time: ["5", "15"],
  format: ["project", "print"],
};
/** Where a class preparing for ACCESS goes: the site's own practice pages, kept apart from everyday lessons. */
export const ACCESS_LINKS = [
  { id: "practice", u: "/access-practice-lab/students" },
  { id: "guide", u: "/access-guide/" },
  { id: "testDay", u: "/access-guide/test-day/" },
];

const gradeOf = (v) => {
  if (Object.hasOwn(GRADE_RANGE, v)) return v;
  const n = /^k$/i.test(v) ? 0 : Number.parseInt(v, 10);
  return Object.keys(GRADE_RANGE).find((k) => n >= GRADE_RANGE[k][0] && n <= GRADE_RANGE[k][1]) || "";
};
/** The address holds choices only: grade, what students do, and filters. Anything unknown is dropped. */
export function readChoices(search) {
  const q = new URLSearchParams(search);
  const one = (k, list) => (list.includes(q.get(k)) ? q.get(k) : "");
  const raw = q.get("do") || "";
  const doing = Object.keys(DOMAIN).find((k) => DOMAIN[k] === raw) || (NODES.do.options.some((o) => o.id === raw) ? raw : "");
  return {
    grade: q.get("grade") === "access" ? "access" : gradeOf(q.get("grade") || ""),
    do: doing,
    subject: one("subject", FILTERS.subject),
    support: one("support", FILTERS.support),
    time: one("time", FILTERS.time),
    format: one("format", FILTERS.format),
    lesson: /^[A-Za-z0-9-]{1,80}\.[A-Za-z0-9-]{1,80}$/.test(q.get("lesson") || "") ? q.get("lesson") : "",
  };
}
export const writeChoices = (c) => {
  const q = new URLSearchParams(Object.entries(c).filter(([, v]) => v));
  return q.size ? `?${q}` : "";
};
/** The question a set of choices has reached. */
export function nodeFor(c) {
  if (!c.grade) return "grade";
  if (c.grade === "access") return "access";
  if (!c.do) return "do";
  if (c.do === "subject" && !c.subject) return "subject";
  return "results";
}
/** Take back the last answer. */
export function stepBack(c) {
  const at = nodeFor(c);
  if (at === "results" && c.do === "subject") return { ...c, subject: "" };
  if (at === "results" || at === "subject") return { ...c, do: "" };
  return { ...c, grade: "", do: "" };
}

const overlaps = (g, [lo, hi]) => g && g[0] <= hi && g[1] >= lo;
const TESTS = {
  do: (r, v) => v === "subject" || r.dom.includes(DOMAIN[v]),
  subject: (r, v) => r.subj === v,
  support: (r, v) => r.pl === v,
  time: (r, v) => r.min != null && r.min <= Number(v),
  format: (r, v) => r.fmt.includes(v),
};
const KIND = { art: 1, set: 3, unit: 2, lab: 1 };
/** Exact matches: every choice the teacher made is stated in the activity's own record. */
export function matches(catalog, c) {
  const range = GRADE_RANGE[c.grade];
  if (!range) return [];
  const on = Object.keys(TESTS).filter((k) => c[k]);
  const width = (r) => Math.abs(r.g[0] - range[0]) + Math.abs(r.g[1] - range[1]);
  return catalog
    .filter((r) => overlaps(r.g, range) && on.every((k) => TESTS[k](r, c[k])))
    .sort((a, b) => width(a) - width(b) || KIND[b.k] - KIND[a.k] || a.id.localeCompare(b.id));
}
/** What a record does not say about the choices a teacher could still make. */
export const unlabelled = (r) => [!r.subj && "subject", !r.dom.length && "do", !r.pl && "support", r.min == null && "time"].filter(Boolean);
/** With nothing to show: what to drop, and how many activities that opens. One choice if one is enough, otherwise
 * the fewest in order of what matters least (how it is used, time, support, subject). Best first. */
export function relax(catalog, c) {
  const can = ["format", "time", "support", "subject"].filter((k) => c[k] && !(k === "subject" && c.do === "subject"));
  const without = (keys) => matches(catalog, { ...c, ...Object.fromEntries(keys.map((k) => [k, ""])) }).length;
  const one = can.map((k) => ({ drop: [k], n: without([k]) })).filter((x) => x.n).sort((a, b) => b.n - a.n);
  if (one.length) return one;
  for (let i = 2; i <= can.length; i++) {
    const drop = can.slice(0, i);
    const n = without(drop);
    if (n) return [{ drop, n }];
  }
  return [];
}
/** Every path from the first question to an end: what the map view draws and the tests walk. */
export function paths() {
  const out = [];
  const walk = (node, c) => {
    if (ENDS.includes(node)) return out.push({ end: node, choices: c });
    for (const o of NODES[node].options) walk(o.next, { ...c, [node]: o.id });
  };
  walk(START, {});
  return out;
}
