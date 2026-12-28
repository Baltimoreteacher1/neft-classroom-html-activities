// SKYWRITTEN — a kite-and-bells adventure about two variables (9-1 to 9-4).
//
// Nela walks a viaduct and a kite straight overhead answers every step by its
// rule. The silk it trails is the graph of that rule. The student sets places,
// heights, cords and whole equations first; the walk shows what they mean.

import { el, setView } from "../../runtime/chrome.js";
import { action } from "../../runtime/controls.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { CATALOG } from "./catalog.js";
import { hintLines } from "./hints.js";
import { createWorld, LEVELS } from "./levels.js";
import { parseRule, ruleText, show } from "./math.js";
import { PREVIEW, Stage } from "./render.js";
import { lines, missing, nearMast, rules, STAND, stride, untouched } from "./rules.js";
import { STRINGS } from "./strings.js";
import { Shot, SkyCamera } from "./view.js";
import { FACE, ICON } from "./icons.js";

const CSS = `.eqpad{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}.eqpad button{padding:4px 0;font-size:19px;min-width:0}
.eqpad button.sym{background:linear-gradient(180deg,#2b6f6b,#1b4e50 55%,#143f42)}
.ribbon{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;align-items:center}.ribbon svg{width:40px;height:40px}
.ribbon span{font-size:15px;color:var(--cream)}.ribbon input{grid-column:2;font:inherit;font-weight:700;font-size:23px;min-height:48px;width:100%;min-width:0;color:#2a1a12;background:#f4ecd8;border:0;border-left:7px solid var(--dye);border-radius:4px 14px 14px 4px;padding:2px 12px}
.ribbon svg{grid-row:1/3}.ribbon input:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.ties{display:flex;gap:10px;flex-wrap:wrap}.ties button{display:grid;justify-items:center;gap:0;padding:6px 10px;min-width:84px;touch-action:none}.ties svg{width:46px;height:46px;pointer-events:none}.ties span{pointer-events:none}
.ties button[aria-pressed=true],.takes button[aria-pressed=true]{background:#f2c15b;color:#17324d;border-color:#fff4d6}
.cords{list-style:none;margin:0;padding:0;display:grid;gap:6px}.cords li{display:flex;align-items:center;gap:8px;font-weight:700;background:#061b27;border-radius:10px;padding:4px 12px}.cords i{flex:0 0 34px;height:4px;border-radius:3px;background:repeating-linear-gradient(90deg,#f2b84b 0 6px,#c98a1f 6px 9px)}
.takes{display:grid;gap:8px}.takes button{display:flex;align-items:center;gap:10px;text-align:left}.takes svg{width:38px;height:38px;flex:0 0 auto}
.panel .note.bad{color:#ffb08f;font-weight:700;margin:0}.hintbox{margin:0;border-left:4px solid var(--teal);padding:4px 10px;background:#0b2636}
.frame[data-view=wide] .prompt{left:auto;right:14px;transform:none;bottom:20px}.frame[data-view=stack] .prompt{white-space:nowrap;max-width:96%;font-size:15px;bottom:calc(var(--vh) - var(--sy) - var(--sh) + 6px)}
.frame[data-view=wide] .caption{justify-self:start;margin-left:14px;max-width:calc(100cqw - 392px)}
.frame[data-view=wide] .objective{max-width:none}
.frame[data-view=side] .hud>.caption#caption{left:calc(var(--sx) + 6px);transform:none;bottom:5px;max-width:calc(var(--sw) - var(--cover) - 226px);padding:4px 10px;font-size:15px;line-height:1.2}.frame[data-view=side] #caption svg{display:none}
.frame[data-view=side] .prompt{left:auto;right:calc(100% - var(--sx) - var(--sw) + 6px);transform:none;bottom:8px;max-width:206px;font-size:15px;padding:8px 12px}
.ribbons{display:grid;gap:8px}.panel .stack>.eqpad{box-shadow:0 0 0 5px var(--navy2)}.frame[data-view=stack] .panel .stack:has(.eqpad){gap:6px}.frame[data-view=stack] .ribbon input{min-height:44px}
.frame[data-view=side] .ribbons:has(>:nth-child(2)){grid-template-columns:1fr 1fr;gap:8px}.frame[data-view=side] .ribbons .ribbon{grid-template-columns:22px 1fr;gap:2px 6px}.frame[data-view=side] .ribbon svg{width:22px;height:22px;grid-row:1}.frame[data-view=side] .ribbon input{grid-column:1/3;min-height:44px;font-size:19px;padding:2px 8px}
.frame[data-view=side] .eqpad{gap:5px}.frame[data-view=side] .eqpad button{min-height:44px;height:44px}.frame[data-view=side] .panel .note{font-size:14px;line-height:1.25}
.frame[data-view=stack] .panel{max-height:70%}.frame[data-view=stack] .objective small{font-size:14px;white-space:normal}.frame[data-view=stack] .objective{min-width:0}canvas.over{cursor:grab}canvas.drag{cursor:grabbing}canvas{touch-action:none}`;

const DYE = { heron: "#d9734e", swift: "#c98a1f", long: "#1fa6a2" };
const MECH = {
  post: "find-post", solve: "rule-and-post", knot: "find-height", call: "who-leads", chain: "kite-from-kite", top: "kite-from-kite", cloud: "plot-pairs", bar: "plot-pairs",
  list: "plot-pairs", log: "write-rule", four: "write-rule", pair: "write-rule", meet: "write-rule", shelf: "compare-kites", under: "compare-kites", lantern: "at-least", great: "at-least",
};
const HELLO = {
  post: "helloPost", chain: "helloChain", top: "helloTop", cloud: "helloCloud", bar: "helloBar", list: "helloList", log: "helloLog", four: "helloFour",
  pair: "helloPair", meet: "helloMeet", solve: "helloSolve", under: "helloUnder", lantern: "helloLantern", great: "helloGreat",
};
const OWN = { heron: "h", swift: "s", long: "s" };
const mech = (id, action, relationship, stateChange, visible, evidence) => ({ id, action, relationship, stateChange, visible, evidence });

class Skywritten extends UniverseGame {
  static def = {
    id: "skywritten",
    title: { en: "SKYWRITTEN", es: "ESCRITO EN EL CIELO" },
    tagline: {
      en: "Nela walks, and the kite above her answers. Write its rule across the sky and wake the silent bells.",
      es: "Nela camina y la cometa de arriba le responde. Escribe su regla en el cielo y despierta las campanas.",
    },
    bed: "sky",
    lessons: ["9-1", "9-2", "9-3", "9-4"],
    uses: {},
    concepts: [],
    levels: CATALOG,
    mechanics: [
      mech("find-post", "push a bell pole along the parapet, then walk", "post = height divided by the rate", "the bell stands at the chosen post", "the silk passes through the bell, or misses it by the true gap", "accuracy decision with the chosen post"),
      mech("find-height", "raise a bell at a fixed post, then walk", "height = rate times post", "the bell hangs at the chosen height", "the silk passes through the bell, or misses it by the true gap", "accuracy decision with the chosen height"),
      mech("who-leads", "tie a cord from the leader to the follower", "the dependent quantity answers the independent one", "the follower moves only when its leader does", "a kite rises over Nela, or a gust walks Nela", "accuracy decision with the ties"),
      mech("kite-from-kite", "tie the second kite to the first", "rates multiply along a chain", "one kite answers Nela, the next answers that kite", "two silks, and both bells ring or stay silent", "accuracy decision with the order and the post"),
      mech("plot-pairs", "put bells at (across, up)", "a point is on the graph when it fits the rule", "bells hang at the chosen pairs", "the silk rings the pairs that fit", "accuracy decision; tag for swapped pairs"),
      mech("write-rule", "write a whole equation on the kite's ribbon", "h = rate times w for every row", "the kite flies by that equation, right or wrong", "the silk draws the written line past every bell", "accuracy decision with the equation; tags for additive and inverted rules"),
      mech("rule-and-post", "write the rule and place the bell before walking", "substitute the known height and solve for w", "rule and post are fixed before the first step", "the bell rings or the kite passes at the true height", "accuracy decision with rule and post"),
      mech("compare-kites", "choose a kite and plant the farthest peg, or raise a bell to meet it", "compare two rules at the same height", "Nela stops at the peg", "the silk touches the cloud, stops short, or is lost in it", "accuracy decision with the kite and the peg"),
      mech("at-least", "plant pegs on whole posts so each lantern is high enough", "the smallest whole post that meets the minimum", "lanterns float from the pegs", "a lantern clears the rail or bumps it", "accuracy decision with the pegs"),
    ],
  };
  static strings = STRINGS;

  constructor() {
    super();
    this.camera = new SkyCamera(this.view.W, this.view.H);
    this.rules = rules;
    this.shot = new Shot();
    this.stage = new Stage();
    this.lastT = 0;
    this.ghost = null;
    this.tries = {};
    this.seen = 0;
    const css = new CSSStyleSheet();
    css.replaceSync(CSS);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, css];
    const face = this.shadowRoot.querySelector("svg.fWren");
    if (face) face.innerHTML = FACE;
    // The finger that opened a console by holding the Use button lifts on top of it:
    // nothing in a console answers until a new touch.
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
    this.dragging();
    this.applySettings();
  }

  /** On a tall phone the sky takes the space under the captions too. */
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

  /** Beside an open console the whole graph still shows, on a wide screen too. */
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
    return { x: w.p.w * 40, y: 0, face: w.p.face };
  }
  aim() {
    this.shot.aim(this.world.sc, this.view, this.camera.cover, this.step || 0);
    AIM.x = this.shot.X(this.world.p.w);
    AIM.y = this.shot.deck - 120;
    return AIM;
  }
  titleShot(_w, wide) {
    this.shot.aim(TITLE.sc, this.view, NONE, 0);
    this.stage.pose(this.shot);
    const { x, y } = this.stage.title;
    return wide ? { x, y, zoom: 1.5, fx: 0.24, fy: 0.68 } : { x, y, zoom: 1.12, fx: 0.46, fy: 0.62 };
  }
  previewLevel(index) {
    this.drafts = null;
    super.previewLevel(index);
    this.shot.ready = false;
    this.stage.reset(index);
    this.unused = [IN_JUMP, IN_DASH];
    this.labelTouch();
  }
  progress(w) {
    return [w.rung.length, LEVELS[w.level].scenes.length];
  }

  onLevelStart(index, resumed) {
    this.ghost = null;
    this.stage.reset(index);
    const id = this.level.id;
    const old = this.watched();
    const past = Object.keys(old).length || this.evidence.events.some((e) => e.level === id && (e.strand === "accuracy" || e.strand === "completion"));
    // A level played again keeps its idea and changes its numbers, whichever way she comes back.
    if (resumed) this.comeBack();
    else if (this.tries[index] || past) this.deal("renumber");
    this.tries[index] = (this.tries[index] || 0) + 1;
    if (this.world.sc.k === "free") {
      const move = () => this.say("wren", this.t(this.coarse.matches ? "helloTouch" : "helloKeys"), "curious");
      move();
      this.later(9, () => this.mode === "play" && this.world.p.w < 1 && move());
    } else this.greet();
  }
  /** Kept with the save: the answers a flight has shown on each stretch of this level, and how often numbers were dealt. */
  sky() {
    const o = this.save.objects;
    o.sky ||= { dealt: 0, watched: {} };
    return o.sky;
  }
  watched() {
    const all = this.sky().watched;
    all[this.level.id] ||= {};
    return all[this.level.id];
  }
  /** New numbers: a deal never used before, and none of the answers already watched. */
  deal(type) {
    const salt = ++this.sky().dealt + this.levelIndex * 1009;
    this.act({ type, salt, old: structuredClone(this.watched()) }, "New numbers", "Números nuevos");
    this.persist();
  }
  /** Checkpoint, reload or Time Machine: a stretch that has been flown is dealt again. */
  comeBack() {
    const old = this.watched();
    if (old[this.world.si]) {
      this.deal("again");
      return true;
    }
    if (Object.keys(old).length) this.act({ type: "known", old: structuredClone(old) }, "Came back", "Volvió");
    return false;
  }
  greet() {
    const { sc, set } = this.world;
    const v = this.vars();
    if (sc.k === "call") return this.say(this.t("keeper"), this.t(sc.start.length ? "helloCallBack" : "helloCall", v));
    let key = sc.k === "knot" ? (sc.tie ? "helloKnot" : "helloKnotTied") : sc.k === "shelf" ? (this.world.si ? "helloShelf2" : "helloShelf") : HELLO[sc.k];
    if (sc.k === "knot" && Object.values(set.lead).some(Boolean)) key = "helloKnotTied";
    this.say("wren", this.t(key, v), "curious");
  }
  onRewind() {
    this.stage.reset(this.levelIndex);
    this.ghost = null;
    if (this.comeBack()) this.later(2.8, () => this.say("wren", this.t("downNew"), "curious"));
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
  n(x) {
    return show(x, this.lang);
  }
  /** The scene's own numbers, written the way this language writes them. */
  vars() {
    const { sc, set } = this.world;
    const v = {};
    for (const k in sc.d) if (typeof sc.d[k] === "number") v[k] = this.n(sc.d[k]);
    if (sc.k === "log" || sc.k === "four") return v;
    if (sc.k === "solve" || sc.k === "post" || sc.k === "call") v.w = this.n(set.masts[0].w);
    return v;
  }
  objective(w) {
    const { sc } = w;
    if (w.phase === "won") return this.t(w.end ? "objLast" : "objWon");
    if (w.phase === "over") return this.t("objOver");
    if (w.phase === "drag") return this.t("objDrag");
    if (sc.k === "free") return this.t(w.rung.length ? "objFreeOn" : "objFree");
    if (w.phase === "fly") return this.t("objFly");
    const key = { knot: sc.tie ? "objKnotTie" : "objKnot" }[sc.k] || `obj${sc.k[0].toUpperCase()}${sc.k.slice(1)}`;
    return this.t(key, this.vars());
  }
  describe(w) {
    const { sc, set } = w;
    const out = [this.t("dHere", { n: w.si + 1, total: LEVELS[w.level].scenes.length, W: sc.W }), this.objective(w)];
    if (sc.log) for (const [x, y] of sc.log) out.push(this.t("dRow", { w: this.n(x), h: this.n(y) }));
    sc.masts.forEach((m, i) => {
      const s = set.masts[i];
      if (m.peg) return out.push(this.t("dPeg", { w: this.n(s.w) }));
      for (const b of m.bells) out.push(this.t(m.mw || m.mh ? "dMast" : "dMastFixed", { n: i + 1, w: this.n(s.w), h: this.n(s.h + b.up) }));
    });
    out.push(this.t("dAt", { w: this.n(Math.round(Math.max(0, w.p.w))) }));
    return out.join(" ");
  }

  // ---------- what is in reach ----------
  interactable(w) {
    const { sc } = w;
    if (w.phase === "over") return { id: "down", what: this.t(Object.keys(w.fly?.ls || {}).length > 1 ? "againTwo" : "again"), do: "down" };
    if (w.auto !== null) return null;
    if (w.phase === "won") return { id: "on", what: this.t(w.end ? "goTower" : "goOn"), do: "walk" };
    // A way she has flown before can be run. The kite is up, so nothing is left to peek at.
    if (w.phase === "fly" && w.flights > 1 && sc.k !== "free") return { id: "run", what: this.t("runOn"), do: "walk" };
    if (w.phase !== "set") return null;
    if (w.grab >= 0) return { id: "drop", what: this.t("letGo"), do: "drop" };
    const guide = this.settings.guide;
    const i = nearMast(w);
    if (i >= 0) return { id: `m${i}`, what: this.mastName(i), do: "grab", mast: i };
    const far = untouched(sc, w.set);
    if (w.p.w < stride(sc) * 0.5 && !this.console() && far >= 0) return { id: sc.masts[far].peg ? "topeg" : "tobell", what: this.toPlace(far), do: "goto", mast: far };
    if (w.p.w < stride(sc) * 0.5) return { id: `stand${this.console() ? 1 : 0}`, what: this.t(this.console() ? "kites" : "fly"), do: "stand" };
    return guide ? null : { id: "back", what: this.t("toKites"), do: "back" };
  }
  toPlace(i) {
    return this.t(this.world.sc.masts[i].peg ? "toPeg" : "toBell");
  }
  mastName(i) {
    const m = this.world.sc.masts[i];
    return this.t(m.peg ? "peg" : m.mw && m.mh ? "carry" : m.mw ? "push" : "hoist");
  }
  /** Is there anything to set at the stand, or does Use simply launch? */
  console() {
    const { sc, misses } = this.world;
    return !!(sc.tie || sc.write || sc.choose || misses || this.settings.guide);
  }
  nextStop(w) {
    const { sc, set } = w;
    if (w.phase === "won" || w.phase === "fly") return { id: "go", what: this.t("onward"), x: sc.W + 0.01, y: 0 };
    if (w.phase !== "set") return null;
    const i = sc.masts.findIndex((m, k) => (m.mw || m.mh) && set.masts[k].w === m.w && set.masts[k].h === m.h);
    if (i >= 0) return { id: `to${i}`, what: this.t(sc.masts[i].peg ? "pegN" : "mastN", { n: i + 1 }), x: set.masts[i].w, y: 0 };
    return { id: "tostand", what: this.t("stand"), x: STAND * stride(sc), y: 0 };
  }
  /** "Guide me there" never skips a bell: she walks the silk to its end by herself. */
  travel(stop) {
    if (stop.id !== "go") return super.travel(stop);
    this.support("guided-travel");
    this.act({ type: "walk" });
  }

  interact(t) {
    if (t.do === "down") return this.act({ type: "down" });
    if (t.do === "drop") return this.act({ type: "drop" });
    if (t.do === "walk") return this.act({ type: "walk" });
    if (t.do === "goto") return this.act({ type: "goto", mast: t.mast });
    if (t.do === "back") return this.act({ type: "stand" });
    if (t.do === "grab") return this.settings.guide ? this.openMast(t.mast) : this.act({ type: "grab", mast: t.mast });
    if (this.console()) this.openStand();
    else this.launch({});
  }

  // ---------- dragging a mast with a finger or a mouse ----------
  dragging() {
    const c = this.canvas;
    const spot = (e) => {
      const r = c.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * this.view.W, y: ((e.clientY - r.top) / r.height) * this.view.H };
    };
    const find = (p) => {
      const w = this.world;
      if (this.mode !== "play" || w.phase !== "set") return -1;
      let best = -1;
      let near = 34;
      w.sc.masts.forEach((m, i) => {
        if (!m.mw && !m.mh) return;
        const s = w.set.masts[i];
        const d = Math.abs(p.x - this.shot.X(s.w));
        const top = this.shot.Y(s.h + Math.max(0, ...m.bells.map((b) => b.up))) - (m.peg ? 70 : 40);
        if (d < near && p.y > top && p.y < this.shot.deck + 40) {
          near = d;
          best = i;
        }
      });
      return best;
    };
    c.addEventListener("pointerdown", (e) => {
      const p = spot(e);
      const i = find(p);
      if (i < 0) return;
      const s = this.world.set.masts[i];
      if (this.world.grab >= 0) this.act({ type: "drop" });
      this.ghost = { mast: i, w: s.w, h: s.h, dx: this.shot.X(s.w) - p.x, dy: this.shot.Y(s.h) - p.y, id: e.pointerId };
      try {
        c.setPointerCapture(e.pointerId);
      } catch {
        /* a scripted pointer has nothing to capture */
      }
      c.classList.add("drag");
      this.audio.sfx("wood", 0.4);
    });
    c.addEventListener("pointermove", (e) => {
      const g = this.ghost;
      if (!g) return void c.classList.toggle("over", e.pointerType === "mouse" && find(spot(e)) >= 0);
      const p = spot(e);
      const try_ = rules.preview(this.world, g.mast, this.shot.w(p.x + g.dx), this.shot.h(p.y + g.dy));
      if (try_.w !== g.w || try_.h !== g.h) this.audio.sfx("tick", 0.5);
      g.w = try_.w;
      g.h = try_.h;
    });
    const end = () => {
      const g = this.ghost;
      if (!g) return;
      this.ghost = null;
      c.classList.remove("drag");
      if (this.world.phase === "set") this.act({ type: "place", mast: g.mast, w: g.w, h: g.h }, "Placed a bell", "Colocó una campana");
    };
    c.addEventListener("pointerup", end);
    c.addEventListener("pointercancel", end);
  }

  // ---------- consoles ----------
  /** Closing the stand never throws away what was typed. */
  closePanel() {
    const d = this.drafts;
    this.drafts = null;
    if (d && this.mode === "panel" && this.world.phase === "set") this.act({ type: "draft", text: d }, "Wrote on a ribbon", "Escribió en una cinta");
    super.closePanel();
  }
  open(title, build) {
    this.armed = !this.coarse.matches;
    this.audio.sfx("open");
    this.openPanel(title, build);
  }
  /** "Guide me there": the mast's two places as plain steppers, no motor demand. */
  openMast(i) {
    const { sc, set } = this.world;
    const m = sc.masts[i];
    this.open(this.mastName(i), (body) => {
      const row = (label, key) => {
        const out = el("output", null, this.n(set.masts[i][key]));
        const go = (d) => () => {
          this.act({ type: "nudge", mast: i, dx: key === "w" ? d : 0, dy: key === "h" ? d : 0 });
          out.textContent = this.n(this.world.set.masts[i][key]);
        };
        const b = (d, k, s) => el("button", { type: "button", "aria-label": `${label}: ${this.t(k)}`, on: { click: go(d) } }, s);
        return el("div.stepper", null, el("span", null, label), b(-1, "less", "−"), out, b(1, "more", "+"));
      };
      body.append(m.mw ? row(this.t("post"), "w") : null, m.mh ? row(this.t("height"), "h") : null, ...this.ways(i));
    });
  }

  /** "Guide me there": the other places she can go from a console, one button each. */
  ways(here) {
    const { sc, set } = this.world;
    const go = (stop) =>
      action(this.t("goTo", { what: stop.what }), () => {
        this.closePanel();
        this.travel(stop);
      });
    const out = [];
    sc.masts.forEach((m, k) => {
      if (k !== here && (m.mw || m.mh)) out.push(go({ id: `to${k}`, what: this.t(m.peg ? "pegN" : "mastN", { n: k + 1 }), x: set.masts[k].w, y: 0 }));
    });
    if (here >= 0) out.push(go({ id: "tostand", what: this.t("stand"), x: STAND * stride(sc), y: 0 }));
    return out;
  }

  openStand() {
    const w = this.world;
    const { sc } = w;
    const coarse = this.coarse.matches;
    const kites = Object.keys(sc.kites);
    this.open(this.t("kites").replace(/^\S+ (the |el )?/, "").replace(/^./, (c) => c.toUpperCase()), (body) => {
      const note = el("p.note.bad", { role: "status" });
      note.hidden = true;
      const tell = (text) => {
        note.textContent = text;
        note.hidden = false;
        this.audio.sfx("tick");
      };
      const parts = [];
      let pad = null;
      // Everything at the stand is ready but a bell or a peg still has to be placed: keep it, and go there.
      const place = untouched(sc, w.set);
      const goPlace = (typed) => {
        for (const x of typed) this.act({ type: "rule", ...x }, x.text, x.text);
        this.closePanel();
        this.act({ type: "goto", mast: untouched(this.world.sc, this.world.set) });
      };
      const later = (need) => need === "needPlace" || need === "needPeg";
      let send = () => {
        const need = missing(this.world.sc, this.world.set);
        if (later(need)) return goPlace([]);
        if (need) return tell(this.t(need));
        this.launch({});
      };
      if (sc.tie) parts.push(...this.tieRows(note));
      if (sc.choose) {
        const row = el("div.takes", { role: "group", "aria-label": this.t("pickAsk") });
        const paint = () => {
          row.textContent = "";
          for (const id of kites)
            row.append(
              el("button", { type: "button", "aria-pressed": String(this.world.set.pick === id), on: { click: () => {
                this.act({ type: "pick", kite: id });
                note.hidden = true;
                paint();
              } } }, icon(id), el("span", null, this.kiteLine(id))),
            );
        };
        paint();
        parts.push(el("p", null, this.t("pickAsk")), row);
      }
      if (sc.write) {
        const inputs = {};
        const keep = () => {
          note.hidden = true;
          this.drafts = Object.fromEntries(sc.write.map((id) => [id, inputs[id].value]));
        };
        let into = null;
        const rows = sc.write.map((id) => {
          const label = id === "long" ? this.t("long") : this.t("ribbonOf", { who: this.t(id) });
          const input = el("input", {
            type: "text", inputmode: coarse ? "none" : "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", maxlength: "18",
            "aria-label": label, value: w.set.draft[id] ?? w.set.text[id] ?? "",
            on: {
              focus: () => {
                if (this.armed || !into) into = input;
                else into.focus();
              },
              input: keep,
              keydown: (e) => {
                if (e.key === "Enter") send();
              },
            },
          });
          into ||= input;
          inputs[id] = input;
          const row = el("label.ribbon", null, icon(id), el("span", null, label), input);
          row.style.setProperty("--dye", DYE[id]);
          return row;
        });
        parts.push(el("p.note", null, this.t(sc.k === "great" ? "writeAskLong" : sc.k === "pair" ? "writeAskPair" : sc.k === "four" || sc.k === "meet" ? "writeAskS" : "writeAsk")), el("div.ribbons", null, ...rows));
        if (coarse) {
          const own = [...new Set([...sc.letters, ...sc.write.map((id) => OWN[id])])].sort((a, b) => "hsw".indexOf(a) - "hsw".indexOf(b));
          const keys = ["1", "2", "3", "4", "5", "⌫", "6", "7", "8", "9", "0", ".", ...own, "=", "+", "/"];
          pad = el("div.eqpad", { "data-keys": "", role: "group", "aria-label": this.t("keypad") });
          for (const k of keys)
            pad.append(
              el(`button${/[\d.,⌫]/.test(k) ? "" : ".sym"}`, { type: "button", "aria-label": k === "⌫" ? this.t("erase") : k, on: { click: () => {
                into.value = k === "⌫" ? into.value.slice(0, -1) : (into.value + k).slice(0, 18);
                keep();
                this.audio.sfx("tick");
              } } }, k),
            );
        }
        send = () => {
          const typed = [];
          for (const id of sc.write) {
            const text = inputs[id].value;
            if (!text.trim() && sc.some) {
              typed.push({ kite: id, text: "" });
              continue;
            }
            const r = parseRule(text, OWN[id], sc.letters);
            if (r.error) {
              inputs[id].focus();
              return tell(this.t(`e${r.error[0].toUpperCase()}${r.error.slice(1)}`, { me: OWN[id], letters: [OWN[id], ...sc.letters.filter((l) => l !== OWN[id])].join(", ") }));
            }
            typed.push({ kite: id, text: text.trim() });
          }
          const probe = JSON.parse(JSON.stringify(this.world));
          for (const r of typed) rules.apply(probe, { type: "rule", ...r }, []);
          const need = missing(probe.sc, probe.set);
          if (later(need)) return goPlace(typed);
          if (need) return tell(this.t(need));
          this.launch({ rules: typed });
        };
      }
      // The keys come just before the main button: the panel keeps the two in reach together.
      parts.push(note, ...(pad ? [pad] : []), action(place >= 0 ? this.toPlace(place) : this.t(kites.length > 1 && !sc.choose ? "flyTwo" : "fly"), () => send(), ".primary"));
      body.append(...parts);
      if (w.misses) body.append(this.hints());
      if (this.settings.guide) body.append(...this.ways(-1));
    });
  }

  /** Leader first, then follower: by tap, by drag from one to the other, or by Tab and Enter. */
  tieRows(note) {
    const { sc } = this.world;
    const ask = el("p", { role: "status" });
    const row = el("div.ties", { role: "group", "aria-label": this.t("tieAsk") });
    const list = el("ul.cords");
    let from = "";
    const name = (id) => this.t(id);
    const tie = (a, b) => {
      this.act({ type: "tie", lead: a, foll: b }, `${STRINGS.en[a]} leads ${STRINGS.en[b]}`, `${STRINGS.es[a]} guía a ${STRINGS.es[b]}`);
      note.hidden = true;
      from = "";
      paint();
    };
    const tap = (id) => {
      if (!from) from = id;
      else if (from === id || id === "vane") from = from === id ? "" : id;
      else return tie(from, id);
      paint();
    };
    const buttons = sc.tie.map((id) => {
      const b = el("button", { type: "button", "data-node": id, on: { click: () => tap(id) } }, icon(id), el("span", null, name(id)));
      b.addEventListener("pointerup", (e) => {
        const hit = this.shadowRoot.elementFromPoint(e.clientX, e.clientY)?.closest?.("[data-node]");
        if (hit && hit !== b && this.armed && hit.dataset.node !== "vane") tie(id, hit.dataset.node);
      });
      return b;
    });
    row.append(...buttons);
    const paint = () => {
      const { lead } = this.world.set;
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.node === from)));
      ask.textContent = from ? this.t("tieFrom", { lead: name(from) }) : this.t("tieAsk");
      list.textContent = "";
      const cords = Object.keys(lead).filter((k) => lead[k]);
      for (const k of cords) list.append(el("li", null, el("i"), this.t("tieLine", { lead: name(lead[k]), foll: name(k) })));
      // With one kite, the cord itself says which is which.
      if (cords.length === 1 && Object.keys(sc.kites).length < 2 && lead[cords[0]] !== "vane") list.append(el("li", null, this.t("tieVars", { lead: name(lead[cords[0]]), foll: name(cords[0]) })));
      if (!cords.length) list.append(el("li", null, this.t("tieNone")));
    };
    paint();
    return [ask, row, list, action(this.t("untie"), () => {
      this.act({ type: "untie" });
      from = "";
      paint();
    })];
  }

  /** "Heron, from the roof: h = 2w + 10": a given kite's rule in words or letters. */
  kiteLine(id) {
    const { sc } = this.world;
    const k = sc.kites[id];
    const who = this.t(id);
    if (sc.choose) return this.t(k.b[0] ? "sRoof" : "sRoad", { who, rule: ruleText(k, "h", "w", this.lang) });
    return this.t(k.lead === "nela" || (sc.tie && Object.keys(sc.kites).length < 2) || !sc.tie ? (k.lead === "heron" ? "sRateLead" : "sRate") : "sRateLead", { who, a: this.n(k.a) });
  }

  /** Two hints, only after a miss: the method, then one worked step. Never the value to set. */
  hints() {
    const lines = hintLines({ sc: this.world.sc, lang: this.lang, say: (k, v) => this.t(k, v) });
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

  launch(o) {
    const w = this.world;
    const { sc, set } = w;
    const words = (lang) => {
      const S = STRINGS[lang];
      if (o.rules) return o.rules.filter((r) => r.text).map((r) => r.text).join("; ");
      if (sc.tie) return Object.keys(set.lead).filter((k) => set.lead[k]).map((k) => `${S[set.lead[k]]} → ${S[k]}`).join(", ");
      if (sc.choose) return `${S[set.pick]}, ${S.tagPeg.replace("{w}", show(set.masts[0].w, lang))}`;
      return set.masts.map((m, i) => (sc.masts[i].peg ? S.tagPeg.replace("{w}", show(m.w, lang)) : `(${show(m.w, lang)}, ${show(m.h + (sc.masts[i].bells[0]?.up || 0), lang)})`)).join(" ");
    };
    this.closePanel();
    this.decide("walk", { en: words("en"), es: words("es") }, { type: "fly", ...o }, { mechanic: MECH[sc.k], lesson: this.level.lesson, support: w.misses ? "retry" : undefined });
    this.timeline.nodes[this.timeline.head].si = w.si;
  }

  // ---------- events ----------
  handle(e) {
    if (e.type === "outcome") {
      let key = e.key;
      if (key === "pairOk" && e.vars.chain) key = "pairOkChain";
      const v = { ...this.vars(), ...e.vars };
      for (const k in v) v[k] = ["who", "lead", "foll"].includes(k) ? this.t(v[k]) : typeof v[k] === "number" ? this.n(v[k]) : v[k];
      e = { ...e, key, vars: v };
    }
    super.handle(e);
  }
  onEvent(e) {
    this.stage.event(e, this);
    const w = this.world;
    const say = (key, mood = "curious", v) => this.say("wren", this.t(key, v), mood);
    switch (e.type) {
      case "stretch":
        this.shot.ready = this.reduced ? false : this.shot.ready;
        this.greet();
        this.persist();
        break;
      case "example":
        say("exampleOk", "celebrate");
        break;
      case "launch":
      case "gust":
        // From the first step on, this day's answer is being drawn in the sky.
        this.watched()[w.si] = w.old[w.si];
        this.persist();
        break;
      case "down":
        say(e.graph ? "downGraph" : "downNew");
        break;
      case "lamp":
        this.later(3.4, () => say(e.bell === 1 ? "lampOwl" : "lampFox", "celebrate"));
        break;
    }
  }

  // ---------- drawing ----------
  drawBackdrop() {}
  draw(ctx, w, t) {
    const dt = Math.max(0, Math.min(0.05, t - this.lastT));
    this.lastT = t;
    this.step = dt || 1 / 240;
    let seen = this.mode === "title" ? TITLE : w;
    // Beside the closing card she stands at the end of her silk, in the shot.
    if (this.mode === "done") seen = { ...w, p: { ...w.p, w: Math.min(w.p.w, w.sc.W * 0.94) } };
    this.stage.draw(ctx, seen, t, dt, this);
  }
}

const NONE = { r: 0, b: 0 };
/** The title shows the whole idea: a girl, a string, a kite and the line it left. */
const TITLE = (() => {
  const w = createWorld(0, 1);
  w.sc.kites.heron.a = [7, 2];
  w.p.w = PREVIEW;
  w.fly = { ls: lines(w.sc, w.set), max: PREVIEW, end: 7, done: [], lost: 0 };
  return w;
})();
const AIM = { x: 0, y: 0, face: 0 };
const IN_JUMP = 16;
const IN_DASH = 32;
function icon(id) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 48 48");
  s.setAttribute("aria-hidden", "true");
  s.innerHTML = ICON[id];
  return s;
}

define("ewl-skywritten", Skywritten);
