// Share: a person checks five things, then hands the same approved revision to students, a projector, paper or a family.
// Nothing is uploaded. A link carries the whole student copy after the # sign, which browsers never send to a server.
import { copyText, download, encodeShare, printOnly } from "../../lib.js";
import { contentLang, L } from "../ui.js";
import { ws } from "../ws.js";
import { el, nextId } from "./dom.js";
import { approve, approved, canShare, dropSpanish, needed } from "./edit.js";
import { readCodes, suggest } from "./evidence.js";
import { nextInUnit, reteachLesson } from "./from.js";
import { makeOffline } from "./offline.js";
import { studentPaper, teacherPaper } from "./paper.js";
import { compile, problems } from "./schema.js";
import { button, check, T } from "./ui-kit.js";

const LONG_LINK = 6000;
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "lesson";

/** What a person will look at for each check, so a tick means they saw it. */
function facts(lesson, key) {
  if (key === "facts")
    return lesson.scenes.flatMap((s) => (s.kind === "remix" ? [...s.remix.evidence, ...(s.remix.fresh ? [s.remix.fresh] : [])].map((e) => `${L(s.title)}: ${L(e.source) || L(e.text).slice(0, 60)}`) : s.teacher.source ? [`${L(s.title)}: ${L(s.teacher.source.label)}`] : []));
  if (key === "alignment") return [lesson.goal.en, lesson.language.en].filter(Boolean);
  if (key === "assets") return lesson.scenes.filter((s) => s.kind === "activity" || s.image).map((s) => s.name?.en || s.alt?.en);
  return [];
}

function print(html) {
  const box = el("div", { class: "lsn-print" });
  box.innerHTML = html; // built by paper.js, which escapes every value
  document.body.append(box);
  printOnly(box);
  addEventListener("afterprint", () => box.remove(), { once: true });
}

function evidence(lesson, host) {
  const id = nextId("codes");
  const area = el("textarea", { id, rows: 4, spellcheck: "false", autocapitalize: "characters", "aria-describedby": `${id}-h` });
  const out = el("div", { "aria-live": "polite" });
  const show = () => {
    const seen = readCodes(lesson, area.value);
    const s = suggest(lesson, seen);
    const name = (x) => L(lesson.scenes.find((y) => y.id === x)?.title);
    const kids = [el("p", { text: T("codesRead", { n: seen.used }) })];
    if (seen.bad + seen.other) kids.push(el("p", { class: "note amber", text: T("codesOther", { bad: seen.bad, other: seen.other }) }));
    if (seen.repeats) kids.push(el("p", { class: "note", text: T("codesRepeat", { n: seen.repeats }) }));
    if (seen.used) kids.push(el("div", { class: "table-wrap", tabindex: "0", role: "region", "aria-label": T("evidenceTitle") }, el("table", { class: "lsn-evidence" }, el("thead", {}, el("tr", {}, ["step", "first", "support", "finished", "started", "none"].map((k) => el("th", { scope: "col", text: T(`col.${k}`) })))), el("tbody", {}, seen.rows.map((r) => el("tr", {}, el("th", { scope: "row", text: name(r.id) }), [r.first, r.support, r.finished, r.started, r.none].map((n) => el("td", { text: String(n) }))))))));
    if (s) kids.push(el("div", { class: "note" }, el("p", {}, el("strong", { text: T(`next.${s.do}`) })), el("p", { text: T(`why.${s.do}`, { n: s.n, of: s.of, name: name(s.scene) }) }), el("p", { class: "muted", text: T("yourCall") }), s.do === "reteach" || s.do === "practice" ? button(T("reteach"), () => host.opened(reteachLesson(lesson)), "btn") : null));
    out.replaceChildren(...kids);
  };
  return el("section", { "aria-labelledby": `${id}-t` }, el("h2", { id: `${id}-t`, text: T("evidenceTitle") }), el("p", { id: `${id}-h`, text: T("evidenceHelp") }), el("div", { class: "field" }, el("label", { for: id, text: T("codes") }), area), button(T("readCodes"), show, "btn"), out);
}

/** The next lesson in the same unit, and another way into this idea. */
function onward(lesson, host) {
  const { from } = lesson.teacher;
  const [cid, lid] = from?.kind === "map" ? from.ref.split(".") : [];
  const c = cid && ws.state.curricula.find((x) => x.id === cid);
  const after = c && nextInUnit(c, lid);
  return el("section", { "aria-labelledby": "lsn-onward" }, el("h2", { id: "lsn-onward", text: T("onward") }), el("div", { class: "btn-row" }, after ? el("a", { class: "btn btn-primary", href: `#new=map:${c.id}.${after.id}&like=${lesson.id}`, text: T("continueUnit") }) : null, button(T("reteach"), () => host.opened(reteachLesson(lesson)), "btn"), el("a", { class: "btn ghost", href: `#like=${lesson.id}`, text: T("reuse") })), el("p", { class: "muted", text: T("reuseHelp") }));
}

export function shareView({ lesson, save, host, teacherT = T }) {
  const p = problems(lesson);
  const open = [...p.stop, ...p.ask.filter((a) => a.scene)];
  const ready = canShare(lesson);
  const status = el("p", { role: "status", class: "lsn-status" });
  const student = compile(lesson);
  const tell = (k, x) => { status.textContent = T(k, x); };
  const guard = (fn) => () => fn().catch((e) => { console.error(e); tell("failed"); });

  const todo = open.length ? el("div", { class: "note amber" }, el("p", { text: T("settleFirst") }), el("ul", {}, open.map((x) => el("li", {}, el("button", { type: "button", class: "lsn-link", text: `${L(lesson.scenes.find((s) => s.id === x.scene)?.title) || T("theLesson")}: ${T(`flag.${x.code}`)}`, on: { click: () => host.pick(x.scene) } }))))) : null;
  const checks = el("section", { "aria-labelledby": "lsn-check" }, el("h2", { id: "lsn-check", text: T("checkTitle") }), el("p", { text: T("checkHelp") }), todo,
    el("div", { class: "lsn-checks" }, needed(lesson).map((k) => {
      const f = facts(lesson, k);
      return el("div", {}, check(T(`ok.${k}`), lesson.teacher.approvals[k], (on) => save(approve(lesson, k, on), "", { quiet: true }), T(`ok.${k}.d`)), f.length ? el("ul", { class: "muted", lang: "en" }, f.slice(0, 8).map((x) => el("li", { text: x }))) : null, k === "translation" ? button(T("noSpanish"), () => save(dropSpanish(lesson), T("spanishOut"))) : null, k === "answers" ? button(T("openKey"), () => print(teacherPaper(lesson, (x) => teacherT(`paper.${x}`)))) : null);
    })), el("p", { class: "lsn-status" }, el("strong", { text: T(ready ? "readyFull" : approved(lesson) ? "notYetSettle" : "notYet") }), ready ? el("span", { text: ` ${T("revision", { n: lesson.rev })}` }) : null));

  const way = (k, ...kids) => el("li", {}, el("h3", { text: T(`way.${k}`) }), el("p", { text: T(`way.${k}.d`) }), el("div", { class: "btn-row" }, kids));
  const off = { disabled: !ready };
  const link = async () => `${location.origin}/practice/lesson/#l=${await encodeShare(student)}`;
  const hand = el("section", { "aria-labelledby": "lsn-hand" }, el("h2", { id: "lsn-hand", text: T("handTitle") }), ready ? null : el("p", { class: "muted", text: T("handLocked") }),
    el("ul", { class: "lsn-plain lsn-handlist" },
      way("link", button(T("copyLink"), guard(async () => { const u = await link(); if (u.length > LONG_LINK) tell("linkLong"); else { await copyText(u); tell("linkCopied"); } }), "btn btn-primary", off), button(T("openAs"), guard(async () => { const w = window.open("", "_blank"); const u = await link(); if (w) { w.opener = null; w.location.href = u; } else location.href = u; }), "btn ghost", off)),
      way("file", button(T("getFile"), guard(async () => { download(`${slug(lesson.title.en)}.html`, await makeOffline(student, contentLang())); tell("fileDone"); }), "btn", off)),
      way("paper", button(T("printStudent"), () => print(studentPaper(student, contentLang())), "btn", off), button(T("printKey"), () => print(teacherPaper(lesson, (x) => teacherT(`paper.${x}`))))),
      way("family", button(T("copyFamily"), guard(async () => { await copyText([lesson.family.en, lesson.family.es, T("familyOptional")].filter(Boolean).join("\n\n")); tell("familyCopied"); }), "btn", { disabled: !ready || !lesson.family.en })),
      way("plan", button(T("addWeek"), () => host.addToWeek(lesson), "btn", off)),
      way("save", button(T("getBackup"), () => { download(`${slug(lesson.title.en)}.lesson.json`, JSON.stringify({ format: "thelanguagepage-lesson", version: 1, lesson }, null, 1), "application/json"); tell("fileDone"); }))), status,
    el("p", { class: "muted", text: T("privateNote") }));
  return el("div", { class: "lsn-share" }, checks, hand, ready ? evidence(lesson, host) : null, onward(lesson, host));
}
