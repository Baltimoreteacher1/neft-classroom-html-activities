/** Ratios: build batches, fill the table, and watch the graph. All three show the same ratio. */
import { $, app, calm, changed, readWhole } from "./core.js";
import { checkRatioCell, makeTable, RATIOS } from "./lab-math.js";
import { openLesson } from "./lesson.js";
import { graph } from "./pictures.js";
import { say } from "./practice.js";
import { batches } from "./ratio-art.js";
import { walkRatio } from "./walk.js";

let lesson = null;
const closeRatio = () => lesson?.close(false);
const most = () => app.state.table.times[3];
const ratioValue = (r, c) => RATIOS[app.state.table.story][r] * app.state.table.times[c];

function drawGraph() {
  const { t, state } = app;
  const { times, story } = state.table;
  const [x, y] = RATIOS[story];
  const k = state.batches;
  const points = [0, 1, 2, 3].filter((c) => state.right[c]).map((c) => [ratioValue(0, c), ratioValue(1, c)]);
  const names = t.stories[story].slice(1);
  const label = t.graph(names[0], names[1], points.map((p) => `(${p})`).join(" "));
  $("graph").innerHTML = graph(points, [x * times[3], y * times[3]], state.right.every(Boolean), names, label, [x * k, y * k]);
}
function drawBatches(was = app.state.batches) {
  const { t, state } = app;
  const { story, times } = state.table;
  const k = state.batches;
  const [x, y] = RATIOS[story];
  const short = (r) => t.stories[story][r + 1].replace(/ \(.*/, "");
  $("batches").innerHTML = batches(story, RATIOS[story], k);
  $("batch-say").textContent = t.batchSay(k, x, y, short(0), short(1));
  $("batch-less").disabled = k <= 1;
  $("batch-more").disabled = k >= most();
  for (const row of $("ratio-table").rows) [...row.cells].forEach((el, i) => el.classList.toggle("now", i > 0 && times[i - 1] === k));
  drawGraph();
  if (k > was && !calm()) $("batches").querySelector(".group:last-child").animate([{ transform: "scale(.6) translateY(-14px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.2,.9,.3,1.3)" });
}
function addBatch(by) {
  const was = app.state.batches;
  app.state.batches = Math.min(most(), Math.max(1, was + by));
  drawBatches(was);
  // A disabled button drops the focus, so hand it to the other one.
  if (document.activeElement === document.body) $(by > 0 ? "batch-less" : "batch-more").focus();
  lesson?.changed();
  changed();
}
/** The batch builder, as the picture the guided steps work with. */
const builder = {
  get: () => ({ batches: app.state.batches }),
  set({ batches }) {
    const was = app.state.batches;
    app.state.batches = Math.min(most(), batches);
    drawBatches(was);
  },
  point() {},
  frame: () => $("builder"),
  coach(selector) {
    for (const id of ["batch-less", "batch-more"]) $(id).classList.toggle("coach", selector === `#${id}`);
  },
};
$("batch-more").addEventListener("click", () => addBatch(1));
$("batch-less").addEventListener("click", () => addBatch(-1));

export function drawRatio() {
  const { t, state } = app;
  const { story, times, blank } = state.table;
  const [title, ...names] = t.stories[story];
  $("story").textContent = title;
  const rows = [0, 1].map(
    (r) =>
      `<tr><th scope="row">${names[r]}</th>${times
        .map((_, c) =>
          c && blank[c] === r
            ? `<td class="${state.right[c] ? "ok" : ""}"><input id="cell-${c}" inputmode="numeric" autocomplete="off" maxlength="4" value="${state.cells[c]}" aria-label="${t.cell(names[r], names[1 - r], ratioValue(1 - r, c))}"></td>`
            : `<td>${ratioValue(r, c)}</td>`,
        )
        .join("")}</tr>`,
  );
  $("ratio-table").innerHTML = `${rows.join("")}<tr class="times" id="times"${state.right.every(Boolean) ? "" : " hidden"}><th scope="row">${t.times}</th>${times.map((k) => `<td>× ${k}</td>`).join("")}</tr>`;
  for (const c of [1, 2, 3]) {
    const el = $(`cell-${c}`);
    el.addEventListener("input", () => {
      state.cells[c] = el.value.replace(/\D/g, "").slice(0, 4);
      if (state.right[c]) {
        state.right[c] = false;
        drawGraph();
      }
      el.parentElement.classList.remove("ok", "no");
      el.removeAttribute("aria-invalid");
      changed();
    });
  }
  $("ratio-say").hidden = true;
  closeRatio();
  state.batches = Math.min(state.batches, most());
  drawBatches();
}
$("ratio-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const { t, state } = app;
  let first = null;
  for (const c of [1, 2, 3]) {
    const el = $(`cell-${c}`);
    const v = readWhole(el);
    const res = v === null ? { ok: false, tip: t.ratioBlank } : checkRatioCell(state.table, state.table.blank[c], c, v, t);
    state.right[c] = res.ok;
    el.parentElement.classList.toggle("ok", res.ok);
    el.parentElement.classList.toggle("no", !res.ok);
    el.setAttribute("aria-invalid", String(!res.ok));
    if (!res.ok && !first) first = { el, tip: res.tip };
  }
  drawGraph();
  if (first) {
    say($("ratio-say"), false, t.notYet, first.tip);
    first.el.focus();
  } else {
    $("times").hidden = false;
    say($("ratio-say"), true, t.correct, t.ratioDone);
  }
  changed();
});
$("ratio-open").addEventListener("click", () => {
  const { table, right } = app.state;
  const c = [1, 2, 3].find((x) => !right[x]) || 1;
  closeRatio();
  const cell = $(`cell-${c}`).parentElement;
  cell.classList.add("look");
  lesson = openLesson({
    id: "ratio-walk",
    scenes: walkRatio(table, c, app.t),
    stage: builder,
    opener: $("ratio-open"),
    onClose: () => {
      lesson = null;
      cell.classList.remove("look");
    },
  });
});
$("ratio-next").addEventListener("click", () => {
  Object.assign(app.state, { table: makeTable((app.state.table.story + 1) % RATIOS.length), cells: ["", "", "", ""], right: [true, false, false, false], batches: 1 });
  drawRatio();
  changed();
});
