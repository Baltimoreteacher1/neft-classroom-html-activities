// The Solve station: worked example, guided practice, independent practice, then the floor powers up.
import { btn, h, icon } from "../dom.mjs";
import { text } from "../i18n/i18n.mjs";
import { finishWorked, recordAnswer, streak, STREAK_GOAL } from "../grading/mastery.mjs";
import { practiceItem } from "../problems/index.mjs";
import { WORKED } from "../problems/worked.mjs";
import { createQuestion, figure } from "./question.mjs";

/** @param ctx { lesson, store, scene, vertical, teacher, level, stories, onLit, go } */
export function createSolve(ctx) {
  const host = h("section", { class: "solve" });
  let retry = null;
  let missRun = 0;
  const record = () => ctx.store.get().galleries[ctx.lesson];

  function worked(review = false) {
    const steps = WORKED[ctx.lesson];
    let i = 0;
    const fig = h("div", { class: "model" });
    const list = h("ol", { class: "steps" });
    const next = btn("w.next", () => step(i + 1), "btn primary");
    const step = (n) => {
      i = n;
      fig.replaceChildren(figure(steps[i].show, ctx.vertical).el);
      ctx.scene.show(steps[i].show, ctx.vertical);
      ctx.scene.cursor(null);
      const li = h("li", { tabindex: "-1", msg: steps[i].text });
      list.append(li);
      if (i) li.focus({ preventScroll: true });
      if (i === steps.length - 1) next.replaceWith(btn(review ? "w.back" : "w.start", () => {
        if (!review) ctx.store.setGallery(ctx.lesson, finishWorked(record()));
        missRun = 0;
        question();
      }, "btn primary"));
    };
    host.replaceChildren(h("p", { class: "q-head", msg: "w.head" }), list, h("div", { class: "actions" }, next), fig);
    ctx.scene.pick(null);
    step(0);
  }

  function meter() {
    const g = record();
    if (g.stage === "guided") return h("p", { class: "meter" }, h("span", { class: "meter-text", msg: { k: "meter.guided", p: { n: g.guided } } }));
    const run = Math.min(STREAK_GOAL, streak(g.log));
    return h("div", { class: "meter" }, h("span", { class: "lamps", "aria-hidden": "true" }, Array.from({ length: STREAK_GOAL }, (_, i) => h("i", { class: i < run ? "on" : "" }))), h("span", { class: "meter-text", msg: g.lit ? "meter.lit" : { k: "meter.run", p: { n: run } } }));
  }

  function question(focus = true) {
    const g = record();
    const item = practiceItem(ctx.lesson, ctx.store.get().id, g.n, { level: g.stage === "guided" ? 1 : ctx.level(), retry, stories: g.stage === "independent" ? ctx.stories() : [] });
    const card = createQuestion(item, {
      scene: ctx.scene, vertical: ctx.vertical, teacher: ctx.teacher, guided: g.stage === "guided", heading: g.stage === "guided" ? "q.guided" : item.title ?? "q.solo",
      onAnswer(ok, code) {
        const was = record();
        const now = recordAnswer(was, ok, code);
        ctx.store.setGallery(ctx.lesson, now);
        retry = ok ? null : item.gen;
        missRun = ok ? 0 : missRun + 1;
        bar.replaceChildren(meter());
        if (now.lit && !was.lit) ctx.onLit();
      },
      onNext: () => question(),
      nextLabel: (ok) => (ok ? "q.next" : "q.similar"),
    });
    const bar = h("div", { class: "meter-bar" }, meter());
    const tools = h("div", { class: "after-tools" }, missRun >= 2 ? btn("q.showme", () => worked(true), "btn quiet") : null, g.lit && !ctx.sealed() ? btn("solve.toChallenge", () => ctx.go("challenge"), "btn quiet", {}) : null);
    host.replaceChildren(bar, card.el, tools);
    if (focus) card.focus();
  }

  if (record().stage === "worked") worked();
  else question(false);
  return host;
}

/** A short "power restored" card that takes focus when a floor lights up. */
export function litCard({ name, upgrade, onChallenge, onMore }) {
  const head = h("h3", { tabindex: "-1" }, icon("star"), " ", text({ k: "lit.head", p: { name } }));
  return { el: h("section", { class: "lit-card" }, head, h("p", { msg: "lit.text" }), upgrade ? h("p", { class: "nil-says", msg: upgrade }) : null, h("div", { class: "actions" }, btn("solve.toChallenge", onChallenge, "btn primary"), btn("lit.more", onMore, "btn quiet"))), focus: () => head.focus() };
}
