// RATIO RUSH — a rail adventure on the Meridian Line (lessons 3-1, 3-2, 3-3,
// 3-4, 3-5, 3-8, 3-9).
//
// You drive a locomotive from signal to signal. At each signal the mathematics
// takes over: you write the values (a gear, two branch times, a train of cars, a
// unit price, points on a grid, a scale factor) and the line does exactly that.
// A miss fails the way the values fail, then the signal deals new numbers.
//
// Reality Shift: at any signal, open a second reality with one of your values
// changed. Both realities then run at once.

import { el } from "../../runtime/chrome.js";
import { chips } from "../../runtime/controls.js";
import { Multiverse, PRIME } from "../../runtime/multiverse.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { ACTS, GRID, money } from "./acts.js";
import { amountField, notice } from "./field.js";
import { createWorld, dealKey, LEVELS, MI, RAIL } from "./levels.js";
import { amountText, parseAmount, typedProblem } from "./math.js";
import { draw, drawBackdrop, drawOverlay, signed } from "./render.js";
import { focusStop, nextStop, rules, standingAt, stopAt } from "./rules.js";
import { signScale } from "./place.js";
import { flush, ink, sampleCars, SCENES, setWriting, startInk, stateOf } from "./scenes.js";
import { NOUNS, STRINGS } from "./strings.js";

const WORDS = ["mi", "min", "you", "upper", "lower", "limit", "station", "charger", "motor", "rack", "opensAt", "dropsAt", "pace", "bridge", "order", "sample", "seller", "onLine", "lineRatio", "gearA", "bigger", "smaller"];

/** How much of the line each signal's scene needs beside its signal, in world units. */
const WIDE = { couple: 560, junction: 880, depot: 700, yard: 660, market: 480, coal: 480, bridge: 830, graph: 640, check: 690, missing: 690, pairs: 650 };

const level = (id, lesson, standard, en, es, den, des, extra) => ({
  id,
  lesson,
  standard,
  title: { en, es },
  discovery: { en: den, es: des },
  ...(extra ? { extra: true } : {}),
});

const CATALOG = [
  level("coupling-run", "3-3", "6.AT.3a", "Coupling Run", "Recorrido de enganche",
    "Equivalent ratios name the same rate: 6 miles in 4 minutes keeps pace with 3 miles in 2 minutes, every minute of the way.",
    "Las razones equivalentes nombran la misma tasa: 6 millas en 4 minutos lleva el mismo paso que 3 millas en 2 minutos, en cada minuto del camino."),
  level("junction-run", "3-5", "6.AT.3", "Junction Run", "Recorrido de cambios",
    "To compare two routes, compare what each rate does with its own distance: the longer way can be the faster one.",
    "Para comparar dos rutas, compara lo que hace cada tasa con su propia distancia: el camino más largo puede ser el más rápido."),
  level("charge-line", "3-8", "6.AT.2", "Charge Line", "Línea de carga",
    "A unit rate compares fairly: miles for one cell tells which motor goes farther, and how many cells a trip needs.",
    "Una tasa unitaria compara de forma justa: las millas por una celda dicen qué motor llega más lejos y cuántas celdas pide un viaje."),
  level("freight-yard", "3-1", "6.AT.1", "Freight Yard", "Patio de carga",
    "A ratio compares two quantities in order. It can compare part to part, like timber to grain, or part to whole, like tank cars to all cars.",
    "Una razón compara dos cantidades en orden. Puede comparar parte con parte, como madera y grano, o parte con todo, como cisternas y todos los vagones.", true),
  level("fuel-dock", "3-2", "6.AT.2", "Fuel Dock", "Muelle de carga",
    "A unit rate is the amount for one: one barrel's price, or one mile's minutes. It makes deals and trips easy to compare.",
    "Una tasa unitaria es la cantidad para uno: el precio de un barril o los minutos de una milla. Así comparas ofertas y viajes.", true),
  level("signal-tower", "3-4", "6.AT.3a", "Signal Tower", "Torre de señales",
    "Pairs from a ratio table lie on one straight line through (0, 0). The order matters: the across value comes first.",
    "Los pares de una tabla de razones quedan en una sola recta que pasa por (0, 0). El orden importa: primero el valor a lo ancho.", true),
  level("sorting-yard", "3-9", "6.AT.3", "Sorting Yard", "Patio de clasificación",
    "Equivalent ratios come from multiplying or dividing both parts by the same number. Adding the same amount does not keep a ratio.",
    "Las razones equivalentes salen de multiplicar o dividir las dos partes por el mismo número. Sumar la misma cantidad no conserva la razón.", true),
];

const mech = (id, action, relationship, stateChange, visible, evidence) => ({ id, action, relationship, stateChange, visible, evidence });

const SHEET = `
.frame[data-view=stack] #hud{grid-template-columns:minmax(0,1fr) auto}
.frame[data-view=stack] .objective{min-width:0}
.frame:not([data-view=stack]) .toast{top:8px}
.frame:has(.panel:not([hidden])) .caption{display:none}
.entry{display:grid;grid-template-columns:1fr 6em;gap:8px;align-items:center;font-weight:700}
.entries{display:grid;gap:8px}
.entries.two{grid-template-columns:1fr 1fr}
.entries.two .entry{grid-template-columns:minmax(0,1fr) 4.2em;gap:6px}
.facts:not(.sr){position:sticky;top:-10px;z-index:2}
.facts{margin:0;padding:6px 10px;list-style:none;font-weight:700;font-variant-numeric:tabular-nums;background:linear-gradient(180deg,#061b27,#0c2c3c);border:1px solid #2f667f;border-radius:10px}
.frame .panel canvas.plotpad{position:static;display:block;width:100%;height:auto;flex:none;align-self:center;max-width:250px;aspect-ratio:1;margin:0 auto;border:3px solid #c9932f;border-radius:8px;background:#0e2f3b;touch-action:none;cursor:crosshair}
.frame[data-view=stack] .panel canvas.plotpad,.frame[data-view=side] .panel canvas.plotpad{width:100%;height:auto;max-width:200px}
.tip{margin:0;border-left:4px solid var(--teal);padding:4px 10px;background:#0b2636}
.say{min-height:1.4em;margin:0;color:var(--gold);font-weight:700}
.frame[data-view=stack] .say:empty,.frame[data-view=side] .say:empty{display:none}
.facts.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);padding:0}
:host([data-contrast]) .tip,:host([data-contrast]) .facts,:host([data-contrast]) .plotpad{background:#000;color:#fff}
`;

class RatioRush extends UniverseGame {
  static def = {
    id: "ratio-rush",
    title: { en: "RATIO RUSH", es: "CARRERA DE RAZONES" },
    tagline: {
      en: "The Meridian Line is shut. Write the ratios that run it, signal by signal.",
      es: "La Línea Meridiana está cerrada. Escribe las razones que la mueven, señal por señal.",
    },
    bed: "rail",
    lessons: ["3-1", "3-2", "3-3", "3-4", "3-5", "3-8", "3-9"],
    uses: { multiverse: true, shift: true },
    floor: "wood",
    concepts: [],
    levels: CATALOG,
    mechanics: [
      mech("equivalent-rates", "write a gear: d miles every t minutes", "two trains stay level only when d : t is equivalent to the partner's ratio", "both trains leave the signal at once", "they arrive together or apart; a mark on the rail for each minute", "tags ratio-scaled-additively, ratio-inverted"),
      mech("compare-rates", "post each branch's minutes and set the lever", "time = length ÷ rate", "each gate opens at the posted minute", "a train meets its gate open or shut", "tags rate-not-per-one, ratio-inverted, ratio-compared-without-common-basis"),
      mech("unit-rate", "choose a motor and load cells", "reach = cells × miles per cell", "the train rolls until the charge is spent", "short of, at or past the charger", "tags rate-not-per-one, ratio-compared-without-common-basis"),
      mech("write-ratio", "write how many of each car", "part-to-part or part-to-whole, in order", "the cars roll to the crane", "the crane lifts whole groups; cars left over stay", "tags ratio-inverted, ratio-as-difference, ratio-scaled-additively"),
      mech("find-unit-rate", "write unit prices or minutes per mile, then act on them", "total ÷ count", "stalls, lamps and a drawbridge do what was written", "the written price times the count; lamps against the train", "tags rate-not-per-one, ratio-inverted"),
      mech("graph-ratio", "plot points", "y = (d ÷ t) x through the origin", "the train follows the plotted path", "a kinked path beside the ratio's straight line", "tag coord-xy-swapped"),
      mech("equivalent-ratios", "write scale factors and terms", "multiply or divide both parts", "switches, gears and couplers move", "trains stop at a wrong switch", "tag ratio-scaled-additively"),
      mech("reality-shift", "open a second reality with one value changed", "the same model with one changed variable", "two worlds step together", "two runs and a table of what changed", "the shift is a recorded decision"),
    ],
  };

  static strings = STRINGS;

  rules = rules;
  said = {};
  asked = {};

  connectedCallback() {
    if (!this.started) {
      // A level finished before later ones existed still opens the one after it.
      const reached = Math.max(0, ...this.save.completed.map((id) => CATALOG.findIndex((l) => l.id === id) + 1));
      this.save.unlocked = Math.max(this.save.unlocked, Math.min(CATALOG.length - 1, reached));
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(SHEET);
      this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, sheet];
    }
    super.connectedCallback();
  }

  get dealt() {
    this.save.objects.dealt ||= {};
    return this.save.objects.dealt;
  }

  createWorld(index, seed) {
    return createWorld(index, seed, this.dealt);
  }

  /** "1 cell", "3 celdas". */
  count(n, noun) {
    return `${n} ${NOUNS[this.lang][noun][n === 1 ? 0 : 1]}`;
  }

  t(key, vars) {
    if (vars && /^coal(Short|Over)$/.test(key) && typeof vars.got === "number")
      return super.t(key, { ...vars, got: this.count(vars.got, "sack") });
    return super.t(key, vars);
  }

  // ---------- picture ----------
  /**
   * Frame everything the signal writes inside the part of the stage that the
   * bar, the tools, the toast, the prompt, the captions and a console leave free.
   */
  focus(w) {
    const cam = this.camera;
    const { mode, scale } = this.view;
    const s = signed(w);
    if (!s) {
      cam.targetZoom = Math.min(1, Math.max(0.6, (cam.w - cam.cover.r) / 620));
      const h = (cam.h - cam.cover.b) / cam.targetZoom;
      return { x: w.train.x * MI + 40, y: RAIL + 80 - h * 0.44, face: 0 };
    }
    const ox = s.x * MI;
    const panel = this.$("panel");
    // A console just closed must not squeeze the signs for a frame.
    this.measureCover();
    // On a wide screen the console lies over the stage without the camera knowing.
    const { x: sx, y: sy, w: sw, h: sh } = this.view;
    const beside = mode !== "stack" && !panel.hidden ? Math.max(0, sx + sw - panel.offsetLeft) / scale : 0;
    const under = Math.max(cam.cover.r, beside);
    const free = cam.w - under;
    const tall = cam.h - cam.cover.b;
    // A console that has grown since it was measured still counts in full.
    const over = mode === "stack" && !panel.hidden ? Math.max(0, sy + sh - panel.offsetTop) / scale : 0;
    const clear = cam.h - Math.max(cam.cover.b, over);
    // CSS px taken above and below the stage by what lies over it.
    const [above, below] = mode === "stack" ? (cam.cover.b || over ? [62, 8] : [120, 80]) : mode === "side" ? [58, 122] : [92, 172];
    const top = above / scale;
    const room = Math.max(60, clear - top - below / scale);
    const slack = cam.cover.b ? 4 : 30;
    const written = signed(w) === this.inkStop ? ink.filter((i) => !i.quiet) : [];
    const fit = (items, engine) => {
      let x0 = ox + 20;
      let x1 = ox + 420;
      let y0 = RAIL - 240;
      let y1 = RAIL + 20;
      for (const i of items) {
        x0 = Math.min(x0, i.x);
        x1 = Math.max(x1, i.x + i.w);
        y0 = Math.min(y0, i.y);
        y1 = Math.max(y1, i.y + i.h);
      }
      // Keep the engine in the picture where there is width to spare.
      if (engine && mode !== "stack") x0 = Math.min(x0, ox - 220);
      y0 -= slack;
      y1 += slack;
      const zoom = Math.max(0.12, Math.min(1, free / (x1 - x0 + 30), room / (y1 - y0)));
      return { x0, x1, y0, y1, zoom };
    };
    let shot = fit(written, true);
    // Too small to read the world's signs beside a console: it states them, so
    // the picture closes in on what has to be counted.
    const hush = !panel.hidden && shot.zoom < signScale(scale);
    if (hush) shot = fit(written.filter((i) => i.thing), false);
    const { x0, x1, y0, y1, zoom } = shot;
    cam.targetZoom = zoom;
    // Signs may stand higher than the picture is framed: up to the message strip.
    Object.assign(this.picture, { hush, cssPerUnit: scale, safe: { x0: 2, x1: free - 2, y0: mode === "stack" ? 56 / scale : top, y1: mode === "side" && !cam.cover.r ? Math.max(top + room, clear - 112 / scale) : top + room } });
    const y = (y0 + y1) / 2 - (top + room / 2) / zoom;
    return { x: (x0 + x1) / 2 + (under - cam.cover.r) / 2 / zoom, y: y + (tall / zoom) * 0.56, face: 0 };
  }

  /** The focus is exact: no pull back toward the player on a small screen. */
  aim() {
    return this.focus(this.world);
  }

  bounds(w) {
    return { x: -4000, y: -3000, w: w.len * MI + 8000, h: 7000 };
  }

  titleShot(world, wide) {
    const x = world.train.x * MI;
    return wide ? { x: x - 120, y: RAIL - 70, zoom: 1.5, fx: 0.29, fy: 0.62 } : { x: x - 120, y: RAIL - 70, zoom: 1.2, fx: 0.5, fy: 0.34 };
  }

  progress(w) {
    return [w.stops.filter((s) => s.done).length, w.stops.length];
  }

  get words() {
    const out = {};
    for (const k of WORDS) out[k] = this.t(k);
    return out;
  }

  get picture() {
    if (this.cache?.lang !== this.lang)
      this.cache = {
        lang: this.lang,
        words: this.words,
        count: (n, noun) => this.count(n, noun),
        tr: (k, v) => this.t(k, v),
        yardWords: (f) => this.yardWords(f),
        name: (id) => this.t(`train${id.slice(1)}`),
      };
    this.cache.cam = this.camera;
    this.cache.lowfx = this.lowfx;
    return this.cache;
  }

  drawBackdrop(ctx, cam, w, t) {
    drawBackdrop(ctx, cam, w, t, this.lowfx);
  }

  draw(ctx, w, t) {
    draw(ctx, w, this.reduced ? 0 : t, this.picture);
    this.inkStop = signed(w);
  }

  drawOverlay(ctx) {
    drawOverlay(ctx, this.picture);
  }

  /** Both realities' versions of the signal in question, one above the other. */
  drawInvestigation(ctx, mv, cw, ch) {
    ctx.fillStyle = "#0b2030";
    ctx.fillRect(0, 0, cw, ch);
    const view = this.picture;
    const s0 = focusStop(mv.worlds[0]);
    if (!s0) return;
    mv.worlds.forEach((w, i) => {
      const s = stopAt(w, s0.id);
      const h = ch / mv.worlds.length;
      const k = Math.min(cw / (WIDE[s.kind] + 60), h / 430);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, i * h, cw, h);
      ctx.clip();
      ctx.translate(30 * k, i * h + h - (RAIL + 62) * k);
      ctx.scale(k, k);
      const st = s.last ? { v: s.last.v, form: s.last.form, p: 1, m: 999, out: s.last.ok ? 1 : 0 } : stateOf(w, s);
      startInk();
      setWriting(true);
      if (st) SCENES[s.kind](ctx, { w, s, st, ox: 0, t: 0, view });
      flush(ctx);
      ctx.restore();
      ctx.font = '700 14px "Atkinson Hyperlegible", system-ui, sans-serif';
      ctx.textAlign = "left";
      ctx.fillStyle = i ? "#f2b84b" : "#6fe3d8";
      ctx.fillText(`${this.t(i ? "realityB" : "realityA")}${st ? "" : ` — ${this.t("notRun")}`}`, 10, i * h + 18);
    });
  }

  measureLabel(key) {
    if (key === "result") return this.t("m_result");
    const s = focusStop(this.world);
    const f = ACTS[s.kind].fields(s.form).find((x) => x.key === key);
    return f ? this.t(f.label, { i: f.i }) : key;
  }

  fmt(key, v) {
    if (v === undefined) return this.t("notRun");
    if (key === "result") return this.t(v);
    const s = focusStop(this.world);
    const f = ACTS[s.kind].fields(s.form).find((x) => x.key === key);
    const opt = f?.pick?.find((p) => p[0] === v);
    return opt ? this.t(opt[1]) : String(v);
  }

  onLevelStart() {
    this.said = {};
    this.say(this.t("dispatch"), this.t("hello"));
  }

  // ---------- words ----------
  objective(w) {
    const s = nextStop(w);
    if (!s) return this.t("objExit");
    if (w.train.mode === "drive" && w.train.x < s.x - 0.5) return this.t("objDrive");
    const key = `obj${s.kind[0].toUpperCase()}${s.kind.slice(1)}`;
    return this.t(key, { name: this.picture.name(s.id) });
  }

  describe(w) {
    const s = nextStop(w);
    const parts = [this.tx(this.level.title), this.objective(w)];
    if (s && standingAt(w)) parts.push(this.intro(s));
    return parts.join(". ");
  }

  /** The order's two parts with their nouns, so "1 timber car" stays singular. */
  yardWords(f) {
    const [x, y] = f.variant === 1 ? ["tank", "flat"] : ["timber", "grain"];
    return { x: this.count(f.a, x), y: this.count(f.b, y) };
  }

  /** The console's two short sentences: what this signal states. */
  intro(s) {
    const f = s.form;
    const name = this.picture.name(s.id);
    const vars = {
      couple: () => ({ name, pd: f.partner.d, pt: f.partner.t, minT: f.minT }),
      depot: () => ({ rack: this.count(f.rack, "cell"), span: f.span }),
      yard: () => ({ ...this.yardWords(f), w: f.a + f.b, lo: f.min, hi: f.max }),
      coal: () => ({ need: this.count(f.need, "sack") }),
      bridge: () => ({ d: f.rate.d, t: f.rate.t, len: f.len }),
    }[s.kind]?.();
    const n = ["couple", "yard", "graph"].includes(s.kind) ? f.variant : "";
    return this.t(`note_${s.kind}${n}`, vars);
  }

  /** What the boards at this signal show, in words: for a small screen and a screen reader. */
  facts(s) {
    const f = s.form;
    const mi = this.t("mi");
    const min = this.t("min");
    const deal = (id, noun) => `${this.t(`seller${id}`)}: ${this.t(noun === "sack" ? "dealSack" : "dealBarrel", { n: this.count(f[id].q, noun), c: f[id].c })}`;
    switch (s.kind) {
      case "junction":
        return ["upper", "lower"].map((k) => `${this.t(k)}: ${f[k].len} ${mi}, ${this.t("limit")} ${f[k].rate.d} ${mi} : ${f[k].rate.t} ${min}`);
      case "depot":
        return ["A", "B"].map((id) => `${this.t(`motor${id}`)}: ${f[id].d} ${mi} : ${this.count(f[id].t, "cell")}`);
      case "market":
        return [deal("A", "barrel"), deal("B", "barrel")];
      case "coal":
        return [deal("A", "sack"), deal("B", "sack")];
      case "graph": {
        if (f.variant === 1) return [`${this.t("onLine")}: (${f.seen * f.rate.t}, ${f.seen * f.rate.d})`];
        const flip = f.variant === 2;
        const rows = f.ks.map((k, i) => {
          const a = f.hide[i] === "minutes" ? "?" : k * f.rate.t;
          const b = f.hide[i] === "miles" ? "?" : k * f.rate.d;
          return flip ? `${b} | ${a}` : `${a} | ${b}`;
        });
        return [flip ? `${mi} | ${min}` : `${min} | ${mi}`, ...rows];
      }
      case "check":
        return [`${this.t("lineRatio")}: ${f.line.join(" : ")}`, ...f.trains.map((x, i) => `${this.t("fTrain", { i: i + 1 })}: ${x.join(" : ")}`)];
      case "missing":
        return [f.from.join(" : "), `${f.to} : ?`];
      case "pairs":
        return [`${this.t("lineRatio")}: ${f.line.join(" : ")}`];
      case "yard":
        // The sample is read, not told: its cars in a row, one by one.
        return f.variant === 2 ? [`${this.t("sample")}: ${sampleCars(f).map((k) => NOUNS[this.lang][k][0]).join(", ")}`] : [];
      default:
        return [];
    }
  }

  interactable(w) {
    const s = standingAt(w);
    return s ? { id: s.id, stop: s, what: this.t("useSignal") } : null;
  }

  nextStop(w) {
    if (w.train.mode !== "drive") return null;
    const s = nextStop(w);
    if (s) return Math.abs(w.train.x - s.x) < 0.05 ? null : { id: s.id, x: s.x, y: 0, what: this.t("whatSignal") };
    return { id: "exit", x: w.exit + 0.5, y: 0, what: this.t("whatExit") };
  }

  interact(target) {
    this.console(target.stop);
  }

  get only() {
    return this.subject instanceof Multiverse && this.subject.shifted ? this.subject.active : undefined;
  }

  // ---------- consoles ----------
  /** The hint ladder: the method after one miss, one concrete step after two. */
  hints(s) {
    if (!s.misses) return null;
    const out = el("div", { "aria-live": "polite" });
    const row = el("div.row");
    const f = s.form;
    const vars = {
      couple: () => ({ pd: f.partner.d, pt: f.partner.t, minT: f.minT }),
      junction: () => ({ d: f.upper.rate.d, len: f.upper.len }),
      depot: () => ({ d: f.A.d, t: f.A.t }),
      yard: () => ({ ...this.yardWords(f), w: f.a + f.b }),
      market: () => ({ c: f.A.c, q: f.A.q }),
      coal: () => ({ c: f.A.c, q: f.A.q }),
      bridge: () => ({ d: f.rate.d, t: f.rate.t }),
      graph: () => (f.ks ? { x: f.ks[0] * f.rate.t, y: f.ks[0] * f.rate.d } : {}),
      check: () => ({ a: f.line[0], b: f.line[1], d: f.trains[0][0] }),
      missing: () => ({ x: f.from[0], to: f.to }),
      pairs: () => ({ p: f.line[0], q: f.line[1] }),
    }[s.kind]();
    const add = (label, support, key) =>
      row.append(
        el("button", { type: "button", on: { click: () => {
          this.support(support);
          out.textContent = "";
          out.append(el("p.tip", null, this.t(key, vars)));
        } } }, this.t(label)),
      );
    const variant = ["couple", "graph"].includes(s.kind) ? f.variant : "";
    add("hintMethod", "method-hint", s.kind === "yard" ? `m_yard${f.variant}` : `m_${s.kind}`);
    if (s.misses > 1) add("hintStep", "worked-step", s.kind === "yard" ? `s_yard${f.variant}` : `s_${s.kind}${variant}`);
    return el("div.stack", null, row, out);
  }

  /** One input per field; nothing is filled in for the student. */
  form(fields, values) {
    const boxes = [];
    const grid = el(`div.entries${fields.length > 3 ? ".two" : ""}`);
    const nodes = [];
    for (const f of fields) {
      const label = this.t(f.label, { i: f.i });
      if (f.pick) {
        nodes.push(
          el("h3", null, label),
          chips(f.pick.map(([value, key]) => ({ value, label: this.t(key) })), (o) => o.value === values[f.key], (o) => {
            values[f.key] = o.value;
          }),
        );
        continue;
      }
      const box = amountField(label, values[f.key] ?? "", () => {
        values[f.key] = box.input.value;
        box.changed?.();
      });
      box.row.className = "entry";
      box.row.removeAttribute("style");
      box.input.style.width = "100%";
      box.input.style.minWidth = "0";
      box.key = f.key;
      if (!boxes.length) nodes.push(grid);
      boxes.push(box);
      grid.append(box.row);
    }
    return { nodes, boxes };
  }

  /** The typed words as values, or the message saying what is still empty. */
  read(fields, values) {
    const out = {};
    for (const f of fields) {
      if (f.pick) {
        if (!values[f.key]) return { error: "missingPick" };
        out[f.key] = values[f.key];
      } else {
        const v = parseAmount(values[f.key] ?? "");
        if (!v) return { error: "missingValues" };
        const bad = typedProblem(f.money, values[f.key]);
        if (bad) return { error: bad };
        out[f.key] = v;
      }
    }
    return { values: out };
  }

  console(s) {
    const act = ACTS[s.kind];
    const fields = act.fields(s.form);
    const values = {};
    this.openPanel(this.t(`title_${s.kind}`), (body) => {
      const note = el("p.say", { role: "alert" });
      const { nodes, boxes } = this.form(fields, values);
      const go = () => {
        const read = this.read(fields, values);
        const bad = read.error || act.refuse(s.form, read.values);
        if (bad) {
          note.textContent = this.t(bad);
          return;
        }
        this.closePanel();
        const shown = fields
          .map((f) => (f.pick ? read.values[f.key] : amountText(read.values[f.key])))
          .join(", ");
        this.decide(
          "ratio",
          { en: `${STRINGS.en[`title_${s.kind}`]}: ${shown}`, es: `${STRINGS.es[`title_${s.kind}`]}: ${shown}` },
          { type: "answer", stop: s.id, values: read.values, only: this.only },
          { mechanic: act.mechanic, lesson: act.lesson, detail: { values: read.values } },
        );
      };
      body.append(el("p.note", null, this.intro(s)));
      const facts = this.facts(s);
      if (facts.length) body.append(el(`ul.facts${s.kind === "yard" ? ".sr" : ""}`, null, facts.map((x) => el("li", null, x))));
      if (s.kind === "graph") body.append(this.plotPad(s, values, boxes));
      body.append(...nodes, this.hints(s), note, el("button.primary", { type: "button", on: { click: go } }, this.t(`go_${s.kind}`)));
      body.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && e.target.tagName === "INPUT") go();
      });
    });
    // Opening focuses the first control, which can scroll the data out of sight.
    this.$("panel").scrollTop = 0;
  }

  /** The grid to tap: each tap writes the next point into its two boxes. */
  plotPad(s, values, boxes) {
    const size = 260;
    const pad = 22;
    const step = (size - pad - 8) / GRID;
    const canvas = el("canvas.plotpad", { width: size * 2, height: size * 2, role: "img", "aria-label": this.t("graphPad") });
    const g = canvas.getContext("2d");
    let next = 0;
    const paint = () => {
      g.setTransform(2, 0, 0, 2, 0, 0);
      g.clearRect(0, 0, size, size);
      g.strokeStyle = "rgba(169,194,205,.45)";
      g.lineWidth = 1;
      g.font = '700 11px "Atkinson Hyperlegible", system-ui, sans-serif';
      g.fillStyle = "#f4ecd8";
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (let i = 0; i <= GRID; i++) {
        const at = pad + i * step;
        const up = size - pad - i * step;
        g.beginPath();
        g.moveTo(at, size - pad);
        g.lineTo(at, size - pad - GRID * step);
        g.moveTo(pad, up);
        g.lineTo(pad + GRID * step, up);
        g.stroke();
        if (i % 2 === 0) {
          g.fillText(String(i), at, size - 10);
          if (i) g.fillText(String(i), 10, up);
        }
      }
      for (let i = 1; i <= 3; i++) {
        const x = parseAmount(values[`x${i}`] ?? "");
        const y = parseAmount(values[`y${i}`] ?? "");
        if (!x || !y || x.n / x.d > GRID || y.n / y.d > GRID) continue;
        const px = pad + (x.n / x.d) * step;
        const py = size - pad - (y.n / y.d) * step;
        g.fillStyle = "#6fe3d8";
        g.beginPath();
        g.arc(px, py, 7, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#04201d";
        g.fillText(String(i), px, py);
      }
    };
    for (const b of boxes) b.changed = paint;
    canvas.addEventListener("pointerdown", (e) => {
      const r = canvas.getBoundingClientRect();
      const x = Math.round((((e.clientX - r.left) / r.width) * size - pad) / step);
      const y = Math.round((size - pad - ((e.clientY - r.top) / r.height) * size) / step);
      if (x < 0 || y < 0 || x > GRID || y > GRID) return;
      const i = (next % 3) + 1;
      next++;
      for (const [key, v] of [[`x${i}`, x], [`y${i}`, y]]) {
        values[key] = String(v);
        boxes.find((b) => b.key === key).input.value = String(v);
      }
      this.audio.sfx("tick");
      paint();
    });
    paint();
    return canvas;
  }

  // ---------- Reality Shift ----------
  buildShift(body, mv, commit) {
    const w = mv.worlds[PRIME];
    const s = standingAt(mv.world) || standingAt(w);
    if (!s) {
      body.append(el("p.note", null, this.t("shiftNeedStop")));
      return;
    }
    const fields = ACTS[s.kind].fields(s.form).filter((f) => !f.pick);
    let pick = fields[0];
    const values = {};
    const slot = el("div.stack");
    const note = notice();
    const show = () => {
      slot.textContent = "";
      const one = this.form([pick], values);
      slot.append(...one.nodes);
    };
    body.append(
      el("h3", null, this.t("shiftWhich")),
      chips(fields.map((f) => ({ label: this.t(f.label, { i: f.i }), f })), (o) => o.f === pick, (o) => {
        pick = o.f;
        show();
      }),
      el("h3", null, this.t("shiftNew")),
      slot,
      el("p.muted", null, this.t("shiftHint")),
      note,
      el("button.gold", { type: "button", on: { click: () => {
        const read = this.read([pick], values);
        if (read.error) {
          note.textContent = this.t(read.error);
          return;
        }
        const to = read.values[pick.key];
        const shown = pick.pick ? to : amountText(to);
        commit({ stop: s.id, variable: pick.key, from: null, to }, { en: `Shift: ${shown}`, es: `Cambio: ${shown}` });
      } } }, this.t("shiftOpen")),
    );
    show();
  }

  onCounterfactual(e) {
    if (e.type === "outcome") this.toast(this.t(e.ok ? "counterOk" : "counterBad"));
  }

  // ---------- going back ----------
  /** Numbers already answered never come back: a rewind meets the next ones. */
  onRewind() {
    for (const s of this.world.stops) {
      const n = this.dealt[dealKey(this.levelIndex, s.id)] | 0;
      if (s.done || n <= s.n) continue;
      this.timeline.mark("travel", { en: "New numbers", es: "Números nuevos" }, { type: "deal", stop: s.id, n });
      this.timeline.resolve({ ok: true, key: "" });
      this.subject.drain(this.events);
      for (const e of this.events.splice(0)) this.handle(e);
    }
  }

  // ---------- presentation ----------
  /** A caption about the last numbers never stands beside new ones. */
  clearCaption() {
    this.caption = null;
    this.$("caption").hidden = true;
  }

  onEvent(e) {
    const w = this.world;
    switch (e.type) {
      case "launch": {
        this.clearCaption();
        const key = dealKey(this.levelIndex, e.stop);
        this.dealt[key] = Math.max(this.dealt[key] | 0, e.n + 1);
        this.persist();
        this.audio.sfx("whistle");
        break;
      }
      case "signal":
        this.audio.sfx("brake");
        if (!this.said.signal) {
          this.said.signal = 1;
          this.say(this.t("dispatch"), this.t("signalStop"));
        }
        break;
      case "refuse":
        this.say("wren", this.t(e.key), "worried");
        break;
      case "newNumbers":
        this.clearCaption();
        this.toast(this.t("newNumbers"));
        break;
      case "stopDone": {
        // Solved only in the reality the student is not in: nothing to explain here.
        if ((e.reality ?? PRIME) !== this.subject.active) break;
        const s = stopAt(w, e.stop);
        this.fx.burst("confetti", s.x * MI + 200, RAIL - 220, { count: 40, speed: 220, spread: 6.28 });
        this.audio.sfx("power");
        const lesson = ACTS[s.kind].lesson;
        if (!this.asked[lesson]) this.later(3.2, () => this.askOnce(lesson, ACTS[s.kind].mechanic));
        break;
      }
    }
  }

  askOnce(lesson, mechanic) {
    if (this.asked[lesson] || this.mode !== "play" || this.world.run) return;
    this.asked[lesson] = true;
    this.explain({ prompt: this.t(`explain_${lesson.replace("-", "_")}`), frames: [this.t("frame1"), this.t("frame2")], mechanic });
  }
}

define("ewl-ratio-rush", RatioRush);
export { LEVELS, money, RatioRush };
