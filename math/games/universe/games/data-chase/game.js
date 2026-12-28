// THE DATA CHASE — an investigative adventure about statistics
// (2-1, 2-2, 2-3, 2-4, 2-5, 2-8, 2-9 and 2-10).
//
// You report for the Meridian Ledger. Walk the streets to collect values, then build
// the story at a desk whose controls are the things on it: cards, type slips, stamps,
// jars, posts, a balance beam and ribbons. A claim is judged only when it is printed,
// and a miss brings new numbers.

import { setView } from "../../runtime/chrome.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { BENCH, layout, padArea } from "./benches.js";
import { DESKCSS, Hotspots } from "./hotspots.js";
import { createWorld, dataFor, FLOOR, LEVELS, streetValues } from "./levels.js";
import { fiveNumbers } from "./math.js";
import { drawBackdrop, drawDeskRoom, drawStreet } from "./render.js";
import { deskOpen, refusal, rules, sourceX } from "./rules.js";
import { STRINGS } from "./strings.js";

const DESK = { sort: "d_sort", hist: "d_hist", headline: "d_headline", mean: "d_mean", compare: "d_compare", beam: "d_beam", ribbons: "d_ribbons", build: "d_build" };
const deskKey = (d) => (d.kind === "boxplot" ? `d_${d.set}` : DESK[d.kind]);
const MECH = { sort: "statistical-question", hist: "histogram", headline: "choose-measure", mean: "mean", boxplot: "box-plot", compare: "compare-spread", beam: "balance-point", ribbons: "mad", build: "mad-build" };
const mech = (id, action, relationship, stateChange, visible, evidence) => ({ id, action, relationship, stateChange, visible, evidence });

class DataChase extends UniverseGame {
  static def = {
    id: "data-chase",
    title: { en: "THE DATA CHASE", es: "LA CAZA DE DATOS" },
    tagline: {
      en: "Report for the Meridian Ledger: chase down the data, then publish only what the numbers really say.",
      es: "Reporta para el Meridian Ledger: persigue los datos y publica solo lo que los números de verdad dicen.",
    },
    bed: "news",
    lessons: ["2-1", "2-2", "2-3", "2-4", "2-5", "2-8", "2-9", "2-10"],
    uses: {},
    concepts: [],
    levels: [
      {
        id: "the-tip",
        lesson: "2-1",
        lessons: ["2-1", "2-2"],
        standard: "6.DS.1",
        title: { en: "The Tip", es: "La pista" },
        discovery: {
          en: "A statistical question expects many different answers. A histogram groups those answers into intervals so the shape shows.",
          es: "Una pregunta estadística espera muchas respuestas distintas. Un histograma agrupa esas respuestas en intervalos para que se vea la forma.",
        },
      },
      {
        id: "the-outlier",
        lesson: "2-10",
        lessons: ["2-3", "2-8", "2-10"],
        standard: "6.DS.6d",
        title: { en: "The Outlier", es: "El valor atípico" },
        discovery: {
          en: "One extreme value pulls the mean but barely moves the median. With an outlier, the median tells the typical story.",
          es: "Un valor extremo jala la media pero casi no mueve la mediana. Con un valor atípico, la mediana cuenta la historia típica.",
        },
      },
      {
        id: "two-districts",
        lesson: "2-4",
        lessons: ["2-4", "2-5"],
        standard: "6.DS.3",
        title: { en: "Two Districts", es: "Dos distritos" },
        discovery: {
          en: "The range uses only the two ends. The IQR measures the middle half, so it shows how consistent the typical values are.",
          es: "El rango usa solo los dos extremos. El RIC mide la mitad central, así que muestra qué tan constantes son los valores típicos.",
        },
      },
      {
        // Added later: a student who had finished the game stays finished.
        id: "steady-shots",
        extra: true,
        lesson: "2-9",
        lessons: ["2-9"],
        standard: "6.DS.6c",
        title: { en: "Steady Shots", es: "Tiros constantes" },
        discovery: {
          en: "The mean absolute deviation is the average distance from the mean. A small one means the values stay close together.",
          es: "La desviación media absoluta es la distancia promedio a la media. Si es pequeña, los valores se mantienen juntos.",
        },
      },
    ],
    mechanics: [
      mech("statistical-question", "stamp each question card", "a statistical question anticipates variability", "the sources appear", "a card sent to the street returns one dot or many", "accuracy decision; tag stat-question-no-variability"),
      mech("histogram", "choose a column width and drop every value", "a histogram counts values in equal intervals", "the columns stack the student's slips", "a slip in a column that does not hold it", "accuracy decision; tag stat-histogram-bin-misread"),
      mech("choose-measure", "stamp a measure and roll its value", "an outlier pulls the mean; the median resists it", "the fact-checker counts values below the headline", "the claimed value drawn across the dots", "accuracy decision; tag stat-mean-skewed-by-outlier"),
      mech("mean", "set one fill line for every jar", "the mean is the fair share", "the pot pours into the jars", "jars run dry or coins are left", "accuracy decision; summed and median tags"),
      mech("box-plot", "slide five posts onto a number line", "min, Q1, median, Q3, max", "the real dots fall onto the line", "a box that fits the dots, or does not", "accuracy decision with the five numbers"),
      mech("compare-spread", "roll each IQR and stamp the steadier district", "IQR, not range, measures the typical spread", "a tape of each IQR is laid on its box", "a tape that does or does not span the box", "accuracy decision; tag stat-range-for-iqr"),
      mech("balance-point", "place the fulcrum and let go", "the mean is the balance point", "the weights land on the beam", "a level beam, or one that tips", "accuracy decision"),
      mech("mad", "cut a ribbon for each distance, then five equal pieces", "MAD is the average distance from the mean", "ribbons reach out from the average; the tape is cut", "ribbons that miss their balls, tape short or spare", "accuracy decision; center-versus-spread and summed tags"),
      mech("mad-build", "place five balls with a given mean and MAD", "many data sets share a mean and a spread", "the distances are drawn from the average", "a week that does or does not match", "accuracy decision with the five values"),
    ],
  };

  static strings = STRINGS;

  constructor() {
    super();
    this.rules = rules;
    this.asked = {};
    this.drafts = {};
    this.bench = null;
    const css = new CSSStyleSheet();
    css.replaceSync(DESKCSS);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, css];
    this.spots = new Hotspots(this.$("frame"));
    this.spots.root.addEventListener("keydown", (e) => {
      if (e.code === "Tab") return;
      e.stopPropagation();
      if (e.code === "Escape") this.closeDesk();
    });
    // Those who finished the third street before the fourth existed may walk into it.
    if (this.save.completed.includes("two-districts")) this.save.unlocked = Math.max(this.save.unlocked, 3);
  }

  /* ---------- worlds, and the numbers each was dealt ---------- */
  /** Kept with the save: how often each data set was dealt again. */
  dealt(id) {
    this.save.objects.deals ||= {};
    this.save.objects.deals[id] ||= {};
    return this.save.objects.deals[id];
  }
  createWorld(index, seed) {
    return createWorld(index, seed, this.dealt(LEVELS[index].id));
  }
  /** A small step of play that is not a decision: recorded, so rewind and replay hold. */
  quiet(action, en, es) {
    this.timeline.mark("travel", { en, es }, action);
    this.timeline.resolve({ ok: true, key: "" });
    this.subject.drain(this.events);
    for (let i = 0; i < this.events.length; i++) this.handle(this.events[i]);
    this.events.length = 0;
  }
  /** A missed claim is never offered the same numbers again, however the desk is reached. */
  redeal() {
    const saved = this.dealt(this.level.id);
    for (const [set, n] of Object.entries(saved)) if (n > (this.world.deals[set] ?? n)) this.quiet({ type: "deal", set, n }, "New numbers", "Números nuevos");
  }

  /* ---------- the stage ---------- */
  relayout() {
    super.relayout();
    if (this.bench) {
      // A desk has no use for captions or walking buttons: it takes their room.
      const v = { ...this.view };
      // The Time Machine and pause buttons keep their own room: above (stack) or at the right (side).
      if (v.mode === "stack") {
        v.y = 58;
        v.h = window.innerHeight - v.y;
      }
      if (v.mode === "side") {
        v.w += v.x;
        v.x = 0;
      }
      v.W = Math.round(v.w / v.scale);
      v.H = Math.round(v.h / v.scale);
      this.view = v;
      setView(v.W, v.H);
      this.camera.resize(v.W, v.H);
      const frame = this.$("frame").style;
      frame.setProperty("--sx", `${v.x}px`);
      frame.setProperty("--sy", `${v.y}px`);
      frame.setProperty("--sw", `${v.w}px`);
      frame.setProperty("--sh", `${v.h}px`);
      const dpr = this.camera.px;
      this.canvas.width = Math.round(v.W * dpr);
      this.canvas.height = Math.round(v.H * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (this.bench) this.refreshDesk();
  }
  focus(w) {
    return { x: w.p.x + w.p.w / 2, y: w.p.y - 140, face: w.p.face };
  }
  bounds(w) {
    return { x: 0, y: 0, w: w.w, h: w.h };
  }
  backdrop(ctx, world) {
    if (!this.bench) super.backdrop(ctx, world);
  }
  drawBackdrop(ctx, cam, w, t) {
    drawBackdrop(ctx, cam, w, t, this.lowfx);
  }
  draw(ctx, w, t) {
    if (this.bench) return;
    const values = streetValues(w);
    drawStreet(ctx, w, t, {
      deskName: (d) => this.t(deskKey(d)),
      value: (s) => values[s.id],
      open: (d) => deskOpen(w, d),
      mood: this.oriMood,
      talk: this.caption?.who === "ori",
      low: this.lowfx,
      type: Math.max(15, 13 / this.view.scale),
    });
  }
  drawOverlay(ctx, w) {
    const b = this.bench;
    const layer = this.spots.root;
    const live = !!b && (this.mode === "play" || this.mode === "panel");
    if (layer.hidden === live) layer.hidden = !live;
    if (b) {
      b.rise = this.reduced ? 1 : Math.min(1, (this.show.t - b.t0) / 1.1);
      drawDeskRoom(ctx, b.L, this.show.t, this.lowfx);
      if (b.L) BENCH[b.desk.kind].draw(ctx, b);
    } else this.drawNotebook(ctx, w);
  }
  /** The reporter's notebook: the values collected, in the order they were heard. */
  drawNotebook(ctx, w) {
    const values = streetValues(w);
    const got = w.sources.filter((s) => s.got);
    if (!got.length || this.view.mode !== "wide") return;
    const x = 16;
    const y = 64;
    const width = 208;
    const rows = Math.ceil(got.length / 6);
    ctx.fillStyle = "#f4ead0";
    ctx.fillRect(x, y, width, 26 + rows * 22);
    ctx.fillStyle = "#c7643f";
    ctx.fillRect(x, y, 5, 26 + rows * 22);
    ctx.fillStyle = "#17324d";
    ctx.font = '700 14px "Atkinson Hyperlegible", system-ui, sans-serif';
    ctx.textAlign = "left";
    ctx.fillText(`${this.t("notebook")} ${got.length}/${w.sources.length}`, x + 14, y + 18);
    ctx.textAlign = "center";
    got.forEach((s, i) => ctx.fillText(String(values[s.id]), x + 28 + (i % 6) * 32, y + 40 + Math.floor(i / 6) * 22));
  }

  /* ---------- play ---------- */
  onLevelStart(index) {
    this.closeDesk();
    this.drafts = {};
    this.ending = false;
    this.say("ori", this.t(["hello", "hello1", "hello2", "hello3"][index]), "curious");
  }
  previewLevel(index) {
    if (this.bench) this.closeDesk();
    super.previewLevel(index);
  }
  onRewind() {
    this.closeDesk();
    this.drafts = {};
    this.redeal();
  }
  progress(w) {
    return [w.desks.filter((d) => d.done).length, w.desks.length];
  }
  objective(w) {
    if (w.desks.every((d) => d.done)) return this.t("objDone");
    if (w.level === 0 && !w.desks[0].done) return this.t("objQuestion");
    const got = w.sources.filter((s) => s.got).length;
    if (got < w.sources.length) return this.t("objCollect", { got, n: w.sources.length });
    return this.t("objDesk", { desk: this.t(deskKey(w.desks.find((x) => !x.done))) });
  }
  describe(w) {
    const parts = [this.tx(this.level.title), this.objective(w)];
    const values = streetValues(w);
    const got = w.sources.filter((s) => s.got).map((s) => values[s.id]);
    if (got.length) parts.push(`${this.t("notebook")}: ${got.join(", ")}`);
    return parts.join(". ");
  }
  reach(world) {
    return this.bench ? null : super.reach(world);
  }
  interactable(w) {
    if (!w.p.ground) return null;
    const px = w.p.x + w.p.w / 2;
    const feet = w.p.y + w.p.h;
    for (const s of w.sources) {
      if (s.got) continue;
      if (Math.abs(px - sourceX(s, w.tick)) < 46 && Math.abs(feet - s.y) < 30) return { id: `s${s.id}`, type: "ask", source: s, what: this.t("useAsk") };
    }
    for (const d of w.desks) if (!d.done && Math.abs(px - d.x) < 56 && Math.abs(feet - FLOOR) < 30) return { id: `d${d.id}`, type: "desk", desk: d, what: this.t("useDesk", { desk: this.t(deskKey(d)) }) };
    return null;
  }
  nextStop(w) {
    const s = w.sources.find((x) => !x.got);
    if (s) return { id: `s${s.id}`, x: sourceX(s, w.tick), y: s.y, what: this.t("whatNext") };
    const open = w.desks.find((d) => !d.done);
    if (!open || Math.abs(w.p.x - open.x) < 40) return null;
    return { id: `d${open.id}`, x: open.x, y: FLOOR, what: this.t("whatNext") };
  }
  interact(target) {
    if (target.type === "ask") {
      const v = streetValues(this.world)[target.source.id];
      this.decide("ask", { en: `Asked: ${v}`, es: `Preguntó: ${v}` }, { type: "ask", source: target.source.id }, { mechanic: "collect" });
      return;
    }
    if (!deskOpen(this.world, target.desk)) return this.say("ori", this.t("deskLocked"), "thinking");
    this.openDesk(target.desk.id);
  }

  /* ---------- desks ---------- */
  openDesk(id) {
    const desk = () => this.world.desks[id];
    const key = () => `${id}:${this.world.deals[desk().set]}`;
    const game = this;
    this.bench = {
      t0: this.show.t,
      sel: 0,
      said: null,
      get desk() {
        return desk();
      },
      get shown() {
        return !!(desk().done || desk().miss);
      },
      get miss() {
        return desk().miss;
      },
      get draft() {
        return this.shown ? desk().answer : (game.drafts[key()] ||= BENCH[desk().kind].fresh(dataFor(game.world, desk())));
      },
      get data() {
        return this.shown ? desk().answer.data : dataFor(game.world, desk());
      },
      get scale() {
        return game.view.scale;
      },
      t: (k, v) => this.t(k, v),
      five: fiveNumbers,
      change: (sfx) => {
        this.audio.sfx(sfx, 0.5);
        this.bench.said = null;
        this.refreshDesk();
      },
    };
    this.input.release();
    this.input.enabled = false;
    if (this.caption) this.caption.until = 0;
    this.$("prompt").hidden = true;
    this.promptKey = "";
    this.$("frame").dataset.desk = desk().kind;
    this.spots.clear();
    this.spots.root.hidden = false;
    this.spots.root.setAttribute("aria-label", this.t(deskKey(desk())));
    this.relayout();
    this.spots.root.querySelector("button:not(:disabled),[tabindex='0']")?.focus({ preventScroll: true });
  }

  refreshDesk() {
    const b = this.bench;
    if (!b) return;
    const d = b.desk;
    const bench = BENCH[d.kind];
    const L = (b.L = layout(this.view));
    this.spots.place(this.view, L.fs * this.view.scale);
    const out = [];
    const name = this.t(deskKey(d));
    // After a claim the desk says what happened; reopening a missed desk repeats the help.
    const said = b.said || (d.miss ? { lines: [this.t(d.miss.key)], ok: false } : null);
    if (!(L.narrow && said)) out.push({ id: "head", kind: "head", cls: "head", ...L.head, html: `<h2>${name}</h2><p>${this.t(`i_${d.kind}`)}</p>` });
    bench.widgets(b, out);
    if (said) out.push({ id: "slip", kind: "slip", cls: `slip${said.ok ? " ok" : ""}`, ...L.slip, html: said.lines.map((l) => `<p>${l}</p>`).join("") });
    const main = d.done ? "backStreet" : d.miss ? "newNumbers" : bench.act;
    if (!d.done) out.push({ id: "back", cls: "wood", ...L.back, text: this.t("stepBack"), tap: () => this.closeDesk() });
    const wide = L.narrow ? { ...L.back, w: L.act.x + L.act.w - L.back.x } : L.back;
    out.push({ id: "act", ...(d.done ? wide : L.act), text: this.t(main), tap: () => this.press() });
    this.spots.padArea = { ...padArea(L), narrow: L.narrow };
    this.spots.words = { done: this.t("padDone"), del: this.t("padDelete") };
    this.spots.sync(out);
  }

  /** The desk's one big button: print the claim, take new numbers, or leave. */
  press() {
    const b = this.bench;
    const d = b.desk;
    if (d.done) return this.closeDesk();
    if (d.miss) {
      b.said = null;
      this.redeal();
      this.audio.sfx("paper");
      this.refreshDesk();
      this.spots.root.querySelector("button:not(:disabled),[tabindex='0']")?.focus({ preventScroll: true });
      return;
    }
    const action = { ...JSON.parse(JSON.stringify(BENCH[d.kind].claim(b.draft))), desk: d.id };
    const no = refusal(this.world, d, action);
    if (no) {
      b.said = { lines: [this.t(no)], ok: false };
      this.audio.sfx("lock");
      this.refreshDesk();
      return;
    }
    const name = deskKey(d);
    this.decide("story", { en: STRINGS.en[name], es: STRINGS.es[name] }, action, { mechanic: MECH[d.kind], detail: action });
  }

  closeDesk() {
    if (!this.bench) return;
    const kind = this.world.desks[this.bench.desk.id]?.kind;
    const solved = this.bench.desk?.done;
    this.bench = null;
    this.spots.root.hidden = true;
    this.spots.clear();
    delete this.$("frame").dataset.desk;
    this.input.enabled = true;
    this.relayout();
    this.snapCamera();
    this.canvas.focus({ preventScroll: true });
    this.refreshHud();
    if (this.ending) {
      this.ending = false;
      super.completeLevel();
    } else if (solved && (kind === "headline" || kind === "compare") && !this.asked[kind]) this.later(1.5, () => this.askOnce(kind));
  }

  /** The level ends when the student steps away from the last desk, having seen it work. */
  completeLevel() {
    if (!this.bench) return super.completeLevel();
    this.ending = true;
    if (!this.save.completed.includes(this.level.id)) this.save.completed.push(this.level.id);
    this.persist();
  }

  onEvent(e) {
    switch (e.type) {
      case "ask":
        this.audio.sfx("pickup");
        break;
      case "allData":
        this.audio.sfx("checkpoint");
        this.toast(this.t("objDesk", { desk: this.t(deskKey(this.world.desks.find((d) => !d.done))) }));
        break;
      case "outcome": {
        if (!e.ok) {
          // Written at once: leaving now cannot bring these numbers back.
          this.dealt(this.level.id)[e.set] = this.world.deals[e.set] + 1;
          this.persist();
          this.support("hint");
        }
        const b = this.bench;
        if (!b) break;
        const d = this.world.desks[e.desk];
        const lines = [this.t(e.key, e.vars)];
        if (d.kind === "headline" && (e.ok || e.key === "headlineMisleads")) lines.push(this.t("factcheck", { below: e.vars.below, n: e.vars.n, value: e.vars.value }));
        if (!e.ok) lines.push(this.t(d.miss.key));
        // The line itself is the fact-check.
        if (e.key === "headlineMisleads") lines.splice(1, 1);
        b.said = { lines, ok: e.ok };
        b.t0 = this.show.t;
        this.refreshDesk();
        this.spots.root.querySelector('[data-id="act"]')?.focus({ preventScroll: true });
        break;
      }
      case "refuse":
        this.say("ori", this.t(e.key), "thinking");
        break;
    }
  }

  askOnce(kind) {
    if (this.asked[kind] || this.mode !== "play" || this.bench) return;
    this.asked[kind] = true;
    this.explain(
      kind === "headline"
        ? { prompt: this.t("explainOutlier"), frames: [this.t("frameO1"), this.t("frameO2")], mechanic: "choose-measure" }
        : { prompt: this.t("explainSpread"), frames: [this.t("frameS1"), this.t("frameS2")], mechanic: "compare-spread" },
    );
  }
}

define("ewl-data-chase", DataChase);
export { DataChase, LEVELS };
