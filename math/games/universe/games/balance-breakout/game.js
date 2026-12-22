// BALANCE BREAKOUT — a physics puzzle platformer about equations (8-1, 8-2, 8-3).
//
// Every vault door is locked by a great balance whose two pans ARE the two
// sides of an equation, with a mystery crate of weight x on one of them. Run
// and jump to the racks, carry blocks (they weigh you down), and use the
// room's machines: the Twin Crane changes BOTH pans at once, the changer splits
// a block into two that add up to it, the divider and multiplier work on both
// pans. The student types every amount, and a machine runs only when the typed
// result is what the pans really make. A one-sided move tips the beam and jams
// the lock; a move that keeps both sides equal leaves it level. The door only
// listens when the crate stands alone on a level beam.

import { el } from "../../runtime/chrome.js";
import * as panels from "../../runtime/panels.js";
import { action, chips } from "../../runtime/controls.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { notice, wholeField } from "./field.js";
import { createWorld, DOOR_DX, FLOOR, LEVELS, PAN_DX, TOOL_DX } from "./levels.js";
import { isolated, known, nextMove } from "./math.js";
import { draw, drawBackdrop, Stage } from "./render.js";
import { CRANE_MAX, currentRoom, isLevel, panOf, roomShows, roomText, rules, TIMES_MAX } from "./rules.js";
import { STRINGS } from "./strings.js";

const WORDS = ["level", "tipped"];
const REACH = 70;
export const LESSONS = ["8-1", "8-2", "8-3"];
// A notice never lands on the plaque the balance writes on.
const SHEET = `
.lessons{margin:.9em 0 .5em}
.frame[data-view=wide] .toast{left:auto;right:16px;top:76px;transform:none;animation:none}
.frame[data-view=wide] .objective{max-width:37cqw}
.frame[data-view=stack] .toast{top:calc(var(--sy) + var(--sh) * .76)}
`;
const OPS = { "+": "opPlus", "-": "opMinus", "*": "opTimes", "/": "opShare" };
/** How long the camera stays on the balance after something happens to it. */
const WATCH = 3.2;

const itemText = (it) =>
  it.k === "x" ? "x" : it.k === "half" ? "x/2" : it.k === "part" ? `${it.n > 1 ? it.n : ""}x/${it.d}` : it.k === "nx" ? "−x" : it.k === "inv" ? `${it.v} ÷ x` : it.k === "b" ? `−${it.v}` : String(it.v);

class BalanceBreakout extends UniverseGame {
  static def = {
    id: "balance-breakout",
    title: { en: "BALANCE BREAKOUT", es: "FUGA DEL EQUILIBRIO" },
    tagline: {
      en: "Every door in the Equilibrium Vault is locked by a balance. The balance is the equation. Keep it level and get x alone.",
      es: "Cada puerta de la Bóveda del Equilibrio está cerrada con una balanza. La balanza es la ecuación. Mantenla nivelada y deja x sola.",
    },
    bed: "vault",
    lessons: ["8-1", "8-2", "8-3"],
    uses: {},
    concepts: [],
    levels: [
      {
        id: "counterweight",
        lesson: "8-1",
        standard: "6.AT.8",
        title: { en: "Counterweight", es: "Contrapeso" },
        discovery: {
          en: "A solution is the value of x that makes both sides equal: the one that leaves the beam level.",
          es: "Una solución es el valor de x que hace iguales los dos lados: el que deja la balanza nivelada.",
        },
      },
      {
        id: "twin-crane",
        lesson: "8-2",
        standard: "6.AT.8",
        title: { en: "Twin Crane", es: "Grúa Gemela" },
        discovery: {
          en: "Adding or subtracting the same amount on both sides keeps an equation true. Use the inverse operation to get x alone.",
          es: "Sumar o restar lo mismo en los dos lados mantiene verdadera una ecuación. Usa la operación inversa para dejar x sola.",
        },
      },
      {
        id: "splitter",
        lesson: "8-3",
        standard: "6.AT.8",
        title: { en: "Splitter", es: "Divisor" },
        discovery: {
          en: "Dividing or multiplying both sides by the same number keeps an equation true: 3x = 12 becomes x = 4, x/2 = 5 becomes x = 10.",
          es: "Dividir o multiplicar los dos lados por el mismo número mantiene verdadera una ecuación: 3x = 12 se vuelve x = 4, x/2 = 5 se vuelve x = 10.",
        },
      },
      {
        id: "lockmaker",
        lesson: "8-1",
        standard: "6.AT.8",
        extra: true,
        title: { en: "Lockmaker", es: "La cerrajería" },
        discovery: {
          en: "Many different equations can have the same solution. What makes it a solution is that both sides come out equal.",
          es: "Muchas ecuaciones distintas pueden tener la misma solución. Es solución porque los dos lados resultan iguales.",
        },
      },
      {
        id: "clue-forge",
        lesson: "8-1",
        standard: "6.AT.8",
        extra: true,
        title: { en: "Clue Forge", es: "La forja de pistas" },
        discovery: {
          en: "Order matters: “a number decreased by 8” is x − 8, not 8 − x. Start with the number that changes.",
          es: "El orden importa: «un número disminuido en 8» es x − 8, no 8 − x. Empieza por el número que cambia.",
        },
      },
      {
        id: "far-side",
        lesson: "8-2",
        standard: "6.AT.8",
        extra: true,
        title: { en: "The Far Side", es: "El otro lado" },
        discovery: {
          en: "x can stand on either side. The same inverse move on both sides frees it, and there is more than one way.",
          es: "x puede estar en cualquier lado. El mismo movimiento inverso en los dos lados la libera, y hay más de una manera.",
        },
      },
      {
        id: "backfire",
        lesson: "8-2",
        standard: "6.AT.8",
        extra: true,
        title: { en: "Backfire", es: "El rebote" },
        discovery: {
          en: "Doing the same operation again keeps the beam level but buries x deeper. The inverse operation frees it.",
          es: "Repetir la misma operación mantiene la balanza nivelada, pero hunde más a x. La operación inversa la libera.",
        },
      },
      {
        id: "press-room",
        lesson: "8-3",
        standard: "6.AT.8",
        extra: true,
        title: { en: "Press Room", es: "La sala de prensas" },
        discovery: {
          en: "Divide by the number of crates, or multiply a part back to a whole. Two smaller presses can do the work of one.",
          es: "Divide entre el número de cajas, o multiplica una parte hasta tenerla entera. Dos prensas pequeñas hacen el trabajo de una.",
        },
      },
      {
        id: "overload",
        lesson: "8-3",
        standard: "6.AT.8",
        extra: true,
        title: { en: "Overload", es: "La sobrecarga" },
        discovery: {
          en: "Undo, do not repeat: x ÷ 3 is undone by × 3, and 4x is undone by ÷ 4.",
          es: "Deshaz, no repitas: x ÷ 3 se deshace con × 3, y 4x se deshace con ÷ 4.",
        },
      },
    ],
    mechanics: [
      {
        id: "equation-solution",
        action: "carry blocks onto a pan until the beam is level, then key in x",
        relationship: "a solution makes both sides equal",
        stateChange: "pan weights change; the beam tips toward the heavier side",
        visible:
          "the beam levels (green pointer) only when the sides are equal; the door opens for the right x",
        evidence: "keypad decision; tag equation-answered-with-given-number",
      },
      {
        id: "equality-transform",
        action: "use the Twin Crane, divider or multiplier (both pans) with typed amounts and results, or move one block (one pan)",
        relationship:
          "doing the same to both sides keeps the equation true; doing it to one side does not",
        stateChange: "both pans change, or one does",
        visible:
          "the beam stays level, or tips and jams the lock; a machine given a result the pans do not make does not run",
        evidence:
          "accuracy decision per move; tag equation-not-inverse-operation for a valid but backwards move",
      },
      {
        id: "isolate-x",
        action: "keep transforming until the crate stands alone, then key in x",
        relationship: "x = the other side",
        stateChange: "the door listens once the crate is alone on a level beam",
        visible: "the door opens for the true x",
        evidence: "accuracy decision with x",
      },
    ],
  };

  static strings = STRINGS;

  rules = rules;
  said = {};
  asked = {};
  stage = new Stage();
  /** show-clock time until which the camera holds on the balance */
  watchUntil = 0;

  connectedCallback() {
    if (!this.started) {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(SHEET);
      this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, sheet];
    }
    super.connectedCallback();
  }

  // ---------- fresh numbers ----------
  /** 0: the authored rooms. Any other number is a seed for generate(). */
  runOf(index) {
    const n = this.save.objects?.runs?.[LEVELS[index].id] | 0;
    return n && (this.seed % 9973) + n;
  }

  newNumbers() {
    this.save.objects ||= {};
    this.save.objects.runs ||= {};
    const id = this.level.id;
    this.save.objects.runs[id] = (this.save.objects.runs[id] | 0) + 1;
    this.save.checkpoint = null;
    this.startLevel(this.levelIndex);
  }

  createWorld(index, seed) {
    return createWorld(index, seed, this.runOf(index));
  }

  previewLevel(index) {
    super.previewLevel(index);
    this.stage.reset();
    this.watchUntil = 0;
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
        LESSONS.map((l) => pick(this.t(`lesson${l}`), l === here, () => go(levels.findIndex((x) => x.lesson === l)))),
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
  focus(w) {
    const px = w.p.x + w.p.w / 2;
    const r = currentRoom(w);
    // Near a balance the frame settles on it: the machine that matters is the subject.
    const near = Math.abs(px - r.bx) < 470;
    return { x: near ? px + (r.bx - px) * 0.7 : px, y: w.p.y - 160, face: near ? 0 : w.p.face };
  }

  /** On a phone the shell pulls the view back to Wren; while the balance moves it stays on the balance. */
  aim() {
    const f = super.aim();
    const w = this.world;
    if (this.mode === "panel" || this.show.t < this.watchUntil) return { x: currentRoom(w).bx, y: f.y, face: 0 };
    return f;
  }

  titleShot(w, wide) {
    const r = w.rooms[0];
    return wide ? { x: r.bx, y: 330, zoom: 1.08, fx: 0.25, fy: 0.54 } : { x: r.bx, y: 320, zoom: 1, fx: 0.5, fy: 0.48 };
  }

  progress(w) {
    let n = 0;
    for (const r of w.rooms) n += r.solved;
    return [n, w.rooms.length];
  }

  bounds(w) {
    return { x: 0, y: 0, w: w.w, h: w.h };
  }

  drawBackdrop(ctx, cam, w, t) {
    drawBackdrop(ctx, cam, w, t);
  }

  draw(ctx, w, t) {
    if (this.wordsLang !== this.lang) {
      this.wordsLang = this.lang;
      this.words = Object.fromEntries(WORDS.map((k) => [k, this.t(k)]));
    }
    const v = (this.picture ||= {});
    v.words = this.words;
    v.stage = this.stage;
    v.cam = this.camera;
    v.fx = this.fx;
    v.lit = this.save.completed;
    v.acting = this.mode === "panel";
    v.title = this.mode === "title";
    v.oriMood = this.oriMood;
    v.talk = this.caption?.who === "ori";
    draw(ctx, w, t, v);
  }

  onLevelStart() {
    this.said = {};
    const r = this.world.rooms[0];
    this.say("ori", this.t(r.mode === "make" ? "helloMake" : r.mode === "forge" ? "helloForge" : r.balloons ? "helloBalloons" : "hello"), "curious");
  }

  // ---------- objective and description ----------
  objective(w) {
    if (w.rooms.every((r) => r.solved)) return this.t("objExit");
    const r = currentRoom(w);
    if (r.solved) return this.t("objNext");
    const level = isLevel(r);
    if (r.mode === "make") return this.t("objMake", { x: r.x });
    if (r.mode === "forge") return r.built ? this.t("objKeypadLevel", { eq: roomText(r) }) : this.t("objForge", { clue: this.clueText(r) });
    if (r.mode === "keypad")
      return level && r.right.length
        ? this.t("objKeypadLevel", { eq: roomText(r) })
        : this.t("objKeypad");
    if (!level) return this.t("objTipped");
    return this.t(isolated(r.left, r.right) ? "objDoor" : "objIsolate");
  }

  describe(w) {
    const r = currentRoom(w);
    const parts = [
      this.tx(this.level.title),
      this.objective(w),
      r.left.length || r.right.length ? roomShows(r) : "",
      this.t(isLevel(r) ? "level" : "tipped"),
    ];
    if (w.carry) parts.push(this.t("carrying", { v: itemText(w.carry) }));
    return parts.filter(Boolean).join(". ");
  }

  clueText(r) {
    return this.t(r.clue.say, { n: r.clue.n, total: r.clue.total });
  }

  // ---------- reach ----------
  stations(w) {
    const out = [];
    for (const r of w.rooms) {
      out.push({
        id: `L${r.i}`,
        room: r.i,
        type: "pan",
        pan: "left",
        x: r.bx - PAN_DX,
        what: this.t("usePanLeft"),
      });
      out.push({
        id: `R${r.i}`,
        room: r.i,
        type: "pan",
        pan: "right",
        x: r.bx + PAN_DX,
        what: this.t("usePanRight"),
      });
      for (const k of r.tools)
        out.push({
          id: `${k}${r.i}`,
          room: r.i,
          type: k,
          x: r.bx + TOOL_DX[k],
          what: this.t(`use${k[0].toUpperCase()}${k.slice(1)}`),
        });
      r.racks.forEach((rack, i) =>
        out.push({
          id: `rack${r.i}-${i}`,
          room: r.i,
          type: "rack",
          rack: i,
          x: rack.x,
          y: rack.y,
          what: this.t("useRack"),
        }),
      );
      if (!r.solved && r.mode !== "make")
        out.push({
          id: `door${r.i}`,
          room: r.i,
          type: "keypad",
          x: r.bx + DOOR_DX - 36,
          what: this.t("useKeypad"),
        });
    }
    return out;
  }

  interactable(w) {
    const px = w.p.x + w.p.w / 2;
    const feet = w.p.y + w.p.h;
    let best = null;
    for (const s of this.stations(w)) {
      const dy = Math.abs(feet - (s.y ?? FLOOR));
      // The crane stands between the pans: reach it from just in front of the pillar.
      const dx = Math.abs(px - s.x);
      if (dx < REACH && dy < 60 && (!best || dx < Math.abs(px - best.x))) best = s;
    }
    return best;
  }

  nextStop(w) {
    if (w.rooms.every((r) => r.solved)) {
      const e = w.exit;
      return { id: "exit", x: e.x + e.w / 2, y: FLOOR, what: this.t("whatExit") };
    }
    const r = w.rooms.find((x) => !x.solved);
    const here = currentRoom(w);
    if (here.i !== r.i || Math.abs(w.p.x - r.bx) > 400)
      return { id: `room${r.i}`, x: r.bx - PAN_DX - 60, y: FLOOR, what: this.t("whatRoom") };
    return null;
  }

  interact(s) {
    const w = this.world;
    const r = w.rooms[s.room];
    if (s.type === "pan") this.panConsole(r, s.pan);
    else if (s.type === "rack") this.rackConsole(r, s.rack);
    else if (s.type === "crane") this.craneConsole(r);
    else if (s.type === "changer") this.changerConsole(r);
    else if (s.type === "divider") this.dividerConsole(r);
    else if (s.type === "doubler") this.doublerConsole(r);
    else if (s.type === "keypad") this.keypadConsole(r);
    else if (s.type === "maker") this.makerConsole(r);
    else if (s.type === "forge") this.forgeConsole(r);
  }

  /** Every console decision goes through here so it is a turning point on the timeline. */
  act(label, a, mechanic) {
    this.closePanel();
    this.decide("equation", label, a, { mechanic, lesson: this.level.lesson });
  }

  /** The hint ladder: the method after one miss, one step (never its result) after two. */
  hints(r) {
    if (r.mode === "keypad" || r.solved || !r.misses) return null;
    const out = el("div.stack", { "aria-live": "polite" });
    const show = (name, text) => () => {
      this.support(name);
      out.textContent = "";
      out.append(el("p.note", null, text()));
    };
    const method = () => this.t(r.mode === "make" ? "makeMethod" : r.mode === "forge" ? "forgeMethod" : "isolateMethod");
    const step = () => {
      if (r.mode === "make") return this.t("makeStep", { x: r.x });
      if (r.mode === "forge") return this.t("forgeStep");
      if (!isLevel(r)) return this.t("stepTipped");
      const { key, vars } = nextMove(r.left, r.right);
      return this.t(key, vars);
    };
    return el(
      "div.stack",
      null,
      el(
        "div.row",
        null,
        action(this.t("hintMethod"), show("method-hint", method)),
        r.misses > 1 ? action(this.t("hintStep"), show("worked-step", step)) : null,
      ),
      out,
    );
  }

  // ---------- consoles ----------
  panConsole(r, pan) {
    const w = this.world;
    const items = panOf(r, pan);
    this.openPanel(this.t(pan === "left" ? "panTitleLeft" : "panTitleRight"), (body) => {
      body.append(
        el("div.math", null, roomText(r)),
        el(
          "p.note",
          null,
          items.length
            ? this.t("panHolds", { list: items.map(itemText).join(", ") })
            : this.t("panEmpty"),
        ),
      );
      if (w.carry) {
        body.append(
          el("p.muted", null, this.t("carrying", { v: itemText(w.carry) })),
          action(
            this.t("putHere", { v: itemText(w.carry) }),
            () =>
              this.act(
                {
                  en: `Put ${itemText(w.carry)} on the ${pan} pan`,
                  es: `Puso ${itemText(w.carry)} en el plato ${pan === "left" ? "izquierdo" : "derecho"}`,
                },
                { type: "put", room: r.i, pan },
                "equation-solution",
              ),
            ".primary",
          ),
        );
      } else
        items.forEach((it, index) => {
          if (it.k === "w")
            body.append(
              action(this.t("take", { v: it.v }), () =>
                this.act(
                  {
                    en: `Took ${it.v} off the ${pan} pan`,
                    es: `Quitó ${it.v} del plato ${pan === "left" ? "izquierdo" : "derecho"}`,
                  },
                  { type: "take", room: r.i, pan, index },
                  "equality-transform",
                ),
              ),
            );
        });
      // Whatever has happened to the blocks, the room can always be put back.
      if (!r.solved)
        body.append(
          this.hints(r),
          action(this.t("reset"), () =>
            this.act(
              { en: "Started the balance over", es: "Empezó de nuevo la balanza" },
              { type: "reset", room: r.i },
              "equation-solution",
            ),
          ),
        );
    });
  }

  rackConsole(r, i) {
    const w = this.world;
    const rack = r.racks[i];
    this.openPanel(this.t("rackTitle"), (body) => {
      if (w.carry)
        body.append(
          action(this.t("rackPut", { v: itemText(w.carry) }), () =>
            this.act(
              { en: "Put a block back", es: "Devolvió un bloque" },
              { type: "rackPut", room: r.i, rack: i },
              "equation-solution",
            ),
          ),
        );
      else
        rack.items.forEach((it, index) =>
          body.append(
            action(this.t("rackTake", { v: it.v }), () =>
              this.act(
                { en: `Picked up ${it.v}`, es: `Tomó ${it.v}` },
                { type: "rackTake", room: r.i, rack: i, index },
                "equation-solution",
              ),
            ),
          ),
        );
    });
  }

  craneConsole(r) {
    this.openPanel(this.t("craneTitle"), (body) => {
      const amount = wholeField(this.t("craneAmount"));
      const note = notice();
      const run = (type, sign, cls) =>
        action(
          this.t(type),
          () => {
            const v = amount.read();
            if (!v || v > CRANE_MAX) {
              note.textContent = this.t("needCrane", { max: CRANE_MAX });
              return;
            }
            this.act(
              type === "craneBalloon"
                ? { en: `Balloon of ${v} on both sides`, es: `Globo de ${v} en los dos lados` }
                : { en: `Crane: ${sign}${v} on both sides`, es: `Grúa: ${sign}${v} en los dos lados` },
              { type, room: r.i, v },
              "equality-transform",
            );
          },
          cls,
        );
      body.append(
        el("div.math", null, roomText(r)),
        el("p.note", null, this.t("craneNote")),
        amount.row,
        note,
        run("craneRemove", "−", ".primary"),
        run("craneAdd", "+", ".primary"),
        r.balloons ? run("craneBalloon", "−", ".primary") : null,
        this.hints(r),
      );
    });
  }

  changerConsole(r) {
    const blocks = [];
    for (const pan of ["left", "right"])
      panOf(r, pan).forEach(
        (it, index) => it.k === "w" && it.v > 1 && blocks.push({ pan, index, v: it.v }),
      );
    let pick = 0;
    this.openPanel(this.t("changerTitle"), (body) => {
      body.append(
        el("div.math", null, roomText(r)),
        el("p.note", null, this.t("changerNote")),
      );
      if (!blocks.length) {
        body.append(el("p.muted", null, this.t("noBlocks")));
        return;
      }
      const one = wholeField(this.t("partOne"));
      const two = wholeField(this.t("partTwo"));
      const note = notice();
      body.append(
        el("p.muted", null, this.t("changerPick")),
        chips(
          blocks.map((b, i) => ({
            label: `${b.v} (${this.t(b.pan === "left" ? "usePanLeft" : "usePanRight")})`,
            value: i,
          })),
          (o) => o.value === pick,
          (o) => {
            pick = o.value;
          },
        ),
        one.row,
        two.row,
        note,
        action(
          this.t("changerGo"),
          () => {
            const b = blocks[pick];
            const [x, y] = [one.read(), two.read()];
            if (!x || !y) {
              note.textContent = this.t("needWhole");
              return;
            }
            this.act(
              { en: `Split ${b.v} into ${x} + ${y}`, es: `Partió ${b.v} en ${x} + ${y}` },
              { type: "change", room: r.i, pan: b.pan, index: b.index, a: x, b: y },
              "equality-transform",
            );
          },
          ".primary",
        ),
        this.hints(r),
      );
    });
  }

  /** The divider and the multiplier: how many, and what the blocks on each pan become. */
  timesConsole(r, o) {
    this.openPanel(this.t(o.title), (body) => {
      const k = wholeField(this.t(o.count));
      // Only a pan with blocks on it has a known weight to work out.
      const parts = ["left", "right"]
        .filter((pan) => known(panOf(r, pan)))
        .map((pan) => ({ pan, field: wholeField(this.t(o[pan])) }));
      const note = notice();
      body.append(
        el("div.math", null, roomText(r)),
        el("p.note", null, this.t(o.note)),
        k.row,
        ...parts.map((p) => p.field.row),
        note,
        action(
          this.t(o.go),
          () => {
            const n = k.read();
            if (!n || n < 2 || n > TIMES_MAX) {
              note.textContent = this.t("needTimes", { max: TIMES_MAX });
              return;
            }
            const typed = Object.fromEntries(parts.map((p) => [p.pan, p.field.read()]));
            if (Object.values(typed).includes(null)) {
              note.textContent = this.t("needWhole");
              return;
            }
            this.act(o.label(n), { type: o.type, room: r.i, k: n, ...typed }, "equality-transform");
          },
          ".primary",
        ),
        this.hints(r),
      );
    });
  }

  dividerConsole(r) {
    this.timesConsole(r, {
      type: "divide",
      title: "dividerTitle",
      note: "dividerNote",
      count: "dividerK",
      left: "groupLeft",
      right: "groupRight",
      go: "dividerGo",
      label: (n) => ({ en: `Divide both sides by ${n}`, es: `Dividir los dos lados entre ${n}` }),
    });
  }

  doublerConsole(r) {
    this.timesConsole(r, {
      type: "double",
      title: "multiplierTitle",
      note: "multiplierNote",
      count: "multiplierK",
      left: "copyLeft",
      right: "copyRight",
      go: "multiplierGo",
      label: (n) => ({ en: `Multiply both sides by ${n}`, es: `Multiplicar los dos lados por ${n}` }),
    });
  }

  keypadConsole(r) {
    this.openPanel(this.t("keypadTitle"), (body) => {
      const x = wholeField(this.t("keypadValue"));
      const note = notice();
      body.append(
        el("p.note", null, r.mode === "forge" && !r.built ? this.t("keypadNotBuilt") : this.t("keypadNote", { eq: roomText(r) })),
        x.row,
        note,
        action(
          this.t("keypadGo"),
          () => {
            const value = x.read();
            if (value === null) {
              note.textContent = this.t("needWhole");
              return;
            }
            this.act(
              { en: `Keyed x = ${value}`, es: `Escribió x = ${value}` },
              { type: "keypad", room: r.i, value },
              "equation-solution",
            );
          },
          ".primary",
        ),
        this.hints(r),
      );
    });
  }

  /** The Lockmaker: the crate's weight is known; the student builds a sentence it makes true. */
  makerConsole(r) {
    if (r.solved) return;
    let op = r.ops[0];
    this.openPanel(this.t("makerTitle"), (body) => {
      const n = wholeField(this.t("makerNumber"));
      const total = wholeField(this.t("makerTotal"));
      const note = notice();
      body.append(
        el("p.note", null, this.t("makerNote", { x: r.x })),
        el("p.muted", null, this.t("makerPick")),
        chips(
          r.ops.map((o) => ({ label: this.t(OPS[o]), value: o })),
          (o) => o.value === op,
          (o) => {
            op = o.value;
          },
        ),
        n.row,
        total.row,
        note,
        action(
          this.t("makerGo"),
          () => {
            const k = n.read();
            const t = total.read();
            if (k === null || t === null) {
              note.textContent = this.t("needWhole");
              return;
            }
            const times = op === "*" || op === "/";
            if (k < (times ? 2 : 1) || k > (times ? TIMES_MAX : CRANE_MAX)) {
              note.textContent = this.t(times ? "needTimes" : "needCrane", { max: times ? TIMES_MAX : CRANE_MAX });
              return;
            }
            if (t < 1 || t > 200) {
              note.textContent = this.t("needCrane", { max: 200 });
              return;
            }
            const sign = { "+": "+", "-": "−", "*": "×", "/": "÷" }[op];
            this.act(
              { en: `Built x ${sign} ${k} = ${t}`, es: `Armó x ${sign} ${k} = ${t}` },
              { type: "make", room: r.i, op, n: k, total: t },
              "equation-solution",
            );
          },
          ".primary",
        ),
        this.hints(r),
      );
    });
  }

  /** The Clue Forge: the words, built into an equation in the student's own order. */
  forgeConsole(r) {
    if (r.solved) return;
    if (r.built) return this.toast(this.t("forgeDone"));
    let op = "+";
    let first = "x";
    this.openPanel(this.t("forgeTitle"), (body) => {
      const n = wholeField(this.t("forgeNumber"));
      const total = wholeField(this.t("forgeTotal"));
      const note = notice();
      body.append(
        el("p.note", null, this.clueText(r)),
        el("p.muted", null, this.t("forgeOpPick")),
        chips(
          Object.keys(OPS).map((o) => ({ label: this.t(OPS[o]), value: o })),
          (o) => o.value === op,
          (o) => {
            op = o.value;
          },
        ),
        el("p.muted", null, this.t("forgeFirstPick")),
        chips(
          [
            { label: this.t("forgeFirstX"), value: "x" },
            { label: this.t("forgeFirstN"), value: "n" },
          ],
          (o) => o.value === first,
          (o) => {
            first = o.value;
          },
        ),
        n.row,
        total.row,
        note,
        action(
          this.t("forgeGo"),
          () => {
            const k = n.read();
            const t = total.read();
            if (k === null || t === null) {
              note.textContent = this.t("needWhole");
              return;
            }
            const times = op === "*" || op === "/";
            if (k < (times ? 2 : 1) || k > (times ? TIMES_MAX : CRANE_MAX)) {
              note.textContent = this.t(times ? "needTimes" : "needCrane", { max: times ? TIMES_MAX : CRANE_MAX });
              return;
            }
            if (t > 200) {
              note.textContent = this.t("needCrane", { max: 200 });
              return;
            }
            const sign = { "+": "+", "-": "−", "*": "×", "/": "÷" }[op];
            const eq = first === "x" ? `x ${sign} ${k} = ${t}` : `${k} ${sign} x = ${t}`;
            this.act(
              { en: `Forged ${eq}`, es: `Forjó ${eq}` },
              { type: "forge", room: r.i, op, first, n: k, total: t },
              "equation-solution",
            );
          },
          ".primary",
        ),
        this.hints(r),
      );
    });
  }

  // ---------- presentation ----------
  onEvent(e) {
    const w = this.world;
    this.stage.event(e, w, this.show.t);
    if (e.type === "outcome" || e.type === "tilt" || e.type === "solved" || e.type === "swap" || e.type === "crane") this.watchUntil = this.show.t + WATCH;
    switch (e.type) {
      case "pickup":
        this.audio.sfx("pickup");
        break;
      case "putdown":
        this.audio.sfx("land", 0.6);
        break;
      case "tilt":
        this.audio.sfx("strain");
        // The heavy pan lands on its stop: boom, dust and a shake on the same frame.
        this.cues.play(this.show.t, [
          [
            0.42,
            () => {
              this.audio.sfx("heavy");
              this.camera.kick(6);
              this.stage.slam(this.world, e.room, this.fx, this.show.t);
            },
          ],
        ]);
        if (!this.said.tilt) {
          this.said.tilt = 1;
          this.later(3.5, () => this.say("ori", this.t("tiltNote"), "worried"));
        }
        break;
      case "level":
        this.audio.sfx("lock");
        if (!this.said.level) {
          this.said.level = 1;
          this.later(1, () => this.say("ori", this.t("level0"), "surprised"));
        }
        break;
      case "crane":
        this.audio.sfx("whoosh");
        this.cues.play(this.show.t, [[0.45, () => this.audio.sfx("lock")]]);
        break;
      case "build":
        this.audio.sfx("open");
        break;
      case "change":
      case "divide":
      case "double":
        this.audio.sfx("open");
        break;
      case "pop":
        this.audio.sfx("dash");
        this.toast(this.t("pop"));
        break;
      case "reset":
      case "swap":
        this.audio.sfx("lock");
        break;
      case "checkpoint": {
        const i = Number(e.id.slice(2));
        const r = w.rooms[i];
        if (!r) break;
        const line = r.mode !== "isolate" || r.balloons || r.fine ? null : r.left.some((it) => it.k === "b")
          ? "balloon0"
          : r.left.some((it) => it.k === "half")
            ? "half0"
            : r.tools.includes("divider") && r.left.filter((it) => it.k === "x").length > 1
              ? "split0"
              : r.tools.includes("crane") && !this.said.crane
                ? "crane0"
                : null;
        if (line) {
          if (line === "crane0") this.said.crane = 1;
          this.later(0.6, () => this.say("ori", this.t(line), "curious"));
        }
        break;
      }
      case "solved": {
        const r = w.rooms[e.room];
        this.watchUntil = 0;
        this.audio.sfx("discover");
        // Bolts draw, the wheel turns, then the gate hauls itself up.
        this.cues.play(this.show.t, [
          [0.05, () => this.audio.sfx("lock")],
          [0.55, () => this.audio.sfx("heavy")],
          [0.6, () => this.fx.burst("dust", r.bx + DOOR_DX + 13, FLOOR - 6, { count: 12, speed: 90, spread: 2.8, size: 8 })],
          [1.5, () => this.camera.kick(3)],
          [1.5, () => this.fx.burst("spark", r.bx + DOOR_DX + 13, 140, { count: 16, speed: 170, color: 4, angle: Math.PI / 2, spread: 2.4 })],
        ]);
        if (this.level.lesson === "8-2" && !this.asked.crane)
          this.later(3, () => this.askOnce("crane"));
        if (this.level.lesson === "8-3" && !this.asked.divide && r.tools.includes("divider"))
          this.later(3, () => this.askOnce("divide"));
        break;
      }
    }
  }

  askOnce(kind) {
    if (this.asked[kind] || this.mode !== "play") return;
    this.asked[kind] = true;
    const o = {
      crane: {
        prompt: this.t("explainCrane"),
        frames: [this.t("frameCrane1"), this.t("frameCrane2")],
        mechanic: "equality-transform",
      },
      divide: {
        prompt: this.t("explainDivide"),
        frames: [this.t("frameDiv1"), this.t("frameDiv2")],
        mechanic: "equality-transform",
      },
    }[kind];
    this.explain(o);
  }
}

define("ewl-balance-breakout", BalanceBreakout);
export { BalanceBreakout, LEVELS };
