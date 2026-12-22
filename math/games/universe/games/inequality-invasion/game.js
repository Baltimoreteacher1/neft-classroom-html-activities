// INEQUALITY INVASION — a gentle real-time strategy game (8-4, 8-5, 8-6, 8-7).
//
// Glimmers drift through Lantern Valley, each carrying a number. You guide them
// with gates: a gate holds one rule, written as an inequality or drawn as a
// number-line graph. Release the wave and every glimmer is tested at the gate.
// Then the world gives its own verdict: the bridge past the gate holds or dips
// into the stream, the flower door opens or stays shut, the scale balances or
// tips. Nothing is harmed: a glimmer that cannot cross floats off downstream.

import { el } from "../../runtime/chrome.js";
import { action } from "../../runtime/controls.js";
import * as panels from "../../runtime/panels.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { IN } from "../../runtime/sim.js";
import { firstStep, spoken } from "./hints.js";
import { AT, createWorld, FLOOR, LEVELS, machinesOf, migrateSave, PATH_Y } from "./levels.js";
import { closed, exprAt, gatesPass, linearText, ruleText, truth, upward, waveFor } from "./math.js";
import { draw, drawBackdrop, slotX } from "./render.js";
import { currentRoom, mechanicOf, rules, rulesText } from "./rules.js";
import { STRINGS } from "./strings.js";

const LESSONS = ["8-4", "8-5", "8-6", "8-7"];

/**
 * A row of toggle buttons that keep their place: a choice only changes which one is
 * pressed, so the keyboard stays on the button just used.
 */
function chips(options, isOn, pick) {
  const paint = () =>
    buttons.forEach((b, i) => {
      b.setAttribute("aria-pressed", String(isOn(options[i])));
    });
  const buttons = options.map((o) =>
    el(
      "button",
      {
        type: "button",
        on: {
          click: () => {
            pick(o);
            paint();
          },
        },
      },
      o.label,
    ),
  );
  paint();
  return el("div.chips", null, buttons);
}

const SHEET = `
.lessons{margin:.4em 0}
.dial{display:grid;grid-template-columns:1fr auto 4.2em auto;gap:8px;align-items:center}
.dial input{min-height:44px;width:100%;text-align:center;font:inherit;font-size:1.25em;font-weight:700;color:var(--glow);background:var(--navy);border:2px solid var(--navy3);border-radius:10px}
.dial input:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.set{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.set>span{min-width:4.6em}
.graph{display:block;width:100%;height:auto;max-height:96px;background:var(--navy);border:1px solid var(--navy3);border-radius:12px}
.need{color:var(--gold);font-weight:700;min-height:1.4em}
.frame[data-view=stack] .objective{font-size:14px}
.frame[data-view=stack] .objective small,.frame[data-view=stack] .panel .muted{font-size:14px}
.frame[data-view=side] .hud .objective,.frame[data-view=side] .veil .titleblock .muted{font-size:14px}
.titleblock .muted.muted,.objective.objective,.objective.objective small,.prompt.prompt,.tools button,.muted{font-size:max(14px,.9em)}
.prompt.prompt{font-size:clamp(14px,1.6cqw,16px)}
.frame[data-view=wide] .prompt[data-show]{left:auto;right:1.2cqw;top:calc(1.6cqw + 56px);bottom:auto;transform:none}
`;

class InequalityInvasion extends UniverseGame {
  static def = {
    id: "inequality-invasion",
    title: { en: "INEQUALITY INVASION", es: "INVASIÓN DE DESIGUALDADES" },
    tagline: {
      en: "Glimmers drift through Lantern Valley, each carrying a number. Set the gates so only the right ones reach each garden.",
      es: "Los destellos cruzan el Valle de los Faroles, cada uno con un número. Pon las puertas para que solo lleguen a cada jardín los que deben.",
    },
    bed: "shield",
    lessons: LESSONS,
    uses: {},
    concepts: [],
    levels: [
      {
        id: "first-light",
        lesson: "8-4",
        standard: "6.AT.9",
        title: { en: "First Light", es: "Primera luz" },
        discovery: {
          en: "“At most” and “at least” include the limit: ≤ and ≥. “Less than” and “more than” leave it out: < and >.",
          es: "“Como máximo” y “como mínimo” incluyen el límite: ≤ y ≥. “Menos de” y “más de” lo dejan fuera: < y >.",
        },
      },
      {
        id: "pollen-path",
        extra: true,
        lesson: "8-4",
        standard: "6.AT.9",
        title: { en: "Pollen Path", es: "Camino de polen" },
        discovery: {
          en: "A limit can be written about x, or about x + 3. Each needs its own number, and both can be right.",
          es: "Un límite se puede escribir sobre x o sobre x + 3. Cada uno necesita su número, y los dos pueden estar bien.",
        },
      },
      {
        id: "the-edge",
        extra: true,
        lesson: "8-4",
        standard: "6.AT.9",
        title: { en: "The Edge", es: "Justo en el límite" },
        discovery: {
          en: "Try the limit itself. If the situation still works there, the symbol needs its “or equal to” line.",
          es: "Prueba el límite mismo. Si la situación todavía funciona ahí, el símbolo necesita la línea de “o igual a”.",
        },
      },
      {
        id: "open-closed",
        extra: true,
        lesson: "8-5",
        standard: "6.AT.9",
        title: { en: "Open or Closed", es: "Abierto o cerrado" },
        discovery: {
          en: "A closed circle means that number is a solution. An open circle means it is not. The shading shows all the others.",
          es: "Un círculo cerrado dice que ese número es solución. Uno abierto dice que no. La sombra muestra todas las demás.",
        },
      },
      {
        id: "who-belongs",
        extra: true,
        lesson: "8-5",
        standard: "6.AT.9",
        title: { en: "Who Belongs?", es: "¿Quién vive aquí?" },
        discovery: {
          en: "Different inequalities can agree on some numbers and disagree on others. The graph shows where.",
          es: "Dos desigualdades distintas pueden coincidir en unos números y no en otros. La gráfica muestra dónde.",
        },
      },
      {
        id: "mirror-signs",
        extra: true,
        lesson: "8-5",
        standard: "6.AT.9",
        title: { en: "Mirror Signs", es: "Letreros al revés" },
        discovery: {
          en: "4 < x and x > 4 say the same thing. Read it starting from x before you shade.",
          es: "4 < x y x > 4 dicen lo mismo. Léela empezando por x antes de sombrear.",
        },
      },
      {
        id: "deep-valley",
        lesson: "8-6",
        standard: "6.AT.8",
        title: { en: "Deep Valley", es: "Valle profundo" },
        discovery: {
          en: "Solve an inequality like an equation: undo the last operation first, and do the same to both sides.",
          es: "Resuelve una desigualdad como una ecuación: deshaz primero la última operación y haz lo mismo en los dos lados.",
        },
      },
      {
        id: "moving-gate",
        extra: true,
        lesson: "8-6",
        standard: "6.AT.8",
        title: { en: "The Moving Gate", es: "La puerta que se mueve" },
        discovery: {
          en: "Every step of solving is a true inequality about the same glimmers. You can stop at any step that fits.",
          es: "Cada paso al resolver es una desigualdad verdadera sobre los mismos destellos. Puedes parar en el paso que te sirva.",
        },
      },
      {
        id: "which-way",
        extra: true,
        lesson: "8-6",
        standard: "6.AT.8",
        title: { en: "Which Way?", es: "¿Hacia qué lado?" },
        discovery: {
          en: "Shade from the solved inequality. Then test one shaded number and one unshaded number in the original.",
          es: "Sombrea según la desigualdad resuelta. Luego prueba en la original un número sombreado y uno sin sombrear.",
        },
      },
      {
        id: "exact-or-limit",
        extra: true,
        lesson: "8-7",
        standard: "6.AT.9",
        title: { en: "Exact or Limit?", es: "¿Exacto o límite?" },
        discovery: {
          en: "One exact value: write an equation. A limit with many answers: write an inequality.",
          es: "Un valor exacto: escribe una ecuación. Un límite con muchas respuestas: escribe una desigualdad.",
        },
      },
      {
        id: "twin-gates",
        lesson: "8-7",
        standard: "6.AT.9",
        title: { en: "Twin Gates", es: "Puertas gemelas" },
        discovery: {
          en: "Two limits need two inequalities at once. A solution must make both true.",
          es: "Dos límites necesitan dos desigualdades a la vez. Una solución debe hacer verdaderas las dos.",
        },
      },
      {
        id: "one-or-many",
        extra: true,
        lesson: "8-7",
        standard: "6.AT.9",
        title: { en: "One or Many?", es: "¿Uno o muchos?" },
        discovery: {
          en: "Seeing one number in a problem does not make it an equation. Ask how many answers would work.",
          es: "Ver un solo número en un problema no lo hace una ecuación. Pregunta cuántas respuestas servirían.",
        },
      },
    ],
    mechanics: [
      {
        id: "write-inequality",
        action: "work a boundary out of a situation, then set a gate's symbol and number",
        relationship: "load + x ≤ limit: x ≤ limit − load; at least: ≥; more than: >",
        stateChange: "the gate tests every glimmer's number; the machine tests the real total",
        visible:
          "the bridge holds or dips under, the door opens or stays shut; a glimmer wrongly turned away crosses safely",
        evidence:
          "accuracy decision per wave; tags inequality-boundary-inclusion and inequality-direction-flipped",
      },
      {
        id: "graph-inequality",
        action: "place a circle, open or close it, and shade a side",
        relationship: "the graph is the solution set",
        stateChange: "the gate lets in exactly the shaded numbers",
        visible: "the graph over the arch; glimmers on the shaded side pass",
        evidence: "accuracy decision; tag inequality-graph-direction",
      },
      {
        id: "solve-inequality",
        action: "solve a two-step inequality to set a one-step gate",
        relationship: "inverse operations on both sides, the symbol kept (positive coefficients)",
        stateChange: "the gate tests the solved rule; the path then multiplies and adds",
        visible: "each glimmer wears its own substitution (3·6 + 2) onto the bridge, which holds or not",
        evidence: "accuracy decision with the rule",
      },
      {
        id: "move-the-gate",
        action: "choose the post the gate stands at, and the rule for that post",
        relationship: "equivalent inequalities: x ≤ 8 before the pool is 2x ≤ 16 after it",
        stateChange: "the gate reads the number as it is at that post",
        visible: "glimmers are turned away before or after the pool or pollen",
        evidence: "accuracy decision with the post and the rule",
      },
      {
        id: "choose-model",
        action: "choose an equation or an inequality for a situation",
        relationship: "one value: =; a limit: <, ≤, >, ≥",
        stateChange: "the gate admits one number or a range",
        visible: "one lit lantern beside a crowd that could have crossed, or a scale that tips",
        evidence: "accuracy decision with the rule",
      },
      {
        id: "compound-inequality",
        action: "set two gates in a row",
        relationship: "a solution satisfies both inequalities",
        stateChange: "a glimmer must pass both gates and both machines",
        visible: "glimmers turned away at the first or the second gate",
        evidence: "accuracy decision with both rules; a prediction for one glimmer",
      },
    ],
  };

  static strings = STRINGS;

  rules = rules;
  said = {};
  asked = {};
  predicted = new Set();
  /** Glimmers of a missed wave on their way out, by room: { list, at }. Only seen, never simulated. */
  gone_ = [];

  connectedCallback() {
    if (!this.started) {
      migrateSave(this.save);
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(SHEET);
      this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, sheet];
    }
    super.connectedCallback();
  }

  // ---------- fresh numbers ----------
  /** 0: the authored rooms. Any other number is a seed for generate(). */
  runOf(index) {
    const n = this.save.objects.runs?.[LEVELS[index].id] | 0;
    return n && (this.seed % 9973) + n;
  }

  newNumbers() {
    this.save.objects.runs ||= {};
    const id = this.level.id;
    this.save.objects.runs[id] = (this.save.objects.runs[id] | 0) + 1;
    if (this.save.objects.misses) delete this.save.objects.misses[id];
    this.startLevel(this.levelIndex);
  }

  createWorld(index, seed) {
    return createWorld(index, seed, this.runOf(index), this.missesOf(index));
  }

  /** How often each garden of a level has been missed. Saved, so numbers a wave was tried on never return. */
  missesOf(index) {
    this.save.objects.misses ||= {};
    return (this.save.objects.misses[LEVELS[index].id] ||= []);
  }

  /** Change a garden's numbers now, as a recorded step that rewinds and replays like any other. */
  renew(i, n) {
    this.timeline.mark(
      "travel",
      { en: "New numbers", es: "Números nuevos" },
      { type: "renew", room: i, n },
    );
    this.timeline.resolve({ ok: true, key: "" });
    this.subject.drain(this.events);
    for (const e of this.events) this.handle(e);
    this.events.length = 0;
  }

  /** A rewind or an old checkpoint may bring back numbers that were already missed: move them on. */
  moveOn() {
    const misses = this.missesOf(this.levelIndex);
    this.world.rooms.forEach((r, i) => {
      if (!r.done && !r.run && (r.stale || (r.n | 0) < (misses[i] | 0)))
        this.renew(i, Math.max((r.n | 0) + 1, misses[i] | 0));
    });
  }

  onRewind() {
    this.moveOn();
  }

  /** Save how many sets of numbers a garden has used up: 1 more once a wave is out, none more once it is lit. */
  spend(r, more) {
    this.missesOf(this.levelIndex)[r.i] = (r.n | 0) + more;
    this.persist();
  }

  toast(text) {
    super.toast(text);
    this.refreshHud();
  }

  /** On a phone a toast hangs below the objective, however long the objective has become. */
  refreshHud() {
    super.refreshHud();
    const node = this.$("toast");
    if (node.hidden) return;
    node.style.top = "";
    if (this.view.mode !== "stack") return;
    const box = this.$("objective").getBoundingClientRect();
    const frame = this.$("frame").getBoundingClientRect();
    node.style.top = `${Math.max(box.bottom - frame.top, this.view.y) + 10}px`;
  }

  /** Put the level's place in the save now, not at the next garden. */
  keep(id) {
    this.save.checkpoint = { level: this.levelIndex, id, snapshot: this.subject.snapshot() };
    this.persist();
  }

  // ---------- level select: lessons first, then that lesson's three levels ----------
  openVeil(node, cls = "") {
    if (cls === "title") node.querySelector('[role="group"]')?.replaceWith(this.levelPicker());
    if (this.mode === "done") node.querySelector(".row")?.append(this.newButton());
    super.openVeil(node, cls);
  }

  newButton() {
    return action(this.t("newNumbers"), () => this.newNumbers());
  }

  levelPicker() {
    const here = this.level.lesson;
    const go = (i) => {
      this.levelIndex = i;
      this.previewLevel(i);
      panels.openTitle(this);
    };
    const pick = (label, on, click) =>
      el("button", { type: "button", "aria-pressed": String(on), on: { click } }, label);
    const { levels } = this.def;
    let n = 0;
    return el(
      "div",
      null,
      el(
        "div.row.center.lessons",
        { role: "group", "aria-label": this.t("lessons") },
        LESSONS.map((l) =>
          pick(this.t(l), l === here, () => go(levels.findIndex((x) => x.lesson === l))),
        ),
      ),
      el(
        "div.row.center.levels",
        { role: "group", "aria-label": this.t("mapTitle") },
        levels.map((lv, i) => {
          if (lv.lesson !== here) return null;
          n++;
          const tick = this.save.completed.includes(lv.id) ? "✓ " : "";
          return pick(`${tick}${n}. ${this.tx(lv.title)}`, i === this.levelIndex, () => go(i));
        }),
        this.save.completed.includes(this.level.id) ? this.newButton() : null,
      ),
    );
  }

  // ---------- camera ----------
  /** The glimmer to watch: on a machine, then proving itself, then the one farthest along. */
  lead(r) {
    let best = null;
    for (const g of r.run.glimmers) {
      if (g.state === "test" || g.state === "proof") return g;
      if (g.state === "path" && (!best || g.x > best.x)) best = g;
    }
    return best;
  }

  /** Where the show is, or 0 when the camera belongs to Wren. */
  stageX(w) {
    for (const r of w.rooms)
      if (r.run) {
        const g = this.lead(r);
        if (g?.state === "proof") return r.x0 + machinesOf(r)[g.m] - 40;
        if (g) this.leadX = Math.max(r.x0 + 200, g.x + 40);
        return this.leadX || r.x0 + 200;
      }
    this.leadX = 0;
    if (w.show < 0) return 0;
    const r = w.rooms[w.show];
    const garden = r.x0 + AT.garden - 20;
    if (!r.stale) return garden;
    // After a miss, look at the glimmer that went the wrong way: alone on a phone, with the garden on a wide screen.
    const g = r.last?.find((x) => x.proved) || r.last?.find((x) => x.by < 0 && x.state === "side");
    if (!g) return garden;
    const x = slotX(r, g);
    return this.view.mode === "wide" ? (x + garden) / 2 : x + 60;
  }

  focus(w) {
    return {
      x: this.stageX(w) || w.p.x + w.p.w / 2,
      y: w.p.y - 160,
      face: this.stageX(w) ? 0 : w.p.face,
    };
  }

  /** On a phone the shell pulls the view back to Wren; during a wave it stays with the glimmers. */
  aim() {
    const f = super.aim();
    const x = this.stageX(this.world);
    return x ? { x, y: f.y, face: 0 } : f;
  }

  bounds(w) {
    return { x: 0, y: 0, w: w.w, h: w.h };
  }

  drawBackdrop(ctx, cam, w, t) {
    drawBackdrop(ctx, cam, w, this.reduced ? 0 : t, {
      lowfx: this.lowfx,
      lesson: LESSONS.indexOf(this.level.lesson),
      homes: this.def.levels,
      lit: this.save.completed,
    });
  }

  // ---------- words ----------
  unit(r) {
    return this.t(r.whole ? "lan" : "kg");
  }

  limitText(r, { say, c }) {
    const limit = { say, c, whole: r.whole };
    return spoken(this.strings[this.lang], { limit }).limit;
  }

  listText(list) {
    return list.join(this.t("and"));
  }

  t(key, vars) {
    // An inequality or a weight never breaks across two lines.
    return super
      .t(key, vars && spoken(this.strings[this.lang], vars))
      .replace(/ ([+−×=<≤>≥]) (?=[\dx])/g, "\u00a0$1\u00a0")
      .replace(/(\d) kg/g, "$1\u00a0kg");
  }

  missionText(r) {
    if (r.kind === "solve") return this.t("solveMission", { p: linearText(r.p) });
    if (r.kind === "sign") return this.t("signMission", { p: linearText(r.p) });
    if (r.kind === "sort")
      return this.t("sortMission", { keep: this.listText(r.keep), leave: this.listText(r.leave) });
    const out = r.tests.map((x) =>
      x.load
        ? this.t(x.m, { limit: this.limitText(r, x), b: x.load, u: this.unit(r) })
        : this.t("share", { limit: this.limitText(r, x), n: r.ops[0].n }),
    );
    if (r.ops[0]?.op === "+") out.push(this.t("pollen", { n: r.ops[0].n }));
    return out.join(" ");
  }

  /** The short words painted on each machine, built once per language and world. */
  signs(w) {
    let key = `${this.lang}:${w.level}:${w.run}`;
    for (const r of w.rooms) key += `:${r.n | 0}`;
    if (this.signsKey !== key) {
      this.signsKey = key;
      this.words = { stream: this.t("stream"), release: this.t("release") };
      this.boards = w.rooms.map((r) => ({
        tests: r.tests.map((x) =>
          r.kind === "story"
            ? this.limitText(r, x)
            : r.kind === "sort"
              ? `${this.t("lives")}: ${r.keep.join(", ")}`
              : linearText(r.p),
        ),
        under: r.kind === "sort" ? `${this.t("not")}: ${r.leave.join(", ")}` : "",
        loads: r.tests.map((x) => (x.load ? `${x.load}${r.whole ? "" : " kg"}` : "")),
        block: r.tests.map((x) => `${x.c} kg`),
        ops: r.ops.map((o) => `${o.op} ${o.n}`),
      }));
    }
    return this.boards;
  }

  draw(ctx, w, t) {
    const v = (this.drawing ||= {});
    v.boards = this.signs(w);
    v.words = this.words;
    v.hot = this.hot;
    v.acting = this.mode === "panel";
    // The world waits behind a console or a menu: Wren stands, and does not hang in mid-stride.
    v.still = this.mode === "panel" || this.mode === "pause";
    v.gone = this.gone_;
    // While there is something to see on the water, the prompt stands clear of it.
    const show = w.rooms.some((r) => r.run || r.stale);
    if (show !== this.showing) this.$("prompt").toggleAttribute("data-show", (this.showing = show));
    v.oriMood = this.oriMood;
    v.talk = this.caption?.who === "ori";
    v.calm = this.reduced;
    v.lowfx = this.lowfx;
    v.camera = this.camera;
    // The smallest world size that is still 14 px on this screen.
    v.min = Math.min(24, 14 / (this.view?.scale || 1));
    draw(ctx, w, this.reduced ? 0 : t, v);
  }

  onLevelStart(index, resumed) {
    this.said = {};
    this.predicted.clear();
    this.gone_ = [];
    if (resumed) this.moveOn();
    this.audio.layers(this.world.rooms.filter((r) => r.done).length, this.world.rooms.length);
    if (!resumed) this.say("ori", this.t(`hello:${LEVELS[index].id}`), "curious");
  }

  objective(w) {
    if (w.rooms.every((r) => r.done)) return this.t("objExit");
    const r = currentRoom(w);
    if (r.done) return this.t("objNext");
    if (r.run) return this.t("objRunning");
    if (r.stale) return this.t("objStale");
    // A phone has room for the situation alone; the prompt under Wren says what to do.
    if (this.view.mode !== "wide") return this.missionText(r);
    const next = r.rules.every(Boolean) ? "doRelease" : r.gates > 1 ? "doGates" : "doGate";
    return `${this.missionText(r)} ${this.t(next)}`;
  }

  describe(w) {
    const r = currentRoom(w);
    const list = r.last || [];
    const pick = (state) =>
      list
        .filter((g) => g.state === state)
        .map((g) => g.v)
        .join(", ") || this.t("none");
    return [
      this.tx(this.level.title),
      this.missionText(r),
      r.done || r.run ? this.objective(w) : "",
      r.face === "graph" ? this.graphWords(r.rules[0]) : rulesText(r),
      list.length ? this.t("lastWave", { in: pick("garden"), out: pick("side") }) : "",
    ]
      .filter(Boolean)
      .join(". ");
  }

  graphWords(s) {
    if (!s?.sym || s.k === null) return this.t("graphBlank");
    if (s.sym === "=") return this.t("graphOne", { k: s.k });
    return this.t("graphIs", {
      k: s.k,
      circle: this.t(closed(s.sym) ? "wClosed" : "wOpen"),
      side: this.t(upward(s.sym) ? "wRight" : "wLeft"),
    });
  }

  // ---------- where to go, what to use ----------
  stations(r) {
    if (r.done || r.run) return [];
    const out = [];
    const n = r.gates > 1 ? r.gates : r.posts;
    for (let i = 0; i < n; i++)
      out.push({
        id: `gate${r.i}-${i}`,
        room: r.i,
        gate: r.gates > 1 ? i : 0,
        post: r.gates > 1 ? 0 : i,
        spot: i,
        type: "gate",
        x: r.x0 + AT.posts[i],
        what: r.posts > 1 ? this.t("usePost") : this.t("useGate", { n: i + 1 }),
      });
    if (r.rules.every(Boolean) && !r.stale)
      out.push({
        id: `lever${r.i}`,
        room: r.i,
        type: "lever",
        x: r.x0 + AT.lever,
        what: this.t("useLever"),
      });
    return out;
  }

  interactable(w) {
    this.hot = null;
    if (w.rooms.some((r) => r.run))
      return w.fast ? null : { id: "hurry", type: "hurry", what: this.t("useHurry") };
    if (!w.p.ground) return null;
    const px = w.p.x + w.p.w / 2;
    let best = null;
    for (const s of this.stations(currentRoom(w))) {
      const d = Math.abs(px - s.x);
      if (d < 60 && (!best || d < Math.abs(px - best.x))) best = s;
    }
    if (best?.type === "gate") this.hot = `${best.room}:${best.spot}`;
    return best;
  }

  nextStop(w) {
    if (w.rooms.some((r) => r.run)) return null;
    if (w.rooms.every((r) => r.done))
      return { id: "exit", x: w.exit.x + 60, y: FLOOR, what: this.t("whatNext") };
    const r = w.rooms.find((x) => !x.done);
    const unset = r.stale ? 0 : r.rules.findIndex((x) => !x);
    if (unset < 0)
      return { id: `lever${r.i}`, x: r.x0 + AT.lever, y: FLOOR, what: this.t("whatLever") };
    return {
      id: `room${r.i}-${unset}`,
      x: r.x0 + AT.posts[r.gates > 1 ? unset : 0],
      y: FLOOR,
      what: this.t("whatNext"),
    };
  }

  interact(s) {
    // The key itself hurries the wave (rules.js reads it, so a replay hurries too); a click presses it.
    if (s.type === "hurry") {
      this.input.press(IN.ACT);
      return this.input.lift(IN.ACT);
    }
    this.moveOn();
    const r = this.world.rooms[s.room];
    if (r.run || r.done) return;
    if (s.type === "gate") this.gateConsole(r, s);
    else this.leverConsole(r);
  }

  // ---------- consoles ----------
  /** A whole number the student types or steps to. Starts empty: no value is offered. */
  dial(label, get, set, max) {
    const input = el("input", {
      type: "text",
      inputmode: "numeric",
      autocomplete: "off",
      maxlength: 2,
      "aria-label": label,
      value: get() ?? "",
      on: {
        input: () => {
          const s = input.value.trim();
          set(/^\d+$/.test(s) && Number(s) <= max ? Number(s) : null);
        },
      },
    });
    const step = (d) => () => {
      const v = Math.max(0, Math.min(max, (get() ?? 0) + d));
      input.value = String(v);
      set(v);
      this.audio.sfx("tick");
    };
    return el(
      "div.dial",
      null,
      el("span", null, label),
      el("button", { type: "button", "aria-label": this.t("less"), on: { click: step(-1) } }, "−"),
      input,
      el("button", { type: "button", "aria-label": this.t("more"), on: { click: step(1) } }, "+"),
    );
  }

  /** The student's graph while it is being built: circle, open or closed, and the shaded side. */
  graphView(s) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 360 84");
    svg.setAttribute("class", "graph");
    svg.setAttribute("role", "img");
    const add = (tag, attrs, text) => {
      const n = document.createElementNS(NS, tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      if (text !== undefined) n.textContent = text;
      svg.append(n);
    };
    const paint = () => {
      svg.textContent = "";
      const lo = Math.max(0, (s.k ?? 5) - 5);
      const at = (v) => 30 + (v - lo) * 30;
      add("path", { d: "M12 34H348", stroke: "#f4ecd8", "stroke-width": 2 });
      for (let v = lo; v <= lo + 10; v++) {
        add("path", { d: `M${at(v)} 27V41`, stroke: "#f4ecd8", "stroke-width": 2 });
        add(
          "text",
          { x: at(v), y: 64, "text-anchor": "middle", "font-size": 17, fill: "#eef3fb" },
          v,
        );
      }
      if (s.k !== null) {
        const x = at(s.k);
        const up = s.side === "right";
        if (s.side)
          add("path", {
            d: up ? `M${x} 34H338M330 25L344 34L330 43` : `M${x} 34H22M30 25L16 34L30 43`,
            stroke: "#6fe3d8",
            "stroke-width": 6,
            fill: "none",
          });
        add("circle", {
          cx: x,
          cy: 34,
          r: 9,
          fill: s.dot === "closed" ? "#6fe3d8" : "#0d1b2e",
          stroke: s.dot ? "#6fe3d8" : "#a9b6d3",
          "stroke-width": 3,
          ...(s.dot ? {} : { "stroke-dasharray": "4 3" }),
        });
      }
      svg.setAttribute("aria-label", this.graphWords({ sym: symOf(s), k: s.k }));
    };
    paint();
    return { svg, paint };
  }

  gateConsole(r, at) {
    const was = r.rules[at.gate];
    const e = exprAt(r.ops, at.post);
    // A number belongs to its post: at another post the dial starts empty again.
    const keep = was && was.post === at.post;
    const s = {
      sym: was?.sym ?? null,
      k: keep ? was.k : null,
      dot: was ? (closed(was.sym) ? "closed" : "open") : null,
      side: was ? (upward(was.sym) ? "right" : "left") : null,
    };
    const graph = r.face === "graph";
    const first = r.runs > 1 && firstStep(r, at.gate, at.post);
    this.openPanel(this.t("gateTitle", { n: at.gate + 1 }), (body) => {
      const need = el("p.need", { role: "status" });
      const math = graph ? null : el("div.math");
      const view = graph ? this.graphView(s) : null;
      const show = () => {
        need.textContent = "";
        if (graph) view.paint();
        else math.textContent = `${e} ${s.sym ?? "□"} ${s.k ?? "□"}`;
      };
      const set = (then) => () => {
        const sym = graph ? symOf(s) : s.sym;
        if (!sym || s.k === null) {
          need.textContent = this.t(graph ? "needGraph" : "needBoth");
          return;
        }
        this.closePanel();
        const text = ruleText({ sym, k: s.k }, e);
        this.decide(
          "rule",
          { en: `Gate ${at.gate + 1}: ${text}`, es: `Puerta ${at.gate + 1}: ${text}` },
          { type: "rule", room: r.i, gate: at.gate, post: at.post, sym, k: s.k },
          { mechanic: mechanicOf(r) },
        );
        const now = this.world.rooms[r.i];
        if (then) return this.release(now);
        // "Guide me there" is for getting around: carry on to the next thing to set.
        const stop = this.settings.guide && this.nextStop(this.world);
        if (stop) this.travel(stop);
      };
      const sort = r.kind === "sort";
      body.append(
        el("p.note", null, this.missionText(r)),
        sort
          ? null
          : el(
              "p.muted",
              null,
              this.t(r.kind !== "story" ? "xIs" : r.whole ? "xIsLan" : "xIsKg"),
            ),
        r.posts > 1
          ? el(
              "p.muted",
              null,
              this.t(at.post ? "postLater" : "postFirst", { e }),
              r.dial < 60 ? ` ${this.t("dialStops", { n: r.dial })}` : "",
            )
          : null,
        first ? el("p.note.first", null, this.t(first.key, first.vars)) : null,
        graph ? view.svg : math,
      );
      const number = this.dial(
        this.t(graph ? "circleAt" : "gateK"),
        () => s.k,
        (v) => {
          s.k = v;
          show();
        },
        r.dial,
      );
      const pick = (label, key, options) =>
        el(
          "div.set",
          { role: "group", "aria-label": label },
          el("span", null, label),
          chips(
            options.map(([value, text]) => ({ label: this.t(text), value })),
            (o) => s[key] === o.value,
            (o) => {
              s[key] = o.value;
              show();
            },
          ),
        );
      if (graph)
        body.append(
          number,
          pick(this.t("circle"), "dot", [
            ["open", "open"],
            ["closed", "closed"],
          ]),
          pick(this.t("shade"), "side", [
            ["left", "left"],
            ["right", "right"],
          ]),
        );
      else
        body.append(
          el(
            "div.set",
            { role: "group", "aria-label": this.t("gateSym") },
            chips(
              r.syms.map((x) => ({ label: x, value: x })),
              (o) => o.value === s.sym,
              (o) => {
                s.sym = o.value;
                show();
              },
            ),
          ),
          number,
        );
      body.append(
        need,
        r.gates > 1 ? null : action(this.t("gateSet"), set(false)),
        action(this.t(r.gates > 1 ? "gateSet" : "gateGo"), set(r.gates === 1), ".primary"),
      );
      show();
    });
  }

  release(r) {
    const text = rulesText(r);
    this.decide(
      "wave",
      { en: `Wave: ${text}`, es: `Ola: ${text}` },
      { type: "release", room: r.i },
      { mechanic: mechanicOf(r), detail: { rules: r.rules } },
    );
  }

  leverConsole(r) {
    const go = () => {
      this.closePanel();
      this.release(r);
    };
    this.openPanel(this.t("leverTitle"), (body) => {
      body.append(
        el(
          "p.note",
          null,
          r.face === "graph" ? this.t("leverGraph") : this.t("leverNote", { rules: rulesText(r) }),
        ),
        el("p", null, this.t(r.kind === "sort" ? "leverNames" : "leverNear")),
      );
      // Two gates in a row: predict one glimmer first, once per room.
      if (r.gates > 1 && !this.predicted.has(r.i)) {
        // A number beside the student's own rule: it shows nothing about the limit.
        const v = waveFor(r, r.rules, r.runs + 1)[0];
        body.append(
          el("h3", null, this.t("predict", { v })),
          chips(
            [
              { label: this.t("yes"), value: true },
              { label: this.t("no"), value: false },
            ],
            () => false,
            (o) => {
              this.predicted.add(r.i);
              const gets = gatesPass(r, r.rules, v) && truth(r, v);
              this.prediction = {
                mechanic: "compound-inequality",
                choice: o.value,
                judge: () => o.value === gets,
              };
              go();
            },
          ),
        );
      } else body.append(action(this.t("leverGo"), go, ".primary"));
    });
  }

  // ---------- the show: sound, sparks, follow-up lines ----------
  /** A small voice of our own on the effects bus, when sound is on. */
  tone(f, type, start, dur, peak, slide, filter) {
    if (this.audio.ready()) this.audio.voice("sfx", f, type, start, dur, peak, slide, filter);
  }

  burst(kind, x, y, o) {
    if (!this.reduced && !this.lowfx) this.fx.burst(kind, x, y, o);
  }

  onEvent(e) {
    const r = e.room !== undefined ? this.world.rooms[e.room] : null;
    switch (e.type) {
      case "renew":
        this.gone_[e.room] = { list: e.gone, at: this.show.t };
        this.audio.sfx("whistle");
        this.burst("spark", r.x0 + machinesOf(r)[0], PATH_Y - 124, { count: 14, speed: 150, spread: 6.3 });
        if (this.mode === "play") this.toast(this.t("renewed"));
        break;
      case "ruleSet":
        this.audio.sfx("lock");
        break;
      case "release":
        this.audio.sfx("whistle");
        // From here on the wave can be watched, so it counts now: leaving before the end
        // (a rewind, a restart, a reload) does not bring these numbers back.
        if (this.mode !== "replay") this.spend(r, 1);
        break;
      case "op":
        this.tone(520, "sine", 0, 0.18, 0.06, 780);
        this.burst(r.ops[e.op].op === "×" ? "drop" : "spark", r.x0 + AT.ops[e.op], PATH_Y - 40, {
          count: 9,
          speed: 90,
          color: r.ops[e.op].op === "×" ? 1 : 0,
          spread: 2.6,
        });
        break;
      case "pass":
        this.audio.sfx("tick");
        break;
      case "divert":
        this.audio.sfx("brake");
        break;
      case "test": {
        // The machine takes the weight: a creak that rises, higher when there is room to spare.
        this.tone(e.ok ? 130 : 96, "sawtooth", 0, 0.5, 0.05, e.ok ? 175 : 62, 500);
        break;
      }
      case "giveWay": {
        const x = r.x0 + machinesOf(r)[e.m];
        const m = r.tests[e.m].m;
        this.camera.kick(m === "bridge" ? 5 : 3);
        this.tone(150, "sine", 0, 0.35, 0.16, 48);
        if (this.audio.ready()) this.audio.noise(0.45, 0.14, m === "bridge" ? 700 : 1600, 0.05);
        if (m === "bridge") {
          // Splinters first, then the splash a moment later, when the glimmer meets the water.
          this.burst("crumb", x, PATH_Y + 30, { count: 7, speed: 150, color: 8, spread: 2.6 });
          this.later(0.2, () => {
            this.burst("drop", x, 466, { count: 26, speed: 300, color: 1, spread: 1.3, w: 30 });
            this.burst("drop", x, 466, { count: 14, speed: 200, color: 2, spread: 2.2, w: 44 });
            this.burst("steam", x, 462, { count: 5, speed: 40, size: 9, w: 50 });
            this.burst("ring", x, 474, { count: 2, speed: 0, color: 2 });
          });
        } else {
          this.burst("dust", x - 30, PATH_Y, { count: 9, speed: 110, angle: Math.PI, spread: 1.8 });
          this.burst("spark", x + 10, PATH_Y - 40, { count: 8, speed: 120, color: 3, angle: Math.PI });
        }
        break;
      }
      case "proved":
        this.audio.sfx("checkpoint");
        break;
      case "garden": {
        const n = r.run ? r.run.glimmers.filter((g) => g.state === "garden").length : 1;
        this.tone(440 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][n % 8] / 12), "triangle", 0, 0.5, 0.11);
        this.burst("spark", r.x0 + AT.garden + 40, PATH_Y - 60, { count: 9, speed: 100, spread: 3 });
        break;
      }
      case "outcome":
        if (e.ok || this.mode === "replay") break;
        this.followUp(e);
        break;
      case "solved": {
        const x = r.x0 + AT.tree;
        this.audio.sfx("discover");
        this.audio.layers(this.world.rooms.filter((q) => q.done).length, this.world.rooms.length);
        for (let i = 0; i < 5; i++)
          this.later(0.25 + i * 0.28, () => {
            const y = 250 - (i % 2) * 36;
            this.burst("spark", x - 100 + i * 50, y, { count: 12, speed: 170, color: i % 3, spread: 6.3 });
            this.burst("confetti", x - 100 + i * 50, y, { count: 6, speed: 150, spread: 4 });
            if (i === 4) this.burst("ring", x, 260, { count: 2, speed: 0 });
            this.tone(523 * 2 ** ([0, 4, 7, 11, 12][i] / 12), "sine", 0, 0.7, 0.08);
          });
        if (this.mode === "replay") break;
        this.spend(r, 0);
        // The garden is lit for good: closing the page now must not put it out.
        this.keep(`lit${r.i}`);
        this.reflect(r);
        break;
      }
    }
  }

  /** One extra line from Ori after a miss, once per level and kind. */
  followUp(e) {
    const r = this.world.rooms[e.room];
    const got = e.detail.rules[0];
    const model = r.gates === 1 && r.syms.includes("=");
    const key =
      e.misconception === "inequality-boundary-inclusion"
        ? "boundary"
        : model && got.sym === "=" && r.tests[0].sym !== "="
          ? "onlyOne"
          : model && got.sym !== "=" && r.tests[0].sym === "="
            ? "tooMany"
            : "";
    if (!key || this.said[key]) return;
    this.said[key] = 1;
    this.later(9, () => {
      // Only while that wave is still on show: with new numbers the line would be about nothing.
      if (this.mode === "play" && currentRoom(this.world).stale)
        this.say("ori", this.t(key), "thinking");
    });
  }

  reflect(r) {
    const kind = r.syms.includes("=")
      ? "model"
      : r.kind === "solve"
        ? "solve"
        : r.kind === "story" && r.runs > 1
          ? "boundary"
          : "";
    if (kind && !this.asked[kind]) this.later(6, () => this.askOnce(kind));
  }

  askOnce(kind) {
    if (this.asked[kind] || this.mode !== "play") return;
    this.asked[kind] = true;
    const o = {
      boundary: ["explainBoundary", "frameB1", "frameB2", "write-inequality"],
      solve: ["explainSolve", "frameS1", "frameS2", "solve-inequality"],
      model: ["explainModel", "frameM1", "frameM2", "choose-model"],
    }[kind];
    this.explain({
      prompt: this.t(o[0]),
      frames: [this.t(o[1]), this.t(o[2])],
      mechanic: o[3],
    });
  }
}

/** The symbol a graph means: which circle, which side. */
function symOf(s) {
  if (!s.dot || !s.side) return null;
  return s.side === "right" ? (s.dot === "closed" ? "≥" : ">") : s.dot === "closed" ? "≤" : "<";
}

define("ewl-inequality-invasion", InequalityInvasion);
export { InequalityInvasion, LEVELS };
