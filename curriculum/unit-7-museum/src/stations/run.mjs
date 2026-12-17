// A run is a fixed set of rounds: a signature challenge, the vault locks, a hidden find or the Daily Request.
// A miss gives a targeted hint and then a fresh version of the same round, so a run can always be finished.
import { btn, h } from "../dom.mjs";
import { text as frameText } from "../i18n/i18n.mjs";
import { createQuestion } from "./question.mjs";

/**
 * @param o { title, intro, total, from, item(i, attempt), scene, vertical(item), teacher, onRound(i), onDone(), stopwatch, roundLabel }
 */
export function createRun(o) {
  const host = h("section", { class: "run" });
  let i = o.from ?? 0;
  let attempt = 0;
  let started = 0;

  function intro() {
    const race = o.stopwatch ? h("label", { class: "switch" }, h("input", { type: "checkbox", onchange: (e) => { started = e.target.checked ? -1 : 0; } }), h("span", { msg: "race.opt" })) : null;
    host.replaceChildren(h("h3", { class: "run-title", msg: o.title }), h("p", { class: "lead", msg: o.intro }), ...(race ? [race] : []), h("div", { class: "actions" }, btn(i ? "run.resume" : "run.start", () => {
      if (started === -1) started = performance.now();
      round();
    }, "btn primary")));
    o.scene.show(null);
    o.scene.cursor(null);
    o.scene.pick(null);
  }
  const pips = () => h("ol", { class: "pips", "aria-hidden": "true" }, Array.from({ length: o.total }, (_, k) => h("li", { class: k < i ? "done" : k === i ? "now" : "" })));

  function round() {
    const item = o.item(i, attempt);
    const card = createQuestion(item, {
      scene: o.scene, vertical: o.vertical?.(item) ?? false, teacher: o.teacher,
      heading: { k: o.roundLabel ?? "run.round", p: { n: i + 1, t: o.total } },
      onNext(ok) {
        if (!ok) {
          attempt++;
          round();
          return;
        }
        o.onRound(i);
        i++;
        attempt = 0;
        if (i >= o.total) o.onDone(started > 0 ? Math.round((performance.now() - started) / 1000) : null);
        else round();
      },
      nextLabel: (ok) => (!ok ? "q.similar" : i + 1 >= o.total ? "run.finish" : "run.next"),
    });
    host.replaceChildren(pips(), card.el);
    card.focus();
  }
  intro();
  return host;
}

/** Sentence frames for explaining. They stay on the page only, and are never scored or saved. */
export function explainCard(frames, words) {
  const area = h("textarea", { rows: 3, id: "explain-box", "data-nsr-ignore": true, autocomplete: "off" });
  const add = (msg) => () => {
    area.value = `${area.value}${area.value && !/\s$/.test(area.value) ? " " : ""}${msg()}`;
    area.focus();
  };
  return h("section", { class: "explain" }, h("h3", { msg: "explain.head" }), h("label", { for: "explain-box", msg: "explain.label" }),
    h("p", { class: "chips-label", msg: "explain.frames" }), h("div", { class: "frames" }, frames.map((f) => h("button", { type: "button", class: "frame", onclick: add(() => frameText(f)), msg: f }))),
    h("p", { class: "chips-label", msg: "explain.words" }), h("div", { class: "chips" }, words.map((w) => h("button", { type: "button", class: "chip", onclick: add(() => frameText(w)), msg: w }))), area, h("p", { class: "tip", msg: "explain.tip" }));
}
