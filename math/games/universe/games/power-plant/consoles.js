// Power Plant — the instrument panels: where the student sets the mathematics.
// Native controls only (see runtime/shell.js openPanel). The simulation waits
// while a console is open, and a console never prints what a setting will
// produce: the facility shows that.

import { el } from "../../runtime/chrome.js";
import { chips, stepper } from "../../runtime/controls.js";
import { evaluate, factors, leftToRight, legalClamp, power, running, show, workOf } from "./math.js";
import { deviceOf, machineOf } from "./rules.js";

const sup = (base, exp) => [String(base), el("sup", null, String(exp))];

function chain(base, n) {
  const row = el("div.model", { role: "img", "aria-label": factors(base, n).join(" × ") || "1" });
  if (n === 0) row.append(el("i.op", null, "1"));
  factors(base, n).forEach((f, i) => {
    if (i) row.append(el("i.op", null, "×"));
    row.append(el("i", null, String(f)));
  });
  return row;
}

/** Boxes for the student's own written work, one per coil or per operation. */
function workRow(g, n, label, start = []) {
  const boxes = Array.from({ length: n }, (_, i) =>
    el("input", {
      type: "text",
      inputmode: "numeric",
      autocomplete: "off",
      maxlength: 6,
      value: start[i] ?? "",
      "aria-label": g.t(label, { n: i + 1 }),
      style:
        "width:4.2em;min-height:44px;text-align:center;font:inherit;font-weight:700;color:var(--ink);background:var(--navy);border:2px solid var(--glow);border-radius:10px",
    }),
  );
  const node = el("div.row");
  boxes.forEach((b, i) => {
    if (i) node.append(el("span", { "aria-hidden": "true" }, "→"));
    node.append(b);
  });
  return {
    node,
    text: () => boxes.map((b) => b.value),
    /** Whole numbers only; null while any box is empty or not a number. */
    read: () => {
      const v = boxes.map((b) => b.value.trim().replace("−", "-"));
      return v.every((x) => /^-?\d+$/.test(x)) ? v.map(Number) : null;
    },
  };
}

/**
 * A setting missed: before the machine runs again, the student works out what that
 * setting made, one coil or one operation at a time. Stepping blindly through the
 * settings therefore costs a page of work; thinking first costs nothing.
 */
function openReset(g, m, typed = [], hint = "") {
  const jam = m.jam;
  const n = workOf(jam).length;
  g.openPanel(g.t("resetTitle"), (body) => {
    const note = el("p.note", { role: "status" }, hint);
    const math = el("div.math");
    if (jam.tokens) math.append(show(jam.tokens, jam.group));
    else math.append(...sup(jam.base, jam.exp));
    const row = workRow(g, n, jam.tokens ? "resetOp" : "resetCoil", typed);
    body.append(
      el("p.note", null, g.t(jam.tokens ? "resetNoteOps" : "resetNoteExp")),
      math,
      jam.tokens ? null : chain(jam.base, jam.exp),
      row.node,
      note,
      el(
        "button.primary",
        {
          type: "button",
          on: {
            click: () => {
              const work = row.read();
              if (!work) {
                note.textContent = g.t("resetFill");
                return;
              }
              const text = row.text();
              g.closePanel();
              g.decide(
                "work",
                { en: `Worked it out: ${work.join(", ")}`, es: `Lo calculó: ${work.join(", ")}` },
                { type: "clear", id: m.id, work },
                { mechanic: jam.tokens ? "order-of-operations" : "exponent-power" },
              );
              const now = machineOf(g.world, m.id);
              if (now.jam) openReset(g, now, text, g.caption?.text || "");
              else if (now.kind === "ops") openSequencer(g, now);
              else openReactor(g, now);
            },
          },
        },
        g.t("resetGo"),
      ),
    );
  });
  // Start typing at once: the first box, not the button.
  g.$("panel").querySelector("input")?.focus();
}

// ---------- reactor ----------
export function openReactor(g, m) {
  if (m.jam) return openReset(g, m);
  const w = g.world;
  const part = m.target === 0; // a feed of the Helix Core: set, do not run
  const need = part
    ? w.machines.find((x) => x.kind === "combo").loads[deviceOf(w, "core").phaseIndex]
    : m.target;
  let base = m.base;
  let exp = m.exp;
  let support = "";
  g.openPanel(g.t("reactorTitle", { id: (m.tag || m.id).toUpperCase() }), (body) => {
    const math = el("div.math", { "aria-live": "polite" });
    const model = el("div");
    const count = el("div.stack");
    const budget = el("p.muted");
    // The support is the method: the student fills in the running product and checks it.
    const countUp = () => {
      if (!exp) return [el("p.note", null, g.t("countUpZero"))];
      const row = workRow(g, exp, "resetCoil");
      const says = el("p.note", { role: "status" });
      let misses = 0;
      const check = () => {
        const v = row.read();
        const ok = v && running(base, exp).every((x, i) => x === v[i]);
        says.textContent = g.t(!v ? "resetFill" : ok ? "countUpOk" : misses++ ? "resetStepExp" : "resetHintExp", {
          base,
        });
      };
      return [
        el("p.note", null, g.t("countUpNote")),
        row.node,
        el("button", { type: "button", on: { click: check } }, g.t("countUpCheck")),
        says,
      ];
    };
    const refresh = () => {
      math.textContent = "";
      math.append(...sup(base, exp));
      model.textContent = "";
      model.append(el("p.muted", null, g.t("factors")), chain(base, exp));
      count.textContent = "";
      if (support) count.append(...countUp());
      if (w.coils >= 0) {
        const have = w.coils + m.held;
        budget.textContent =
          exp > have ? g.t("budgetShort", { need: exp, have }) : g.t("budget", { n: have - exp });
      }
      go.disabled = w.coils >= 0 && exp > w.coils + m.held;
    };
    const go = el(
      "button.primary",
      {
        type: "button",
        on: {
          click: () => {
            g.closePanel();
            const label = {
              en: `Reactor ${m.tag || m.id}: ${base}^${exp}`,
              es: `Reactor ${m.tag || m.id}: ${base}^${exp}`,
            };
            g.decide(
              "expression",
              label,
              { type: part ? "set" : "run", id: m.id, base, exp },
              {
                mechanic: "exponent-power",
                lesson: "6-3",
                support,
                detail: { base, exp },
              },
            );
            if (part) {
              g.timeline.resolve({ ok: true, key: "tuned" });
              g.toast(g.t("tuned"));
              g.audio.sfx("lock");
            }
          },
        },
      },
      g.t(part ? "setCoils" : "run"),
    );
    body.append(
      el(
        "p.note",
        null,
        part ? g.t("coreNote", { tag: m.tag, need }) : g.t("reactorNote", { need }),
      ),
      math,
      m.bases.length > 1
        ? el(
            "div",
            null,
            el("p.muted", null, g.t("base")),
            chips(
              m.bases.map((b) => ({ label: String(b), value: b })),
              (o) => o.value === base,
              (o) => {
                base = o.value;
                refresh();
              },
            ),
          )
        : el("p.muted", null, `${g.t("base")}: ${base}`),
      stepper(
        g,
        g.t("exponent"),
        () => exp,
        (v) => {
          exp = v;
          refresh();
        },
        m.minExp ?? 1,
        m.maxExp,
      ),
      model,
      // For the core's feeds, a scratch pad (recorded as a support). A reactor that
      // missed gets the same work from openReset.
      part
        ? el(
            "button",
            {
              type: "button",
              on: {
                click: () => {
                  support = "running-product";
                  g.support(support);
                  refresh();
                },
              },
            },
            g.t("countUp"),
          )
        : null,
      count,
      budget,
      go,
    );
    refresh();
  });
}

// ---------- sequencer ----------
export function openSequencer(g, m) {
  if (m.jam) return openReset(g, m);
  let group = m.group;
  /** The number the student tapped first; the clamp closes on the next one. */
  let first = null;
  g.openPanel(g.t("seqTitle"), (body) => {
    const math = el("div.math", { "aria-live": "polite" });
    const row = el("div.row.center", { role: "group", "aria-label": g.t("clampRow") });
    const how = el("p.muted", { role: "status" });
    const run = () => g.$("panel").querySelector(".primary");
    const tap = (k) => {
      if (first === null) {
        first = k;
        group = null;
      } else {
        const next = [Math.min(first, k), Math.max(first, k)];
        first = null;
        group = next[0] !== next[1] && legalClamp(m.tokens, next) ? next : null;
      }
      g.audio.sfx("tick");
      refresh();
      row.querySelector(`[data-k="${k}"]`)?.focus();
    };
    const refresh = () => {
      math.textContent = show(m.tokens, group);
      how.textContent = g.t(first === null ? "clampHow" : "clampEnd");
      if (run()) run().disabled = first !== null;
      off.disabled = !group && first === null;
      row.textContent = "";
      m.tokens.forEach((t, k) => {
        if (typeof t !== "number") {
          row.append(el("span", { style: "font-size:1.3em;font-weight:700" }, t));
          return;
        }
        const inside = group ? k >= group[0] && k <= group[1] : k === first;
        row.append(
          el(
            "button",
            {
              type: "button",
              "data-k": k,
              "aria-pressed": String(inside),
              "aria-label": g.t("clampNumber", { n: k / 2 + 1, v: t }),
              style: "min-width:52px;min-height:52px;font-size:1.3em",
              on: { click: () => tap(k) },
            },
            String(t),
          ),
        );
      });
    };
    const off = el(
      "button",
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
    body.append(
      el("p.note", null, g.t("seqNote", { need: m.target })),
      math,
      how,
      row,
      off,
      el(
        "button.primary",
        {
          type: "button",
          on: {
            click: () => {
              g.closePanel();
              const text = show(m.tokens, group);
              g.decide(
                "expression",
                { en: `Sequencer: ${text}`, es: `Secuenciador: ${text}` },
                { type: "runOps", id: m.id, group },
                {
                  mechanic: "order-of-operations",
                  lesson: "6-4",
                  detail: { expression: text },
                },
              );
            },
          },
        },
        g.t("runSeq"),
      ),
    );
    refresh();
  });
}

// ---------- Helix Core combiner ----------
export function openCore(g, m) {
  const w = g.world;
  const need = m.loads[deviceOf(w, "core").phaseIndex];
  const parts = m.parts.map((id) => w.machines.find((x) => x.id === id));
  g.openPanel(g.t("coreTitle"), (body) => {
    const math = el("div.math");
    parts.forEach((p, i) => {
      if (i === 1) math.append(" + ");
      if (i === 2) math.append(" × ");
      math.append(...sup(p.base, p.exp));
    });
    const engage = (choice) => {
      g.closePanel();
      const [a, b, c] = parts.map((p) => power(p.base, p.exp));
      // The prediction is judged against what the core actually receives.
      g.prediction = {
        mechanic: "core-combiner",
        choice,
        judge: (e) => choice === (e.vars.out < e.vars.need ? "under" : e.vars.out > e.vars.need ? "over" : "exact"),
      };
      const text = parts.map((p) => `${p.base}^${p.exp}`);
      g.decide(
        "expression",
        {
          en: `Core: ${text[0]} + ${text[1]} × ${text[2]}`,
          es: `Núcleo: ${text[0]} + ${text[1]} × ${text[2]}`,
        },
        { type: "engage", id: m.id },
        {
          mechanic: "core-combiner",
          lesson: "6-4",
          detail: { a, b, c, predicted: choice },
        },
      );
    };
    body.append(
      el("p.note", null, g.t("coreNeed", { need })),
      math,
      el("p.note", null, g.t("corePredict")),
      el(
        "div.chips",
        null,
        ["under", "exact", "over"].map((k) =>
          el("button", { type: "button", on: { click: () => engage(k) } }, g.t(k, { need })),
        ),
      ),
    );
  });
}

// ---------- teaching benches ----------
export function openCoilBench(g) {
  let base = 2;
  let n = 1;
  g.openPanel(g.t("benchTitle"), (body) => {
    const math = el("div.math", { "aria-live": "polite" });
    const model = el("div");
    const swap = el("p.note");
    const refresh = () => {
      math.textContent = "";
      math.append(...sup(base, n));
      model.textContent = "";
      model.append(chain(base, n));
      swap.textContent = g.t("swapNote", { base, n });
      add.textContent = g.t("addCoil", { base });
    };
    const add = el("button", {
      type: "button",
      on: {
        click: () => {
          if (n < 6) n++;
          refresh();
          g.audio.sfx("lock");
        },
      },
    });
    const tellOri = (key, vars, mood) => g.say("ori", g.t(key, vars), mood);
    body.append(
      el("p.note", null, g.t("benchNote")),
      el("h3", null, g.t("benchBuild")),
      chips(
        [2, 3, 4, 5, 10].map((b) => ({ label: String(b), value: b })),
        (o) => o.value === base,
        (o) => {
          base = o.value;
          refresh();
        },
      ),
      el(
        "div.row",
        null,
        add,
        el(
          "button",
          {
            type: "button",
            on: {
              click: () => {
                if (n > 1) n--;
                refresh();
              },
            },
          },
          g.t("removeCoil"),
        ),
      ),
      model,
      math,
      el(
        "button.primary",
        {
          type: "button",
          on: {
            click: () => {
              // A chain of two or more equal factors is a valid repeated-factor model.
              const r = g.teach("exp-repeat", {
                kind: "model",
                valid: n >= 2,
                shows: ["repeat", "count"],
                signature: `${base}^${n}`,
              });
              if (n < 2) tellOri("oriModelSmall", null, "thinking");
              else if (r.credited.length)
                tellOri("oriModel", { base, n, chain: factors(base, n).join(" × ") }, "surprised");
              else tellOri("oriRepeat", null, "thinking");
              g.afterTeach("exp-repeat");
            },
          },
        },
        g.t("showModel"),
      ),
      el("h3", null, g.t("benchSwap")),
      swap,
      el(
        "button.primary",
        {
          type: "button",
          on: {
            click: () => {
              const pow = power(base, n);
              const times = base * n;
              // A counterexample only counts when the power and the product really differ.
              const r = g.teach("exp-repeat", {
                kind: "counterexample",
                valid: pow !== times,
                shows: ["differs"],
                signature: `${base}^${n}`,
              });
              if (pow === times) tellOri("oriSame", { pow }, "confused");
              else if (r.credited.length)
                tellOri("oriDiffer", { base, n, pow, times }, "surprised");
              else tellOri("oriRepeat", null, "thinking");
              g.afterTeach("exp-repeat");
            },
          },
        },
        g.t("showSwap"),
      ),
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

const ORDER_SET = [
  { tokens: [2, "+", 3, "×", 4], group: null },
  { tokens: [3, "×", 2, "^", 2], group: null },
  { tokens: [10, "−", 2, "×", 3], group: null },
  { tokens: [2, "+", 3, "×", 4], group: [0, 2] },
  { tokens: [2, "×", 3, "^", 2], group: [0, 2] },
  { tokens: [5, "+", 3, "^", 2], group: null },
];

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

export function openOrderBench(g) {
  let pick = 0;
  g.openPanel(g.t("orderTitle"), (body) => {
    const out = el("div");
    const refresh = () => {
      const { tokens, group } = ORDER_SET[pick];
      const run = evaluate(tokens, group);
      out.textContent = "";
      out.append(
        el("div.math", null, show(tokens, group)),
        el(
          "p.note",
          null,
          `${g.t("machineOrder")}: ${run.steps.map((s) => `${s.a} ${s.op} ${s.b} = ${s.result}`).join("  →  ")}`,
        ),
        el("p.note", null, `${g.t("leftRight")}: ${leftToRight(tokens)}`),
      );
    };
    body.append(
      el("p.note", null, g.t("orderNote")),
      el("p.muted", null, g.t("orderPick")),
      chips(
        ORDER_SET.map((o) => ({ label: show(o.tokens, o.group) })),
        (_o, i) => i === pick,
        (_o, i) => {
          pick = i;
          refresh();
        },
      ),
      out,
      el(
        "button.primary",
        {
          type: "button",
          on: {
            click: () => {
              const { tokens, group } = ORDER_SET[pick];
              const run = evaluate(tokens, group);
              const ltr = group ? evaluate(tokens).value : leftToRight(tokens);
              const shows = orderShows(tokens, group);
              const r = g.teach("ops-order", {
                kind: "compare",
                valid: shows.length > 0,
                shows,
                signature: show(tokens, group),
              });
              if (!shows.length) g.say("ori", g.t("oriOrderSame", { ops: run.value }), "confused");
              else if (r.credited.length) {
                const s = run.steps[0];
                g.say(
                  "ori",
                  g.t("oriOrderSeen", {
                    first: `${s.a} ${s.op} ${s.b}`,
                    second: group ? show(tokens) : `${tokens[0]} ${tokens[1]} ${tokens[2]}`,
                    ops: run.value,
                    ltr,
                  }),
                  "surprised",
                );
              } else g.say("ori", g.t("oriRepeat"), "thinking");
              g.afterTeach("ops-order");
            },
          },
        },
        g.t("orderRun"),
      ),
    );
    refresh();
  });
}
