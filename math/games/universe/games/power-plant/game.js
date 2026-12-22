// POWER PLANT — exponents and the order of operations, made of light (6-3 and 6-4).
//
// One beam leaves the lighthouse. A prism of 3 splits every beam that reaches it into
// three, so four of them make 3 × 3 × 3 × 3 lights, and each light belongs to one window
// of the town. On the brass rail an expression is a row of parts, and the parts always
// slide into the beam in the true order of operations.

import { el } from "../../runtime/chrome.js";
import { action } from "../../runtime/controls.js";
import { Hands } from "../../runtime/hands.js";
import * as panels from "../../runtime/panels.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { CATALOG } from "./catalog.js";
import { createWorld, LEVELS, TOWN } from "./levels.js";
import { face, kindOf, parseWhole, show, sup } from "./math.js";
import { along, axisX, axisY, cellAt, countAt, gapAt, place, targets, winX, winY } from "./place.js";
import { drawScene, Stage } from "./render.js";
import { holes, isLast, mechanicOf, partsFor, passes, plan, refuse, ringTo, round, rules, written } from "./rules.js";
import { STRINGS } from "./strings.js";
import { CSS, FACE } from "./style.js";

const LESSONS = ["6-3", "6-4"];
const power = (p) => face(p.join("^"));
const SOUND = { lamp: "pickup", split: "glass", copy: "metal", join: "pickup", shade: "wood", share: "creak" };

class PowerPlant extends UniverseGame {
  static def = {
    id: "power-plant",
    title: { en: "POWER PLANT", es: "PLANTA DE ENERGÍA" },
    tagline: {
      en: "One beam, a row of prisms, a whole town to light. Every prism splits every beam. Build the power and pull the lever.",
      es: "Un rayo, una fila de prismas y todo un pueblo por iluminar. Cada prisma divide todos los rayos. Arma la potencia y baja la palanca.",
    },
    bed: "plant",
    lessons: LESSONS,
    uses: {},
    concepts: [],
    levels: CATALOG,
    mechanics: [
      { id: "stand-prisms", action: "stand prisms in the beam", relationship: "n prisms of b make b × b × ... = bⁿ beams", stateChange: "every beam splits at every prism", visible: "as many windows light up as there are beams; the rest stay dark, or extra beams wake the gulls", evidence: "accuracy decision; tag for base times exponent" },
      { id: "engrave-plate", action: "write a base and an exponent", relationship: "the exponent counts equal factors", stateChange: "the crew stands that many prisms of that kind", visible: "the row the plate asked for lights the town, or not", evidence: "accuracy decision; tag for base times exponent" },
      { id: "place-parts", action: "put numbers or signs in the gaps of a rail", relationship: "powers, then × and ÷, then + and −", stateChange: "parts enter the beam in the true order", visible: "the light changes step by step until it reaches the town", evidence: "accuracy decision; tag for left to right" },
      { id: "slide-ring", action: "move the ends of the ring", relationship: "grouping symbols go first", stateChange: "what the ring holds becomes one number", visible: "the same parts light a different number of windows", evidence: "accuracy decision; tag for left to right" },
      { id: "write-rail", action: "write a whole expression for a story", relationship: "groups × size, then more or fewer", stateChange: "the rail runs the expression", visible: "every lamp in the story finds its window, or not", evidence: "accuracy decision" },
      { id: "open-windows", action: "open as many windows as an expression will light", relationship: "one expression has one value", stateChange: "the rail runs and its beams fly to the open windows", visible: "open windows stay dark, or beams find no window", evidence: "accuracy decision; tags for left to right and for base times exponent" },
    ],
  };

  static strings = STRINGS;

  constructor() {
    super();
    // A saved spot from the game that stood here before has another kind of world.
    if (this.save.checkpoint && !String(this.save.checkpoint.snapshot).includes('"game":2')) this.save.checkpoint = null;
    this.rules = rules;
    this.stage = new Stage();
    this.note = "";
    this.tip = 0;
    this.v = { stage: this.stage, held: null, n: -1, be: null, mode: "title", reduced: false, lowfx: false, contrast: false, boats: 0, text: this.t.bind(this) };
    const css = new CSSStyleSheet();
    css.replaceSync(CSS);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, css];
    const svg = this.shadowRoot.querySelector("svg.fWren");
    if (svg) svg.innerHTML = FACE;
    this.bar = el("section.bar", { id: "bar", hidden: true });
    this.$("panel").before(this.bar);
    this.canvas.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || this.mode !== "play") return;
      e.preventDefault();
      if (!e.repeat) this.main();
    });
    this.relayout();
  }
  connectedCallback() {
    super.connectedCallback();
    this.hands = new Hands(this, {
      targets: (w) => targets(w, this.at(w)),
      grab: (id, p) => this.grab(id, p),
      move: (id, p) => this.drag(id, p),
      drop: (id, p, undo) => this.drop(id, p, undo),
      tap: (id, p) => this.tapped(id, p),
      gesture: (w) => this.gesture(w),
    });
  }
  disconnectedCallback() {
    this.hands?.dispose();
    super.disconnectedCallback();
  }
  at(w) {
    return place(this.view, w, this.mode === "title");
  }
  /** Outcome lines carry a second sentence by name, so it is translated here. */
  t(key, vars) {
    return super.t(key, vars?.more ? { ...vars, more: super.t(vars.more) } : vars).trim();
  }

  // ---------- the shell, for a game without a hero ----------
  relayout() {
    super.relayout();
    this.$("touch").hidden = true;
    if (this.subject) this.camera.setBounds(0, 0, this.view.W, this.view.H);
    if (this.bar && this.mode === "play") this.refreshBar();
  }
  bounds() {
    return { x: 0, y: 0, w: this.view.W, h: this.view.H };
  }
  focus(w) {
    return { x: w.n + w.b * 10 + w.e + w.row.length * 100 + w.sel * 1000, y: 0, set: `${w.cells}|${w.ring}` };
  }
  aim() {
    return { x: this.camera.viewW / 2, y: this.camera.viewH * 0.56, face: 0 };
  }
  titleShot() {
    const { W, H } = this.view;
    return { x: W / 2, y: H / 2, zoom: 1, fx: 0.5, fy: 0.5 };
  }
  progress(w) {
    return [w.solved, w.rounds.length];
  }
  toast(text) {
    if (text !== this.t("checkpointHit")) super.toast(text);
  }

  // ---------- worlds and fresh numbers ----------
  dealsOf(index) {
    const n = this.save.objects?.runs?.[LEVELS[index].id] | 0;
    return n && (this.seed % 9973) + n;
  }
  bump(index) {
    const runs = ((this.save.objects ||= {}).runs ||= {});
    runs[LEVELS[index].id] = (runs[LEVELS[index].id] | 0) + 1;
    this.save.objects.used = { ...this.save.objects.used, [LEVELS[index].id]: 0 };
  }
  /** How many deals of each round a miss has used up. Kept apart from the world: a rewind cannot undo it. */
  missed(index) {
    return LEVELS[index].slots.map((_, i) => this.save.objects?.deals?.[`${LEVELS[index].id}/${i}`] | 0);
  }
  spend() {
    const w = this.world;
    const deals = ((this.save.objects ||= {}).deals ||= {});
    const key = `${this.level.id}/${w.at}`;
    deals[key] = Math.max(deals[key] | 0, (w.go?.[w.at] | 0) + 1);
  }
  createWorld(index, seed) {
    return createWorld(index, seed, this.dealsOf(index), this.missed(index));
  }
  /** A saved or rewound spot may hold numbers already missed: they are dealt again. */
  freshen() {
    const w = this.world;
    const go = this.missed(this.levelIndex);
    if (w.over || w.phase !== "set" || !go.some((n, i) => i >= w.at && n > (w.go?.[i] | 0))) return;
    this.timeline.mark("travel", { en: STRINGS.en.newNumbers, es: STRINGS.es.newNumbers }, { type: "redeal", go });
    this.timeline.resolve({ ok: true, key: "" });
    this.subject.drain(this.events);
    for (let i = 0; i < this.events.length; i++) this.handle(this.events[i]);
    this.events.length = 0;
    this.keep();
  }
  previewLevel(index) {
    super.previewLevel(index);
    this.letGo();
    this.stage?.reset();
  }
  startLevel(index, checkpoint = null) {
    if (!checkpoint && this.save.objects?.used?.[LEVELS[index].id]) this.bump(index);
    super.startLevel(index, checkpoint);
  }
  newNumbers() {
    this.bump(this.levelIndex);
    this.save.checkpoint = null;
    super.startLevel(this.levelIndex);
  }
  letGo() {
    this.note = "";
    this.tip = 0;
    if (!this.v) return;
    this.v.held = null;
    this.v.n = -1;
    this.v.be = null;
  }
  onLevelStart() {
    this.v.boats = this.save.completed.length;
    this.greet();
    this.freshen();
    this.refreshBar();
  }
  greet() {
    const w = this.world;
    const k = round(w);
    const key = {
      build: k.way ? (k.way > 1 ? "hWay2" : "hWay") : k.plate ? "hPlate" : w.at ? "hBuild2" : "hBuild",
      write: k.row ? (k.row.length > 1 ? "hWrite" : "hOne") : "hFree",
      fill: "hFill",
      ring: "hRing",
      order: k.story === "pairs" ? "hRingToo" : "hOrder",
      guess: k.ring ? "hGuessRing" : LEVELS[w.level].slots[w.at] === "swapB" ? "hSwap" : "hGuess",
    }[k.k];
    this.say("wren", this.t(key), "curious");
  }
  onRewind() {
    this.letGo();
    this.stage.reset();
    this.freshen();
    this.keep();
    this.refreshBar();
  }
  keep() {
    if (this.mode !== "play" || this.world.over) return;
    this.save.checkpoint = { level: this.levelIndex, id: `r${this.world.at}`, snapshot: this.subject.snapshot() };
    this.persist();
  }

  // ---------- level select: lessons first, then that lesson's levels ----------
  openVeil(node, cls = "") {
    if (this.bar) this.bar.hidden = cls === "title" || this.mode === "done" || this.mode === "title";
    if (cls === "title") node.querySelector('[role="group"]')?.replaceWith(this.levelPicker());
    if (this.mode === "done") node.querySelector(".row")?.append(action(this.t("newNumbers"), () => this.newNumbers()));
    super.openVeil(node, cls);
  }
  levelPicker() {
    const here = this.level.lesson;
    const { levels } = this.def;
    const pick = (label, on, i) =>
      el("button", { type: "button", "aria-pressed": String(on), on: { click: () => {
        this.levelIndex = i;
        this.previewLevel(i);
        panels.openTitle(this);
      } } }, label);
    let n = 0;
    return el(
      "div",
      null,
      el("div.row.center.lessons", { role: "group", "aria-label": this.t("lessons") }, LESSONS.map((l) => pick(this.t(`lesson${l}`), l === here, levels.findIndex((x) => x.lesson === l)))),
      el("div.row.center.levels", { role: "group", "aria-label": this.t("mapTitle") }, levels.map((lv, i) => (lv.lesson === here ? pick(`${this.save.completed.includes(lv.id) ? "✓ " : ""}${++n}. ${this.tx(lv.title)}`, i === this.levelIndex, i) : null))),
    );
  }
  interactable() {
    return null;
  }

  // ---------- actions ----------
  /** Setting a part is not a decision yet: it rewinds and replays, and is not listed. */
  act(a, quiet = false) {
    this.timeline.mark("travel", { en: "Set a part", es: "Puso una pieza" }, a);
    this.timeline.resolve({ ok: true, key: "" });
    this.subject.drain(this.events);
    for (let i = 0; i < this.events.length; i++) this.handle(this.events[i]);
    this.events.length = 0;
    this.keep();
    if (!quiet) this.refreshBar();
  }
  /** The one big button, whatever it does now. */
  main() {
    const w = this.world;
    if (w.phase === "run") return this.act({ type: "fast" });
    if (w.phase === "judged" && w.ok) return this.act({ type: "next" });
    if (w.phase === "judged") return this.act({ type: "again" });
    const no = refuse(this.world);
    if (no) {
      this.note = this.t(no);
      this.audio.sfx("tick");
      this.$("polite").textContent = this.note;
      return this.refreshBar();
    }
    this.note = "";
    const text = written(this.world);
    // Written down before anything is seen, so no reload or rewind brings these numbers back.
    if (!passes(this.world)) this.spend();
    this.decide("lever", { en: `Lever: ${text}`, es: `Palanca: ${text}` }, { type: "commit" }, { mechanic: mechanicOf(round(this.world)), lesson: this.level.lesson, support: this.world.misses ? "retry" : undefined });
    this.keep();
    this.refreshBar();
  }

  // ---------- hands ----------
  grab(id, p) {
    const w = this.world;
    if (w.phase === "judged") return;
    this.note = "";
    const h = (this.v.held = { id, v: null, x: p.x, y: p.y, x0: p.x, y0: p.y, from: -1, b: this.world.b, e: this.world.e });
    if (id.startsWith("part")) h.v = this.at(this.world).shelf[+id.slice(4)].v;
    else if (id.startsWith("row")) {
      h.from = +id.slice(3);
      h.v = this.world.row[h.from];
    } else if (id.startsWith("cell")) {
      h.from = +id.slice(4);
      h.v = this.world.cells[h.from];
    } else if (id === "town") this.v.n = countAt(this.at(this.world), p.x, p.y);
    this.audio.sfx("pickup", 0.5);
  }
  drag(id, p) {
    const h = this.v.held;
    if (!h) return;
    h.x = p.x;
    h.y = p.y;
    h.far = true;
    const w = this.world;
    const l = this.at(w);
    if (id === "town") {
      const n = countAt(l, p.x, p.y);
      if (n !== this.v.n) this.audio.sfx("tick", 0.4);
      this.v.n = n;
    } else if (id === "b" || id === "e") {
      const d = Math.round((h.y0 - p.y) / 15);
      const be = { b: id === "b" ? Math.max(1, Math.min(20, h.b + d)) : h.b, e: id === "e" ? Math.max(1, Math.min(9, h.e + d)) : h.e };
      if (be.b !== this.v.be?.b || be.e !== this.v.be?.e) this.audio.sfx("tick", 0.6);
      this.v.be = be;
    } else if (id === "open" || id === "close") h.ring = ringTo(w, id, cellAt(l, p.x));
  }
  inBeam(l, p) {
    return l.wide ? p.y < l.shelf[0].y - 14 && p.x > l.lamp.x : p.x < l.shelf[0].x - 10;
  }
  drop(id, p, undo) {
    const h = this.v.held;
    const w = this.world;
    const l = this.at(w);
    const { n, be } = this.v;
    this.v.held = null;
    this.v.n = -1;
    this.v.be = null;
    if (!h || undo) return;
    if (id === "town") return this.act({ type: "n", n });
    if (be) return this.act({ type: "be", ...be });
    if (id === "open" || id === "close") return h.ring !== undefined && this.act({ type: "ring", ring: h.ring });
    if (round(w).k === "build") {
      if (h.from < 0 && this.inBeam(l, p)) this.act({ type: "add", v: h.v });
      else if (h.from >= 0 && !(l.wide ? Math.abs(p.y - l.lamp.y) < 120 : Math.abs(p.x - l.lamp.x) < 130)) this.act({ type: "take", i: h.from });
      return;
    }
    const i = gapAt(w, l, p.x, p.y, kindOf(h.v) === "o");
    if (i >= 0 && i !== h.from) this.act({ type: "cell", i, v: h.v, from: h.from });
    else if (i < 0 && h.from >= 0) this.act({ type: "cell", i: h.from, v: null });
  }
  /** A tap does the plain thing: a part goes to the first free place, a set part comes back. */
  tapped(id, p) {
    const w = this.world;
    const k = round(w);
    if (w.phase !== "set") return;
    if (id === "town") return this.act({ type: "n", n: countAt(this.at(w), p.x, p.y) });
    if (id === "b" || id === "e") return this.bar.querySelector(`[data-k="${id}"]`)?.focus({ preventScroll: true });
    if (id.startsWith("row")) return this.act({ type: "take", i: +id.slice(3) });
    if (id.startsWith("cell")) return this.act({ type: "cell", i: +id.slice(4), v: null });
    if (!id.startsWith("part")) return;
    const { v } = this.at(w).shelf[+id.slice(4)];
    if (k.k === "build") return this.act({ type: "add", v });
    const i = holes(w).find((j) => w.cells[j] === null && partsFor(k, j).includes(v));
    if (i !== undefined) this.act({ type: "cell", i, v });
  }
  gesture(w) {
    if (w.phase !== "set" || this.bar.contains(this.shadowRoot.activeElement)) return null;
    const k = round(w);
    const l = this.at(w);
    const mid = (s) => ({ x: s.x + s.w / 2, y: s.y + s.h / 2 });
    if (k.k === "build") {
      if (w.row.length) return null;
      const u = along(l, k.room, 1);
      return { ...mid(l.shelf[0]), tx: axisX(l, u, 0), ty: axisY(l, u, 0) };
    }
    if (k.k === "write") return w.b ? null : { x: l.plate.x - 32, y: l.plate.y + 22, tx: l.plate.x - 32, ty: l.plate.y - 40 };
    if (k.k === "guess") return w.n ? null : { x: winX(l, 0), y: winY(l, 0), tx: winX(l, l.town.cols + 3), ty: winY(l, l.town.cols + 3) };
    if (k.k === "ring") return w.ring ? null : { x: l.rail.x[0] - 10, y: l.rail.up, tx: l.rail.x[2] - 10, ty: l.rail.up };
    const i = holes(w).find((j) => w.cells[j] === null);
    const part = i === undefined ? null : l.shelf.findLast((s) => partsFor(k, i).includes(s.v));
    return part && holes(w).every((j) => w.cells[j] === null) ? { ...mid(part), tx: l.rail.x[i] + l.rail.w[i] / 2, ty: l.rail.up } : null;
  }

  // ---------- the bar: everything again as native controls ----------
  refreshBar() {
    const bar = this.bar;
    if (!bar || !this.subject || this.mode === "title" || this.mode === "done") return;
    const w = this.world;
    const k = round(w);
    const inBar = bar.contains(this.shadowRoot.activeElement);
    const held = this.shadowRoot.activeElement?.dataset?.k;
    bar.hidden = false;
    bar.textContent = "";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", this.t("barTitle"));
    const add = (...kids) => bar.append(...kids.filter(Boolean));
    const btn = (key, label, fn, cls = "", aria = "") => {
      const b = action(label, fn, cls);
      b.dataset.k = key;
      if (aria) b.setAttribute("aria-label", aria);
      return b;
    };
    if (this.note) add(el("p.bad", { role: "status" }, this.note));
    const done = w.phase === "judged";
    if (done && !w.hid) add(this.trail(w));
    if (w.phase === "run") add(btn("go", this.t("skip"), () => this.main()));
    else if (done && w.ok) add(btn("go", this.t(w.owe > 1 ? "goRail" : w.at + 1 < w.rounds.length ? "goNext" : "goLast"), () => this.main(), ".gold"));
    else {
      if (!done) this.controls(add, btn, w, k);
      if (w.misses && this.tip < 2) add(btn("hint", this.t(this.tip ? "stepHint" : "hint"), () => this.openTip()));
      if (this.tip) add(el("p.tip", { role: "status" }, this.tipText(k)));
      add(btn("go", this.t(done ? "goAgain" : "lever"), () => this.main(), ".gold.go"));
    }
    if (inBar) (bar.querySelector(`[data-k="${held}"]`) || bar.querySelector('[data-k="go"]'))?.focus({ preventScroll: true });
  }
  controls(add, btn, w, k) {
    const less = (what, n, fn, key) => btn(key, `−${n > 1 ? n : ""}`, fn, "", this.t("lessOf", { what, n }));
    const more = (what, n, fn, key) => btn(key, `+${n > 1 ? n : ""}`, fn, "", this.t("moreOf", { what, n }));
    const entry = (key, what, value, max, put) =>
      el("input", { type: "text", inputmode: "numeric", autocomplete: "off", maxlength: String(max), "aria-label": what, "data-k": key, value: value || "", on: {
        input: (e) => {
          e.target.value = e.target.value.replace(/\D/g, "").slice(0, max);
          this.note = "";
          this.act(put(parseWhole(e.target.value, 0)), true);
          // The town has only so many windows: the box shows what was opened.
          if (key === "n" && Number(e.target.value) > TOWN) e.target.value = String(TOWN);
        },
        keydown: (e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          this.main();
        },
      } });
    if (k.k === "build") {
      const set = el("div.set");
      k.sup.forEach((n, i) => set.append(btn(`add${i}`, `+ ${n}`, () => this.act({ type: "add", v: n }), "", this.t("addPrism", { n }))));
      const out = btn("out", this.t("takeOut"), () => this.act({ type: "take", i: this.world.row.length - 1 }));
      out.disabled = !w.row.length;
      return add(set, out);
    }
    if (k.k === "write") {
      const dial = (key, what, max) => {
        const go = (d) => () => this.act({ type: "be", b: this.world.b, e: this.world.e, [key]: Math.max(1, Math.min(max, this.world[key] + d)) });
        return el("div.set", null, el("span", { "aria-hidden": "true" }, what), less(what, 1, go(-1), `${key}-`), entry(key, what, w[key], key === "b" ? 2 : 1, (n) => ({ type: "be", b: this.world.b, e: this.world.e, [key]: n })), more(what, 1, go(1), `${key}+`));
      };
      return add(dial("b", this.t("base"), 99), dial("e", this.t("exponent"), 9));
    }
    if (k.k === "guess") {
      const what = this.t("windows");
      const go = (d) => () => this.act({ type: "n", n: Math.max(0, Math.min(TOWN, this.world.n + d)) });
      const put = (n) => ({ type: "n", n: Math.min(TOWN, n) });
      return add(el("div.set", null, el("span", { "aria-hidden": "true" }, what), less(what, 10, go(-10), "n--"), less(what, 1, go(-1), "n-"), entry("n", what, w.n, 3, put), more(what, 1, go(1), "n+"), more(what, 10, go(10), "n++")));
    }
    if (k.k === "fill" || k.k === "order") {
      const set = el("div.set");
      holes(w).forEach((i, g) => {
        const s = el("select", { "aria-label": this.t("gap", { i: g + 1 }), "data-k": `c${i}`, on: { change: (e) => this.act({ type: "cell", i, v: partsFor(k, i)[+e.target.value] ?? null }) } }, el("option", { value: "-1", "aria-label": this.t("empty") }, "–"), partsFor(k, i).map((p, j) => el("option", { value: String(j), selected: p === w.cells[i] }, face(p))));
        set.append(s);
      });
      add(set);
    }
    if (k.k === "ring" || k.k === "order") {
      const go = (end, d) => () => {
        const now = this.world;
        const at = (now.ring || [0, now.cells.length - 1])[end === "open" ? 0 : 1];
        for (let i = at + d; i >= 0 && i < now.cells.length; i += d) {
          const r = ringTo(now, end, i);
          if (String(r) !== String(now.ring) && (r || [0, now.cells.length - 1])[end === "open" ? 0 : 1] !== at) return this.act({ type: "ring", ring: r });
        }
      };
      for (const [end, sign] of [["open", "("], ["close", ")"]]) {
        const what = this.t(end === "open" ? "ringOpen" : "ringClose");
        add(el("div.set", null, btn(`${end}-`, "◀", go(end, -1), "", this.t("left", { what })), el("span", { "aria-hidden": "true" }, sign), btn(`${end}+`, "▶", go(end, 1), "", this.t("right", { what }))));
      }
    }
  }
  /** What the station just did, as one line of mathematics. */
  trail(w) {
    const k = round(w);
    const res = plan(w);
    let text;
    if (k.k === "build" || k.k === "write") {
      const row = k.k === "build" ? w.row : Array(w.e).fill(w.b);
      const same = new Set(row).size === 1;
      text = `${same ? `${row[0]}${sup(row.length)} = ` : ""}${row.length > 1 ? `${row.join(" × ")} = ` : ""}${res.light}`;
    } else text = [show(w.cells, w.ring), ...res.steps.map((s) => s.after)].filter(Boolean).join(" = ");
    return el("p.trail", null, text);
  }
  /** The method first, then one worked step on numbers no town can ask for. */
  openTip() {
    this.tip++;
    this.support(this.tip > 1 ? "hint-step" : "hint-method");
    this.audio.sfx("open");
    this.refreshBar();
  }
  tipText(k) {
    const kind = k.k === "build" ? (k.plate ? "plate" : "build") : k.k === "write" && !k.row ? "free" : k.k;
    const keys = { build: ["tipBuild", "stepBuild"], plate: ["tipPlate", "stepPlate"], write: ["tipWrite", "stepWrite"], free: ["tipFree", "stepFree"], fill: ["tipFill", "stepFill"], ring: ["tipRing", "stepRing"], order: ["tipOrder", "stepOrder"], guess: ["tipGuess", "stepGuess"] };
    return this.t(keys[kind][this.tip - 1]);
  }

  // ---------- events ----------
  onEvent(e) {
    const w = this.world;
    const a = this.audio;
    const s = this.stage;
    const t = this.show.t;
    switch (e.type) {
      case "set":
        this.note = "";
        s.placed(e, t);
        a.sfx(e.what === "take" || e.v === null ? "tick" : e.what === "add" ? "glass" : "metal", 0.6);
        this.announce();
        this.follow();
        break;
      case "select":
        a.sfx("tick");
        break;
      case "full":
        this.note = this.t("full");
        a.sfx("wood");
        break;
      case "lever":
        s.lever(t);
        this.caption = null;
        this.$("caption").hidden = true;
        a.sfx("lock");
        a.sfx("machine-start", 0.6);
        break;
      case "part": {
        a.sfx(SOUND[s.partAt(w, e.i)?.op] || "glass", 0.55 + 0.08 * Math.min(5, e.i));
        if (e.last) this.cues.play(t, [[0.42, () => a.sfx("whoosh", 0.8)]]);
        break;
      }
      case "round":
        this.letGo();
        s.reset(t);
        if (!this.reduced) this.wipe.open(0.35, 0.5);
        if (e.fresh) this.say("wren", this.t("fresh"), "curious");
        else this.greet();
        if (e.again) this.keep();
        this.refreshHud();
        this.refreshBar();
        break;
      case "outcome":
        if (!e.ok) this.spend();
        s.judged(e, w, t);
        if (e.ok) {
          this.cheer(w);
          if (w.at === w.rounds.length - 1 && !(w.owe > 1)) (this.save.objects ||= {}).used = { ...this.save.objects?.used, [this.level.id]: 1 };
        } else if (e.key === "many" || e.key === "openFew") a.sfx("whoosh", 1, { size: "large" });
        this.refreshBar();
        break;
    }
  }
  /** Keys pressed on the picture change the world inside a tick; the bar follows. */
  follow() {
    if (!this.bar.contains(this.shadowRoot.activeElement)) this.refreshBar();
  }
  cheer(w) {
    const l = this.at(w);
    const x = l.town.x + l.town.w / 2;
    const y = l.town.y + l.town.h * 0.4;
    this.fx.burst("confetti", x, y, { count: isLast(w) ? 60 : 26, speed: 260, spread: 2.6 });
    this.fx.burst("spark", l.lamp.x, l.lamp.y, { count: 14, speed: 160, spread: 6 });
  }

  // ---------- words ----------
  objective(w) {
    const k = round(w);
    if (k.k === "build") return k.plate ? this.t("oPlate", { p: power(k.plate) }) : this.t(k.way ? (k.way > 1 ? "oWay2" : "oWay1") : "oLight", k);
    if (k.k === "write") return this.t(k.row ? "oWrite" : "oFree", k);
    if (k.k === "order") return this.t(k.story, { a: k.v.a, p: power([k.v.b, k.v.e]), c: k.v.c });
    if (k.k === "guess") return this.t("oGuess", { x: show(k.cells, k.ring) });
    return this.t(k.k === "fill" ? "oFill" : w.owe > 1 ? "oRingTwice" : "oRing", k);
  }
  describe(w) {
    const k = round(w);
    const out = [this.objective(w)];
    if (k.k === "build") out.push(w.row.length ? this.t("dRow", { list: w.row.join(", ") }) : this.t("dNoRow"));
    else if (k.k === "write") {
      if (k.row) out.push(this.t("dOld", { list: k.row.join(", ") }));
      out.push(this.t("dPlate", { b: w.b || "–", e: w.e || "–" }));
    } else {
      const gap = this.t("dGap");
      out.push(this.t("dRail", { x: w.cells.map((c, i) => `${w.ring?.[0] === i ? "(" : ""}${c === null ? gap : face(c)}${w.ring?.[1] === i ? ")" : ""}`).join(" ") }));
    }
    if (k.k === "guess") out.push(this.t("dOpen", { n: w.n }));
    if (w.phase === "judged" && !w.hid && !plan(w).err) out.push(this.t("dMade", { l: w.light }));
    return out.join(" ");
  }

  // ---------- drawing ----------
  drawBackdrop() {}
  draw(ctx, w, t) {
    const v = this.v;
    v.mode = this.mode;
    v.reduced = this.reduced;
    v.lowfx = this.lowfx;
    v.contrast = this.settings.contrast;
    drawScene(ctx, w, t, this.at(w), v);
  }
}

define("ewl-power-plant", PowerPlant);
