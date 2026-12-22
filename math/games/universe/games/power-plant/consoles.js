// Power Plant — the machine faces. At a console the camera frames the machine and
// its face opens beside it: slots engraved in the expression, coils to seat, one
// brass lever. The student writes every number. A face never prints what a
// setting will produce: the structure shows that.

import { el } from "../../runtime/chrome.js";
import { evaluate, factors, leftToRight, legalClamp, power, show, workOf } from "./math.js";
import { deviceOf, machineOf } from "./rules.js";

/** A whole number a student typed, or null. */
export const whole = (text, lo = 0, hi = 999999) => {
  const v = String(text).trim();
  if (!/^\d{1,6}$/.test(v)) return null;
  const n = Number(v);
  return n >= lo && n <= hi ? n : null;
};

/** A slot cut into the machine. */
function slot(label, value = "", cls = "") {
  return el(`input.slot${cls}`, {
    type: "text",
    inputmode: "numeric",
    autocomplete: "off",
    maxlength: 6,
    value,
    "aria-label": label,
  });
}

const note = (text = "") => el("p.says", { role: "status" }, text);
const lever = (label, pull) => el("button.lever", { type: "button", on: { click: pull } }, label);
const badge = (text) => el("p.gauge", null, text);

/** Coils seated on a rail: a count, with no numbers on it. */
function rail(n) {
  const row = el("div.rail", { "aria-hidden": "true" });
  for (let i = 0; i < n; i++) row.append(el("span.coil"));
  return row;
}

/** Open a face at a machine. `anchor` is where it stands in the world. */
function face(g, anchor, title, build) {
  g.anchor = { x: anchor.x, y: anchor.y };
  g.openPanel(title, (body) => {
    build(body);
    // Enter pulls the lever, as a key in the machine would.
    body.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
      e.preventDefault();
      body.querySelector(".lever")?.click();
    });
  });
  g.rigUp();
  const first = g.$("panel").querySelector("input, .plate, .lever");
  first?.focus({ preventScroll: true });
}

/**
 * A setting missed: before the machine runs again, the student works out what that
 * setting made, one coil or one operation at a time.
 */
function openReset(g, m, typed = [], hint = "") {
  const jam = m.jam;
  const n = workOf(jam).length;
  face(g, m, g.t("resetTitle"), (body) => {
    const says = note(hint);
    const math = el("div.engraved");
    if (jam.tokens) math.append(show(jam.tokens, jam.group));
    else math.append(String(jam.base), el("sup", null, String(jam.exp)));
    const boxes = Array.from({ length: n }, (_, i) =>
      slot(g.t(jam.tokens ? "resetOp" : "resetCoil", { n: i + 1 }), typed[i] ?? ""),
    );
    const row = el(
      "div.steps",
      null,
      boxes.map((b, i) =>
        el("label.step", null, el("span", { "aria-hidden": "true" }, jam.tokens ? `${g.t("step")} ${i + 1}` : `×${jam.base}`), b),
      ),
    );
    body.append(
      el("p.says", null, g.t(jam.tokens ? "resetNoteOps" : "resetNoteExp")),
      math,
      row,
      says,
      lever(g.t("resetGo"), () => {
        const work = boxes.map((b) => whole(b.value));
        if (work.some((v) => v === null)) {
          says.textContent = g.t("resetFill");
          return;
        }
        const text = boxes.map((b) => b.value);
        g.closePanel();
        g.decide(
          "work",
          { en: `Worked it out: ${work.join(", ")}`, es: `Lo calculó: ${work.join(", ")}` },
          { type: "clear", id: m.id, work },
          { mechanic: jam.tokens ? "order-of-operations" : "exponent-power" },
        );
        let now = machineOf(g.world, m.id);
        if (now.jam) return openReset(g, now, text, g.caption?.text || "");
        // Worked out: the machine takes its new numbers, and its face opens again.
        g.sync();
        now = machineOf(g.world, m.id);
        if (now.kind === "ops") openSequencer(g, now);
        else openReactor(g, now);
      }),
    );
  });
}

// ---------- reactor ----------
export function openReactor(g, m) {
  if (m.jam) return openReset(g, m);
  const w = g.world;
  const part = m.target === 0; // a feed of the Helix Core: set, do not run
  const core = part ? w.machines.find((x) => x.kind === "combo") : null;
  const need = part ? core.loads[deviceOf(w, "core").phaseIndex] : deviceOf(w, m.drives).need;
  const min = m.minExp ?? 1;
  face(g, m, g.t("reactorTitle", { id: (m.tag || m.id).toUpperCase() }), (body) => {
    const one = m.bases.length === 1;
    const base = one ? null : slot(g.t("base"), "", ".base");
    const exp = slot(g.t("exponent"), "", ".exp");
    const coils = el("div");
    const says = note();
    exp.addEventListener("input", () => {
      const n = whole(exp.value, 0, m.maxExp);
      coils.textContent = "";
      coils.append(rail(n ?? 0));
    });
    coils.append(rail(0));
    body.append(
      badge(g.t(part ? "coreNote" : "reactorNote", { tag: m.tag, need })),
      el("div.engraved.power", null, one ? el("span.base", null, String(m.bases[0])) : base, el("sup", null, exp)),
      one ? null : el("p.cores", null, g.t("cores", { list: m.bases.join(" · ") })),
      coils,
      w.coils >= 0 ? el("p.cores", null, g.t("budget", { n: w.coils + m.held })) : null,
      says,
      lever(g.t(part ? "setCoils" : "run"), () => {
        const b = one ? m.bases[0] : whole(base.value, 1, 99);
        const e = whole(exp.value, 0, 99);
        const no = (key, vars) => {
          says.textContent = g.t(key, vars);
          g.audio.sfx("tick");
          return undefined;
        };
        if (b === null || e === null) return no("fillSlots");
        if (!m.bases.includes(b)) return no("noCore", { list: m.bases.join(" · ") });
        if (e < min || e > m.maxExp) return no("coilRange", { lo: min, hi: m.maxExp });
        if (w.coils >= 0 && e > w.coils + m.held) return no("noCoils");
        g.closePanel();
        g.decide(
          "expression",
          { en: `Reactor ${m.tag || m.id}: ${b}^${e}`, es: `Reactor ${m.tag || m.id}: ${b}^${e}` },
          { type: part ? "set" : "run", id: m.id, base: b, exp: e },
          { mechanic: "exponent-power", lesson: "6-3", detail: { base: b, exp: e } },
        );
        if (part) {
          g.timeline.resolve({ ok: true, key: "tuned" });
          g.toast(g.t("tuned"));
          g.audio.sfx("lock");
        }
      }),
    );
  });
}

// ---------- sequencer ----------
export function openSequencer(g, m) {
  if (m.jam) return openReset(g, m);
  let group = m.group;
  /** The number plate tapped first; the clamp closes on the next one. */
  let first = null;
  face(g, m, g.t("seqTitle"), (body) => {
    const how = el("p.cores", { role: "status" });
    const row = el("div.pipe", { role: "group", "aria-label": g.t("clampRow") });
    const read = el("p.sr.math", { "aria-live": "polite" });
    const tap = (k) => {
      if (first === null) {
        first = k;
        group = null;
      } else {
        const next = [Math.min(first, k), Math.max(first, k)];
        first = null;
        group = next[0] !== next[1] && legalClamp(m.tokens, next) ? next : null;
      }
      g.audio.sfx("lock");
      refresh();
      row.querySelector(`[data-k="${k}"]`)?.focus();
    };
    const off = el(
      "button.jaw",
      {
        type: "button",
        on: {
          click: () => {
            group = first = null;
            refresh();
            row.querySelector("button")?.focus();
          },
        },
      },
      g.t("clampOff"),
    );
    const go = lever(g.t("runSeq"), () => {
      if (first !== null) return;
      g.closePanel();
      const text = show(m.tokens, group);
      g.decide(
        "expression",
        { en: `Sequencer: ${text}`, es: `Secuenciador: ${text}` },
        { type: "runOps", id: m.id, group },
        { mechanic: "order-of-operations", lesson: "6-4", detail: { expression: text } },
      );
    });
    const refresh = () => {
      read.textContent = show(m.tokens, group);
      how.textContent = g.t(first === null ? "clampHow" : "clampEnd");
      go.disabled = first !== null;
      off.disabled = !group && first === null;
      row.textContent = "";
      let into = row;
      for (let k = 0; k < m.tokens.length; k++) {
        const t = m.tokens[k];
        if (group && k === group[0]) {
          into = el("span.clamped");
          row.append(into);
        }
        if (t === "^") {
          into.append(el("sup.op", null, String(m.tokens[k + 1])));
          // A raised number is a plate of its own: the clamp can end on it.
          const plate = into.lastChild;
          plate.textContent = "";
          plate.append(number(k + 1, m.tokens[k + 1]));
          if (group && k + 1 === group[1]) into = row;
          k++;
          continue;
        }
        if (typeof t !== "number") into.append(el("span.op", null, t));
        else into.append(number(k, t));
        if (group && k === group[1]) into = row;
      }
    };
    const number = (k, t) =>
      el(
        "button.plate",
        {
          type: "button",
          "data-k": k,
          "aria-pressed": String(group ? k >= group[0] && k <= group[1] : k === first),
          "aria-label": g.t("clampNumber", { n: k / 2 + 1, v: t }),
          on: { click: () => tap(k) },
        },
        String(t),
      );
    body.append(badge(g.t("seqNote", { need: m.target })), row, read, how, off, go);
    refresh();
  });
}

// ---------- Helix Core combiner ----------
export function openCore(g, m) {
  const w = g.world;
  const need = m.loads[deviceOf(w, "core").phaseIndex];
  const parts = m.parts.map((id) => w.machines.find((x) => x.id === id));
  face(g, m, g.t("coreTitle"), (body) => {
    const math = el("div.engraved");
    parts.forEach((p, i) => {
      if (i === 1) math.append(" + ");
      if (i === 2) math.append(" × ");
      math.append(String(p.base), el("sup", null, String(p.exp)));
    });
    const claim = slot(g.t("corePredict"), "", ".wide");
    const says = note();
    body.append(
      badge(g.t("coreNeed", { need })),
      math,
      el("label.claim", null, el("span", null, g.t("corePredict")), claim),
      says,
      lever(g.t("engage"), () => {
        const n = whole(claim.value);
        if (n === null) {
          says.textContent = g.t("resetFill");
          return;
        }
        g.closePanel();
        const [a, b, c] = parts.map((p) => power(p.base, p.exp));
        // The prediction is judged against what the core actually receives.
        const choice = n < need ? "under" : n > need ? "over" : "exact";
        g.prediction = { mechanic: "core-combiner", choice, judge: (e) => n === e.vars.out };
        const text = parts.map((p) => `${p.base}^${p.exp}`);
        g.decide(
          "expression",
          { en: `Core: ${text[0]} + ${text[1]} × ${text[2]}`, es: `Núcleo: ${text[0]} + ${text[1]} × ${text[2]}` },
          { type: "engage", id: m.id },
          { mechanic: "core-combiner", lesson: "6-4", detail: { a, b, c, predicted: n } },
        );
      }),
    );
  });
}

// ---------- teaching benches ----------
export function openCoilBench(g) {
  let n = 1;
  face(g, g.world.benches[0], g.t("benchTitle"), (body) => {
    const base = slot(g.t("base"), "2", ".base");
    const count = el("sup", null, "1");
    const coils = el("div");
    const says = note();
    const asPower = slot(g.t("benchPower"), "", ".wide");
    const asTimes = slot(g.t("benchTimes"), "", ".wide");
    const powerText = el("span");
    const timesText = el("span");
    const b = () => whole(base.value, 2, 10);
    const tellOri = (key, vars, mood) => g.say("ori", g.t(key, vars), mood);
    const need = () => {
      if (b() !== null) return true;
      says.textContent = g.t("benchBase");
      return false;
    };
    const refresh = () => {
      count.textContent = String(n);
      coils.textContent = "";
      coils.append(rail(n));
      powerText.textContent = `${b() ?? "?"}${"⁰¹²³⁴⁵⁶"[n]} =`;
      timesText.textContent = `${b() ?? "?"} × ${n} =`;
      asPower.value = asTimes.value = "";
    };
    base.addEventListener("input", refresh);
    const coil = (d, key) =>
      el(
        "button.jaw",
        {
          type: "button",
          on: {
            click: () => {
              n = Math.max(1, Math.min(6, n + d));
              refresh();
              g.audio.sfx("lock");
            },
          },
        },
        g.t(key),
      );
    body.append(
      el("p.says", null, g.t("benchNote")),
      el("div.engraved.power", null, base, count),
      coils,
      el("div.pair", null, coil(1, "addCoil"), coil(-1, "removeCoil")),
      el(
        "button.jaw",
        {
          type: "button",
          on: {
            click: () => {
              if (!need()) return;
              // A chain of two or more equal factors is a valid repeated-factor model.
              const r = g.teach("exp-repeat", {
                kind: "model",
                valid: n >= 2,
                shows: ["repeat", "count"],
                signature: `${b()}^${n}`,
              });
              if (n < 2) tellOri("oriModelSmall", null, "thinking");
              else if (r.credited.length)
                tellOri("oriModel", { base: b(), n, chain: factors(b(), n).join(" × ") }, "surprised");
              else tellOri("oriRepeat", null, "thinking");
              g.afterTeach("exp-repeat");
            },
          },
        },
        g.t("showModel"),
      ),
      el("p.cores", null, g.t("swapNote")),
      el("label.claim", null, powerText, asPower),
      el("label.claim", null, timesText, asTimes),
      says,
      lever(g.t("showSwap"), () => {
        if (!need()) return;
        const pow = power(b(), n);
        const times = b() * n;
        const p = whole(asPower.value);
        const t = whole(asTimes.value);
        if (p === null || t === null) {
          says.textContent = g.t("resetFill");
          return;
        }
        if (p !== pow || t !== times) {
          says.textContent = g.t(p !== pow ? "benchPowerHint" : "benchTimesHint", { base: b(), n });
          return;
        }
        says.textContent = "";
        // A counterexample only counts when the power and the product really differ.
        const r = g.teach("exp-repeat", {
          kind: "counterexample",
          valid: pow !== times,
          shows: ["differs"],
          signature: `${b()}^${n}`,
        });
        if (pow === times) tellOri("oriSame", { pow }, "confused");
        else if (r.credited.length) tellOri("oriDiffer", { base: b(), n, pow, times }, "surprised");
        else tellOri("oriRepeat", null, "thinking");
        g.afterTeach("exp-repeat");
      }),
      el(
        "button.ghost",
        {
          type: "button",
          on: {
            click: () => {
              g.teach("exp-repeat", { kind: "tell", valid: true, shows: [] });
              tellOri("oriTold", { n }, "confused");
            },
          },
        },
        g.t("tell"),
      ),
    );
    refresh();
  });
}

/** Which order rule made the machine's result differ from left to right. */
export function orderShows(tokens, group) {
  if (group) return evaluate(tokens, group).value !== evaluate(tokens).value ? ["grouping"] : [];
  if (evaluate(tokens).value === leftToRight(tokens)) return [];
  const shows = [];
  for (let i = 3; i < tokens.length; i += 2) {
    const prev = tokens[i - 2];
    if (tokens[i] === "^" && prev !== "^") shows.push("power-first");
    if ((tokens[i] === "×" || tokens[i] === "÷") && (prev === "+" || prev === "−"))
      shows.push("times-first");
  }
  return shows;
}

/** The order bench's three rigs: the student fills the numbers. */
const SHAPES = [
  { tokens: (a, b, c) => [a, "+", b, "×", c], group: null, slots: 3 },
  { tokens: (a, b) => [a, "×", b, "^", 2], group: null, slots: 2 },
  { tokens: (a, b, c) => [a, "+", b, "×", c], group: [0, 2], slots: 3 },
];

export function openOrderBench(g) {
  let pick = 0;
  face(g, g.world.benches[0], g.t("orderTitle"), (body) => {
    const names = ["a", "b", "c"].map((k, i) => slot(g.t("benchNumber", { n: i + 1 }), "", ".base"));
    const line = el("div.engraved");
    const machine = slot(g.t("machineOrder"), "", ".wide");
    const ltr = slot(g.t("leftRight"), "", ".wide");
    const says = note();
    const build = () => {
      const s = SHAPES[pick];
      line.textContent = "";
      const [a, b, c] = names;
      if (pick === 1) line.append(a, " × ", b, el("sup", null, "2"));
      else if (s.group) line.append("(", a, " + ", b, ") × ", c);
      else line.append(a, " + ", b, " × ", c);
      machine.value = ltr.value = "";
    };
    const swap = el(
      "button.jaw",
      {
        type: "button",
        on: {
          click: () => {
            pick = (pick + 1) % SHAPES.length;
            build();
            g.audio.sfx("lock");
          },
        },
      },
      g.t("orderPick"),
    );
    body.append(
      el("p.says", null, g.t("orderNote")),
      line,
      swap,
      el("label.claim", null, el("span", null, g.t("machineOrder")), machine),
      el("label.claim", null, el("span", null, g.t("leftRight")), ltr),
      says,
      lever(g.t("orderRun"), () => {
        const s = SHAPES[pick];
        const v = names.slice(0, s.slots).map((x) => whole(x.value, 1, 12));
        const got = [whole(machine.value), whole(ltr.value)];
        if (v.includes(null) || got.includes(null)) {
          says.textContent = g.t("resetFill");
          return;
        }
        const tokens = s.tokens(...v);
        const run = evaluate(tokens, s.group);
        const left = s.group ? evaluate(tokens).value : leftToRight(tokens);
        if (got[0] !== run.value || got[1] !== left) {
          says.textContent = g.t(got[0] !== run.value ? "resetHintOps" : "orderLtrHint");
          return;
        }
        says.textContent = "";
        const shows = orderShows(tokens, s.group);
        const r = g.teach("ops-order", {
          kind: "compare",
          valid: shows.length > 0,
          shows,
          signature: show(tokens, s.group),
        });
        if (!shows.length || run.value === left) g.say("ori", g.t("oriOrderSame", { ops: run.value }), "confused");
        else if (r.credited.length) {
          const first = run.steps[0];
          g.say(
            "ori",
            g.t("oriOrderSeen", {
              first: `${first.a} ${first.op} ${first.b}`,
              second: s.group ? show(tokens) : `${tokens[0]} ${tokens[1]} ${tokens[2]}`,
              ops: run.value,
              ltr: left,
            }),
            "surprised",
          );
        } else g.say("ori", g.t("oriRepeat"), "thinking");
        g.afterTeach("ops-order");
      }),
    );
    build();
  });
}
