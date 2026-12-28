// FRACTION FOOD TRUCK — a real-time kitchen game about dividing fractions
// (6-1, 6-2, 6-9, 6-10, 6-11).
//
// A line of customers brings orders. Walk to the serving station, type the numbers, and
// the machine serves exactly those: every bowl full and the pot empty, every bowl under
// its line, or soup still in the pot. A missed order is gone, and the next customer has
// new numbers, so the way through is to work it out. No clock: customers wait.

import { el } from "../../runtime/chrome.js";
import { action } from "../../runtime/controls.js";
import * as panels from "../../runtime/panels.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { CATALOG, DOOR, FIRST, isOpen, LESSONS, migrateSave, openDoor, place } from "./catalog.js";
import { SPOT, spot } from "./food.js";
import { createWorld, FLOOR, LEVELS, STATIONS } from "./levels.js";
import { F, parse, text } from "./math.js";
import { ASKS, setOut, tooMany, typed } from "./orders.js";
import { CLEAR, draw, drawBackdrop, drawing, FEAST, feastSpot, Stage } from "./render.js";
import { isFinale, mechanicOf, missesOn, order, rules } from "./rules.js";
import { STRINGS } from "./strings.js";
import { TANK } from "./truck.js";
import { cookNote, hint, NOUNS, say, ticket, word } from "./words.js";

const SHEET = `
.lessons{margin:.4em 0}
.objective{font-size:max(16px,1.5cqw)}
.objective small,.frame[data-view] .objective small,.frame[data-view] .objective,.tools button,.frame .prompt,.frame[data-view=side] .titleblock .muted{font-size:14px}
.frame[data-view=wide] .objective{max-width:23cqw}
.frame[data-view=wide] .objective small{font-size:max(14px,1.05cqw)}
.panel .muted,.titleblock .muted,.panel .note{font-size:max(15px,.95em)}
.entry{display:grid;grid-template-columns:1fr 5.6em auto;gap:8px;align-items:center;font-weight:700}
.entry input{min-height:46px;width:100%;text-align:center;font:inherit;font-size:1.3em;font-weight:700;color:var(--glow);background:var(--navy);border:2px solid var(--navy3);border-radius:10px;padding:2px 4px}
.entry input:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.entry b{min-width:3.4em;color:var(--gold)}
.numpad{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.numpad button{padding:4px 0;min-width:0;font-size:19px}
.numpad .wide{grid-column:span 2}
.chalked{margin:0;padding:8px 14px;background:linear-gradient(160deg,#1e4440,#10302f);border:3px solid #9a6a3e;border-radius:6px;color:#f4ecd8;font-weight:700;font-size:1.1em}
.chalked small{display:block;color:var(--gold);font-size:15px}
.entries{display:grid;gap:8px}
.frame[data-view=stack] .entries,.frame[data-view=side] .entries{grid-template-columns:repeat(var(--n),minmax(0,1fr));align-items:end}
.frame[data-view=stack] .numpad,.frame[data-view=side] .numpad{margin-top:10px}
.frame[data-view=stack] .entries .entry,.frame[data-view=side] .entries .entry{grid-template-columns:minmax(0,1fr) auto;gap:6px}
.frame[data-view] .entry span{line-height:1.15}
.frame[data-view=stack] .entry span,.frame[data-view=side] .entry span{grid-column:1/-1;font-size:15px}
.frame[data-view=stack] .entry b,.frame[data-view=side] .entry b{min-width:0;font-size:14px}
.frame[data-view=stack] .entry input,.frame[data-view=side] .entry input{min-height:44px}
.frame[data-view=stack] .chalked,.frame[data-view=side] .chalked{padding:3px 10px;border-width:2px;font-size:16px}
.frame[data-view=stack] .tip,.frame[data-view=side] .tip{padding:2px 8px;font-size:15px;line-height:1.25}
.frame[data-view=stack] .rack,.frame[data-view=side] .rack{gap:4px}
.frame[data-view=stack] .chips,.frame[data-view=side] .chips{display:grid;grid-template-columns:repeat(4,1fr)}
.frame[data-view=stack] .say:empty,.frame[data-view=side] .say:empty{display:none}
.panel canvas.drawn{position:static;display:block;width:100%;max-width:300px;height:auto;aspect-ratio:250/106;margin:0 auto;border:3px solid #9a6a3e;border-radius:6px;background:#17393a}
.frame[data-view=stack] .panel canvas.drawn,.frame[data-view=side] .panel canvas.drawn{max-width:236px;border-width:2px}
.order{margin:0;font-size:1.1em;font-weight:700}
.say{min-height:1.4em;margin:0;color:#ffb08f;font-weight:700}
.tip{margin:0;border-left:4px solid var(--teal);padding:4px 10px;background:#0b2636}
:host([data-contrast]) .entry input,:host([data-contrast]) .chalked,:host([data-contrast]) .tip{background:#000;color:#fff}
`;

/** How far from the station the cook can still reach the lever. */
const REACH = 120;

class FractionFoodTruck extends UniverseGame {
  static def = {
    id: "fraction-food-truck",
    title: { en: "FRACTION FOOD TRUCK", es: "FOOD TRUCK DE FRACCIONES" },
    tagline: {
      en: "Every order is a division. Type your numbers, pull the lever, and see if the food comes out right.",
      es: "Cada pedido es una división. Escribe tus números, tira de la palanca y mira si la comida sale justa.",
    },
    bed: "kitchen",
    lessons: LESSONS,
    uses: {},
    /** The title's words stand on the left here: the window and the crew are on the right. */
    titleSide: "left",
    floor: "wood",
    concepts: [],
    levels: CATALOG,
    mechanics: [
      {
        id: "measurement-division",
        action: "type how many servings a batch makes",
        relationship: "servings = batch ÷ portion",
        stateChange: "the machine takes one portion per serving from the batch",
        visible: "every bowl full and the pot empty; every bowl under its line; or soup left",
        evidence: "accuracy decision; tags fraction-no-reciprocal and op-reversed-division",
      },
      {
        id: "share-division",
        action: "type how much goes in each of n servings",
        relationship: "each = batch ÷ n",
        stateChange: "each serving gets that amount, in turn",
        visible: "the last ones short, or food left over",
        evidence: "accuracy decision with the fraction",
      },
      {
        id: "division-remainder",
        action: "type the full servings, and what the leftover still needs",
        relationship: "whole part of batch ÷ portion; the remainder is an amount, not a serving",
        stateChange: "full servings poured; the rest stays, or the added batter fills one more",
        visible: "the leftover on the gauge, with its unit",
        evidence: "accuracy decision",
      },
      {
        id: "choose-size",
        action: "choose a ladle, or how many of two sizes, and how often it is used",
        relationship: "batch ÷ your size is a whole number; a·p + b·s = batch",
        stateChange: "the pour uses the chosen size",
        visible: "different right answers put different rows on the counter",
        evidence: "accuracy decision with both choices",
      },
      {
        id: "write-division",
        action: "write which amount is divided, and by what",
        relationship: "all of it ÷ one serving = all of it × the flipped serving",
        stateChange: "the vessel and the serving line are set to what was written",
        visible: "a tin that barely gets a drop, when the two are the wrong way around",
        evidence: "accuracy decision; tag op-reversed-division",
      },
    ],
  };

  static strings = STRINGS;

  rules = rules;
  said = {};
  asked = {};
  groups = false;
  stage = new Stage();
  widths = new Map();
  wraps = new Map();
  amounts = new Map();

  connectedCallback() {
    if (!this.started) {
      migrateSave(this.save);
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(SHEET);
      this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, sheet];
    }
    super.connectedCallback();
  }

  get food() {
    return this.subject?.world?.food || "soup";
  }

  /** Our own words know the food, its container and its unit; amounts arrive as fractions. */
  t(key, vars) {
    return key in STRINGS[this.lang] ? say(key, vars || {}, this.food, this.lang) : super.t(key, vars);
  }

  // ---------- fresh numbers ----------
  /**
   * Which line of customers this student gets: their own device picks it, so answers cannot
   * be passed along, and ?seed= picks the same line for everyone. Played again, it is new.
   */
  runOf(index) {
    const n = this.save.objects.runs?.[LEVELS[index].id] | 0;
    const given = new URLSearchParams(location.search).has("seed");
    this.save.objects.device ||= (crypto.getRandomValues(new Uint32Array(1))[0] >>> 8) + 1;
    return (given ? (this.seed % 9973) + 1 : this.save.objects.device) + n;
  }

  bump(id) {
    this.save.objects.runs ||= {};
    this.save.objects.seen ||= {};
    this.save.objects.runs[id] = (this.save.objects.runs[id] | 0) + 1;
    this.save.objects.seen[id] = 0;
  }

  createWorld(index, seed) {
    return createWorld(index, seed, this.runOf(index));
  }

  startLevel(index, checkpoint = null) {
    // Numbers that have been tried do not come back: starting over keeps the ideas only.
    const { id, lesson } = LEVELS[index];
    this.met = new Set();
    if (!checkpoint) {
      this.settle();
      if (this.save.objects.seen?.[id]) this.bump(id);
      this.save.checkpoint = null;
    }
    openDoor(this.save, lesson, false);
    super.startLevel(index, checkpoint);
    // A pour that is come back to has no turning point of its own: it is judged on this one.
    const w = this.world;
    this.pendingMeta = w.serving ? { id: this.timeline.head, mechanic: mechanicOf(order(w)), support: w.misses ? "retry" : undefined } : null;
  }

  /**
   * An order counts from the moment the lever is pulled. When the student leaves in the
   * middle of a pour, and not to come back to it, the pour is finished here and recorded.
   */
  settle() {
    const cp = this.save.checkpoint;
    if (!cp?.snapshot || !LEVELS[cp.level]) return null;
    const w = JSON.parse(cp.snapshot);
    if (!w.serving) return null;
    const support = w.misses ? "retry" : undefined;
    const slot = w.current;
    const ev = [];
    for (let i = 0; w.serving && i < 2000; i++) rules.step(w, 0, 0, ev);
    const e = ev.find((x) => x.type === "outcome");
    this.save.checkpoint = null;
    if (!e) return null;
    this.evidence.decision(LEVELS[cp.level].id, e.lesson, e.mechanic, e.ok, { support, misconception: e.misconception, detail: e.detail });
    return { ...e, slot };
  }

  completeLevel() {
    if (this.mode !== "done") openDoor(this.save, this.level.lesson, true);
    super.completeLevel();
  }

  /** The save at the start of a pour, or for a new customer, makes no sound. */
  handle(e) {
    if (e.type !== "checkpoint" || !e.quiet) return super.handle(e);
    this.save.checkpoint = { level: this.levelIndex, id: e.id, snapshot: this.subject.snapshot() };
    this.persist();
  }

  /** Every order is saved quietly: a toast would cover the counter. */
  toast(text) {
    if (text !== this.t("checkpointHit")) super.toast(text);
  }

  // ---------- level select: lessons first, then that lesson's three levels ----------
  openVeil(node, cls = "") {
    if (cls === "title") node.querySelector('[role="group"]')?.replaceWith(this.levelPicker());
    if (this.mode === "done" && cls === "done") {
      for (const b of node.querySelectorAll("button"))
        if (b.textContent === this.t("replayLevel")) b.textContent = this.t("newNumbers");
      if (this.save.completed.length < CATALOG.length)
        for (const p of node.querySelectorAll("p")) if (p.textContent === this.t("allDone")) p.remove();
    }
    super.openVeil(node, cls);
  }

  levelPicker() {
    const here = this.level.lesson;
    const go = (i) => {
      this.levelIndex = i;
      this.previewLevel(i);
      panels.openTitle(this);
    };
    const pick = (label, on, click, disabled = false) => el("button", { type: "button", "aria-pressed": String(on), disabled, on: { click } }, label);
    const shut = LESSONS.filter((l) => !isOpen(this.save, l, this.lesson));
    let n = 0;
    return el(
      "div",
      null,
      el(
        "div.row.center.lessons",
        { role: "group", "aria-label": this.t("lessons") },
        LESSONS.map((l) => pick(this.t(`lesson${l}`), l === here, () => go(CATALOG.findIndex((x) => x.lesson === l)), shut.includes(l))),
      ),
      el(
        "div.row.center.levels",
        { role: "group", "aria-label": this.t("mapTitle") },
        CATALOG.map((lv, i) => {
          if (lv.lesson !== here) return null;
          n++;
          return pick(`${this.save.completed.includes(lv.id) ? "✓ " : ""}${n}. ${this.tx(lv.title)}`, i === this.levelIndex, () => go(i));
        }),
      ),
      shut.length ? el("p.muted", null, this.t("lockedNote", { a: this.tx(CATALOG[place(FIRST[DOOR[shut[0]] - 1])].title), b: shut.filter((l) => DOOR[l] === DOOR[shut[0]]).join(", ") })) : null,
    );
  }

  // ---------- camera ----------
  focus(w) {
    // The camera clamps to the truck; the focus is the cook.
    return { x: w.p.x + w.p.w / 2, y: 376, face: w.p.face };
  }

  /** At the serving station the shot takes in the vessel, the counter and the customers. */
  aim() {
    const f = super.aim();
    const w = this.world;
    const o = order(w);
    if (isFinale(w) && this.mode === "play") return this.view.mode === "wide" ? { x: 780, y: f.y - 14, face: 0 } : { x: 940, y: f.y, face: 0 };
    if (Math.abs(w.p.x + w.p.w / 2 - STATIONS.serve) > REACH) return f;
    const onBoard = o && (this.groups || o.kind === "ladle" || o.kind === "model" || cookNote(o, w.food, "en"));
    if (this.view.mode === "wide") return { x: this.mode === "panel" && onBoard ? 520 : 676, y: f.y - 14, face: 0 };
    // A phone cannot hold it all: the board while the numbers are typed, then the vessel
    // with every serving beside it.
    if (this.mode === "panel") return { x: onBoard ? 430 : 690, y: f.y, face: 0 };
    const shown = w.serving || (w.last && (!w.last.ok || this.show.t - this.stage.at < CLEAR) ? w.last : null);
    if (shown) return { x: shown.fill ? 690 : 836, y: f.y, face: 0 };
    return { x: o && setOut(o) ? 836 : 690, y: f.y, face: 0 };
  }

  progress(w) {
    return [Math.min(w.current, w.orders.length), w.orders.length];
  }

  /** The title: Wren at the window with the first bowl of the evening. */
  titleShot(_w, wide) {
    return wide
      ? { x: 940, y: 372, zoom: 1.5, fx: 0.7, fy: 0.57 }
      : { x: 930, y: 380, zoom: 1.16, fx: 0.5, fy: 0.52 };
  }

  bounds(w) {
    return { x: 0, y: 0, w: w.w, h: w.h };
  }

  drawBackdrop(ctx) {
    drawBackdrop(ctx);
  }

  draw(ctx, w, t) {
    if (this.wordsLang !== this.lang || this.wordsFood !== w.food) {
      this.wordsLang = this.lang;
      this.wordsFood = w.food;
      this.words = Object.fromEntries(["ticket", "groups", "left", "noteTitle", "drawing", "sign"].map((k) => [k, this.t(k)]));
      this.amounts.clear();
      this.notes = new WeakMap();
    }
    // One view object for the life of the page: drawing allocates nothing.
    const v = (this.picture ||= {
      stage: this.stage,
      cam: this.camera,
      lines: (_c, o) => this.slipLines(o),
      lead: (o) => this.slipLines(o).lead,
      board: () => this.wrap(this.words.groups, 18.5, 204),
      wide: (s, size = 18) => this.textWidth(s) * size + 20,
      amount: (f) => this.amountOf(f),
      rest: (f) => this.amountOf(f, true),
      note: (o) => {
        let n = this.notes.get(o);
        if (n === undefined) this.notes.set(o, (n = cookNote(o, this.food, this.lang)));
        return n;
      },
    });
    v.words = this.words;
    v.groups = this.groups;
    v.title = this.mode === "title";
    v.acting = this.mode === "panel";
    v.oriMood = this.oriMood;
    v.talk = this.caption?.who === "ori";
    draw(ctx, w, t, v);
  }

  /** "3/4 cup", or "1/3 cup left". Kept, so asking every frame costs a lookup. */
  amountOf(f, rest = false) {
    const key = (f.n * 1000 + f.d) * (rest ? -1 : 1);
    let s = this.amounts.get(key);
    if (!s) this.amounts.set(key, (s = rest ? this.t("rest", { r: { amt: f } }) : word({ amt: f }, this.food, this.lang)));
    return s;
  }

  /** Width of a line at size 1, measured once. */
  textWidth(s) {
    let n = this.widths.get(s);
    if (n === undefined) {
      this.ctx.font = '700 100px "Atkinson Hyperlegible", system-ui, sans-serif';
      n = this.ctx.measureText(s).width / 100;
      this.widths.set(s, n);
    }
    return n;
  }

  /** Break a line to a width. Kept, so asking every frame costs a lookup. */
  wrap(line, size, width) {
    const had = this.wraps.get(line + width);
    if (had) return had;
    const out = [];
    let now = "";
    for (const word of line.split(" ")) {
      const next = now ? `${now} ${word}` : word;
      if (now && this.textWidth(next) * size > width) {
        out.push(now);
        now = word;
      } else now = next;
    }
    out.push(now);
    this.wraps.set(line + width, out);
    return out;
  }

  /** The order, wrapped to the paper slip. Built once per order and language. */
  slipLines(o) {
    if (this.slipLang !== this.lang) {
      this.slipLang = this.lang;
      this.slips = new WeakMap();
    }
    let out = this.slips.get(o);
    if (!out) {
      const [is, ask] = ticket(o, this.food, this.lang).map((line) => this.wrap(line, 19, 134));
      out = [...is, ...ask];
      out.lead = is.length;
      this.slips.set(o, out);
    }
    return out;
  }

  // ---------- the level ----------
  onLevelStart(_index, resumed) {
    this.said = {};
    this.groups = false;
    this.stage.reset(this.world);
    this.audio.machine("pump", false, { quiet: true });
    const id = this.level.id;
    this.say("ori", this.t(resumed ? "helloAgain" : id === "soup-station" ? "hello" : `hi:${id}`), "curious");
  }

  /** Going back to before an order that was tried meets a customer with other numbers. */
  onRewind() {
    this.audio.machine("pump", false, { quiet: true });
    this.groups = false;
    this.stage.reset(this.world);
    // A pour that was cut short is judged first, on its own turning point.
    const cut = this.settle();
    const w = this.world;
    if (w.serving || !order(w)) return;
    const { nodes } = this.timeline;
    const served = nodes.filter((n) => n.action?.type === "serve");
    const open = served.findLast((n) => !n.outcome);
    if (cut && open) this.timeline.resolve({ ok: cut.ok, key: cut.key, vars: cut.vars }, open.id);
    const missed = served.filter((n) => n.action.slot === w.current && n.outcome && !n.outcome.ok).length;
    this.act("New numbers", "Números nuevos", { type: "renumber", salt: nodes.length, missed, used: [...this.met] });
    this.stage.reset(this.world);
  }

  /** Something that is not a mathematical decision, but still rewinds and replays. */
  act(en, es, a) {
    this.timeline.mark("travel", { en, es }, a);
    this.timeline.resolve({ ok: true, key: "" });
    this.subject.drain(this.events);
    for (let i = 0; i < this.events.length; i++) this.handle(this.events[i]);
    this.events.length = 0;
  }

  objective(w) {
    const o = order(w);
    if (!o) return this.t("objDone");
    if (w.serving) return this.t("objServing");
    if (this.cheering()) return this.t("objServed");
    // On a phone the ticket can be out of the picture, so the bar on top carries it.
    if (this.view.mode !== "wide" && !w.lost) return ticket(o, w.food, this.lang).join(" ");
    return this.t(w.lost ? "objBack" : w.misses && w.need === 1 ? "objMore" : "objOrder", { i: w.current + 1, n: w.orders.length });
  }

  /** The last order is still on the counter, and its ticket on the clip. */
  cheering() {
    return !!this.world.last?.ok && this.show.t - this.stage.at < CLEAR;
  }

  describe(w) {
    const o = order(w);
    const out = [this.tx(this.level.title), this.t(o ? "objOrder" : "objDone", { i: w.current + 1, n: w.orders.length })];
    if (o && !w.lost) {
      out.push(...ticket(o, w.food, this.lang));
      if (o.kind === "model") out.push(this.barWords(o));
      const note = cookNote(o, w.food, this.lang);
      if (note) out.push(`${this.t("noteTitle")} ${note.join(". ")}`);
      if (o.rack) out.push(`${this.t("a_ladle")}: ${o.rack.map((f) => this.amountOf(f)).join(", ")}`);
    }
    return out.map((s) => s.replace(/\.$/, "")).join(". ");
  }

  /** The drawing for someone who hears it: steps to count, never the amount. */
  barWords(o) {
    return this.t("seeBar", { i: String(o.total.n), d: String(o.total.d), n: String(o.plates) });
  }

  interactable(w) {
    const o = order(w);
    if (w.serving || !o || !w.p.ground) return null;
    const px = w.p.x + w.p.w / 2;
    if (Math.abs(px - STATIONS.serve) < REACH) return { id: `serve${w.slip}${w.lost}`, type: "serve", what: this.t(w.lost ? "useNext" : "useServe") };
    // The measuring board is help, so it opens only after a miss.
    if (Math.abs(px - STATIONS.pantry) < 70 && !w.lost && missesOn(w) > 0 && ["count", "full", "top"].includes(o.kind))
      return { id: "pantry", type: "pantry", what: this.t("usePantry") };
    return null;
  }

  nextStop(w) {
    if (!order(w)) return null;
    return Math.abs(w.p.x + w.p.w / 2 - STATIONS.serve) < 40
      ? null
      : { id: "serve", x: STATIONS.serve, y: FLOOR, what: this.t("whatNext") };
  }

  interact(s) {
    if (s.type === "pantry") return this.groupsConsole();
    // Whoever is ready early clears the counter early.
    this.stage.clear();
    if (this.world.lost) this.act("Next customer", "Siguiente cliente", { type: "next" });
    this.serveConsole(order(this.world));
  }

  groupsConsole() {
    this.openPanel(this.t("groupsTitle"), (body) => {
      body.append(
        el("p.note", null, this.t("groupsNote")),
        action(
          this.t("groupsGo"),
          () => {
            this.groups = true;
            this.support("group-model");
            this.closePanel();
          },
          ".primary",
        ),
      );
    });
  }

  // ---------- the serving station: every number is typed ----------
  /** [label, unit] for one entry. */
  entryWords(o, key, is) {
    const [, , V, , , units] = NOUNS[this.food][this.lang];
    const vars = { t: { amt: o.total }, c: o.cook && { cnt: F(o.cook) } };
    const unit = { count: V, amount: units, scoops: this.t("u_scoops").toLowerCase() }[is] || "";
    let name = `a_${key}`;
    if (key === "count") name = o.kind === "full" || o.kind === "top" ? "a_count_full" : o.kind === "rescue" ? "a_count_real" : o.kind === "one" || o.kind === "check" ? "a_count_all" : "a_count";
    if (o.kind === "rescue" && key === "each") name = "a_each_new";
    if (o.kind === "setup") name = { pot: "a_all_of", each: "a_one_v", count: "a_count" }[key];
    return [this.t(name, vars), unit];
  }

  /** At a finger's screen the stage shows the ticket and the board: the panel is for typing. */
  serveConsole(o) {
    const touch = this.coarse.matches;
    const wide = this.view.mode === "wide";
    // Three boxes side by side: the question above a count already names the unit.
    const crowded = !wide && ASKS[o.kind].length > 2;
    // The bar on top carries the ticket on a phone: it changes with the customer.
    this.refreshHud();
    this.openPanel(this.t("serveTitle"), (body) => {
      const inputs = [];
      let into = null;
      let ladle = null;
      const say = el("p.say", { role: "status" }, "");
      const quiet = () => (say.textContent = "");
      const send = () => {
        const answer = {};
        for (const [i, [key, is]] of ASKS[o.kind].entries()) {
          answer[key] = is === "rack" ? ladle : parse(inputs[i].value);
          if (answer[key]) continue;
          say.textContent = this.t(is === "rack" ? "badLadle" : "bad");
          inputs[i].focus();
          this.audio.sfx("tick");
          return;
        }
        if (tooMany(o, answer)) {
          say.textContent = this.t(o.kind === "scoops" ? "tooManyScoops" : "tooMany");
          this.audio.sfx("tick");
          return;
        }
        this.closePanel();
        this.groups = false;
        const label = typed(o, answer);
        this.decide(
          "serve",
          { en: `Served ${label}`, es: `Sirvió ${label}` },
          { type: "serve", answer, slot: this.world.current },
          { mechanic: mechanicOf(o), support: missesOn(this.world) ? "retry" : undefined, detail: { answer: label } },
        );
      };
      const rows = ASKS[o.kind].map(([key, is], i) => {
        const [label, unit] = this.entryWords(o, key, is);
        if (is === "rack") {
          const row = el("div.chips", { role: "group", "aria-label": label });
          for (const f of o.rack) {
            const b = el("button", { type: "button", "aria-pressed": "false", "aria-label": this.amountOf(f) }, wide ? this.amountOf(f) : text(f));
            b.addEventListener("click", () => {
              ladle = f;
              for (const x of row.children) x.setAttribute("aria-pressed", String(x === b));
              quiet();
              this.audio.sfx("tick");
            });
            row.append(b);
          }
          inputs[i] = row.firstChild;
          // On a phone the unit stands once, in the title, so the four ladles share one line.
          const { [this.lang]: noun } = NOUNS[this.food];
          return el("div.stack.rack", null, el("b", null, wide ? label : `${label} (${noun[5]})`), row);
        }
        const input = el("input", {
          type: "text",
          name: key,
          inputmode: touch ? "none" : "text",
          autocomplete: "off",
          maxlength: "8",
          "aria-label": unit ? `${label} (${unit})` : label,
          on: {
            input: quiet,
            focus: () => {
              into = input;
              input.scrollIntoView({ block: "nearest" });
            },
            keydown: (e) => {
              if (e.key !== "Enter") return;
              const next = inputs.slice(i + 1).find((x) => x.tagName === "INPUT" && !x.value);
              if (next) next.focus();
              else send();
            },
          },
        });
        inputs[i] = input;
        return el("label.entry", null, el("span", null, label), input, crowded && is !== "amount" ? null : el("b", null, unit));
      });
      const note = cookNote(o, this.food, this.lang);
      const typedRows = rows.filter((r) => r.tagName === "LABEL");
      body.append(
        wide ? el("p.order", null, ticket(o, this.food, this.lang).join(" ")) : null,
        o.kind === "model" ? this.drawnOrder(o) : null,
        note ? el("p.chalked", null, wide ? el("small", null, this.t("noteTitle")) : null, note.join(" · ")) : null,
        this.tip(o),
        ...rows.filter((r) => r.tagName !== "LABEL"),
        el("div.entries", { style: `--n:${typedRows.length}` }, typedRows),
        touch ? this.numpad(() => into || inputs.find((x) => x.tagName === "INPUT"), quiet) : wide ? el("p.muted", null, this.t("howType")) : null,
        say,
        action(this.t("serveGo"), send, ".primary"),
      );
      into = inputs.find((x) => x.tagName === "INPUT");
      queueMicrotask(() => inputs[0].focus());
    });
  }

  numpad(target, quiet) {
    const pad = el("div.numpad", { "data-keys": "", role: "group", "aria-label": this.t("keypad") });
    const name = { "⌫": "erase", "␣": "space", "/": "slash" };
    for (const k of ["1", "2", "3", "4", "5", "/", "⌫", "6", "7", "8", "9", "0", "␣"])
      pad.append(
        el(
          k === "␣" ? "button.wide" : "button",
          {
            type: "button",
            "aria-label": name[k] ? this.t(name[k]) : k,
            on: {
              click: () => {
                const input = target();
                input.value = k === "⌫" ? input.value.slice(0, -1) : (input.value + (k === "␣" ? " " : k)).slice(0, 8);
                quiet();
                this.audio.sfx("tick");
              },
            },
          },
          k,
        ),
      );
    return pad;
  }

  /** The customer's drawing, close at hand. */
  drawnOrder(o) {
    const c = el("canvas.drawn", { width: 500, height: 212, role: "img", "aria-label": this.barWords(o) });
    const g = c.getContext("2d");
    g.scale(2, 2);
    g.translate(-183, -199);
    drawing(g, o, this.food, this.picture);
    return c;
  }

  /** Help on a retry: the method after one miss, one concrete step after more. */
  tip(o) {
    const misses = missesOn(this.world);
    if (!misses) return null;
    this.support(misses > 1 ? "hint-step" : "hint-method");
    return el("p.tip", null, hint(o, Math.min(2, misses), this.food, this.lang));
  }

  // ---------- the show ----------
  onEvent(e) {
    switch (e.type) {
      case "serve":
        // From here on the order is used: starting over, now or after a reload, brings new ones.
        this.save.objects.seen ||= {};
        this.save.objects.seen[this.level.id] = 1;
        for (const k of this.world.used || []) this.met.add(k);
        this.stage.serve(this.show.t);
        this.audio.sfx("lock", 1, this.audio.at(STATIONS.serve + 64, this.camera));
        if (this.world.food !== "pizza") this.pump(0);
        this.cues.play(this.show.t, [[0.2, () => this.audio.sfx("metal", 1, this.audio.at(TANK.x + 56, this.camera))]]);
        break;
      case "ladle":
        this.landed(e);
        break;
      case "outcome":
        this.stage.outcome(e, this.show.t);
        this.audio.machine("pump", false);
        if (e.ok) this.orderUp();
        else this.letDown();
        if (!e.ok) {
          if (!this.said.next) {
            this.said.next = 1;
            this.later(4.6, () => this.mode === "play" && this.world.lost && this.say("ori", this.t("nextOne"), "thinking"));
          }
        } else {
          if (this.world.misses) this.later(3, () => this.mode === "play" && !this.world.serving && this.say("ori", this.t("oneMore"), "happy"));
          const ask = this.level.extra || this.world.misses ? "" : { served: "count", servedShare: "share" }[e.key];
          if (!order(this.world)) return;
          if (ask && !this.asked[ask]) this.later(4.2, () => this.askOnce(ask));
          else this.later(CLEAR + 0.3, () => this.nextUp());
        }
        break;
    }
  }

  /** The next customer orders at once: a cook who stayed at the station only has to work it out. */
  nextUp() {
    const w = this.world;
    if (this.mode !== "play" || w.serving || w.lost || !order(w) || Math.abs(w.p.vx) > 0.5) return;
    if (this.interactable(w)?.type === "serve") this.serveConsole(order(w));
  }

  /** The pump runs while food moves, a little higher as the vessel empties, over the bowl it fills. */
  pump(i) {
    const s = this.world.serving;
    if (!s) return;
    const n = Math.max(1, s.got.length);
    spot(Math.min(i, n - 1), n);
    this.audio.machine("pump", true, { ...this.audio.at(s.fill ? TANK.x : SPOT.x, this.camera), pitch: 0.8 + (0.35 * i) / n, level: 0.7 });
  }

  /** One serving lands: a splash or a slap, and the counter feels it. */
  landed(e) {
    const s = this.world.serving;
    if (!s) return;
    const got = s.got[e.i];
    const n = s.got.length;
    spot(e.i, n);
    const { x, y } = SPOT;
    const at = this.audio.at(x, this.camera);
    if (!got.n) {
      this.fx.burst("dust", x, y - 60, { count: 3, speed: 40, size: 5 });
      this.audio.sfx("steam", 0.5, at);
    } else if (this.world.food === "pizza") {
      this.camera.kick(1.6);
      this.fx.burst("crumb", x, y - 8, { count: 5, speed: 150, color: 7, spread: 2.4, size: 2.6 });
      this.audio.sfx("wood", 0.7, at);
    } else {
      this.fx.burst("drop", x, y - 34, { count: 4, speed: 110, color: DROP[this.world.food], spread: 1.5, size: 2.6 });
      this.audio.sfx("glass", 0.6, at);
    }
    if (this.world.food !== "pizza") this.pump(e.i + 1);
    // The next one starts to pour.
    if (s.got[e.i + 1]?.n && this.world.food !== "pizza") this.audio.sfx("pour", 0.7, at);
  }

  /** Every serving full: the counter jumps, the bell rings, the street lights up. */
  orderUp() {
    const n = this.world.last.got.length;
    const all = !order(this.world);
    if (isFinale(this.world)) this.feast();
    const party = (count) => {
      for (const x of [812, 934, 1058]) this.fx.burst("confetti", x, 300, { count, speed: 230, spread: 2 });
    };
    this.cues.play(this.show.t, [
      [0.1, () => {
        for (let i = 0; i < n; i++) {
          spot(i, n);
          this.fx.burst("spark", SPOT.x, SPOT.y - 40, { count: 5, speed: 170, color: i % 3, spread: 2 });
        }
        if (!n) this.fx.burst("spark", TANK.x + 56, TANK.y, { count: 16, speed: 190, color: 0, spread: 2.4 });
        this.fx.burst("ring", n ? 920 : TANK.x + 56, n ? 400 : TANK.y + 70, { count: 1, speed: 0, color: 0 });
      }],
      [0.55, () => party(12)],
      [1.2, () => {
        for (const x of [812, 934, 1058]) this.fx.burst("heart", x + 22, 320, { count: 2, speed: 40, color: 3 });
        if (all) party(18);
      }],
    ]);
  }

  /** The last order of the last level: every food of the night goes out, and the street cheers. */
  feast() {
    const marks = [[2.2, () => this.say("wren", this.t("finale"), "celebrate")]];
    for (let i = 0; i < 5; i++)
      marks.push([FEAST.from + FEAST.gap * i + 0.5, () => {
        feastSpot(i);
        this.fx.burst("spark", SPOT.x, SPOT.y - 44, { count: 9, speed: 190, color: i % 3, spread: 2.2 });
        this.audio.sfx("success", 0.5, this.audio.at(SPOT.x, this.camera));
      }]);
    for (let i = 0; i < 7; i++)
      marks.push([3 + i * 0.66, () => {
        const x = 800 + ((i * 137) % 320);
        const y = 214 + ((i * 53) % 60);
        this.fx.burst("ring", x, y, { count: 1, speed: 0, color: i % 3 });
        this.fx.burst("confetti", x, y, { count: 16, speed: 260, spread: 6.3 });
        this.fx.burst("spark", x, y, { count: 12, speed: 240, color: (i + 1) % 3, spread: 6.3 });
        this.audio.sfx("steam", 0.4, this.audio.at(x, this.camera));
      }]);
    for (const [at, run] of marks) this.later(at, run);
  }

  /** Not right: the machine says so with its whole body. */
  letDown() {
    const { got, rest, fill } = this.world.last;
    if (rest.n > 0 || fill) {
      const jet = () => {
        this.fx.burst("steam", 640, 124, { count: 5, speed: 150, angle: -2.2, spread: 0.6, size: 9 });
        this.fx.burst("steam", 700, 124, { count: 5, speed: 150, angle: -0.9, spread: 0.6, size: 9 });
        this.audio.sfx("steam", 1, this.audio.at(TANK.x + 56, this.camera));
      };
      this.cues.play(this.show.t, [[0.12, jet], [0.7, jet], [0.75, () => this.camera.kick(2)]]);
      return;
    }
    const n = got.length;
    spot(n - 1, n);
    const { x, y } = SPOT;
    const color = DROP[this.world.food];
    this.cues.play(this.show.t, [
      [0.05, () => this.fx.burst("dust", x, 262, { count: 7, speed: 80, angle: Math.PI / 2, spread: 1, size: 7 })],
      [0.35, () => this.fx.burst("dust", x, 262, { count: 5, speed: 60, angle: Math.PI / 2, spread: 1, size: 5 })],
      [0.6, () => {
        this.fx.burst("drop", x, 262, { count: 1, speed: 8, angle: Math.PI / 2, color, size: 5 });
        this.audio.sfx("tick", 1, this.audio.at(x, this.camera));
      }],
      [0.95, () => this.fx.burst("splat", x, y, { count: 1, speed: 0, color, size: 3 })],
    ]);
  }

  askOnce(kind) {
    if (this.asked[kind] || this.mode !== "play" || this.world.serving || this.world.lost || !order(this.world)) return;
    this.asked[kind] = true;
    const o = {
      count: { prompt: this.t("explainCount"), frames: [this.t("frameCount1"), this.t("frameCount2")], mechanic: "measurement-division" },
      share: { prompt: this.t("explainShare"), frames: [this.t("frameShare1"), this.t("frameShare2")], mechanic: "share-division" },
    }[kind];
    this.explain(o);
  }
}
const DROP = { soup: 6, cake: 7, pizza: 6, lemon: 0, sauce: 2 };

define("ewl-fraction-food-truck", FractionFoodTruck);
export { FractionFoodTruck };
