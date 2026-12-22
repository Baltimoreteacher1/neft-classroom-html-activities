// RATIO RUSH — a rail adventure on the Meridian Line (lessons 3-3, 3-5, 3-8).
//
// You drive a locomotive down a valley line: throttle, brake, switch tracks at
// crossovers to get round maintenance carts. At each signal the mathematics
// takes over. A gear ratio d : t sets how far the train goes each minute, and
// only an equivalent ratio keeps you side by side with the partner train to the
// coupling crane. At a junction you work out how long each branch takes and post
// both times: each branch's gate opens at exactly the minute you posted. At a
// depot the efficiency decides how far the charge you load will carry you.
//
// Reality Shift: at any signal, open a second reality with one condition
// changed (a different gear, the other branch, a different charge). Both
// realities then run the same departure at once; switch between them, and
// compare them on a distance-time graph.

import { el } from "../../runtime/chrome.js";
import { chips, stepper } from "../../runtime/controls.js";
import { Multiverse, PRIME } from "../../runtime/multiverse.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { createWorld, LANE_Y, LEVELS, MI } from "./levels.js";
import { amountField, notice } from "./field.js";
import { amountText, compare, equivalent, fracText, table } from "./math.js";
import {
  draw,
  drawBackdrop,
  drawInvestigation,
  drawOverlay,
} from "./render.js";
import { needsSupply, nextStop, rules, standingAt, stopAt } from "./rules.js";
import { STRINGS } from "./strings.js";

const WORDS = [
  "mi",
  "min",
  "cell",
  "cells",
  "cellsLeft",
  "opensAt",
  "runFirst",
  "upper",
  "lower",
  "limit",
  "station",
  "rival",
  "charger",
  "stopHere",
  "you",
  "realityA",
  "realityB",
];

class RatioRush extends UniverseGame {
  static def = {
    id: "ratio-rush",
    title: { en: "RATIO RUSH", es: "CARRERA DE RAZONES" },
    tagline: {
      en: "The Meridian Line is closed. Couple the trains, win the junctions and charge the line, one ratio at a time.",
      es: "La Línea Meridiana está cerrada. Engancha los trenes, gana los cambios de vía y carga la línea, una razón a la vez.",
    },
    bed: "rail",
    lessons: ["3-3", "3-5", "3-8"],
    uses: { multiverse: true, shift: true },
    concepts: [],
    levels: [
      {
        id: "coupling-run",
        lesson: "3-3",
        standard: "6.AT.3a",
        title: { en: "Coupling Run", es: "Recorrido de enganche" },
        discovery: {
          en: "Equivalent ratios name the same rate: 6 miles in 4 minutes keeps pace with 3 miles in 2 minutes, every minute of the way.",
          es: "Las razones equivalentes nombran la misma tasa: 6 millas en 4 minutos lleva el mismo paso que 3 millas en 2 minutos, en cada minuto del camino.",
        },
      },
      {
        id: "junction-run",
        lesson: "3-5",
        standard: "6.AT.3",
        title: { en: "Junction Run", es: "Recorrido de cambios" },
        discovery: {
          en: "To compare two routes, compare what each rate does with its own distance: time = distance ÷ rate.",
          es: "Para comparar dos rutas, compara lo que hace cada tasa con su propia distancia: tiempo = distancia ÷ tasa.",
        },
      },
      {
        id: "charge-line",
        lesson: "3-8",
        standard: "6.AT.2",
        title: { en: "Charge Line", es: "Línea de carga" },
        discovery: {
          en: "A unit rate answers the question: how many miles does one cell carry? Then any distance is a multiplication away.",
          es: "Una tasa unitaria responde: ¿cuántas millas lleva una celda? Después, cualquier distancia está a una multiplicación.",
        },
      },
    ],
    mechanics: [
      {
        id: "equivalent-rates",
        action: "set the gear: d miles every t minutes",
        relationship:
          "position after m minutes = m × d ÷ t; two trains stay level only when d : t is equivalent to the partner's rate",
        stateChange:
          "both trains leave the signal; positions are computed from elapsed time and the exact rate",
        visible:
          "the trains run side by side (or drift apart); minute tick marks on the rails; the crane couples only on a simultaneous arrival",
        evidence:
          "accuracy decision with the gear and partner rate; tags ratio-scaled-additively and ratio-inverted",
      },
      {
        id: "compare-rates",
        action:
          "work out and post the minutes each branch takes, then set the lever",
        relationship: "time = length ÷ rate for each branch",
        stateChange:
          "each branch's gate is set to open at the posted minute; both trains run at their limits",
        visible:
          "each train meets its gate as it opens, or finds it shut; the station lets in whoever is first",
        evidence:
          "accuracy decision with both posted times and the branch; tags rate-not-per-one, ratio-inverted and ratio-compared-without-common-basis",
      },
      {
        id: "unit-rate",
        action: "load charge cells from a shared budget",
        relationship:
          "reach = cells × d ÷ t miles; cells needed = distance × t ÷ d",
        stateChange: "the train rolls until the charge is spent",
        visible:
          "it stops at the charger, short of it, or past it; a supply car restocks a line that has run too low",
        evidence: "accuracy decision; tag rate-not-per-one",
      },
      {
        id: "reality-shift",
        action: "open a second reality with one condition changed",
        relationship: "the same model run with one changed variable",
        stateChange: "two worlds step with the same inputs",
        visible:
          "two runs at once, a side-by-side table of what changed and what stayed the same, and a distance-time graph",
        evidence:
          "the shift itself is a recorded decision; outcomes in the reality the student is in are recorded",
      },
    ],
  };

  static strings = STRINGS;

  rules = rules;
  said = {};
  asked = {};

  createWorld(index, seed) {
    return createWorld(index, seed);
  }

  focus(w) {
    return {
      x: w.train.x * MI - 40,
      y: LANE_Y[w.train.lane] - 20,
      face: w.train.mode === "drive" ? Math.sign(w.train.v) : 1,
    };
  }

  bounds(w) {
    return { x: 0, y: 0, w: w.len * MI + 160, h: 620 };
  }

  get words() {
    const out = {};
    for (const k of WORDS) out[k] = this.t(k);
    return out;
  }

  drawBackdrop(ctx, cam, w, t) {
    drawBackdrop(ctx, cam, w, t, this.lowfx);
  }

  draw(ctx, w, t) {
    this.cache ||= {};
    if (this.cache.lang !== this.lang)
      this.cache = { lang: this.lang, words: this.words };
    draw(ctx, w, t, { words: this.cache.words, lowfx: this.lowfx });
  }

  drawOverlay(ctx, w) {
    drawOverlay(ctx, w, this.cache?.words || this.words);
  }

  drawInvestigation(ctx, mv, cw, ch) {
    drawInvestigation(ctx, mv, cw, ch, this.words);
  }

  measureLabel(key) {
    return this.t(`m_${key}`);
  }

  fmt(key, v) {
    if (v === undefined) return this.t("notRun");
    if (key === "branch" || key === "first") return this.t(v);
    return String(v);
  }

  onLevelStart(index) {
    this.said = {};
    this.say(this.t("dispatch"), this.t(["hello", "junctionHi", "depotHi"][index]));
  }

  // ---------- objective, description, reach ----------
  objective(w) {
    const s = nextStop(w);
    if (!s) return this.t("objExit");
    if (
      w.carts.some(
        (c) =>
          c.lane === w.train.lane &&
          c.x > w.train.x &&
          c.x - w.train.x < 3 &&
          w.train.x < s.x,
      )
    )
      return this.t("objCart");
    if (w.train.mode === "drive" && (w.train.lane !== 0 || w.train.x < s.x - 0.45)) return this.t("objDrive");
    if (s.kind === "couple")
      return this.t("objCouple", {
        name: s.name,
        pd: s.partner.d,
        pt: s.partner.t,
      });
    if (s.kind === "junction") return this.t("objJunction");
    return this.t(needsSupply(w) ? "objSupply" : "objDepot", { span: s.span });
  }

  describe(w) {
    const s = nextStop(w);
    const parts = [
      this.tx(this.level.title),
      this.objective(w),
      `${this.t("you")}: ${w.train.x.toFixed(1)} ${this.t("mi")}`,
    ];
    if (s) parts.push(`${this.t("whatSignal")}: ${s.x} ${this.t("mi")}`);
    if (w.budget >= 0) parts.push(`${this.t("cellsLeft")}: ${w.budget}`);
    return parts.join(". ");
  }

  interactable(w) {
    const s = standingAt(w);
    if (!s) return null;
    const what = this.t(
      s.kind === "couple"
        ? "useCouple"
        : s.kind === "junction"
          ? "useJunction"
          : "useDepot",
    );
    return { id: s.id, stop: s, what };
  }

  nextStop(w) {
    if (w.train.mode !== "drive") return null;
    const s = nextStop(w);
    if (s)
      return Math.abs(w.train.x - s.x) < 0.05
        ? null
        : { id: s.id, x: s.x, y: 0, what: this.t("whatSignal") };
    return { id: "exit", x: w.exit + 0.5, y: 0, what: this.t("whatExit") };
  }

  interact(target) {
    const s = target.stop;
    if (s.kind === "couple") this.gearConsole(s);
    else if (s.kind === "junction") this.junctionConsole(s);
    else this.depotConsole(s);
  }

  get only() {
    return this.subject instanceof Multiverse && this.subject.shifted
      ? this.subject.active
      : undefined;
  }

  // ---------- consoles ----------
  gearConsole(s) {
    let d = s.tries ? s.gear.d : 0;
    let t = s.tries ? s.gear.t : 0;
    let support = "";
    this.openPanel(this.t("gearTitle"), (body) => {
      const math = el("div.math", { "aria-live": "polite" });
      const tbl = el("div");
      const note = notice();
      const minutes = amountField(this.t("gearT"), t || "", () => {
        t = minutes.whole() || 0;
        refresh();
      });
      const refresh = () => {
        math.textContent = `${d || "?"} ${this.t("mi")} : ${t || "?"} ${this.t("min")}`;
        tbl.textContent = "";
        if (support && d && t) {
          const rows = table({ d, t }, 4);
          tbl.append(
            el("p.muted", null, this.t("tableNote")),
            el(
              "table",
              null,
              el(
                "thead",
                null,
                el(
                  "tr",
                  null,
                  el("th", { scope: "col" }, this.t("min")),
                  el("th", { scope: "col" }, this.t("mi")),
                ),
              ),
              el(
                "tbody",
                null,
                rows.map((r) =>
                  el(
                    "tr",
                    null,
                    el("td", null, String(r.t)),
                    el("td", null, String(r.d)),
                  ),
                ),
              ),
            ),
          );
        }
      };
      body.append(
        el(
          "p.note",
          null,
          this.t("gearNote", {
            name: s.name,
            pd: s.partner.d,
            pt: s.partner.t,
            span: s.span,
          }),
        ),
        math,
        el("p.muted", null, this.t("gearD")),
        chips(
          s.dOptions.map((v) => ({ label: String(v), value: v })),
          (o) => o.value === d,
          (o) => {
            d = o.value;
            refresh();
          },
        ),
        minutes.row,
        s.tries > 0
          ? el(
              "button",
              {
                type: "button",
                on: {
                  click: () => {
                    support = "ratio-table";
                    this.support(support);
                    refresh();
                  },
                },
              },
              this.t("gearTable"),
            )
          : null,
        tbl,
        note,
        el(
          "button.primary",
          {
            type: "button",
            on: {
              click: () => {
                if (!d || !t) {
                  note.textContent = this.t("gearMissing");
                  return;
                }
                this.closePanel();
                const label = {
                  en: `Gear ${d}:${t} vs ${s.name} ${s.partner.d}:${s.partner.t}`,
                  es: `Engranaje ${d}:${t} contra ${s.name} ${s.partner.d}:${s.partner.t}`,
                };
                this.decide(
                  "ratio",
                  label,
                  { type: "gear", stop: s.id, d, t, only: this.only },
                  {
                    mechanic: "equivalent-rates",
                    lesson: "3-3",
                    support,
                    detail: { d, t, partner: s.partner },
                  },
                );
                if (!this.said.pace) {
                  this.said.pace = 1;
                  this.say(this.t("dispatch"), this.t("pace"));
                }
              },
            },
          },
          this.t("go"),
        ),
      );
      refresh();
    });
  }

  /** The hint ladder: the method after one miss, one worked step after two. */
  hints(s, method, step) {
    if (!s.misses) return null;
    const out = el("div.stack", { "aria-live": "polite" });
    const row = el("div.row");
    const add = (label, support, text) =>
      row.append(
        el(
          "button",
          {
            type: "button",
            on: {
              click: () => {
                this.support(support);
                out.textContent = "";
                out.append(el("p.note", null, text));
              },
            },
          },
          this.t(label),
        ),
      );
    add("hintMethod", "method-hint", method);
    if (s.misses > 1) add("hintStep", "worked-step", step);
    return el("div.stack", null, row, out);
  }

  junctionConsole(s) {
    let branch = 0;
    this.openPanel(this.t("juncTitle"), (body) => {
      const was = s.posted;
      const upper = amountField(this.t("timeUpper"), was ? amountText(was.upper) : "");
      const lower = amountField(this.t("timeLower"), was ? amountText(was.lower) : "");
      const note = notice();
      const go = () => {
        const times = { upper: upper.read(), lower: lower.read() };
        if (!times.upper?.n || !times.lower?.n) {
          note.textContent = this.t("timesMissing");
          return;
        }
        if (!branch) {
          note.textContent = this.t("leverMissing");
          return;
        }
        this.closePanel();
        const tu = amountText(times.upper);
        const tl = amountText(times.lower);
        this.decide(
          "ratio",
          {
            en: `Posted ${tu} and ${tl} min, took the ${branch === 1 ? "upper" : "lower"} branch`,
            es: `Puso ${tu} y ${tl} min, ramal ${branch === 1 ? "superior" : "inferior"}`,
          },
          { type: "branch", stop: s.id, branch, ...times, only: this.only },
          { mechanic: "compare-rates", lesson: "3-5", detail: { branch, ...times } },
        );
      };
      const line = (b, tag) =>
        `${tag}: ${b.len} ${this.t("mi")} · ${this.t("limit")} ${b.rate.d} ${this.t("mi")} : ${b.rate.t} ${this.t("min")}`;
      const { len, rate } = s.upper;
      body.append(
        el("p.note", null, this.t("juncNote")),
        el("p", null, line(s.upper, this.t("upper"))),
        upper.row,
        el("p", null, line(s.lower, this.t("lower"))),
        lower.row,
        el("h3", null, this.t("juncLever")),
        chips(
          [
            { label: this.t("pickUpper"), value: 1 },
            { label: this.t("pickLower"), value: 2 },
          ],
          (o) => o.value === branch,
          (o) => {
            branch = o.value;
          },
        ),
        this.hints(
          s,
          this.t("juncMethod"),
          this.t("juncStep", { len, d: rate.d, t: rate.t, k: amountText({ n: len, d: rate.d }) }),
        ),
        note,
        el("button.primary", { type: "button", on: { click: go } }, this.t("goJunction")),
      );
    });
  }

  /** "1 cell", "3 cells". */
  cellText(n) {
    return `${n} ${this.t(n === 1 ? "cell" : "cells")}`;
  }

  depotConsole(s) {
    const w = this.world;
    const { d, t } = s.rate;
    this.openPanel(this.t("depotTitle"), (body) => {
      const cells = amountField(this.t("depotCells"));
      const note = notice();
      const go = () => {
        const n = cells.whole();
        if (!n) {
          note.textContent = this.t("cellsMissing");
          return;
        }
        if (n > w.budget) {
          note.textContent = this.t("noCells");
          return;
        }
        this.closePanel();
        this.decide(
          "ratio",
          {
            en: `Loaded ${n} ${n === 1 ? "cell" : "cells"} for ${s.span} mi`,
            es: `Cargó ${n} ${n === 1 ? "celda" : "celdas"} para ${s.span} mi`,
          },
          { type: "load", stop: s.id, cells: n, only: this.only },
          { mechanic: "unit-rate", lesson: "3-8", detail: { cells: n, span: s.span, rate: s.rate } },
        );
      };
      body.append(
        el("p.note", null, this.t(t === 1 ? "depotNote1" : "depotNote", { d, t, span: s.span })),
        el("p.muted", null, `${this.t("cellsLeft")}: ${w.budget}`),
      );
      if (needsSupply(w))
        body.append(
          el("p.note", null, this.t("supplyNote")),
          el(
            "button.gold",
            {
              type: "button",
              on: {
                click: () => {
                  this.closePanel();
                  this.support("supply-car");
                  this.decide(
                    "supply",
                    { en: "Called the supply car", es: "Llamó al vagón de suministro" },
                    { type: "resupply" },
                    { mechanic: "unit-rate", lesson: "3-8" },
                  );
                },
              },
            },
            this.t("supplyGo"),
          ),
        );
      body.append(
        cells.row,
        this.hints(
          s,
          this.t("depotMethod"),
          this.t(t === 1 ? "depotStep1" : "depotStep", { d, t, span: s.span, k: s.span / d }),
        ),
        note,
        el("button.primary", { type: "button", on: { click: go } }, this.t("loadGo")),
      );
    });
  }

  // ---------- Reality Shift ----------
  buildShift(body, mv, commit) {
    const w = mv.worlds[PRIME];
    const s = standingAt(mv.world) || (w.train.mode === "drive" ? standingAt(w) : null);
    if (!s) {
      body.append(el("p.note", null, this.t("shiftNeedStop")));
      return;
    }
    const go = (variable, from, to, label) => commit({ stop: s.id, variable, from, to }, label);
    const openBtn = (fn) => el("button.gold", { type: "button", on: { click: fn } }, this.t("shiftOpen"));
    if (s.kind === "couple") {
      let d = s.dOptions[(s.dOptions.indexOf(s.gear.d) + 1) % s.dOptions.length];
      let t = s.gear.t;
      const math = el("div.math");
      const show = () => {
        math.textContent = `${d} ${this.t("mi")} : ${t} ${this.t("min")}`;
      };
      const pickD = (o) => {
        d = o.value;
        show();
      };
      const setT = (v) => {
        t = v;
        show();
      };
      body.append(
        el("h3", null, this.t("shiftGear")),
        math,
        chips(s.dOptions.map((v) => ({ label: String(v), value: v })), (o) => o.value === d, pickD),
        stepper(this, this.t("gearT"), () => t, setT, 1, s.tMax),
        el("p.muted", null, this.t("shiftHint")),
        openBtn(() => go("gear", { ...s.gear }, { d, t }, { en: `Shift: gear ${d}:${t}`, es: `Cambio: engranaje ${d}:${t}` })),
      );
      show();
    } else if (s.kind === "junction") {
      const other = s.branch === 1 ? 2 : 1;
      const label = {
        en: `Shift: ${other === 1 ? "upper" : "lower"} branch`,
        es: `Cambio: ramal ${other === 1 ? "superior" : "inferior"}`,
      };
      body.append(
        el("h3", null, this.t("shiftBranch")),
        el("p.muted", null, this.t("shiftHint")),
        openBtn(() => go("branch", s.branch, other, label)),
      );
    } else {
      let cells = (s.cells || 1) + 1;
      const math = el("div.math");
      const show = () => {
        math.textContent = this.cellText(cells);
      };
      const setCells = (v) => {
        cells = v;
        show();
      };
      body.append(
        el("h3", null, this.t("shiftCells")),
        math,
        stepper(this, this.t("depotCells"), () => cells, setCells, 1, 20),
        el("p.muted", null, this.t("shiftHint")),
        openBtn(() => go("cells", s.cells, cells, {
          en: `Shift: ${cells} ${cells === 1 ? "cell" : "cells"}`,
          es: `Cambio: ${cells} ${cells === 1 ? "celda" : "celdas"}`,
        })),
      );
      show();
    }
  }

  onCounterfactual(e) {
    if (e.type === "outcome")
      this.toast(this.t(e.ok ? "counterOk" : "counterBad"));
  }

  // ---------- presentation ----------
  onEvent(e) {
    const w = this.world;
    switch (e.type) {
      case "launch":
        this.audio.sfx("whistle");
        break;
      case "arrive":
        this.audio.sfx(e.who === "you" ? "checkpoint" : "tick");
        break;
      case "switch":
        this.audio.sfx("lock");
        break;
      case "noSwitch":
        if (!this.said.noSwitch) {
          this.said.noSwitch = 1;
          this.toast(this.t("noSwitch"));
        }
        break;
      case "bump":
        this.audio.sfx("strain");
        this.camera.kick(3);
        this.toast(this.t("bumped"));
        if (!this.said.cart) {
          this.said.cart = 1;
          this.say(this.t("dispatch"), this.t("cartAhead"));
        }
        break;
      case "buffer":
        this.audio.sfx("brake");
        break;
      case "signal":
        this.audio.sfx("brake");
        if (!this.said.signal) {
          this.said.signal = 1;
          this.say(this.t("dispatch"), this.t("signalStop"));
        }
        break;
      case "coast":
        this.audio.sfx("strain");
        break;
      case "refuse":
        this.say("wren", this.t(e.key), "worried");
        break;
      case "newNumbers":
        this.toast(this.t("newNumbers"));
        break;
      case "resupply":
        this.audio.sfx("power");
        this.say(this.t("dispatch"), this.t("supplied", { n: w.budget }));
        break;
      case "stopDone": {
        // Solved only in the reality the student is not in: nothing to explain here.
        if ((e.reality ?? PRIME) !== this.subject.active) break;
        const s = stopAt(w, e.stop);
        this.fx.emit(
          s.x * MI + s.span * MI,
          LANE_Y[0] - 60,
          30,
          170,
          0,
          -Math.PI / 2,
          Math.PI * 2,
          0.9,
        );
        const k = s.kind;
        if (!this.asked[k]) this.later(2.6, () => this.askOnce(k, s));
        break;
      }
    }
  }

  askOnce(kind, s) {
    if (this.asked[kind] || this.mode !== "play") return;
    this.asked[kind] = true;
    const o = {
      couple: {
        prompt: this.t("explainGear", { name: s.name }),
        frames: [this.t("frameGear1"), this.t("frameGear2")],
        mechanic: "equivalent-rates",
      },
      junction: {
        prompt: this.t("explainJunction"),
        frames: [this.t("frameJ1"), this.t("frameJ2")],
        mechanic: "compare-rates",
      },
      depot: {
        prompt: this.t("explainDepot"),
        frames: [this.t("frameD1"), this.t("frameD2")],
        mechanic: "unit-rate",
      },
    }[kind];
    this.explain(o);
  }
}

define("ewl-ratio-rush", RatioRush);
export { compare, equivalent, fracText, LEVELS, RatioRush };
