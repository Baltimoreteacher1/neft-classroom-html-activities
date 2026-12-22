// THE LONG NAP — factors, multiples and primes (6-7, 6-12, 6-13).
//
// Cicadas sleep for a fixed number of years, wake, sing and sleep again. The student
// is time: chooses the sleeps or the year, locks them in, and turns the wheel of years.
// Whoever is awake that year sings; whoever is not, does not. Nothing on screen says
// who will wake before the wheel shows it.

import { el } from "../../runtime/chrome.js";
import { action } from "../../runtime/controls.js";
import * as panels from "../../runtime/panels.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { IN } from "../../runtime/sim.js";
import { CATALOG } from "./catalog.js";
import { greeting, hintLines, pointsAtPod, unfinished } from "./hints.js";
import { createWorld, LEVELS } from "./levels.js";
import { parseWhole } from "./math.js";
import { nestAt, nestR, place, POD, roomHalf, rooms, roomX, shellAt, TRAY, YEAR } from "./place.js";
import { toneOf } from "./nest.js";
import { drawScene, FACE, Stage } from "./render.js";
import { awakeAt, leaves, mechanicOf, nestOf, openShells, refuse, refuseNest, revealed, rules, sleepsOf, task, usedUp } from "./rules.js";
import { STRINGS } from "./strings.js";

const LESSONS = ["6-7", "6-12", "6-13"];
const SUP = { 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶" };
/** Units of a finger's path along a husk for one ring. */
const RING = 9;
/** The notes of the three broods and the owl: together they make a chord. */
const NOTE = [[52, "marimba"], [67, "flute"], [76, "vibes"]];

const CSS = `
.nap{position:absolute;display:flex;flex-direction:column;gap:9px;overflow:auto;color:#f7eed8;background:linear-gradient(180deg,#24463f,#17342f 45%,#102722);border:1px solid #5f8368;border-top:3px solid #e0b45a;border-radius:18px;padding:12px 14px;box-shadow:inset 0 1px 0 rgba(255,248,224,.25),0 10px 30px rgba(2,13,18,.5)}
.frame[data-view=wide] .nap,.frame[data-view=side] .nap{right:calc((100% - var(--sx) - var(--sw)) + 10px);bottom:12px;width:max(236px,calc(var(--sw)*${(TRAY - 14) / 960}));max-height:calc(var(--sh) - 150px)}
.frame[data-view=side] .nap{right:8px;width:248px;max-height:calc(var(--sh) - 124px);bottom:6px;padding:8px 10px;gap:6px}
.frame[data-view=stack] .nap{left:0;right:0;bottom:0;min-height:calc(var(--vh) - var(--sy) - var(--sh));max-height:calc(var(--vh) - var(--sy) - 120px);border-radius:18px 18px 0 0;border-width:3px 0 0;padding:10px 12px;gap:8px;justify-content:center}
.nap h2{margin:0;font-size:17px;color:#ffe2a0}
.nap p{margin:0;font-size:16px;line-height:1.35}
.nap .bad{color:#ffc39f;font-weight:700}
.nap .fields{display:grid;gap:8px;grid-template-columns:repeat(var(--n,1),1fr)}
.frame[data-view=wide] .nap .fields.tall{grid-template-columns:1fr}
.nap label{display:grid;gap:4px;font-size:15px;font-weight:700;line-height:1.15;align-content:end}
.nap .fields.tall label,.nap .fields.one label{grid-template-columns:1fr auto;align-items:center;gap:10px;font-size:16px}
.frame[data-view=stack] .nap .fields.tall label{grid-template-columns:1fr;gap:3px;font-size:15px}
.frame[data-view=side] .nap .fields.tall label{grid-template-columns:1fr;gap:3px;font-size:14px}
.frame[data-view=side] .nap .fields.tall i{gap:4px}
.nap label i{font-style:normal;display:inline-flex;align-items:center;gap:7px}
.nap label i::before{content:"";width:13px;height:13px;border-radius:50% 50% 50% 4px;background:var(--c,transparent);box-shadow:inset 0 2px 2px rgba(255,255,255,.4)}
.nap label i.plain::before{display:none}
.nap input{font:inherit;font-weight:700;font-size:25px;width:100%;min-width:0;min-height:48px;text-align:center;color:#ffe9b8;background:#0b211d;border:2px solid #c9932f;border-radius:12px;padding:2px 4px;font-variant-numeric:tabular-nums}
.nap .fields.one input,.frame[data-view=wide] .nap .fields.tall input,.frame[data-view=side] .nap .fields.one input{width:4.4em}
.nap input:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.nap input.into{border-color:#ffe2a0;box-shadow:0 0 0 2px rgba(255,226,160,.35)}
.nap .pair{display:grid;grid-template-columns:auto 1fr auto 1fr auto;gap:8px;align-items:center;font-weight:700}
.nap .pair button{padding:8px 14px}
.nap .pads{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
.nap .pads button{padding:2px 0;font-size:19px;min-width:0}
.nap .podrow{display:flex;flex-wrap:wrap;gap:6px}
.nap .podrow button{min-width:46px;padding:6px 8px;border-radius:22px 22px 22px 8px;font-size:18px;background:linear-gradient(180deg,#8fae72,#5c8250 55%,#456a3f);border-color:#cfe0a8;color:#10240f}
.nap .podrow button.in{background:linear-gradient(180deg,#e7c27a,#c48c38 60%,#9a6a22);border-color:#ffe2a0;color:#241503}
.nap .podrow button[aria-pressed=true]{outline:3px solid #ffe2a0;outline-offset:1px}
.frame[data-view=stack] .nap .podrow{gap:4px}
.frame[data-view=stack] .nap .podrow button{min-width:42px;padding:6px 2px}
.nap .row2{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px}
.nap .row2 button{padding:6px 8px}
.nap .record{display:grid;gap:4px;padding:8px 10px;background:#0b211d;border-radius:10px;font-variant-numeric:tabular-nums}
.nap .record p{display:grid;grid-template-columns:auto 1fr;gap:10px;font-weight:700}
.nap .record p>span{text-align:right;color:#ffe9b8}
.nap .record i{font-style:normal;color:#f7eed8;display:inline-flex;align-items:center;gap:7px}
.nap .record i::before{content:"";width:12px;height:12px;border-radius:50% 50% 50% 4px;background:var(--c)}
.nap .hold{touch-action:none;user-select:none;-webkit-user-select:none;min-height:56px;font-size:18px}
.nap .hintbox{border-left:4px solid #6fe3d8;padding:4px 10px;background:#0b211d;border-radius:4px 10px 10px 4px}
.frame:has(.nap:not([hidden]))[data-view=wide] .caption{grid-area:1/2;align-self:start;justify-self:end;margin-top:calc(44px + 1.4cqw);width:calc(var(--sw)*${(TRAY - 14) / 960});max-width:none;font-size:clamp(15px,1.3cqw,18px);pointer-events:none}
.frame[data-view=wide] .hud{grid-template-columns:1fr calc(var(--sw)*${(TRAY - 14) / 960})}
.frame[data-view=wide] .tools{justify-content:flex-end}
.frame[data-view=wide] .objective{align-self:start}
.caption #line{flex:1}
.frame[data-view=stack] .hud{pointer-events:none;grid-template-columns:minmax(0,1fr) auto}
.frame[data-view=stack] .objective,.frame[data-view=stack] .objective *{min-width:0;white-space:normal}
.frame[data-view=stack] .caption,.frame[data-view=stack][data-strip="0"] .caption{grid-area:2/1/3/3;align-self:start;justify-self:stretch;margin:6px;pointer-events:none}
.frame[data-view=stack] .objective{font-size:15px;line-height:1.2;padding:4px 10px}
.frame[data-view=side] .hud>.caption#caption{pointer-events:none;top:4px;bottom:auto;left:auto;right:58px;transform:none;width:200px;max-width:none;box-sizing:border-box;padding:5px 10px;border-radius:14px;font-size:14px;line-height:1.22;animation:none}
.frame[data-view=side] #caption svg,.frame[data-view=side] #caption #who{display:none}
.frame[data-view=side] .objective{font-size:14px}
.frame[data-view=side] .nap .row2 button{padding-inline:2px;font-size:14px}
.objective small{font-size:max(14px,.76em)}
.tools button{font-size:max(14px,1.1cqw)}
.frame[data-view=side] .titleblock .muted{font-size:14px}
.frame[data-view=wide] .prompt,.frame[data-view=side] .prompt{left:34%;bottom:3%}
.frame[data-view=wide] .toast{left:auto;right:16px;top:76px;transform:none;animation:none}
.lessons{margin:.9em 0 .5em}
.titleblock .lessons button,.titleblock .levels button{padding:6px 12px}
:host([data-contrast]) .nap{background:#000;border-color:#fff}
:host([data-contrast]) .nap input,:host([data-contrast]) .nap .podrow button{background:#000;color:#fff;border-color:#fff}
:host([data-contrast]) .nap .podrow button.in{background:#ffd166;color:#000}
`;
const NONE = [];
const TONES = ["#e07a55", "#4fc6bd", "#f2c15b"];

class TheLongNap extends UniverseGame {
  static def = {
    id: "the-long-nap",
    title: { en: "THE LONG NAP", es: "LA GRAN SIESTA" },
    tagline: {
      en: "Cicadas sleep for years, wake, sing, and sleep again. Choose how long, then turn the years and see who is awake.",
      es: "Las cigarras duermen años, despiertan, cantan y vuelven a dormir. Elige cuánto, pasa los años y mira quién está despierto.",
    },
    bed: "dusk",
    lessons: LESSONS,
    uses: {},
    concepts: [],
    levels: CATALOG,
    mechanics: [
      {
        id: "carve-sleep",
        action: "choose how many years a brood sleeps",
        relationship: "awake in year Y when the sleep divides Y",
        stateChange: "the brood wakes every so many years and eats one pot each time",
        visible: "the brood sings on the bough in that year, or its husk stays shut",
        evidence: "accuracy decision with the sleeps; tag for a multiple used as a factor",
      },
      {
        id: "hide-sleep",
        action: "choose a sleep that avoids a visitor",
        relationship: "first meeting = least common multiple of the two counts",
        stateChange: "the owl and the brood come up in their own years",
        visible: "the owl leaves hungry, or finds the brood awake",
        evidence: "accuracy decision with the sleep",
      },
      {
        id: "lay-feast",
        action: "set a table for one year",
        relationship: "first shared year = least common multiple",
        stateChange: "the wheel runs to that year and no further",
        visible: "a duet at the table, one brood, or a silent supper",
        evidence: "accuracy decision with the year; tags for a factor and for a sum",
      },
      {
        id: "nest-year",
        action: "say when a nest of shells opens",
        relationship: "each shell counts the openings of the one around it, so years multiply",
        stateChange: "shells fill, open and pass one count inward",
        visible: "all gaps line up and the queen climbs out, or she stays shut in",
        evidence: "accuracy decision with the year; tags for adding and for base times exponent",
      },
      {
        id: "split-pod",
        action: "type two parts that multiply to a pod",
        relationship: "pod = part x part; primes have no seam",
        stateChange: "the stem forks and two pods hang there",
        visible: "seeds left on the ground, or a tree in the shape of the splits; frost cracks what still splits",
        evidence: "accuracy decision for each split and for the nest",
      },
      {
        id: "share-pods",
        action: "share all prime pods between two nests",
        relationship: "each nest sleeps the product of its pods",
        stateChange: "both nests count the same years",
        visible: "both open before winter, or one stays shut",
        evidence: "accuracy decision with both nests",
      },
      {
        id: "write-power",
        action: "write how many shells of each kind",
        relationship: "an exponent counts equal factors",
        stateChange: "equal shells slide into stacks",
        visible: "stacks fit their numbers, or gaps and spare shells show",
        evidence: "accuracy decision; tag for base times exponent",
      },
      {
        id: "build-nest",
        action: "choose shells from two trees for one nest",
        relationship: "least common multiple = each prime as often as either number needs it",
        stateChange: "the nest counts years beside both broods",
        visible: "the queen comes out to the first duet, or hears it through a closed nest",
        evidence: "accuracy decision with the shells",
      },
    ],
  };

  static strings = STRINGS;

  constructor() {
    super();
    this.rules = rules;
    this.stage = new Stage();
    this.draft = [];
    this.into = 0;
    this.picked = null;
    this.drag = null;
    /** Where a finger on the wheel wants the years to be, or null. */
    this.want = null;
    
    this.told = {};
    this.ring = null;
    this.held = false;
    for (const type of ["pointerup", "pointercancel", "blur"]) window.addEventListener(type, () => this.holding(false));
    this.spots = [];
    this.view_ = { stage: this.stage, spots: this.spots, words: {}, drag: null, picked: null, ring: null, sel: -1, draft: this.draft, mode: "title", lang: "", reduced: false, lowfx: false, show: 0 };
    const css = new CSSStyleSheet();
    css.replaceSync(CSS);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, css];
    const face = this.shadowRoot.querySelector("svg.fWren");
    if (face) face.innerHTML = FACE;
    this.tray = el("section.nap", { id: "tray", hidden: true });
    this.$("panel").before(this.tray);
    this.pointer();
    this.canvas.addEventListener("keydown", (e) => this.typeAnywhere(e));
    this.relayout();
  }

  // ---------- the shell, for a game without a hero ----------
  relayout() {
    super.relayout();
    const v = this.view;
    // On a phone held sideways the tray reaches into the empty right margin; the scene ends where it begins.
    v.sceneW = v.mode === "side" ? Math.min(v.W, (window.innerWidth - 264 - v.x) / v.scale) : 0;
    this.$("touch").hidden = true; // the tray is the only set of controls
    if (this.subject) this.camera.setBounds(0, 0, this.view.W, this.view.H);
    if (this.stage) this.stage.resized();
    if (this.tray && this.mode === "play") this.refreshTray();
  }
  bounds() {
    return { x: 0, y: 0, w: this.view.W, h: this.view.H };
  }
  /** What the arrow keys move: the years, or the sleeper in hand. */
  focus(w) {
    return { x: w.sel * 100 + w.year * 10 + w.turn, y: 0 };
  }
  aim() {
    return { x: this.camera.viewW / 2, y: this.camera.viewH * 0.56, face: 0 };
  }
  titleShot(_w, wide) {
    const { W, H } = this.view;
    return wide ? { x: 0, y: 0, zoom: 1.06, fx: 0, fy: 0 } : { x: W / 2, y: H * 0.46, zoom: 1, fx: 0.5, fy: 0.46 };
  }
  progress(w) {
    return [w.solved, w.tasks.length];
  }
  toast(text) {
    if (text !== this.t("checkpointHit")) super.toast(text);
  }

  // ---------- worlds and fresh numbers ----------
  runOf(index) {
    const n = this.save.objects?.runs?.[LEVELS[index].id] | 0;
    return n && (this.seed % 9973) + n;
  }
  bump(id) {
    this.save.objects ||= {};
    this.save.objects.runs ||= {};
    this.save.objects.seen ||= {};
    this.save.objects.runs[id] = (this.save.objects.runs[id] | 0) + 1;
    this.save.objects.seen[id] = 0;
  }
  /** Move a level on to numbers whose answers this student has not seen. */
  renew(index) {
    const { id } = LEVELS[index];
    const seen = this.save.objects?.peeked?.[id] || NONE;
    for (let i = 0; i < 40; i++) {
      this.bump(id);
      if (!createWorld(index, this.seed, this.runOf(index)).tasks.some((t) => seen.includes(JSON.stringify(t)))) return;
    }
  }
  newNumbers() {
    this.renew(this.levelIndex);
    this.save.checkpoint = null;
    super.startLevel(this.levelIndex);
  }
  createWorld(index, seed) {
    return createWorld(index, seed, this.runOf(index));
  }
  startLevel(index, checkpoint = null) {
    // A level whose answer has been on screen keeps its idea and changes its numbers.
    const id = LEVELS[index].id;
    if (!checkpoint && this.save.objects?.seen?.[id]) this.renew(index);
    super.startLevel(index, checkpoint);
  }
  previewLevel(index) {
    super.previewLevel(index);
    this.fresh();
    this.stage.reset(this.world);
  }
  /** Forget what was half typed and half dragged. */
  fresh() {
    this.draft.length = 0;
    this.into = 0;
    this.picked = null;
    this.drag = null;
    this.want = null;
    
    this.ring = null;
    this.note = "";
    this.hints_ = 0;
  }

  onLevelStart(index, resumed) {
    // A reload in front of a question whose answer was already on the wheel asks another one.
    if (resumed && this.world.phase === "set" && this.peeked().includes(JSON.stringify(task(this.world)))) this.renumber();
    // A hint that was open stays open.
    const open = this.save.objects?.hint;
    if (resumed && open?.of === this.tryKey()) this.openHints(open.n);
    this.greet(resumed);
    this.refreshTray(true);
    if (!index && !resumed)
      this.later(9, () => this.mode === "play" && this.world.phase === "set" && !this.draft.some(Boolean) && this.say("wren", this.t("hello0"), "curious"));
  }
  greet(resumed) {
    this.say("wren", greeting(this.world, { resumed, touch: this.coarse.matches }, (key, v) => this.t(key, v)), "curious");
  }
  /** Which try an open hint belongs to. */
  tryKey() {
    const w = this.world;
    return JSON.stringify([w.level, w.at, w.phase, w.misses, w.again, task(w)]);
  }
  onRewind(node) {
    // Going back to before an answer that was already seen meets other numbers.
    const { at } = this.world;
    const tries = this.timeline.nodes.filter((n) => n.id >= node.id && n.outcome?.vars?.at === at && n.outcome.key !== "noSeam");
    this.fresh();
    this.stage.reset(this.world);
    const seen = this.world.phase !== "wheel" && this.peeked().includes(JSON.stringify(task(this.world)));
    if (this.world.phase === "judged" || seen || tries.length > 1) this.renumber();
    else this.refreshTray(true);
    this.keep();
  }
  renumber() {
    this.act("New numbers", "Números nuevos", { type: "renumber", salt: this.timeline.nodes.length % 97, avoid: [...this.peeked()] });
  }

  // ---------- level select: lessons first, then that lesson's three levels ----------
  openVeil(node, cls = "") {
    if (this.tray) this.tray.hidden = cls === "title" || this.mode === "done" || this.mode === "title";
    if (cls === "title") node.querySelector('[role="group"]')?.replaceWith(this.levelPicker());
    if (this.mode === "done") node.querySelector(".row")?.append(action(this.t("newNumbers"), () => this.newNumbers()));
    super.openVeil(node, cls);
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

  // ---------- "Guide me there" ----------
  interactable() {
    return null;
  }
  nextStop(w) {
    const y = task(w).through || w.end;
    return w.phase === "wheel" ? { id: `y${y}`, x: y, y: 0, what: this.t("yearN", { y }) } : null;
  }

  // ---------- actions ----------
  drainNow() {
    this.subject.drain(this.events);
    for (let i = 0; i < this.events.length; i++) this.handle(this.events[i]);
    this.events.length = 0;
  }
  /** Something done that is not a decision: it rewinds and replays, and is not listed. */
  act(en, es, a) {
    this.timeline.mark("travel", { en, es }, a);
    this.timeline.resolve({ ok: true, key: "" });
    this.drainNow();
    this.keep();
    this.refreshTray(true);
  }

  fieldCount(k = task(this.world)) {
    if (k.kind === "sleeps") return k.broods;
    if (k.kind === "short") return k.want.length;
    return k.roots || k.kind === "free" ? 0 : 1;
  }
  numbers() {
    const n = this.fieldCount();
    return Array.from({ length: n }, (_, i) => parseWhole(this.draft[i] ?? "", 1, 999));
  }
  rangeVars(k) {
    return { y: k.years?.[0], lo: k.lo, hi: k.hi };
  }

  commit() {
    const w = this.world;
    const k = task(w);
    if (w.phase !== "set" || this.mode !== "play") return;
    const v = this.numbers();
    const bad = refuse(k, v);
    if (bad) {
      this.note = this.t(bad, this.rangeVars(k));
      this.audio.sfx("tick");
      const first = Math.max(0, v.findIndex((n) => !n));
      this.refreshTray();
      return this.focusField(first);
    }
    this.note = "";
    const all = v.join(", ");
    const label = {
      sleeps: { en: `Sleeps: ${all}`, es: `Sueños: ${all}` },
      partner: { en: `Sleep: ${all}`, es: `Sueño: ${all}` },
      hide: { en: `Sleep: ${all}`, es: `Sueño: ${all}` },
      feast: { en: `Table for year ${all}`, es: `Mesa para el año ${all}` },
      open: { en: `Breakfast in year ${all}`, es: `Desayuno en el año ${all}` },
      short: { en: `Raised numbers: ${all}`, es: `Números elevados: ${all}` },
    }[k.kind];
    this.decide("commit", label, { type: "commit", v }, { mechanic: mechanicOf(k), lesson: this.level.lesson, support: w.misses ? "retry" : undefined });
    this.keep();
    this.refreshTray(true);
  }

  split(a, b) {
    const w = this.world;
    const p = this.picked;
    if (!p || w.phase !== "set") return;
    if (!a || !b) {
      this.note = this.t("badParts");
      this.refreshTray();
      return;
    }
    this.note = "";
    const { v } = w.trees[p.tree][p.node];
    this.timeline.mark("split", { en: `Split ${v}: ${a} × ${b}`, es: `Partió ${v}: ${a} × ${b}` }, { type: "split", tree: p.tree, node: p.node, a, b });
    this.save.timeline = null;
    this.drainNow();
    this.keep();
    this.refreshTray(true);
  }
  nest(into) {
    const p = this.picked;
    if (!p || this.world.phase !== "set") return;
    this.act("Moved a pod", "Movió una vaina", { type: "nest", tree: p.tree, node: p.node, nest: into });
    // On to the next pod still hanging, so nesting them all is a run of taps.
    const next = into >= 0 && leaves(this.world).find((l) => l.nest < 0);
    if (next) this.picked = { tree: next.tree, node: next.node };
    this.refreshTray(true);
  }
  close() {
    const w = this.world;
    const bad = refuseNest(w);
    if (bad) {
      this.note = this.t(bad);
      this.audio.sfx("tick");
      return this.refreshTray();
    }
    this.note = "";
    const text = w.nests.map((_, i) => nestOf(w, i).join(" × ")).join(" | ");
    this.decide("nest", { en: `Nest: ${text}`, es: `Nido: ${text}` }, { type: "close" }, { mechanic: mechanicOf(task(w)), lesson: this.level.lesson, support: w.misses ? "retry" : undefined });
    this.keep();
    this.refreshTray(true);
  }

  retry() {
    const w = this.world;
    if (w.phase !== "judged" || w.ok) return;
    this.act("Turned the years back", "Regresó los años", { type: "retry", avoid: [...this.peeked()] });
    this.audio.sfx("rewind");
    this.refreshTray(true);
  }

  // ---------- the tray ----------
  /** Rebuild the tray for this moment. `take` puts the keyboard on its first control. */
  refreshTray(take = false) {
    const tray = this.tray;
    if (!tray || !this.subject || this.mode === "title" || this.mode === "done") return;
    const w = this.world;
    const k = task(w);
    const held = this.shadowRoot.activeElement?.dataset?.k;
    tray.hidden = false;
    tray.textContent = "";
    tray.dataset.phase = w.phase;
    tray.setAttribute("aria-label", this.t("trayTitle"));
    this.inputs = [];
    this.rows = null;
    const add = (...kids) => tray.append(...kids.filter(Boolean));
    if (this.note) add(el("p.bad", { role: "status" }, this.note));
    if (w.phase === "set") {
      if (k.roots) this.trayPods(add, w, k);
      else this.trayFields(add, w, k);
    } else if (w.phase === "frost") add(el("h2", null, this.t("frostTitle")));
    else if (w.phase === "wheel") this.trayWheel(add);
    else this.trayAfter(add, w);
    const again = held && tray.querySelector(`[data-k="${held}"]`);
    if (again) again.focus({ preventScroll: true });
    else if (take || held) this.takeFocus(w);
    this.measureTray?.();
  }
  takeFocus(w) {
    if (this.mode !== "play") return;
    if (w.phase === "set" && this.inputs[0]) this.inputs[Math.min(this.into, this.inputs.length - 1)].focus({ preventScroll: true });
    else this.canvas.focus({ preventScroll: true });
  }
  focusField(i) {
    this.into = i;
    this.inputs?.[i]?.focus({ preventScroll: true });
    this.world.sel === i || this.mark(i);
  }
  mark(i) {
    this.stage.sel = i;
    this.inputs?.forEach((n, j) => n.classList.toggle("into", j === i));
  }

  entry(i, label, max, enter) {
    const coarse = this.coarse.matches && this.view.mode === "stack";
    const node = el("input", {
      type: "text",
      inputmode: coarse ? "none" : "numeric",
      autocomplete: "off",
      maxlength: String(max),
      "aria-label": label,
      "data-k": `f${i}`,
      value: this.draft[i] ?? "",
      on: {
        input: () => {
          node.value = node.value.replace(/\D/g, "").slice(0, max);
          this.draft[i] = node.value;
        },
        focus: () => {
          this.into = i;
          this.mark(i);
        },
        keydown: (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            enter(i);
          }
        },
      },
    });
    this.inputs[i] = node;
    return node;
  }
  pad() {
    if (!this.coarse.matches || this.view.mode !== "stack") return null;
    const pad = el("div.pads", { role: "group", "aria-label": this.t("keypad") });
    for (const c of ["1", "2", "3", "4", "5", "⌫", "6", "7", "8", "9", "0"])
      pad.append(
        el("button", { type: "button", "aria-label": c === "⌫" ? this.t("erase") : c, on: { pointerdown: (e) => e.preventDefault(), click: () => this.press(c) } }, c),
      );
    return pad;
  }
  press(c) {
    const node = this.inputs?.[this.into];
    if (!node) return;
    const max = Number(node.maxLength);
    this.draft[this.into] = c === "⌫" ? node.value.slice(0, -1) : (node.value + c).slice(0, max);
    node.value = this.draft[this.into];
    this.mark(this.into);
    this.audio.sfx("tick");
  }
  /** Digits typed while the picture has the keyboard still go to the field in hand. */
  typeAnywhere(e) {
    if (this.mode !== "play" || this.world.phase !== "set" || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^\d$/.test(e.key) && this.inputs?.length) {
      const i = Math.min(this.fieldCount() ? this.world.sel : this.into, this.inputs.length - 1);
      this.into = Math.max(0, i);
      this.press(e.key);
      this.focusField(this.into);
      e.preventDefault();
    } else if (e.key === "Enter" && this.fieldCount()) this.commit();
  }

  trayFields(add, w, k) {
    const n = this.fieldCount(k);
    const labels =
      k.kind === "sleeps"
        ? Array.from({ length: n }, (_, i) => this.t("askSleep", { who: this.t(`brood${i}`) }))
        : k.kind === "short"
          ? k.want.map(([p]) => this.t("raised", { p }))
          : [this.t(k.kind === "feast" ? "askFeast" : k.kind === "open" ? "askOpen" : k.kind === "hide" ? "askRange" : "askUnder", k)];
    const max = k.kind === "feast" || k.kind === "open" ? 3 : 2;
    const enter = (i) => {
      const empty = this.numbers().findIndex((x) => !x);
      if (empty >= 0 && empty !== i) this.focusField(empty);
      else this.commit();
    };
    const box = el(`div.fields.${n > 1 ? "tall" : "one"}`, { style: `--n:${n}` });
    const tone = k.kind === "sleeps" ? 0 : k.kind === "partner" ? 1 : -1;
    labels.forEach((text, i) => {
      const plain = tone < 0;
      box.append(el("label", { style: plain ? "" : `--c:${TONES[i + tone]}` }, el(plain ? "i.plain" : "i", null, text), this.entry(i, text, k.kind === "short" ? 2 : max, enter)));
    });
    const go = k.kind === "feast" ? "goFeast" : k.kind === "open" ? "goOpen" : k.kind === "short" ? "goShort" : "goBed";
    add(box, this.pad(), action(this.t(go), () => this.commit(), ".gold"), w.misses || w.again ? this.hintBox() : null);
  }

  trayPods(add, w, k) {
    const list = leaves(w);
    const two = w.nests.length > 1;
    let p = this.picked && w.trees[this.picked.tree]?.[this.picked.node];
    if (!p || p.kids) {
      const l = list[Math.min(w.sel, list.length - 1)] || list[0];
      this.picked = { tree: l.tree, node: l.node };
      p = w.trees[l.tree][l.node];
    }
    const row = el("div.podrow", { role: "group", "aria-label": this.t("pods") });
    list.forEach((l, i) => {
      const on = l.tree === this.picked.tree && l.node === this.picked.node;
      row.append(
        el(
          `button${l.nest >= 0 ? ".in" : ""}`,
          {
            type: "button",
            "data-k": `p${l.tree}.${l.node}`,
            "aria-pressed": String(on),
            "aria-label": this.t(l.nest < 0 ? "pod" : two ? (l.nest ? "podInB" : "podInA") : "podIn", { v: l.v }),
            on: { click: () => this.pickPod(l.tree, l.node, i) },
          },
          String(l.v),
        ),
      );
    });
    const parts = [row];
    if (p.nest < 0) {
      const go = (i) => (i === 0 && !this.draft[1] ? this.focusField(1) : this.split(parseWhole(this.draft[0]), parseWhole(this.draft[1])));
      parts.push(
        el(
          "div.pair",
          { role: "group", "aria-label": this.t("askSplit", { v: p.v }) },
          el("span", null, `${p.v} =`),
          this.entry(0, this.t("part1"), 3, go),
          el("span", null, "×"),
          this.entry(1, this.t("part2"), 3, go),
          action(this.t("goSplit"), () => this.split(parseWhole(this.draft[0]), parseWhole(this.draft[1])), ".primary"),
        ),
        this.pad(),
      );
    }
    const nests = el("div.row2");
    const into = (i, key) => {
      const b = action(this.t(key), () => this.nest(i));
      b.dataset.k = `n${i}`;
      nests.append(b);
    };
    if (p.nest >= 0) into(-1, "goOut");
    else if (two) {
      into(0, "goLeft");
      into(1, "goRight");
    } else into(0, "goNest");
    const close = action(this.t(two ? "goCloseTwo" : "goClose"), () => this.close(), ".gold");
    close.dataset.k = "close";
    nests.append(close);
    parts.push(nests, w.misses || w.again ? this.hintBox() : null);
    add(...parts);
    void k;
  }
  pickPod(tree, node, i = 0) {
    if (this.picked?.tree !== tree || this.picked?.node !== node) this.draft.length = 0;
    this.picked = { tree, node };
    this.note = "";
    this.stage.sel = i;
    this.audio.sfx("pickup", 0.5);
    this.refreshTray();
  }

  trayWheel(add) {
    // Holding is a wish the clock reads each tick, so losing the canvas's focus cannot drop it.
    const hold = el(
      "button.gold.hold",
      {
        type: "button",
        "data-k": "hold",
        on: {
          pointerdown: (e) => {
            if (e.button === 0) this.holding(true);
          },
          contextmenu: (e) => e.preventDefault(),
          keydown: (e) => {
            if (e.key !== " " && e.key !== "Enter") return;
            e.preventDefault();
            if (!e.repeat) this.holding(true);
          },
          keyup: () => this.holding(false),
          blur: () => this.holding(false),
        },
      },
      this.t("turnHold"),
    );
    const tap = (key, d) => {
      const b = action(this.t(key), () => {
        this.want = Math.max(0, Math.round(this.world.year + (this.world.turn > 0 && d > 0 ? 1 : 0)) + d);
        if (d > 0) this.want = this.world.year + 1;
      });
      b.dataset.k = key;
      return b;
    };
    add(this.record(), hold, el("div.row2", null, tap("turnBack", -1), tap("turnOne", 1)));
  }
  holding(on) {
    if (this.held === on) return;
    this.held = on;
    this.want = null;
    if (!on) this.input.lift(IN.RIGHT);
  }
  trayAfter(add, w) {
    if (this.view.mode !== "side" || !this.hints_) add(this.record());
    if (w.ok) {
      if (w.at + 1 < w.tasks.length) add(action(this.t("goNext"), () => this.act("Went on", "Siguió", { type: "next" }), ".gold"));
      else if (task(w).kind === "short") this.tray.hidden = this.view.mode !== "stack";
      return;
    }
    const b = action(this.t(usedUp(w) ? "goFresh" : "goRetry"), () => this.retry(), ".gold");
    b.dataset.k = "retry";
    add(b, this.hintBox());
  }

  /**
   * What has happened so far, in numbers: the years each brood sang or each shell opened.
   * It only ever lists years the wheel has already passed.
   */
  record() {
    const w = this.world;
    const k = task(w);
    if (k.kind === "short" || (this.view.mode !== "stack" && w.phase === "wheel")) return null;
    const rows = [];
    const add = (tone, name, up) => {
      const at = el("span", null, "");
      rows.push({ at, up });
      return el("p", { style: `--c:${tone}` }, el("i", null, name), at);
    };
    const lines = [];
    if (k.owl) lines.push(add("#efe2bd", this.t("owl"), (y) => y % k.owl === 0));
    sleepsOf(w).forEach((s, i) => lines.push(add(TONES[i], `${this.t(`brood${i}`)} ${s}`, (y) => awakeAt(k, s, y))));
    if (k.kind !== "queen" && !k.owl)
      w.nests.forEach((_, n) => {
        const vals = nestOf(w, n);
        if (w.nests.length > 1) lines.push(add("#efc152", this.t(n ? "nestB" : "nestA"), (y) => openShells(vals, y) === vals.length));
        else vals.forEach((v, i) => lines.push(add(toneOf(v), this.t("shellN", { v }), (y) => openShells(vals, y) > i)));
      });
    if (k.kind === "queen") lines.push(add("#efc152", this.t("queen"), (y) => openShells(nestOf(w), y) === w.nests[0].length));
    this.rows = rows;
    this.tally();
    return el("div.record", { role: "group", "aria-label": this.t("record") }, lines);
  }
  tally() {
    for (const { at, up } of this.rows || NONE) {
      const list = [];
      for (let y = 1; y <= this.world.year; y++) if (up(y)) list.push(y);
      const text = list.length > 9 ? `${list.slice(0, 4).join(", ")} … ${list.slice(-3).join(", ")}` : list.join(", ");
      at.textContent = text || "–";
    }
  }

  /** Two hints, only after a miss: the method, then one step about the student's own try. */
  hintBox() {
    const box = el("div.row2", { style: "grid-auto-flow:row" });
    const w = this.world;
    const lines = hintLines(w, w.last, (key, v) => this.t(key, v));
    // Before a try with these numbers there is only the method to offer.
    if (!w.misses) lines.length = 1;
    // Small screens have room for one: the step takes the method's place.
    for (let i = this.view.mode === "wide" ? 0 : Math.max(0, this.hints_ - 1); i < this.hints_; i++) box.append(el("p.hintbox", { role: "status" }, lines[i]));
    if (this.hints_ < lines.length)
      box.append(
        action(this.t(this.hints_ ? "hintMore" : "hint"), () => {
          this.openHints(this.hints_ + 1);
          (this.save.objects ||= {}).hint = { of: this.tryKey(), n: this.hints_ };
          this.persist();
          this.support(this.hints_ > 1 ? "hint-step" : "hint-method");
          this.audio.sfx("open");
          this.refreshTray();
        }),
      );
    return box;
  }

  openHints(n) {
    this.hints_ = n;
    if (n > 1 && pointsAtPod(this.world, this.world.last)) this.ring = unfinished(this.world);
  }

  // ---------- the finger and the mouse ----------
  pointer() {
    const c = this.canvas;
    c.style.touchAction = "none";
    const at = (e) => {
      const r = c.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * this.view.W, y: ((e.clientY - r.top) / r.height) * this.view.H };
    };
    c.addEventListener("pointerdown", (e) => {
      if (this.mode !== "play" || !e.isPrimary) return;
      const p = at(e);
      const hit = this.hit(p.x, p.y);
      if (!hit) return;
      c.setPointerCapture?.(e.pointerId);
      this.drag = { ...hit, x0: p.x, y0: p.y, x: p.x, y: p.y, moved: false, v: 0, was: this.world.year + this.world.turn };
      if (hit.what === "pod") this.pickPod(hit.tree, hit.node, hit.i);
      if (hit.what === "wheel" && this.world.phase === "set") {
        this.stage.rattle();
        this.audio.sfx("wood", 0.4);
        if (!this.told.locked) this.say("wren", this.t("locked"), "curious");
        this.told.locked = 1;
      }
    });
    c.addEventListener("pointermove", (e) => {
      const d = this.drag;
      const p = at(e);
      if (!d) {
        c.style.cursor = this.mode === "play" && this.hit(p.x, p.y) ? "pointer" : "";
        return;
      }
      d.v = d.v * 0.7 + (p.x - d.x) * 0.3;
      d.x = p.x;
      d.y = p.y;
      if (Math.hypot(p.x - d.x0, p.y - d.y0) > 7) d.moved = true;
      if (!d.moved) return;
      if (d.what === "wheel" && this.world.phase === "wheel") this.want = Math.max(0, d.was + (d.x - d.x0) / YEAR);
      if (d.what === "husk") this.carve(d);
    });
    const up = (e) => {
      const d = this.drag;
      this.drag = null;
      if (!d || this.mode !== "play") return;
      if (d.what === "pod" && d.moved && e.type === "pointerup") {
        const l = place(this.view, this.world);
        const into = nestAt(this.world, l, d.x, d.y);
        const now = this.world.trees[d.tree][d.node].nest;
        if (into !== now && (into >= 0 || (now >= 0 && d.y < l.ground))) this.nest(into);
      } else if (d.what === "nest" && !d.moved && this.picked) {
        const p = this.world.trees[this.picked.tree][this.picked.node];
        if (p.nest !== d.i) this.nest(d.i);
      } else if (d.what === "husk" && !d.moved) this.focusField(d.i);
      else if (d.what === "wheel" && this.world.phase === "wheel") {
        // A flick keeps the heavy wheel going a little.
        if (d.moved) this.want = Math.max(0, this.want + Math.max(-3, Math.min(9, (d.v * 9) / YEAR)));
        else this.want = this.world.year + 1;
      }
    };
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
  }
  hit(x, y) {
    const w = this.world;
    const l = place(this.view, this.world);
    const reach = Math.max(POD + 4, 24 / this.view.scale);
    if (w.trees.length && w.phase === "set") {
      const list = leaves(w);
      let best = null;
      let near = reach;
      list.forEach((p, i) => {
        if (p.nest >= 0) return;
        const s = this.spots[p.tree]?.[p.node];
        const d = s ? Math.hypot(s.x - x, s.y - y) : 99;
        if (d < near) {
          near = d;
          best = { what: "pod", tree: p.tree, node: p.node, i };
        }
      });
      if (best) return best;
      const i = nestAt(w, l, x, y);
      if (i >= 0) {
        const j = shellAt(w, l, i, x, y);
        if (j >= 0) {
          const s = w.nests[i][j];
          return { what: "pod", tree: s.tree, node: s.node, i: list.findIndex((q) => q.tree === s.tree && q.node === s.node) };
        }
        return { what: "nest", i };
      }
    }
    if (w.phase === "set" && this.fieldCount() && !w.nests.length && Math.abs(y - l.burrow) < l.half) {
      const n = rooms(w);
      const first = n - this.fieldCount();
      for (let i = first; i < n; i++) if (Math.abs(x - roomX(l, n, i)) < roomHalf(l, n)) return task(w).kind === "feast" ? null : { what: "husk", i: i - first };
    }
    if (y > l.rim - 16 && x < l.scene) return { what: "wheel" };
    return null;
  }
  /** One ring for every few units of the finger's path. */
  carve(d) {
    const k = task(this.world);
    const top = k.hi || 60;
    const n = Math.max(k.lo || 1, Math.min(top, Math.round(Math.abs(d.x - d.x0) / RING) + (k.lo || 1) - (k.lo ? 1 : 0)));
    if (String(n) === this.draft[d.i]) return;
    this.draft[d.i] = String(n);
    if (this.inputs[d.i]) this.inputs[d.i].value = String(n);
    this.into = d.i;
    this.mark(d.i);
    this.audio.sfx("tick", 0.6);
  }

  /** A finger on the wheel is only another way to hold the arrow key, so it replays the same. */
  tick() {
    const w = this.world;
    if (this.held) {
      if (w.phase === "wheel") this.input.press(IN.RIGHT);
      else this.holding(false);
    }
    if (this.want !== null) {
      if (w.phase !== "wheel") this.want = null;
      const now = w.year + w.turn;
      const gap = this.want === null ? 0 : this.want - now;
      this.input.lift(IN.RIGHT | IN.LEFT);
      if (gap > 0.02) this.input.press(IN.RIGHT);
      else if (gap < -0.3) this.input.press(IN.LEFT);
      else if (!this.drag) this.want = null;
      if (this.want === null) this.input.lift(IN.RIGHT | IN.LEFT);
    }
    super.tick();
  }

  // ---------- events ----------
  handle(e) {
    super.handle(e);
    if (e.type === "outcome") {
      // Any finished try: a restart brings other numbers, not another free guess.
      this.used(e.vars.shown || e.ok);
      this.keep();
    } else if (e.type === "year" && revealed(this.world)) this.used(true);
  }
  /** Remember that this level's numbers are used, and the task itself when its answer was on screen. */
  used(seen) {
    const o = (this.save.objects ||= {});
    o.seen ||= {};
    o.peeked ||= {};
    const { id } = this.level;
    const key = JSON.stringify(task(this.world));
    const list = o.peeked[id] || [];
    if (o.seen[id] && (!seen || list.includes(key))) return;
    o.seen[id] = 1;
    if (seen && !list.includes(key)) o.peeked[id] = [...list, key].slice(-4);
    this.persist();
  }
  peeked() {
    return this.save.objects?.peeked?.[this.level.id] || NONE;
  }
  /** Save the spot in the middle of a task: splits, nests and misses are there after a reload. */
  keep() {
    if (this.mode !== "play" || this.world.over) return;
    this.save.checkpoint = { level: this.levelIndex, id: `t${this.world.at}`, snapshot: this.subject.snapshot() };
    this.persist();
  }
  note_(i, long = 0.5, level = 0.5) {
    const a = this.audio;
    if (!a.ready() || a.vol.sfx <= 0 || a.muted) return;
    try {
      const [midi, voice] = NOTE[i];
      a.sound(a.pools.sfx, a.place({ x: 0.3 + i * 0.12 }), voice, midi, a.ctx.currentTime + 0.01, long, level);
    } catch {
      /* a lost note is never a lost turn */
    }
  }

  onEvent(e) {
    const w = this.world;
    const s = this.stage;
    const a = this.audio;
    const t = this.show.t;
    switch (e.type) {
      case "select":
        this.into = w.sel;
        if (w.trees.length) {
          const l = leaves(w)[w.sel];
          if (l) this.pickPod(l.tree, l.node, w.sel);
        } else this.mark(w.sel);
        a.sfx("tick");
        break;
      case "locked":
        s.rattle();
        a.sfx("wood", 0.4);
        break;
      case "bed":
        s.bed(t);
        a.sfx("paper");
        this.say("wren", this.t(this.coarse.matches ? "helloTurnTouch" : "helloTurn"), "curious");
        this.refreshTray(true);
        break;
      case "frost":
        s.frost(t);
        a.sfx("glass");
        this.cues.play(t, [[0.9, () => a.sfx("glass", 0.7)], [1.7, () => a.sfx("glass", 0.8)]]);
        break;
      case "holds":
        s.holds(t);
        a.sfx("discover");
        this.say("wren", this.t("holds"), "celebrate");
        this.refreshTray(true);
        break;
      case "year":
        this.newYear(e);
        break;
      case "split":
        this.wasSplit(e);
        break;
      case "nest":
        s.nested(e.into, t);
        a.sfx(e.into >= 0 ? "wood" : "pickup", 0.8);
        break;
      case "freeDone":
        s.glad(t);
        a.sfx("discover");
        this.say("wren", this.t("freeDone"), "celebrate");
        this.refreshTray(true);
        break;
      case "back":
        this.want = null;
        this.hints_ = 0;
        this.ring = null;
        s.back(w, t);
        break;
      case "task": {
        const fresh = e.fresh;
        this.fresh();
        s.reset(w, t);
        if (!this.reduced && !fresh) this.wipe.open(0.35, 0.5);
        if (fresh) this.say("wren", this.t("fresh"), "curious");
        else this.greet();
        this.refreshTray(true);
        this.refreshHud();
        break;
      }
      case "outcome":
        this.want = null;
        s.judged(e, w, t);
        if (e.ok) {
          this.bravo(w);
          this.plant(w);
          if (w.level === LEVELS.length - 1) this.finale();
        }
        else this.hush(e);
        this.refreshTray(true);
        break;
    }
  }

  newYear(e) {
    const s = this.stage;
    const a = this.audio;
    const fast = this.world.end > 90;
    s.year(e, this.world, this.show.t);
    this.tally();
    if (e.up.length) for (const i of e.up) this.note_(i, 0.45, e.up.length > 1 ? 0.55 : 0.42);
    else if (e.shells || e.nests?.some(Boolean)) a.sfx("wood", Math.min(1, 0.35 + 0.2 * Math.max(e.shells, ...(e.nests.length ? e.nests : [0]))));
    else if (!fast || e.y % 5 === 0) a.sfx("tick", 0.4);
    if (task(this.world).kind === "free" && e.shells === 1 && !this.told.opened) {
      this.told.opened = 1;
      this.say("wren", this.t("firstOpen"), "curious");
    }
    if (e.owl) a.sfx("whoosh", 0.5, { size: "medium" });
  }
  wasSplit(e) {
    this.timeline.resolve({ ok: !!e.ok, key: e.ok ? "forks" : e.how === "dust" ? "dust" : e.left > 0 ? "spillLeft" : "spillShort", vars: { a: e.a, b: e.b, v: e.v, k: Math.abs(e.left) } });
    this.evidence.decision(this.level.id, this.level.lesson, "split-pod", !!e.ok, { detail: { pod: e.v, answer: `${e.a}x${e.b}` } });
    this.stage.split(e, this.world, this.show.t);
    this.draft.length = 0;
    this.into = 0;
    if (e.ok) {
      this.audio.sfx("creak");
      this.audio.sfx("pickup");
      const l = leaves(this.world)[this.world.sel];
      this.picked = l ? { tree: l.tree, node: l.node } : null;
      if (!this.told.forks) this.say("wren", this.t("forks", { a: e.a, b: e.b }), "celebrate");
      this.told.forks = 1;
      this.ring = null;
    } else {
      this.audio.sfx(e.how === "dust" ? "steam" : "wood");
      const k = Math.abs(e.left);
      const key = e.how === "dust" ? "dust" : e.left > 0 ? (k === 1 ? "spillOne" : "spillLeft") : "spillShort";
      this.say("wren", this.t(key, { a: e.a, b: e.b, k, v: e.v }), "worried");
    }
    this.persist();
  }
  /** A finished factor tree stands behind the oak from now on, in the shape it was split. */
  plant(w) {
    if (!w.trees.length) return;
    this.save.objects ||= {};
    const wood = (this.save.objects.wood ||= []);
    for (const tree of w.trees) {
      const shape = (i) => (tree[i].kids ? tree[i].kids.map(shape) : tree[i].v);
      wood.push(shape(0));
    }
    this.save.objects.wood = wood.slice(-7);
  }
  /** They are up: the chord, the wings, the whole wood joins in. */
  bravo(w) {
    const up = sleepsOf(w).map((_, i) => i).filter((i) => awakeAt(task(w), sleepsOf(w)[i], w.year));
    const song = up.length ? up : [0, 1, 2];
    this.cues.play(this.show.t, [
      [0.15, () => song.forEach((i) => this.note_(i, 1.1, 0.5))],
      [0.75, () => song.forEach((i) => this.note_(i, 0.5, 0.45))],
      [1.05, () => song.forEach((i) => this.note_(i, 1.6, 0.55))],
    ]);
  }
  /** The last night: flower after flower opens to a rising song, then Toad has a last word. */
  finale() {
    const t = this.show.t;
    const song = [0, 1, 2, 1, 2, 0, 2];
    this.cues.play(t, [...song.map((i, n) => [2.4 + n * 0.42, () => this.note_(i, 0.9, 0.42)]), [5.6, () => [0, 1, 2].forEach((i) => this.note_(i, 2.6, 0.55))]]);
    this.later(3.4, () => this.mode === "play" && this.world.phase === "judged" && this.world.ok && this.say("wren", this.t("finale"), "celebrate"));
  }
  /** Silence at a feast is real silence, with one cough. */
  hush(e) {
    if (e.key === "noSeam") this.audio.sfx("heavy", 0.6);
    else if (e.key === "noHide") this.audio.sfx("whoosh", 1, { size: "large" });
    else this.cues.play(this.show.t, [[1.1, () => this.audio.sfx("strain", 0.3)]]);
  }

  // ---------- words ----------
  objective(w) {
    const k = task(w);
    if (w.phase === "frost") return this.t("objFrost");
    if (w.phase === "judged" && w.ok && w.level === LEVELS.length - 1) return this.t("objFinale");
    if (w.phase === "judged" && k.kind !== "free") return this.t(w.ok ? { hide: "objSafe", short: "objFits" }[k.kind] || "objDone" : "objMiss");
    if (w.phase === "wheel" && k.kind !== "free")
      return this.t("objWheel", { then: this.t(k.kind === "feast" || k.kind === "open" ? "thenFeast" : k.roots ? "thenNest" : "thenSleep", { y: k.through || w.end }) });
    switch (k.kind) {
      case "sleeps":
        if (k.broods > 1) return this.t(k.fussy ? "objFussy" : "objTrio", { y: k.years[0] });
        return this.t("objFlowers", { a: k.years[0], b: k.years[1], h: k.pots });
      case "feast":
        return this.t(k.c ? "objFeast3" : "objFeast", k);
      case "partner":
        return this.t("objPartner", { a: k.a, y: k.duet });
      case "hide":
        return this.t("objHide", { o: k.owl, y: k.through });
      case "free":
        return this.t("objFree");
      case "open":
        return k.power ? this.t("objStack", { p: `${k.shells[0]}${SUP[k.shells.length]}` }) : this.t("objOpen", { a: k.shells[0], b: k.shells[1] });
      case "tree":
        return this.t("objTree", k);
      case "share":
        return this.t("objShare", { n: k.n, l: k.limit });
      case "short":
        return this.t("objShort", k);
      default:
        return this.t("objQueen", k);
    }
  }
  describe(w) {
    const k = task(w);
    const out = [this.objective(w), `${this.t("year")} ${w.year}.`];
    const list = sleepsOf(w);
    list.forEach((s, i) => out.push(this.t(s ? "dBed" : "dBedOpen", { who: this.t(`brood${i}`), s })));
    if (list.length && w.year) {
      const up = list.map((s, i) => (awakeAt(k, s, w.year) ? this.t(`brood${i}`) : "")).filter(Boolean);
      out.push(up.length ? this.t("dUp", { who: up.join(", ") }) : this.t("dNone"));
    }
    w.nests.forEach((n, i) => n.length && out.push(this.t("dNest", { list: nestOf(w, i).join(", ") })));
    const hang = leaves(w).filter((l) => l.nest < 0);
    if (hang.length) out.push(this.t("dPods", { list: hang.map((l) => l.v).join(", ") }));
    return out.join(" ");
  }

  // ---------- drawing ----------
  drawBackdrop() {}
  draw(ctx, w, t) {
    const v = this.view_;
    if (v.lang !== this.lang) {
      v.lang = this.lang;
      v.words = { year: this.t("year"), years: this.t("years"), brood: [0, 1, 2].map((i) => this.t(`brood${i}`)) };
      v.owl = (o) => this.t("owlTag", { o });
      v.limit = (l) => this.t("limitTag", { l });
    }
    v.mode = this.mode;
    v.drag = this.drag;
    v.picked = this.picked;
    v.ring = this.ring;
    v.reduced = this.reduced;
    v.lowfx = this.lowfx;
    v.scale = this.view.scale;
    v.trees = this.save.objects?.wood || NONE;
    drawScene(ctx, w, t, place(this.view, this.world), v);
  }
}

define("ewl-the-long-nap", TheLongNap);
export { nestR };
