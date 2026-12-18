export const kinds = [
  "order",
  "number",
  "mix",
  "plot",
  "choice",
  "point",
  "balance",
  "graph",
  "listen",
  "write",
];
const words = (t) =>
  t
    .trim()
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) || [];
export function correct(step, value) {
  if (step.kind === "write") {
    const list = words(value);
    let i = -1;
    return (
      words(step.answer).every((w) => (i = list.indexOf(w, i + 1)) >= 0) &&
      list.length > words(step.answer).length
    );
  }
  return value.trim() === step.answer.trim();
}
export function validate(g) {
  const str = (x) => typeof x === "string" && x.trim() && x.length <= 500;
  const pair = (a) => Array.isArray(a) && a.length === 2 && a.every(str) && a[0] !== a[1];
  if (
    !g ||
    !["Math", "Language"].includes(g.site) ||
    !["Orchard", "Lagoon", "Ridge"].includes(g.scene) ||
    !["K", "1", "2", "3", "4", "5", "6", "7", "8"].includes(g.grade) ||
    !Number.isInteger(g.reward) ||
    g.reward < 1 ||
    g.reward > 9
  )
    return "Check the site, grade, region and reward.";
  if (
    ![
      "unit",
      "lesson",
      "title",
      "objective",
      "object",
      "clue",
      "frame",
      "offline",
      "guide",
      "creation",
    ].every((key) => str(g[key])) ||
    !pair(g.recipe) ||
    !pair(g.routes)
  )
    return "Fill in all details and give each route and material a different name.";
  if (!Array.isArray(g.steps) || g.steps.length < 2 || g.steps.length > 8) return "Use 2 to 8 steps.";
  for (const [i, s] of g.steps.entries()) {
    const error = "Check step " + (i + 1) + ". ";
    if (!s || !kinds.includes(s.kind) || ![s.prompt, s.parts, s.answer, s.hint, s.repair].every(str))
      return error + "Fill in every field.";
    const p = s.parts.split("|"),
      a = s.answer.split(" ").map(Number);
    const valid = (n, min, max) =>
      a.length === n &&
      a.every((v) => Number.isInteger(v) && v >= min && v <= max) &&
      a.join(" ") === s.answer;
    if (!p.every((x) => str(x) && x === x.trim()) || p.length > 16)
      return error + "Use up to 16 labels without extra spaces.";
    if (s.kind === "choice" && (!p.includes(s.answer) || p.length < 2))
      return error + "Match one of the choices.";
    if (["order", "listen"].includes(s.kind)) {
      const options = [...p];
      let rest = s.answer + " ";
      while (options.length) {
        const ix = options.findIndex((x) => rest.startsWith(x + " "));
        if (ix < 0) return error + "Use each piece once in the answer.";
        rest = rest.slice(options.splice(ix, 1)[0].length + 1);
      }
      if (rest || p.length < 2) return error + "Use each piece once.";
    }
    if (["mix", "plot"].includes(s.kind) && (!pair(p) || !valid(2, s.kind === "plot" ? 1 : 0, 9)))
      return error + "Set two counts up to 9.";
    if ((s.kind === "point" && !valid(2, -3, 3)) || (s.kind === "graph" && !valid(2, 0, 6)))
      return error + "Check the coordinate range.";
    if (["number", "balance"].includes(s.kind) && !valid(1, 0, 99))
      return error + "Use a whole number from 0 to 99.";
    if (
      s.kind === "balance" &&
      (p.length !== 2 || !p.every((v) => /^\d{1,3}$/.test(v)) || +p[0] + a[0] !== +p[1])
    )
      return error + "The mass and offset must add up to the total.";
    if (s.kind === "write" && !words(s.answer).length) return error + "Enter key words.";
  }
  return "";
}
export const fresh = () => ({
  v: 1,
  records: {},
  lots: {},
  bought: [],
  active: [],
  x: 5,
  y: 4,
  goal: "",
  calm: false,
  limit: 0,
});
export const record = () => ({
  stage: "offer",
  step: 0,
  route: 0,
  bag: [],
  tries: [],
  help: [],
  draft: "",
  note: "",
  done: false,
});
export function restore(raw, games) {
  try {
    const d = JSON.parse(raw),
      int = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
    if (
      ![d.records, d.lots].every((x) => x && typeof x === "object" && !Array.isArray(x)) ||
      typeof d.calm !== "boolean" ||
      d.v !== 1 ||
      !int(d.limit, 60) ||
      !int(d.x, 10) ||
      !int(d.y, 8) ||
      typeof d.goal !== "string" ||
      !Array.isArray(d.bought) ||
      !Array.isArray(d.active) ||
      d.active.length > 3 ||
      !d.active.every((i) => int(i, games.length - 1))
    )
      return fresh();
    for (const [id, r] of Object.entries(d.records)) {
      const g = games[id];
      if (["craft", "place"].includes(r.stage) && (r.step < 1 || r.step >= g.steps.length))
        return fresh();
      if (r.stage === "craft" && (!Array.isArray(r.bag) || !g.recipe.every((m) => r.bag.includes(m))))
        return fresh();
      if (r.stage === "end" && (!r.done || r.step !== g.steps.length)) return fresh();
      if (["mix", "plot"].includes(g?.steps[r.step]?.kind) && r.draft && !/^\d \d$/.test(r.draft))
        return fresh();
      if (
        !/^\d+$/.test(id) ||
        !g ||
        !int(r.step, g.steps.length) ||
        !["offer", "scan", "work", "craft", "place", "end"].includes(r.stage) ||
        !int(r.route, 1) ||
        ![r.tries, r.help, r.bag].every(Array.isArray) ||
        !r.bag.every((m) => g.recipe.includes(m)) ||
        ![r.draft, r.note].every((v) => typeof v === "string" && v.length <= 2000) ||
        typeof r.done !== "boolean" ||
        (r.stage === "work" && !g.steps[r.step]) ||
        r.tries.some((v) => v !== null && !int(v, 99999)) ||
        r.help.some((v) => v !== null && typeof v !== "boolean")
      )
        return fresh();
    }
    for (const [lot, b] of Object.entries(d.lots))
      if (
        !int(+lot, 2) ||
        !int(b.id, games.length - 1) ||
        !Array.isArray(b.parts) ||
        !b.parts.every((x) => parts.includes(x))
      )
        return fresh();
    if (
      d.bought.some((x) => !["Gold sail", "Red cap"].includes(x)) ||
      new Set(d.bought).size !== d.bought.length ||
      coins(d, games) < 0 ||
      d.active.some((i) => !d.records[i])
    )
      return fresh();
    return d;
  } catch {
    return fresh();
  }
}
export const parts = ["Walls", "Door", "Window", "Roof"];
export const coins = (state, games) =>
  games.reduce((n, g, i) => n + (state.records[i]?.done ? g.reward : 0), 0) - state.bought.length * 2;
export function check(r, g, value) {
  if (r.stage !== "work") return false;
  const i = r.step;
  r.tries[i] = (r.tries[i] || 0) + 1;
  if (!correct(g.steps[i], value)) return false;
  r.draft = "";
  r.step++;
  if (r.step === g.steps.length) {
    r.stage = "end";
    r.done = true;
  } else if (r.step === 1) {
    r.bag = [...g.recipe];
    r.stage = r.route ? "craft" : g.steps.length === 2 ? "craft" : "work";
  }
  if (r.step === g.steps.length - 1 && !r.route) r.stage = "craft";
  return true;
}
export function recommend(d, games) {
  const open = games.map((g, i) => i).filter((i) => !d.records[i]?.done);
  const last = d.active[0];
  if (last !== undefined) return [last, "Continue the mission in your journal."];
  const goal = open.find((i) => games[i].title === d.goal);
  if (goal !== undefined) return [goal, "Your family picked this mission."];
  const prior = games.findIndex(
    (g, i) => d.records[i]?.done && d.records[i].tries.some((n) => n > 1),
  );
  if (prior >= 0 && games[prior].site === "Math") {
    const related = [3, 2, 1, 1, 6, 7, 4, 5][prior];
    if (open.includes(related))
      return [related, "Practice a related skill after a retry in " + games[prior].title + "."];
  }
  const favorite = open.find((i) =>
    games.some((g, j) => d.records[j]?.done && g.scene === games[i].scene),
  );
  if (favorite !== undefined) return [favorite, "You explored this region before."];
  return [
    open[0] ?? 0,
    open.length ? "Start with an open trail." : "All trails complete. Pick a favorite to replay.",
  ];
}
