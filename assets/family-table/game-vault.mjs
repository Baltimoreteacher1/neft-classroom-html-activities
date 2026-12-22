// Play: the two-person vault. The Guide holds the numbers, the Builder asks for each one by its math name.
import { vaultMistake, wrongSlots } from "./deals.mjs";
import { button, h, note, numberBox, s, t, wait } from "./kit.mjs";
import { listen } from "./voice.mjs";

function door() {
  const ticks = Array.from({ length: 24 }, (_, i) =>
    s("line", {
      x1: 0, y1: -58, x2: 0, y2: i % 6 ? -53 : -48,
      transform: `rotate(${i * 15})`, class: "ft-vault__tick",
    }),
  );
  const bolts = [[-112, -72], [112, -72], [-112, 72], [112, 72]].map(([x, y]) =>
    s("circle", { cx: x, cy: y, r: 7, class: "ft-vault__bolt" }),
  );
  const spokes = [0, 60, 120].map((a) =>
    s("rect", { x: -40, y: -5, width: 80, height: 10, rx: 5, transform: `rotate(${a})` }),
  );
  return s(
    "svg",
    { viewBox: "-140 -100 280 200", class: "ft-vault__door", "aria-hidden": "true" },
    s("rect", { x: -136, y: -96, width: 272, height: 192, rx: 18, class: "ft-vault__plate" }),
    s("rect", { x: -124, y: -84, width: 248, height: 168, rx: 12, class: "ft-vault__inset" }),
    bolts,
    s("circle", { r: 64, class: "ft-vault__ring" }),
    ticks,
    s("g", { class: "ft-vault__wheel" }, spokes, s("circle", { r: 15, class: "ft-vault__hub" })),
  );
}

/** The expression with each hole filled by make(slot). */
const row = (round, make) =>
  h(
    "div",
    { class: "ft-expr" },
    round.tokens.map((k) =>
      k.slot
        ? h("span", { class: k.sup ? "ft-expr__sup" : "ft-expr__slot" }, make(k.slot))
        : h("span", { class: k.gap ? "ft-expr__op is-gap" : "ft-expr__op" }, k.text),
    ),
  );

export const guideCard = (round, _i, c) =>
  h(
    "dl",
    { class: "ft-facts" },
    Object.entries(round.parts).map(([k, v]) =>
      h("div", {}, h("dt", {}, t(c.slots[k].name)), h("dd", {}, v)),
    ),
  );

const RAISED = { 2: "²", 3: "³", 4: "⁴" };
function worked(round) {
  const p = round.parts;
  if (round.kind === "power")
    return `${p.base}${RAISED[p.exponent]} = ${Array(p.exponent).fill(p.base).join(" × ")} = ${round.value.toLocaleString("en-US")}`;
  if (round.kind === "order") {
    const pow = p.base ** p.exponent;
    const times = p.factor * (p.first - p.second);
    return `${p.base}${RAISED[p.exponent]} + ${p.factor} × (${p.first} − ${p.second}) = ${pow} + ${times} = ${round.value}`;
  }
  return `${p.coefficient} × ${p.x} + ${p.constant} = ${p.coefficient * p.x} + ${p.constant} = ${round.value}`;
}

export function builder(round, _i, c, { win }) {
  const say = note();
  const askLine = h("div", { class: "ft-ask" });
  const boxes = {};
  const showAsk = (slot) => {
    if (askLine.dataset.slot === slot) return;
    askLine.dataset.slot = slot;
    askLine.replaceChildren(
      h("p", { class: "ft-ask__q" }, t(c.slots[slot].ask)),
      listen(c.slots[slot].ask),
    );
  };
  const expr = row(round, (slot) => {
    const box = numberBox({ label: c.slots[slot].name, hideLabel: true, onenter: () => setNumbers() });
    box.input.addEventListener("focus", () => showAsk(slot));
    boxes[slot] = box;
    return box.el;
  });
  const vault = h(
    "div",
    { class: "ft-vault" },
    h("div", { class: "ft-vault__inside" }, h("p", { class: "ft-vault__proof" }, worked(round))),
    door(),
  );
  vault.firstChild.hidden = true;

  const code = numberBox({ label: c.code, onenter: () => open() });
  const codeStep = h(
    "div",
    { class: "ft-stack", hidden: true },
    h("p", { class: "ft-small" }, t(c.codeNote)),
    code.el,
    button(t(c.open), () => open(), "ft-btn ft-btn--gold"),
  );
  const setBtn = button(t(c.set), () => setNumbers(), "ft-btn ft-btn--gold");

  function setNumbers() {
    const entered = {};
    for (const k of Object.keys(boxes)) entered[k] = boxes[k].get();
    const empty = Object.keys(boxes).find((k) => entered[k] == null);
    const wrong = wrongSlots(round, entered);
    for (const k of Object.keys(boxes)) boxes[k].bad(entered[k] != null && wrong.includes(k));
    const bad = empty ?? wrong[0];
    if (bad) {
      say.set(empty ? c.slotEmpty : c.slotWrong, "try", { q: c.slots[bad].ask });
      boxes[bad].input.focus();
      return;
    }
    for (const b of Object.values(boxes)) b.input.readOnly = true;
    askLine.hidden = true;
    setBtn.hidden = true;
    say.set(null);
    vault.dataset.state = "set";
    codeStep.hidden = false;
    code.input.focus();
  }
  async function open() {
    const got = code.get();
    const why = vaultMistake(round, got);
    if (why) {
      code.bad(true);
      vault.dataset.shake = "";
      setTimeout(() => delete vault.dataset.shake, 420);
      return say.set(c.wrong[why]);
    }
    code.bad(false);
    codeStep.hidden = true;
    expr.hidden = true;
    say.set(null);
    vault.dataset.state = "open";
    vault.firstChild.hidden = false;
    await wait(900);
    win();
  }
  showAsk(round.tokens.find((k) => k.slot).slot);
  return h("div", { class: "ft-stack" }, vault, expr, askLine, setBtn, codeStep, say.el);
}
