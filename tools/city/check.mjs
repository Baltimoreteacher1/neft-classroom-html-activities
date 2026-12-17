// The rules of CITY-CONTENT.md as pure functions, shared by the gate and its self-test.
import {
  allPanels,
  DISTRICTS,
  EPISODES,
  epId,
  holds,
  judgeLine,
  judgeTask,
  KLUS,
  LINE_MODES,
  PER_SEASON,
  PER_WEEK,
  plain,
  TASK_TYPES,
  weekOf,
} from "../../access-practice-lab/src/bridge-city/model.js";
import {
  CAST,
  PLACES,
  POSES,
  PROPS,
  TIMES,
} from "../../access-practice-lab/src/bridge-city/names.js";

const LIMIT = {
  "k-1": { panel: 12, source: 16 },
  "2-3": { panel: 22, source: 40 },
  "4-5": { panel: 35, source: 70 },
  "6-8": { panel: 45, source: 110 },
};
const MODES = {
  "k-1": ["choose", "build", "speak"],
  "2-3": ["build", "write", "speak", "choose"],
  "4-5": ["write", "speak"],
  "6-8": ["write", "speak"],
};
const KLU_OF = { Narrate: "narrate", Inform: "inform", Explain: "explain", Argue: "argue" };
const count = (s) => String(s).split(/\s+/).filter(Boolean).length;
const isPair = (p) =>
  Array.isArray(p) && p.length === 2 && p.every((s) => typeof s === "string" && s.trim());
const digits = (s) => (String(s).match(/\d+/g) || []).sort().join(",");
// A short word that is English and almost never Spanish: one in a Spanish string means an untranslated line.
const ENGLISH = /\b(the|and|with|they|what|because|this|that|from|have|is|are)\b/i;
const BANNED =
  /\b(WIDA|ACCESS score|level \d|streaks?|perfect|\d+ points|leaderboard|hurry|quick!)\b/i;

/** Every rule for one episode. Returns a list of problems. */
export function checkEpisode(ep, { road = null, standalone = false } = {}) {
  const bad = [];
  const say = (m) => bad.push(m);
  const pair = (p, where, { quote = false } = {}) => {
    if (!isPair(p)) return say(`${where}: needs ["English", "Español"]`);
    if (digits(p[0]) !== digits(p[1]))
      say(`${where}: the numbers differ between English and Spanish`);
    if (!quote && p[0] === p[1] && count(p[0]) > 2)
      say(`${where}: the Spanish is the same as the English`);
    if (!quote && count(p[1]) > 4 && (p[1].match(new RegExp(ENGLISH, "gi")) || []).length >= 2)
      say(`${where}: the Spanish looks untranslated`);
    const ratio = p[1].length / p[0].length;
    if (p[0].length > 30 && (ratio < 0.55 || ratio > 2.1))
      say(`${where}: one language is much longer than the other`);
    for (const s of p)
      if (BANNED.test(s)) say(`${where}: wording the Path never uses: "${s.match(BANNED)[0]}"`);
  };
  const lim = LIMIT[ep.band];
  if (!lim) return [`unknown band ${ep.band}`];
  const n = (ep.season - 1) * PER_SEASON + ep.n;
  // A standalone episode (a festival or a "remember me?" story) sits outside the 60-episode Path, so it has no Path id or week.
  if (!standalone && ep.id !== epId(n))
    say(`id ${ep.id} does not match season ${ep.season}, n ${ep.n}`);
  if (!standalone && ep.week !== weekOf(n)) say(`week ${ep.week} should be ${weekOf(n)}`);
  pair(ep.title, "title");
  pair(ep.sum, "sum");
  if (!KLUS.includes(ep.klu)) say(`klu "${ep.klu}"`);
  if (!DISTRICTS[ep.domain]) say(`domain "${ep.domain}"`);
  const wk = road?.weeks?.find((w) => w.n === ep.week);
  if (road) {
    if (!wk) say(`Road week ${ep.week} does not exist`);
    else {
      if (!wk.activities.includes(ep.activity))
        say(`activity "${ep.activity}" is not in Road week ${ep.week}`);
      if (KLU_OF[wk.taskType] && KLU_OF[wk.taskType] !== ep.klu)
        say(`klu "${ep.klu}" but Road week ${ep.week} is ${wk.taskType}`);
    }
  }

  // panels
  for (const [part, lo, hi] of [
    ["open", 3, 4],
    ["strong", 1, 2],
    ["weak", 1, 2],
    ["end", 1, 2],
  ])
    if (!Array.isArray(ep[part]) || ep[part].length < lo || ep[part].length > hi)
      say(`${part}: ${lo}–${hi} panels`);
  if (bad.some((b) => / panels$/.test(b))) return bad;
  allPanels(ep).forEach((p, i) => {
    const at = `panel ${i + 1} (${p.part})`;
    if (!PLACES.includes(p.at)) say(`${at}: place "${p.at}"`);
    if (!TIMES.includes(p.time || "day")) say(`${at}: time "${p.time}"`);
    if (!Array.isArray(p.cast) || p.cast.length < 1 || p.cast.length > 3)
      say(`${at}: 1–3 characters`);
    for (const [who, pose] of p.cast || [])
      if (!CAST.includes(who) || !POSES.includes(pose)) say(`${at}: ${who}/${pose}`);
    if (new Set((p.cast || []).map((c) => c[0])).size !== (p.cast || []).length)
      say(`${at}: the same character twice`);
    if ((p.props || []).length > 3) say(`${at}: at most 3 props`);
    for (const x of p.props || []) if (!PROPS.includes(x)) say(`${at}: prop "${x}"`);
    pair(p.alt, `${at} alt`);
    pair(p.t, `${at} text`);
    let total = count(p.t?.[0]);
    if (p.say) {
      if (p.say.length !== 3 || !p.cast.some((c) => c[0] === p.say[0]))
        say(`${at}: the speaker must be in the cast`);
      pair([p.say[1], p.say[2]], `${at} speech`);
      total += count(p.say[1]);
    }
    if (total > lim.panel * (p.say ? 1.6 : 1.15))
      say(`${at}: ${total} words is too long for ${ep.band}`);
  });
  if (JSON.stringify(ep.strong) === JSON.stringify(ep.weak))
    say("strong and weak panels are the same");

  // the closed task, judged by the page's own judge
  const t = ep.task || {};
  if (!TASK_TYPES.includes(t.type)) return [...bad, `task type "${t.type}"`];
  pair(t.ask, "task ask");
  pair(t.hint, "task hint", { quote: true });
  if (t.clip) pair([t.clip[1], t.clip[2]], "clip");
  if (t.clip && !CAST.includes(t.clip[0])) say("clip: unknown speaker");
  if (t.text) pair(t.text, "task text");
  if (ep.domain === "Listening" && !t.clip) say("a Listening episode needs a clip");
  if (ep.domain === "Reading" && !t.text && t.type !== "evidence")
    say("a Reading episode needs a text");
  const source = count(t.clip?.[1] || t.text?.[0] || "");
  if (source > lim.source * 1.2)
    say(`the clip or text has ${source} words, too long for ${ep.band}`);
  let answers = [];
  if (t.type === "choose") {
    if (t.options?.length < (ep.band === "k-1" ? 2 : 3) || t.options?.length > 4)
      say("choose: 3 options");
    if (t.options.filter((o) => o.ok).length !== 1) say("choose: exactly one right option");
    for (const o of t.options) {
      pair(o.t, `option ${o.id}`);
      if (o.pic && !PROPS.includes(o.pic)) say(`option ${o.id}: picture "${o.pic}"`);
      if (!o.ok) pair(o.hint, `hint for option ${o.id}`, { quote: true });
      if (judgeTask(t, o.id).ok !== Boolean(o.ok)) say(`option ${o.id}: judged wrongly`);
    }
    answers = t.options.filter((o) => o.ok).map((o) => o.t[0]);
  } else if (t.type === "order") {
    if (t.items?.length < 3 || t.items?.length > 5) say("order: 3–4 items");
    for (const it of t.items) pair(it.t, `item ${it.id}`);
    if (
      !judgeTask(
        t,
        t.items.map((i) => i.id),
      ).ok
    )
      say("order: the right order is not accepted");
  } else if (t.type === "sort") {
    if (t.bins?.length !== 2 || t.items?.length < 4 || t.items?.length > 6)
      say("sort: 2 bins, 4–6 items");
    for (const x of [...t.bins, ...t.items]) pair(x.t, `sort ${x.id}`);
    for (const b of t.bins)
      if (!t.items.some((i) => i.bin === b.id)) say(`sort: bin ${b.id} is empty`);
    if (!judgeTask(t, Object.fromEntries(t.items.map((i) => [i.id, i.bin]))).ok)
      say("sort: the right answer is not accepted");
  } else if (t.type === "evidence") {
    if (t.sentences?.length < 3 || t.sentences?.length > 6) say("evidence: 3–5 sentences");
    if (!t.ok?.length || t.ok.length >= t.sentences.length || t.ok.some((i) => !t.sentences[i]))
      say("evidence: ok must name some of the sentences");
    answers = t.ok.map((i) => t.sentences[i]).filter(Boolean);
  } else if (t.type === "fix") {
    if (
      !t.tokens?.[t.at] ||
      !t.choices?.includes(t.to) ||
      t.tokens[t.at] === t.to ||
      t.choices.length !== 3
    )
      say("fix: at, to and 3 choices");
    if (!judgeTask(t, { at: t.at, to: t.to }).ok) say("fix: the right answer is not accepted");
  }
  const ids = (t.options || t.items || []).map((o) => o.id);
  if (new Set(ids).size !== ids.length) say("task: two choices share an id");

  // the learner's line: every branch must be reachable through the page's own judge
  const l = ep.line || {};
  if (!LINE_MODES.includes(l.mode) || !MODES[ep.band].includes(l.mode))
    return [...bad, `line mode "${l.mode}" is not used in ${ep.band}`];
  pair(l.ask, "line ask");
  pair(l.hint, "line hint", { quote: true });
  const reach = (q, ok) => ok || say(`line: the ${q} branch cannot be reached with the sample`);
  let strong = [];
  if (l.mode === "choose") {
    if (l.options?.length !== 3) say("line choose: 3 options");
    for (const o of l.options) {
      pair(o.t, `line option ${o.id}`);
      if (o.q !== "strong") pair(o.hint, `hint for line option ${o.id}`, { quote: true });
    }
    for (const q of ["strong", "weak"])
      reach(
        q,
        l.options.some((o) => o.q === q && judgeLine(l, o.id).path === q),
      );
    strong = l.options.filter((o) => o.q === "strong").map((o) => o.t[0]);
  } else if (l.mode === "build") {
    if (l.tiles?.length < 3 || l.tiles?.length > 9) say("build: 3–8 tiles");
    for (const q of ["strong", "weak"]) {
      reach(q, l[q]?.length && judgeLine(l, l[q][0]).path === q);
      for (const s of l[q] || []) {
        const left = l.tiles.map(plain);
        for (const w of plain(s).split(" ")) {
          const i = left.findIndex((x) => x === w || x.split(" ").includes(w));
          if (i < 0) {
            say(`build: "${s}" cannot be made from the tiles`);
            break;
          }
          const rest = left[i]
            .split(" ")
            .filter((x) => x !== w)
            .join(" ");
          if (rest) left[i] = rest;
          else left.splice(i, 1);
        }
      }
    }
    strong = l.strong || [];
  } else {
    if (!(l.need?.length >= 2 && l.need.length <= 3)) say("line: 2–3 needs");
    for (const x of l.need || []) {
      pair(x.label, `need ${x.id}`);
      if (!x.any?.length) say(`need ${x.id}: empty`);
    }
    if (!(l.bank?.length >= 3 && l.bank.length <= 6)) say("line: a bank of 3–6 words");
    if (!/___/.test(l.frame || "")) say("line: the frame needs ___");
    if (!Number.isInteger(l.min) || l.min < 3) say("line: min");
    const s = l.mode === "speak" ? { ...l, mode: "write" } : l;
    for (const q of ["strong", "weak"]) reach(q, judgeLine(s, l.samples?.[q]).path === q);
    if (
      judgeLine(s, "").path !== "hint" ||
      judgeLine(s, "I like pizza and games").path === "strong"
    )
      say("line: an empty or unrelated answer is accepted");
    if (judgeLine(s, l.frame.replace(/___/g, "")).path === "strong")
      say("line: the empty frame counts as an answer");
    strong = [l.samples?.strong].filter(Boolean);
  }

  // nothing gives the answer away
  const shown = [
    ...ep.open.flatMap((p) => p.alt),
    ...ep.title,
    ...t.ask,
    ...t.hint,
    ...(t.options || []).flatMap((o) => o.hint || []),
  ].map(plain);
  for (const a of answers)
    if (count(a) > 1 && shown.some((s) => holds(s, a)))
      say(`the answer "${a}" is given away in the alt text, the title, the question or a hint`);
  const lineShown = [
    ...ep.open.flatMap((p) => [...p.alt, p.t[0], p.say?.[1] || ""]),
    ...l.ask,
    ...l.hint,
    l.frame || "",
  ].map(plain);
  for (const a of strong)
    if (count(a) > 1 && lineShown.some((s) => holds(s, a)))
      say(`the strong line "${a}" is given away`);

  // words, home, item
  if (ep.words?.length !== 3) say("3 words");
  const text = [
    ...allPanels(ep).flatMap((p) => [p.t[0], p.say?.[1] || ""]),
    t.clip?.[1],
    t.text?.[0],
    ...(t.sentences || []),
    (t.tokens || []).join(" "),
    ...(t.options || []).map((o) => o.t[0]),
    ...(t.items || []).map((o) => o.t[0]),
  ].join(" ");
  for (const w of ep.words || []) {
    pair(w.def, `word ${w.w}`);
    if (!w.es || !w.ex || !holds(w.ex, `${w.w.slice(0, Math.max(3, w.w.length - 1))}*`))
      say(`word ${w.w}: needs es and an example that uses it`);
    if (w.pic && !PROPS.includes(w.pic)) say(`word ${w.w}: picture "${w.pic}"`);
    if (!holds(text, `${w.w.slice(0, Math.max(3, w.w.length - 1))}*`))
      say(`word ${w.w} is not in the episode`);
    if (holds(plain(w.def?.[0]), w.w)) say(`word ${w.w}: the meaning uses the word itself`);
  }
  pair(ep.home?.q, "home question");
  if (!/___/.test(ep.home?.frame || "")) say("home frame needs ___");
  if (!PROPS.includes(ep.item)) say(`item "${ep.item}"`);
  return bad;
}

/** Rules across one band. `full` demands all 60. */
export function checkBand(band, eps, { full = true } = {}) {
  const bad = [];
  if (full && eps.length !== EPISODES) bad.push(`${band}: ${eps.length} of ${EPISODES} episodes`);
  const by = (k) => Map.groupBy(eps, k);
  for (const [w, list] of by((e) => e.week)) {
    if (list.length < PER_WEEK) continue;
    if (new Set(list.map((e) => e.domain)).size < 3)
      bad.push(`${band} week ${w}: fewer than 3 domains`);
    if (new Set(list.map((e) => e.task.type)).size < 2)
      bad.push(`${band} week ${w}: only one kind of task`);
    const right = list
      .filter((e) => e.task.type === "choose")
      .map((e) => e.task.options.findIndex((o) => o.ok));
    if (right.length > 2 && new Set(right).size === 1)
      bad.push(`${band} week ${w}: the right option is always in the same place`);
  }
  for (const [s, list] of by((e) => e.season)) {
    const seen = new Map();
    for (const e of list)
      for (const w of e.words) {
        const k = plain(w.w);
        if (seen.has(k))
          bad.push(`${band} season ${s}: the word "${w.w}" is in ${seen.get(k)} and ${e.id}`);
        seen.set(k, e.id);
      }
  }
  const titles = new Map();
  for (const e of eps) {
    const k = plain(e.title[0]);
    if (titles.has(k)) bad.push(`${band}: ${titles.get(k)} and ${e.id} have the same title`);
    titles.set(k, e.id);
  }
  return bad;
}
