// Play: the secret blueprint. The Guide reads measurements, the Builder draws the triangle without seeing it.
import { areaMistake, GRID, shapeMistake } from "./deals.mjs";
import { button, h, note, numberBox, s, slider, t } from "./kit.mjs";
import { listen } from "./voice.mjs";

const U = 26;
const PAD = 14;
const W = GRID.w * U + PAD * 2;
const H = GRID.h * U + PAD * 2;
const X = (x) => PAD + x * U;
const Y = (y) => H - PAD - y * U;
const poly = (points) => points.map(([x, y]) => `${X(x)},${Y(y)}`).join(" ");

function grid(cls) {
  const lines = [];
  for (let x = 0; x <= GRID.w; x++) lines.push(s("line", { x1: X(x), y1: Y(0), x2: X(x), y2: Y(GRID.h) }));
  for (let y = 0; y <= GRID.h; y++) lines.push(s("line", { x1: X(0), y1: Y(y), x2: X(GRID.w), y2: Y(y) }));
  return s("svg", { viewBox: `0 0 ${W} ${H}`, class: `ft-plan ${cls}`, "aria-hidden": "true" }, s("g", { class: "ft-plan__grid" }, lines));
}

export function guideCard(round, i, c) {
  const facts = [[c.base, round.base]];
  if (round.ask === "height") facts.push([c.area, round.area]);
  else facts.push([c.height, round.height]);
  if (round.slant) facts.push([c.slant, round.slant]);
  // When the height is what the Builder has to find, the card must not show it: no grid, no height line, and one
  // stock shape whatever the numbers are.
  const hidden = round.ask === "height";
  const [base, height, top] = hidden ? [8, 5, 3] : [round.base, round.height, round.top];
  const svg = grid("ft-plan--card");
  if (hidden) svg.replaceChildren();
  svg.append(
    s("polygon", { points: poly([[0, 0], [base, 0], [top, height]]), class: "ft-plan__tri" }),
  );
  if (!hidden) svg.append(s("line", { x1: X(top), y1: Y(0), x2: X(top), y2: Y(height), class: "ft-plan__h" }));
  return h(
    "div",
    { class: "ft-stack" },
    svg,
    hidden ? h("p", { class: "ft-small" }, t(c.sketch)) : null,
    h("dl", { class: "ft-facts" }, facts.map(([k, v]) =>
      h("div", {}, h("dt", {}, t(k)), h("dd", {}, v, " ", h("small", {}, t(k === c.area ? c.units2 : c.unit)))),
    )),
  );
}

export function builder(round, i, c, { win }) {
  const now = { base: 4, height: 2, top: 0 };
  const say = note();
  const svg = grid("");
  const rect = s("rect", { class: "ft-plan__rect" });
  const left = s("polygon", { class: "ft-plan__corner" });
  const right = s("polygon", { class: "ft-plan__corner" });
  const ghost = s("polygon", { class: "ft-plan__ghost" });
  const tri = s("polygon", { class: "ft-plan__tri" });
  const rise = s("line", { class: "ft-plan__h" });
  const tip = s("circle", { r: 9, class: "ft-plan__tip" });
  svg.append(rect, left, right, ghost, tri, rise, tip);

  function draw() {
    const { base: b, height: k, top: a } = now;
    tri.setAttribute("points", poly([[0, 0], [b, 0], [a, k]]));
    left.setAttribute("points", poly([[0, 0], [0, k], [a, k]]));
    right.setAttribute("points", poly([[b, 0], [b, k], [a, k]]));
    for (const [n, v] of Object.entries({ x: X(0), y: Y(k), width: b * U, height: k * U })) rect.setAttribute(n, v);
    for (const [n, v] of Object.entries({ x1: X(a), x2: X(a), y1: Y(0), y2: Y(k) })) rise.setAttribute(n, v);
    tip.setAttribute("cx", X(a));
    tip.setAttribute("cy", Y(k));
  }
  const change = (key) => (v) => {
    now[key] = v;
    if (key === "base" && now.top > v) now.top = v;
    top.set(now.top, now.base);
    draw();
  };
  const base = slider({ label: c.base, min: 1, max: GRID.w, value: now.base, oninput: change("base") });
  const height = slider({ label: c.height, min: 1, max: GRID.h, value: now.height, oninput: change("height") });
  const top = slider({ label: c.top, min: 0, max: now.base, value: 0, oninput: change("top"), hideValue: true });

  // The top point can also be dragged on the drawing itself.
  const drag = (e) => {
    const box = svg.getBoundingClientRect();
    const x = Math.round((((e.clientX - box.left) / box.width) * W - PAD) / U);
    change("top")(Math.max(0, Math.min(now.base, x)));
  };
  tip.addEventListener("pointerdown", (e) => {
    tip.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  tip.addEventListener("pointermove", (e) => tip.hasPointerCapture(e.pointerId) && drag(e));

  const asks = h("ul", { class: "ft-asks" }, c.asks[i].map((q) => h("li", {}, h("span", {}, t(q)), listen(q))));
  const area = numberBox({ label: c.areaAsk, onenter: () => checkArea() });
  const areaStep = h("div", { class: "ft-stack", hidden: true }, area.el, button(t({ en: "Check", es: "Revisar" }), () => checkArea(), "ft-btn ft-btn--gold"));
  const shapeBtn = button(t(c.checkShape), () => {
    const why = shapeMistake(round, now.base, now.height);
    if (why) return say.set(c.wrong[why]);
    say.set(null);
    base.lock();
    height.lock();
    shapeBtn.hidden = true;
    asks.hidden = true;
    if (round.ask === "height") return reveal();
    areaStep.hidden = false;
    area.input.focus();
  }, "ft-btn ft-btn--gold");

  function checkArea() {
    const why = areaMistake(round, area.get());
    area.bad(Boolean(why));
    if (why) return say.set(c.wrong[why]);
    areaStep.hidden = true;
    reveal();
  }
  function reveal() {
    ghost.setAttribute("points", poly([[0, 0], [round.base, 0], [round.top, round.height]]));
    svg.dataset.state = "reveal";
    base.el.hidden = true;
    height.el.hidden = true;
    say.set(c.reveal, "good", { n: round.area });
    why.replaceChildren(...t(c.why, { b: round.base, h: round.height, n: round.area }));
    why.hidden = false;
    win();
  }
  const why = h("p", { class: "ft-small", hidden: true });
  draw();
  return h("div", { class: "ft-stack" }, svg, asks, h("div", { class: "ft-slides" }, base.el, height.el, top.el), shapeBtn, areaStep, say.el, why);
}
