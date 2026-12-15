// Find an activity for my class: /strategies/find/. Questions one at a time, or the whole map at once. Both read flow.js.
import { contentLang, fail, L, mount, today, t } from "../ui.js";
import { loadCatalog, ws } from "../ws.js";
import { el } from "../lesson/dom.js";
import { ACCESS_LINKS, FILTERS, GRADE_RANGE, matches, NODES, nodeFor, paths, readChoices, relax, stepBack, unlabelled, writeChoices } from "../flow.js";
import { addActivityToWeek } from "../week-model.js";
import { value } from "../curriculum/facts.js";

const T = (k, p) => t(`ss.find.${k}`, p);
const root = mount("find");
const SHOW = 6;
let catalog;
let shown = SHOW;
let first = true;
const isMap = () => location.hash === "#all";
const name = (r) => L({ en: r.t, es: r.es });
const g = (n) => (n === 0 ? "K" : String(n));
const gradeText = (x) => (x[0] === x[1] ? T("gradeN", { n: g(x[0]) }) : T("gradesN", { n: `${g(x[0])}–${g(x[1])}` }));
const button = (label, click, cls = "btn ghost", attrs = {}) => el("button", { type: "button", class: cls, text: label, on: { click }, ...attrs });

function go(next) {
  shown = SHOW;
  history.pushState(null, "", location.pathname + writeChoices(next));
  draw(true);
}
/** The lesson a teacher came from, read from this device only. The address holds its id, never its text. */
function fromLesson(c) {
  if (!c.lesson) return null;
  const [cid, lid] = c.lesson.split(".");
  const lesson = ws.state.curricula.find((x) => x.id === cid)?.units.flatMap((u) => u.lessons).find((l) => l.id === lid);
  return lesson ? { lesson, title: value(lesson, "title"), back: `/strategies/curriculum/#map=${c.lesson}` } : null;
}

function activity(r, c) {
  const why = [T("why.grade", { g: gradeText(r.g) }), c.do && c.do !== "subject" ? T(`why.${c.do}`) : "", r.subj ? T(`opt.${r.subj}`) : "", r.pl ? T(`opt.${r.pl}`) : "", r.min ? T("minutes", { n: r.min }) : ""].filter(Boolean);
  const gaps = unlabelled(r).filter((k) => c[k] || k === "subject");
  const status = el("span", { role: "status" });
  const add = button(T("add"), () => {
    const from = c.lesson ? { curriculumId: c.lesson.split(".")[0], lessonIds: [c.lesson.split(".")[1]] } : undefined;
    const plan = addActivityToWeek(ws, r.id, { today: today(), support: r.pl || "frames", from });
    status.replaceChildren(plan ? el("a", { href: `/strategies/week/#plan=${plan}`, text: T("added") }) : T("notAdded"));
  }, "btn ghost", { "aria-label": `${T("add")}: ${r.t}` });
  return el("li", {}, el("h3", { lang: "en" }, r.t), el("p", { text: why.join(", ") }), gaps.length ? el("p", { class: "muted", text: T("notLabelled", { what: gaps.map((k) => T(`q.${k}`)).join(", ") }) }) : null,
    el("p", { class: "btn-row" }, el("a", { class: "btn", href: r.u, text: T("open"), "aria-label": `${T("open")}: ${r.t}` }), el("a", { class: "btn ghost", href: `/strategies/lesson/#new=activity:${r.id}`, text: T("build"), "aria-label": `${T("build")}: ${r.t}` }), add, status));
}
function results(c) {
  const all = matches(catalog, c);
  const filters = el("fieldset", { class: "find-filters" }, el("legend", { text: T("narrow") }), Object.entries(FILTERS).filter(([k]) => !(k === "subject" && c.do === "subject")).map(([k, opts]) => {
    const s = el("select", { id: `find-${k}`, on: { change: () => go({ ...c, [k]: s.value }) } }, el("option", { value: "", text: T("any") }), opts.map((o) => el("option", { value: o, text: T(`opt.${o}`) })));
    s.value = c[k];
    return el("div", { class: "field" }, el("label", { for: `find-${k}`, text: T(`q.${k}`) }), s);
  }));
  const make = el("p", {}, el("a", { class: "btn ghost", href: c.lesson ? `/strategies/lesson/#new=map:${c.lesson}` : "/strategies/lesson/", text: T("make") }));
  if (!all.length) {
    const ways = relax(catalog, c);
    return [el("h2", { tabindex: "-1", "data-focus": "", text: T("none") }), filters, ways.length ? el("ul", { class: "find-plain" }, ways.map((w) => el("li", {}, button(T("relax", { what: w.drop.map((k) => T(`q.${k}`)).join(", "), n: w.n }), () => go({ ...c, ...Object.fromEntries(w.drop.map((k) => [k, ""])) }))))) : el("p", { text: T("noneAtAll") }), el("p", { text: T("makeHelp") }), make];
  }
  return [el("h2", { tabindex: "-1", "data-focus": "", text: T("result", { n: all.length }) }), el("p", { text: T("resultHelp") }), filters, el("ul", { class: "find-plain find-results" }, all.slice(0, shown).map((r) => activity(r, c))), all.length > shown ? button(T("more", { n: all.length - shown }), () => {
    const at = shown;
    shown += 12;
    draw(false);
    root.querySelectorAll(".find-results h3")[at]?.parentElement.querySelector("a")?.focus();
  }, "btn") : null, make];
}
const access = () => [el("h2", { tabindex: "-1", "data-focus": "", text: T("accessTitle") }), el("p", { text: T("accessHelp") }), el("ul", { class: "find-plain" }, ACCESS_LINKS.map((l) => el("li", {}, el("a", { href: l.u, text: T(`access.${l.id}`) }))))];

function steps(c) {
  const at = nodeFor(c);
  const came = fromLesson(c);
  const trail = ["grade", "do", "subject"].filter((k) => c[k] && !(k === "subject" && c.do !== "subject"));
  const top = el("div", { class: "find-trail" }, came ? el("p", {}, T("forLesson", { title: came.title }), " ", el("a", { href: came.back, text: T("backToMap") })) : null,
    trail.length ? el("ol", {}, trail.map((k) => el("li", {}, button(T(`opt.${c[k]}`), () => go(k === "grade" ? { ...c, grade: "", do: "" } : k === "do" ? { ...c, do: "" } : { ...c, subject: "" }), "find-crumb", { "aria-label": T("change", { what: T(`opt.${c[k]}`) }) })))) : null,
    trail.length ? el("p", { class: "btn-row" }, button(T("back"), () => go(stepBack(c))), button(T("over"), () => go(c.lesson ? { lesson: c.lesson } : {}))) : null);
  if (at === "results") return [top, ...results(c)];
  if (at === "access") return [top, ...access()];
  return [top, el("h2", { tabindex: "-1", "data-focus": "", text: T(`ask.${at}`) }), el("ul", { class: "find-plain find-options" }, NODES[at].options.map((o) => el("li", {}, button(T(`opt.${o.id}`), () => go({ ...c, [at]: o.id }), "find-option"))))];
}
/** Every answer at once: grades down the side, what students do across the top, and how many activities each one opens. */
function map(c) {
  const grades = NODES.grade.options.map((o) => o.id).filter((id) => GRADE_RANGE[id]);
  const cols = [...new Map(paths().filter((p) => p.end === "results").map((p) => [p.choices.subject || p.choices.do, p.choices])).entries()];
  const cell = (grade, choice) => {
    const full = { ...choice, grade };
    const n = matches(catalog, full).length;
    return el("td", {}, el("a", { href: location.pathname + writeChoices({ ...full, lesson: c.lesson }), "data-n": n ? null : "0", "aria-label": T("cell", { n, grade: T(`opt.${grade}`), what: T(`opt.${choice.subject || choice.do}`) }) }, String(n)));
  };
  return [el("h2", { tabindex: "-1", "data-focus": "", text: T("mapTitle") }), el("p", { text: T("mapHelp") }), el("div", { class: "table-wrap", tabindex: "0", role: "region", "aria-label": T("mapTitle") }, el("table", { class: "find-map" }, el("thead", {}, el("tr", {}, el("th", { scope: "col", text: T("q.grade") }), cols.map(([k]) => el("th", { scope: "col", text: T(`opt.${k}`) })))), el("tbody", {}, grades.map((x) => el("tr", {}, el("th", { scope: "row", text: T(`opt.${x}`) }), cols.map(([, ch]) => cell(x, ch))))))), el("p", {}, el("a", { href: `${location.pathname}?grade=access`, text: T("opt.access") })),
    el("div", { class: "btn-row" }, button(T("print"), () => window.print(), "btn"))];
}
function draw(focus) {
  const c = readChoices(location.search);
  const view = isMap();
  const tabs = el("nav", { class: "find-views no-print", "aria-label": T("views") }, el("a", { href: location.pathname + location.search, "aria-current": view ? null : "page", text: T("stepView"), on: { click: (e) => { e.preventDefault(); history.pushState(null, "", location.pathname + location.search); draw(true); } } }), el("a", { href: "#all", "aria-current": view ? "page" : null, text: T("mapView") }));
  root.replaceChildren(el("div", { class: "find", lang: contentLang() }, tabs, ...(view ? map(c) : steps(c)).filter(Boolean)));
  if (focus && !first) root.querySelector("[data-focus]")?.focus();
  first = false;
}
root.removeAttribute("aria-live");
loadCatalog().then((rows) => {
  catalog = rows;
  draw(false);
  first = false;
  addEventListener("popstate", () => draw(true));
  document.addEventListener("lp:lang", () => draw(false));
}).catch((e) => fail(root, e));
