// The editor's main view: the teacher's source on one side, the lesson on the other, and a thread from every scene to
// the slide, page or row it was built from. A scene with no thread came from a template or from the teacher.
import { L } from "../ui.js";
import { loadCatalog } from "../ws.js";
import { searchCatalog } from "../curriculum/match.js";
import { regenerate } from "./build.js";
import { el, nextId } from "./dom.js";
import { addScene, change, editScene, move, remove, replaceWithActivity } from "./edit.js";
import { sceneForm } from "./editor-forms.js";
import { LEARNERS, unreached, walk } from "./learners.js";
import { remixScene } from "./remix.js";
import { compile, MAX_SCENES, problems } from "./schema.js";
import { cleanLesson } from "./schema.js";
import { ratioScenes } from "./templates.js";
import { button, field, select, T } from "./ui-kit.js";

const NS = "http://www.w3.org/2000/svg";
const originOf = (s) => (s.teacher.edited ? "yours" : s.teacher.origin);

/** New numbers or names for the main model: every scene that was never edited by hand is rewritten to match. */
function setWorld(lesson, w) {
  const made = new Map(ratioScenes(w).scenes.map((s) => [s.role, s]));
  return change(lesson, (l) => {
    l.world = w;
    l.scenes = l.scenes.map((s) => {
      const m = made.get(s.role);
      if (!m || m.kind !== s.kind || s.teacher.edited || s.kind === "apply") return s;
      return { ...s, ...m, id: s.id, side: s.side, route: s.route, minutes: s.minutes, support: s.support, teacher: { ...s.teacher, flags: s.teacher.flags.filter((f) => f !== "sampleNumbers" && f !== "nameAmounts"), ok: s.teacher.ok } };
    });
  });
}

function picker(done) {
  const id = nextId("pick");
  const list = el("ul", { class: "lsn-plain lsn-hits" });
  const status = el("p", { class: "muted", role: "status" });
  const q = el("input", { id, type: "search", autocomplete: "off", on: { input: async () => {
    try {
      const rows = searchCatalog(await loadCatalog(), q.value, { limit: 6 });
      status.textContent = q.value.trim().length < 2 ? "" : rows.length ? T("found", { n: rows.length }) : T("noneFound");
      list.replaceChildren(...rows.map((r) => el("li", {}, el("span", { lang: "en", text: r.t }), button(T("useThis"), () => done(r), "btn ghost", { "aria-label": `${T("useThis")}: ${r.t}` }))));
    } catch { status.textContent = T("readFail"); }
  } } });
  return el("div", { class: "lsn-picker" }, el("div", { class: "field" }, el("label", { for: id, text: T("findActivity") }), q), status, list);
}

function sourcePanel(lesson, selected, pick) {
  const { parts, from, sources } = lesson.teacher;
  const uses = (n) => lesson.scenes.filter((s) => s.teacher.source?.part === n);
  const cur = lesson.scenes.find((s) => s.id === selected)?.teacher.source;
  return el("section", { class: "lsn-source", "aria-labelledby": "lsn-source-h" },
    el("h2", { id: "lsn-source-h", text: T("yourSource") }), el("p", { class: "muted", text: sources[0]?.name || (from ? T(`from.${from.kind}`) : "") }),
    from?.back ? el("p", {}, el("a", { href: from.back, text: T(`back.${from.kind}`) })) : null,
    parts.length ? el("ol", { class: "lsn-parts" }, parts.map((p) => {
      const used = uses(p.n);
      return el("li", { class: "lsn-part", "data-part": p.n, "data-on": cur?.part === p.n ? "" : null },
        el("p", { class: "lsn-part-head" }, el("span", { class: "muted", text: L(p.label) }), p.title ? el("strong", { lang: "en", text: p.title }) : null),
        p.lines.slice(0, 5).map((x) => el("p", { lang: "en", "data-quoted": cur?.part === p.n && cur.quote && x.includes(cur.quote) ? "" : null, text: x })),
        p.lines.length > 5 ? el("details", {}, el("summary", { text: T("moreLines", { n: p.lines.length - 5 }) }), p.lines.slice(5).map((x) => el("p", { lang: "en", text: x }))) : null,
        p.given ? el("p", { lang: "en", text: p.given }) : null,
        p.skipped.length ? el("p", { class: "lsn-skip", text: T("notRead", { what: p.skipped.map((k) => T(`skip.${k.kind}`)).join(", ") }) }) : null,
        p.notes.length ? el("details", {}, el("summary", { text: T("speakerNotes") }), p.notes.map((x) => el("p", { lang: "en", text: x })), el("p", { class: "muted", text: T("notesPrivate") })) : null,
        used.length ? el("p", { class: "lsn-used" }, el("span", { text: `${T("usedIn")} ` }), used.map((s, i) => [i ? ", " : "", el("button", { type: "button", class: "lsn-link", text: L(s.title), on: { click: () => pick(s.id) } })])) : el("p", { class: "muted", text: T("notUsed") }));
    })) : el("p", { text: T("noSource") }));
}

function sceneItem(ctx, s, i, p) {
  const { lesson, selected, pick, save, host } = ctx;
  const open = selected === s.id;
  const flags = [...p.stop, ...p.ask].filter((x) => x.scene === s.id).map((x) => x.code);
  const src = s.teacher.source;
  const head = el("button", { type: "button", class: "lsn-scene-head", "aria-expanded": String(open), on: { click: () => pick(open ? "" : s.id) } },
    el("span", { class: "lsn-num", "aria-hidden": "true", text: String(i + 1) }),
    el("span", { class: "lsn-scene-name" }, el("strong", { text: L(s.title) }), el("span", { class: "muted", text: `${T(`kind.${s.kind}`)}, ${T("min", { n: s.minutes })}` })),
    flags.length ? el("span", { class: "lsn-flag", text: T("toCheck", { n: flags.length }) }) : null);
  const wires = Object.entries(s.route).filter(([k]) => k !== "next").map(([k, to]) => el("span", { class: "lsn-wire", text: T("goes", { when: T(`sig.${k}`), to: to === "end" ? T("theEnd") : L(lesson.scenes.find((x) => x.id === to)?.title) }) }));
  const item = el("li", { class: "lsn-scene", "data-scene": s.id, "data-side": s.side ? "" : null, "data-on": open ? "" : null }, el("h3", {}, head),
    el("p", { class: "lsn-from" }, el("span", { text: src ? T("fromPart", { part: L(src.label) }) : T(`origin.${originOf(s)}`) }), src && s.teacher.edited ? el("span", { text: `, ${T("origin.yours")}` }) : null, s.side ? el("span", { text: `. ${T("branchScene")}` }) : null),
    wires.length && lesson.mode === "adaptive" ? el("p", { class: "lsn-wires" }, wires) : null);
  if (!open) return item;
  const pickHost = el("div");
  item.append(sceneForm(lesson, s, { flags, edit: (fn) => save(editScene(lesson, s.id, fn)), setWorld: (w) => save(setWorld(lesson, w)) }),
    el("div", { class: "btn-row lsn-scene-tools" },
      button(T("up"), () => save(move(lesson, s.id, -1)), "btn ghost", { disabled: i === 0, "aria-label": `${T("up")}: ${L(s.title)}` }),
      button(T("down"), () => save(move(lesson, s.id, 1)), "btn ghost", { disabled: i === lesson.scenes.length - 1, "aria-label": `${T("down")}: ${L(s.title)}` }),
      s.kind !== "activity" && lesson.teacher.parts.length ? button(T("rebuild"), () => save(regenerateOne(lesson, s.id), T("rebuilt"))) : null,
      button(T("swap"), () => pickHost.childElementCount ? pickHost.replaceChildren() : (pickHost.replaceChildren(picker((r) => save(replaceWithActivity(lesson, s.id, r)))), pickHost.querySelector("input").focus())),
      button(T("previewHere"), () => host.preview(s.id)),
      lesson.scenes.length > 1 ? button(T("removeScene"), () => save(remove(lesson, s.id), T("removed"))) : null), pickHost);
  return item;
}
const regenerateOne = (lesson, id) => {
  const next = regenerate(lesson, id);
  return next === lesson ? lesson : change(lesson, () => cleanLesson(next));
};

/** Three invented students, the step each one takes, and what they would say there. */
function learnersView(lesson, pick) {
  const student = compile(lesson);
  if (problems(lesson).stop.length) return null;
  const missed = unreached(student, lesson);
  const name = (id) => L(lesson.scenes.find((s) => s.id === id)?.title);
  const said = (x) => {
    const r = x.said;
    return r.text || r.second || r.first || (r.value ? r.value : "") || (r.pairs ? r.pairs.map((p) => p.join(" : ")).join(", ") : "") || "";
  };
  return el("section", { class: "lsn-learners", "aria-labelledby": "lsn-learners-h" }, el("h2", { id: "lsn-learners-h", text: T("learners") }), el("p", { text: T("learnersHelp") }),
    LEARNERS.map((who) => {
      const r = walk(who, student, lesson);
      return el("div", { class: "lsn-learner" }, el("h3", { text: T(`who.${who}`) }), el("ol", { class: "lsn-walk" }, r.steps.map((x) => {
        const words = said(x);
        return el("li", { "data-side": lesson.scenes.find((s) => s.id === x.id)?.side ? "" : null }, el("button", { type: "button", class: "lsn-link", text: name(x.id), on: { click: () => pick(x.id) } }), words ? el("span", { lang: "en", class: "lsn-said", text: words }) : null, x.tries > 1 ? el("span", { class: "muted", text: T("tries", { n: x.tries }) }) : null);
      })), r.finished ? null : el("p", { class: "note amber", text: T("stuck", { name: name(r.stuck) }) }));
    }), missed.length ? el("p", { class: "muted", text: T("unreached", { names: missed.map(name).join(", ") }) }) : null);
}

/** Draws one curve per scene that points at a source part. Purely visual: the same fact is in text on both sides. */
function threads(board, lesson, selected) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "lsn-threads");
  svg.setAttribute("aria-hidden", "true");
  board.prepend(svg);
  const draw = () => {
    const box = board.getBoundingClientRect();
    const left = board.querySelector(".lsn-source")?.getBoundingClientRect();
    const right = board.querySelector(".lsn-scenes")?.getBoundingClientRect();
    svg.replaceChildren();
    if (!left || !right || right.left <= left.right) return;
    svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
    for (const s of lesson.scenes) {
      const part = s.teacher.source && board.querySelector(`[data-part="${Number(s.teacher.source.part)}"]`);
      const scene = board.querySelector(`[data-scene="${CSS.escape(s.id)}"]`);
      if (!part || !scene) continue;
      const a = part.getBoundingClientRect();
      const b = scene.getBoundingClientRect();
      const [x1, y1, x2, y2] = [a.right - box.left, a.top - box.top + Math.min(26, a.height / 2), b.left - box.left, b.top - box.top + 30];
      const mid = (x1 + x2) / 2;
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", `M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`);
      if (s.id === selected) path.setAttribute("data-on", "");
      svg.append(path);
    }
  };
  const watch = new ResizeObserver(draw);
  watch.observe(board);
  for (const d of board.querySelectorAll("details")) d.addEventListener("toggle", draw);
  requestAnimationFrame(draw);
  return () => watch.disconnect();
}

/** @param ctx {lesson, selected, pick(id), save(lesson, message?), host: {preview(id)}} */
export function boardView(ctx) {
  const { lesson, save } = ctx;
  const p = problems(lesson);
  const set = (k) => (v) => save(change(lesson, (l) => { l[k] = { en: v }; }));
  const total = lesson.scenes.filter((s) => !s.side).reduce((n, s) => n + s.minutes, 0);
  const board = el("div", { class: "lsn-board" }, sourcePanel(lesson, ctx.selected, ctx.pick),
    el("section", { class: "lsn-scenes", "aria-labelledby": "lsn-scenes-h" }, el("h2", { id: "lsn-scenes-h", text: T("theLesson") }), el("p", { class: "muted", text: T("total", { n: lesson.scenes.length, m: total }) }), el("ol", { class: "lsn-plain" }, lesson.scenes.map((s, i) => sceneItem(ctx, s, i, p))),
      lesson.scenes.length < MAX_SCENES ? el("div", { class: "btn-row" }, button(T("rmx.add"), () => { const made = addScene(lesson, remixScene()); save(made); ctx.pick(made.scenes.at(-1).id); }, "btn ghost"), el("span", { class: "muted", text: T("rmx.addHelp") })) : null));
  const about = el("details", { class: "lsn-about" }, el("summary", { text: T("about") }),
    field(T("lessonTitle"), lesson.title.en, set("title"), { lang: "en", max: 90 }),
    field(T("contentGoal"), lesson.goal.en, set("goal"), { rows: 2, lang: "en", max: 300, help: T("goalHelp") }),
    field(T("languageGoal"), lesson.language.en, set("language"), { rows: 2, lang: "en", max: 300, help: T("languageHelp") }),
    field(T("mistake"), lesson.teacher.misconception, (v) => save(change(lesson, (l) => { l.teacher.misconception = v; })), { rows: 2, max: 300, help: T("mistakeHelp") }),
    field(T("family"), lesson.family.en, set("family"), { rows: 2, lang: "en", max: 400, help: T("familyHelp") }),
    select(T("mode"), [["adaptive", T("mode.adaptive")], ["linear", T("mode.linear")]], lesson.mode, (v) => save(change(lesson, (l) => { l.mode = v; }))));
  const missing = [!lesson.goal.en && T("contentGoal"), !lesson.language.en && T("languageGoal")].filter(Boolean);
  if (missing.length) about.open = true;
  const node = el("div", {}, el("div", { class: "lsn-goals" }, lesson.goal.en ? el("p", {}, el("strong", { text: `${T("contentGoal")}: ` }), el("span", { lang: "en", text: lesson.goal.en })) : null, lesson.language.en ? el("p", {}, el("strong", { text: `${T("languageGoal")}: ` }), el("span", { lang: "en", text: lesson.language.en })) : null, missing.length ? el("p", { class: "note", text: T("needGoal", { what: missing.join(", ") }) }) : null), about, board, learnersView(lesson, ctx.pick));
  return { node, stop: threads(board, lesson, ctx.selected) };
}
