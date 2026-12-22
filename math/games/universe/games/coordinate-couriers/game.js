// COORDINATE COURIERS — a delivery adventure on the coordinate plane (7-5 to 7-9).
//
// Meridia is a city seen from above whose two canals are the axes. The student
// flies a courier to ordered pairs, writes the address of a lit lantern, winds
// cable cars to true distances, stands where a mirror will send them, and
// stakes parks by their vertices. Every number is the student's own.

import { el } from "../../runtime/chrome.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { IN } from "../../runtime/sim.js";
import { BOARD, deal, LEVELS } from "./levels.js";
import { firstStep, gridDistance, num, pointText } from "./math.js";
import { frameOf, geometry, Stage } from "./render.js";
import { createWorld, covered, nearestCorner, placing, ready, rules, snap } from "./rules.js";
import { STRINGS } from "./strings.js";

const CSS = `
.dock{position:absolute;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;overflow:auto;padding:10px;color:#f7eed8;background:linear-gradient(180deg,#24463f,#17342f 45%,#102722);border:1px solid #5f8368;border-top:3px solid #e0b45a;border-radius:16px;box-shadow:inset 0 1px 0 rgba(255,248,224,.25),0 10px 30px rgba(2,13,18,.5)}
.dock[hidden]{display:none}
.dock p{margin:0}
.dock .tag{display:grid;gap:2px;justify-items:center;text-align:center;background:linear-gradient(180deg,#f4ecd8,#e3d3ab);color:#1d3440;border-radius:10px;padding:6px 10px 8px;border:1px solid #b08a4a;box-shadow:0 3px 0 rgba(2,13,18,.35)}
.dock .tag small{font-weight:700;font-size:14px}
.dock .tag b{font-size:28px;line-height:1.1;font-variant-numeric:tabular-nums}
.dock .tag .list{display:grid;grid-template-columns:repeat(2,auto);gap:2px 12px;font-weight:700;font-size:17px;font-variant-numeric:tabular-nums}
.dock .say{font-size:15px;line-height:1.3;background:#0b211d;border-left:4px solid #6fe3d8;border-radius:4px 10px 10px 4px;padding:6px 10px}
.dock .say:empty{display:none}
.dock .say.bad{border-color:#ffb08f}
.dock button{min-height:44px;min-width:0;font-weight:700;padding:4px 8px}
.dock .row{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px;align-items:center;margin:0}
.dock .dial{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:6px}
.dock .xy{display:grid;grid-template-columns:auto 1fr auto 1fr;gap:6px;align-items:center;font-weight:700}
.dock .xy output{text-align:center;font-size:22px;color:#ffe2a0;background:#0b211d;border-radius:10px;padding:6px 0}
.dock button[aria-pressed=true]{background:#8ff0e4;color:#0b2b30;border-color:#e9fffb}
.dock .go{font-size:18px;background:linear-gradient(180deg,#f7d27a,#e0a33c 60%,#b97c22);color:#2a1a05;border-color:#ffe9b8}
.dock .go:disabled{filter:saturate(.3) brightness(.7)}
.dock .nudge{grid-template-columns:repeat(4,1fr)}
.dock .pair{display:grid;gap:6px}
.frame .hud>.caption#caption{display:none}
.frame[data-view=wide] .objective{max-width:26.5cqw;align-self:start}
.frame[data-view=stack] .hud{grid-template-columns:minmax(0,1fr) auto}
.frame[data-view=stack] .objective{min-width:0;font-size:14px;line-height:1.2;padding:4px 8px}
.frame[data-view=stack] .objective small{display:none}
.frame[data-view=stack] .tools{flex-direction:column;gap:2px}
.frame[data-view=stack] .tools button{padding:2px 8px;min-height:40px}
.frame[data-view=side] .objective{font-size:14px}
.frame[data-view=side] .dock{padding:6px;gap:5px}
.frame[data-view=side] .dock .tag b,.frame[data-view=stack] .dock .tag b{font-size:22px}
.frame[data-view=stack] .dock{border-radius:16px 16px 0 0;padding:6px 8px;gap:5px}
.frame[data-view=stack] .dock .tag{display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:0 10px;padding:3px 8px}
.frame[data-view=stack] .dock .say{font-size:14px;padding:3px 8px}
.frame[data-view=stack] .dock .tag .list{grid-template-columns:repeat(3,auto);font-size:15px}
 .dock .acts{display:flex;gap:6px}
.dock .acts button{flex:1 1 0}
.dock .acts .nud{flex:0 0 40px;padding:0}
.dock .acts button[hidden]{display:none}
.frame[data-view=stack] .dock.short{gap:4px;padding:4px 6px}
.frame[data-view=stack] .dock.short button{min-height:44px}
.frame[data-view=stack] .dock.short .say{font-size:13px;line-height:1.2}
.frame[data-view=stack] .dock.short .tag.dup{display:none}
.frame[data-view=stack] .dock.short .pair{grid-template-columns:1fr 1fr;gap:8px}
.frame[data-view=stack] .dock.short .xy{gap:3px}
.frame[data-view=stack] .dock.short .tag{gap:0 8px}
.frame[data-view=stack] .dock.short .tag small{font-size:13px}
.frame[data-view=stack] .dock.short .tag b{font-size:17px}
.frame[data-view=stack] .dock.short .acts button{font-size:14px;padding:2px}
:host([data-contrast]) .dock{background:#000;border-color:#fff}
canvas{touch-action:none}
`;

const LESSONS = ["7-5", "7-6", "7-7", "7-8", "7-9"];
const LEVEL_DEFS = [
  {
    id: "four-quadrants",
    lesson: "7-8",
    lessons: ["7-5", "7-8"],
    standard: "6.NOS.7",
    title: { en: "Four Quadrants", es: "Cuatro cuadrantes" },
    discovery: {
      en: "An ordered pair tells you how far to go along the x-axis first, then along the y-axis. The signs tell you the quadrant.",
      es: "Un par ordenado te dice cuánto avanzar primero por el eje x y luego por el eje y. Los signos te dicen el cuadrante.",
    },
  },
  {
    id: "cable-cars",
    lesson: "7-6",
    standard: "6.NOS.9",
    title: { en: "Cable Cars", es: "Teleféricos" },
    discovery: {
      en: "Between points on opposite sides of an axis, add the absolute values. On the same side, subtract them.",
      es: "Entre puntos en lados opuestos de un eje, suma los valores absolutos. Del mismo lado, réstalos.",
    },
  },
  {
    id: "mirror-district",
    lesson: "7-9",
    standard: "6.NOS.7",
    title: { en: "Mirror District", es: "Distrito de espejos" },
    discovery: {
      en: "Reflecting across the x-axis changes the sign of y; across the y-axis, the sign of x. Two reflections change both.",
      es: "Reflejar sobre el eje x cambia el signo de y; sobre el eje y, el signo de x. Dos reflexiones cambian los dos.",
    },
  },
  {
    id: "park-plots",
    lesson: "7-7",
    standard: "6.GR.3",
    // More to play: a student who had finished the first three stays finished.
    extra: true,
    title: { en: "Park Plots", es: "Parcelas de parque" },
    discovery: {
      en: "Vertices that share a coordinate make a straight side. Its length comes from the other coordinate, and sides give perimeter and area.",
      es: "Los vértices que comparten una coordenada forman un lado recto. Su largo sale de la otra coordenada, y los lados dan perímetro y área.",
    },
  },
];

const mech = (id, action, relationship, stateChange, visible, evidence) => ({ id, action, relationship, stateChange, visible, evidence });
const LETTERS = "ABCDEF";
const BITS = { left: IN.LEFT, right: IN.RIGHT, up: IN.UP, down: IN.DOWN };

class CoordinateCouriers extends UniverseGame {
  static def = {
    id: "coordinate-couriers",
    title: { en: "COORDINATE COURIERS", es: "MENSAJEROS DE COORDENADAS" },
    tagline: {
      en: "Meridia is one big coordinate plane. Deliver to addresses, run cable cars, flash mirrors and fence new parks.",
      es: "Meridia es un gran plano de coordenadas. Entrega en cada dirección, mueve teleféricos, usa espejos y cerca parques nuevos.",
    },
    bed: "city",
    lessons: LESSONS,
    uses: {},
    concepts: [],
    levels: LEVEL_DEFS,
    mechanics: [
      mech("ordered-pairs", "fly to an address, or write the address of a lit lantern", "(x, y): x along the x-axis, then y, signs set direction", "the parcel goes to the very point chosen", "the customer takes it, or it lands where nobody ordered", "accuracy decision with both points; tags coord-xy-swapped and sign-dropped"),
      mech("grid-distance", "wind a cable, set a tower, or hook a spool between two towers", "distance = |a − b| on one street; across an axis, the sum of the absolute values", "the car runs exactly that many units", "it docks, stops short or runs past", "accuracy decision; tag sign-dropped for |a| − |b| across an axis"),
      mech("reflection", "stand, flag or pick a pad and mirrors", "across x: (a, b) → (a, −b); across y: (a, b) → (−a, b)", "the light carries the courier to the reflection", "it lands at the door, or somewhere else", "accuracy decision with the points and mirrors"),
      mech("polygon", "stake vertices, finish a fenced rectangle, cut and sod a park", "sides between vertices that share a coordinate; perimeter and area from them", "the fence runs through the very points staked", "it closes, leans, runs out, or grass is left bare", "accuracy decision; tag measure-area-perimeter-swap"),
    ],
  };

  static strings = STRINGS;

  constructor() {
    super();
    this.rules = rules;
    this.stage = new Stage();
    this.ghost = null;
    this.words = { text: "", bad: false };
    this.asked = {};
    const css = new CSSStyleSheet();
    css.replaceSync(CSS);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, css];
    this.dock = el("section.dock", { id: "dock", hidden: true });
    // The map is worked with the arrow keys, so a screen reader must hand them through.
    this.canvas.setAttribute("role", "application");
    this.$("panel").before(this.dock);
    // Space and Enter on a focused dock button press that button, not the job's main action.
    this.dock.addEventListener("keydown", (e) => {
      if (["Space", "Enter", "NumpadEnter"].includes(e.code)) e.stopPropagation();
    });
    this.built = "";
    this.pointer();
    // A student who had finished the three first levels finds the new one open.
    if (this.save.completed.includes("mirror-district")) this.save.unlocked = Math.max(this.save.unlocked, 3);
    this.relayout();
  }

  /** Launched from 7-5, the first level is that lesson's: its evidence and its report say so. */
  get level() {
    const l = this.def.levels[this.levelIndex];
    return l.lessons?.includes(this.lesson) ? { ...l, lesson: this.lesson } : l;
  }

  // ---------- the shell, for a game that is one table ----------
  relayout() {
    super.relayout();
    this.$("touch").hidden = true; // the map and the dock are the controls
    if (this.subject) this.camera.setBounds(0, 0, this.view.W, this.view.H);
    this.placeDock();
    this.built = "";
  }
  measureCover() {
    this.camera.cover.r = this.camera.cover.b = 0;
    this.$("frame").style.setProperty("--cover", "0px");
  }
  placeDock() {
    if (!this.dock) return;
    const v = this.view;
    const g = geometry(v);
    const s = this.dock.style;
    s.left = s.top = s.right = s.width = "";
    s.bottom = v.mode === "wide" ? "auto" : "6px";
    s.maxHeight = v.mode === "wide" ? `calc(100% - ${Math.max(74, 74 * v.scale)}px)` : "";
    if (v.mode === "stack") {
      s.left = s.right = s.bottom = "0";
      s.top = `${v.y + v.h}px`;
      this.dock.classList.toggle("short", window.innerHeight - v.y - v.h < 230);
      return;
    }
    const left = (v.mode === "side" ? v.x : 0) + (g.x + g.s + 14) * v.scale;
    const end = (v.mode === "side" ? v.x + v.w : v.W * v.scale) - 6;
    s.left = `${left}px`;
    s.width = `${end - left}px`;
    s.top = v.mode === "side" ? "4px" : `${Math.max(66, 66 * v.scale)}px`;
  }
  bounds() {
    return { x: 0, y: 0, w: this.view.W, h: this.view.H };
  }
  focus(w) {
    return { x: w.cur.x * 100 + w.nx * 10 + w.n, y: w.cur.y * 100 + w.ny * 10 };
  }
  aim() {
    return { x: this.camera.viewW / 2, y: this.camera.viewH * 0.56, face: 0 };
  }
  titleShot() {
    return { x: 0, y: 0, zoom: 1, fx: 0, fy: 0 };
  }
  progress(w) {
    return [w.done ? LEVELS[w.level].jobs.length : w.i, LEVELS[w.level].jobs.length];
  }
  toast(text) {
    if (text !== this.t("checkpointHit")) super.toast(text);
  }
  interactable() {
    return null;
  }
  reach() {
    return null;
  }
  tryInteract() {
    if (this.mode === "play") this.primary();
  }
  tick() {
    // Reading the mask spends a quick tap, so hand it back: the simulation reads it next. A screen
    // reader's key press is down and up within one frame.
    const { tapped } = this.input;
    const jump = this.input.mask() & IN.JUMP;
    if (this.input.enabled) this.input.tapped = tapped;
    if (jump && !this.jumped) this.primary();
    this.jumped = jump;
    super.tick();
  }

  drawBackdrop(ctx) {
    this.stage.backdrop(ctx, this.view);
  }
  draw(ctx, w, t) {
    const world = this.ghost && !w.anim ? { ...w, cur: this.ghost } : w;
    this.stage.render(ctx, world, { view: this.view, t, show: Math.max(0, t - (this.lastT || 0)), reduced: this.reduced });
    this.lastT = t;
  }

  render(dt) {
    super.render(dt);
    this.dock.hidden = this.mode === "title" || this.mode === "done";
    if (!this.dock.hidden) this.paintDock();
  }

  // ---------- worlds: fresh numbers, saved games ----------
  get kept() {
    const o = this.save.objects;
    o.seen ||= [];
    o.salt |= 0;
    return o;
  }
  createWorld(index, seed) {
    return createWorld(index, seed, this.lesson === "7-5" && index === 0);
  }
  startLevel(index, checkpoint = null) {
    super.startLevel(index, checkpoint && this.upgrade(index, checkpoint));
  }
  /** A checkpoint saved before the rebuild: keep how far the student had come. */
  upgrade(index, checkpoint) {
    const old = JSON.parse(checkpoint.snapshot);
    if (old.v === 2) return checkpoint;
    const w = this.createWorld(index, this.seed + index);
    w.i = Math.min((old.deliveries || []).filter((d) => d.done).length, LEVELS[index].jobs.length - 1);
    w.job = null;
    deal(w);
    return { ...checkpoint, snapshot: JSON.stringify(w) };
  }
  previewLevel(index) {
    this.ghost = null;
    this.words = { text: "", bad: false };
    super.previewLevel(index);
    this.unused = [IN.DASH];
    this.built = "";
  }

  jobKey() {
    const w = this.world;
    return `${w.level}:${JSON.stringify(w.job)}`;
  }
  /** Numbers that have already had an answer are never asked again: reload, restart or rewind. */
  renew() {
    const k = this.kept;
    for (let i = 0; i < 12 && !this.world.done && k.seen.includes(this.jobKey()); i++)
      this.send({ type: "renumber", salt: ++k.salt }, "New numbers", "Números nuevos");
  }

  onLevelStart(index, resumed) {
    this.renew();
    this.built = "";
    if (!resumed || !this.words.text) this.say("ori", this.t(`hello_${index}`), "curious");
    this.persist();
  }
  onRewind() {
    this.ghost = null;
    this.renew();
    this.built = "";
  }

  // ---------- actions ----------
  /** Something done that is not a decision: recorded for rewind and replay, never listed. */
  send(a, en = "Moved", es = "Se movió") {
    this.timeline.mark("travel", { en, es }, a);
    this.timeline.resolve({ ok: true, key: "" });
    this.subject.drain(this.events);
    for (let i = 0; i < this.events.length; i++) this.handle(this.events[i]);
    this.events.length = 0;
  }
  primary() {
    const w = this.world;
    if (this.mode !== "play" || w.anim || w.done) return;
    if (placing(w)) return this.send({ type: "act" });
    if (!ready(w)) return;
    const said = this.summary(w);
    this.decide("try", { en: said.en, es: said.es }, { type: "go" }, { mechanic: "ordered-pairs" });
  }
  /** What was tried, for the Time Machine: the student's own entry, never the answer. */
  summary(w) {
    const k = w.job.kind;
    const at = pointText(w.cur);
    const [en, es] =
      k === "drop" ? [`Dropped at ${at}`, `Soltó en ${at}`]
      : k === "read" ? [`Tagged ${pointText({ x: w.nx, y: w.ny })}`, `Etiquetó ${pointText({ x: w.nx, y: w.ny })}`]
      : k === "wind" ? [`Wound ${num(w.n)}`, `Enrolló ${num(w.n)}`]
      : k === "sod" ? [`Ordered ${w.n}`, `Pidió ${w.n}`]
      : k === "choose" ? [`Hooked ${w.sel.map((i) => LETTERS[i]).join(" and ")}`, `Enganchó ${w.sel.map((i) => LETTERS[i]).join(" y ")}`]
      : k === "shape" || k === "rect" ? ["Raised a fence", "Levantó una cerca"]
      : k === "build" ? [`Fenced to ${at}`, `Cercó hasta ${at}`]
      : [`Flashed from ${at}`, `Encendió desde ${at}`];
    return { en, es };
  }

  // ---------- the map under a finger or a mouse ----------
  /** Where the board sits on screen now; the browser check taps through this. */
  frameNow() {
    return frameOf(this.view, this.world);
  }

  pointer() {
    const c = this.canvas;
    let down = null;
    const spot = (e) => {
      const r = c.getBoundingClientRect();
      const w = this.world;
      const f = frameOf(this.view, w);
      const X = ((e.clientX - r.left) / r.width) * this.view.W;
      const Y = ((e.clientY - r.top) / r.height) * this.view.H;
      if (X < f.x || X > f.x + f.s || Y < f.y || Y > f.y + f.s) return null;
      const p = f.at(X, Y);
      // Towers, pads and park corners catch a near tap.
      const near = (list, px) => list?.find((t) => Math.hypot(f.X(t.x) - X, f.Y(t.y) - Y) < px);
      const hit = near(w.job.towers, 26) || near(w.job.pads, 26);
      if (hit) return { x: hit.x, y: hit.y };
      if (w.job.kind === "sod") return nearestCorner(w.job, p);
      return snap(w, p.x, p.y);
    };
    const live = () => this.mode === "play" && !this.world.anim && !this.world.done && !["read", "wind"].includes(this.world.job.kind);
    c.addEventListener("pointerdown", (e) => {
      if (!live()) return;
      const p = spot(e);
      if (!p) return;
      down = e.pointerId;
      this.ghost = p;
      try {
        c.setPointerCapture(e.pointerId);
      } catch {
        /* a scripted pointer has nothing to capture */
      }
      this.audio.sfx("tick", 0.5);
    });
    c.addEventListener("pointermove", (e) => {
      if (down !== e.pointerId) return;
      const p = spot(e);
      if (p) this.ghost = p;
    });
    const end = () => {
      if (down === null) return;
      down = null;
      const p = this.ghost;
      this.ghost = null;
      if (p && live()) this.send({ type: "at", x: p.x, y: p.y });
    };
    c.addEventListener("pointerup", end);
    c.addEventListener("pointercancel", end);
  }

  // ---------- words ----------
  say(who, text, mood) {
    super.say(who, text, mood);
    this.words = { text: `${this.t_name(who)}: ${text}`, bad: mood === "worried" };
  }
  units(n, sq) {
    const key = sq ? (n === 1 ? "sq1" : "sq") : n === 1 ? "unit" : "units";
    return this.t(key, { n: num(n) });
  }
  mirrorName(axes) {
    return this.t(axes === "x" ? "xm" : axes === "y" ? "ym" : "bm");
  }
  objective(w) {
    if (w.done) return this.t("objDone");
    const j = w.job;
    const v = {};
    if (j.p) v.p = pointText(j.p);
    if (j.q) v.p = pointText(j.q);
    if (j.L) v.len = this.units(j.L);
    if (j.F) v.len = this.units(j.F);
    if (j.kind === "far") v.axis = this.t(j.lock === "x" ? "axisX" : "axisY");
    if (j.axes) v.m = this.mirrorName(j.axes);
    if (j.kind === "predict" && j.axes === "xy") return this.t("obj_predict2");
    if (j.kind === "sod" && covered(w)) return this.t("obj_sodOrder");
    return this.t(`obj_${j.kind}`, v);
  }
  describe(w) {
    const j = w.job;
    const list = (v) => v.map(pointText).join(", ");
    const out = [this.tx(this.level.title), this.objective(w)];
    if (j.kind === "read") out.push(this.t("sLantern"));
    else if (j.kind !== "wind") out.push(this.t("sCursor", { p: pointText(w.cur) }));
    if (j.a && j.b) out.push(this.t("sTowers", { list: `A ${pointText(j.a)}, B ${pointText(j.b)}` }));
    else if (j.a) out.push(this.t("sTowers", { list: `A ${pointText(j.a)}` }));
    if (j.towers) out.push(this.t("sTowers", { list: j.towers.map((p, i) => `${LETTERS[i]} ${pointText(p)}`).join(", ") }));
    if (j.pads) out.push(this.t("sPads", { list: j.pads.map((p, i) => `${LETTERS[i]} ${pointText(p)}`).join(", ") }));
    if (j.kind === "sod") out.push(this.t("sPark", { list: list(j.v) }));
    if (w.stakes.length) out.push(this.t("sStakes", { list: list(w.stakes) }));
    if (j.kind === "wind" || j.kind === "sod") out.push(this.t("sDial", { n: num(w.n) }));
    out.push(this.t("keys"));
    return out.join(" ");
  }
  /** After a second miss: one concrete step on the numbers now in front of the student. */
  stepWords() {
    const j = this.world.job;
    const along = (a, b) => (a.x === b.x ? Math.abs(a.y) : Math.abs(a.x));
    switch (j.kind) {
      case "drop": {
        const { key, n } = firstStep(j.p);
        return this.t(`step_${key}`, { n });
      }
      case "read":
        return this.t("step_read");
      case "wind":
        return this.t(j.cls === "same" ? "step_same" : "step_wind", { d: this.units(along(j.a, j.b)) });
      case "far":
        return this.t("step_far", { d: this.units(along(j.a, j.goal)) });
      case "choose":
        return this.t("step_choose", { t: "A" });
      case "mirror":
        return this.t("step_mirror", { k: j.axes === "x" ? "x" : "y", v: num(j.axes === "x" ? j.q.x : j.q.y) });
      case "predict":
        return j.axes === "xy" ? this.t("step_both") : this.t("step_predict", { k: j.axes === "x" ? "x" : "y", v: num(j.axes === "x" ? j.from.x : j.from.y) });
      case "pad":
        return this.t("step_pad", { k: "x", v: num(j.q.x) });
      case "rect":
        return this.t("step_rect", { v: num(j.goal[0].x) });
      case "shape":
        return this.t("step_shape", { v: num(j.v[0].x) });
      case "build":
        return this.t("step_build", { len: this.units(gridDistance(j.a, j.b)) });
      default:
        return this.t("step_sod", { v: num(j.xs[0]), w: num(j.xs[1]) });
    }
  }

  onEvent(e) {
    switch (e.type) {
      case "moved":
      case "dial":
        this.audio.sfx("tick", 0.4);
        this.announce();
        if (e.step) {
          // The no-break space alternates so that the same step twice is read twice.
          this.paces = !this.paces;
          this.$("polite").textContent = [this.t(`walk${e.step}`), e.here ? this.t("walkHere") : ""].join(" ").trim() + (this.paces ? "\u00a0" : "");
        }
        break;
      case "placed":
        this.audio.sfx("lock", 0.5);
        this.announce();
        break;
      case "refuse":
        this.audio.sfx("tick");
        this.say("wren", this.t(e.key), "curious");
        break;
      case "outcome": {
        if (this.mode === "replay") break;
        const k = this.kept;
        const key = this.jobKey();
        if (!k.seen.includes(key)) k.seen.push(key);
        if (k.seen.length > 80) k.seen.shift();
        this.persist();
        this.audio.sfx(e.ok ? "lock" : "wood");
        break;
      }
      case "fresh":
        if (e.misses === 1) this.words.text = `${this.t("fresh")} ${this.words.text}`;
        if (e.misses >= 2) {
          this.support("first-step");
          this.say("ori", this.stepWords(), "focused");
        } else if (!e.misses) {
          this.words = { text: "", bad: false };
          this.askAbout();
        }
        this.built = "";
        this.refreshHud();
        break;
    }
  }

  askAbout() {
    const w = this.world;
    if (this.mode === "replay") return;
    const prev = LEVELS[w.level].jobs[w.i - 1]?.[0];
    const o = {
      wind: ["grid-distance", "explainCable", "frameCable"],
      mirror: ["reflection", "explainMirror", "frameMirror"],
      rect: ["polygon", "explainPark", "framePark"],
    }[prev];
    if (!o || this.asked[prev]) return;
    this.asked[prev] = true;
    this.later(0.2, () => this.mode === "play" && this.explain({ mechanic: o[0], prompt: this.t(o[1]), frames: [this.t(o[2])] }));
  }

  // ---------- the dock ----------
  paintDock() {
    const w = this.world;
    const j = w.job;
    const key = `${this.lang}.${w.level}.${w.i}.${JSON.stringify(j)}.${j.kind === "sod" && covered(w)}`;
    if (key !== this.built) {
      this.built = key;
      this.buildDock();
    }
    for (const paint of this.painters) paint(w);
  }

  buildDock() {
    const w = this.world;
    const j = w.job;
    const inside = this.shadowRoot.activeElement && this.dock.contains(this.shadowRoot.activeElement);
    this.painters = [];
    const parts = [];
    const paint = (fn) => this.painters.push(fn);
    const text = (node, fn) => {
      paint((now) => {
        const s = fn(now);
        if (node.textContent !== s) node.textContent = s;
      });
      return node;
    };
    const button = (label, click, attrs = {}) => el("button", { type: "button", ...attrs, on: { click } }, label);
    const title = `t${j.kind[0].toUpperCase()}${j.kind.slice(1)}`;

    // The ticket: what this job hands the student. Never the answer.
    const value = el("b");
    const tag = el("div.tag", null, el("small", null, this.t(title)));
    if (j.kind === "drop") value.textContent = pointText(j.p);
    else if (j.kind === "read") text(value, (n) => pointText({ x: n.nx, y: n.ny }));
    else if (j.kind === "wind" || j.kind === "sod") text(value, (n) => this.units(n.n, j.kind === "sod"));
    else if (j.L) value.textContent = this.units(j.L);
    else if (j.F) value.textContent = this.units(j.F);
    else if (j.q) value.textContent = pointText(j.q);
    else if (j.from) value.textContent = pointText(j.from);
    if (j.kind === "shape") tag.append(el("div.list", null, ...j.v.map((p, i) => el("span", null, `${LETTERS[i]} ${pointText(p)}`))));
    else if (j.kind === "rect") tag.append(el("div.list", null, ...j.given.map((p) => el("span", null, pointText(p)))));
    else tag.append(value);
    // On a short phone the ticket goes when the instruction or the map already says the same.
    if (!["read", "wind", "sod", "shape"].includes(j.kind)) tag.classList.add("dup");
    parts.push(tag);

    const say = el("p.say", { "aria-hidden": "true" });
    paint(() => {
      if (say.textContent !== this.words.text) say.textContent = this.words.text;
      say.classList.toggle("bad", this.words.bad);
    });
    parts.push(say);

    if (j.kind === "read") {
      const row = (axis, field) => [
        el("span", null, axis),
        button("−", () => this.send({ type: "dial", f: field, d: -0.5 }), { "aria-label": `${axis}: ${this.t("less")}` }),
        text(el("output"), (n) => num(n[field])),
        button("+", () => this.send({ type: "dial", f: field, d: 0.5 }), { "aria-label": `${axis}: ${this.t("more")}` }),
      ];
      parts.push(el("div.pair", null, el("div.xy", null, ...row("x", "nx")), el("div.xy", null, ...row("y", "ny"))));
    }
    if (j.kind === "wind" || (j.kind === "sod" && covered(w))) {
      const steps = j.kind === "wind" ? [-10, -1, -0.5, 0.5, 1, 10] : [-10, -1, 1, 10];
      const dial = el("div.dial", null, ...steps.map((d) => button(`${d > 0 ? "+" : "−"}${Math.abs(d) === 0.5 ? "½" : Math.abs(d)}`, () => this.send({ type: "dial", f: "n", d }))));
      dial.style.setProperty("--n", this.view.mode === "stack" ? String(steps.length) : String(steps.length / 2));
      parts.push(dial);
    }
    if (j.kind === "pad") {
      parts.push(
        el(
          "div.row",
          null,
          ...["x", "y"].map((axis) => {
            const b = button(this.t(axis === "x" ? "mirrorX" : "mirrorY"), () => this.send({ type: "mirror", axis }));
            paint((n) => b.setAttribute("aria-pressed", String(n.mir.includes(axis))));
            return b;
          }),
        ),
      );
    }
    if (j.kind === "far" || j.kind === "build") {
      const p = el("p.say");
      parts.push(text(p, (n) => this.t(j.kind === "far" ? "pos" : "posC", { p: pointText(n.cur) })));
    }
    const go = button("", () => this.primary(), { class: "go", id: "go" });
    paint((n) => {
      const label = this.t(
        placing(n)
          ? n.job.kind === "choose" ? "bHook" : n.job.kind === "sod" ? "bCorner" : "bPlant"
          : { drop: "bDrop", read: "bStamp", wind: "bSend", far: "bSend", choose: "bBuild", mirror: "bFlash", predict: "bFlash", pad: "bFlash", rect: "bRaise", shape: "bRaise", build: "bRaise", sod: "bOrder" }[n.job.kind],
      );
      if (go.textContent !== label) go.textContent = label;
      go.disabled = !!n.anim || (!placing(n) && !ready(n));
    });
    const row = el("div.acts", null, go);
    if (["choose", "rect", "shape", "sod"].includes(j.kind)) {
      const undo = button(this.t("bUndo"), () => this.send({ type: "undo" }));
      paint((n) => (undo.hidden = !(n.sel.length || n.stakes.length || n.tiles.length || n.tap)));
      row.append(undo);
    }
    // Arrows for a finger: the same moves as the arrow keys, one step each.
    if (this.coarse.matches && !["read", "wind"].includes(j.kind)) {
      const dirs = j.lock === "x" || j.kind === "build" ? ["down", "up"] : j.lock === "y" ? ["left", "right"] : ["left", "down", "up", "right"];
      const nudges = dirs.map((d) =>
        button({ left: "◀", right: "▶", up: "▲", down: "▼" }[d], () => this.arrow(BITS[d]), { class: "nud", "aria-label": this.t(`a${d.toUpperCase()}`) }),
      );
      paint((n) => nudges.forEach((b) => (b.hidden = n.job.kind === "sod" && covered(n))));
      if (this.view.mode === "stack") row.prepend(...nudges);
      else parts.push(el("div.row", null, ...nudges));
    }
    parts.push(row);
    this.dock.replaceChildren(...parts);
    if (inside) this.canvas.focus({ preventScroll: true });
  }

  /** A touch arrow is one press of an arrow key. */
  arrow(bit) {
    const w = this.world;
    if (w.anim || w.done) return;
    const dx = bit === IN.LEFT ? -1 : bit === IN.RIGHT ? 1 : 0;
    const dy = bit === IN.DOWN ? -1 : bit === IN.UP ? 1 : 0;
    const s = BOARD[w.job.kind].step;
    this.send({ type: "at", x: w.cur.x + dx * s, y: w.cur.y + dy * s });
  }
}

define("ewl-coordinate-couriers", CoordinateCouriers);
export { CoordinateCouriers, LEVELS };
