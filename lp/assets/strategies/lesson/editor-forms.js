// The form inside one scene. Every field saves through `edit`, which keeps the change undoable and marks the scene as the
// teacher's own. Nothing here runs lesson text as markup: values go into fields and text nodes only.
import { el } from "./dom.js";
import { remixForm } from "./editor-remix.js";
import { mainLine } from "./engine.js";
import { solve } from "./paper.js";
import { check, field, lines, pairField, select, T } from "./ui-kit.js";

const listField = (label, items, save, help) => field(label, items.map((x) => x.en).join("\n"), (v) => {
  const old = new Map(items.map((x) => [x.en, x.es]));
  save(lines(v).map((en) => (old.get(en) ? { en, es: old.get(en) } : { en })));
}, { rows: Math.max(2, Math.min(6, items.length + 1)), lang: "en", help, max: 3000 });

function world(label, w, save) {
  const set = (fn) => { const next = structuredClone(w); fn(next); save(next); };
  const one = (p, i) => el("fieldset", { class: "lsn-amount" }, el("legend", { text: T(p === "a" ? "firstAmount" : "secondAmount") }),
    field(T("number"), w.base[i], (v) => { const n = Number(v); if (n > 0 && n <= 1000) set((x) => { x.base[i] = n; }); }, { type: "number", min: 1 }),
    field(T("unit"), w[p].unit.en, (v) => set((x) => { x[p].unit = v === w[p].unit.en ? w[p].unit : { en: v }; }), { max: 24, lang: "en" }),
    field(T("what"), w[p].name.en, (v) => set((x) => { x[p].name = { en: v }; }), { max: 40, lang: "en" }));
  return el("fieldset", { class: "lsn-world" }, el("legend", { text: label }), el("div", { class: "lsn-range" }, one("a", 0), one("b", 1)), select(T("look"), ["drink", "paint", "counts"].map((k) => [k, T(`look.${k}`)]), w.look, (v) => set((x) => { x.look = v; x.sense = { drink: { en: "taste", es: "sabor" }, paint: { en: "color", es: "color" }, counts: { en: "ratio", es: "razón" } }[v]; })));
}

const BODY = {
  read: (s, e) => [listField(T("passage"), s.passage, (v) => e((x) => { x.passage = v; }), T("onePerLine")), check(T("listenFirst"), s.listen, (v) => e((x) => { x.listen = v; }))],
  predict: (s, e) => [field(T("claimText"), s.claim, (v) => e((x) => { x.claim = v; }), { lang: "en", max: 160 }), listField(T("choices"), s.choices.map((c) => c.text), (v) => e((x) => { x.choices = v.slice(0, 4).map((text, i) => ({ id: s.choices[i]?.id || `c${i + 1}`, text })); }), T("onePerLine"))],
  model: (s, e, l, setWorld) => [l.world.kind === "ratio" ? world(T("recipe"), l.world, setWorld) : null, field(T("howMany"), s.find, (v) => e((x) => { x.find = Number(v); }), { type: "number", min: 1 })],
  claim: (s, e) => [listField(T("starters"), s.frames, (v) => e((x) => { x.frames = v; }), T("onePerLine"))],
  groups: (s, e) => [listField(T("choices"), s.choices.map((c) => c.text), (v) => e((x) => { x.choices = v.slice(0, 4).map((text, i) => ({ id: s.choices[i]?.id || `c${i + 1}`, text })); }), T("onePerLine")), select(T("rightOne"), s.choices.map((c) => [c.id, c.text.en]), s.answer, (v) => e((x) => { x.answer = v; }))],
  sort: (s, e) => [
    el("div", { class: "lsn-range" }, s.bins.map((b, i) => field(T("group", { n: i + 1 }), b.name.en, (v) => e((x) => { x.bins[i].name = { en: v }; }), { lang: "en", max: 60 }))),
    listField(T("cards"), s.cards.map((c) => c.text), (v) => e((x) => { x.cards = v.slice(0, 10).map((text, i) => { const same = s.cards.find((c) => c.text.en === text.en); return { id: same?.id || `n${Date.now().toString(36)}${i}`, text, bin: same?.bin || "" }; }); }), T("onePerLine")),
    el("div", { class: "lsn-sorts" }, s.cards.map((c, i) => select(c.text.en, [["", T("openCard")], ...s.bins.map((b) => [b.id, b.name.en])], c.bin, (v) => e((x) => { x.cards[i].bin = v; })))),
  ],
  sequence: (s, e) => [listField(T("inOrder"), s.cards.map((c) => c.text), (v) => e((x) => { x.cards = v.slice(0, 6).map((text, i) => { const same = s.cards.find((c) => c.text.en === text.en) || (v.length === s.cards.length ? s.cards[i] : null); return { id: same?.id || `n${i}`, text, state: same?.state ?? -1 }; }); }), T("inOrderHelp"))],
  explain: (s, e) => [listField(T("starters"), s.frames, (v) => e((x) => { x.frames = v; }), T("onePerLine")), listField(T("checks"), s.checks, (v) => e((x) => { x.checks = v; }), T("onePerLine")), field(T("example"), s.example.en, (v) => e((x) => { x.example = { en: v }; }), { rows: 2, lang: "en", help: T("exampleHelp") })],
  apply: (s, e) => [check(T("openProblem"), s.open, (v) => e((x) => { x.open = v; })), ...(s.open ? [listField(T("starters"), s.frames, (v) => e((x) => { x.frames = v; }), T("onePerLine"))] : [
    s.world.kind === "ratio" ? world(T("recipeHere"), s.world, (w) => e((x) => { x.world = w; })) : null,
    el("div", { class: "lsn-range" }, field(T("given"), s.give, (v) => e((x) => { x.give = v; }), { max: 12 }), s.world.kind === "ratio" ? select(T("find"), [["b", s.world.b.name.en], ["a", s.world.a.name.en]], s.ask, (v) => e((x) => { x.ask = v; })) : null),
    s.world.kind === "ratio" && solve(s) ? el("p", {}, el("strong", { text: `${T("answer")} ` }), String(solve(s))) : null])],
  remix: (s, e, l) => remixForm(s, e, l),
  activity: (s) => [el("p", {}, el("a", { href: s.href, target: "_blank", rel: "noopener", text: s.name.en }))],
};

/** Where a student goes after this scene, for each thing their answer can show. */
function branches(lesson, s, edit) {
  const keys = { claim: ["add", "multiply", "noticed", "other"], sort: ["notyet", "helped"], sequence: ["notyet", "helped"], groups: ["helped"], apply: s.open ? [] : ["helped"], model: ["add"] }[s.kind] || [];
  if (!keys.length || lesson.mode !== "adaptive") return null;
  const at = lesson.scenes.indexOf(s);
  const later = lesson.scenes.slice(at + 1);
  const line = mainLine(lesson);
  const usual = lesson.scenes.find((x) => x.id === (s.route.next || line[line.indexOf(s.id) + 1]))?.title.en || T("theEnd");
  return el("fieldset", { class: "lsn-branch" }, el("legend", { text: T("branch") }), el("p", { class: "help", text: T("branchHelp") }), keys.map((k) => select(T(`sig.${k}`), [["", T("usual", { name: usual })], ...later.map((x) => [x.id, x.title.en]), ["end", T("theEnd")]], s.route[k] || "", (v) => edit((x) => { if (v) x.route[k] = v; else delete x.route[k]; }))));
}

export function sceneForm(lesson, s, { edit, setWorld, flags }) {
  const pairs = (k, label, rows = 1) => pairField(label, s[k], (v) => edit((x) => { x[k] = v; }), { rows });
  return el("div", { class: "lsn-form" },
    flags.length ? el("div", { class: "note amber" }, el("ul", {}, flags.map((f) => el("li", { text: T(`flag.${f}`) }))), flags.some((f) => s.teacher.flags.includes(f)) ? check(T("settled"), s.teacher.ok, (v) => edit((x) => { x.teacher.ok = v; })) : null) : null,
    pairs("title", T("sceneTitle")), pairs("prompt", T("prompt"), 3), BODY[s.kind](s, edit, lesson, setWorld),
    el("details", {}, el("summary", { text: T("supports") }), pairs("hint", T("hint"), 2), field(T("wordsToUse"), s.support.words.join(", "), (v) => edit((x) => { x.support.words = v.split(",").map((w) => w.trim()).filter(Boolean); }), { lang: "en", help: T("wordsHelp") }), field(T("minutes"), s.minutes, (v) => edit((x) => { x.minutes = Number(v); }), { type: "number", min: 1 }), check(T("branchOnly"), s.side, (v) => edit((x) => { x.side = v; })), branches(lesson, s, edit)),
    el("details", {}, el("summary", { text: T("forYou") }), field(T("purpose"), s.teacher.purpose, (v) => edit((x) => { x.teacher.purpose = v; }), { rows: 2 }), field(T("evidence"), s.teacher.evidence, (v) => edit((x) => { x.teacher.evidence = v; }), { rows: 2 }), field(T("notes"), s.teacher.notes, (v) => edit((x) => { x.teacher.notes = v; }), { rows: 3, help: T("notesHelp"), max: 800 })));
}
