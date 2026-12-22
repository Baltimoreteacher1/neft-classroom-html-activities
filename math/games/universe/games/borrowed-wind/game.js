// BORROWED WIND — a sailing game about area (5-1 to 5-4 and 5-9).
//
// Every square foot of sail lifts one link of chain. The student sets a sail to hang at a
// perch, or hauls chain to hold a sail that is already sewn; then lets go and watches.

import { define, UniverseGame } from "../../runtime/shell.js";
import { setView } from "../../runtime/chrome.js";
import { IN, STEP } from "../../runtime/sim.js";
import { canLean, createWorld, isBuilt, needsPlumb } from "./acts.js";
import { FACE, TIB } from "./bruma.js";
import { CATALOG, LESSONS } from "./catalog.js";
import { Desk } from "./desk.js";
import { Dock, DOCKCSS } from "./dock.js";
import { hintKeys } from "./hints.js";
import { ft } from "./math.js";
import { Stage } from "./render.js";
import { rules, stageOf } from "./rules.js";
import { tones } from "./scenery.js";
import { goes, remember, renewal, shown, tried } from "./seen.js";
import { sails } from "./shapes.js";
import { STRINGS } from "./strings.js";

const ONE_OF = { pies: "pie", eslabones: "eslabón", links: "link", triangles: "triangle", triángulos: "triángulo" };

class BorrowedWind extends UniverseGame {
  static def = {
    id: "borrowed-wind",
    title: { en: "BORROWED WIND", es: "VIENTO PRESTADO" },
    tagline: {
      en: "Bruma cannot fly, but a sail can. Every square foot of cloth lifts one link of chain.",
      es: "Bruma no puede volar, pero una vela sí. Cada pie cuadrado de tela levanta un eslabón de cadena.",
    },
    bed: "wind",
    floor: "stone",
    lessons: LESSONS,
    uses: {},
    concepts: [],
    levels: CATALOG,
    mechanics: [
      {
        id: "cut-sail",
        action: "set the lengths of a sail, a seam or a window",
        relationship: "area in square feet is lift in links",
        stateChange: "the sail rises until the chain in the air weighs what it lifts",
        visible: "Bruma hangs at, above or below the perch",
        evidence: "accuracy decision; known wrong ideas about area are tagged",
      },
      {
        id: "haul-chain",
        action: "haul an exact number of links for a sewn sail",
        relationship: "area in square feet is lift in links",
        stateChange: "the last link skims, the heap holds, or all of the chain leaves the ground",
        visible: "a heap that is left over, or a bird in a cloud",
        evidence: "accuracy decision; known wrong ideas about area are tagged",
      },
    ],
  };
  static strings = STRINGS;

  constructor() {
    super();
    this.rules = rules;
    this.stage = new Stage();
    this.desk = new Desk();
    this.hints = 0;
    this.helped = "";
    this.drag = null;
    this.look = { say: (k, v) => this.t(k, v) };
    const css = new CSSStyleSheet();
    css.replaceSync(DOCKCSS);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, css];
    this.shadowRoot.querySelector("svg.fWren").innerHTML = FACE;
    this.shadowRoot.querySelector("svg.fOri").innerHTML = TIB;
    this.dock = new Dock(this);
    this.listen();
  }

  /* ---------- worlds ---------- */
  createWorld(index, seed) {
    const id = CATALOG[index].id;
    const played = this.evidence.events.filter((e) => e.level === id && e.strand !== "completion").length;
    return createWorld(index, seed, played + goes(this.save, id), [0, 1, 2].map((i) => shown(this.save, id, i)), [0, 1, 2].map((i) => tried(this.save, id, i)));
  }
  /** An act that was let go once never asks the same numbers again, however it is reached. */
  freshen(back) {
    const go = renewal(this.save, this.level.id, this.world, this.timeline.nodes.length);
    if (!go) return;
    this.timeline.mark("travel", { en: STRINGS.en.fresh, es: STRINGS.es.fresh }, go);
    this.timeline.resolve({ ok: true, key: "" });
    if (back) this.toast(this.t("fresh"));
  }
  get act() {
    return this.world.acts[this.world.i];
  }
  bounds() {
    return { x: 0, y: 0, w: this.view.W, h: this.view.H };
  }
  relayout() {
    super.relayout();
    this.grow();
    if (!this.subject || !this.stage) return;
    this.camera.setBounds(0, 0, this.view.W, this.view.H);
    this.dock?.where();
  }
  /** On a tall phone the picture takes the room that words and controls leave over. */
  grow() {
    const v = this.view;
    const more = Math.min(120, v.strip + v.pads - 236);
    if (v.mode !== "stack" || !v.strip || more < 12) return;
    this.view = { ...v, H: Math.round(v.H + more / v.scale), h: v.h + more, strip: v.strip - more };
    const { W, H, h, strip } = this.view;
    setView(W, H);
    this.camera.resize(W, H);
    const css = this.$("frame").style;
    css.setProperty("--sh", `${h}px`);
    css.setProperty("--strip", `${strip}px`);
    this.canvas.height = Math.round(H * this.camera.px);
    this.ctx.setTransform(this.camera.px, 0, 0, this.camera.px, 0, 0);
    this.measureCover();
  }
  /** The picture moves over for the last card by itself: the camera stays still. */
  measureCover() {
    super.measureCover();
    this.camera.cover.r = this.camera.cover.b = 0;
  }
  /** What the student is setting; the arrow keys change it. */
  focus() {
    const { desk } = this;
    const v = desk.act ? desk.set[desk.sel] + desk.set.lean / 1000 : 0;
    return { x: Math.round(v * 1000) / 1000, y: 0, face: 0 };
  }
  aim() {
    return { x: this.view.W / 2, y: this.view.H * 0.56, face: 0 };
  }
  titleShot() {
    this.camera.setBounds(-2000, -2000, 5000, 5000);
    return { x: this.view.W / 2, y: this.view.H / 2, zoom: 1, fx: 0.5, fy: 0.5 };
  }

  onLevelStart() {
    this.camera.setBounds(0, 0, this.view.W, this.view.H);
    this.camera.zoom = this.camera.targetZoom = 1;
    this.stage.key = "";
    this.freshen(true);
    this.setAct();
    this.snapCamera();
  }
  onRewind() {
    this.stage.key = "";
    this.freshen(true);
    this.setAct();
    this.snapCamera();
  }
  setAct(quiet) {
    this.desk.load(this.act);
    this.hints = 0;
    this.helped = "";
    this.drag = null;
    this.dock.build(this.act);
    this.dock.show(this.world.phase === "set" && this.mode !== "title");
    this.refreshHud();
    if (!quiet) this.say("wren", this.t(`hi-${this.act.key}`));
  }

  /* ---------- words ---------- */
  /** One foot, one link: every line with a number in it can meet a 1. */
  t(key, vars) {
    const s = super.t(key, vars);
    return vars ? s.replace(/(?<![\d.])1 (pies|eslabones|links|triangles|triángulos)(?!\p{L})/gu, (_, w) => `1 ${ONE_OF[w]}`) : s;
  }
  fieldName(id) {
    const k = this.act.key;
    if (k === "pairCut") return this.t(`fc-${id}`);
    if ((k === "skirt" && id === "k") || k === "star") return this.t(`fs-${id}`);
    if (k === "roofHole" && id === "w") return this.t("fh-w");
    if (k === "twoWheels") return this.t(`f2-${id}`);
    return this.t(`f-${id}`);
  }
  objective(w) {
    const act = w.acts[w.i];
    const name = stageOf(w.run);
    if (name === "flock") return this.t("goal-flock");
    if (name === "fly") return this.t("goal-air");
    if (name === "cord" || name === "gift") return this.t("goal-cord");
    return this.t(`goal-${act.key}`, act);
  }
  describe(w) {
    const act = w.acts[w.i];
    const head = this.t("dAct", { n: w.i + 1, total: w.acts.length });
    if (w.phase !== "set") return `${head} ${this.t(stageOf(w.run) === "fly" ? "dAir" : "dRun")}`;
    const list = [];
    for (const s of sails(act, this.desk.act === act ? this.desk.set : {})) {
      for (const e of s.edges) if (!e.f) list.push(this.t(e.k === "slant" ? "dSlant" : e.k === "top" ? "dTop" : e.k === "base" ? "dBase" : "dEdge", { n: e.text }));
      for (const p of s.plumb || []) if (!p.f) list.push(this.t("dRoof", { n: p.text }));
      for (const p of s.spokes || (s.spoke ? [s.spoke] : [])) list.push(this.t("dAbout", { n: p.text }));
      if (s.drop && !s.drop.f && (!needsPlumb(act) || this.desk.plumb)) list.push(this.t("dTall", { n: ft(s.drop.y * 10) }));
    }
    const out = [head, this.objective(w), this.t("dSet")];
    if (list.length) out.push(this.t("dLabels", { list: list.join("; ") }));
    if (act.open) out.push(this.t("dOpen", { n: act.open, total: act.n }));
    if (needsPlumb(act) && !this.desk.plumb) out.push(this.t("dNoTall"));
    return out.join(" ");
  }
  progress(w) {
    return [w.i + (w.phase === "over" ? 1 : 0), w.acts.length];
  }

  /* ---------- the student's hands ---------- */
  get setting() {
    return this.mode === "play" && this.world.phase === "set";
  }
  select(id) {
    if (this.desk.sel === id) return;
    this.desk.sel = id;
    this.dock.sync();
  }
  nudge(d, big, id = this.desk.sel) {
    if (!this.setting) return;
    const f = this.desk.field(id);
    const did = this.desk.nudge(id, d, big);
    if (did) this.audio.sfx(f.kind === "links" ? "metal" : f.kind === "count" ? "paper" : "tick", 0.5);
    this.dock.boxes[id].value = this.desk.text(id);
    this.dock.sync();
  }
  dropPlumb() {
    if (!this.setting) return;
    this.desk.plumb = !this.desk.plumb;
    this.audio.sfx(this.desk.plumb ? "lock" : "tick");
    const b = this.dock.plumb;
    b.textContent = this.t(this.desk.plumb ? "plumbUp" : "plumb");
    b.setAttribute("aria-label", b.textContent);
    if (this.desk.plumb) {
      const s = sails(this.act, this.desk.set)[0];
      this.$("polite").textContent = this.t("plumbSays", { n: ft(s.drop.y * 10) });
    }
    this.announce();
    this.dock.where();
  }
  chalk() {
    if (!this.setting) return;
    const n = sails(this.act, this.desk.set)[0].cut.length;
    this.desk.cut = (this.desk.cut + 1) % (n + 1);
    this.audio.sfx("paper", 0.5);
  }
  key(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (!this.setting) {
      if (this.mode === "play" && e.code === "Enter" && !e.repeat) this.tap();
      return;
    }
    const { desk } = this;
    const up = { ArrowUp: 1, ArrowDown: -1 }[e.code];
    const side = { ArrowRight: 1, ArrowLeft: -1 }[e.code];
    if (up) this.nudge(up, e.shiftKey);
    else if (side && canLean(this.act)) desk.leanBy(side * 5);
    else if (side) this.nudge(side, e.shiftKey);
    else if ((e.code === "Space" || e.code === "Enter") && !e.repeat) this.letGo();
    else return;
    e.preventDefault();
  }
  /** One press for the simulation: the cord, or go on. */
  tap() {
    this.input.press(IN.ACT);
    this.later(0.1, () => this.input.lift(IN.ACT));
  }

  listen() {
    const c = this.canvas;
    c.style.touchAction = "none";
    c.addEventListener("keydown", (e) => this.key(e));
    const at = (e) => {
      const r = c.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * this.view.W, y: ((e.clientY - r.top) / r.height) * this.view.H };
    };
    c.addEventListener("pointerdown", (e) => {
      if (this.mode !== "play") return;
      const p = at(e);
      if (this.world.phase === "run") {
        // In the air either half of the picture leans that way.
        this.air = stageOf(this.world.run) === "fly" ? (p.x < this.view.W / 2 ? IN.LEFT : IN.RIGHT) : IN.ACT;
        this.input.press(this.air);
        return;
      }
      const g = this.pick(p);
      if (!g) return;
      this.select(g.f);
      this.drag = { g, x: p.x, y: p.y, v: this.desk.set[g.f], lean: this.desk.set.lean, u: this.stage.v.u };
      c.setPointerCapture?.(e.pointerId);
    });
    c.addEventListener("pointermove", (e) => {
      if (this.drag && this.setting) this.haul(at(e));
    });
    const drop = () => {
      if (this.air) this.input.lift(this.air);
      this.air = 0;
      this.drag = null;
    };
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) c.addEventListener(n, drop);
  }
  pick(p) {
    let best = null;
    let least = 1;
    for (const g of this.stage.grips) {
      const d = Math.max(Math.abs(p.x - g.sx) / (g.w + 8), Math.abs(p.y - g.sy) / (g.h + 8));
      if (d < least) {
        least = d;
        best = g;
      }
    }
    return best;
  }
  haul(p) {
    const { drag: d, desk } = this;
    const { g } = d;
    const dy = d.y - p.y;
    const dx = p.x - d.x;
    let did;
    if (g.chain) did = desk.put(g.f, d.v + Math.round((dx - dy) / 7));
    else {
      const ftv = ((g.ax === "x" ? dx * (g.x < 0 ? -1 : 1) : dy) / d.u) * g.k * 10;
      did = Math.abs(g.ax === "x" ? dx : dy) > 5 || desk.moved[g.f] ? desk.put(g.f, Math.round((d.v + ftv) / 5) * 5) : false;
      if (g.lean) desk.set.lean = Math.max(-60, Math.min(60, Math.round(d.lean + (dx / d.u) * 10)));
    }
    if (did) this.audio.sfx(g.chain ? "metal" : "creak", 0.3);
    this.dock.sync();
  }

  letGo() {
    if (!this.setting) return;
    const { desk } = this;
    const act = this.act;
    const need = desk.missing();
    if (need) {
      const f = desk.field(need);
      this.audio.sfx("lock");
      this.select(need);
      this.say("ori", desk.bad[need] ? (desk.out[need] ? this.t("badRange", { what: this.fieldName(need), a: desk.limit(f, f.min), b: desk.limit(f, f.max) }) : this.t(f.kind === "ft" ? "badFt" : "badCount")) : f.kind === "links" && desk.fields.length < 2 ? this.t("needChain") : this.t("needSail", { what: this.fieldName(need) }));
      if (!this.coarse.matches) this.dock.boxes[need].focus({ preventScroll: true });
      return;
    }
    this.drag = null;
    const goal = { en: "", es: "" };
    const was = this.lang;
    for (const lang of ["en", "es"]) {
      this.lang = lang;
      goal[lang] = this.t(`goal-${act.key}`, act).split(/[.?] /)[0].replace(/[.?]$/, "");
    }
    this.lang = was;
    // Written down before anything can be seen, so leaving in mid-air changes nothing.
    remember(this.save, this.level.id, this.world.i, act, desk.setting());
    this.persist();
    this.canvas.focus({ preventScroll: true });
    this.dock.show(false);
    if (this.caption) this.caption.until = 0;
    const set = desk.setting();
    this.decide("go", goal, { type: "go", set, auto: this.settings.guide ? 1 : 0 }, { mechanic: isBuilt(act) ? "cut-sail" : "haul-chain", support: this.helped || undefined, detail: { act: act.key, set } });
  }
  giveHint() {
    if (!this.setting) return;
    const k = Math.min(this.hints, 1);
    this.hints++;
    this.helped = k ? "hint-step" : "hint-method";
    this.support(this.helped);
    this.say("ori", this.t(hintKeys(this.act)[k]));
    const next = this.t(this.hints === 1 ? "hintMore" : "hint");
    this.dock.hint.textContent = next;
    this.dock.hint.setAttribute("aria-label", next);
  }

  /* ---------- what happens ---------- */
  onEvent(e) {
    const a = this.audio;
    if (e.type === "stage") {
      const s = { fill: ["whoosh", 0.7], rise: ["creak", 0.8], bump: ["heavy", 0.8], hang: ["creak", 0.3], gift: ["pickup", 1], fold: ["paper", 1], move: ["whoosh", 0.8], hop: ["jump", 1], free: ["metal", 0.8], fly: ["whoosh", 1], land: ["whoosh", 0.6], up: ["whoosh", 1], fall: ["whoosh", 0.9], drip: ["splash", 1], flock: ["discover", 1], cheer: ["land", 0.5] }[e.name];
      if (s) a.sfx(...s);
      if (e.name === "bump") this.camera.kick(4);
      if (e.name === "flock") this.toastUntil = 0.001;
      if (e.name === "fly") this.canvas.focus({ preventScroll: true });
    } else if (e.type === "plume") {
      a.sfx("pickup", 1);
      this.save.objects.feathers = (this.save.objects.feathers || 0) + 1;
      this.$("polite").textContent = this.t("gotPlume", { n: e.n });
    } else if (e.type === "gull") {
      a.sfx("talk", 1);
      this.toast(this.t("gotGull"));
    } else if (e.type === "wash") {
      a.sfx("paper", 1);
      this.toast(this.t("gotWash"));
    } else if (e.type === "ready") {
      this.freshen();
      this.setAct(e.missed);
      // The line was about the old sail: it goes when that sail goes.
      if (e.missed) {
        if (this.caption) this.caption.until = 0;
        this.toast(this.t("fresh"));
      }
    }
  }

  /* ---------- drawing ---------- */
  backdrop() {}
  drawBackdrop() {}
  draw(ctx, w, t) {
    const o = this.look;
    const dt = Math.min(0.05, Math.max(0, t - (this.lastT || 0)));
    this.lastT = t;
    const title = this.mode === "title";
    const { view: v } = this;
    const lesson = Math.floor(this.levelIndex / 3);
    if (this.lit !== lesson) {
      this.lit = lesson;
      o.tones = tones(lesson / 4);
      o.warm = ["rgba(255,238,190,.5)", "rgba(255,244,210,.46)", "rgba(255,240,200,.46)", "rgba(255,222,160,.5)", "rgba(255,204,128,.55)"][lesson];
    }
    o.W = v.W;
    o.H = v.H;
    o.mode = v.mode;
    // Where the words lie over the stones, the quay stands higher.
    o.low = Math.max(0, (this.dock.low || 0) - 34);
    o.type = Math.max(17, 15.5 / v.scale);
    o.calm = this.reduced;
    o.plain = this.lowfx || this.plain;
    o.title = title;
    o.done = this.mode === "done";
    o.home = Math.min(16, 1 + this.save.completed.length);
    o.plumes = this.save.objects?.feathers || 0;
    o.frac = this.mode === "play" ? Math.min(1, this.acc / STEP) : 0;
    o.frozen = !!this.drag && !this.drag.g.chain;
    if (title) {
      this.dock.show(false);
      this.dock.fly("", false);
      const u = v.mode === "stack" ? Math.min(19, v.H / 34) : 19;
      return this.stage.title(ctx, t, o, v.W * (v.mode === "stack" ? 0.46 : 0.25), v.mode === "stack" ? v.H * 0.42 : v.H * 0.72, u);
    }
    // After a rewind or in a replay the world may have moved on without the desk.
    if (w.phase === "set" && this.desk.act !== this.act) {
      if (this.mode === "replay") this.desk.load(this.act);
      else this.setAct(true);
    }
    this.dock.show(w.phase === "set" && this.mode !== "done" && this.mode !== "replay");
    const name = this.mode === "play" ? stageOf(w.run) : "";
    const late = w.run && w.run.s > 50;
    // What went wrong can be read for as long as the picture waits.
    if (name === "sulk" && this.caption) this.caption.until = this.now + 1;
    this.dock.fly(name === "cord" ? (w.acts[w.i].key === "panels" ? "opened" : "furl") : late && ["sulk", "drip", "cheer"].includes(name) ? "goOn" : "", name === "fly");
    this.desk.step(dt, this.reduced);
    o.plumb = this.desk.plumb;
    this.stage.draw(ctx, w, this.desk, t, dt, o);
  }
}

define("ewl-borrowed-wind", BorrowedWind);
