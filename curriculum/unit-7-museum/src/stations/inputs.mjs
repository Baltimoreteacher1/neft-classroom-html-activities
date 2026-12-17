// Answer controls that are ordinary HTML: choices, typed answers, ordering cards and claim sorting.
import { announce, h, iconBtn } from "../dom.mjs";
import { html, text } from "../i18n/i18n.mjs";

let uid = 0;

/** Checking moves focus to the next button; without preventDefault the same key press would also click it. */
function enterOnly(e, onEnter) {
  if (e.key !== "Enter") return;
  e.preventDefault();
  onEnter();
}

export function choiceInput(item, { onEnter }) {
  const name = `m-choice-${++uid}`;
  let picked = null;
  const radios = item.options.map((o) => {
    const input = h("input", { type: "radio", name, value: o.id, onchange: () => {
      picked = o.id;
      if (blank) blank.innerHTML = html(o.text);
    } });
    return { o, input, row: h("label", { class: "option" }, input, h("span", { msg: o.text })) };
  });
  let blank = null;
  const symbol = item.layout === "symbol";
  if (symbol) blank = h("span", { class: "blank", "aria-hidden": "true" }, "?");
  const pair = symbol ? h("p", { class: "compare" }, h("span", { msg: { k: "expr.num", p: { a: item.pair[0] } } }), blank, h("span", { class: "sr-only" }, text("compare.blank")), h("span", { msg: { k: "expr.num", p: { a: item.pair[1] } } })) : null;
  const el = h("fieldset", { class: `options ${symbol ? "symbols" : ""}` }, h("legend", { class: "sr-only" }, text("choice.legend")), pair, h("div", { class: "option-list" }, radios.map((r) => r.row)));
  el.addEventListener("keydown", (e) => enterOnly(e, onEnter));
  return {
    el, value: () => picked, focus: () => radios[0].input.focus(), lock: () => { el.disabled = true; }, unlock: () => { el.disabled = false; },
    mark: (ok) => radios.find((r) => r.o.id === picked)?.row.classList.add(ok ? "is-right" : "is-miss"), clearMarks: () => radios.forEach((r) => r.row.classList.remove("is-right", "is-miss")),
  };
}

export function entryInput(item, { onEnter }) {
  const pair = item.type === "pair";
  const id = `m-entry-${++uid}`;
  const input = h("input", { id, type: "text", class: "entry", autocomplete: "off", autocapitalize: "off", spellcheck: "false", maxlength: 24, "aria-describedby": `${id}-tip`, "data-nsr-ignore": true });
  input.addEventListener("keydown", (e) => enterOnly(e, onEnter));
  const type = (c) => () => {
    const [a, b] = [input.selectionStart ?? input.value.length, input.selectionEnd ?? input.value.length];
    input.setRangeText(c, a, b, "end");
    input.focus();
  };
  const key = (c, label) => h("button", { type: "button", class: "key", "aria-label": text(label), onclick: type(c) }, c);
  const unit = item.unit ? h("span", { class: "unit", msg: item.unit }) : null;
  const el = h("div", { class: "entry-row" }, h("label", { for: id, msg: pair ? "entry.pair" : "entry.number" }), h("div", { class: "entry-line" }, input, unit, key("−", "key.minus"), pair ? key(", ", "key.comma") : key("/", "key.slash")), h("p", { id: `${id}-tip`, class: "tip", msg: pair ? "entry.pair.tip" : "entry.number.tip" }));
  return { el, value: () => input.value, focus: () => input.focus(), lock: () => { input.readOnly = true; el.classList.add("locked"); }, unlock: () => { input.readOnly = false; el.classList.remove("locked"); input.select(); }, mark: (ok) => input.classList.toggle("is-right", ok), clearMarks: () => input.classList.remove("is-right") };
}

/** Cards in a row. Drag a card, use its arrow buttons, or press the arrow keys while it has focus. */
export function orderInput(item) {
  let list = item.cards.map((c, i) => ({ id: i, q: c.q, as: c.as }));
  const el = h("div", { class: "order" });
  const row = h("ol", { class: "order-row", "aria-label": text(item.up ? "order.up" : "order.down") });
  el.append(h("p", { class: "ends" }, h("span", { msg: item.up ? "order.least" : "order.greatest" }), h("span", { msg: item.up ? "order.greatest" : "order.least" })), row);
  let locked = false;
  const name = (c) => text({ k: "expr.num", p: { a: c } });
  function move(id, by, refocus = true) {
    const i = list.findIndex((c) => c.id === id);
    const j = i + by;
    if (locked || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    paint();
    if (refocus) row.querySelector(`[data-card="${id}"]`).focus();
    announce(text({ k: "order.moved", p: { a: list[j], n: j + 1, t: list.length } }));
  }
  function paint(symbol = null) {
    row.replaceChildren(...list.map((c, i) => {
      const card = h("li", { class: "card", tabindex: locked ? null : 0, "data-card": c.id, role: "group", "aria-roledescription": text("order.card"), "aria-label": text({ k: "order.at", p: { a: c, n: i + 1, t: list.length } }) },
        h("span", { class: "card-num", msg: { k: "expr.num", p: { a: c } } }),
        locked ? null : h("span", { class: "card-moves" }, iconBtn("left", { k: "order.earlier", p: { a: c } }, () => move(c.id, -1, false), "mini", { disabled: i === 0 }), iconBtn("right", { k: "order.later", p: { a: c } }, () => move(c.id, 1, false), "mini", { disabled: i === list.length - 1 })),
        symbol && i < list.length - 1 ? h("span", { class: "snap-sign", "aria-hidden": "true" }, symbol) : null);
      card.addEventListener("keydown", (e) => {
        if (e.target !== card) return;
        const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
        if (by) {
          move(c.id, by);
          e.preventDefault();
        }
      });
      card.addEventListener("pointerdown", (e) => {
        if (locked || e.target.closest("button")) return;
        e.preventDefault();
        card.focus();
        const follow = (ev) => {
          const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.(".card");
          if (!over || over.parentElement !== row) return;
          const to = list.findIndex((x) => String(x.id) === over.dataset.card);
          const from = list.findIndex((x) => x.id === c.id);
          if (to !== from) move(c.id, to > from ? 1 : -1);
        };
        const stop = () => {
          removeEventListener("pointermove", follow);
          removeEventListener("pointerup", stop);
          removeEventListener("pointercancel", stop);
        };
        addEventListener("pointermove", follow);
        addEventListener("pointerup", stop);
        addEventListener("pointercancel", stop);
      });
      return card;
    }));
  }
  paint();
  return { el, value: () => list.map((c) => c.q), text: () => list.map(name).join(", "), focus: () => row.firstElementChild.focus(), lock: () => { locked = true; paint(); }, unlock: () => { locked = false; paint(); }, mark: (ok) => { if (ok) { locked = true; paint(item.up ? "<" : ">"); } el.classList.toggle("is-right", ok); }, clearMarks: () => el.classList.remove("is-right") };
}

export function sortInput(item) {
  const marks = {};
  const rows = item.cards.map((c) => {
    const name = `m-claim-${++uid}`;
    const opt = (v, key) => h("label", { class: "tf" }, h("input", { type: "radio", name, onchange: () => { marks[c.id] = v; } }), h("span", { msg: key }));
    return { c, el: h("fieldset", { class: "claim" }, h("legend", { msg: c.text }), h("div", { class: "tf-row" }, opt(true, "claims.true"), opt(false, "claims.false"))) };
  });
  const el = h("div", { class: "claims" }, rows.map((r) => r.el));
  return {
    el, value: () => ({ ...marks }), focus: () => el.querySelector("input").focus(), lock: () => rows.forEach((r) => { r.el.disabled = true; }), unlock: () => rows.forEach((r) => { r.el.disabled = false; }),
    mark: (ok, result) => rows.forEach((r) => { const miss = result?.missed?.includes(r.c.id); r.el.classList.toggle("is-miss", !!miss); r.el.classList.toggle("is-right", ok); if (miss) r.el.querySelector("legend").append(h("span", { class: "flag", msg: "claims.look" })); }),
    clearMarks: () => rows.forEach((r) => { r.el.classList.remove("is-miss", "is-right"); r.el.querySelector(".flag")?.remove(); }),
  };
}
