// Play: the same-taste challenge. The Guide holds a recipe, the Builder fills a pitcher for the order.
import { pitcherMistake, pitcherOrder } from "./deals.mjs";
import { button, h, note, s, stepper, t, wait } from "./kit.mjs";
import { listen } from "./voice.mjs";

/** The color of the drink depends only on the ratio, so equal ratios look exactly the same. */
export function drinkColor(mix, milk) {
  const share = mix + milk ? mix / (mix + milk) : 0;
  const k = Math.min(1, share / 0.6);
  const at = (a, b) => Math.round(a + (b - a) * k);
  return `rgb(${at(250, 96)} ${at(240, 56)} ${at(222, 34)})`;
}

function pitcher() {
  const drink = s("rect", { x: 40, y: 190, width: 120, height: 0, class: "ft-drink" });
  const top = s("ellipse", { cx: 100, cy: 190, rx: 58, ry: 8, class: "ft-drink ft-drink--top" });
  const svg = s(
    "svg",
    { viewBox: "0 0 220 220", class: "ft-pitcher", "aria-hidden": "true" },
    s("clipPath", { id: "ft_jug" }, s("path", { d: "M44 30 L156 30 L150 186 Q149 198 137 198 L63 198 Q51 198 50 186 Z" })),
    s("path", { d: "M156 62 C204 56 206 142 153 140", class: "ft-glass-line ft-glass-line--handle" }),
    s("g", { "clip-path": "url(#ft_jug)" }, s("rect", { x: 30, y: 20, width: 140, height: 190, class: "ft-glass" }), drink, top),
    s("path", { d: "M34 24 L156 30 L150 186 Q149 198 137 198 L63 198 Q51 198 50 186 L44 40 Z", class: "ft-glass-line" }),
    s("path", { d: "M62 52 L67 168", class: "ft-shine" }),
  );
  return {
    svg,
    set(mix, milk, full) {
      const tall = Math.min(1, (mix + milk) / full) * 140;
      const y = 198 - tall;
      const color = drinkColor(mix, milk);
      for (const el of [drink, top]) el.style.fill = color;
      drink.setAttribute("y", y);
      drink.setAttribute("height", tall);
      top.setAttribute("cy", y);
      top.style.opacity = tall ? 1 : 0;
    },
  };
}
const glass = (mix, milk, label, small) =>
  h(
    "figure",
    { class: "ft-glassbox" },
    s(
      "svg",
      { viewBox: "0 0 90 110", "aria-hidden": "true" },
      s("path", { d: "M18 28 L72 28 L66 98 Q65 104 59 104 L31 104 Q25 104 24 98 Z", style: { fill: drinkColor(mix, milk) } }),
      s("path", { d: "M14 8 L76 8 L67 98 Q66 105 59 105 L31 105 Q24 105 23 98 Z", class: "ft-glass-line" }),
    ),
    h("figcaption", {}, h("strong", {}, t(label)), h("span", {}, small)),
  );

/** Cups drawn one by one: the picture on the Guide's card. */
export const cups = (n, kind) =>
  h("span", { class: "ft-cups", "aria-hidden": "true" }, Array.from({ length: n }, () => h("i", { "data-kind": kind })));

export const guideCard = (round, _i, c) =>
  h(
    "div",
    { class: "ft-recipe" },
    h("p", { class: "ft-recipe__t" }, t(c.recipe)),
    h("dl", { class: "ft-facts" }, [
      h("div", {}, h("dt", {}, t(c.mix)), h("dd", {}, round.mix, " ", h("small", {}, t(round.mix === 1 ? c.cup : c.cups)), cups(round.mix, "mix"))),
      h("div", {}, h("dt", {}, t(c.milk)), h("dd", {}, round.milk, " ", h("small", {}, t(round.milk === 1 ? c.cup : c.cups)), cups(round.milk, "milk"))),
    ]),
  );

export function builder(round, _i, c, { win }) {
  let mix = 0;
  let milk = 0;
  const jug = pitcher();
  const say = note();
  const full = Math.max(30, (round.goalMix + round.goalMilk) * 1.15);
  const draw = () => {
    jug.set(mix, milk, full);
    say.set(null);
  };
  const controls = h(
    "div",
    { class: "ft-steps" },
    stepper({ label: c.mix, min: 0, max: 30, value: 0, tint: "mix", onchange: (v) => { mix = v; draw(); } }),
    stepper({ label: c.milk, min: 0, max: 30, value: 0, tint: "milk", onchange: (v) => { milk = v; draw(); } }),
  );
  const compare = h("div", { class: "ft-compare", hidden: true });
  const test = button(t(c.taste), async () => {
    const why = pitcherMistake(round, mix, milk);
    if (why === "empty") return say.set(c.wrong.empty);
    compare.hidden = false;
    compare.replaceChildren(
      glass(mix, milk, c.yours, why ? "" : `${mix} : ${milk}`),
      glass(round.mix, round.milk, c.theirs, why ? "" : `${round.mix} : ${round.milk}`),
    );
    if (why) return say.set(c.wrong[why]);
    test.hidden = true;
    controls.hidden = true;
    asks.hidden = true;
    say.set(c.same, "good", { n: round.batches });
    table.hidden = false;
    await wait(700);
    win();
  }, "ft-btn ft-btn--gold");
  const line = (name, a, b, n) => h("tr", {}, h("th", { scope: "row" }, name), h("td", {}, a), h("td", {}, b), n);
  const table = h(
    "table",
    { class: "ft-ratio", hidden: true },
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, t(c.batches)), h("th", { scope: "col" }, t(c.mix)), h("th", { scope: "col" }, t(c.milk)))),
    h("tbody", {}, line(1, round.mix, round.milk), line(round.batches, round.goalMix, round.goalMilk)),
  );
  const asks = h(
    "ul",
    { class: "ft-asks" },
    c.asks.map((q) => h("li", {}, h("span", {}, t(q)), listen(q))),
  );
  draw();
  return h("div", { class: "ft-stack" }, h("div", { class: "ft-counter" }, jug.svg, compare), asks, controls, test, say.el, table);
}
/** Numbers for the round's opening line. */
export const introVars = (round) => ({ n: pitcherOrder(round) });
