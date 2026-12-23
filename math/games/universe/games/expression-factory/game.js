// EXPRESSION FACTORY — a press hall that runs on expressions (6-5, 6-6, 6-8, 6-14, 6-15).
//
// The student stamps mathematics on the line's own plates with its keys, then
// pulls the lever. Crates carrying a value of the letter ride the belt, every
// machine changes the number on them, and the scale at the end weighs each one.
// A line right for one crate and wrong for another shows exactly which fail.

import { el, setView } from "../../runtime/chrome.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { createWorld, LEVELS, lessonOf, platesOf } from "./levels.js";
import { KEYPAD, sceneLayout } from "./layout.js";
import { machineText } from "./math.js";
import { Stage } from "./render.js";
import { mechanicOf, refuse, rules } from "./rules.js";
import { STRINGS } from "./strings.js";

const CSS = `.caption,.prompt,.toast,.touch{display:none!important}
.xf{position:absolute;inset:0;pointer-events:none;font-variant-numeric:tabular-nums}
.frame[data-view=stack] .xf,.frame[data-view=side] .xf{inset:auto;left:var(--sx);top:var(--sy);width:var(--sw);height:var(--sh)}
.xf>*,.xf .plate{position:absolute}
.xf button{pointer-events:auto;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.xf .board{display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:2px 10px;line-height:1.15;background:linear-gradient(180deg,#1c4a57,#0b2b36);border:3px solid #c9932f;border-radius:14px;box-shadow:0 6px 16px rgba(2,13,18,.5),inset 0 1px 0 rgba(255,240,200,.35)}
.xf .board small{color:#f2b84b;font-weight:700;font-size:14px}
.xf .board h2{margin:0;color:#fff6e0;font-size:clamp(20px,2.4vw,32px);text-wrap:balance;white-space:pre-wrap}
.xf .board h2.long{font-size:clamp(17px,1.9vw,23px)}
.xf .board span{color:#cfe6e2;font-size:14px}
.xf .plate{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:1px 4px;min-width:0;min-height:44px;overflow:hidden;background:linear-gradient(180deg,#fbf3dc,#e7d9b4);color:#1d2a30;border:2px solid #7a5a22;border-radius:9px;box-shadow:inset 0 3px 8px rgba(80,55,15,.28)}
.xf .plate small{font-size:14px;line-height:1.1;font-weight:700;color:#5a4318;white-space:nowrap}
.xf .plate b{font-size:clamp(19px,2.2vw,28px);line-height:1.15;white-space:nowrap}
.xf .plate b.long{font-size:clamp(15px,1.7vw,21px)}
.xf .plate.fixed{background:linear-gradient(180deg,#d6e6e4,#a9c2c2);border-color:#3c5d62}
.xf .plate.into{outline:4px solid #6fe3d8;outline-offset:6px}
.xf .plate:disabled{opacity:1;cursor:default}
.xf .say{display:flex;align-items:center;gap:8px;margin:0;padding:3px 12px;font-weight:700;font-size:clamp(14px,1.4vw,17px);line-height:1.25;background:rgba(5,24,32,.9);border:1px solid #3a7690;border-radius:14px 14px 14px 4px;color:#eef6f8;overflow:hidden}
.xf .say b{color:#6fe3d8}
.xf .say.bad{border-color:#ffb08f}
.xf .keys{display:grid;gap:5px;grid-auto-rows:1fr;padding:6px;background:linear-gradient(180deg,#3c5b60,#213b41);border-radius:14px;box-shadow:inset 0 1px 0 rgba(255,240,200,.3),0 8px 20px rgba(2,13,18,.5)}
.xf .keys button{min-width:0;min-height:0;padding:0;font-size:clamp(20px,2vw,28px);border-radius:10px}
.xf .keys button.lever{grid-column:span 2;font-size:clamp(15px,1.3vw,19px);line-height:1.1;padding:0 4px}
.frame[data-view=stack] .xf .keys{padding:0;background:none;box-shadow:none}
.xf .keys[data-cols="6"] button.lever{grid-column:1/-1}
.frame[data-view=stack] .xf .board h2{font-size:clamp(19px,5.6vw,30px)}
.frame[data-view=stack] .xf .board h2.long{font-size:clamp(16px,4.5vw,22px)}
.frame[data-view=stack] .xf .plate b{font-size:22px}
.frame[data-view=stack] .xf .plate b.long{font-size:16px}
.frame[data-view=stack] .xf .say{font-size:14px}
:host([data-contrast]) .xf .board,:host([data-contrast]) .xf .say,:host([data-contrast]) .xf .keys{background:#000;border-color:#fff}
:host([data-contrast]) .xf .plate{background:#fff;color:#000;border-color:#000}`;

const TYPED = { "-": "−", "*": "×", "/": "÷", "+": "+", "(": "(", ")": ")" };
const KEY_NAMES = { "÷": "divide", "×": "times", "−": "minus", "+": "plus", "⌫": "erase" };
const OBJ = { words: "objWords", evaluate: "objEvaluate", build: "objBuild", match: "objMatch", identify: "objIdentify", twin: "objTwin", streamline: "objStreamline" };
const TITLES = { words: "oWords", evaluate: "oEvaluate", build: "oBuild", match: "oMatch", identify: "oIdentify", twin: "oTwin", streamline: "oStreamline" };
const HELLO = ["helloWords", "helloBuild", "helloTwin", "helloStream"];
const mech = (id, action, relationship, stateChange, visible, evidence) => ({ id, action, relationship, stateChange, visible, evidence });

class ExpressionFactory extends UniverseGame {
  static def = {
    id: "expression-factory",
    title: { en: "EXPRESSION FACTORY", es: "FÁBRICA DE EXPRESIONES" },
    tagline: {
      en: "The Algebra Works runs on expressions. Stamp the line, run the crates, and prove it works for every x.",
      es: "La Fábrica de Álgebra funciona con expresiones. Graba la línea, pasa las cajas y demuestra que funciona para cada x.",
    },
    bed: "factory",
    lessons: ["6-5", "6-6", "6-8", "6-14", "6-15"],
    uses: {},
    concepts: [],
    levels: [
      {
        id: "word-crates",
        lesson: "6-5",
        standard: "6.AT.6a",
        title: { en: "Word Crates", es: "Cajas de palabras" },
        discovery: {
          en: "Key words name operations: sum means +, product means ×. To evaluate, put the number in for the letter, multiply first, then add or subtract.",
          es: "Las palabras clave nombran operaciones: suma significa +, producto significa ×. Para evaluar, pon el número en lugar de la letra, multiplica primero y luego suma o resta.",
        },
      },
      {
        id: "assembly-line",
        lesson: "6-5",
        standard: "6.AT.6a",
        title: { en: "Assembly Line", es: "Línea de ensamblaje" },
        discovery: {
          en: "An expression is a set of operations done to a number. Order matters: 3x + 2 means multiply by 3 first, then add 2.",
          es: "Una expresión es un conjunto de operaciones que se le hacen a un número. El orden importa: 3x + 2 significa multiplicar por 3 primero y luego sumar 2.",
        },
      },
      {
        id: "twin-lines",
        lesson: "6-6",
        lessons: ["6-6", "6-8"],
        standard: "6.AT.7",
        title: { en: "Twin Lines", es: "Líneas gemelas" },
        discovery: {
          en: "Equivalent expressions give the same value for every x: 2(x + 3) and 2x + 6 are two lines that never disagree.",
          es: "Las expresiones equivalentes dan el mismo valor para cada x: 2(x + 3) y 2x + 6 son dos líneas que nunca difieren.",
        },
      },
      {
        id: "streamline",
        lesson: "6-14",
        lessons: ["6-14", "6-15"],
        standard: "6.AT.7",
        title: { en: "Streamline", es: "Simplificar" },
        discovery: {
          en: "Combining like terms and the distributive property rebuild a long expression with fewer steps and the same value.",
          es: "Combinar términos semejantes y la propiedad distributiva rehacen una expresión larga con menos pasos y el mismo valor.",
        },
      },
    ],
    mechanics: [
      mech("words-to-symbols", "stamp the expression a phrase names", "key words name operations; fewer than and less than reverse the order", "crates ride the line stamped on the plate", "each crate shows what it weighs, too heavy, too light or right", "accuracy decision with the expression; tag op-reversed-subtraction or op-reversed-division"),
      mech("evaluate-expression", "stamp the number in for the letter, then the value", "an expression has one value for each value of its variable", "the crate is weighed", "the value sits right, heavy or light on the scale", "accuracy decision; tag order-of-operations-left-to-right"),
      mech("write-expression", "set each machine's sign and number", "the chain of machines is the expression", "each crate's number changes at every machine", "the scale takes right crates and rejects wrong ones", "accuracy decision; tag order-of-operations-left-to-right"),
      mech("match-expression", "stamp a built line's expression, or build the line words describe", "a line and its written expression give every crate the same value", "the crates run", "line value and yours, crate for crate", "accuracy decision; any equivalent form counts"),
      mech("equivalent-expressions", "build a different line beside the old one", "equivalent expressions agree for every x", "the same crates run", "old value and yours on each crate", "accuracy decision; tag algebra-distributive-partial"),
      mech("simplify-expression", "rebuild a long line with two machines", "combine like terms; distribute", "the same crates through fewer machines", "old value and yours on each crate", "accuracy decision"),
    ],
  };

  static strings = STRINGS;

  constructor() {
    super();
    this.rules = rules;
    this.stage = new Stage();
    this.drafts = [];
    this.sel = 0;
    this.note = "";
    this.sig = "";
    this.asked = {};
    this.cache = { mode: "", key: "" };
    // The buttons stand on the drawn machines, so the picture does not lean in.
    this.camera.push = () => {};
    const css = new CSSStyleSheet();
    css.replaceSync(CSS);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, css];
    this.ui = {
      board: el("div.board"),
      say: el("p.say"),
      keys: el("div.keys", { role: "group" }),
    };
    this.ui.root = el("div.xf", { hidden: true }, this.ui.board, this.ui.say, this.ui.keys);
    this.$("hud").before(this.ui.root);
    this.plateNodes = [];
    this.addEventListener("keydown", (e) => this.typed(e), true);
    this.relayout();
  }

  // ---------- the shell, for a game played on its plates ----------
  relayout() {
    super.relayout();
    if (!this.ui) return;
    const v = this.view;
    this.$("touch").hidden = true;
    if (v.mode !== "wide") {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // One unit is one CSS pixel: the whole screen under the bar, or between the two side columns.
      const x = v.mode === "side" ? 150 : 0;
      const y = v.mode === "stack" ? v.bar : 0;
      const w = v.mode === "side" ? vw - x - 64 : vw;
      const h = vh - y;
      Object.assign(v, { x, y, w, h, W: w, H: h, scale: 1, strip: 0, pads: 0 });
      setView(w, h);
      this.camera.resize(w, h);
      const frame = this.$("frame");
      for (const [k, n] of Object.entries({ sx: x, sy: y, sw: w, sh: h, strip: 0, pads: 0 })) frame.style.setProperty(`--${k}`, `${n}px`);
      const dpr = this.settings.lowfx || this.plain ? 1 : Math.min(2, window.devicePixelRatio || 1);
      this.camera.px = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (this.subject) this.camera.setBounds(0, 0, this.view.W, this.view.H);
    this.sig = "";
  }
  bounds() {
    return { x: 0, y: 0, w: this.view.W, h: this.view.H };
  }
  /** What the arrow keys move: which plate the keys stamp. */
  focus() {
    return { x: this.sel, y: 0 };
  }
  aim() {
    return { x: this.camera.viewW / 2, y: this.camera.viewH * 0.56, face: 0 };
  }
  titleShot() {
    const { W, H } = this.view;
    return { x: W / 2, y: H / 2, zoom: 1, fx: 0.5, fy: 0.5 };
  }
  progress(w) {
    return [w.at + (w.phase === "done" ? 1 : 0), w.total];
  }
  toast(t) {
    if (t === this.t("checkpointHit")) return;
    this.note = t;
  }

  // ---------- worlds and fresh numbers ----------
  dealOf(level, at) {
    return this.save.objects?.deals?.[`${level}:${at}`] | 0;
  }
  createWorld(index, seed) {
    return createWorld(index, seed, { deal: this.dealOf(index, 0), launched: this.lesson });
  }
  /** The level, with the lesson it is evidence for on this launch (6-8 opens the 6-6 level). */
  get level() {
    const l = this.def.levels[this.levelIndex];
    return { ...l, lesson: lessonOf(l, this.lesson) };
  }
  handle(e) {
    super.handle(e.type === "outcome" ? { ...e, lesson: this.level.lesson } : e);
  }

  previewLevel(index) {
    super.previewLevel(index);
    this.clearPlates();
  }
  startLevel(index, checkpoint = null) {
    // A save from the walking factory has no order in it: keep how far it had come.
    let old = null;
    if (checkpoint) {
      const snap = JSON.parse(checkpoint.snapshot);
      if (snap.v !== 2) old = snap;
    }
    super.startLevel(index, old ? null : checkpoint);
    if (old?.rooms?.length) {
      const share = old.rooms.filter((r) => r.done).length / old.rooms.length;
      const at = Math.floor(share * this.world.total);
      this.act("Back to your line", "De vuelta a tu línea", { type: "resume", at, deal: this.dealOf(index, at) });
    }
  }
  onLevelStart(index) {
    this.clearPlates();
    this.say("ori", this.t(HELLO[index]), "curious");
    this.ui.keys.querySelector("button")?.blur();
    this.canvas.focus({ preventScroll: true });
  }
  onRewind() {
    this.clearPlates();
  }
  clearPlates() {
    this.drafts = [];
    this.sel = 0;
    this.note = "";
    this.sig = "";
    this.stage.stamps.length = 0;
  }

  /** Something done that is not a decision: it rewinds and replays, and is not judged. */
  act(en, es, a) {
    this.timeline.mark("travel", { en, es }, a);
    this.timeline.resolve({ ok: true, key: "" });
    this.subject.drain(this.events);
    for (let i = 0; i < this.events.length; i++) this.handle(this.events[i]);
    this.events.length = 0;
  }

  // ---------- the plates ----------
  plates() {
    let edit = 0;
    return platesOf(this.world.order).map((p, i) => ({ ...p, i, edit: p.type === "fixed" ? -1 : edit++ }));
  }
  editable() {
    return this.plates().filter((p) => p.type !== "fixed");
  }
  press(key) {
    const w = this.world;
    if (this.mode !== "play") return;
    if (key === "RUN") return this.lever();
    if (w.phase !== "set") return;
    const list = this.editable();
    const plate = list[Math.min(this.sel, list.length - 1)];
    const have = this.drafts[plate.i] || "";
    if (key === "⌫") this.drafts[plate.i] = have.slice(0, -1);
    else if (have.length < (plate.type === "machine" ? 4 : plate.type === "number" ? 4 : 16))
      this.drafts[plate.i] = have + (key === "L" ? w.order.letter : key);
    this.note = "";
    this.sel = list.indexOf(plate);
    this.audio.sfx("tick");
  }
  pick(edit) {
    if (this.world.phase !== "set" || edit < 0) return;
    this.sel = edit;
  }
  nudge(d) {
    const n = this.editable().length + 1;
    this.sel = (this.sel + d + n) % n;
  }

  /** Physical keys, caught before the walking controls see them. */
  typed(e) {
    if (this.mode !== "play" || e.altKey || e.ctrlKey || e.metaKey) return;
    this.audio.unlock();
    const onControl = e.composedPath()[0];
    const tag = onControl?.tagName;
    const inDeck = this.ui.root.contains(onControl);
    const letter = this.world.order.letter;
    let key = null;
    if (/^\d$/.test(e.key)) key = e.key;
    else if (e.key.toLowerCase() === letter || e.key.toLowerCase() === "x") key = "L";
    else if (TYPED[e.key]) key = TYPED[e.key];
    else if (e.key === "Backspace") key = "⌫";
    else if (e.key === "Enter" && (onControl === this.canvas || onControl?.classList?.contains("plate") || (inDeck && !onControl.matches(":focus-visible")))) key = "RUN";
    else if ((inDeck || tag !== "CANVAS") && (e.key === "ArrowLeft" || e.key === "ArrowRight") && inDeck) {
      this.nudge(e.key === "ArrowLeft" ? -1 : 1);
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (!key) return;
    e.preventDefault();
    e.stopPropagation();
    this.press(key);
  }

  lever() {
    const w = this.world;
    if (this.mode !== "play") return;
    if (w.phase === "judged") return this.onward();
    if (w.phase !== "set") return;
    const plates = this.plates();
    const v = plates.map((p) => this.drafts[p.i] || "");
    const bad = refuse(w.order, v);
    if (bad) {
      this.note = this.t(bad.key);
      this.sel = plates[bad.plate].edit;
      this.audio.sfx("tick");
      return;
    }
    this.note = "";
    const said = plates.map((p) => (p.type === "fixed" ? "" : v[p.i])).filter(Boolean).join(", ");
    const at = plates.findIndex((p) => p.id === "predict");
    if (at >= 0) {
      const choice = v[at];
      const right = w.order.predicted;
      this.prediction = { mechanic: "evaluate-expression", choice, judge: () => Number(choice) === right };
    }
    // These numbers have now been tried: a miss, a reload or a rewind meets others.
    this.save.objects ||= {};
    this.save.objects.deals ||= {};
    this.save.objects.deals[`${w.level}:${w.at}`] = w.order.deal + 1;
    this.stage.stamps.length = 0;
    this.decide(
      "commit",
      { en: `Stamped ${said}`, es: `Grabó ${said}` },
      { type: "commit", v },
      { mechanic: mechanicOf(w.order), lesson: this.level.lesson, support: w.miss ? "retry" : undefined, detail: { plates: v } },
    );
    this.persist();
  }

  /** After the scale has spoken: the next order, or the same one with new numbers. */
  async onward() {
    const w = this.world;
    const kind = w.order.kind === "twin" ? "Twin" : w.order.kind === "streamline" ? "Stream" : "";
    if (w.ok && kind && !this.asked[kind]) {
      this.asked[kind] = true;
      await this.explain({
        prompt: this.t(`explain${kind}`),
        frames: [this.t(`frame${kind}1`), this.t(`frame${kind}2`)],
        mechanic: mechanicOf(w.order),
      });
      if (this.mode !== "play") return;
    }
    const at = this.world.ok ? Math.min(this.world.at + 1, this.world.total - 1) : this.world.at;
    this.clearPlates();
    this.act("Next order", "Siguiente pedido", { type: "next", deal: this.dealOf(this.world.level, at) });
    this.persist();
  }

  onEvent(e) {
    switch (e.type) {
      case "nudge":
        if (this.mode === "play") this.nudge(e.d);
        break;
      case "lever":
        this.audio.sfx("power");
        break;
      case "stamp":
        this.stage.stamp(e.k, this.show.t);
        this.audio.sfx("lock");
        break;
      case "outcome":
        if (!e.ok) this.camera.kick(3);
        else this.fx.burst("spark", this.view.W * 0.4, this.view.H * 0.55, { count: 18, speed: 190, color: 7 });
        this.sig = "";
        break;
    }
  }

  // ---------- words ----------
  objective(w) {
    return this.t(OBJ[w.order.kind], { n: w.order.n, letter: w.order.letter });
  }
  describe(w) {
    return `${this.tx(this.level.title)}. ${this.title(w)}. ${this.objective(w)}`;
  }
  title(w) {
    const o = w.order;
    return this.t(TITLES[o.kind], { phrase: this.tx(o.phrase), show: o.show, letter: o.letter, n: o.n });
  }
  hint(w) {
    if (w.phase !== "judged" || w.ok) return "";
    const o = w.order;
    const family = o.kind === "words" ? "words" : o.kind;
    if (!w.miss) return this.t(`${family}1`);
    return this.t(o.kind === "words" ? `${o.key}2` : `${family}2`, { x: w.rows.find((r) => r.weight !== "ok")?.x ?? o.xs[0] });
  }

  // ---------- the deck ----------
  place(node, r) {
    const { W, H } = this.view;
    node.style.left = `${(r.x / W) * 100}%`;
    node.style.top = `${(r.y / H) * 100}%`;
    node.style.width = `${(r.w / W) * 100}%`;
    node.style.height = `${(r.h / H) * 100}%`;
  }
  layout() {
    const { W, H, mode } = this.view;
    const n = platesOf(this.world.order).length;
    const key = `${W}:${H}:${mode}:${n}`;
    if (this.cache.key !== key) this.cache = { key, value: sceneLayout(W, H, mode, n) };
    return this.cache.value;
  }

  /** Bring the buttons up to date; nothing is rebuilt while the student's focus is on it. */
  refreshDeck() {
    const playing = this.mode !== "title" && this.mode !== "done";
    this.ui.root.hidden = !playing;
    if (!playing) return;
    const w = this.world;
    const o = w.order;
    const L = this.layout();
    const plates = this.plates();
    const said = this.caption && this.caption.who !== "ori" ? "" : this.caption?.text || "";
    const sig = [this.lang, w.level, w.at, o.deal, w.phase, w.miss, this.sel, this.drafts.join("|"), this.note, said, this.view.W, this.view.H].join();
    if (sig === this.sig) return;
    this.sig = sig;
    const judged = w.phase === "judged";

    // The order sign.
    const title = this.title(w);
    this.place(this.ui.board, L.board);
    this.ui.board.replaceChildren(
      el("small", null, this.t("order", { n: w.at + 1, total: w.total })),
      el(title.length > 30 ? "h2.long" : "h2", null, title),
      ...(o.kind === "evaluate" ? [] : [el("span", null, this.t("subNumbers", { letter: o.letter }))]),
    );

    // The plates.
    while (this.plateNodes.length < plates.length) {
      const i = this.plateNodes.length;
      const b = el("button.plate", { type: "button", on: { click: () => this.pick(this.plates()[i]?.edit ?? -1) } }, el("small"), el("b"));
      this.plateNodes.push(b);
      this.ui.root.insertBefore(b, this.ui.say);
    }
    let machines = 0;
    this.plateNodes.forEach((b, i) => {
      const p = plates[i];
      b.hidden = !p;
      if (!p) return;
      this.place(b, L.heads[i]);
      const isMachine = p.type === "machine" || p.type === "fixed";
      if (isMachine) machines++;
      const label = isMachine ? this.t("machine", { n: machines }) : p.id === "predict" ? this.t("predictPlate", { x: o.predict }) : this.t(p.id);
      const raw = p.type === "fixed" ? machineText(o.target[p.slot]) : w.phase === "set" ? this.drafts[p.i] || "" : w.text[p.i] || "";
      const shown = p.type === "machine" && raw.length > 1 ? `${raw[0]} ${raw.slice(1)}` : raw;
      b.firstChild.textContent = label;
      b.lastChild.textContent = shown || "▁";
      b.lastChild.className = shown.length > 7 ? "long" : "";
      b.className = `plate ${p.type}${w.phase === "set" && p.edit === this.sel ? " into" : ""}`;
      b.disabled = p.type === "fixed";
      b.setAttribute("aria-label", `${label}: ${shown || this.t("emptyPlate")}`);
      b.setAttribute("aria-pressed", String(w.phase === "set" && p.edit === this.sel));
    });

    // What is being said.
    const hint = this.hint(w);
    const verdict = judged ? this.t(w.ok ? "okRun" : w.copy ? "sameLine" : "missRun") : "";
    const line = judged ? [verdict, this.note].filter(Boolean).join(" ") : this.note || (w.phase === "run" ? this.t("running") : said || this.objective(w));
    this.place(this.ui.say, L.say);
    this.ui.say.className = `say${judged && !w.ok ? " bad" : ""}`;
    this.ui.say.replaceChildren(el("span", null, hint && !w.ok ? hint : line));

    // The keys.
    const keys = this.ui.keys;
    this.place(keys, L.keys);
    keys.setAttribute("aria-label", this.t("keys"));
    if (keys.dataset.cols !== String(L.cols)) {
      keys.dataset.cols = String(L.cols);
      keys.style.gridTemplateColumns = `repeat(${L.cols},1fr)`;
      keys.replaceChildren(
        ...KEYPAD[L.cols].map((k) =>
          el(k === "RUN" ? "button.lever.gold" : "button", { type: "button", "data-key": k, on: { click: () => this.press(k) } }),
        ),
      );
    }
    for (const b of keys.children) {
      const k = b.dataset.key;
      if (k === "RUN") {
        b.textContent = this.t(!judged ? "lever" : w.ok ? (w.at + 1 < w.total ? "nextOrder" : "lastOrder") : "again");
        b.disabled = w.phase === "run";
        b.classList.toggle("into", this.sel >= this.editable().length);
      } else {
        b.textContent = k === "L" ? o.letter : k;
        b.disabled = w.phase !== "set";
        if (KEY_NAMES[k]) b.setAttribute("aria-label", this.t(KEY_NAMES[k]));
        else b.removeAttribute("aria-label");
      }
    }
  }

  // ---------- picture ----------
  drawBackdrop() {}
  draw(ctx, w, t) {
    const plates = this.plates();
    this.stage.draw(ctx, w, {
      layout: this.layout(),
      W: this.view.W,
      H: this.view.H,
      t,
      mode: this.mode === "title" || this.mode === "done" ? this.mode : "play",
      plates,
      sel: this.sel,
      words: (k, vars) => this.t(k, vars),
    });
  }
  render(dt) {
    const w = this.world;
    // Numbers already tried are never dealt again, whatever brought the old ones back.
    if (this.mode === "play" && w.phase === "set" && this.dealOf(w.level, w.at) > w.order.deal) {
      this.clearPlates();
      this.act("New numbers", "Números nuevos", { type: "redeal", deal: this.dealOf(w.level, w.at) });
    }
    super.render(dt);
    this.refreshDeck();
  }

  /** For tests and the browser driver: what to stamp on each editable plate to ship this order. */
  solution() {
    const o = this.world.order;
    const chain = (m) => machineText(m, o.letter).replaceAll(" ", "");
    return this.editable().map((p) => {
      if (p.type === "machine") return chain(o.alt[p.slot]);
      if (p.id === "predict") return String(o.predicted);
      if (p.id === "value") return String(o.value);
      return o.ans.replaceAll(" ", "").replaceAll("-", "−").replaceAll("*", "×").replaceAll("/", "÷");
    });
  }
}

define("ewl-expression-factory", ExpressionFactory);
export { ExpressionFactory, LEVELS };
