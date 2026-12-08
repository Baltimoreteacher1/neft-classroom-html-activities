// "How sure are we?" for one domain of the selected student: observed levels, and, only when the engine says
// "validated", its estimate and 80% range, beside the teacher's own target. Every number here is the studio's;
// the graphic only places it. All words and axis numbers are DOM. Mounted on Today and Forecasts & scenarios.
import { startsNewLine } from "../charts.js";
import { h, clear } from "../dom.js";
import { nextYear } from "../forecast.js";
import { DOMAINS } from "../rules.js";
import { chip } from "../view-common.js";

const STEP_MS = 2400; // mirrors STEP in rive/uncertainty-explorer/explorer.luau
const MIN = 1;
const MAX = 6;
const TARGET_TABLES = new Set(["forecast", "targets"]); // forecast subviews that print the targets
let proven = false; // a graphic has drawn once, so controls need not wait for the next one
let refocus = null;

const range = (f) => `80% range ${f.lo} to ${f.hi} — a range, not a promise`;
const pct = (level) => `${((MAX - level) / (MAX - MIN)) * 100}%`;

/** Everything the graphic and the text need, copied from the engine's answer for one domain. */
function model(ws, student, key) {
  const target = ws.state.targets?.[key] ?? null;
  const f = ws.forecast(student, key, target);
  const series = f.series;
  const years = [];
  if (series.length) {
    for (let y = series[0].year; y <= series.at(-1).year && years.length < 30; y = nextYear(y)) years.push(y);
  }
  const observed = [];
  series.forEach((p, i) => {
    const x = years.indexOf(p.year);
    // y 0 is the gap marker: never one line across the scale reset or a cut-score change.
    if (i && startsNewLine(series[i - 1], p)) observed.push({ x: (observed.at(-1).x + x) / 2, y: 0 });
    observed.push({ x, y: p.level });
  });
  const valid = f.status === "validated" && Boolean(f.numbers) && series.length > 0;
  if (valid) years.push(nextYear(series.at(-1).year));
  const nums = valid
    ? { estimate: f.numbers.expected, low: f.numbers.interval80[0], high: f.numbers.interval80[1] }
    : { estimate: 0, low: 0, high: 0 };
  const text = valid ? { expected: nums.estimate.toFixed(1), lo: nums.low.toFixed(1), hi: nums.high.toFixed(1) } : null;
  return { f, series, years, observed, valid, nums, text, target };
}

function outcomeOf(m, target) {
  if (!m.valid || target == null) return "notApplicable";
  if (m.nums.low > target) return "aboveTarget";
  return m.nums.high < target ? "belowTarget" : "withinRange";
}

const OUTCOME_TEXT = {
  aboveTarget: "The whole 80% range is above this target.",
  withinRange: "This target sits inside the 80% range: either side of it is possible.",
  belowTarget: "The whole 80% range is below this target.",
  notApplicable: "",
};

const bindOf = (m, key) => ({
  observed: m.observed,
  ...m.nums,
  target: m.target ?? 0,
  hasTarget: m.target != null,
  scaleMin: MIN,
  scaleMax: MAX,
  hasForecast: m.valid,
  showRange: m.valid,
  domain: key.toLowerCase(),
  status: m.valid ? "validated" : m.series.length ? "descriptive" : "none",
  outcome: outcomeOf(m, m.target),
});

function summary(m) {
  if (!m.series.length) return "No reported level is on file for this domain.";
  const seen = m.series
    .map((p, i) => `${i && startsNewLine(m.series[i - 1], p) ? "(not comparable with the result before) " : ""}${p.year}: ${p.level.toFixed(1)}`)
    .join("; ");
  const model = m.valid ? ` Model estimate for ${m.years.at(-1)}: ${m.text.expected}. ${range(m.text)}.` : "";
  return `Observed reported levels. ${seen}.${model}`;
}

const key = (kind, words) => h("li", {}, h("span", { class: `pi-ux-swatch is-${kind}`, "aria-hidden": "true" }), words);

function build(ws, ctx, anchor) {
  const student = ws.student();
  if (!student) return;
  const first = DOMAINS.find((d) => model(ws, student, d).valid) || DOMAINS[0];
  let domain = DOMAINS.includes(ws.sub.uxDomain) ? ws.sub.uxDomain : first;
  let m = model(ws, student, domain);
  let handle = null;
  let timers = [];

  const title = h("h4", { class: "pi-ux-title" });
  const picker = h("div", { class: "pi-seg pi-ux-domains", role: "group", "aria-label": "Domain to look at" });
  const status = h("p", { class: "pi-ux-status" });
  const host = h("div", { class: "pi-rive pi-rive-uncertainty" });
  const plot = h("div", { class: "pi-ux-plot" });
  const strip = h("div", { class: "pi-ux-strip", "aria-hidden": "true" });
  const tip = h("p", { class: "pi-ux-tip", role: "status" });
  const band = h("button", { type: "button", class: "pi-ux-band" });
  const years = h("div", { class: "pi-ux-years", "aria-hidden": "true" });
  const legend = h("ul", { class: "pi-ux-key" });
  const facts = h("p", { class: "pi-ux-facts fine" });
  const why = h("p", { class: "pi-note pi-ux-why" });
  const targetBox = h("div", { class: "pi-ux-target" });
  const caption = h("p", { class: "pi-ux-caption", role: "status" });
  const walk = h("button", { type: "button", class: "btn small", "data-ux-walk": "" }, "Walk me through it");
  const wrap = h(
    "div",
    { class: `pi-ux pi-rive-ui${proven ? "" : " is-waiting"}`, role: "group", "aria-label": "How sure are we, one domain" },
    title,
    picker,
    status,
    h("div", { class: "pi-ux-stage" }, host),
    years,
    tip,
    legend,
    facts,
    why,
    targetBox,
    h("div", { class: "pi-ux-walk" }, walk, caption),
  );

  for (let v = MIN; v <= MAX; v++) plot.append(h("span", { class: "pi-ux-level", style: `top:${pct(v)}`, "aria-hidden": "true" }, String(v)));
  plot.append(strip, band);
  host.append(plot);

  const say = (on) => (tip.textContent = on && m.valid ? `${range(m.text)}.` : "");
  band.addEventListener("focus", () => say(true));
  band.addEventListener("pointerenter", () => say(true));
  band.addEventListener("click", () => say(true));
  band.addEventListener("blur", () => say(false));
  band.addEventListener("pointerleave", () => say(document.activeElement === band));

  // ---- target: live while moving, saved on release or key step ------------------------------------------
  const sentence = h("p", { class: "fine pi-ux-outcome" });
  let slider = null;
  let output = null;

  const targetKey = key("target", "Teacher target");

  function preview(value) {
    m = { ...m, target: value };
    targetKey.hidden = value == null;
    handle?.update({ target: value ?? 0, hasTarget: value != null, outcome: outcomeOf(m, value) });
    strip.hidden = value == null;
    if (value != null) strip.style.top = pct(value);
    if (slider && value != null) {
      slider.value = String(value);
      slider.setAttribute("aria-valuetext", `level ${value.toFixed(1)}`);
      output.textContent = value.toFixed(1);
    }
    sentence.textContent = OUTCOME_TEXT[outcomeOf(m, value)];
  }

  function commit(value, focus) {
    ws.state.targets ||= {};
    if (value == null) delete ws.state.targets[domain];
    else ws.state.targets[domain] = value;
    ws.save();
    if (ctx.tab === "forecasts" && TARGET_TABLES.has(ws.sub.forecasts)) {
      refocus = focus; // those tables print the target, so they are redrawn
      ws.rerender();
      return;
    }
    preview(value);
  }

  function targetControls() {
    clear(targetBox);
    slider = output = null;
    if (m.target == null) {
      const latest = m.series.at(-1)?.level;
      if (latest == null) return;
      const start = Math.round(latest * 10) / 10;
      const add = h("button", { type: "button", class: "btn small ghost", "data-ux-add": "" }, `Set a ${domain} target, starting at ${start.toFixed(1)}`);
      add.addEventListener("click", () => {
        commit(start, "slider");
        if (add.isConnected) {
          targetControls();
          preview(start);
          slider.focus();
        }
      });
      targetBox.append(h("p", { class: "fine" }, "No target set."), add);
      return;
    }
    output = h("output", { for: "piUxTarget" });
    slider = h("input", { id: "piUxTarget", type: "range", min: MIN, max: MAX, step: 0.1, value: m.target });
    slider.addEventListener("input", () => preview(Number(slider.value)));
    slider.addEventListener("change", () => commit(Number(slider.value), "slider"));
    const remove = h("button", { type: "button", class: "linkish", "data-ux-remove": "" }, "Remove target");
    remove.addEventListener("click", () => {
      commit(null, "add");
      if (remove.isConnected) {
        m = { ...m, target: null };
        targetControls();
        targetBox.querySelector("button")?.focus();
      }
    });
    targetBox.append(
      h("label", { for: "piUxTarget" }, `Teacher target for ${domain} (every student): `, output),
      slider,
      sentence,
      remove,
    );
  }

  const levelAt = (event) => {
    const box = plot.getBoundingClientRect();
    const raw = MAX - ((event.clientY - box.top) / box.height) * (MAX - MIN);
    return Math.round(Math.min(MAX, Math.max(MIN, raw)) * 10) / 10;
  };
  let dragFrom = null;
  strip.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    dragFrom = m.target;
    strip.setPointerCapture(e.pointerId);
  });
  strip.addEventListener("pointermove", (e) => {
    if (dragFrom != null) preview(levelAt(e));
  });
  strip.addEventListener("pointerup", () => {
    if (dragFrom == null) return;
    const changed = m.target !== dragFrom;
    dragFrom = null;
    if (changed) commit(m.target, "slider");
  });
  strip.addEventListener("pointercancel", () => {
    if (dragFrom != null) preview(dragFrom);
    dragFrom = null;
  });

  // ---- text around the graphic ---------------------------------------------------------------------------
  function stop() {
    for (const t of timers) clearTimeout(t);
    timers = [];
    caption.textContent = "";
  }

  function describe() {
    stop();
    say(false);
    title.textContent = `${domain} levels for ${student.name}`;
    clear(status).append(chip(m.f.status));
    clear(years);
    const span = m.years.length - 1;
    m.years.forEach((y, i) => years.append(h("span", { style: `left:${span ? (i / span) * 100 : 50}%` }, y.slice(2))));
    clear(legend).append(key("observed", "Observed"));
    if (m.valid) legend.append(key("model", "Model estimate"), key("range", "80% range"));
    legend.append(targetKey);
    facts.textContent = summary(m);
    why.textContent = m.valid ? "" : `No forecast drawn: ${m.f.plain}`;
    why.hidden = m.valid;
    band.hidden = !m.valid;
    if (m.valid) {
      band.style.top = pct(m.nums.high);
      band.style.height = `${((m.nums.high - m.nums.low) / (MAX - MIN)) * 100}%`;
      band.setAttribute("aria-label", `${range(m.text)}.`);
    }
    walk.disabled = !m.series.length;
    targetControls();
    preview(m.target);
  }

  walk.addEventListener("click", () => {
    stop();
    handle?.update({ explain: true });
    const lines = m.valid
      ? [
          "1 of 3. Observed: the solid line is what the score reports say.",
          `2 of 3. Model estimate for ${m.years.at(-1)}: ${m.text.expected}, the hollow ring on the dashed line.`,
          `3 of 3. ${range(m.text)}.`,
        ]
      : [`Observed: the solid line is what the score reports say. No estimate or range is drawn. ${m.f.plain}`];
    lines.forEach((line, i) => timers.push(setTimeout(() => (caption.textContent = line), i * STEP_MS)));
  });

  function choose(next) {
    domain = next;
    ws.sub.uxDomain = next;
    m = model(ws, student, domain);
    for (const b of picker.children) b.setAttribute("aria-pressed", String(b.textContent === domain));
    handle?.update(bindOf(m, domain));
    describe();
  }
  for (const d of DOMAINS) {
    const b = h("button", { type: "button", class: "btn small ghost", "aria-pressed": String(d === domain) }, d);
    b.addEventListener("click", () => choose(d));
    picker.append(b);
  }

  anchor.append(wrap);
  handle = ctx.mount(host, {
    id: "uncertainty-explorer",
    bind: bindOf(m, domain),
    label: "One domain: observed levels, with any validated estimate, range and target",
    fallback: () => wrap.remove(),
  });
  describe();
  handle.ready.then((ok) => {
    if (!ok) return;
    proven = true;
    wrap.classList.remove("is-waiting");
  });
  if (refocus && proven) {
    (refocus === "slider" ? slider : targetBox.querySelector("button"))?.focus();
    refocus = null;
  }
}

export function attach(ctx) {
  const { ws, tab, root } = ctx;
  const anchor =
    tab === "today" ? root.querySelector("section.pi-q-sure") : tab === "forecasts" ? root.querySelector("#pi-panel > div") : null;
  if (!anchor || !ws.students.length || anchor.querySelector(".pi-ux")) return;
  build(ws, ctx, anchor);
}
