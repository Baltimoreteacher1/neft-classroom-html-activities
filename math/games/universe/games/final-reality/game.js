// THE FINAL REALITY — the year review of Units 2 to 9.
//
// A giant clockwork orrery keeps the year, and each of its eight great wheels is stopped by
// one mathematical fault. The student puts a hand on the fault, gives a value and throws the
// lever; the wheel turns by exactly what that value makes. Nothing says right or wrong first.

import { action } from "../../runtime/controls.js";
import { el } from "../../runtime/chrome.js";
import { Hands } from "../../runtime/hands.js";
import * as panels from "../../runtime/panels.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { CATALOG } from "./catalog.js";
import { facts, form } from "./hints.js";
import { createWorld, LEVELS } from "./levels.js";
import { machineOf, pulled, starting } from "./machines.js";
import { dials, judge, KINDS, num, rows } from "./math.js";
import { place, wheelOf } from "./place.js";
import { drawScene, Stage } from "./render.js";
import { free, left, rules, task, whole } from "./rules.js";
import { STRINGS } from "./strings.js";
import { CSS, Tray } from "./tray.js";

/** One note for each wheel: together they are the machine's chord, low to high. */
const NOTES = [48, 55, 60, 64, 67, 72, 76, 79];
const VOICE = ["marimba", "vibes", "glass", "marimba", "harp", "musicbox", "vibes", "harp"];
/** What the machine sounds like while it runs, and when it is stuck. */
const SOUND = { 2: ["wood", "wood"], 3: ["metal", "creak"], 4: ["pour", "splash"], 5: ["glass", "wood"], 6: ["whoosh", "wood"], 7: ["paper", "metal"], 8: ["creak", "heavy"], 9: ["whoosh", "metal"] };
const KEYS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const mech = (id, act, relationship, stateChange, visible) => ({ id, action: act, relationship, stateChange, visible, evidence: "accuracy decision with the value; a tag when a known misconception was played out" });

class TheFinalReality extends UniverseGame {
  static def = {
    id: "final-reality",
    title: { en: "The Final Reality", es: "La Realidad Final" },
    tagline: {
      en: "The great machine that keeps the year has stopped. Fix its eight wheels, one idea from each unit, and set it all turning.",
      es: "La gran máquina que lleva el año se paró. Arregla sus ocho ruedas, una idea de cada unidad, y ponla a girar.",
    },
    bed: "final",
    lessons: [],
    uses: {},
    concepts: [],
    levels: CATALOG,
    mechanics: [
      mech("level-towers", "set the beam, or build the last tower", "mean = total shared equally", "blocks above the beam move to the gaps below it", "all towers level, blocks left over, or gaps"),
      mech("mesh-gears", "choose how many teeth a gear has", "equivalent ratios multiply both numbers by the same amount", "the gear comes down on its fixed post", "teeth mesh, do not reach, or ride up"),
      mech("fill-tank", "fill the jug, or set the ring", "part = percent of the whole", "all the water runs into the tank", "water at, above or below the ring"),
      mech("volume", "set a box's height", "volume = length x width x height", "the cubes fill the box layer by layer", "a full box, empty layers, or layers left out"),
      mech("triangle-area", "set a triangle's height", "area = half of base x height", "square panes fill the frame from below", "a full sail, an empty tip, or panes left over"),
      mech("equivalent-expressions", "load rods of length x and unit beads", "expressions are equivalent when equal for every x", "x grows from 1 to 5", "train ends stay together or drift apart"),
      mech("fold-plate", "place a star where another will land", "a reflection across an axis changes one sign", "the plate folds", "stars meet or miss by a measured gap"),
      mech("measure-chain", "choose a number of links", "distance across zero = sum of the absolute values", "the chain runs out from one star", "it reaches, falls short or passes"),
      mech("solve-equation", "fill every jar with the same x", "a balance holds when both sides are equal", "the beam is let go", "it rests level or tips by the difference"),
      mech("link-rule", "set how a rail climbs and where it starts", "y = mx + b for every row", "a trolley runs the rail past the table's points", "points met, or gaps to the rail"),
    ],
  };
  static strings = STRINGS;

  constructor() {
    super();
    this.rules = rules;
    this.stage = new Stage();
    this.draft = [];
    this.dial = 0;
    this.hallSel = 0;
    this.hints = 0;
    this.bumps = 0;
    this.touched = false;
    this.note = "";
    this.told = {};
    this.list = [];
    this.spots = [];
    this.off = { x: 0, y: 0 };
    this.lever = { id: "lever", x: 0, y: 0, w: 60, h: 90, drag: false };
    this.wheelSpots = LEVELS[0].slots.map((_, i) => ({ id: `w${i}`, x: 0, y: 0, w: 0, h: 0, drag: false }));
    this.view_ = { stage: this.stage, names: [], labels: {}, draft: this.draft, live: true, j: null, sel: 0, keys: false, grab: -1, lastTask: null, gaze: { x: 0, y: 0 }, title: true, calm: false };
    const css = new CSSStyleSheet();
    css.replaceSync(CSS);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, css];
    this.tray = new Tray(this);
    this.canvas.addEventListener("keydown", (e) => this.keyed(e));
    this.relayout();
  }
  connectedCallback() {
    super.connectedCallback();
    this.hands = new Hands(this, {
      targets: (w) => this.targets(w),
      grab: (id, p) => this.grab(id, p),
      move: (id, p) => this.pull(id, p),
      drop: () => {
        this.view_.grab = -1;
      },
      tap: (id) => this.tapped(id),
      gesture: (w) => this.gesture(w),
    });
  }
  disconnectedCallback() {
    this.hands?.dispose();
    super.disconnectedCallback();
  }

  // ---------- the shell, for a game without a hero to steer ----------
  relayout() {
    super.relayout();
    const v = this.view;
    v.sceneW = v.mode === "side" ? Math.min(v.W, (window.innerWidth - 264 - v.x) / v.scale) : 0;
    this.$("touch").hidden = true;
    if (this.subject) this.camera.setBounds(0, 0, v.W, v.H);
    if (this.tray && this.mode === "play") this.tray.refresh();
  }
  bounds() {
    return { x: 0, y: 0, w: this.view.W, h: this.view.H };
  }
  focus(w) {
    return { at: w.at, sel: this.hallSel, dial: this.dial, bumps: this.bumps, set: this.draft.join() };
  }
  aim() {
    return { x: this.camera.viewW / 2, y: this.camera.viewH * 0.56, face: 0 };
  }
  titleShot(_w, wide) {
    const { W, H } = this.view;
    return wide ? { x: 0, y: 0, zoom: 1.04, fx: 0, fy: 0 } : { x: W / 2, y: H * 0.5, zoom: 1, fx: 0.5, fy: 0.5 };
  }
  progress(w) {
    return [4 - left(w), 4];
  }
  interactable() {
    return null;
  }
  nextStop() {
    return null;
  }

  // ---------- worlds and fresh numbers ----------
  runOf(index) {
    const n = this.save.objects?.runs?.[LEVELS[index].id] | 0;
    return n && (this.seed % 9973) + n;
  }
  renew(index) {
    const runs = ((this.save.objects ||= {}).runs ||= {});
    const { id } = LEVELS[index];
    runs[id] = (runs[id] | 0) + 1;
  }
  newNumbers() {
    this.renew(this.levelIndex);
    this.save.checkpoint = null;
    this.startLevel(this.levelIndex);
  }
  createWorld(index, seed) {
    return createWorld(index, seed, this.runOf(index));
  }
  previewLevel(index) {
    // A place kept by the earlier game of this name does not fit this machine.
    const c = this.save.checkpoint;
    if (c && !JSON.stringify(c.snapshot ?? "").includes("tasks")) this.save.checkpoint = null;
    super.previewLevel(index);
    this.stage.reset();
    this.reset();
  }
  /** The dials as this moment of the world has them. */
  reset() {
    const w = this.world;
    const k = task(w);
    this.draft.length = 0;
    if (k) this.draft.push(...(w.v || starting(k)));
    this.dial = 0;
    this.hallSel = Math.max(0, w.done.indexOf(0));
    this.touched = false;
    this.note = "";
    this.hints = 0;
    this.see();
  }
  /** Hand the picture everything it needs that is not in the world. */
  see() {
    const w = this.world;
    const k = task(w);
    const v = this.view_;
    v.sel = this.hallSel;
    if (!k) return;
    v.lastTask = k;
    v.live = w.phase === "set" || (w.phase === "miss" && this.touched);
    v.j = w.v ? judge(k, w.v) : null;
    v.labels = machineOf(k).labels(k, (key, vars) => this.t(key, vars));
  }

  onLevelStart(index, resumed) {
    this.reset();
    this.audio.layers(this.world.done.filter(Boolean).length + (whole(this.world) ? 1 : 0), 5);
    if (resumed) this.say("wren", this.t("helloAgain"), "curious");
    else if (index < 2) this.say("wren", this.t("hello"), "curious");
    else this.hush();
    this.tray.refresh(true);
  }
  onRewind() {
    this.reset();
    this.stage.z = this.world.at >= 0 ? 1 : 0;
    this.keep();
    this.tray.refresh(true);
  }

  // ---------- title and end cards ----------
  openVeil(node, cls = "") {
    if (this.tray) this.tray.node.hidden = cls === "title" || this.mode === "done" || this.mode === "title";
    if (cls === "title") node.querySelector('[role="group"]')?.replaceWith(this.levelPicker());
    if (this.mode === "done") node.querySelector(".row")?.append(action(this.t("newNumbers"), () => this.newNumbers()));
    super.openVeil(node, cls);
  }
  levelPicker() {
    const go = (i) => {
      this.levelIndex = i;
      this.previewLevel(i);
      panels.openTitle(this);
    };
    return el(
      "div.row.center.levels",
      { role: "group", "aria-label": this.t("mapTitle") },
      this.def.levels.map((lv, i) =>
        el("button", { type: "button", "aria-pressed": String(i === this.levelIndex), on: { click: () => go(i) } }, `${this.save.completed.includes(lv.id) ? "✓ " : ""}${i + 1}. ${this.tx(lv.title)}`),
      ),
    );
  }
  startLevel(index, checkpoint = null) {
    // A finished level deals other numbers the next time.
    const seen = ((this.save.objects ||= {}).seen ||= {});
    const { id } = LEVELS[index];
    if (!checkpoint && seen[id]) {
      this.renew(index);
      seen[id] = 0;
    }
    super.startLevel(index, checkpoint);
  }

  // ---------- actions ----------
  drainNow() {
    this.subject.drain(this.events);
    for (let i = 0; i < this.events.length; i++) this.handle(this.events[i]);
    this.events.length = 0;
  }
  /** Something done that is not a decision: it rewinds and replays, and is not listed. */
  act(en, es, a) {
    if (this.mode !== "play") return;
    this.timeline.mark("travel", { en, es }, a);
    this.timeline.resolve({ ok: true, key: "" });
    this.drainNow();
    this.keep();
  }
  keep() {
    if (this.mode !== "play" || this.world.over) return;
    this.save.checkpoint = { level: this.levelIndex, id: `w${this.world.at}`, snapshot: this.subject.snapshot() };
    this.persist();
  }
  open(i) {
    this.act("Opened a wheel", "Abrió una rueda", { type: "open", i });
  }
  leave() {
    this.act("Stepped back", "Se alejó", { type: "leave" });
  }
  commit() {
    const w = this.world;
    const k = task(w);
    if (this.mode !== "play" || !k || !free(w)) return;
    const v = [...this.draft];
    const { lesson, mechanic } = KINDS[k.kind];
    const all = v.map(num).join(", ");
    this.note = "";
    this.decide("commit", { en: `Lever at ${all}`, es: `Palanca con ${all}` }, { type: "commit", v }, { mechanic, lesson, support: this.hints ? "hint" : w.misses[w.at] ? "retry" : undefined });
    this.keep();
  }
  /** Turn dial i to n. Touching a dial after a miss brings the machine back at once. */
  set(i, n) {
    const w = this.world;
    if (!free(w) || this.draft[i] === n) return;
    this.draft[i] = n;
    this.dial = i;
    this.moved();
  }
  moved() {
    this.audio.sfx("tick", 0.6);
    if (!this.touched) {
      this.touched = true;
      this.see();
    }
    this.tray.sync();
  }
  nudge(i, way) {
    const w = this.world;
    if (!free(w)) return;
    const d = dials(task(w))[i];
    const n = this.draft[i] + way * d.step;
    this.dial = i;
    if (n < d.lo || n > d.hi) {
      this.bumps++;
      this.audio.sfx("wood", 0.3);
    } else this.set(i, n);
  }

  // ---------- the keyboard, on the picture ----------
  keyed(e) {
    if (this.mode !== "play" || e.ctrlKey || e.metaKey || e.altKey) return;
    const w = this.world;
    const dir = KEYS[e.key];
    this.view_.keys = true;
    if (w.phase === "hall") {
      if (dir) {
        const step = dir[0] + dir[1] > 0 ? 1 : 3;
        do this.hallSel = (this.hallSel + step) % 4;
        while (w.done[this.hallSel]);
        this.bumps++;
        this.view_.sel = this.hallSel;
        this.audio.sfx("tick");
      } else if (e.key === "Enter") this.open(this.hallSel);
      else return;
      e.preventDefault();
      return;
    }
    if (w.at < 0) return;
    if (e.key === "Enter") {
      e.preventDefault();
      if (w.phase === "won") this.leave();
      else this.commit();
    }
    if (!dir || !free(w)) return;
    e.preventDefault();
    const k = task(w);
    if (dials(k).length === 1) this.nudge(0, dir[0] + dir[1]);
    else if (k.kind === "fold") this.nudge(dir[0] ? 0 : 1, dir[0] + dir[1]);
    else {
      // Trains load sideways and the rail moves up and down: the other pair of arrows picks the knob.
      const along = k.kind === "rule" ? dir[1] : dir[0];
      if (along) this.nudge(this.dial, along);
      else {
        this.dial = 1 - this.dial;
        this.bumps++;
        this.tray.fields[this.dial] && this.audio.sfx("tick", 0.4);
      }
    }
  }

  // ---------- the finger and the mouse ----------
  targets(w) {
    const out = this.list;
    out.length = 0;
    const l = place(this.view);
    if (w.phase === "hall")
      for (let i = 0; i < 4; i++) {
        if (w.done[i]) continue;
        const h = l.wheels[wheelOf(w, i)];
        const s = this.wheelSpots[i];
        s.x = h.x - h.r;
        s.y = h.y - h.r;
        s.w = s.h = h.r * 2;
        out.push(s);
      }
    else if (free(w)) {
      this.lever.x = l.lever.x - 30;
      this.lever.y = l.lever.y - 92;
      out.push(this.lever);
      const k = task(w);
      this.knobs(k, l).forEach((s) => out.push(s));
    }
    return out;
  }
  /** The knobs in scene units, for the finger; the machine itself says where they are. */
  knobs(k, l) {
    const n = k.kind === "fold" ? 1 : dials(k).length;
    this.raw ||= [];
    machineOf(k).spots(k, this.draft, this.raw);
    this.spots.length = n;
    for (let i = 0; i < n; i++) {
      const r = this.raw[i];
      const s = (this.spots[i] ||= { id: `k${i}`, x: 0, y: 0, w: 0, h: 0, drag: true });
      s.x = l.ox + r.x * l.k;
      s.y = l.oy + r.y * l.k;
      s.w = r.w * l.k;
      s.h = r.h * l.k;
    }
    return this.spots;
  }
  grab(id, p) {
    const i = Number(id.slice(1));
    const s = this.spots[i];
    this.off.x = s.x + s.w / 2 - p.x;
    this.off.y = s.y + s.h / 2 - p.y;
    this.view_.grab = i;
    this.view_.keys = false;
    this.dial = i;
    this.audio.sfx("pickup", 0.5);
  }
  pull(id, p) {
    const w = this.world;
    if (!free(w)) return;
    const l = place(this.view);
    const i = Number(id.slice(1));
    const v = pulled(task(w), this.draft, i, (p.x + this.off.x - l.ox) / l.k, (p.y + this.off.y - l.oy) / l.k);
    if (v.every((n, q) => n === this.draft[q])) return;
    for (let q = 0; q < v.length; q++) this.draft[q] = v[q];
    this.moved();
  }
  tapped(id) {
    if (id === "lever") this.commit();
    else if (id[0] === "w") this.open(Number(id.slice(1)));
  }
  /** The coach shows a way to move, never a value: always the same short pull. */
  gesture(w) {
    const l = place(this.view);
    if (w.phase === "hall") {
      const h = l.wheels[wheelOf(w, w.done.indexOf(0))];
      return { x: h.x, y: h.y };
    }
    if (!free(w) || this.stage.z < 1) return null;
    if (this.touched) return { x: l.lever.x, y: l.lever.y - 62 };
    const k = task(w);
    const s = this.knobs(k, l)[0];
    const [x, y] = [s.x + s.w / 2, s.y + s.h / 2];
    const side = k.kind === "fold" || ["packs", "split", "mixed", "gear"].includes(k.kind);
    return { x, y, tx: x + (side ? 60 : 0), ty: y - (side && k.kind !== "fold" ? 0 : 60) + (k.kind === "gear" ? 40 : 0) };
  }

  /** The last wheel's words do not belong to the next one. */
  hush() {
    this.caption = null;
    this.$("caption").hidden = true;
  }

  // ---------- events ----------
  play(i, long = 0.6, level = 0.5, up = 0) {
    const a = this.audio;
    if (!a.ready() || a.vol.sfx <= 0 || a.muted) return;
    try {
      a.sound(a.pools.sfx, a.place({ x: 0.2 + i * 0.08 }), VOICE[i], NOTES[i] + up, a.ctx.currentTime + 0.01, long, level);
    } catch {
      /* a lost note is never a lost turn */
    }
  }
  onEvent(e) {
    const w = this.world;
    const a = this.audio;
    const t = this.show.t;
    switch (e.type) {
      case "open":
        this.reset();
        this.hush();
        a.sfx("whoosh", 0.7);
        this.tray.refresh(true);
        this.refreshHud();
        break;
      case "hall":
        this.reset();
        a.sfx("whoosh", 0.5);
        this.say("wren", left(w) < 4 ? this.t("more", { n: left(w) }) : this.t("hallHello"), "curious");
        this.tray.refresh(true);
        this.refreshHud();
        break;
      case "throw": {
        this.see();
        a.sfx("lock");
        a.sfx("metal", 0.6);
        const [go, stuck] = SOUND[KINDS[task(w).kind].unit];
        const { ok } = this.view_.j;
        this.cues.play(t, [[0.4, () => a.sfx(go)], [0.95, () => a.sfx(go, 0.6)], [1.4, () => a.sfx(ok ? "power" : stuck)]]);
        this.tray.refresh();
        this.refreshHud();
        break;
      }
      case "outcome": {
        this.touched = false;
        this.see();
        this.keep();
        const l = place(this.view);
        if (e.ok) {
          a.layers(w.done.filter(Boolean).length + (whole(w) ? 1 : 0), 5);
          const i = wheelOf(w, w.at);
          this.cues.play(t, [[0.05, () => this.play(i, 1.2)], [0.35, () => this.play(i, 0.9, 0.4, 7)], [0.65, () => this.play(i, 1.8, 0.5, 12)]]);
          this.fx.burst("confetti", l.ox + 530 * l.k, l.oy + 80 * l.k, { count: 34, speed: 260 });
        } else this.fx.burst("spark", l.ox + 535 * l.k, l.oy + 82 * l.k, { count: 16, speed: 200, color: "#f0b54d" });
        this.tray.refresh(true);
        this.refreshHud();
        break;
      }
      case "finale":
        this.see();
        this.finale(t);
        this.tray.refresh(true);
        this.refreshHud();
        break;
      case "complete":
        ((this.save.objects ||= {}).seen ||= {})[this.level.id] = 1;
        this.persist();
    }
  }
  /** Wheel after wheel joins in, the tune climbs, night falls and lifts, and all eight chime. */
  finale(t) {
    const w = this.world;
    const all = whole(w);
    const cues = [];
    const at = (sec, fn) => cues.push([sec, () => this.world.phase === "finale" && fn()]);
    this.say("wren", this.t("lastOne"), "celebrate");
    const n = all ? 8 : 4;
    for (let i = 0; i < n; i++) at(0.5 + i * 0.45, () => this.play(i, 1.2, 0.5));
    const chord = (sec, up, level = 0.45) => at(sec, () => [0, 2, 4, 6, 7].forEach((i) => this.play(i, 2.6, level, up)));
    if (all) {
      const tune = [2, 4, 5, 7, 6, 5, 4, 5, 2, 4, 5, 7, 5, 6, 7, 7];
      tune.forEach((i, q) => at(5 + q * 0.42, () => this.play(i, 0.8, 0.42)));
      chord(8.4, 0, 0.3);
      chord(12, 5, 0.35);
      chord(14.2, 7, 0.4);
      tune.slice(8).forEach((i, q) => at(12.6 + q * 0.3, () => this.play(i, 0.7, 0.4, 12)));
      chord(16.2, 0, 0.6);
      at(16.2, () => {
        this.audio.sfx("discover");
        const { W, H } = this.view;
        for (const x of [0.2, 0.5, 0.8]) this.fx.burst("confetti", W * x, H * 0.3, { count: 40, speed: 320 });
      });
    } else {
      chord(3, 0, 0.45);
      chord(5, 0, 0.5);
      at(3, () => this.fx.burst("confetti", this.view.W / 2, this.view.H * 0.35, { count: 40, speed: 300 }));
    }
    this.cues.play(t, cues);
  }

  // ---------- words ----------
  objective(w) {
    const k = task(w);
    if (w.phase === "hall") return this.t("objHall");
    if (w.phase === "finale") return this.t(whole(w) ? "objWhole" : "objHalf");
    if (w.phase === "won") return this.t("objWon");
    return this.t(`ask_${form(k)}`, facts(k));
  }
  describe(w) {
    const k = task(w);
    const out = [this.objective(w)];
    if (!k) {
      const name = (on) => w.done.map((d, i) => (!!d === on ? this.t(`wheel${wheelOf(w, i)}`) : "")).filter(Boolean).join(", ") || this.t("sNone");
      out.push(this.t("sHall", { on: name(true), off: name(false) }));
      return out.join(" ");
    }
    const f = facts(k);
    switch (k.kind) {
      case "gear":
        out.push(this.t(k.know ? "s_gearGold" : "s_gear", f));
        break;
      case "mark":
        out.push(this.t("s_fill", f));
        break;
      case "mixed":
        out.push(this.t("s_mixed", { list: k.parts.map(([a, b]) => (a ? `${a}x` : b)).join(" + ") }));
        break;
      case "chain":
        out.push(this.t("s_chain", { x: num(k.x1), y: num(k.y), x2: num(k.x2) }));
        break;
      case "rule":
        out.push(this.t("s_rule", { list: rows(k).map(([x, y]) => `x ${x}, y ${y}`).join("; ") }));
        break;
      default:
        out.push(this.t(`s_${k.kind}`, { ...f, list: k.h?.join(", ") }));
    }
    out.push(this.t("sNow", { list: dials(k).map((d, i) => `${this.t(`d_${d.id}`)} ${num(this.draft[i] ?? d.start)}`).join(", ") }));
    return out.join(" ");
  }

  // ---------- drawing ----------
  drawBackdrop() {}
  draw(ctx, w, t) {
    const v = this.view_;
    if (v.lang !== this.lang) {
      v.lang = this.lang;
      v.names = Array.from({ length: 8 }, (_, i) => this.t(`wheel${i}`));
      this.see();
      this.tray.refresh();
    }
    const l = place(this.view);
    v.title = this.mode === "title";
    v.calm = this.reduced;
    if (w.at >= 0 && free(w)) {
      const s = this.knobs(task(w), l)[Math.max(0, v.grab)] || this.spots[0];
      v.gaze.x = s.x + s.w / 2;
      v.gaze.y = s.y + s.h / 2;
    }
    drawScene(ctx, w, t, l, v);
  }
}

define("ewl-final-reality", TheFinalReality);
