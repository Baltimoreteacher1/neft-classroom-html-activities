// FATHOM — a diving-bell adventure about measurement conversion (3-6, 3-7, 3-10).
//
// Two captains measure differently. The student fits out the bell Perla on deck (cable,
// ballast, air, chains of unit ratios), pulls the lever and pays it out. The sea shows
// exactly what was set. Every fitting is a native control on the bench.

import { Camera } from "../../runtime/camera.js";
import { el } from "../../runtime/chrome.js";
import { action } from "../../runtime/controls.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { IN } from "../../runtime/sim.js";
import { CATALOG } from "./catalog.js";
import { culprit, hintLines } from "./hints.js";
import { BLOCKS, DISC_MAX, LEVELS } from "./levels.js";
import { amount, show, sym, target, unitName } from "./math.js";
import { boardLines, plateLine } from "./plates.js";
import { Stage } from "./render.js";
import { chainState, createWorld, fitting, LINKS, missing, rules } from "./rules.js";
import { STRINGS } from "./strings.js";
import { CSS } from "./bench-css.js";
import * as mathKit from "./math.js";
import * as levelKit from "./levels.js";
import * as ruleKit from "./rules.js";

const mech = (id, action_, relationship, stateChange, visible, evidence) => ({ id, action: action_, relationship, stateChange, visible, evidence });
const svg = (body) => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 40 40");
  s.setAttribute("aria-hidden", "true");
  s.innerHTML = body;
  return s;
};
const ICON = {
  drum: '<circle cx="20" cy="20" r="15" fill="#8a6a3e" stroke="#e6b455" stroke-width="4"/><path d="M20 5v30M5 20h30" stroke="#e6b455" stroke-width="3"/>',
  hook: '<path d="M20 4v17a8 8 0 1 1-9-8" fill="none" stroke="#e6b455" stroke-width="5" stroke-linecap="round"/>',
  rack: '<rect x="5" y="9" width="12" height="27" rx="5" fill="#5f8368" stroke="#f4ecd8" stroke-width="2"/><rect x="23" y="18" width="10" height="18" rx="4" fill="#1fa6a2" stroke="#f4ecd8" stroke-width="2"/>',
  flask: '<path d="M15 4h10v9q9 5 9 14a14 10 0 0 1-28 0q0-9 9-14z" fill="#1fa6a2" stroke="#f4ecd8" stroke-width="2.5"/>',
  chain: '<g fill="none" stroke="#e6b455" stroke-width="4"><rect x="3" y="13" width="20" height="13" rx="6"/><rect x="17" y="15" width="20" height="13" rx="6"/></g>',
  trim: '<path d="M4 14h32M20 6v28" stroke="#e6b455" stroke-width="4"/><rect x="3" y="18" width="10" height="12" fill="#c98a1f"/><rect x="27" y="18" width="10" height="12" fill="#41545c"/>',
  raft: '<rect x="4" y="24" width="32" height="7" rx="3" fill="#8a5a34"/><rect x="8" y="10" width="11" height="13" fill="#c98a1f"/><rect x="22" y="14" width="10" height="9" fill="#a84f31"/>',
  reel: '<circle cx="20" cy="20" r="14" fill="#41545c" stroke="#e6b455" stroke-width="3"/><circle cx="20" cy="20" r="7" fill="none" stroke="#c9a46a" stroke-width="5"/><path d="M27 30q4 6 9 4" stroke="#c9a46a" stroke-width="3" fill="none"/>',
  glass: '<circle cx="20" cy="20" r="15" fill="#2a8a8c" stroke="#e6b455" stroke-width="4"/><path d="M12 16q4-6 11-6" stroke="#f4ecd8" stroke-width="3" fill="none"/>',
  lift: '<path d="M20 4v10" stroke="#e6b455" stroke-width="3"/><path d="M10 14h20l4 22H6z" fill="#41545c" stroke="#f4ecd8" stroke-width="2"/>',
};

/** Where on the deck each fitting lives, in the picture's own units. */
const SPOT = { reel: [-300, -150], wheel: [-130, -84], drum: [-130, -152], glass: [-372, -92], flask: [4, -122], rack: [4, -122], hook: [46, 6], lift: [46, 6], trim: [-40, 16], raft: [-210, 22], chain: [-210, 22] };
const kindOf = (f) => (f.side === "lift" ? "lift" : f.kind);

/** The place nearest `at` where a box of this size is inside `room` and on nothing in `taken`. */
function freeSpot({ x, y, w, h }, room, taken) {
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const lo = { x: w / 2 + 4, y: room.top + h / 2 + 2 };
  const hi = { x: room.right - w / 2 - 4, y: room.bottom - h / 2 - 2 };
  const free = (px, py) => !taken.some((b) => Math.abs(px - b.x) < (w + b.w) / 2 + 2 && Math.abs(py - b.y) < (h + b.h) / 2 + 2);
  let best = null;
  let near = Infinity;
  const consider = (px, py) => {
    const d = (px - x) ** 2 + (py - y) ** 2;
    if (d < near && free(px, py)) {
      near = d;
      best = { x: px, y: py, w, h };
    }
  };
  consider(clamp(x, lo.x, hi.x), clamp(y, lo.y, hi.y));
  if (!best) for (let py = lo.y; py <= hi.y; py += 6) for (let px = lo.x; px <= hi.x; px += 8) consider(px, py);
  return best || { x: clamp(x, lo.x, hi.x), y: clamp(y, lo.y, hi.y), w, h };
}

/** The shell's camera only carries the frame's size: Fathom's picture frames itself. */
class Still extends Camera {
  begin(ctx) {
    ctx.save();
  }
}

class Fathom extends UniverseGame {
  static def = {
    id: "fathom",
    title: { en: "FATHOM", es: "A FONDO" },
    tagline: {
      en: "Two captains, two kinds of units, one diving bell. Fit it out right and see what the sea is keeping.",
      es: "Dos capitanes, dos clases de unidades, una campana. Ajústala bien y descubre lo que guarda el mar.",
    },
    bed: "fathom",
    titleSide: "right",
    floor: "wood",
    lessons: ["3-6", "3-7", "3-10"],
    uses: {},
    concepts: [],
    levels: CATALOG,
    mechanics: [
      mech("wind-cable", "wind an amount onto a drum marked in another unit", "the same length in the drum's unit", "the bell goes exactly that far", "short of the ledge, on it, or a pile of spare cable", "accuracy decision with the amounts"),
      mech("load-ballast", "load an amount in the stock's unit to match a tag in another", "equal weights in different units", "the bell sinks level or rolls", "which side drops", "accuracy decision with the load"),
      mech("fill-air", "pack gallon and quart flasks, or set litres", "one amount made from two units", "the bell breathes what was filled", "fog, a cork, or a clear window; spare slots carry lamps", "accuracy decision with the flasks"),
      mech("choose-reel", "pick a cable reel marked in another unit", "compare lengths in one unit", "a short reel runs out; a long one will not lift", "where the bell stops", "accuracy decision with the reels"),
      mech("choose-raft", "choose two of four chests in two units", "compare in one unit before adding", "the raft rises or sinks", "the chests settle back or come up", "accuracy decision with the chests"),
      mech("chain-ratios", "shackle unit ratios and set both numbers on each", "units cancel; each ratio equals one", "a lamp hangs where the ratios say, the bell where the number says", "lamp and bell together or apart", "accuracy decision with chain and drum; tag for an inverted ratio"),
      mech("close-joint", "close a fitting with a rigid pin or a spring", "rounded factors give an approximate amount", "a pin will not seat on a rounded plate", "pin seats or grinds", "first choice recorded as reasoning"),
    ],
  };
  static strings = STRINGS;

  constructor() {
    super();
    this.camera = new Still(this.view.W, this.view.H);
    this.rules = rules;
    // The built site bundles these files, so the browser check reads them from here.
    this.parts = { M: mathKit, L: levelKit, R: ruleKit };
    this.stage = new Stage();
    this.anchor = { x: 0, y: 0 };
    this.lastT = 0;
    this.tab = "";
    this.line = "";
    this.misses = 0;
    this.tries = {};
    const css = new CSSStyleSheet();
    css.replaceSync(CSS);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, css];
    this.bench = el("section.bench", { id: "bench" });
    this.bench.hidden = true;
    this.payBtn = el("button.payout", { type: "button" });
    this.payBtn.hidden = true;
    this.$("frame").append(this.bench, this.payBtn);
    this.wire();
    this.applySettings();
  }

  /** Holding the water, or the button, pays out. Typing a digit on deck goes to the open fitting. */
  wire() {
    const hold = (node) => {
      node.addEventListener("pointerdown", (e) => {
        if (this.world?.phase !== "down" || this.mode !== "play") return;
        e.preventDefault();
        this.input.press(IN.DOWN);
      });
      for (const ev of ["pointerup", "pointercancel", "pointerleave", "blur"]) node.addEventListener(ev, () => this.input.lift(IN.DOWN));
    };
    hold(this.canvas);
    hold(this.payBtn);
    this.payBtn.addEventListener("keydown", (e) => (e.key === " " || e.key === "Enter") && this.input.press(IN.DOWN));
    this.payBtn.addEventListener("keyup", () => this.input.lift(IN.DOWN));
    this.canvas.addEventListener("keydown", (e) => {
      if (this.mode !== "play" || this.world.phase !== "deck" || !/^[0-9]$/.test(e.key) || e.ctrlKey || e.metaKey) return;
      const input = this.bench.querySelector("input");
      if (!input) return;
      e.preventDefault();
      input.focus();
      input.value += e.key;
      input.dispatchEvent(new Event("input"));
    });
  }

  applySettings() {
    super.applySettings();
    this.stage?.reset();
    if (this.subject && this.mode !== "title") this.build();
  }
  toast(text) {
    if (text !== this.t("checkpointHit")) super.toast(text);
  }

  // ---------- layout ----------
  relayout() {
    super.relayout();
    this.place();
  }
  /** The deck's framing: how much of the screen is ship, and where the water starts. */
  place() {
    if (!this.bench) return;
    const v = this.view;
    const frame = this.$("frame");
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const k = v.scale;
    if (v.mode === "stack") {
      const scene = Math.round(Math.max(128, Math.min(vh * 0.29, vh - v.bar - 446)));
      const wl = (scene - 14) / k;
      this.deckShot = { cx: v.W / 2, wl, s: Math.min((vw - 8) / 600 / k, wl / 268) };
    } else if (v.mode === "side") {
      const wl = v.H * 0.66;
      this.deckShot = { cx: v.W * 0.2, wl, s: Math.min((v.W * 0.46) / 600, wl / 290) };
    } else {
      const wl = v.H * 0.53;
      this.deckShot = { cx: v.W / 2, wl, s: Math.min((v.W * 0.82) / 600, (wl - 4) / 280) };
    }
    frame.style.setProperty("--water", `${Math.round(v.y + (this.deckShot.wl + 34 * this.deckShot.s) * k)}px`);
    this.measureCover();
    this.pinned = "";
  }
  measureCover() {
    super.measureCover();
    if (!this.bench) return;
    const v = this.view;
    const frame = this.$("frame");
    const open = !this.bench.hidden;
    frame.toggleAttribute("data-bench", open);
    let b = 0;
    // A miss or a lit ledge is framed above the words about it; the deck frames itself.
    const card = open && this.bench.querySelector(".ribbon");
    if (card) b = Math.max(0, frame.getBoundingClientRect().top + v.y + v.h - card.getBoundingClientRect().top) / v.scale;
    this.camera.cover.r = 0;
    this.camera.cover.b = b;
    if (this.mode === "done" || this.mode === "title") {
      if (v.mode === "stack") this.camera.cover.b = this.mode === "done" ? v.H * 0.42 : v.H * 0.2;
      else this.camera.cover.r = v.W * (this.mode === "done" ? 0.42 : 0.4);
    }
    frame.style.setProperty("--cover", `${this.camera.cover.r * v.scale}px`);
  }

  /** Hang the marks and the drum's wheel on the things they belong to. */
  pinUp() {
    const w = this.world;
    if (!this.bench || this.bench.hidden || w?.phase !== "deck") return;
    const c = this.stage.cam;
    const v = this.view;
    const tags = this.stage.tagged;
    const at = `${v.x},${v.y},${v.scale},${c.x.toFixed(1)},${c.y.toFixed(1)},${c.s.toFixed(3)},${this.canvas.offsetLeft},${this.bench.querySelector(".rig")?.offsetTop},${tags.map((t) => `${t.x.toFixed(0)}:${t.y.toFixed(0)}:${t.w.toFixed(0)}`)}`;
    if (at === this.pinned) return;
    this.pinned = at;
    const frame = this.$("frame");
    const to = ([x, y]) => [this.canvas.offsetLeft + (v.W / 2 + (x - c.x) * c.s) * v.scale, this.canvas.offsetTop + (y - c.y) * c.s * v.scale];
    // The numbers on the tags are never covered: a mark steps aside from them and from each other.
    const taken = tags.map((t) => {
      const [x, y] = to([t.x, t.y]);
      return { x, y, w: t.w * c.s * v.scale, h: t.h * c.s * v.scale };
    });
    const hits = (a) => taken.some((b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + 2);
    // Marks stay in the picture: under the top bar and above the job sign (beside it on a
    // short screen), off each other, off the wheel and off the numbers. Each takes the free
    // place nearest the thing it belongs to.
    const rig = this.bench.querySelector(".rig");
    const edge = frame.getBoundingClientRect();
    const low = this.bench.querySelector(".foot .keys, .foot .lever");
    const room = {
      top: this.canvas.offsetTop,
      right: v.mode === "side" ? rig.getBoundingClientRect().left - edge.left : frame.clientWidth,
      bottom: ((v.mode === "side" ? low : rig)?.getBoundingClientRect().top ?? edge.bottom) - edge.top,
    };
    const wheel = this.bench.querySelector(".wheel.on-drum");
    if (wheel) {
      const d = Math.max(96, 92 * c.s * v.scale);
      const [x, y] = to(SPOT.wheel);
      wheel.style.setProperty("--d", `${d}px`);
      wheel.style.left = `${x}px`;
      wheel.style.top = `${y}px`;
      taken.push({ x, y, w: d, h: d });
    }
    for (const node of this.bench.querySelectorAll(".tab[data-spot]")) {
      const [x, y] = to(SPOT[node.dataset.spot]);
      const w = node.offsetWidth;
      const h = node.offsetHeight;
      const best = freeSpot({ x, y, w, h }, room, taken);
      taken.push(best);
      node.style.left = `${best.x}px`;
      node.style.top = `${best.y}px`;
    }
  }

  // ---------- world ----------
  /** Kept with the save: how far each dive's numbers have been seen. */
  seen(id) {
    const all = (this.save.objects.fathom ||= {});
    all[id] ||= [];
    return all[id];
  }
  createWorld(index, seed) {
    return createWorld(index, seed, this.seen(CATALOG[index].id));
  }
  bounds() {
    return { x: 0, y: 0, w: this.view.W, h: this.view.H };
  }
  focus(w) {
    return { x: w.p.x, y: w.p.y, face: w.p.face };
  }
  aim() {
    return this.focus(this.world);
  }
  titleShot() {
    return { x: 0, y: 0, zoom: 1, fx: 0.5, fy: 0.5 };
  }
  previewLevel(index) {
    super.previewLevel(index);
    this.stage.reset();
    this.unused = [IN.JUMP, IN.DASH, IN.UP, IN.ACT];
    this.labelTouch();
    if (this.bench) {
      this.bench.hidden = true;
      this.payBtn.hidden = true;
      this.measureCover();
    }
  }
  progress(w) {
    return [w.dive + (w.phase === "ledge" || w.phase === "done" ? 1 : 0), LEVELS[w.level].dives.length];
  }

  onLevelStart(index, resumed) {
    this.stage.reset();
    this.line = "";
    this.misses = 0;
    this.tab = "";
    this.graded = null;
    if (resumed) this.sync();
    this.build();
    if (!this.tries[index]) this.say(this.t("teo"), this.t("hello"), "curious");
    this.tries[index] = true;
  }
  /** A reload, a restart or the Time Machine must not bring seen numbers back. */
  sync() {
    const salts = this.seen(this.level.id);
    if (this.world.salts.some((s, i) => (salts[i] || 0) > s)) {
      this.act({ type: "salt", salts: [...salts] }, "New numbers", "Números nuevos");
      this.line = this.t("dealt");
    }
  }
  onRewind() {
    this.stage.reset();
    this.line = "";
    this.graded = null;
    this.sync();
    this.build();
  }
  /** A step of fitting out: kept for rewind and replay, never listed as a decision. */
  act(a, en = "Fitted", es = "Ajustó") {
    this.timeline.mark("travel", { en, es }, a);
    this.timeline.resolve({ ok: true, key: "" });
    this.subject.drain(this.events);
    for (const e of this.events) this.handle(e);
    this.events.length = 0;
  }
  /** Set something on a fitting. */
  set(a) {
    this.line = "";
    this.act(a);
    this.paint();
  }

  // ---------- words ----------
  n(x) {
    return show(x, this.lang);
  }
  objective(w) {
    const key = { deck: "objDeck", down: "objDown", miss: "objMiss", ledge: "objLedge", done: "objDone" }[w.phase];
    return this.t(key);
  }
  describe(w) {
    const out = [this.t("dDeck", { n: w.dive + 1, total: LEVELS[w.level].dives.length })];
    if (w.phase === "down") out.push(this.t("dDown"));
    if (w.phase === "miss") out.push(this.t("dMiss"));
    if (w.phase === "ledge") out.push(this.t("dLedge"));
    if (w.phase === "deck") for (const f of w.d.fits) out.push(this.job(f));
    return out.join(" ");
  }
  say(who, text, mood) {
    super.say(who === "wren" ? this.t("teo") : who, text, mood);
    this.line = text;
    this.paintNote();
  }

  /** What one fitting is for, in two short sentences. */
  job(f) {
    const scene = this.world.d.scene;
    const lang = this.lang;
    const say = (k, v) => this.t(k, v);
    const amt = f.tag && amount(f.tag.v, f.tag.u, lang);
    const unit = f.unit && unitName(f.unit, lang);
    switch (f.kind) {
      case "drum":
        return say(`job_${scene}`, { amt, unit });
      case "glass":
        return say("job_glass", { amt, unit });
      case "rack":
        return say("job_rack", { amt: amount(f.need, "qt", lang), slots: f.slots });
      case "flask":
        return say("job_flask", { amt, unit });
      case "trim":
        return say("job_trim", { amt });
      case "raft":
        return say("job_raft", { cap: f.cap });
      case "reel":
        return say("job_reel", { amt });
      case "chain": {
        const to = fitting(this.world, f.to);
        return say("job_chain", { from: unitName(to.tag.u, lang), to: unitName(to.unit, lang) });
      }
      default:
        return say(f.side ? `job_${f.side}` : "job_hook", { amt, unit });
    }
  }

  // ---------- the bench ----------
  build() {
    const w = this.world;
    const b = this.bench;
    if (!b || this.mode === "title") return;
    b.textContent = "";
    this.painters = [];
    this.payBtn.hidden = w.phase !== "down";
    this.payBtn.textContent = `▼ ${this.t("payOut")}`;
    this.$("frame").toggleAttribute("data-diving", w.phase === "down");
    b.hidden = !(w.phase === "deck" || (w.phase === "miss" && this.graded === "shown") || w.phase === "ledge");
    b.setAttribute("aria-label", this.t("bench"));
    this.note = el("p.say", { role: "status" });
    if (w.phase === "deck") this.deck(b);
    else if (w.phase === "miss") this.missCard(b);
    else if (w.phase === "ledge") this.ledgeCard(b);
    this.paint();
    this.measureCover();
    this.refreshHud();
    this.stage.reset();
  }

  deck(b) {
    const w = this.world;
    if (!w.d.fits.some((f) => f.id === this.tab)) this.tab = w.d.fits[0].id;
    this.$("frame").toggleAttribute("data-chain", this.tab === "chain");
    const marks = el("div.marks", { role: "group", "aria-label": this.t("tabs") });
    for (const f of w.d.fits) {
      const kind = kindOf(f);
      const state = el("i");
      const tab = el("button.tab", { type: "button", "data-spot": kind, on: { click: () => {
        this.tab = f.id;
        this.line = "";
        this.build();
        this.bench.querySelector(".tab[aria-pressed=true]")?.focus();
      } } }, svg(ICON[kind]), el("span", null, this.t(`tab_${kind}`)), state);
      tab.setAttribute("aria-pressed", String(f.id === this.tab));
      this.painters.push(() => {
        const ok = !missing(this.world, f);
        state.textContent = ok ? "✓" : "…";
        tab.classList.toggle("done", ok);
        tab.setAttribute("aria-label", `${this.t(`tab_${kind}`)}: ${this.t(ok ? "set" : "open")}`);
      });
      marks.append(tab);
    }
    const f = fitting(w, this.tab);
    const body = el(`div.fit.of-${f.kind}`, null, el("p.job", null, this.job(f)));
    this.wheel = null;
    this[`fit_${f.kind}`]?.(body, f) ?? this.fit_value(body, f);
    const lever = el("button.lever", { type: "button", on: { click: () => this.lever() } }, el("i"), this.t("lever"));
    this.painters.push(() => lever.classList.toggle("ready", this.world.d.fits.every((x) => !missing(this.world, x))));
    const keys = this.keypad();
    b.append(marks, this.wheel || "", el("div.rig", null, body, this.note), el("div.foot", null, keys || "", lever));
    this.pinned = "";
  }

  paint() {
    for (const p of this.painters || []) p();
    this.paintNote();
  }
  paintNote() {
    if (!this.note) return;
    this.note.textContent = this.line;
    this.note.hidden = !this.line;
    // On a small screen the controls scroll: what was just said is brought into sight.
    if (this.line) this.note.scrollIntoView({ block: "nearest" });
  }

  plate(text) {
    return el("p.plate", null, text);
  }

  /** A winding wheel, a number window and (on a touch screen) its keys. */
  number(label, get, put) {
    const coarse = this.coarse.matches;
    const input = el("input", { type: "text", inputmode: coarse ? "none" : "decimal", autocomplete: "off", spellcheck: "false", maxlength: "10", "aria-label": label, value: get() });
    const write = (v) => {
      input.value = v;
      put(v);
    };
    input.addEventListener("input", () => put(input.value));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") this.lever();
      const step = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
      if (step) {
        e.preventDefault();
        turn(step);
      }
    });
    const turn = (by) => {
      const v = Number(input.value.replace(",", ".")) || 0;
      const next = Math.max(0, Math.round((v + by) * 1000) / 1000);
      write(next ? String(next) : "");
      this.audio.sfx("tick");
    };
    const wheel = el("div.wheel", { tabindex: "0", role: "spinbutton", "aria-label": this.t("wheel") }, el("i"), el("b"));
    let angle = 0;
    let last = null;
    let big = false;
    let held = 0;
    const at = (e) => {
      const r = wheel.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      return { a: (Math.atan2(y, x) * 180) / Math.PI, far: Math.hypot(x, y) / (r.width / 2) };
    };
    wheel.addEventListener("pointerdown", (e) => {
      const p = at(e);
      last = p.a;
      big = p.far > 0.62;
      held = 0;
      wheel.setPointerCapture(e.pointerId);
    });
    wheel.addEventListener("pointermove", (e) => {
      if (last === null) return;
      const p = at(e);
      const d = ((p.a - last + 540) % 360) - 180;
      last = p.a;
      held += d;
      angle += d;
      wheel.style.setProperty("--turn", `${angle}deg`);
      while (Math.abs(held) >= 18) {
        turn(Math.sign(held) * (big ? 10 : 1));
        held -= Math.sign(held) * 18;
      }
    });
    for (const ev of ["pointerup", "pointercancel"]) wheel.addEventListener(ev, () => (last = null));
    wheel.addEventListener("keydown", (e) => {
      const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
      if (!step) return;
      e.preventDefault();
      turn(step);
      wheel.setAttribute("aria-valuetext", input.value || "0");
    });
    const rims = el("div.rims", null,
      ...[[10, "coarse", "+10"], [-10, "coarse", "−10"], [1, "fine", "+1"], [-1, "fine", "−1"]].map(([by, k, face]) =>
        el("button", { type: "button", "aria-label": `${this.t(k)} ${face}`, on: { click: () => turn(by) } }, face)));
    return { input, wheel, rims };
  }

  keypad() {
    if (!this.coarse.matches) return null;
    const pad = el("div.keys", { role: "group", "aria-label": this.t("keypad") });
    for (const k of ["1", "2", "3", "4", "5", "⌫", "6", "7", "8", "9", "0", "."])
      pad.append(el("button", { type: "button", "aria-label": k === "⌫" ? this.t("erase") : k, on: {
        pointerdown: (e) => e.preventDefault(),
        click: () => {
          const input = this.into?.isConnected ? this.into : this.bench.querySelector("input");
          if (!input) return;
          input.value = k === "⌫" ? input.value.slice(0, -1) : (input.value + k).slice(0, 10);
          input.dispatchEvent(new Event("input"));
          this.audio.sfx("tick");
        },
      } }, k));
    return pad;
  }

  joint(f) {
    if (!f.joint) return null;
    const row = el("div.joint", { role: "group", "aria-label": this.t("jointAsk") });
    for (const j of ["pin", "spring"]) {
      const btn = el(`button.${j}`, { type: "button", on: { click: () => {
        if (!this.graded && !this.world.set[f.id].joint) this.firstJoint(f, j);
        this.set({ type: "joint", id: f.id, joint: j });
      } } }, this.t(j));
      this.painters.push(() => btn.setAttribute("aria-pressed", String(this.world.set[f.id].joint === j)));
      row.append(btn);
    }
    return row;
  }
  /** Only the first choice on a joint says anything: a second try is free. */
  firstJoint(f, choice) {
    const key = `${this.world.dive}.${f.id}.${this.world.salts[this.world.dive]}`;
    this.joints ||= new Set();
    if (this.joints.has(key)) return;
    this.joints.add(key);
    const exact = f.kind !== "trim" && target(f.tag.v, f.tag.u, f.unit).exact;
    this.evidence.record({ level: this.level.id, lesson: this.level.lesson, mechanic: "close-joint", strand: "reasoning", ok: (choice === "pin") === exact, detail: { kind: "joint", choice } });
    this.persist();
  }
  fit_value(body, f) {
    const lang = this.lang;
    const chained = this.world.d.fits.some((x) => x.kind === "chain" && x.to === f.id);
    const label = this.t("amountIn", { unit: unitName(f.unit, lang) });
    const { input, wheel, rims } = this.number(label, () => this.world.set[f.id].text, (v) => this.set({ type: "text", id: f.id, text: v }));
    this.into = input;
    input.addEventListener("focus", () => (this.into = input));
    const onDrum = f.kind === "drum" && this.view.mode === "wide";
    if (onDrum) {
      wheel.classList.add("on-drum");
      wheel.dataset.spot = "wheel";
      this.wheel = wheel;
    }
    body.append(
      // With a chain on the dive, the facts are the links themselves: no extra plate.
      chained ? "" : this.plate(plateLine(f.tag.u, f.unit, lang)),
      el("div.winder", null, onDrum ? "" : wheel, el("div.amount", null, el("label", null, input, el("b", null, sym(f.unit, lang))), rims), this.joint(f) || ""),
    );
    return true;
  }

  stepper(name, get, change) {
    const out = el("output");
    this.painters.push(() => (out.textContent = String(get())));
    const btn = (by, key, face) => el("button", { type: "button", "aria-label": this.t(key, { what: name }), on: { click: () => change(by) } }, face);
    return el("div.stepper", null, el("span", null, name), btn(-1, "less", "−"), out, btn(1, "more", "+"));
  }

  fit_rack(body, f) {
    const slots = el("div.slots", { "aria-hidden": "true" });
    const used = el("p.used", { role: "status" });
    this.painters.push(() => {
      const { g, q } = this.world.set.rack;
      slots.textContent = "";
      for (let i = 0; i < f.slots; i++) slots.append(el(`i.${i < g ? "gal" : i < g + q ? "qt" : "free"}`));
      used.textContent = this.t("slotsUsed", { n: g + q, total: f.slots });
    });
    const row = (k, key) => this.stepper(this.t(key), () => this.world.set.rack[k], (by) => this.set({ type: "rack", k, by }));
    body.append(this.plate(plateLine("gal", "qt", this.lang)), slots, el("div.pair", null, row("g", "galFlask"), row("q", "qtFlask")), used);
    return true;
  }

  fit_trim(body, f) {
    const { input } = this.number(this.t("amountIn", { unit: unitName("lb", this.lang) }), () => this.world.set.trim.text, (v) => this.set({ type: "text", id: "trim", text: v }));
    this.into = input;
    body.append(
      this.plate(plateLine("kg", "lb", this.lang)),
      this.stepper(this.t("kgBlock"), () => this.world.set.trim.blocks, (by) => this.set({ type: "blocks", by: Math.max(-BLOCKS, by) })),
      el("p.sub", null, this.t("discs", { max: DISC_MAX })),
      el("div.winder", null, el("div.amount", null, el("label", null, input, el("b", null, "lb"))), this.joint(f) || ""),
    );
    return true;
  }

  fit_reel(body, f) {
    const row = el("div.reels", { role: "group", "aria-label": this.t("tab_reel") });
    f.reels.forEach((r, i) => {
      const btn = el("button", { type: "button", "aria-label": this.t("reel", { amt: amount(r.v, r.u, this.lang) }), on: { click: () => this.set({ type: "reel", i }) } },
        svg(ICON.reel), el("b", null, `${this.n(r.v)} ${sym(r.u, this.lang)}`));
      this.painters.push(() => btn.setAttribute("aria-pressed", String(this.world.set.reel.pick === i)));
      row.append(btn);
    });
    body.append(row);
    return true;
  }

  fit_raft(body, f) {
    const row = el("div.chests", { role: "group", "aria-label": this.t("tab_raft") });
    f.chests.forEach((c, i) => {
      const text = `${this.n(c.v)} ${c.u}`;
      const btn = el("button", { type: "button", "aria-label": this.t("chest", { amt: amount(c.v, c.u, this.lang) }), on: { click: () => this.set({ type: "chest", i }) } },
        svg('<rect x="6" y="15" width="28" height="19" rx="3" fill="#8a5a34"/><rect x="4" y="9" width="32" height="8" rx="4" fill="#e6b455"/><rect x="17" y="14" width="6" height="9" fill="#f6d29a"/>'), el("b", null, text));
      this.painters.push(() => btn.setAttribute("aria-pressed", String(this.world.set.raft.pick.includes(i))));
      row.append(btn);
    });
    body.append(this.plate(plateLine("kg", "lb", this.lang)), row);
    return true;
  }

  fit_chain(body, f) {
    const lang = this.lang;
    const to = fitting(this.world, f.to);
    const rail = el("div.rail");
    const status = el("p.used", { role: "status" });
    const half = (l, i, name, unit) => {
      const value = this.world.set.chain.links[i][name];
      const input = el("input", {
        type: "text", inputmode: this.coarse.matches ? "none" : "decimal", autocomplete: "off", maxlength: "8", value,
        "aria-label": this.t(name === "top" ? "linkTop" : "linkBottom", { n: i + 1, unit: unitName(unit, lang) }),
      });
      input.addEventListener("input", () => {
        this.set({ type: "number", i, half: name, text: input.value });
      });
      input.addEventListener("focus", () => (this.into = input));
      input.addEventListener("keydown", (e) => e.key === "Enter" && this.lever());
      return el(`label.${name}`, null, input, el(`b.u-${unit}`, null, sym(unit, lang)));
    };
    const rows = () => {
      rail.textContent = "";
      const c = chainState(this.world);
      rail.append(el("div.tagend", null, el("b", null, `${this.n(to.tag.v)} ${sym(to.tag.u, lang)}`), el("span", null, "×")));
      c.links.forEach((l, i) => {
        const tool = (kind, key, face) => el("button", { type: "button", "aria-label": this.t(key, { n: i + 1 }), on: { click: () => {
          this.set({ type: kind, i });
          rows();
          (rail.querySelectorAll(`.link [data-k="${kind}"]`)[i] || rail.parentElement.querySelector(".tray button"))?.focus();
        } } }, face);
        const turn = tool("flip", "linkTurn", "⇅");
        turn.dataset.k = "flip";
        const off = tool("unlink", "linkOff", "✕");
        off.dataset.k = "unlink";
        const node = el("div.link", null, half(l, i, "top", l.top), half(l, i, "bot", l.bottom), el("div.tools2", null, turn, off));
        node.addEventListener("keydown", (e) => {
          if (e.code === "KeyR") {
            e.preventDefault();
            turn.click();
          }
        });
        rail.append(node);
      });
      rail.append(el("div.tagend", null, el("span", null, "→"), el("b", null, sym(to.unit, lang))));
    };
    const tray = el("div.tray", { role: "group", "aria-label": this.t("plates") });
    boardLines(f.plates, lang).forEach((line, plate) => {
      const [a, b] = f.plates[plate];
      tray.append(el("button", { type: "button", "aria-label": this.t("linkAdd", { plate: line }), on: { click: () => {
        if (this.world.set.chain.links.length >= LINKS) return;
        this.set({ type: "link", plate, flip: (this.world.salts[this.world.dive] + plate) % 2 === 1 });
        rows();
        this.paint();
      } } }, el("b", null, `${sym(a, lang)} · ${sym(b, lang)}`), el("span", null, line)));
    });
    this.painters.push(() => {
      const c = chainState(this.world);
      // Nothing here says whether the units cancel: the lamp does, after the lever.
      status.textContent = c.links.length ? "" : this.t("noLinks");
      status.hidden = c.links.length > 0;
    });
    rows();
    body.append(tray, rail, status);
    return true;
  }

  lever() {
    const w = this.world;
    if (w.phase !== "deck" || this.mode !== "play") return;
    const open = w.d.fits.find((f) => missing(w, f));
    if (open) {
      const key = missing(w, open);
      if (this.tab !== open.id) {
        this.tab = open.id;
        this.build();
      }
      this.line = this.t(key);
      this.audio.sfx("tick");
      this.paint();
      this.bench.querySelector(".fit input, .fit button")?.focus();
      return;
    }
    const words = (lang) =>
      w.d.fits.map((f) => {
        const s = w.set[f.id];
        if (f.kind === "rack") return `${s.g} gal + ${s.q} qt`;
        if (f.kind === "reel") return `${show(f.reels[s.pick].v, lang)} ${f.reels[s.pick].u}`;
        if (f.kind === "raft") return s.pick.map((i) => `${show(f.chests[i].v, lang)} ${f.chests[i].u}`).join(" + ");
        if (f.kind === "chain") return chainState(w).links.map((l) => `${show(l.t, lang)} ${l.top}/${show(l.b, lang)} ${l.bottom}`).join(" × ");
        if (f.kind === "trim") return `${s.blocks} × 5 kg + ${s.text} lb`;
        return `${s.text} ${f.unit}`;
      }).join(", ");
    const mechanic = w.d.fits.some((f) => f.kind === "chain") ? "chain-ratios" : { drum: "wind-cable", glass: "wind-cable", hook: "load-ballast", trim: "load-ballast", raft: "choose-raft", rack: "fill-air", flask: "fill-air" }[w.d.fits[w.d.fits.length - 1].kind];
    // From the first turn of the drum these numbers are spoken for.
    const seen = this.seen(this.level.id);
    seen[w.dive] = w.salts[w.dive] + 1;
    this.persist();
    this.line = "";
    this.graded = null;
    this.caption = null;
    this.$("caption").hidden = true;
    this.decide("dive", { en: words("en"), es: words("es") }, { type: "lever" }, { mechanic, lesson: this.level.lesson, support: this.misses ? "retry" : undefined });
    this.build();
    this.canvas.focus({ preventScroll: true });
  }

  missCard(b) {
    const w = this.world;
    const hints = el("div.hints");
    const lines = hintLines({ world: w, id: culprit(w, w.result), lang: this.lang, say: (k, v) => this.t(k, v) });
    let k = 0;
    const ask = action(this.t("hint"), () => {
      hints.append(el("p.hintbox", { role: "status" }, lines[k]));
      this.support(k ? "hint-step" : "hint-method");
      if (++k >= lines.length) ask.remove();
      else ask.textContent = this.t("hintMore");
      this.measureCover();
    }, ".ghost2");
    const up = action(this.t("windUp"), () => this.windUp(), ".lever.ready");
    b.append(el("div.ribbon", null, this.note, hints, el("div.row", null, ask, up)));
  }
  windUp() {
    this.graded = null;
    this.line = this.t("dealt");
    this.act({ type: "windup" }, "Wound up", "Recogió");
    this.build();
    this.bench.querySelector(".tab")?.focus();
  }

  ledgeCard(b) {
    const w = this.world;
    const scene = w.d.scene;
    const up = action(this.t("haul"), () => {
      this.line = "";
      this.act({ type: "take", i: 0 }, "Came back up", "Subió");
      this.graded = null;
      this.tab = "";
      this.build();
      if (this.world.phase !== "done") this.bench.querySelector(".tab")?.focus();
    }, ".lever.ready");
    b.append(el("div.ribbon", null, this.note, el("p.story", null, this.t(`s_${scene}`)), el("div.row.takes", null, up)));
  }

  // ---------- reach ----------
  interactable() {
    return null;
  }
  interact() {}
  nextStop(w) {
    if (w.phase !== "down") return null;
    return { id: "bottom", what: this.t("payOut"), x: 0, y: w.stop };
  }
  travel() {
    this.support("guided-travel");
    this.act({ type: "travel" });
    this.stage.reset();
  }

  // ---------- events ----------
  handle(e) {
    if (e.type === "outcome") {
      this.graded = "soon";
      if (!e.ok) this.misses++;
      this.input.lift(IN.DOWN);
    }
    super.handle(e);
  }
  onEvent(e) {
    switch (e.type) {
      case "grind":
        this.line = this.t("grind");
        this.audio.sfx("strain");
        this.paintNote();
        break;
      case "seat":
      case "launch":
        this.audio.sfx(e.type === "seat" ? "land" : "dash");
        break;
      case "outcome": {
        this.build();
        // Let the sea finish saying it before the bench slides back.
        const show_ = () => {
          if (this.graded !== "soon") return;
          this.graded = "shown";
          this.caption = null;
          this.$("caption").hidden = true;
          this.build();
          this.bench.querySelector(e.ok ? ".takes button" : ".lever")?.focus();
        };
        if (this.reduced) show_();
        else this.later(e.ok ? 1.6 : 2.6, show_);
        break;
      }
      case "checkpoint":
        this.persist();
        break;
      case "deck":
        this.stage.reset();
        break;
    }
  }

  // ---------- drawing ----------
  drawBackdrop() {}
  draw(ctx, w, t) {
    const dt = Math.max(0, Math.min(0.05, t - this.lastT));
    this.lastT = t;
    const v = this.view;
    const cover = this.camera.cover;
    this.stage.draw(ctx, w, t, dt, {
      W: v.W, H: v.H, vw: Math.max(160, v.W - cover.r), vh: Math.max(120, v.H - cover.b),
      calm: this.reduced, low: this.lowfx || this.plain, anchor: this.anchor,
      deck: this.deckShot, open: this.mode === "play" || this.mode === "pause",
      mood: this.line === this.t("grind") ? "gasp" : "calm",
    });
    this.pinUp();
  }
}

define("ewl-fathom", Fathom);
