// The week plan: /strategies/week/#plan=<id>. Plan, teach, share, note what happened, carry it into the next week.
import { setQuery } from "../../../../shared/assign-receipt/set.js";
import { copyText, download, encodeShare } from "../../lib.js";
import { el } from "../lesson/dom.js";
import { button, field, select } from "../lesson/ui-kit.js";
import { compile } from "../lesson/schema.js";
import { canShare } from "../lesson/edit.js";
import { contentLang, fail, L, loadIndex, mount, t, today } from "../ui.js";
import { addDays, copyWeek, createPlan, currentPlan, editPlan, lastPlan, planById, teachingWeek } from "../week-model.js";
import { SUPPORTS } from "../workspace-store.js";
import { loadCatalog, ws } from "../ws.js";
import { nextMove, OUTCOMES } from "../week-model.js";

const T = (k, p) => t(`ss.week.${k}`, p);
const root = mount("week");
const page = document.querySelector(".ss-wrap")?.dataset.page || "week";
let rows = new Map();
let message = "";
let undo = null;
const say = (m) => { message = m; };

/** What a plan item is called and where it opens. A removed activity keeps its place and says so. */
function about(i) {
  if (i.kind === "lesson") {
    const l = ws.state.lessons.find((x) => x.id === i.ref);
    return l ? { title: l.title.en, href: `/strategies/lesson/#edit=${l.id}&view=teach`, lesson: l, newer: i.rev && l.rev !== i.rev } : null;
  }
  if (i.kind === "pack") return rows.has(`pack:${i.ref}`) ? { title: rows.get(`pack:${i.ref}`).t, href: `/strategies/packs/${i.ref}/${i.session ? `#${i.session}` : ""}`, share: `/practice/packs/${i.ref}/` } : null;
  if (i.kind === "draft") {
    const d = ws.state.drafts.find((x) => x.id === i.ref);
    return d ? { title: L(d.title), href: `/strategies/curriculum/#draft=${d.id}` } : null;
  }
  const r = rows.get(i.ref) || rows.get(`strategy:${i.ref}`);
  return r ? { title: r.t, es: r.es, href: r.u, share: r.u, lab: r.k === "lab" && r.g[0] >= 3 ? r.id.slice(4) : "", min: r.min } : null;
}
/** First visit: show the five-day layout a plan will use, with the two ways to begin. */
function emptyWeek(draw) {
  const monday = (() => { const d = new Date(`${today()}T12:00:00`); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; })();
  const fmt = new Intl.DateTimeFormat(contentLang(), { weekday: "long" });
  const days = Array.from({ length: 5 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return el("li", { class: "week-empty-day" }, el("strong", { text: fmt.format(d) }), el("span", { class: "week-empty-slot", "aria-hidden": "true" })); });
  return el("section", { class: "week-empty" }, el("h2", { text: T("none") }), el("p", { text: T("noneHelp") }), el("ol", { class: "week-empty-days find-plain" }, days),
    el("div", { class: "btn-row" }, button(T("new"), () => { createPlan(ws, { today: today() }); draw(); }, "btn btn-primary"), el("a", { class: "btn", href: "/strategies/find/", text: T("find") })));
}

const dayName = (d, weekOf, long = true) => new Intl.DateTimeFormat(contentLang(), long ? { weekday: "long", month: "short", day: "numeric" } : { weekday: "long" }).format(new Date(`${addDays(weekOf, d)}T12:00:00`));
const weekName = (p) => p.title || T("weekOf", { date: new Intl.DateTimeFormat(contentLang(), { month: "long", day: "numeric" }).format(new Date(`${p.weekOf || today()}T12:00:00`)) });
function change(plan, fn, note = "") {
  const before = structuredClone(plan);
  if (!editPlan(ws, plan.id, fn)) return draw(T("notSaved"));
  undo = before;
  say(note);
  draw();
}
const review = (i) => ws.state.reviews.find((r) => r.item === i.id);
function setReview(plan, i, outcome, n = "") {
  ws.update((s) => {
    s.reviews = s.reviews.filter((r) => r.item !== i.id);
    if (outcome) s.reviews.push({ id: `r-${i.id}`, item: i.id, plan: plan.id, outcome, n: String(n).slice(0, 3), at: today() });
  });
  change(plan, (p) => { const x = p.items.find((y) => y.id === i.id); if (x) x.done = Boolean(outcome) || x.done; });
}

async function share(plan, i, a, out) {
  let url = "";
  let code = false;
  if (a.lesson) {
    if (!canShare(a.lesson)) return out.replaceChildren(el("a", { href: `/strategies/lesson/#edit=${a.lesson.id}&view=share`, text: T("checkFirst") }));
    url = `${location.origin}/practice/lesson/#l=${await encodeShare(compile(a.lesson))}`;
    code = true;
  } else if (a.lab) {
    url = `${location.origin}/access-practice-lab/set?${setQuery({ ids: [a.lab] })}`;
    code = true;
  } else url = new URL(a.share || a.href, location.origin).href;
  const ok = await copyText(url);
  out.textContent = ok ? T(code ? "linkCode" : "linkPlain") : url;
}

function itemView(plan, i) {
  const a = about(i);
  const title = a?.title || T("missing");
  const out = el("span", { role: "status" });
  const r = review(i);
  const move = nextMove(r);
  const at = plan.items.filter((x) => x.day === i.day);
  const pos = at.indexOf(i);
  const shift = (step) => change(plan, (p) => {
    const me = p.items.findIndex((x) => x.id === i.id);
    const other = p.items.findIndex((x) => x.id === at[pos + step]?.id);
    if (other >= 0) [p.items[me], p.items[other]] = [p.items[other], p.items[me]];
  });
  const edit = (fn) => change(plan, (p) => { const x = p.items.find((y) => y.id === i.id); if (x) fn(x); });
  return el("li", { class: "week-item", "data-done": i.done ? "" : null },
    el("h4", { lang: a ? "en" : null }, a ? el("a", { href: a.href, text: title }) : title),
    a?.newer ? el("p", { class: "muted", text: T("newer") }) : null,
    i.note ? el("p", { class: "week-note", text: i.note }) : null,
    el("p", { class: "muted", text: [T(`support.${i.support}`), a?.min ? T("min", { n: a.min }) : ""].filter(Boolean).join(", ") }),
    el("div", { class: "btn-row no-print" }, a ? button(T("share"), () => share(plan, i, a, out).catch(() => { out.textContent = T("failed"); }), "btn ghost", { "aria-label": `${T("share")}: ${title}` }) : el("a", { class: "btn ghost", href: "/strategies/find/", text: T("replace") }), out),
    el("details", { class: "no-print" }, el("summary", { text: T("change") }),
      select(T("day"), [0, 1, 2, 3, 4].map((d) => [String(d), dayName(d, plan.weekOf, false)]), String(i.day), (v) => edit((x) => { x.day = Number(v); })),
      select(T("support"), SUPPORTS.map((s) => [s, T(`support.${s}`)]), i.support, (v) => edit((x) => { x.support = v; })),
      field(T("note"), i.note, (v) => edit((x) => { x.note = v; }), { rows: 2, max: 400, help: T("noteHelp") }),
      el("div", { class: "btn-row" }, button(T("up"), () => shift(-1), "btn ghost", { disabled: pos === 0 }), button(T("down"), () => shift(1), "btn ghost", { disabled: pos === at.length - 1 }), button(T("remove"), () => change(plan, (p) => { p.items = p.items.filter((x) => x.id !== i.id); }, T("removed"))))),
    el("details", { class: "no-print", open: Boolean(r) }, el("summary", { text: T("how") }), select(T("outcome"), [["", T("notYet")], ...OUTCOMES.map((o) => [o, T(`out.${o}`)])], r?.outcome || "", (v) => setReview(plan, i, v, r?.n)), r ? field(T("sample"), r.n, (v) => setReview(plan, i, r.outcome, v), { type: "number", min: 1, help: T("sampleHelp") }) : null, move ? el("p", { class: "note" }, el("strong", { text: T(`move.${move}`) }), " ", T(`moveWhy.${move}`)) : null));
}

function planView(plan) {
  const next = addDays(plan.weekOf, 7);
  const lab = plan.items.map((i) => about(i)?.lab).filter(Boolean).slice(0, 12);
  const out = el("span", { role: "status" });
  const reviewed = plan.items.filter(review);
  const again = reviewed.filter((i) => ["reteach", "practice"].includes(nextMove(review(i))));
  return [el("div", { class: "week-head" }, el("h2", { tabindex: "-1", text: weekName(plan) }), el("p", {}, plan.from ? el("a", { href: `/strategies/curriculum/#map=${plan.from.curriculumId}.${plan.from.lessonIds[0] || ""}`, text: T("fromMap") }) : null)),
    el("div", { class: "btn-row no-print" }, el("a", { class: "btn btn-primary", href: "/strategies/find/", text: T("find") }), el("a", { class: "btn", href: "/strategies/lesson/", text: T("create") }), button(T("print"), () => window.print()), el("a", { class: "btn ghost", href: "/strategies/downloads/", text: T("packet") })),
    plan.items.length ? null : el("p", { class: "note", text: T("empty") }),
    el("ol", { class: "week-days" }, [0, 1, 2, 3, 4].map((d) => { const mine = plan.items.filter((i) => i.day === d); return el("li", { class: "week-day", "data-today": addDays(plan.weekOf, d) === today() ? "" : null }, el("h3", { text: dayName(d, plan.weekOf) }), mine.length ? el("ol", { class: "find-plain" }, mine.map((i) => itemView(plan, i))) : el("p", { class: "muted", text: T("free") })); })),
    el("section", { class: "no-print", "aria-labelledby": "wk-next" }, el("h2", { id: "wk-next", text: T("nextTitle") }), el("p", { text: reviewed.length ? T("reviewed", { n: reviewed.length, of: plan.items.length }) : T("reviewHelp") }), el("div", { class: "btn-row" }, button(T("copy"), () => { const id = copyWeek(ws, plan.id, next); say(T("copied")); location.hash = `#plan=${id}`; }, "btn"), again.length ? button(T("carry", { n: again.length }), () => {
      const id = ws.state.plans.find((p) => p.weekOf === next)?.id || createPlan(ws, { today: next, weekOf: next });
      const easier = { independent: "frames", frames: "pictures", pictures: "pictures" };
      editPlan(ws, id, (p) => { again.forEach((i, n) => p.items.push({ ...i, id: `${i.id}-${Date.now().toString(36)}`.slice(-60), day: n % 5, done: false, support: easier[i.support] })); });
      say(T("carried"));
      location.hash = `#plan=${id}`;
    }, "btn") : null)),
    el("details", { class: "no-print" }, el("summary", { text: T("settings") }), field(T("name"), plan.title, (v) => change(plan, (p) => { p.title = v; }), { max: 80 }), field(T("start"), plan.weekOf, (v) => /^\d{4}-\d\d-\d\d$/.test(v) && change(plan, (p) => { p.weekOf = teachingWeek(v); }), { type: "date" }), field(T("planNote"), plan.note, (v) => change(plan, (p) => { p.note = v; }), { rows: 3, max: 1000, help: T("noteHelp") }),
      lab.length > 1 ? button(T("setLink", { n: lab.length }), async () => { const u = `${location.origin}/access-practice-lab/set?${setQuery({ ids: [...new Set(lab)] })}`; out.textContent = (await copyText(u)) ? T("linkCode") : u; }) : null, out)];
}

function files() {
  const out = el("div", { role: "status" });
  const input = el("input", { type: "file", id: "wk-file", accept: ".json,application/json", on: { change: async () => {
    const f = input.files[0];
    if (!f) return;
    const p = ws.previewImport(await f.text());
    if (!p.ok) { out.textContent = T("badFile"); return; }
    out.replaceChildren(el("p", { text: T("filePreview", { add: p.counts.add, same: p.counts.same, conflict: p.counts.conflict }) }), button(T("fileAdd"), () => { ws.applyImport(p); say(T("fileDone")); draw(); }, "btn"));
  } } });
  const others = ws.state.plans;
  const sure = el("div");
  return el("details", { class: "no-print week-files" }, el("summary", { text: T("files") }), el("p", { text: T("filesHelp") }), el("p", {}, el("a", { href: "/strategies/account/", text: T("account") })), others.length ? el("ul", { class: "find-plain" }, others.map((p) => el("li", {}, el("a", { href: `#plan=${p.id}`, text: weekName(p) }), el("span", { class: "muted", text: ` ${T("items", { n: p.items.length })}` })))) : null,
    el("div", { class: "btn-row" }, button(T("export"), () => download("my-teaching-plans.json", JSON.stringify(ws.exportFile(), null, 1), "application/json"))), el("div", { class: "field" }, el("label", { for: "wk-file", text: T("import") }), input), out,
    button(T("clear"), () => { const yes = button(T("clearYes"), () => { ws.clear(); say(T("cleared")); location.hash = ""; draw(); }, "btn"); sure.replaceChildren(el("div", { class: "note amber", role: "alert" }, el("p", { text: T("clearAsk") }), el("div", { class: "btn-row" }, button(T("keep"), () => sure.replaceChildren()), yes))); sure.querySelector("button").focus(); }), sure);
}

/** /strategies/start/: today first, then one place to find or create something. */
function startView() {
  const plan = currentPlan(ws, today());
  const last = lastPlan(ws);
  const d = (new Date(`${today()}T12:00:00`).getDay() + 6) % 7;
  const mine = plan && d < 5 && addDays(plan.weekOf, d) === today() ? plan.items.filter((i) => i.day === d) : [];
  const lessons = ws.state.lessons.filter((l) => l.scenes).toSorted((a, b) => String(b.updated).localeCompare(String(a.updated))).slice(0, 3);
  const door = (href, k) => el("li", {}, el("a", { href }, el("strong", { text: T(`door.${k}`) }), el("span", { text: T(`door.${k}.d`) })));
  return [el("ul", { class: "find-plain week-doors" }, door("/strategies/lesson/", "create"), door("/strategies/find/", "find"), door(last ? `/strategies/week/#plan=${last.id}` : "/strategies/week/", last ? "continue" : "plan")),
    mine.length ? el("section", {}, el("h2", { text: T("today") }), el("ul", { class: "find-plain" }, mine.map((i) => { const a = about(i); return el("li", { class: "week-item" }, el("h3", { lang: "en" }, a ? el("a", { href: a.href, text: a.title }) : T("missing"))); }))) : null,
    lessons.length ? el("section", {}, el("h2", { text: T("recent") }), el("ul", { class: "find-plain" }, lessons.map((l) => el("li", {}, el("a", { href: `/strategies/lesson/#edit=${l.id}`, lang: "en", text: l.title.en }))))) : null,
    el("section", {}, el("h2", { text: T("tryTitle") }), el("p", { text: T("tryHelp") }), el("p", { class: "btn-row" }, el("a", { class: "btn", href: "/practice/lesson/same-taste/", text: T("trySample") }), el("a", { class: "btn ghost", href: "/strategies/class/?demo=1", text: T("tryClass") }))),
    el("section", {}, el("h2", { text: T("alsoTitle") }), el("ul", { class: "find-plain" }, [["/strategies/curriculum/", "map"], ...([...rows.keys()].some((k) => k.startsWith("pack:")) ? [["/strategies/packs/", "packs"]] : []), ["/strategies/", "studio"], ["/access-teacher/", "hub"]].map(([u, k]) => el("li", {}, el("a", { href: u, text: T(`also.${k}`) })))))];
}
function draw(error = "") {
  const id = new URLSearchParams(location.hash.slice(1)).get("plan");
  let body;
  if (page === "start") body = startView();
  else {
    const plan = (id && planById(ws, id)) || currentPlan(ws, today()) || lastPlan(ws);
    if (id && !planById(ws, id) && !message) say(T("gone"));
    body = plan ? planView(plan) : [emptyWeek(draw)];
  }
  const restore = undo;
  root.replaceChildren(el("div", { class: "week" }, el("div", { role: "status" }, error || message ? el("p", { class: "note" }, error || message, " ", restore && !error ? button(T("undo"), () => { editPlan(ws, restore.id, (p) => { Object.assign(p, restore); }); undo = null; say(T("undone")); draw(); }) : null) : null), ...body.filter(Boolean), page === "start" ? null : files()));
  message = "";
}
async function load() {
  // Names come from three small files. One missing file leaves its items marked as unavailable, not the page broken.
  const [cat, strat, packs] = await Promise.allSettled([loadCatalog(), loadIndex(), fetch("/lp/assets/strategies/packs.json").then((r) => (r.ok ? r.json() : []))]);
  for (const r of cat.value || []) rows.set(r.id, r);
  for (const r of strat.value || []) rows.set(`strategy:${r.slug}`, { id: r.slug, k: "strategy", t: r.title?.en || r.t?.en || r.slug, u: `/strategies/${r.slug}/`, g: [0, 0] });
  for (const r of packs.value || []) rows.set(`pack:${r.id}`, { t: L(r.t || r.title), id: r.id });
}
root.removeAttribute("aria-live");
load().then(() => {
  draw();
  addEventListener("hashchange", () => { draw(); root.querySelector(".week-head h2")?.focus(); });
  document.addEventListener("lp:lang", () => draw());
}).catch((e) => fail(root, e));
