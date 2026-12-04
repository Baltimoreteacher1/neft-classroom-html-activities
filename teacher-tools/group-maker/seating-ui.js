// Seating chart view (teacher-tools/group-maker/seating-ui.js): draws the chart and handles seat swaps.
import { autoSeat, fitSeats, layoutFor, PRESETS, swapSeats } from "./seating.js";

let selected = -1;

export const podSizes = (state) => state.groups.map((g) => g.length).filter(Boolean);
export const currentLayout = (state, n) =>
  layoutFor(state.preset, n, { cols: state.cols, podSizes: podSizes(state) });

/** Seats everyone by group in the current layout. */
export function reseat(state, ids) {
  selected = -1;
  state.seats = autoSeat(currentLayout(state, ids.length), state.groups, ids);
}

/** Keeps saved seats valid when the student list or layout size changes. */
export function fitState(state, ids) {
  const slots = currentLayout(state, ids.length).slots.length;
  state.seats = fitSeats(state.seats, ids, slots);
}

const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};

function meta(s) {
  const bits = [s.wida ? `L${s.wida}` : "", s.lang].filter(Boolean);
  return bits.join(" - ");
}

function columnTemplate(state, layout) {
  const wide = "minmax(5.5rem, 1fr)";
  if (state.preset === "pairs" || state.preset === "pods") {
    return Array.from({ length: layout.cols }, (_, i) => (i % 3 === 2 ? "1rem" : wide)).join(" ");
  }
  return `repeat(${layout.cols}, ${wide})`;
}

function seatButton(state, ctx, slot, i) {
  const s = ctx.byId.get(state.seats[i]);
  const gi = s ? ctx.groupOf(s.id) : -1;
  const label = s ? s.name : "Empty seat";
  const btn = el("button", { type: "button", className: `gm-seat${s ? "" : " is-empty"}${gi >= 0 ? ` g${gi % 8}` : ""}` });
  btn.setAttribute("aria-pressed", String(selected === i));
  btn.setAttribute("aria-label", `Seat ${i + 1}: ${label}${gi >= 0 ? `, group ${gi + 1}` : ""}. ${selected < 0 ? "Press to pick up" : selected === i ? "Press to put down" : "Press to swap here"}`);
  btn.style.gridRow = String(slot.r + 1);
  btn.style.gridColumn = String(slot.c + 1);
  btn.append(el("span", { textContent: label }));
  if (s) {
    if (meta(s)) btn.append(el("small", { className: "meta", textContent: meta(s) }));
    if (gi >= 0) btn.append(el("small", { textContent: `Group ${gi + 1}` }));
  }
  btn.addEventListener("click", () => {
    if (selected < 0) selected = i;
    else if (selected === i) selected = -1;
    else {
      state.seats = swapSeats(state.seats, selected, i);
      ctx.toast("Swapped seats.");
      selected = -1;
      ctx.save();
    }
    renderSeating(ctx.host, state, ctx);
    ctx.host.querySelectorAll(".gm-seat")[i]?.focus();
  });
  return btn;
}

export function renderSeating(host, state, ctx) {
  ctx.host = host;
  const layout = currentLayout(state, ctx.students.length);
  const presetInputs = PRESETS.map((p) => {
    const input = el("input", { type: "radio", name: "preset", value: p.id, checked: p.id === state.preset });
    input.addEventListener("change", () => {
      state.preset = p.id;
      reseat(state, ctx.students.map((s) => s.id));
      ctx.save();
      renderSeating(host, state, ctx);
    });
    return el("label", {}, input, el("span", { textContent: p.label }));
  });
  const cols = el("select", { className: "tt-field" });
  cols.setAttribute("aria-label", "Desks per row");
  for (let n = 2; n <= 10; n++) cols.append(new Option(`${n} per row`, String(n), false, n === state.cols));
  cols.disabled = state.preset !== "rows";
  cols.addEventListener("change", () => {
    state.cols = Number(cols.value);
    fitState(state, ctx.students.map((s) => s.id));
    ctx.save();
    renderSeating(host, state, ctx);
  });
  const again = el("button", { type: "button", className: "tt-btn", textContent: "Seat by groups" });
  again.addEventListener("click", () => {
    reseat(state, ctx.students.map((s) => s.id));
    ctx.save();
    renderSeating(host, state, ctx);
  });
  const bar = el("div", { className: "gm-seat-bar tt-noprint" }, el("div", { className: "gm-choices", role: "radiogroup" }, ...presetInputs), cols, again);
  bar.firstChild.setAttribute("aria-label", "Seating layout");
  const note = el("p", { className: "tt-note tt-noprint", textContent: "Press a seat, then another seat, to swap them. Seats start grouped, so each group sits together." });
  if (!ctx.students.length) {
    host.replaceChildren(el("div", { className: "tt-empty", textContent: "Add students first, then seat them here." }));
    return;
  }
  const chart = el("div", { className: "gm-chart" }, ...layout.slots.map((slot, i) => seatButton(state, ctx, slot, i)));
  chart.style.gridTemplateColumns = columnTemplate(state, layout);
  host.replaceChildren(bar, note, el("div", { className: "gm-front", textContent: "FRONT OF ROOM" }), chart);
}
