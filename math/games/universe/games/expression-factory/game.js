// EXPRESSION FACTORY — writing, evaluating and matching expressions (6-5, 6-6, 6-8, 6-14, 6-15).
//
// x is a sealed box: every box in an order holds the same unknown number of chocolates.
// The student packs boxes, loose chocolates, empty cups and trays, writes the label, and
// sends it. Then the boxes open, for one x after another, and the count is what it is.

import { el } from "../../runtime/chrome.js";
import { action } from "../../runtime/controls.js";
import { Hands } from "../../runtime/hands.js";
import * as panels from "../../runtime/panels.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { CATALOG } from "./catalog.js";
import { CSS, Desk } from "./desk.js";
import { createWorld, LEVELS, shelfOf } from "./levels.js";
import { crateLoad, givenLoad, inside, place, roomAt, shelfSpot, slideAt, sliderX, spread, targets } from "./place.js";
import { drawScene, Stage } from "./render.js";
import { mechanicOf, refuse, round, rules, shownX } from "./rules.js";
import { STRINGS } from "./strings.js";

const LESSONS = ["6-5", "6-6", "6-8", "6-14", "6-15"];
const KEY = { box: "a", one: "b", cup: "c", tray: "k" };

const mech = (id, act, relationship, stateChange, visible, evidence) => ({ id, action: act, relationship, stateChange, visible, evidence });

class ExpressionFactory extends UniverseGame {
  static def = {
    id: "expression-factory",
    title: { en: "EXPRESSION FACTORY", es: "FÁBRICA DE EXPRESIONES" },
    tagline: {
      en: "x is a sealed box of chocolates. Pack what each customer asks for, write the label, then open the boxes and count.",
      es: "x es una caja cerrada de chocolates. Empaca lo que pide cada cliente, escribe la etiqueta, abre las cajas y cuenta.",
    },
    bed: "factory",
    lessons: LESSONS,
    uses: {},
    concepts: [],
    levels: CATALOG,
    mechanics: [
      mech("pack-order", "pack boxes, singles, empty cups or trays, and write the label", "words become a·x + b", "the crate goes to the counter", "the boxes open for three values of x and fill the customer's table, short or over", "accuracy decision with the label; tag for partial distribution"),
      mech("make-room", "make room for a number of chocolates", "the expression evaluated at x", "the boxes open once", "chocolates fill the places, roll off, or leave places empty", "accuracy decision; tags for adding x and for partial distribution"),
      mech("weigh-loads", "slide x, then claim always equal or name an x that tilts", "equivalent means equal for every x", "both trucks open their boxes", "the bridge balances or tilts by the difference", "accuracy decision with the proof"),
      mech("relabel-load", "pack the same load and write it another way", "properties of operations keep the value", "two trucks stand on one bridge", "the bridge stays level for three values of x or tilts", "accuracy decision with the label"),
      mech("fill-trays", "load loose stock for k equal trays", "k(ax + b) = kax + kb", "the stock is dealt tray by tray", "every place filled, places left empty, or goods left over", "accuracy decision; tag for partial distribution"),
      mech("share-pile", "choose how many trays and what one holds", "ax + b = k(cx + d)", "the pile is dealt to the trays", "full trays and an empty floor, or a rest", "accuracy decision; tag for stopping before the greatest common factor"),
      mech("sort-belt", "drag like onto like, pour out trays, write the shortest label", "like terms combine, unlike terms do not", "groups join or bounce off", "the labelled crate and the belt are counted for three values of x", "accuracy decision with the label"),
    ],
  };

  static strings = STRINGS;

  constructor() {
    super();
    this.rules = rules;
    this.stage = new Stage();
    /** What the finger carries: { item, x, y } or { group, x, y }. */
    this.carry = null;
    this.view_ = { stage: this.stage, t: (k, v) => this.t(k, v), carry: null, label: "", done: [], lang: "", reduced: false, lowfx: false, contrast: false, mode: "title" };
    const css = new CSSStyleSheet();
    css.replaceSync(CSS);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, css];
    this.desk = new Desk(this);
    this.$("panel").before(this.desk.node);
    this.canvas.addEventListener("keydown", (e) => this.typeAnywhere(e));
    this.relayout();
  }
  connectedCallback() {
    super.connectedCallback();
    if (this.hands) return;
    const point = { x: 0, y: 0, tx: undefined, ty: undefined };
    this.hands = new Hands(this, {
      targets: (w) => targets(this.spot(), w),
      grab: (id, p) => this.grab(id, p),
      move: (id, p) => this.drag(id, p),
      drop: (id, p, undo) => this.drop(id, p, undo),
      tap: (id, p) => this.tap(id, p),
      gesture: (w) => this.gesture(w, point),
    });
  }
  disconnectedCallback() {
    this.hands?.dispose();
    this.hands = null;
    super.disconnectedCallback();
  }
  spot() {
    return place(this.view, this.world);
  }

  // ---------- the shell, for a game without a hero ----------
  say(who, text, mood) {
    super.say(who, text, mood);
    this.spoken = text;
    this.desk?.hear();
  }
  relayout() {
    super.relayout();
    const v = this.view;
    v.sceneW = v.mode === "side" ? Math.min(v.W, (window.innerWidth - 314 - v.x) / v.scale) : 0;
    // On an upright tablet the desk needs the foot of the scene.
    v.sceneH = v.mode === "stack" ? Math.min(v.H, Math.max(480, (window.innerHeight - 215 - v.y) / v.scale)) : 0;
    this.$("touch").hidden = true; // the desk and the picture are the controls
    if (this.subject) this.camera.setBounds(0, 0, v.W, v.H);
    this.stage?.reset();
    if (this.desk && this.mode === "play") this.desk.build();
  }
  bounds() {
    return { x: 0, y: 0, w: this.view.W, h: this.view.H };
  }
  /** What the arrow keys move: the shelf, the value of x, or the room on the table. */
  focus(w) {
    const c = w.cart;
    return { x: w.at * 1000 + w.sel * 100 + (w.x ?? -1) + (w.n ?? 0), y: c.k * 1000 + c.a * 100 + c.b + c.c * 30 };
  }
  aim() {
    return { x: this.camera.viewW / 2, y: this.camera.viewH * 0.56, face: 0 };
  }
  titleShot(_w, wide) {
    const { W, H } = this.view;
    return wide ? { x: 0, y: 0, zoom: 1.02, fx: 0, fy: 0 } : { x: W / 2, y: H * 0.46, zoom: 1, fx: 0.5, fy: 0.46 };
  }
  progress(w) {
    return [w.solved, w.rounds.length];
  }
  toast(text) {
    if (text !== this.t("checkpointHit")) super.toast(text);
  }
  interactable() {
    return null;
  }

  // ---------- worlds and fresh numbers ----------
  createWorld(index, seed) {
    const n = this.save?.objects?.runs?.[LEVELS[index].id] | 0;
    return createWorld(index, seed, n && (this.seed % 9973) + n);
  }
  startLevel(index, checkpoint = null) {
    // A level already finished keeps its idea and deals other numbers.
    if (!checkpoint && this.save.completed.includes(LEVELS[index].id)) this.renew(index);
    super.startLevel(index, checkpoint);
  }
  renew(index) {
    const { id } = LEVELS[index];
    const o = (this.save.objects ||= {});
    o.runs ||= {};
    o.runs[id] = (o.runs[id] | 0) + 1;
  }
  previewLevel(index) {
    super.previewLevel(index);
    this.fresh();
  }
  fresh() {
    this.carry = null;
    this.desk?.fresh();
    this.stage?.reset();
  }
  onLevelStart(_index, resumed) {
    this.fresh();
    const w = this.world;
    // The label that was sent comes back with a saved crate.
    if (resumed && w.label) this.desk.draft.label = w.label;
    this.desk.build();
    this.greet();
  }
  onRewind() {
    this.fresh();
    if (this.world.label) this.desk.draft.label = this.world.label;
    this.desk.build();
    this.keep();
  }
  /** One short word at the start of a round: how to move things, never what to answer. */
  greet() {
    const w = this.world;
    const { id } = this.level;
    const k = round(w).kind;
    let key = `hi${k[0].toUpperCase()}${k.slice(1)}`;
    if (k === "pack" && id === "order-traps") key = "hiPackTray";
    else if (k === "pack" && w.at) key = "hiPack2";
    else if (id === "lucky-x") key = "hiLucky";
    const before = w.at && round({ ...w, at: w.at - 1 }).kind === k;
    this.say("wren", this.t(before && key !== "hiLucky" && !(key === "hiPack2" && w.at === 3) ? "hiNext" : key), "curious");
  }

  // ---------- level select: lessons first, then that lesson's three levels ----------
  openVeil(node, cls = "") {
    if (this.desk) this.desk.node.hidden = cls === "title" || this.mode === "done" || this.mode === "title";
    if (cls === "title") node.querySelector('[role="group"]')?.replaceWith(this.levelPicker());
    if (this.mode === "done") node.querySelector(".row")?.append(action(this.t("newNumbers"), () => this.startLevel(this.levelIndex)));
    super.openVeil(node, cls);
  }
  closeVeil() {
    super.closeVeil();
    if (this.desk) this.desk.node.hidden = false;
  }
  levelPicker() {
    const here = this.level.lesson;
    const { levels } = this.def;
    const go = (i) => {
      this.levelIndex = i;
      this.previewLevel(i);
      panels.openTitle(this);
    };
    const pick = (label, on, click) => el("button", { type: "button", "aria-pressed": String(on), on: { click } }, label);
    let n = 0;
    return el(
      "div",
      null,
      el(
        "div.row.center.lessons",
        { role: "group", "aria-label": this.t("lessons") },
        LESSONS.map((l) => pick(this.t(`lesson${l}`), l === here, () => go(levels.findIndex((x) => x.lesson === l)))),
      ),
      el(
        "div.row.center.levels",
        { role: "group", "aria-label": this.t("mapTitle") },
        levels.map((lv, i) => {
          if (lv.lesson !== here) return null;
          n++;
          return pick(`${this.save.completed.includes(lv.id) ? "✓ " : ""}${n}. ${this.tx(lv.title)}`, i === this.levelIndex, () => go(i));
        }),
      ),
    );
  }

  // ---------- actions ----------
  /** Something done that is not a decision: it rewinds and replays, and is not listed. */
  act(a, quiet = false) {
    if (this.mode !== "play") return;
    const was = this.world.phase;
    this.timeline.mark("travel", { en: "Packed", es: "Empacó" }, a);
    this.timeline.resolve({ ok: true, key: "" });
    this.subject.drain(this.events);
    for (let i = 0; i < this.events.length; i++) this.handle(this.events[i]);
    this.events.length = 0;
    this.touched(was, quiet);
  }
  /** After a change by hand or key: the note goes, the numbers follow, the desk is rebuilt only if it must be. */
  touched(was, quiet) {
    const clean = this.desk.note && !quiet;
    if (clean) this.desk.note = "";
    if (was !== this.world.phase || clean || round(this.world).kind === "sort") this.desk.build();
    else this.desk.sync();
    if (was !== this.world.phase) this.refreshHud();
    this.keep();
  }
  /** The label is being written: the scene shows it, and an old miss is no longer the point. */
  typed() {
    if (this.desk.note) {
      this.desk.note = "";
      this.desk.node.querySelector(".bad")?.remove();
    }
  }
  commit() {
    const w = this.world;
    if (this.mode !== "play" || w.phase === "show") return;
    const c = this.desk.answer();
    const bad = refuse(w, c);
    if (bad) {
      this.desk.note = this.t(bad, { n: round(w).n });
      this.audio.sfx("tick");
      this.stage.shake(this.show.t);
      this.desk.build();
      return;
    }
    this.desk.note = "";
    this.desk.typing = false;
    const r = round(w);
    const text = c.label ?? (r.kind === "eval" ? String(c.n) : c.claim === "same" ? `${c.a}x + ${c.b}` : `x = ${w.x}`);
    this.decide("commit", { en: `Sent: ${text}`, es: `Envió: ${text}` }, { type: "commit", c }, { mechanic: mechanicOf(r), lesson: this.level.lesson, support: w.misses ? "retry" : undefined });
    this.desk.build();
    this.keep();
    this.canvas.focus({ preventScroll: true });
  }
  /** Digits, x and signs typed while the picture has the keyboard still go to the field in hand. */
  typeAnywhere(e) {
    if (this.mode !== "play" || e.ctrlKey || e.metaKey || e.altKey) return;
    const w = this.world;
    if (e.key === "Enter") {
      e.preventDefault();
      if (w.phase === "judged" && w.res.ok) this.act({ type: "next" });
      else if (w.phase === "show") this.act({ type: "skip" });
      else this.commit();
    } else if (/^[\dxX()]$/.test(e.key) && this.desk.last?.isConnected && w.phase !== "show") {
      e.preventDefault();
      this.desk.last.focus({ preventScroll: true });
      this.desk.press(e.key);
    }
  }

  // ---------- the finger and the mouse ----------
  grab(id, p) {
    if (id.startsWith("s:")) this.carry = { item: id.slice(2), from: "shelf", x: p.x, y: p.y };
    else if (id.startsWith("c:")) this.carry = { item: { "c:box": "box", "c:one": "one", "c:cup": "cup" }[id], from: "crate", x: p.x, y: p.y };
    else if (id.startsWith("g")) this.carry = { group: Number(id.slice(1)), x: p.x, y: p.y };
    if (this.desk.typing) {
      this.desk.typing = false;
      this.desk.build();
    }
    this.audio.sfx("pickup", 0.5);
  }
  drag(id, p) {
    if (this.carry) {
      this.carry.x = p.x;
      this.carry.y = p.y;
      this.carry.far = true;
    }
    const w = this.world;
    if (id === "slide") {
      const x = slideAt(this.spot(), p.x);
      if (x !== w.x) this.act({ type: "slide", x });
    } else if (id === "room") {
      const n = roomAt(this.spot(), p.x, p.y);
      if (n !== w.n) this.act({ type: "room", n });
    }
  }
  drop(id, p, undo) {
    const c = this.carry;
    this.carry = null;
    if (undo || !c) return;
    const w = this.world;
    const l = this.spot();
    if (c.group !== undefined) {
      const s = spread(l, w, "crate");
      const hit = s.groups.find((g) => g.of !== c.group && inside(g, p.x, p.y));
      if (hit) this.act({ type: "join", i: c.group, j: hit.of });
      return;
    }
    const over = inside(l.crate, p.x, p.y);
    const now = w.cart[KEY[c.item]];
    this.stage.from(c.item, p.x, p.y);
    if (c.from === "shelf" && over) this.act({ type: "cart", item: c.item, v: now + 1 });
    if (c.from === "crate" && !over) this.act({ type: "cart", item: c.item, v: now - 1 });
  }
  /** A tap does the same as the shortest drag: one more from the shelf, one less from the crate. */
  tap(id, p) {
    const w = this.world;
    if (id.startsWith("s:")) {
      const item = id.slice(2);
      this.stage.from(item, p.x, p.y);
      this.act({ type: "cart", item, v: w.cart[KEY[item]] + 1 });
    } else if (id.startsWith("c:")) {
      const item = { box: "box", one: "one", cup: "cup" }[id.slice(2)];
      this.act({ type: "cart", item, v: w.cart[KEY[item]] - 1 });
    } else if (id === "slide") this.act({ type: "slide", x: slideAt(this.spot(), p.x) });
    else if (id === "room") this.act({ type: "room", n: roomAt(this.spot(), p.x, p.y) });
    else if (id.startsWith("g") && w.groups[Number(id.slice(1))]?.k > 1) this.act({ type: "pour", i: Number(id.slice(1)) });
  }
  /** What the ghost hand acts out: the move, on something that gives nothing away. */
  gesture(w, o) {
    if (w.phase !== "set") return null;
    const l = this.spot();
    const { kind } = l;
    o.tx = undefined;
    o.ty = undefined;
    if (kind === "weigh") {
      if (w.x !== null && w.x !== round(w).start) return null;
      o.x = sliderX(l, w.x ?? 0);
      o.y = o.ty = l.slider.y;
      o.tx = o.x + (o.x > l.S * 0.6 ? -110 : 110);
    } else if (kind === "eval") {
      if (w.n) return null;
      o.x = l.rack.x + 14;
      o.y = l.rack.y + 14;
      o.tx = l.rack.x + l.rack.w * 0.7;
      o.ty = o.y;
    } else if (kind === "sort") {
      const s = spread(l, w, "crate");
      const tray = s.groups.find((g) => g.tray);
      if (tray) {
        o.x = tray.x + tray.w / 2;
        o.y = tray.y + tray.h / 2;
        return o;
      }
      const sort = (g) => (w.groups[g.of].a ? 1 : 0);
      for (const a of s.groups)
        for (const b of s.groups)
          if (a.of < b.of && sort(a) === sort(b)) {
            o.x = b.x + b.w / 2;
            o.y = b.y + b.h / 2;
            o.tx = a.x + a.w / 2;
            o.ty = a.y + a.h / 2;
            return o;
          }
      return null;
    } else {
      if (w.cart.a || w.cart.b) return null;
      const p = shelfSpot(l, shelfOf(w).length, 0);
      o.x = p.x + p.w / 2;
      o.y = p.y + p.h / 2;
      o.tx = l.crate.x + l.crate.w / 2;
      o.ty = l.crate.y + l.crate.h * 0.45;
    }
    return o;
  }

  // ---------- events ----------
  keep() {
    if (this.mode !== "play" || this.world.over) return;
    this.save.checkpoint = { level: this.levelIndex, id: `r${this.world.at}`, snapshot: this.subject.snapshot() };
    this.persist();
  }
  onEvent(e) {
    const s = this.stage;
    const a = this.audio;
    const t = this.show.t;
    switch (e.type) {
      case "packed":
        a.sfx(e.item === "box" || e.item === "tray" ? "wood" : "tick", e.up ? 0.8 : 0.5);
        if (!this.reduced && e.up) s.thump(t);
        this.desk.sync();
        break;
      case "select":
        a.sfx("tick", 0.6);
        this.desk.sync();
        break;
      case "slid":
        a.sfx("tick");
        s.nudge();
        this.desk.sync();
        this.announce();
        break;
      case "room":
        a.sfx("tick", 0.6);
        this.desk.sync();
        break;
      case "joined":
        a.sfx("wood");
        s.thump(t);
        break;
      case "poured":
        a.sfx("pour");
        s.thump(t);
        break;
      case "bounce":
        a.sfx("jump");
        s.bounce(e.i, t);
        this.say("wren", this.t(e.tray ? "bounceTray" : "bounce"), "worried");
        break;
      case "sent":
        a.sfx("creak");
        s.sent(t);
        this.refreshHud();
        break;
      case "open":
        a.sfx("open");
        s.opened(t);
        this.cues.play(t, [[0.5, () => a.sfx("pour", 0.7)]]);
        break;
      case "outcome":
        s.judged(e.ok, t);
        this.desk.build();
        if (!this.reduced) this.party(e.ok);
        if (!e.ok) a.sfx("heavy", 0.5);
        this.refreshHud();
        this.keep();
        break;
      case "round":
        this.fresh();
        if (!this.reduced) this.wipe.open(0.35, 0.5);
        this.desk.build();
        this.greet();
        this.refreshHud();
        break;
      default:
    }
  }
  party(ok) {
    if (!ok) return;
    const l = this.spot();
    const x = l.kind === "weigh" || l.kind === "twin" ? l.S / 2 : l.rack.x + l.rack.w / 2;
    this.fx.burst("confetti", x, l.H * 0.42, { count: 26, speed: 210, spread: 6, size: 6 });
  }

  // ---------- words ----------
  objective(w) {
    const r = round(w);
    if (w.phase === "show") return this.t("objShow");
    if (w.phase === "judged") return this.t(w.res.ok ? "objDone" : "objMiss");
    if (r.kind === "twin") return this.t({ first: "objFirst", one: "objOne", trays: "objTrays", flat: "objFlat" }[r.form], { n: r.n });
    if (r.kind === "share") return this.t(r.n ? "objShareN" : "objShare", { n: r.n });
    return this.t({ pack: "objPack", eval: "objEval", weigh: "objWeigh", fill: "objFill", sort: "objSort" }[r.kind], { x: r.x });
  }
  /** The customer's own words, or "". */
  speech(w) {
    const r = round(w);
    if (r.kind === "pack") return this.t(r.words, r.v);
    if (r.kind === "eval") return this.t("evalAsk", { x: r.x });
    return r.kind === "sort" ? this.t("sortAsk") : "";
  }
  describe(w) {
    const r = round(w);
    const names = (load) =>
      load
        .filter((g) => g.a || g.b || g.c)
        .map((g) => this.desk.groupName(g))
        .join(", ") || this.t("dNothing");
    const out = [this.objective(w), this.speech(w), r.sign || ""];
    const given = givenLoad(w);
    if (given.length) out.push(this.t("dGiven", { what: names(given) }));
    out.push(this.t("dCrate", { what: names(crateLoad(w)) }));
    if (r.kind === "eval") out.push(this.t("dRoom", { n: w.n ?? 0 }));
    const x = shownX(w);
    if (x !== null) out.push(this.t("dX", { x }));
    return out.filter(Boolean).join(" ");
  }

  // ---------- drawing ----------
  drawBackdrop() {}
  draw(ctx, w, t) {
    const v = this.view_;
    v.lang = this.lang;
    v.carry = this.carry?.far ? this.carry : null;
    v.label = this.desk.draft.label || "";
    v.done = this.save.completed;
    v.reduced = this.reduced;
    v.lowfx = this.lowfx;
    v.contrast = this.settings.contrast;
    v.mode = this.mode;
    v.speech = this.speech(w);
    drawScene(ctx, w, t, this.spot(), v);
  }
}

define("ewl-expression-factory", ExpressionFactory);
