// Solve: the lesson's own practice problems, one at a time. Nothing is copied: this part shows the page's real practice
// panel, so checking, hints, saved work and the class record behave exactly as they do in the full lesson.
import { button, h, icon, t } from "./kit.mjs";
import { listen } from "./voice.mjs";

const ENOUGH = 3;
const tried = (p) => ["correct", "incorrect", "reviewed"].some((k) => p.classList.contains(k));

export function mount(ctx) {
  const w = ctx.common.solve;
  const nav = ctx.common.nav;
  const shell = document.querySelector(".homework-tabs-shell");
  const panel = document.getElementById("hw_panel_check");
  const problems = () => [...window.fpGetAllActiveProblems()];
  const at = () => Math.max(0, problems().findIndex((p) => p.classList.contains("is-active-problem")));

  window.switchHomeworkTab("check");
  ctx.screen(h("h2", {}, t(w.title)), h("p", { class: "ft-lead" }, t(w.lead)), listen(w.lead));

  const where = h("p", { class: "ft-foot__at" });
  const count = h("p", { class: "ft-foot__n", role: "status" });
  const show = (i) => {
    window.fpShowProblem(i);
    paint();
    problems()[i]?.scrollIntoView({ block: "start" });
  };
  const back = button([icon("back"), h("span", {}, t(w.prev))], () => show(at() - 1), "ft-btn ft-btn--quiet");
  const next = button([h("span", {}, t(w.next)), icon("arrow")], () => show(at() + 1), "ft-btn ft-foot__next");
  const finish = button([h("span", {}, t(nav.toSend)), icon("arrow")], () => {
    ctx.finish("solve");
    ctx.go("send");
  }, "ft-btn ft-btn--gold");
  const foot = h("div", { class: "ft-foot" }, where, h("div", { class: "ft-row" }, back, next), count, finish);
  shell.after(foot);

  function paint() {
    const list = problems();
    const i = at();
    const n = list.filter(tried).length;
    where.replaceChildren(...t(w.at, { n: i + 1, m: list.length }));
    count.replaceChildren(...t(n >= ENOUGH ? w.enough : w.count, { n }));
    back.hidden = i === 0;
    next.hidden = i >= list.length - 1;
    finish.hidden = n < Math.min(ENOUGH, list.length);
  }
  const first = problems().findIndex((p) => !tried(p));
  window.fpShowProblem(first < 0 ? 0 : first);
  paint();
  window.scrollTo(0, 0);
  const watch = new MutationObserver(paint);
  watch.observe(panel, { subtree: true, attributes: true, attributeFilter: ["class"] });
  return () => {
    watch.disconnect();
    foot.remove();
  };
}
