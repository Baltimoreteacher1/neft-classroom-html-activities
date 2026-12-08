// WIDA 1-6 ladders: past reported levels, the latest one, the teacher's target and, only when validated, the
// engine's estimate and 80% range. A row of four for the selected student (Overview, Growth) and a closed
// disclosure of small ones for the class (Student profiles). Values are the studio's; words and names are DOM.
import { startsNewLine } from "../charts.js";
import { h } from "../dom.js";
import { DOMAINS } from "../rules.js";

const BADGE = {
  validated: ["Validated", "is-validated"],
  descriptive: ["Descriptive only", "is-insufficient"],
  none: ["Not reported", "is-insufficient"],
};

/** The view model values and the same facts as a sentence. */
function ladderData(ws, student, domain) {
  const target = ws.state.targets?.[domain] ?? null;
  const f = ws.forecast(student, domain, target);
  const series = f.series;
  const last = series.at(-1) || null;
  const history = [];
  const words = [];
  series.forEach((p, i) => {
    const year = Number(p.year.slice(0, 4));
    // level 0 is a visible gap: levels are never joined across the scale reset or a cut-score change.
    if (i && startsNewLine(series[i - 1], p)) {
      history.push({ year, level: 0 });
      words.push("(not comparable across this point)");
    }
    if (p !== last) history.push({ year, level: p.level });
    words.push(`${p.year}: ${p.level.toFixed(1)}`);
  });
  const valid = f.status === "validated" && Boolean(f.numbers) && Boolean(last);
  const status = valid ? "validated" : last ? "descriptive" : "none";
  const [estimate, low, high] = valid ? [f.numbers.expected, ...f.numbers.interval80] : [0, 0, 0];
  const text = [
    last ? `Reported levels: ${words.join(", ")}.` : "No reported level on file.",
    valid
      ? `Model estimate for ${f.targetYear}: ${estimate.toFixed(1)}, 80% range ${low.toFixed(1)} to ${high.toFixed(1)} — a range, not a promise.`
      : "",
    target == null ? "" : `Teacher target ${target.toFixed(1)}.`,
  ]
    .filter(Boolean)
    .join(" ");
  const bind = {
    domain: domain.toLowerCase(),
    status,
    current: last?.level ?? 0,
    estimate,
    low,
    high,
    target: target ?? 0,
    hasForecast: valid,
    history,
  };
  return { bind, status, last, text };
}

function tile(ctx, ws, student, domain, compact, drop) {
  const d = ladderData(ws, student, domain);
  const [word, tone] = BADGE[d.status];
  const host = h("div", { class: "pi-rive pi-rive-ladder" });
  const scale = h("div", { class: "pi-ladder-scale", "aria-hidden": "true" });
  for (let v = 6; v >= 1; v--) scale.append(h("span", { style: `top:${((6 - v) / 5) * 100}%` }, String(v)));
  host.append(scale);
  const el = h(
    "div",
    { class: "pi-ladder", role: "group", "aria-label": `${domain} ladder`, "data-domain": domain },
    h(
      "p",
      { class: "pi-ladder-head" },
      h("strong", {}, domain),
      " ",
      h("span", { class: "pi-ladder-now" }, d.last ? d.last.level.toFixed(1) : "—"),
    ),
    h("span", { class: `pi-chip ${tone}`, "data-ladder-status": d.status }, word),
    host,
    h("p", { class: compact ? "pi-ladder-sr" : "pi-ladder-text fine" }, d.text),
  );
  const mount = () =>
    ctx.mount(host, { id: "level-ladder", bind: d.bind, label: `${domain} ladder`, fallback: drop });
  return { el, mount };
}

/** Four ladders for one student. The caller inserts the node and then calls start(). */
function row(ctx, ws, student, compact, drop) {
  const tiles = DOMAINS.map((d) => tile(ctx, ws, student, d, compact, drop));
  return { el: h("div", { class: "pi-ladder-row" }, tiles.map((t) => t.el)), start: () => tiles.forEach((t) => t.mount()) };
}

const KEY_TEXT =
  "Solid dot: latest reported level. Faint dots: earlier years, with a gap where results are not comparable. Dotted line: teacher target. Hollow ring and hatched band appear only for a validated forecast: a range, not a promise.";

function single(ctx, place) {
  const { ws } = ctx;
  const student = ws.student();
  if (!student) return;
  const section = h("section", { class: "pi-ladders pi-rive-ui", "aria-label": `Level ladders for ${student.name}` });
  const r = row(ctx, ws, student, false, () => section.remove());
  section.append(h("h3", { class: "pi-h" }, `Level ladders: ${student.name}`), r.el, h("p", { class: "fine" }, KEY_TEXT));
  place(section);
  r.start();
}

function classLadders(ctx, panel) {
  const { ws } = ctx;
  const body = h("div", {});
  const box = h(
    "details",
    { class: "pi-card pi-ladders pi-ladders-class pi-rive-ui", open: ws.sub.classLadders ? "" : null },
    h("summary", {}, "Show level ladders for the class"),
    h("p", { class: "fine" }, KEY_TEXT),
    body,
  );
  const fill = () => {
    if (!box.open || body.childElementCount) return;
    const rows = ws.students.map((st) => {
      const r = row(ctx, ws, st, true, () => box.remove());
      body.append(h("h4", { class: "pi-ladder-name" }, st.name), r.el);
      return r;
    });
    for (const r of rows) r.start(); // each graphic still loads only when it scrolls near
  };
  box.addEventListener("toggle", () => {
    ws.sub.classLadders = box.open;
    fill();
  });
  panel.append(box);
  fill();
}

export function attach(ctx) {
  const { ws, tab, root } = ctx;
  if (!ws.students.length || root.querySelector(".pi-ladders")) return;
  if (tab === "growth") {
    const before = root.querySelector("#pi-panel .pi-grid-2");
    if (before) single(ctx, (el) => before.before(el));
  } else if (tab === "overview") {
    const after = root.querySelector("#pi-panel .pi-dtiles");
    if (after) single(ctx, (el) => after.after(el));
  } else if (tab === "students" && (ws.sub.studentView || "profile") === "profile") {
    const panel = root.querySelector("#pi-panel > .pi-stack");
    if (panel) classLadders(ctx, panel);
  }
}
