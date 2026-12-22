// THE FINAL REALITY — the year's last machine room.
//
// The Unraveling Engine holds five shield rings. Each ring is a machine the student sets by
// hand and lets go: a housing that must hold a volume (5-5), a pipe that must equal
// another for every x (6-14), a shuttle that must match a unit rate (3-8), a barrier of two
// inequalities (8-7) and a balance lock (8-3). A miss fails the way the mathematics fails
// and deals that ring new numbers.

import { define, UniverseGame } from "../../runtime/shell.js";
import { createWorld, LEVELS } from "./levels.js";
import { lineK, lineX, MACHINES } from "./machines.js";
import { draw, drawTitle, isShort, layout } from "./render.js";
import { current, eqText, num, onStage, rules, targetText } from "./rules.js";
import { STRINGS } from "./strings.js";

/** The barrier's rule is said in words; showing it on the line is the student's work. */
const WORDS = { "<": "lessThan", "≤": "atMost", ">": "moreThan", "≥": "atLeast" };
const RANGE = { h: [0, 9, 0.5], a: [0, 30, 1], b: [0, 99, 1], r: [0, 20, 0.5], T: [0, 40, 1], k: [0, 60, 1], x: [0, 40, 1] };
const NAMES = { h: "aH", a: "aA", b: "aB", r: "aR", T: "aT", k: "aK", x: "aX", tool: "aTool", L: "aL", B: "aBoth", R: "aRight" };
const TOOLS = { take: "sub", put: "add", split: "div" };
const HINTS = { structure: "hStructure", power: "hPower", transport: "hTransport", barrier: "hBarrier", shutdown: "hShutdown" };

const CSS = `
.frame .touch{display:none!important}
.frame canvas#stage{touch-action:none;user-select:none;-webkit-user-select:none}
.frame[data-view=wide] .caption{justify-self:center;max-width:64cqw;margin-bottom:0;padding:8px 14px}
.frame[data-view=side] .hud>.caption#caption{bottom:4px;font-size:14px;padding:4px 10px}
.frame[data-view=stack] .hud>.caption#caption{font-size:16px;margin:4px 8px;padding:6px 10px}
.frame[data-view=stack] .objective small{font-size:13px}
.frame[data-view=stack] .hud{grid-template-columns:minmax(0,1fr) auto}
.frame[data-view=stack] .objective{min-width:0}
.frame[data-short="1"] .objective{max-width:37cqw;font-size:13px;line-height:1.25;padding:5px 8px}
.frame[data-short="1"] .tools{grid-area:2/1/3/2;justify-self:start;align-self:start}
.frame[data-short="1"] .tools button span{display:none}
.frame[data-short="1"] .hud>.caption#caption{grid-area:3/1/4/2;justify-self:start;max-width:38cqw;font-size:13px;line-height:1.25;padding:5px 8px;gap:6px}
`;

class FinalReality extends UniverseGame {
  static def = {
    id: "final-reality",
    title: { en: "THE FINAL REALITY", es: "LA REALIDAD FINAL" },
    tagline: {
      en: "The Unraveling Engine is tearing the world apart. Five rings, five machines, all mathematics you know.",
      es: "El Motor del Desenredo está rompiendo el mundo. Cinco anillos, cinco máquinas, matemática que ya conoces.",
    },
    bed: "final",
    floor: "wood",
    lessons: [],
    uses: {},
    concepts: [],
    levels: [
      {
        id: "the-unraveling",
        lesson: "review",
        standard: "6.AT.8",
        title: { en: "The Unraveling", es: "El Desenredo" },
        discovery: {
          en: "Volume, equivalent expressions, unit rates, inequalities and equations: the same ideas, working together as one machine.",
          es: "Volumen, expresiones equivalentes, tasas unitarias, desigualdades y ecuaciones: las mismas ideas trabajando juntas como una sola máquina.",
        },
      },
      {
        id: "encore",
        lesson: "review",
        standard: "6.AT.8",
        title: { en: "Encore", es: "Otra vez" },
        discovery: {
          en: "New numbers, same structure. Recognizing the structure is what makes mathematics portable.",
          es: "Números nuevos, la misma estructura. Reconocer la estructura es lo que hace que las matemáticas sirvan en todas partes.",
        },
      },
    ],
    mechanics: [
      { id: "volume", action: "lift the housing's lid", relationship: "V = l · w · h", stateChange: "the energy fills, overflows or leaves air", visible: "ring 1 falls at the exact volume", evidence: "accuracy decision; tag geom-volume-added-dimensions" },
      { id: "equivalent-expressions", action: "turn a pipe's two wheels", relationship: "equivalent to k(x + c) for every x", stateChange: "two test values agree or differ", visible: "ring 2 falls", evidence: "accuracy decision; tag algebra-distributive-partial" },
      { id: "unit-rate", action: "set a shuttle's speed and gate minute", relationship: "rate = distance ÷ time", stateChange: "the shuttle docks, overshoots or falls short", visible: "ring 3 falls", evidence: "accuracy decision; tags ratio-inverted and rate-not-per-one" },
      { id: "compound-inequality", action: "place two beams on a number line", relationship: "a code passes only if it satisfies both inequalities", stateChange: "the waiting codes are sorted", visible: "ring 4 falls", evidence: "accuracy decision; boundary and direction tags" },
      { id: "solve-equation", action: "move weights on a balance and say what a crate holds", relationship: "the same operation on both sides keeps the equation true", stateChange: "the scale stays level or tips", visible: "ring 5 falls and the Engine goes still", evidence: "a decision per move; tag equation-not-inverse-operation" },
    ],
  };

  static strings = STRINGS;

  constructor() {
    super();
    this.rules = rules;
    this.asked = {};
    this.sel = "go";
    this.typed = "";
    this.typedAt = 0;
    this.drag = null;
    this.held = null;
    this.hints = 0;
    this.since = 9;
    this.lastT = 0;
    this.on = { L: null, list: [] };
    const css = new CSSStyleSheet();
    css.replaceSync(CSS);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, css];
    this.listen();
  }

  /* ---------- worlds and numbers ---------- */
  deals(level) {
    return LEVELS[level].stages.map((_, i) => this.save.objects?.deals?.[`${LEVELS[level].id}/${i}`] || 0);
  }
  createWorld(index, seed) {
    const linked = new URLSearchParams(location.search).get("seed");
    return createWorld(index, seed, this.deals(index), linked ? seed : 0);
  }
  /** A ring that was missed once never asks the same numbers again, however it is reached. */
  freshen() {
    const deals = this.deals(this.levelIndex);
    deals.forEach((go, i) => {
      const s = this.world.stages[i];
      if (s.done || go <= s.go) return;
      this.timeline.mark("travel", { en: STRINGS.en.fresh, es: STRINGS.es.fresh }, { type: "redeal", stage: i, go });
      this.timeline.resolve({ ok: true, key: "" });
    });
    this.subject.drain(this.events);
    this.events.length = 0;
    this.load();
    // What was said about the old numbers goes with them.
    this.caption = null;
    this.$("caption").hidden = true;
    this.refreshHud();
  }
  /** Empty hands for a ring's new numbers: nothing starts near an answer. */
  load() {
    const s = onStage(this.world);
    const key = `${this.levelIndex}/${s.i}/${s.go}`;
    if (this.desk?.key === key) return;
    const line = s.line || [0, 16];
    this.desk = {
      key,
      h: 0,
      a: null,
      b: null,
      r: null,
      T: null,
      posts: [
        { k: line[0], dir: 0, dot: null },
        { k: line[1], dir: 0, dot: null },
      ],
      tool: "take",
      k: null,
      x: null,
    };
    this.hints = 0;
    this.drag = null;
    this.typed = "";
    this.sel = { structure: "h", power: "a", transport: "r", barrier: "p0", shutdown: "x" }[s.kind];
  }

  /* ---------- the shell's camera: a fixed view ---------- */
  bounds() {
    return { x: 0, y: 0, w: this.view.W, h: this.view.H };
  }
  relayout() {
    super.relayout();
    if (this.subject) this.camera.setBounds(0, 0, this.view.W, this.view.H);
    this.relayoutShort?.();
  }
  measureCover() {
    super.measureCover();
    this.camera.cover.r = this.camera.cover.b = 0;
  }
  focus() {
    const d = this.desk;
    if (!d) return { x: 0, y: 0, face: 0 };
    const v = this.sel[0] === "p" ? d.posts[this.sel[1]]?.k : d[this.sel];
    const at = this.ids().indexOf(this.sel);
    return { x: at * 1000 + (Number(v) || 0), y: 0, face: 0 };
  }
  aim() {
    return { x: this.view.W / 2, y: this.view.H * 0.56, face: 0 };
  }
  titleShot() {
    this.camera.setBounds(-2000, -2000, 5000, 5000);
    return { x: this.view.W / 2, y: this.view.H / 2, zoom: 1, fx: 0.5, fy: 0.5 };
  }
  relayoutShort() {
    this.$("frame").dataset.short = isShort(this.view) ? "1" : "0";
  }
  /** Status goes to screen readers and the goal's small line: a floating plate would cover signs. */
  toast(text) {
    this.$("polite").textContent = text;
  }
  refreshHud() {
    super.refreshHud();
    if (this.mode === "title" || !this.world) return;
    const s = onStage(this.world);
    const small = this.$("objective").querySelector("small");
    if (small && s.go && !this.world.done && !this.world.show)
      small.textContent = `${this.t("fresh")} ${this.t("levelOf", { n: this.levelIndex + 1, total: this.def.levels.length })}`;
  }
  progress(w) {
    return [w.stage, w.stages.length];
  }
  drawBackdrop() {}
  backdrop() {}

  onLevelStart() {
    this.camera.setBounds(0, 0, this.view.W, this.view.H);
    this.camera.zoom = this.camera.targetZoom = 1;
    this.desk = null;
    this.held = null;
    this.since = 9;
    this.freshen();
    this.snapCamera();
    this.say("ori", this.t(this.levelIndex ? "helloEncore" : "hello"), "focused");
  }
  onRewind() {
    this.desk = null;
    this.held = null;
    this.freshen();
  }

  /* ---------- words ---------- */
  objective(w) {
    if (w.done && !w.show) return this.t("objDone");
    const s = w.show ? w.show.was : current(w) || onStage(w);
    if (s.kind === "structure") return this.t("objStructure", { v: num(s.volume) });
    if (s.kind === "power") return this.t("objPower", { expr: targetText(s) });
    if (s.kind === "transport") return this.t("objTransport", { far: num(s.far) });
    if (s.kind === "barrier") {
      const [a, b] = s.want.map((r) => this.t(WORDS[r.sym], { k: num(r.k) }));
      return this.t("objBarrier", { a, b });
    }
    const moved = s.rhs !== `${s.c}`;
    return this.t(moved ? "objMoved" : "objShutdown", { eq: eqText(s).replaceAll("-", "−") });
  }
  partName(id) {
    if (id === "go") return this.t({ structure: "charge", power: "flow", transport: "launch", barrier: "raise", shutdown: "unlock" }[onStage(this.world).kind]);
    if (id === "hint") return this.t("hint");
    if (NAMES[id]) return this.t(NAMES[id]);
    return this.t(`a${{ p: "P", d: "D", w: "W" }[id[0]]}`, { n: Number(id[1]) + 1 });
  }
  partValue(id) {
    const d = this.desk;
    if (id[0] === "p") return num(d.posts[id[1]].k);
    if (id[0] === "w") {
      const dir = d.posts[id[1]].dir;
      return this.t(dir ? (dir > 0 ? "right" : "left") : "open");
    }
    if (id[0] === "d") {
      const dot = d.posts[id[1]].dot;
      return this.t(dot === null ? "open" : dot ? "filled" : "hollow");
    }
    if (id === "tool") return this.t(d.tool);
    if (id in RANGE) return d[id] === null ? this.t("open") : num(d[id]);
    return "";
  }
  describe(w) {
    if (!this.desk) return this.tx(this.def.title);
    const out = [this.tx(this.level.title), this.objective(w), `${w.stage} / ${w.stages.length}`];
    if (!w.done)
      out.push(this.t("dSelected", { name: this.partName(this.sel), value: this.partValue(this.sel) }), this.t("dKeys"));
    return out.join(" ");
  }

  /* ---------- the student's hands ---------- */
  get setting() {
    return this.mode === "play" && !this.world.show && !this.world.done;
  }
  /** Every part that can be chosen, in reading order. A post's dot is the post's Enter. */
  ids() {
    const s = onStage(this.world);
    return MACHINES[s.kind].controls(s, this.desk).map((c) => c.id);
  }
  choose(id) {
    if (this.sel === id) return;
    this.sel = id;
    this.typed = "";
    this.spoken();
  }
  spoken() {
    this.announce();
    this.$("polite").textContent = this.t("dSelected", { name: this.partName(this.sel), value: this.partValue(this.sel) });
  }
  set(id, value) {
    const d = this.desk;
    if (id[0] === "p") {
      const s = onStage(this.world);
      const k = Math.max(s.line[0], Math.min(s.line[1], Math.round(value)));
      if (k === d.posts[id[1]].k) return;
      d.posts[id[1]].k = k;
    } else {
      const [lo, hi, step] = RANGE[id];
      const v = Math.max(lo, Math.min(hi, Math.round(value / step) * step));
      if (v === d[id]) return;
      d[id] = v;
    }
    this.audio.sfx("tick", 0.5);
    this.spoken();
  }
  nudge(id, by) {
    this.typed = "";
    if (id[0] === "p") return this.set(id, this.desk.posts[id[1]].k + by);
    if (id in RANGE) return this.set(id, (this.desk[id] ?? 0) + by * RANGE[id][2]);
    if (id !== "go" && id !== "hint" && !"LBR".includes(id)) this.press(id);
  }
  press(id) {
    if (!this.setting) return;
    const d = this.desk;
    if (id === "go") return this.commit();
    if (id === "hint") return this.hint();
    if (id === "tool") {
      const names = Object.keys(TOOLS);
      d.tool = names[(names.indexOf(d.tool) + 1) % names.length];
    } else if (id[0] === "w") d.posts[id[1]].dir = d.posts[id[1]].dir > 0 ? -1 : 1;
    else if (id[0] === "d") d.posts[id[1]].dot = d.posts[id[1]].dot === 0 ? 1 : 0;
    else if ("LBR".includes(id)) return this.move({ L: "left", B: "both", R: "right" }[id]);
    this.audio.sfx("lock", 0.6);
    this.spoken();
  }
  refuse(key) {
    this.audio.sfx("lock");
    this.say("ori", this.t(key), "thinking");
  }
  release(label, action, mechanic) {
    this.held = null;
    this.drag = null;
    this.typed = "";
    this.decide("go", label, action, { mechanic, support: this.hints ? `hint-${this.hints > 1 ? "step" : "method"}` : undefined, detail: action });
    // Written down before anything can be seen, so leaving in mid-air changes nothing.
    const deals = (this.save.objects.deals ||= {});
    for (const s of this.world.stages) if (s.go) deals[`${this.level.id}/${s.i}`] = Math.max(s.go, deals[`${this.level.id}/${s.i}`] || 0);
    this.persist();
  }
  commit() {
    const s = current(this.world);
    const d = this.desk;
    const stage = s.i;
    const both = (en, es) => ({ en, es });
    if (s.kind === "structure") {
      if (!d.h) return this.refuse("needValue");
      this.release(both(`Height ${d.h}`, `Altura ${d.h}`), { type: "structure", stage, h: d.h }, "volume");
    } else if (s.kind === "power") {
      if (!d.a || d.b === null) return this.refuse("needValue");
      this.release(both(`Pipe ${d.a}x + ${d.b}`, `Tubo ${d.a}x + ${d.b}`), { type: "power", stage, a: d.a, b: d.b }, "equivalent-expressions");
    } else if (s.kind === "transport") {
      if (!d.r || !d.T) return this.refuse("needValue");
      this.release(both(`Speed ${d.r}, minute ${d.T}`, `Velocidad ${d.r}, minuto ${d.T}`), { type: "transport", stage, r: d.r, T: d.T }, "unit-rate");
    } else if (s.kind === "barrier") {
      if (d.posts.some((p) => !p.dir || p.dot === null)) return this.refuse("needValue");
      const list = d.posts.map((p) => ({ sym: p.dir > 0 ? (p.dot ? "≥" : ">") : p.dot ? "≤" : "<", k: p.k }));
      const text = list.map((r) => `x ${r.sym} ${num(r.k)}`).join(", ");
      this.release(both(`Beams ${text}`, `Rayos ${text}`), { type: "barrier", stage, rules: list }, "compound-inequality");
    } else {
      if (d.x === null) return this.refuse("needValue");
      this.release(both(`Crate holds ${d.x}`, `La caja guarda ${d.x}`), { type: "open", stage, x: d.x }, "solve-equation");
    }
  }
  move(side) {
    const s = current(this.world);
    const d = this.desk;
    if (!d.k) return this.refuse("needValue");
    const op = TOOLS[d.tool];
    const sym = { sub: "−", add: "+", div: "÷" }[op];
    const where = { left: ["left pan", "platillo izquierdo"], both: ["both pans", "los dos platillos"], right: ["right pan", "platillo derecho"] }[side];
    this.release({ en: `${sym} ${d.k} on ${where[0]}`, es: `${sym} ${d.k} en ${where[1]}` }, { type: "move", stage: s.i, op, k: d.k, side }, "solve-equation");
    if (this.world.show) this.audio.sfx("metal", 0.7);
    this.refreshHud();
  }
  hint() {
    const s = current(this.world);
    const step = Math.min(this.hints, 1) + 1;
    this.hints++;
    this.support(step > 1 ? "hint-step" : "hint-method");
    this.say("ori", this.t(`${HINTS[s.kind]}${step}`), "focused");
  }

  key(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || !this.setting) return;
    const ids = this.ids();
    const at = ids.indexOf(this.sel);
    const id = this.sel;
    const big = e.shiftKey ? 10 : 1;
    const side = { ArrowRight: 1, ArrowLeft: -1, KeyD: 1, KeyA: -1 }[e.code];
    const up = { ArrowUp: 1, ArrowDown: -1, KeyW: 1, KeyS: -1 }[e.code];
    if (side) this.choose(ids[(at + side + ids.length) % ids.length]);
    else if (up) this.nudge(id, up * big);
    else if (/^[0-9.]$/.test(e.key) && (id in RANGE || id[0] === "p")) this.type((e.timeStamp - this.typedAt < 1200 ? this.typed : "") + e.key);
    else if (e.key === "-" && id[0] === "p") this.set(id, -this.desk.posts[id[1]].k);
    else if (e.code === "Backspace") this.type(this.typed.slice(0, -1));
    else if ((e.code === "Space" || e.code === "Enter") && !e.repeat) {
      if (id[0] === "p") this.press(`d${id[1]}`);
      else if (id in RANGE) this.choose(ids[(at + 1) % ids.length]);
      else this.press(id);
    } else return;
    e.preventDefault();
  }
  type(text) {
    this.typedAt = performance.now();
    this.typed = text.slice(-4);
    const v = Number(this.typed);
    if (!Number.isFinite(v)) return;
    // A typed number on a post keeps the sign the post already has.
    const post = this.sel[0] === "p" && this.desk.posts[this.sel[1]].k < 0;
    this.set(this.sel, post ? -v : v);
  }

  /** A pointer's place in the machine's own frame. */
  point(e) {
    const r = this.canvas.getBoundingClientRect();
    const { L } = this.on;
    const x = ((e.clientX - r.left) / r.width) * this.view.W;
    const y = ((e.clientY - r.top) / r.height) * this.view.H;
    return { x: (x - L.ox) / L.s, y: (y - L.oy) / L.s };
  }
  pick(p) {
    return this.on.list.find((c) => Math.abs(p.x - c.x) <= c.w / 2 && Math.abs(p.y - c.y) <= c.h / 2);
  }
  listen() {
    const c = this.canvas;
    c.addEventListener("keydown", (e) => this.key(e));
    c.addEventListener("pointerdown", (e) => {
      if (!this.setting || !this.on.L) return;
      const p = this.point(e);
      const hit = this.pick(p);
      if (!hit) return;
      e.preventDefault();
      this.canvas.focus({ preventScroll: true });
      this.choose(hit.id);
      const from = hit.type === "post" ? this.desk.posts[hit.id[1]].k : (this.desk[hit.id] ?? 0);
      this.drag = { hit, p, from, moved: false };
      c.setPointerCapture?.(e.pointerId);
    });
    c.addEventListener("pointermove", (e) => {
      const d = this.drag;
      if (!d || !this.setting) return;
      const p = this.point(e);
      if (!d.moved && Math.hypot(p.x - d.p.x, p.y - d.p.y) < 9) return;
      d.moved = true;
      this.typed = "";
      const { hit } = d;
      if (hit.type === "post") this.set(hit.id, lineK(onStage(this.world), p.x));
      else if (hit.type === "grip") this.set(hit.id, d.from + (d.p.y - p.y) / (hit.unit * 2));
      else if (hit.type === "wheel") this.set(hit.id, d.from + Math.round((d.p.y - p.y) / 13) * RANGE[hit.id][2]);
    });
    c.addEventListener("pointerup", (e) => {
      const d = this.drag;
      this.drag = null;
      if (!d || d.moved || !this.setting) return;
      const { hit } = d;
      if (hit.type === "post") this.press(hit.tap);
      else if (hit.type === "wheel" || hit.type === "grip") this.nudge(hit.id, this.point(e).y < hit.y ? 1 : -1);
      else this.press(hit.id);
    });
    c.addEventListener("pointercancel", () => {
      this.drag = null;
    });
  }

  /** Where a part is on the screen (CSS px), or where it would be at `value`. For the browser test. */
  spot(id, value) {
    const c = this.on.list.find((k) => k.id === id || k.tap === id);
    if (!c) return null;
    let { x, y } = c;
    if (value !== undefined && c.type === "post") x = lineX(onStage(this.world), value);
    if (value !== undefined && c.type === "grip") y = c.y - (value - this.desk.h) * c.unit * 2;
    const r = this.canvas.getBoundingClientRect();
    const { L } = this.on;
    return {
      x: r.left + ((L.ox + x * L.s) / this.view.W) * r.width,
      y: r.top + ((L.oy + y * L.s) / this.view.H) * r.height,
      size: (Math.min(c.w, c.h) * L.s * r.width) / this.view.W,
    };
  }

  /* ---------- what happens ---------- */
  say(who, text, mood) {
    if (this.hush) this.held = [who, text, mood];
    else super.say(who, text, mood);
  }
  handle(e) {
    // The verdict is spoken when the machine shows it, not the instant it is let go.
    const show = this.subject.world.show;
    this.hush = e.type === "outcome" && !!show && !show.move && !this.reduced;
    super.handle(e);
    this.hush = false;
  }
  speakHeld() {
    if (!this.held) return;
    const [who, text, mood] = this.held;
    this.held = null;
    super.say(who, text, mood);
  }
  onEvent(e) {
    switch (e.type) {
      case "ringDown":
        this.later(1.6, () => {
          this.audio.sfx("discover");
          this.camera.kick(3);
        });
        break;
      case "settled":
        this.speakHeld();
        if (!e.move) this.since = e.ok ? 0 : 9;
        this.load();
        if (!e.move && !e.ok) this.$("polite").textContent = this.t("fresh");
        this.refreshHud();
        break;
      case "refuse":
        this.refuse(e.key);
        break;
      case "complete":
        this.later(3, () => this.askOnce());
        break;
    }
  }
  askOnce() {
    if (this.asked.final) return;
    this.asked.final = true;
    this.explain({ prompt: this.t("explainFinal"), frames: [this.t("frameF1"), this.t("frameF2")], mechanic: "review" });
  }

  /* ---------- drawing ---------- */
  draw(ctx, w, t) {
    const dt = Math.min(0.05, Math.max(0, t - this.lastT));
    this.lastT = t;
    this.since += dt;
    const v = {
      t: (k, vars) => this.t(k, vars),
      calm: this.reduced || this.lowfx,
      oriMood: this.oriMood,
      since: this.since,
      frac: this.mode === "play" ? this.acc * 60 : 0,
      // The keyboard's place is drawn for the keyboard only.
      ring: this.mode === "play" && !this.coarse.matches ? this.sel : null,
    };
    if (this.mode === "title") {
      this.on = { L: null, list: [] };
      return drawTitle(ctx, w, t, this.view, v);
    }
    if (!this.desk || (!w.show && this.desk.key !== `${this.levelIndex}/${onStage(w).i}/${onStage(w).go}`)) this.load();
    if (this.held && w.show && w.show.t > w.show.len * 0.6) this.speakHeld();
    v.desk = this.desk;
    this.on = draw(ctx, w, t, this.view, v);
    // A test may act before the first frame: the layout is the same without drawing.
    this.on.L ||= layout(this.view);
  }
}

define("ewl-final-reality", FinalReality);
export { FinalReality };
