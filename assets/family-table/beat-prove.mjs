// Prove: the grown-up holds a common mistake and reads it aloud. The student shows why it is wrong, answers the
// push-back, then says it in their own words. A weak reason gets a reply in character, never a red X.
import { button, h, icon, t } from "./kit.mjs";
import { MODELS } from "./models.mjs";
import { listen } from "./voice.mjs";

export function mount(ctx) {
  const { content, common } = ctx;
  const c = content.prove;
  const w = common.prove;

  const meter = (n) =>
    h(
      "div",
      { class: "ft-meter" },
      h("span", { class: "ft-meter__b", "aria-hidden": "true" }, [1, 2, 3].map((i) => h("i", { "data-on": i <= n }))),
      h("span", {}, t(w.meter, { n })),
    );
  const adult = (line) =>
    h("div", { class: "ft-say" }, h("p", { class: "ft-say__who" }, t(w.adult)), h("p", { class: "ft-say__line" }, "“", t(line), "”"), listen(line));
  const next = (label, go) => button([t(label), icon("arrow")], go, "ft-btn ft-btn--gold");

  function claim() {
    ctx.screen(
      h("h2", {}, t(w.title)),
      h("p", { class: "ft-lead" }, t(w.role)),
      adult(c.claim),
      next(w.show, show),
    );
  }
  function show() {
    const after = h("div", { class: "ft-after" });
    const model = MODELS[c.model](() => {
      after.replaceChildren(next(common.nav.next, push));
      after.firstChild.focus({ preventScroll: true });
      after.scrollIntoView({ block: "nearest" });
    });
    ctx.screen(meter(0), h("h2", {}, t(w.show)), h("p", { class: "ft-lead" }, t(c.task)), model, after);
  }
  function push() {
    const reply = h("div", { class: "ft-reply", "aria-live": "polite" });
    const list = h(
      "div",
      { class: "ft-choices" },
      c.replies.map((r) => {
        const b = button(["“", t(r.text), "”"], () => {
          if (r.good) return won();
          b.disabled = true;
          reply.replaceChildren(adult(r.back), h("p", { class: "ft-small" }, t(w.try)));
          reply.scrollIntoView({ block: "nearest" });
        }, "ft-choice");
        return b;
      }),
    );
    ctx.screen(meter(1), h("h2", { class: "hw-sr-only" }, t(w.answer)), adult(c.push), h("h3", {}, t(w.answer)), list, reply);
  }
  function won() {
    ctx.screen(
      meter(2),
      adult(c.won),
      h("h2", {}, t(w.own)),
      h("p", { class: "ft-frame" }, t(c.frame)),
      h("p", { class: "ft-small" }, t(w.ownNote)),
      button(t(w.said), finish, "ft-btn ft-btn--gold"),
    );
  }
  function finish() {
    ctx.finish("prove");
    ctx.screen(
      meter(3),
      h("div", { class: "ft-won" }, h("span", { class: "ft-won__i", "aria-hidden": "true" }, icon("check")), h("h2", {}, t(common.play.won))),
      next(common.nav.toSolve, () => ctx.go("solve")),
      ctx.stopLink(),
    );
  }
  claim();
}
