// LONG LEGS, LOW TIDE — build huge cane creatures and let the ebb walk them home
// (2-6, 2-7, 2-11, 2-12).
//
// The student works out the numbers at the bench; the creature then stands, bends, sinks
// or walks exactly as well as it was measured. Rules, judging, hints and drawing are in
// their own files; this one joins them to the shell.

import { el, setView } from "../../runtime/chrome.js";
import { action } from "../../runtime/controls.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { coils, LEVELS, settled } from "./acts.js";
import { CATALOG } from "./catalog.js";
import { drawDesk } from "./desk.js";
import { hintLines } from "./hints.js";
import { metres, MICRO, parse, show, squares } from "./math.js";
import { Stage } from "./render.js";
import { atBench, createWorld, MOST, place, rules } from "./rules.js";
import { plural, STRINGS } from "./strings.js";
import { Shot, TideCamera } from "./view.js";

const CSS = `.eqpad{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}.eqpad button{padding:4px 0;font-size:19px;min-width:0;min-height:46px}
.fields{display:grid;gap:8px}.field{display:grid;grid-template-columns:1fr minmax(96px,42%);gap:4px 10px;align-items:center;font-size:15px}.field span{color:var(--cream)}
.field input{font:inherit;font-weight:700;font-size:23px;min-height:48px;width:100%;min-width:0;color:#2a1a12;background:#f4ecd8;border:0;border-left:7px solid #1fa6a2;border-radius:4px 14px 14px 4px;padding:2px 12px}
.field input:focus-visible{outline:3px solid var(--focus);outline-offset:2px}.field b{font-weight:700;color:var(--cream)}
.box{display:flex;align-items:center;gap:6px}.box input{flex:1}.two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.two.many{gap:6px}.two.many button{padding:4px 6px;font-size:15px}.two.three{grid-template-columns:repeat(3,1fr)}.two.four{grid-template-columns:repeat(4,1fr)}.two button[aria-pressed=true]{background:#f2c15b;color:#17324d;border-color:#fff4d6}
.panel .note.bad{color:#ffb08f;font-weight:700;margin:0}.hintbox{margin:0;border-left:4px solid var(--teal);padding:4px 10px;background:#0b2636}.panel p{margin:0}
.frame[data-view=wide] .prompt{left:auto;right:14px;transform:none;bottom:20px}.frame[data-view=stack] .prompt{white-space:nowrap;max-width:96%;font-size:15px;bottom:calc(var(--vh) - var(--sy) - var(--sh) + 6px)}
.frame[data-view=wide] .caption{justify-self:start;margin-left:14px;max-width:calc(100cqw - 392px)}.frame[data-view=wide] .objective{max-width:none}
.frame[data-view=side] .hud>.caption#caption{left:calc(var(--sx) + 6px);transform:none;bottom:5px;max-width:calc(var(--sw) - var(--cover) - 226px);padding:4px 10px;font-size:15px;line-height:1.2}.frame[data-view=side] #caption svg{display:none}
.frame[data-view=side] .prompt{left:auto;right:calc(100% - var(--sx) - var(--sw) + 6px);transform:none;bottom:8px;max-width:206px;font-size:15px;padding:8px 12px}
.panel .stack>.eqpad{box-shadow:0 0 0 5px var(--navy2)}.frame[data-view=stack] .panel .stack:has(.eqpad){gap:6px}.frame[data-view=stack] .field input{min-height:44px}
.frame[data-view=side] .eqpad{gap:5px}.frame[data-view=side] .eqpad button{min-height:44px;height:44px}.frame[data-view=side] .panel .note{font-size:14px;line-height:1.25}.frame[data-view=side] .field{grid-template-columns:1fr 112px;font-size:14px}.frame[data-view=side] .field input{min-height:44px;font-size:19px}
.frame[data-view=side] .fields:has(>:nth-child(3)){grid-template-columns:1fr 1fr;gap:6px 10px}.frame[data-view=side] .fields:has(>:nth-child(3)) .field{display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch;gap:3px;line-height:1.15;font-size:14px;padding:0;min-height:0}.frame[data-view=side] .panel .stack:has(.field:nth-child(3))>p.lead{display:none}
@media(max-height:760px){.frame[data-view=stack] .fields:has(>:nth-child(3)){grid-template-columns:1fr 1fr;gap:6px 10px}.frame[data-view=stack] .fields:has(>:nth-child(3)) .field{display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch;gap:3px;line-height:1.15;font-size:14px;padding:0;min-height:0}.frame[data-view=stack] .panel .stack:has(.field:nth-child(3))>p.lead{display:none}.frame[data-view=stack] #caption svg{display:none}.frame[data-view=stack] #caption{font-size:15px;line-height:1.25;padding:6px 12px}}
.frame[data-view=side] .panel .stack:has(.two.many) .fields{grid-template-columns:repeat(2,1fr);gap:6px 8px}.frame[data-view=side] .panel .stack:has(.two.many) .field{display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch;gap:3px;line-height:1.15;font-size:14px;padding:0;min-height:0}.frame[data-view=side] .panel .stack:has(.two.many) >p.lead:has(~.fields){display:none}
.frame[data-view=side] .two.many:not(.three){grid-template-columns:repeat(4,1fr)}.frame[data-view=side] .two.many button{padding:2px;font-size:14px;line-height:1.15}
.frame[data-view=side] .panel .stack:has(.two) .fields:has(>:nth-child(3)){grid-template-columns:repeat(3,1fr)}.frame[data-view=side] .panel .stack:has(.two) .fields:has(>:nth-child(4)){grid-template-columns:repeat(4,1fr)}.frame[data-view=side] .panel .stack:has(.two) .field input{padding:2px 6px}
@media(max-height:760px){.frame[data-view=stack] .panel .stack:has(.two.many) .fields{grid-template-columns:repeat(2,1fr);gap:6px 10px}.frame[data-view=stack] .panel .stack:has(.two.many) .field{display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch;gap:3px;line-height:1.15;font-size:14px;padding:0;min-height:0}.frame[data-view=stack] .panel .stack:has(.two.many) >p.lead:has(~.fields){display:none}}
.frame[data-view=stack] .panel{max-height:70%}.frame[data-view=stack] .objective small{font-size:14px;white-space:normal}.frame[data-view=stack] .objective{min-width:0}canvas{touch-action:none}`;

const mech = (id, act, relationship, stateChange, visible, evidence) => ({ id, action: act, relationship, stateChange, visible, evidence });
const MECH = { legs: "share-legs", strides: "set-strides", mat: "weave-mat" };
const IN_RIGHT = 2;
const IN_JUMP = 16;

class LongLegs extends UniverseGame {
  static def = {
    id: "long-legs-low-tide",
    title: { en: "LONG LEGS, LOW TIDE", es: "PATAS LARGAS, MAREA BAJA" },
    tagline: {
      en: "Build huge creatures out of cane, climb on, and let the ebbing tide walk them home.",
      es: "Construye criaturas enormes de caña, súbete y deja que la marea las lleve a casa.",
    },
    bed: "tide",
    lessons: ["2-6", "2-7", "2-11", "2-12"],
    uses: {},
    concepts: [],
    levels: CATALOG,
    mechanics: [
      mech("share-legs", "deal canes to the legs, snap what is left, write the mill card", "long division by place value", "front legs grow by the deal, back legs by the card", "the creature stands level, tilts, sinks or stops", "accuracy decision with every deal, the card and the leftover"),
      mech("set-strides", "choose pins, teeth and boards", "channel divided by stride, with equal units", "the cord drives and the boards carry", "the creature stops where cord or boards end", "accuracy decision with pins, teeth and boards"),
      mech("join-spine", "fetch canes by size and order the cable", "decimal addition by place value", "spine and cable get their lengths", "the spine fills its coat, bows, or drags a slack cable", "accuracy decision with the canes and the cable"),
      mech("cut-spine", "choose a pole, then add to it or saw it", "decimal subtraction with regrouping", "the pole changes by the student's length", "the spine fills its coat or not", "accuracy decision with the length"),
      mech("weave-mat", "count patches and order reed, or choose both sides", "decimal multiplication as area", "the mat gets that many patches and that area", "it floats level, sinks, rides high or jams", "accuracy decision with patches, area or sides"),
    ],
  };
  static strings = STRINGS;

  constructor() {
    super();
    this.camera = new TideCamera(this.view.W, this.view.H);
    this.rules = rules;
    this.shot = new Shot();
    this.stage = new Stage();
    this.lastT = 0;
    this.tries = {};
    this.typed = {};
    this.draft = {};
    const css = new CSSStyleSheet();
    css.replaceSync(CSS);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, css];
    // The finger that opened the bench lifts on top of it: nothing answers until a new touch.
    this.armed = true;
    const panel = this.$("panel");
    const arm = () => (this.armed = true);
    panel.addEventListener("pointerdown", arm, true);
    panel.addEventListener("keydown", arm, true);
    panel.addEventListener("click", (e) => {
      if (this.armed || !e.detail) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);
    // A held button or rope can outlive the level: letting go must not press the end card that came up under the finger.
    for (const held of [this.$("touch"), this.canvas]) held.addEventListener("touchend", (e) => e.cancelable && e.preventDefault(), { passive: false });
    this.pointing();
    this.applySettings();
  }

  /** On a tall phone the flat takes the space under the captions too. */
  relayout() {
    super.relayout();
    const v = this.view;
    const spare = v.strip - 88;
    if (v.mode !== "stack" || spare < 12) return;
    v.h += spare;
    v.strip -= spare;
    v.H = Math.round(v.h / v.scale);
    setView(v.W, v.H);
    this.camera.resize(v.W, v.H);
    const frame = this.$("frame");
    frame.style.setProperty("--sh", `${v.h}px`);
    frame.style.setProperty("--strip", `${v.strip}px`);
    const dpr = this.camera.px;
    this.canvas.width = Math.round(v.W * dpr);
    this.canvas.height = Math.round(v.H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.measureCover();
  }
  measureCover() {
    super.measureCover();
    const { mode, x, w, scale } = this.view;
    const panel = this.$("panel");
    if (mode === "wide" && !panel.hidden) this.camera.cover.r = Math.max(0, x + w - panel.offsetLeft) / scale;
  }
  applySettings() {
    super.applySettings();
    this.stage?.reset();
  }
  toast(text) {
    if (text !== this.t("checkpointHit")) super.toast(text);
  }

  // ---------- world ----------
  createWorld(index, seed) {
    return createWorld(index, seed);
  }
  bounds() {
    return { x: 0, y: 0, w: this.view.W, h: this.view.H };
  }
  focus(w) {
    const u = place(w.act).u;
    return w.phase === "walk" ? { x: (w.p.x * 60) / u, y: 0, face: w.p.face } : { x: (w.pos * 60) / u, y: 0, face: 1 };
  }
  aim() {
    this.shot.aim(this.world.act, this.view);
    AIM.x = this.view.W / 2;
    AIM.y = this.view.H * 0.6;
    return AIM;
  }
  titleShot(_w, wide) {
    this.shot.aim(TITLE.act, this.view);
    const { W, H } = this.view;
    return { x: W / 2, y: H / 2, zoom: wide ? 1.001 : 1, fx: 0.5, fy: 0.5 };
  }
  previewLevel(index) {
    super.previewLevel(index);
    this.stage.reset(index);
    this.unused = [4, 8, 32];
    this.labelTouch();
  }
  progress(w) {
    return [w.done.length, LEVELS[w.level].length];
  }

  onLevelStart(index, resumed) {
    this.stage.reset(index);
    this.typed = {};
    const id = this.level.id;
    const past = Object.keys(this.seen()).length || this.evidence.events.some((e) => e.level === id && (e.strand === "accuracy" || e.strand === "completion"));
    if (resumed) this.comeBack();
    else if (this.tries[index] || past) this.deal("renumber");
    this.tries[index] = (this.tries[index] || 0) + 1;
    this.greet();
  }
  /** Kept with the save: every set of numbers let go so far on this level, and how often numbers were dealt. */
  flat() {
    const o = this.save.objects;
    o.flat ||= { dealt: 0, seen: {} };
    return o.flat;
  }
  seen() {
    const all = this.flat().seen;
    all[this.level.id] ||= {};
    return all[this.level.id];
  }
  deal(type) {
    const salt = ++this.flat().dealt + this.levelIndex * 1009;
    this.act({ type, salt, old: structuredClone(this.seen()) }, "New numbers", "Números nuevos");
    this.typed = {};
    this.persist();
  }
  /** Checkpoint, reload or Time Machine: an act that was let go comes back with other numbers. */
  comeBack() {
    const old = this.seen();
    if (old[this.world.ai]) {
      this.deal("again");
      return true;
    }
    if (Object.keys(old).length) this.act({ type: "known", old: structuredClone(old) }, "Came back", "Volvió");
    return false;
  }
  onRewind() {
    this.stage.reset(this.levelIndex);
    this.typed = {};
    if (this.comeBack()) this.later(2.8, () => this.say("wren", this.t("new"), "curious"));
  }
  greet() {
    const { act: a, level } = this.world;
    let key = { legs: level === 0 && !this.world.ai ? "hLegs0" : level === 2 ? "hZero" : a.n ? "hLegs" : "hSuit", strides: a.pick ? "hPick" : a.calf ? "hCalf" : a.room ? "hRoom" : "hStrides", mat: a.A ? "hSuited" : a.frames ? "hFrames" : a.calf ? "hMatCalf" : "hMat" }[a.k];
    if (a.k === "spine") key = { join: a.from ? "hJoin" : a.parts?.length > 2 ? "hJoin3" : "hJoin2", saw: "hSaw", choose: "hChoose" }[a.way];
    this.say("wren", this.t(key, this.vars()), "curious");
  }

  /** A small step of play that is not a mathematical decision: recorded, never listed. */
  act(a, en = "Moved", es = "Se movió") {
    this.timeline.mark("travel", { en, es }, a);
    this.timeline.resolve({ ok: true, key: "" });
    this.flush();
  }
  flush() {
    this.subject.drain(this.events);
    for (let i = 0; i < this.events.length; i++) this.handle(this.events[i]);
    this.events.length = 0;
  }

  // ---------- words ----------
  /** Words that count agree with their number: {n|stride|strides}. */
  t(key, vars) {
    return plural(super.t(key, vars), vars);
  }
  vars() {
    const { act, set } = this.world;
    const a = settled(act, this.mode === "panel" ? { parts: this.typed.parts, f: this.typed.f } : set);
    const cm = (x) => metres(x * 10);
    if (a.k === "legs") return { N: a.N, n: set.n || a.n, depth: a.depth, branch: a.branch };
    if (a.k === "strides") return { C: metres(a.C), S: metres(a.S), room: a.room, max: a.max, hi: a.hi && metres(a.hi), pC: a.pC && metres(a.pC), pS: a.pS && metres(a.pS) };
    if (a.k === "spine") return { need: cm(a.need), lo: a.lo && cm(a.lo), hi: a.hi && cm(a.hi), pole: a.pole && cm(a.pole), spar: a.spar && cm(a.spar), mast: a.mast && cm(a.mast), parts: (a.parts || []).map(cm).join(" + ") };
    return a.A ? { A: squares(a.A), ga: metres(a.ga), gb: metres(a.gb) } : { lo: a.lo && squares(a.lo), hi: a.hi && squares(a.hi), a: metres(a.a), b: metres(a.b), pa: a.pa && metres(a.pa), pb: a.pb && metres(a.pb) };
  }
  objective(w) {
    const { act: a } = w;
    const flat = { stand: "oStand", ride: "oRide", won: "oWon", over: "oOver", end: "oEnd", gone: "oEnd" }[w.phase];
    if (flat) return this.t(flat);
    const key = { legs: a.n ? "oLegs" : a.branch ? "oSuit" : "oFirst", strides: a.pick ? "oPick" : a.calf ? "oCalf" : a.room ? "oRoom" : "oStrides", spine: { join: a.from ? "oParts" : "oJoin", saw: "oSaw", choose: "oChoose" }[a.way], mat: a.A ? "oSuited" : a.frames ? "oFrames" : a.calf ? "oMatCalf" : "oMat" }[a.k];
    return this.t(key, this.vars());
  }
  describe(w) {
    const out = [this.t("dAt", { n: w.ai + 1, total: LEVELS[w.level].length }), this.objective(w), this.t(w.phase === "walk" ? "dWalk" : "dRide")];
    const i = w.set.deals.length;
    if (w.phase === "walk" && w.act.k === "legs" && w.set.n && i < w.act.sizes.length) out.push(this.t("dPieces", { size: w.act.sizes[i], rafts: Math.floor(w.set.have[i] / 10), ones: w.set.have[i] % 10 }));
    return out.join(" ");
  }

  // ---------- what is in reach ----------
  interactable(w) {
    if (w.phase === "over") return w.t > 50 ? { id: "again", what: this.t("again"), do: "again" } : null;
    if (w.phase === "ride" || w.phase === "won") return w.auto || !this.settings.guide ? null : { id: "haul", what: this.t("haulOn"), do: "haul" };
    if (w.phase !== "walk") return null;
    if (atBench(w)) return { id: "bench", what: this.t("bench"), do: "bench" };
    return this.settings.guide || w.auto !== null ? null : { id: "go", what: this.t("goBench"), do: "goto" };
  }
  nextStop(w) {
    return w.phase === "walk" ? { id: "tobench", what: this.t("toBench"), x: place(w.act).bench, y: 0 } : null;
  }
  interact(t) {
    if (t.do === "again") {
      this.deal("again");
      this.say("wren", this.t("new"), "curious");
    } else if (t.do === "bench") this.openBench();
    else this.act({ type: t.do });
  }

  /** On the stage itself: press the bench to go there, hold anywhere to haul the rope. */
  pointing() {
    const c = this.canvas;
    let held = false;
    c.addEventListener("pointerdown", (e) => {
      if (this.mode !== "play") return;
      const w = this.world;
      if (w.phase === "ride" || w.phase === "won") {
        const r = c.getBoundingClientRect();
        // Above the deck is the neck's: a tap there stretches it.
        if (((e.clientY - r.top) / r.height) * this.view.H < (this.stage.gy ?? 0) + 34) {
          this.input.press(IN_JUMP);
          this.later(0.1, () => this.input.lift(IN_JUMP));
          return;
        }
        held = true;
        this.input.press(IN_RIGHT);
        try {
          c.setPointerCapture(e.pointerId);
        } catch {
          /* a scripted pointer has nothing to capture */
        }
      } else if (w.phase === "walk") {
        const r = c.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * this.view.W;
        if (Math.abs(x - this.shot.X(this.shot.g.bench)) > 80) return;
        if (atBench(w)) {
          this.armed = false;
          this.openBench();
        } else this.act({ type: "goto" });
      }
    });
    const up = () => {
      if (held) this.input.lift(IN_RIGHT);
      held = false;
    };
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
  }

  // ---------- the bench ----------
  openBench() {
    const { act: a } = this.world;
    this.armed = !this.coarse.matches;
    this.audio.sfx("open");
    if (this.caption) this.caption.until = 0;
    this.openPanel(this.t({ legs: "tLegs", strides: "tStrides", spine: "tSpine", mat: "tMat" }[a.k]), (body) => this.fill(body));
    // The shell only reads the headline while the flat is in play.
    this.objectiveText = this.objective(this.world);
    this.refreshHud();
  }
  /** The same bench after a step that keeps it open: a new tray, another pole. */
  refill() {
    this.openBench();
    this.armed = true;
  }
  closePanel() {
    this.draft = {};
    super.closePanel();
  }

  fill(body) {
    const { act: a, set } = this.world;
    const t = (k, v) => this.t(k, { ...this.vars(), ...v });
    const coarse = this.coarse.matches;
    const note = el("p.note.bad", { role: "status" });
    note.hidden = true;
    const tell = (text) => {
      note.textContent = text;
      note.hidden = false;
      this.audio.sfx("tick");
    };
    // Real things to take from the rack: the student's own choice, with its own consequences.
    const choice = (items, on, set_) => el(items.length === 2 ? "div.two" : `div.two.many${items.length === 3 ? ".three" : items[0][1].length < 8 ? ".four" : ""}`, { role: "group" }, ...items.map(([id, text], i) => el("button", { type: "button", "aria-pressed": String(on(id)), on: { click: () => {
      this.typed = set_(id);
      this.refill();
      this.$("panel").querySelectorAll(".two button")[i]?.focus();
    } } }, text)));
    const chosen = () => ({ way: this.typed.way, e: this.typed.e, parts: this.typed.parts, f: this.typed.f });
    // What each act asks for: [name, label, whole number?, unit].
    let list = [];
    let lead = [];
    let send = null;
    let label = "";
    const more = [];
    const place_ = set.deals.length;
    if (a.k === "legs" && !set.n) {
      lead = [t(a.branch ? "sCount" : "sFirst")];
      list = [["n", "fN", true, ""]];
      label = "setLegs";
      send = (v) => {
        if (v.n < 2 || v.n > 30) return tell(t("eLegs"));
        this.act({ type: "legs", n: v.n }, `${v.n} front legs`, `${v.n} patas delanteras`);
        this.next();
      };
    } else if (a.k === "legs" && place_ < a.sizes.length) {
      lead = [t("sTray", { size: a.sizes[place_] })];
      list = [["each", "fEach", true, ""], ...(a.load ? [["load", "fLoad", true, ""]] : [])];
      label = "send";
      const go = (v) => {
        if (v.each > MOST) return tell(t(place_ ? "eNine" : "eTray"));
        const have = set.have[place_];
        if (v.load !== undefined && v.load > have) return tell(t("eTray"));
        this.dealOut({ type: "deal", each: v.each, ...(a.load ? { load: v.load } : {}) });
      };
      send = go;
      more.push(action(t(place_ + 1 < a.sizes.length ? "snap" : "leave"), () => go({ each: 0, load: a.load ? 0 : undefined })));
      if (place_ || !a.n) more.push(action(t("gather"), () => {
        this.act({ type: "gather" }, "Gathered back", "Recogió la caña");
        this.next();
      }));
    } else if (a.k === "legs") {
      lead = [t("sCard")];
      list = [["card", "fCard", true, "cm"], ...(a.branch ? [["rest", "fRest", true, "cm"]] : [])];
      label = "raise";
      send = (v) => this.launch(v, `${v.card} cm${v.rest === undefined ? "" : `, ${v.rest}`}`);
      more.push(action(t("gather"), () => {
        this.act({ type: "gather" }, "Gathered back", "Recogió la caña");
        this.next();
      }));
    } else if (a.k === "strides") {
      lead = a.pick ? [t("sPick")] : [t("sStrides"), a.room ? t("sRoom") : a.calf ? t("sParent") : null];
      if (!a.only) lead.push(choice(coils(a).map((e) => [e, t("coil", { e: metres(e) })]), (e) => this.typed.e === e, (e) => ({ ...this.typed, e })));
      list = [...(a.only ? [] : [["P", "fP", true, ""], ["T", "fT", true, ""]]), ...(a.pick ? [["S", "fS", false, "m"]] : []), ["Q", "fQ", !!a.pick, ""]];
      label = "hop";
      send = (v) => {
        if (!a.only) {
          if (!this.typed.e) return tell(t("eCoil"));
          if (!v.P || !v.T) return tell(t("eZero"));
          if (a.room && (v.P < 3 || v.P > a.room)) return tell(t("ePins"));
          if (v.P > 900) return tell(t("ePinsBig"));
          if (v.T > 99999) return tell(t("eTeeth"));
        }
        if (!v.Q || v.S === 0) return tell(t("eZero"));
        if (a.pick) {
          if (v.S % 100) return tell(t("eFine"));
          if (v.S > a.hi * 1000) return tell(t("eReach"));
          if (v.Q > a.max) return tell(t("eBoards"));
          return this.launch({ S: v.S, Q: v.Q * MICRO }, `${v.Q} × ${show(v.S)} m`);
        }
        const e = this.typed.e;
        this.launch({ Q: v.Q, ...(a.only ? {} : { e, P: v.P * MICRO, T: v.T * MICRO }) }, `${a.only ? "" : `${metres(e)} m · ${v.P} · ${v.T} · `}${show(v.Q)}`);
      };
    } else if (a.k === "spine" && a.way === "join") {
      const two = this.typed.parts || [];
      lead = a.from ? [t("sParts"), choice(a.from.map((p, i) => [i, `${metres(p * 10)} m`]), (i) => two.includes(i), (i) => ({ parts: two.includes(i) ? two.filter((x) => x !== i) : [...two, i].slice(-2) }))] : [t("sJoin")];
      if (!a.from || two.length === 2) list = [...(a.trays ? [["c100", "f100", true, ""], ["c10", "f10", true, ""], ["c1", "f1", true, ""]] : []), ["K", "fK", false, "m"]];
      label = "lash";
      send = (v) => {
        if (!v.K) return tell(t("eZero"));
        const c = a.trays ? [v.c100, v.c10, v.c1] : undefined;
        if (c && !c.some(Boolean)) return tell(t("eZero"));
        if (c && c.some((x) => x > 999)) return tell(t("eBig"));
        this.launch({ K: v.K, ...(c ? { c } : {}), ...(a.from ? { parts: two } : {}) }, `${c ? `${c.join(" · ")} · ` : ""}${show(v.K)} m`);
      };
    } else if (a.k === "spine") {
      lead = [t(a.way === "saw" ? "sSaw" : "sChoose")];
      const way = this.typed.way || "";
      if (a.way === "choose") lead.push(choice(["spar", "mast"].map((id) => [id, t(id)]), (id) => way === id, (id) => ({ way: id })));
      list = a.way === "saw" || way ? [["x", a.way === "saw" || way === "mast" ? "fX" : "fAdd", false, "m"]] : [];
      label = way === "spar" ? "addGo" : "sawGo";
      send = (v) => {
        if (a.way === "choose" && !way) return tell(t("ePick"));
        if (!v.x) return tell(t("eZero"));
        const from = a.way === "saw" ? a.pole : way === "mast" ? a.mast : 0;
        if (from && v.x >= from * 1e4) return tell(t("eSawMax"));
        this.launch({ x: v.x, ...(way ? { way } : {}) }, `${way ? `${STRINGS[this.lang][way].replace(/\{(\w+)\}/g, (_, k) => this.vars()[k])}: ` : ""}${show(v.x)} m`);
      };
    } else if (a.A) {
      lead = [t("sSuited")];
      list = [["a", "fa", false, "m"], ["b", "fb", false, "m"]];
      label = "weave";
      send = (v) => (v.a && v.b ? this.launch(v, `${show(v.a)} m × ${show(v.b)} m`) : tell(t("eZero")));
    } else {
      const f = this.typed.f;
      lead = a.frames ? [t("sFrames"), choice(a.frames.map(([x, y], i) => [i, t("frame", { a: metres(x), b: metres(y) })]), (i) => f === i, (i) => ({ f: i }))] : [t("sMat"), a.calf ? t("sMatPa") : null];
      if (!a.frames || f !== undefined) list = [["p", "fPatch", true, ""], ["A", "fA", false, "m2"]];
      label = "weave";
      send = (v) => (v.p && v.A ? this.launch(a.frames ? { ...v, f } : v, `${v.p} · ${show(v.A)} m²`) : tell(t("eZero")));
    }

    const inputs = {};
    let into = null;
    const read = () => {
      this.draft = chosen();
      for (const [k, , whole] of list) {
        this.typed[k] = inputs[k].value;
        const r = parse(inputs[k].value, whole);
        if (r.v !== undefined) this.draft[k] = whole || k === "Q" ? r.v / MICRO : r.v;
      }
      if (a.trays) this.draft.c = [this.draft.c100, this.draft.c10, this.draft.c1];
    };
    const go = () => {
      const v = {};
      for (const [k, , whole] of list) {
        const r = parse(inputs[k].value, whole);
        if (r.error) {
          inputs[k].focus();
          into = inputs[k];
          return tell(t(`e${r.error[0].toUpperCase()}${r.error.slice(1)}`));
        }
        v[k] = whole ? r.v / MICRO : r.v;
      }
      send(v);
    };
    const rows = list.map(([k, name, , unit], i) => {
      const input = el("input", {
        type: "text", inputmode: coarse ? "none" : "decimal", autocomplete: "off", spellcheck: "false", maxlength: "10", "data-k": k,
        "aria-label": t(name) + (unit ? `, ${t(unit)}` : ""), value: this.typed[k] || "",
        on: {
          focus: () => {
            if (this.armed || !into) into = input;
            else into.focus();
          },
          input: () => {
            note.hidden = true;
            read();
          },
          keydown: (e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            const after = list[i + 1];
            if (after && !inputs[after[0]].value) inputs[after[0]].focus();
            else go();
          },
        },
      });
      into ||= input;
      inputs[k] = input;
      return el("label.field", null, el("span", null, t(name)), el("div.box", null, input, unit ? el("b", null, t(unit)) : null));
    });
    let pad = null;
    if (coarse && list.length) {
      pad = el("div.eqpad", { "data-keys": "", role: "group", "aria-label": t("keypad") });
      for (const k of ["1", "2", "3", "4", "5", "⌫", "6", "7", "8", "9", "0", "."])
        pad.append(el("button", { type: "button", "aria-label": k === "⌫" ? t("erase") : k, on: { click: () => {
          into.value = k === "⌫" ? into.value.slice(0, -1) : (into.value + k).slice(0, 10);
          note.hidden = true;
          read();
          this.audio.sfx("tick");
        } } }, k));
    }
    if (list.length) read();
    else this.draft = chosen();
    body.append(...lead.filter(Boolean).map((x) => (typeof x === "string" ? el("p.lead", null, x) : x)), rows.length ? el("div.fields", null, ...rows) : null, note, pad, list.length ? action(t(label), go, ".primary") : null, ...more);
    if (this.world.misses) body.append(this.hints());
  }
  next() {
    this.typed = {};
    this.refill();
  }

  dealOut(a) {
    const w = this.world;
    const breaks = a.each * w.set.n > w.set.have[w.set.deals.length] || (a.load !== undefined && a.load !== a.each * w.set.n);
    const size = w.act.sizes[w.set.deals.length];
    if (!breaks) {
      this.act(a, `${a.each} × ${size} cm to each leg`, `${a.each} × ${size} cm a cada pata`);
      return this.next();
    }
    this.closePanel();
    this.typed = {};
    this.decide("deal", { en: `${a.each} × ${size} cm to each leg`, es: `${a.each} × ${size} cm a cada pata` }, a, this.stamp());
  }
  stamp() {
    const { act: a, misses } = this.world;
    const mechanic = a.k === "spine" ? (a.way === "join" ? "join-spine" : "cut-spine") : MECH[a.k];
    return { mechanic, lesson: this.level.lesson, support: misses ? "retry" : undefined };
  }
  launch(v, text) {
    this.closePanel();
    this.typed = {};
    this.decide("raise", { en: text, es: text }, { type: "commit", v }, this.stamp());
  }

  /** Two hints, only after a miss: the method, then one step. Never a value to set. */
  hints() {
    const { act: a, set } = this.world;
    const lines = hintLines(a, a.k === "legs" ? set : { parts: this.typed.parts, f: this.typed.f }, (k, v) => this.t(k, v));
    const box = el("div.stack");
    let k = 0;
    const b = action(this.t("hint"), () => {
      box.insertBefore(el("p.hintbox", { role: "status" }, lines[k]), b);
      this.support(k ? "hint-step" : "hint-method");
      if (++k >= lines.length) b.remove();
      else b.textContent = this.t("hintMore");
    });
    box.append(b);
    return box;
  }

  // ---------- events ----------
  onEvent(e) {
    this.stage.event(e, this);
    const w = this.world;
    switch (e.type) {
      case "letgo":
        // From here on this set of numbers has been answered, however the student leaves.
        this.seen()[w.ai] = [...w.old[w.ai]];
        this.persist();
        break;
      case "act":
        this.typed = {};
        this.greet();
        this.persist();
        break;
      case "ending":
        this.say("wren", this.t("ending"), "celebrate");
        break;
    }
  }

  // ---------- drawing ----------
  drawBackdrop() {}
  draw(ctx, w, t) {
    const dt = Math.max(0, Math.min(0.05, t - this.lastT));
    this.lastT = t;
    this.stage.draw(ctx, this.mode === "title" ? TITLE : w, t, dt, this);
  }
  drawOverlay(ctx, w, t) {
    if (this.mode === "panel" && w.phase === "walk") drawDesk(ctx, w, this.view, this.camera.cover, t, this.draft, (k, v) => this.t(k, v));
  }
}

const TITLE = createWorld(0, 1);
const AIM = { x: 0, y: 0, face: 0 };

define("ewl-long-legs-low-tide", LongLegs);
