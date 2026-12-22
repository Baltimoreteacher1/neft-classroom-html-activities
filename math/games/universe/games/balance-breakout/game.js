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
import { action } from "../../runtime/controls.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { choice, hotBar, notice, wholeField } from "./field.js";
import { createWorld, DOOR_DX, FLOOR, LEVELS, PAN_DX, TOOL_DX } from "./levels.js";
import { isolated, known, nextMove, readEquation, units } from "./math.js";
import { draw, drawBackdrop, exitDoorX, FINALE, isLast, Stage } from "./render.js";
import {
  CRANE_MAX,
  currentRoom,
  isLevel,
  laterTally,
  panOf,
  roomShows,
  roomText,
  rules,
  tallyOf,
  TIMES_MAX,
  upgradeWorld,
} from "./rules.js";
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
/* Phone on its side: the notice goes in the column under the objective, clear of the stage. */
.frame[data-view=side] .toast{left:8px;right:auto;top:54%;transform:none;animation:none;width:calc(var(--sx) - 14px);padding:6px 8px;font-size:14px;line-height:1.25;text-align:center}
.frame:has(.panel:not([hidden])) .toast{display:none}
.frame[data-closing] :is(.objective,.tools,.prompt,.toast){display:none}
.frame[data-closing] .touch{visibility:hidden}
/* Nothing under 14 px. */
.objective small,.node small,small{font-size:14px}
.tools button,.prompt{font-size:clamp(14px,1.6cqw,16px)}
.frame[data-view=side] .objective,.frame[data-view=side] .titleblock .muted{font-size:14px}
/* The Clue Forge: a bar of iron that glows as pieces are struck onto it. */
.bar{--heat:0;width:100%;min-height:60px;padding:6px 12px;font:inherit;font-size:28px;font-weight:700;text-align:center;font-variant-numeric:tabular-nums;color:#fff6e0;text-shadow:0 2px 3px #2a0d02;border:2px solid #c9932f;border-radius:10px;background:linear-gradient(180deg,rgba(255,196,92,calc(var(--heat)*.75)),rgba(226,92,34,calc(.25 + var(--heat)*.6)) 45%,rgba(120,34,12,.9)),#26343a;box-shadow:inset 0 2px 0 rgba(255,236,190,.45),0 0 calc(var(--heat)*26px) rgba(255,130,50,.7)}
.tray{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
.tray button{padding:4px;font-size:20px}
:host([data-contrast]) .bar{background:#000;border-color:#fff;color:#fff;text-shadow:none;box-shadow:none}
`;
const OPS = { "+": "opPlus", "-": "opMinus", "*": "opTimes", "/": "opShare" };
/** What Ori says on the way in, where a vault has its own idea. */
const HELLO = {
  lockmaker: "helloMake",
  "clue-forge": "helloForge",
  "far-side": "helloFar",
  backfire: "helloBackfire",
  "press-room": "helloPress",
  overload: "helloOverload",
};
/** How long the camera stays on the balance after something happens to it. */
const WATCH = 3.2;

const itemText = (it) =>
  it.k === "x" ? "x" : it.k === "half" ? "x/2" : it.k === "part" ? `${it.n > 1 ? it.n : ""}x/${it.d}` : it.k === "nx" ? "−x" : it.k === "inv" ? `${it.v} ÷ x` : it.k === "b" ? `−${it.v}` : String(it.v);

class BalanceBreakout extends UniverseGame {
  static def = {
    id: "balance-breakout",
    title: { en: "BALANCE BREAKOUT", es: "FUGA DEL EQUILIBRIO" },
    tagline: {
      en: "Every door in the vault is locked by a balance, and the balance is an equation. Keep it level and get x alone.",
      es: "Cada puerta de la bóveda está cerrada con una balanza, y la balanza es una ecuación. Mantenla nivelada y deja x sola.",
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
          en: "Order matters: “8 less than a number” is x − 8, but “8 decreased by a number” is 8 − x. Start with the amount that changes.",
          es: "El orden importa: «8 menos que un número» es x − 8, pero «8 disminuido en un número» es 8 − x. Empieza por la cantidad que cambia.",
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
          "accuracy decision per move that brings x closer, or that the pans refuse; a legal move that does not help is shown, not marked",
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

  /** An equation is never broken over two lines. */
  t(key, vars) {
    return super.t(key, vars?.eq ? { ...vars, eq: vars.eq.replaceAll(" ", "\u00a0") } : vars);
  }

  // ---------- progress and spent tries ----------
  /** A checkpoint from an older build is brought up to date before it is used. */
  startLevel(index, checkpoint = null) {
    if (checkpoint) {
      const snapshot = JSON.stringify(upgradeWorld(JSON.parse(checkpoint.snapshot)));
      checkpoint = { ...checkpoint, snapshot };
    }
    super.startLevel(index, checkpoint);
  }

  /** Save where the student is now: a solved room or a forged clue is never lost to a reload. */
  keepRoom(id) {
    this.save.checkpoint = { level: this.levelIndex, id, snapshot: this.subject.snapshot() };
    this.persist();
  }

  /**
   * The wrong numbers tried in this level so far. They are kept beside the world,
   * because the Time Machine and a restart turn the world back, and tries that
   * came back with it would make guessing free.
   */
  get tries() {
    const all = ((this.save.objects ||= {}).tries ||= {});
    const run = this.world.run | 0;
    const mine = all[this.level.id];
    return mine?.run === run ? mine : (all[this.level.id] = { run, rooms: [] });
  }

  noteTries() {
    const { rooms } = this.tries;
    for (const r of this.world.rooms) rooms[r.i] = laterTally(rooms[r.i], tallyOf(r));
    this.persist();
  }

  recallTries() {
    const { rooms } = this.tries;
    for (const r of this.world.rooms) {
      const tally = rooms[r.i];
      if (!tally || r.solved || JSON.stringify(laterTally(tallyOf(r), tally)) === JSON.stringify(tallyOf(r))) continue;
      // Recorded like travel: it replays exactly, and it is not a decision to rewind to.
      this.timeline.mark("travel", { en: "Came back", es: "Volvió" }, { type: "recall", room: r.i, tally });
      this.timeline.resolve({ ok: true, key: "" });
    }
    this.subject.drain(this.events);
    this.events.length = 0;
  }

  onRewind() {
    this.recallTries();
    this.refreshHud();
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
    if (this.closing && this.mode === "done") {
      this.closing.card = [node, cls];
      return;
    }
    if (cls === "title") node.querySelector('[role="group"]')?.replaceWith(this.levelPicker());
    if (this.mode === "done") node.querySelector(".row")?.append(this.newButton());
    super.openVeil(node, cls);
  }

  // ---------- the last door ----------
  /** Everything is saved and reported first; the last level then shows its door open before the card. */
  completeLevel() {
    if (this.mode === "done") return;
    const last = isLast(this.world);
    if (last) this.closing = { card: null };
    super.completeLevel();
    if (last) this.finale();
  }

  /** While the door opens nothing covers the stage. */
  measureCover() {
    super.measureCover();
    if (!this.closing) return;
    this.camera.cover.r = this.camera.cover.b = 0;
    this.$("frame").style.setProperty("--cover", "0px");
  }

  finale() {
    // Only Ori's line stays of what lies over the picture.
    this.$("frame").toggleAttribute("data-closing", true);
    this.$("hud").hidden = false;
    this.measureCover();
    const t0 = this.show.t;
    const x = exitDoorX(this.world);
    this.stage.finaleAt = t0;
    this.canvas.focus({ preventScroll: true });
    const F = FINALE;
    const marks = this.world.rooms.map((_r, i) => [
      F.bolt + i * F.step,
      () => {
        this.audio.sfx("lock");
        this.camera.kick(2);
        this.fx.burst("spark", x + 134, FLOOR - 300 + i * 78, { count: 12, speed: 170, color: 4, angle: Math.PI, spread: 1.8 });
      },
    ]);
    marks.push(
      [F.turn, () => this.audio.sfx("creak")],
      [
        F.roll,
        () => {
          this.audio.sfx("heavy");
          this.camera.kick(5);
          this.fx.burst("dust", x, FLOOR - 6, { count: 14, speed: 120, spread: 2.8, size: 9 });
        },
      ],
      [
        F.open,
        () => {
          this.audio.sfx("discover");
          this.fx.burst("confetti", x, FLOOR - 200, { count: 46, speed: 260, spread: 3 });
          this.say("ori", this.t("finale"), "celebrate");
        },
      ],
    );
    this.cues.play(t0, marks);
    const skip = (e) => {
      if (e.type === "keydown" && (e.repeat || !["Enter", "Space", "Escape"].includes(e.code))) return;
      this.endFinale();
    };
    this.closing.skip = skip;
    this.addEventListener("keydown", skip);
    this.addEventListener("pointerdown", skip);
    const run = this.closing;
    this.later(F.end, () => this.closing === run && this.endFinale());
  }

  /** Show the card that waited for the door. */
  endFinale() {
    const { card, skip } = this.closing || {};
    if (!card) return;
    this.closing = null;
    this.$("frame").toggleAttribute("data-closing", false);
    this.$("hud").hidden = true;
    this.measureCover();
    this.removeEventListener("keydown", skip);
    this.removeEventListener("pointerdown", skip);
    // Skipped: the door is simply open, and nothing more goes off behind the card.
    this.stage.finaleAt = Math.min(this.stage.finaleAt, this.show.t - FINALE.end);
    this.cues.clear?.();
    this.caption = null;
    this.$("caption").hidden = true;
    this.openVeil(...card);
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

  /** How much of the stage an open console covers on the right, in world units. */
  covered() {
    return this.view.mode === "wide" ? this.$("panel").offsetWidth / this.view.scale : 0;
  }

  /**
   * The equation is the subject. Beside a console the whole balance and its sign stay
   * in view; on a phone both pans do, for as long as Wren can share the frame.
   */
  aim() {
    const f = super.aim();
    const w = this.world;
    const r = currentRoom(w);
    const { viewW, viewH } = this.camera;
    if (this.stage.finaleAt !== null) {
      // The door and its three plates; then, on a phone, as much of them as the card leaves.
      const top = this.view.mode === "stack" ? (this.closing ? 0 : 100) : null;
      return { x: exitDoorX(w) + 78, y: top === null ? f.y : top + viewH * 0.56, face: 0 };
    }
    if (this.mode === "panel") {
      const top = this.view.mode === "stack" ? 97 : 0;
      const slack = this.camera.cover.b ? 0 : 28;
      return { x: r.bx + this.covered() / 2, y: top + viewH * 0.56 - slack, face: 0 };
    }
    if (this.show.t < this.watchUntil) return { x: r.bx, y: f.y, face: 0 };
    if (viewW > 900) return f;
    const px = w.p.x + w.p.w / 2;
    const half = viewW / 2 - 20;
    const shared = Math.max(px - half, Math.min(px + half, r.bx));
    const away = Math.max(0, Math.min(1, (Math.abs(px - r.bx) - 330) / 100));
    return { x: shared + (px - shared) * away, y: f.y, face: 0 };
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
    // The last door is wider than the way out of the other vaults.
    return { x: 0, y: 0, w: w.w + (isLast(w) ? 210 : 0), h: w.h };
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
    v.scale = this.view.scale;
    v.acting = this.mode === "panel";
    v.still = v.acting || this.mode === "done";
    v.title = this.mode === "title";
    v.oriMood = this.oriMood;
    v.talk = this.caption?.who === "ori";
    draw(ctx, w, t, v);
  }

  onLevelStart() {
    this.said = {};
    const r = this.world.rooms[0];
    const hello = HELLO[this.level.id] || (r.racks.length ? "hello" : "helloSolve");
    this.recallTries();
    this.refreshHud();
    this.say("ori", this.t(hello), "curious");
  }

  // ---------- objective and description ----------
  objective(w) {
    if (w.rooms.every((r) => r.solved)) return this.t("objExit");
    const r = currentRoom(w);
    if (r.solved) return this.t("objNext");
    const level = isLevel(r);
    if (r.mode === "make") return this.t("objMake", { x: r.x, bolt: this.boltText(r) });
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

  /** What the bolt being worked on asks of the known pan. */
  boltText(r) {
    const b = r.bolts?.[r.drawn];
    return b ? this.t(b.k === "more" ? "boltMore" : "boltLess", { v: b.v }) : "";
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
    const tries = (r.misses || 0) + (r.tried || 0);
    if (r.solved || !tries) return null;
    const out = el("div.stack", { "aria-live": "polite" });
    const show = (name, text) => () => {
      this.support(name);
      out.textContent = "";
      out.append(el("p.note", null, text()));
    };
    const ways = { keypad: "balanceMethod", make: "makeMethod", forge: r.built ? "balanceMethod" : "forgeMethod", isolate: "isolateMethod" };
    const method = () => this.t(ways[r.mode]);
    const step = () => {
      if (r.mode === "make") return this.t("makeStep", { x: r.x });
      if (r.mode === "forge" && !r.built) return this.t("forgeStep");
      if (r.mode === "keypad" && !isLevel(r)) return this.t("objKeypad");
      if (r.mode !== "isolate") return this.t("balanceStep");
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
        tries > 1 ? action(this.t("hintStep"), show("worked-step", step)) : null,
      ),
      out,
    );
  }

  // ---------- consoles ----------
  /** Enter in a box runs the console, when there is only one thing it can do. */
  openPanel(title, build) {
    // The objective is read beside the console, so it must fit the beam as it is now.
    this.refreshHud();
    super.openPanel(title, (body) => {
      build(body);
      body.addEventListener("keydown", (e) => {
        const go = body.querySelectorAll(".primary");
        if (e.key !== "Enter" || e.target.tagName !== "INPUT" || go.length !== 1) return;
        e.preventDefault();
        go[0].click();
      });
    });
  }

  panConsole(r, pan) {
    const w = this.world;
    const items = panOf(r, pan);
    this.openPanel(this.t(pan === "left" ? "panTitleLeft" : "panTitleRight"), (body) => {
      body.append(
        el("div.math", null, roomShows(r)),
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
        el("div.math", null, roomShows(r)),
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
    this.openPanel(this.t("changerTitle"), (body) => {
      body.append(
        el("div.math", null, roomShows(r)),
        el("p.note", null, this.t("changerNote")),
      );
      if (!blocks.length) {
        body.append(el("p.muted", null, this.t("noBlocks")));
        return;
      }
      const one = wholeField(this.t("partOne"));
      const two = wholeField(this.t("partTwo"));
      const note = notice();
      const block = choice(
        blocks.map((b, i) => ({
          label: `${b.v} (${this.t(b.pan === "left" ? "usePanLeft" : "usePanRight")})`,
          value: i,
        })),
      );
      if (blocks.length === 1) block.row.firstChild.click();
      body.append(
        el("p.muted", null, this.t("changerPick")),
        block.row,
        one.row,
        two.row,
        note,
        action(
          this.t("changerGo"),
          () => {
            const b = blocks[block.read()];
            if (!b) {
              note.textContent = this.t("needBlock");
              return;
            }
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
        el("div.math", null, roomShows(r)),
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
      // The keypad says what the beam says, and only takes a number when the door can hear it.
      const deaf =
        r.mode === "forge"
          ? r.built ? "" : "keypadNotBuilt"
          : !isLevel(r)
            ? "keypadNoteTipped"
            : r.mode === "isolate" && !isolated(r.left, r.right)
              ? "keypadNoteCrowded"
              : "";
      if (deaf) {
        body.append(el("p.note", null, this.t(deaf, { eq: roomShows(r) })), this.hints(r));
        return;
      }
      const x = wholeField(this.t("keypadValue"));
      const note = notice();
      body.append(
        el("p.note", null, this.t("keypadNote", { eq: roomShows(r) })),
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
    this.openPanel(this.t("makerTitle"), (body) => {
      const n = wholeField(this.t("makerNumber"));
      const total = wholeField(this.t("makerTotal"));
      const note = notice();
      const ops = r.ops.filter((o) => !r.used?.includes(o));
      const pick = choice(ops.map((o) => ({ label: this.t(OPS[o]), value: o })));
      if (ops.length === 1) pick.row.firstChild.click();
      const count = r.bolts ? `${this.t("boltCount", { n: r.drawn + 1, total: r.bolts.length })}. ` : "";
      body.append(
        el("p.note", null, this.t("makerNote", { x: r.x })),
        r.bolts ? el("p.note", null, el("b", null, count), this.boltText(r)) : null,
        el("p.muted", null, this.t("makerPick")),
        pick.row,
        n.row,
        total.row,
        note,
        action(
          this.t("makerGo"),
          () => {
            const op = pick.read();
            const k = n.read();
            const t = total.read();
            if (!op) {
              note.textContent = this.t("needOp");
              return;
            }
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

  /** The Clue Forge: the student writes the words as an equation, piece by piece, on a hot bar. */
  forgeConsole(r) {
    if (r.solved) return;
    if (r.built) return this.toast(this.t("forgeDone"));
    this.openPanel(this.t("forgeTitle"), (body) => {
      const bar = hotBar({
        label: this.t("forgeBar"),
        erase: this.t("forgeErase"),
        strike: () => {
          this.audio.sfx("tick");
          note.textContent = "";
        },
      });
      const note = notice();
      body.append(
        el("p.note", null, el("b", null, this.clueText(r))),
        el("p.muted", null, this.t("forgeNote")),
        bar.input,
        bar.tray,
        note,
        action(
          this.t("forgeGo"),
          () => {
            const said = readEquation(bar.read());
            if (said.error) {
              note.textContent = this.t({ shape: "needEquation", size: "needSmaller", big: "needSize" }[said.error]);
              return;
            }
            const text = said.text.join(" = ");
            this.act({ en: `Forged ${text}`, es: `Forjó ${text}` }, { type: "forge", room: r.i, text }, "equation-solution");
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
    if (e.type === "outcome" || e.type === "tilt" || e.type === "solved" || e.type === "swap" || e.type === "crane" || e.type === "note") this.watchUntil = this.show.t + WATCH;
    const live = this.mode !== "replay";
    switch (e.type) {
      case "outcome":
        if (!live) break;
        if (!e.ok) this.noteTries();
        else if (e.key === "forgeOk") this.keepRoom("forged");
        break;
      case "note":
        // Legal, or true: the picture shows what it did, and no miss goes on the record.
        this.say("wren", this.t(e.key, e.vars), "curious");
        this.announce();
        if (!live) break;
        this.timeline.resolve({ ok: true, key: e.key, vars: e.vars });
        this.persist();
        break;
      case "complete":
        // A level played to its end starts with a clean slate next time.
        if (!live) break;
        delete this.save.objects?.tries?.[this.level.id];
        this.persist();
        break;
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
        this.audio.sfx(w.rooms[e.room].mode === "forge" ? "heavy" : "open");
        this.cues.play(this.show.t, [
          [0.36, () => this.audio.sfx("lock")],
          [0.36, () => this.fx.burst("spark", w.rooms[e.room].bx + TOOL_DX.forge + 26, FLOOR - 56, { count: 14, speed: 210, color: 4, angle: -Math.PI / 2, spread: 2.2 })],
        ]);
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
        const pan = units(r.left) ? r.left : r.right;
        const many = pan.filter((it) => it.k === "x").length;
        const balloon = pan.find((it) => it.k === "b");
        const line = r.mode !== "isolate" || r.balloons || r.fine || r.solved ? null : balloon
          ? "balloon0"
          : pan.some((it) => it.k === "half")
            ? "half0"
            : many > 1
              ? known(pan) ? "mixed0" : "split0"
              : !this.said.crane
                ? "crane0"
                : null;
        if (line) {
          if (line === "crane0") this.said.crane = 1;
          this.later(0.6, () => this.say("ori", this.t(line, { n: many, v: balloon?.v }), "curious"));
        }
        break;
      }
      case "solved": {
        const r = w.rooms[e.room];
        if (live) this.keepRoom(`solved${r.i}`);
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
        const did = (sign) => r.mode === "isolate" && r.trail?.some((m) => sign.includes(m[0]));
        if (this.level.lesson === "8-2" && !this.asked.crane && did("+−"))
          this.later(3, () => this.askOnce("crane"));
        if (this.level.lesson === "8-3" && !this.asked.divide && did("÷"))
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
