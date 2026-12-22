// NETFOLD ENGINEER — a 3D construction game (5-5, 5-6, 5-7, 5-8, 5-10).
//
// The Kinetic Workshop builds crates, wraps boxes, stitches tents and packs
// cubes, and every job is done in 3D by the workshop itself. Finish a net and
// it folds on its own hinges: it closes, or two faces land on the same side.
// Cut wrapping paper and it covers the box face by face: too little leaves a
// face bare, too much leaves a flap. Name a volume and that many cubes are
// packed. Drag the display (or use the turn buttons) to look from any side.

import { el } from "../../runtime/chrome.js";
import { action } from "../../runtime/controls.js";
import * as panels from "../../runtime/panels.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { ABOUT } from "./about.js";
import { notice, numberField } from "./field.js";
import { createWorld, FACES, FLOOR, LEVELS, startOf } from "./levels.js";
import { manyAnswers, sheetOf } from "./math.js";
import { draw, drawBackdrop, Stage } from "./render.js";
import { canReorder, currentRoom, JOB_TICKS, oneSheet, refusal, rules } from "./rules.js";
import { STRINGS } from "./strings.js";
import { BOARD } from "./workshop.js";

export const LESSONS = ["5-5", "5-6", "5-7", "5-8", "5-10"];
const BOARD_AT = BOARD.dx + BOARD.w / 2;
/** Original levels: finishing them is what the grade counts. */
const CORE = ABOUT.filter((l) => !l.extra).length;

/** Each lesson's three levels in order: meet, stretch, catch. */
const PATH = LESSONS.flatMap((lesson) =>
  ABOUT.map((l, i) => (l.lesson === lesson ? i : -1)).filter((i) => i >= 0),
);

const SHEET_CSS = `
.row.lessons button[aria-pressed=true]{outline:3px solid var(--gold);outline-offset:1px}
.row.lessons{margin-top:12px}
.frame[data-view=wide] .objective{max-width:37cqw}
`;

const slipKey = (r) =>
  r.kind === "net"
    ? r.holes
      ? "sHoles"
      : "sNet"
    : r.kind === "wrap"
      ? r.solid === "pyramid"
        ? r.h
          ? "sPyrH"
          : "sPyr"
        : `s${r.solid[0].toUpperCase()}${r.solid.slice(1)}`
      : `s${r.kind[0].toUpperCase()}${r.kind.slice(1)}`;

/** A room's numbers as the student reads them. */
const words = (r) => ({ ...r, cube: r.cube === 0.5 ? "½" : "1" });

class NetfoldEngineer extends UniverseGame {
  static def = {
    id: "netfold-engineer",
    title: { en: "NETFOLD ENGINEER", es: "INGENIERÍA DE PLANTILLAS" },
    tagline: {
      en: "The Kinetic Workshop builds in 3D. Fold nets on their real hinges, wrap boxes with exactly enough paper, and pack crates cube by cube.",
      es: "El Taller Cinético construye en 3D. Dobla plantillas por sus bisagras reales, envuelve cajas con el papel justo y empaca cajas cubo por cubo.",
    },
    bed: "workshop",
    floor: "wood",
    lessons: ["5-5", "5-6", "5-7", "5-8", "5-10"],
    uses: {},
    concepts: [],
    levels: ABOUT,
    mechanics: [
      {
        id: "net-topology",
        action: "place the squares that finish a net",
        relationship:
          "a net folds into a solid when its faces land on distinct sides and every edge pairs up",
        stateChange: "the net folds on its own hinges in 3D, tick by tick",
        visible: "a closed crate, or two faces on the same side and one side open",
        evidence: "accuracy decision with the net built",
      },
      {
        id: "surface-area",
        action: "cut paper, cloth or paint of a chosen area",
        relationship:
          "SA = sum of the face areas (pyramid: base² + 4 · ½ · base · slant height)",
        stateChange: "the material covers the faces in order, as far as its area reaches",
        visible: "a bare face, an exact cover, or a flap left over",
        evidence:
          "accuracy decision; tags geom-surface-area-as-volume and geom-triangle-area-no-half",
      },
      {
        id: "volume",
        action: "name the crate's volume, or the missing height",
        relationship: "V = l · w · h; with half-unit cubes, 8 cubes per cubic unit",
        stateChange: "that many cubes are packed, layer by layer",
        visible: "holes, a full crate, or cubes piled over the top",
        evidence: "accuracy decision; tag geom-volume-added-dimensions",
      },
      {
        id: "optimize-material",
        action: "give dimensions under a fixed volume or a fixed amount of material",
        relationship: "one volume has many surface areas, and one surface area many solids",
        stateChange: "the solid is built and filled or wrapped",
        visible: "cubes or material that fit, run short or are left over; flat nets compared",
        evidence: "accuracy decision",
      },
    ],
  };

  static strings = STRINGS;

  rules = rules;
  said = {};
  asked = {};
  drag = 0;
  previews = new Map();
  stage = new Stage();
  // Poses are kept and reused: drawing allocates nothing.
  hero = { x: 0, y: 0, face: 1, vx: 0, vy: 0, ground: 1, dash: 0, landed: 99, t: 0, acting: false, scale: 1 };
  oriPose = { x: 0, y: 0, face: 1, mood: "curious", t: 0, talk: 0, scale: 1 };
  pose = { x: 0, y: 0, t: 0, scale: 1.15, mood: "wait", look: { x: 1, y: 0 } };

  connectedCallback() {
    if (this.started) return;
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(SHEET_CSS);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, sheet];
    super.connectedCallback();
    // Drag the display to turn it (presentation only: the world never sees the view).
    let from = null;
    this.canvas.addEventListener("pointerdown", (e) => {
      from = e.clientX;
    });
    window.addEventListener("pointerup", () => {
      from = null;
    });
    this.canvas.addEventListener("pointermove", (e) => {
      if (from === null) return;
      this.drag += (e.clientX - from) * 0.01;
      from = e.clientX;
    });
  }

  // ---------- fresh numbers ----------
  /** 0: the authored benches. Any other number seeds a new set of orders. */
  runOf(index) {
    const n = this.save.objects.runs?.[LEVELS[index].id] | 0;
    return n && (this.seed % 9973) + n;
  }

  newNumbers() {
    this.save.objects.runs ||= {};
    const id = this.level.id;
    this.save.objects.runs[id] = (this.save.objects.runs[id] | 0) + 1;
    this.save.checkpoint = null;
    this.startLevel(this.levelIndex);
  }

  createWorld(index, seed) {
    return createWorld(index, seed, this.runOf(index));
  }

  // ---------- level select and level end ----------
  openVeil(node, cls = "") {
    if (cls === "title") node.querySelector('[role="group"]')?.replaceWith(this.levelPicker());
    if (this.mode === "done" && cls === "done") this.endButtons(node.querySelector(".row"));
    super.openVeil(node, cls);
  }

  go(index) {
    this.levelIndex = index;
    this.previewLevel(index);
    panels.openTitle(this);
  }

  levelPicker() {
    const here = this.level.lesson;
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
          pick(this.t(`L${l.replace("-", "_")}`), l === here, () =>
            this.go(levels.findIndex((x) => x.lesson === l)),
          ),
        ),
      ),
      el(
        "div.row.center.levels",
        { role: "group", "aria-label": this.t("mapTitle") },
        levels.map((lv, i) => {
          if (lv.lesson !== here) return null;
          n++;
          const tick = this.save.completed.includes(lv.id) ? "✓ " : "";
          return pick(`${tick}${n}. ${this.tx(lv.title)}`, i === this.levelIndex, () => this.go(i));
        }),
        this.save.completed.includes(this.level.id)
          ? action(this.t("newNumbers"), () => this.newNumbers())
          : null,
      ),
    );
  }

  /**
   * The way on. While an original level is still unfinished, it comes first (it
   * counts); the rest of this lesson is offered beside it.
   */
  endButtons(row) {
    if (!row) return;
    const { levels } = this.def;
    const after = PATH[PATH.indexOf(this.levelIndex) + 1];
    let core = -1;
    for (let i = CORE - 1; i >= 0; i--)
      if (!this.save.completed.includes(levels[i].id)) core = i;
    const first = core >= 0 ? core : after;
    const to = (i, key, cls) =>
      action(this.t(key, { title: this.tx(levels[i].title) }), () => this.startLevel(i), cls);
    const shell = row.querySelector(".primary");
    if (first !== undefined) shell?.replaceWith(to(first, "nextUp", ".primary"));
    if (after !== undefined && after !== first && levels[after].lesson === this.level.lesson)
      row.append(to(after, "keepGoing", ""));
    row.append(action(this.t("newNumbers"), () => this.newNumbers()));
  }

  refreshHud() {
    super.refreshHud();
    if (this.mode === "title") return;
    const small = this.$("objective").querySelector("small");
    const n = this.def.levels.slice(0, this.levelIndex + 1).filter((l) => l.lesson === this.level.lesson);
    if (small)
      small.textContent = `${this.tx(this.level.title)} · ${this.t("of3", { lesson: this.level.lesson, n: n.length })}`;
  }

  // ---------- camera ----------
  focus(w) {
    const px = w.p.x + w.p.w / 2;
    // An open console covers the right of the stage: put the board in what is left.
    const ahead = this.mode === "panel" ? BOARD_AT : 240;
    return { x: px + ahead, y: w.p.y - 160, face: 0 };
  }

  /** On a phone the stage is narrow: at a bench in use, frame the board itself. */
  aim() {
    const w = this.world;
    const r = currentRoom(w);
    const atBench = Math.abs(w.p.x + w.p.w / 2 - r.bench) < 90;
    const working = r.job && r.job.t < JOB_TICKS;
    const phone = this.view.mode !== "wide";
    if (!phone || !atBench || !(this.mode === "panel" || r.job)) {
      this.camera.targetZoom = 1;
      return super.aim();
    }
    const y = 262 + this.camera.viewH * 0.06;
    if (this.mode === "panel" || working) {
      this.camera.targetZoom = this.mode === "panel" ? 0.86 : 1;
      return { x: r.bench + BOARD_AT, y, face: 0 };
    }
    // Finished: step back so the result and Wren are both in the picture.
    this.camera.targetZoom = 0.82;
    return { x: r.bench + 230, y, face: 0 };
  }

  bounds(w) {
    return { x: 0, y: 0, w: w.w, h: w.h };
  }

  titleShot(w, wide) {
    const bench = w.rooms[0].bench;
    return wide
      ? { x: bench - 40, y: 300, zoom: 0.92, fx: 0, fy: 0.52 }
      : { x: bench + 270, y: 200, zoom: 0.94, fx: 0.5, fy: 0.5 };
  }

  progress(w) {
    return [w.rooms.filter((r) => r.done).length, w.rooms.length];
  }

  drawBackdrop(ctx, cam) {
    drawBackdrop(ctx, cam);
  }

  draw(ctx, w, t) {
    draw(ctx, w, t, this);
  }

  /** The order slip's lines (asked for once per order and language). */
  ticket(r) {
    return this.t(slipKey(r), words(r)).split("|");
  }

  editing(r) {
    return this.mode === "panel" && currentRoom(this.world).i === r.i;
  }

  startOf(r) {
    return startOf(this.world, r);
  }

  netCells(r) {
    let cells = this.previews.get(r.i);
    if (!cells) {
      cells = [...startOf(this.world, r)];
      this.previews.set(r.i, cells);
    }
    return cells;
  }

  // ---------- story ----------
  onLevelStart(index) {
    this.said = {};
    this.previews.clear();
    this.stage.reset(this.world);
    this.say("ori", this.tx(ABOUT[index].hello), "curious");
  }

  onRewind() {
    this.previews.clear();
    this.stage.reset(this.world);
  }

  objective(w) {
    if (w.rooms.every((r) => r.done)) return this.t("objExit");
    const r = currentRoom(w);
    if (r.job && r.job.t < JOB_TICKS) return this.t("objWorking");
    if (r.done) return this.t("objNext");
    const key =
      r.kind === "net"
        ? r.holes
          ? "objHoles"
          : "objNet"
        : {
            netarea: "objNetarea",
            wrap: "objWrap",
            fill: "objFill",
            edge: "objEdge",
            design: "objDesign",
            shelf: "objShelf",
            paper: "objPaper",
            tent: "objTent",
          }[r.kind];
    return this.t(key, words(r));
  }

  describe(w) {
    const r = currentRoom(w);
    return [this.tx(this.level.title), this.ticket(r).join(", "), this.objective(w)].join(". ");
  }

  // ---------- benches ----------
  interactable(w) {
    if (!w.p.ground) return null;
    const px = w.p.x + w.p.w / 2;
    const r = w.rooms.find((x) => Math.abs(px - x.bench) < 80);
    if (!r || (r.done && !manyAnswers(r)) || (r.job && r.job.t < JOB_TICKS)) return null;
    return { id: `bench${r.i}${r.done ? "+" : ""}`, room: r.i, what: this.t(r.done ? "useAgain" : "useBench") };
  }

  nextStop(w) {
    if (w.rooms.every((r) => r.done))
      return { id: "exit", x: w.exit.x + 60, y: FLOOR, what: this.t("whatNext") };
    const r = w.rooms.find((x) => !x.done);
    return Math.abs(w.p.x - r.bench) < 40
      ? null
      : { id: `bench${r.i}`, x: r.bench, y: FLOOR, what: this.t("whatNext") };
  }

  /** After many misses the order changes, so trying numbers one by one gets nowhere. */
  reorder(r) {
    this.timeline.mark("travel", { en: "New order", es: "Pedido nuevo" }, { type: "reorder", room: r.i });
    this.timeline.resolve({ ok: true, key: "" });
    this.stage.clear(r.i);
    this.say("ori", this.t("reorder"), "thinking");
  }

  interact(s) {
    let r = this.world.rooms[s.room];
    if (canReorder(r)) {
      this.reorder(r);
      r = this.world.rooms[s.room];
    }
    if (r.kind === "net") this.netConsole(r);
    else if (["netarea", "wrap", "fill", "edge"].includes(r.kind)) this.numberConsole(r);
    else this.boxConsole(r);
    this.refreshHud();
  }

  build(r, a, label, mechanic) {
    this.closePanel();
    this.decide("build", label, { type: "build", room: r.i, ...a }, { mechanic, detail: a });
  }

  turnRow() {
    return el(
      "div.row",
      null,
      action(this.t("turnL"), () => {
        this.drag -= 0.5;
      }),
      action(this.t("turnR"), () => {
        this.drag += 0.5;
      }),
    );
  }

  /** Help on a retry: the method after one miss, one concrete step after more. */
  hint(r) {
    if (!r.tries || r.done) return null;
    this.support("hint");
    const kind =
      r.kind === "wrap"
        ? r.solid === "pyramid"
          ? "Pyr"
          : r.solid[0].toUpperCase() + r.solid.slice(1)
        : r.kind[0].toUpperCase() + r.kind.slice(1);
    const step = r.tries > 1 ? "Step" : "";
    const key = r.holes && step ? "hintHolesStep" : `hint${kind}${step}`;
    return el("p.note", null, this.t(key, words(r)));
  }

  /** Build only what can be built; anything else is said in the panel and is no miss. */
  tryBuild(r, a, label, mechanic, line) {
    const no = refusal(this.world, r, a);
    line.textContent = no ? this.t(no) : "";
    if (!no) this.build(r, a, label, mechanic);
  }

  netConsole(r) {
    this.openPanel(this.t("netTitle"), (body) => {
      const start = startOf(this.world, r);
      const [cols, rows] = sheetOf(r);
      const line = notice();
      const grid = el("div", { role: "group", "aria-label": this.t("netTitle") });
      Object.assign(grid.style, {
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, 44px)`,
        gap: "4px",
        justifyContent: "center",
      });
      const at = (list, x, y) => list.findIndex((c) => c[0] === x && c[1] === y);
      const squares = [];
      const paint = () => {
        const cells = this.netCells(r);
        for (const s of squares) {
          const on = at(cells, s.x, s.y) >= 0;
          s.b.setAttribute("aria-pressed", String(on));
          s.b.style.background = on ? (s.fixed ? "#2f7d77" : "#c99a5f") : "";
        }
      };
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const fixed = at(start, x, y) >= 0;
          const hole = r.holes?.some((h) => h[0] === x && h[1] === y);
          const b = el("button", {
            type: "button",
            "aria-label": this.t(hole ? "holeCell" : "netCell", { r: y + 1, c: x + 1 }),
            disabled: fixed || hole,
            on: {
              click: () => {
                const cells = this.netCells(r);
                const i = at(cells, x, y);
                let next = null;
                line.textContent = "";
                if (i >= 0) next = cells.filter((_, k) => k !== i);
                else if (cells.length >= FACES) line.textContent = this.t("needSix");
                else if (!oneSheet([...cells, [x, y]])) line.textContent = this.t("needJoined");
                else next = [...cells, [x, y]];
                if (next) {
                  this.previews.set(r.i, next);
                  this.audio.sfx("wood", 0.5);
                }
                paint();
              },
            },
          });
          b.style.padding = "0";
          if (fixed) b.style.opacity = "1";
          if (hole) {
            b.style.opacity = "1";
            b.style.background = "radial-gradient(circle,#061b22 32%,#8a5a34 40%,#4a2c18 70%)";
          }
          squares.push({ b, x, y, fixed });
          grid.append(b);
        }
      paint();
      body.append(
        el("p.note", null, this.t(r.holes ? "holeNote" : "netNote")),
        this.hint(r),
        grid,
        line,
        action(
          this.t("netFold"),
          () => {
            const cells = this.netCells(r);
            const own = cells
              .filter((c) => at(start, c[0], c[1]) < 0)
              .map((c) => `(${c[1] + 1}, ${c[0] + 1})`)
              .join(" ");
            this.tryBuild(
              r,
              { cells },
              { en: `Folded a net with ${own}`, es: `Dobló una plantilla con ${own}` },
              "net-topology",
              line,
            );
          },
          ".primary",
        ),
      );
    });
  }

  /** The benches that take one typed number. */
  numberConsole(r) {
    const solid =
      r.solid === "open"
        ? "openNote"
        : r.solid === "tri"
          ? "triNote"
          : r.solid === "roof"
            ? "roofNote"
            : r.solid === "pyramid"
              ? r.h
                ? "pyrNoteH"
                : "pyrNote"
              : "wrapNote";
    const o = {
      wrap: ["wrapTitle", solid, "area", "wrapGo", "Paper", "Papel", "surface-area"],
      netarea: ["netareaTitle", "netareaNote", "cardboard", "paintGo", "Cardboard", "Cartón", "surface-area"],
      fill: ["fillTitle", "fillNote", "volume", "fillGo", "Volume", "Volumen", "volume"],
      edge: ["edgeTitle", "edgeNote", "wallHeight", "edgeGo", "Height", "Altura", "volume"],
    }[r.kind];
    const [title, note, label, go, en, es, mechanic] = o;
    this.openPanel(this.t(title), (body) => {
      const line = notice();
      const field = numberField(this.t(label));
      body.append(
        el("p.note", null, this.t(note, words(r))),
        this.hint(r),
        field.row,
        line,
        action(
          this.t(go),
          () => {
            const value = field.read();
            this.tryBuild(r, { value }, { en: `${en} ${value}`, es: `${es} ${value}` }, mechanic, line);
          },
          ".primary",
        ),
        this.turnRow(),
      );
    });
  }

  /** The benches where the student names a solid's dimensions. */
  boxConsole(r) {
    const note = { design: "designNote", shelf: "shelfNote", paper: "paperNote", tent: "tentNote" }[r.kind];
    this.openPanel(this.t("designTitle"), (body) => {
      const line = notice();
      const names = r.kind === "tent" ? ["base", "slant"] : ["length", "width", "height"];
      const fields = names.map((k) => numberField(this.t(k)));
      body.append(
        el("p.note", null, this.t(note, words(r))),
        this.hint(r),
        ...fields.map((f) => f.row),
        line,
        action(
          this.t("boxGo"),
          () => {
            const dims = fields.map((f) => f.read());
            const name = dims.join(" × ");
            this.tryBuild(
              r,
              { dims },
              { en: `Built ${name}`, es: `Armó ${name}` },
              "optimize-material",
              line,
            );
          },
          ".primary",
        ),
        this.turnRow(),
      );
    });
  }

  // ---------- reactions ----------
  onEvent(e) {
    switch (e.type) {
      case "build": {
        const r = this.world.rooms[e.room];
        this.audio.sfx(e.kind === "net" ? "open" : "power");
        this.camera.push(0.02);
        // The work has its own beats: the paper's edge, the lid's thud.
        if (e.kind === "fill" || e.kind === "edge")
          this.cues.play(this.show.t, [
            [1.0, () => this.audio.sfx("wood", 0.8)],
            [2.3, () => {
              this.audio.sfx("land", 1);
              this.camera.kick(3);
              this.fx.burst("dust", r.bench + BOARD_AT, 340, { count: 8, speed: 110, spread: 3.1, size: 7 });
            }],
          ]);
        else
          this.cues.play(this.show.t, [
            [0.7, () => this.audio.sfx("wood", 0.6)],
            [1.5, () => this.audio.sfx("metal", 0.7)],
          ]);
        break;
      }
      case "outcome": {
        const r = this.world.rooms[e.room];
        this.stage.outcome(r, e.ok, this.show.t);
        const x = r.bench + BOARD_AT;
        if (e.ok)
          this.fx.burst("spark", x, 250, { count: 16, speed: 200, spread: 6.3 });
        else {
          this.cues.play(this.show.t, [
            [0.35, () => {
              this.audio.sfx("wood", 1);
              this.fx.burst("dust", x, 372, { count: 9, speed: 120, spread: 3.1, size: 7 });
            }],
            [0.75, () => this.audio.sfx("metal", 0.6)],
          ]);
        }
        break;
      }
      case "solved": {
        const r = this.world.rooms[e.room];
        this.stage.bay(e.room).solvedAt = this.show.t;
        this.audio.sfx("discover");
        this.fx.burst("confetti", r.bench + BOARD_AT, 160, { count: 24, speed: 240, spread: 2.6 });
        this.cues.play(this.show.t, [[1.1, () => this.audio.sfx("lock", 1)]]);
        if (this.level.id === "net-lab" && !this.asked.net) this.later(3, () => this.askOnce("net"));
        if (r.solid === "pyramid" && !this.asked.wrap) this.later(3, () => this.askOnce("wrap"));
        break;
      }
      case "another": {
        const r = this.world.rooms[e.room];
        const fresh = e.count > (this.said[`n${e.room}`] ?? 1);
        this.said[`n${e.room}`] = e.count;
        this.later(2.2, () => this.say("ori", this.t(fresh ? "another" : "same"), "curious"));
        if (fresh && r.kind !== "net" && !this.asked.two) this.later(5, () => this.askOnce("two"));
        break;
      }
      case "refuse":
        this.say("ori", this.t(e.key), "thinking");
        break;
    }
  }

  askOnce(kind) {
    if (this.asked[kind] || this.mode !== "play") return;
    this.asked[kind] = true;
    const o = {
      net: {
        prompt: this.t("explainNet"),
        frames: [this.t("frameN1"), this.t("frameN2")],
        mechanic: "net-topology",
      },
      wrap: {
        prompt: this.t("explainWrap"),
        frames: [this.t("frameW1"), this.t("frameW2")],
        mechanic: "surface-area",
      },
      two: {
        prompt: this.t("explainTwo"),
        frames: [this.t("frameT1"), this.t("frameT2")],
        mechanic: "optimize-material",
      },
    }[kind];
    this.explain(o);
  }
}

define("ewl-netfold-engineer", NetfoldEngineer);
export { LEVELS, NetfoldEngineer };
