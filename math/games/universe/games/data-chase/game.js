// THE DATA CHASE — an investigative adventure (2-1, 2-2, 2-3, 2-4, 2-5, 2-8, 2-10).
//
// You report for the Meridian Ledger. Run and jump the streets to interview
// sources (each gives one value; the notebook's dot plot fills as you go),
// then build the story at the newsroom desks. A question one person can answer
// opens one source and one dot; a statistical question lights up the street.
// Every number is worked out and typed by the student, then checked against the
// data: a mean dragged up by one long commute is caught, and the boards draw
// your own bars, boxes and shares against the real values.

import { el } from "../../runtime/chrome.js";
import { action, chips } from "../../runtime/controls.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { notice, numberField } from "./field.js";
import { BOX_BOARD, createWorld, dataFor, FLOOR, LEVELS, QUESTIONS } from "./levels.js";
import { histogram, num } from "./math.js";
import { draw, drawBackdrop, drawOverlay } from "./render.js";
import { deskOpen, refusal, rules, sourceX } from "./rules.js";
import { STRINGS } from "./strings.js";

const DESK_NAME = {
  question: "deskQuestion",
  histogram: "deskHistogram",
  headline: "deskHeadline",
  mean: "deskMean",
  compare: "deskCompare",
};

class DataChase extends UniverseGame {
  static def = {
    id: "data-chase",
    title: { en: "THE DATA CHASE", es: "LA CAZA DE DATOS" },
    tagline: {
      en: "Report for the Meridian Ledger: chase down the data, then publish only what the numbers really say.",
      es: "Reporta para el Meridian Ledger: persigue los datos y publica solo lo que los números de verdad dicen.",
    },
    bed: "news",
    lessons: ["2-1", "2-2", "2-3", "2-4", "2-5", "2-8", "2-10"],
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
    ],
    mechanics: [
      {
        id: "statistical-question",
        action: "choose the question to investigate",
        relationship: "a statistical question anticipates variability",
        stateChange: "the sources that question can reach appear",
        visible: "a street full of sources, or one person and one dot",
        evidence: "accuracy decision; tag stat-question-no-variability",
      },
      {
        id: "histogram",
        action: "choose a bin width, count every bar, say where the tallest starts",
        relationship: "a histogram counts values in equal intervals",
        stateChange: "the board draws the student's counts as bars",
        visible: "bars that match the dots under them, or do not",
        evidence: "accuracy decision; tags stat-histogram-bin-misread and stat-frequency-vs-value",
      },
      {
        id: "choose-measure",
        action: "publish a headline with a measure of center",
        relationship: "an outlier pulls the mean; the median resists it",
        stateChange: "the fact-checker counts values below the headline number",
        visible: "8 of 9 below the mean; a line drawn over the dots",
        evidence: "accuracy decision; tag stat-mean-skewed-by-outlier",
      },
      {
        id: "box-plot",
        action: "set a box plot's five numbers",
        relationship: "min, Q1, median, Q3, max (median left out of the halves when n is odd)",
        stateChange: "the board draws your box over the real dots",
        visible: "a box that fits the dots, or one that visibly does not",
        evidence: "accuracy decision with the five numbers",
      },
      {
        id: "compare-spread",
        action: "find each IQR and choose the more consistent data set",
        relationship: "IQR, not range, measures the typical spread",
        stateChange: "each IQR is laid along its box",
        visible: "both box plots on one number line, with the student's IQR bars",
        evidence: "accuracy decision; tag stat-range-for-iqr",
      },
    ],
  };

  static strings = STRINGS;

  rules = rules;
  said = {};
  asked = {};

  createWorld(index, seed) {
    return createWorld(index, seed);
  }

  focus(w) {
    const board = this.mode === "panel" ? this.boardX(w) : null;
    // An open desk panel covers the right of the stage: slide the board clear of it.
    if (board !== null) return { x: board + 150, y: w.p.y - 140, face: 0 };
    return { x: w.p.x + w.p.w / 2, y: w.p.y - 140, face: w.p.face };
  }

  /** The board of the desk Wren is at, once there is something on it. */
  boardX(w) {
    const d = w.desks.find((x) => Math.abs(w.p.x + w.p.w / 2 - x.x) < 56);
    if (!d) return null;
    if (d.set || d.kind === "compare") return BOX_BOARD;
    return d.answer ? d.x : null;
  }

  /** On a phone the stage is narrow: at a desk with a chart, frame the chart itself. */
  aim() {
    const board = this.view.mode === "wide" ? null : this.boardX(this.world);
    if (board === null) return super.aim();
    return { x: board, y: 255 + this.camera.viewH * 0.06, face: 0 };
  }

  bounds(w) {
    return { x: 0, y: 0, w: w.w, h: w.h };
  }

  drawBackdrop(ctx, cam, w, t) {
    drawBackdrop(ctx, cam, w, t, this.lowfx);
  }

  deskName(d) {
    if (d.kind === "boxplot") return this.t(d.set === "north" ? "deskBoxNorth" : "deskBoxSouth");
    return this.t(DESK_NAME[d.kind]);
  }

  draw(ctx, w, t) {
    draw(ctx, w, t, {
      deskName: (d) => this.deskName(d),
      setName: (set) => this.t(set),
      leftOver: this.t("leftOver"),
      factcheck: (a) => this.t("factcheck", { below: a.below, n: a.n, value: num(a.value) }),
      acting: this.mode === "panel",
      oriMood: this.oriMood,
      talk: this.caption?.who === "ori",
    });
  }

  drawOverlay(ctx, w) {
    // At a chart the notebook steps aside: the same values are on the chart and in the panel.
    if (this.boardX(w) === null) drawOverlay(ctx, w, { notebook: this.t("notebook") });
  }

  onLevelStart(index) {
    this.said = {};
    this.say("ori", this.t(["hello", "helloOutlier", "helloSpread"][index]), "curious");
  }

  objective(w) {
    if (w.desks.every((d) => d.done)) return this.t("objDone");
    if (w.level === 0 && !w.desks[0].done) {
      if (!w.question) return this.t("objQuestion");
      if (w.sources.every((s) => s.got)) return this.t("objLonely");
    }
    const got = w.sources.filter((s) => s.got).length;
    if (got < w.sources.length) return this.t("objCollect", { got, n: w.sources.length });
    const d = w.desks.find((x) => !x.done);
    return this.t("objDesk", { desk: this.deskName(d) });
  }

  describe(w) {
    const parts = [this.tx(this.level.title), this.objective(w)];
    if (w.notebook.length)
      parts.push(`${this.t("notebook")}: ${w.notebook.map((n) => n.show || n.v).join(", ")}`);
    return parts.join(". ");
  }

  interactable(w) {
    if (!w.p.ground) return null;
    const px = w.p.x + w.p.w / 2;
    const feet = w.p.y + w.p.h;
    for (const s of w.sources) {
      if (s.got) continue;
      if (Math.abs(px - sourceX(s, w.tick)) < 46 && Math.abs(feet - s.y) < 30)
        return { id: `s${s.id}`, type: "ask", source: s, what: this.t("useAsk") };
    }
    for (const d of w.desks) {
      if (d.kind === "start" || d.done) continue;
      if (Math.abs(px - d.x) < 56)
        return {
          id: `d${d.id}`,
          type: "desk",
          desk: d,
          what: this.t("useDesk", { desk: this.deskName(d) }),
        };
    }
    return null;
  }

  nextStop(w) {
    const open = w.desks.find((d) => !d.done && d.kind !== "start");
    if (w.level === 0 && !w.desks[0].done && !w.sources.some((x) => !x.got))
      return Math.abs(w.p.x - w.desks[0].x) < 40
        ? null
        : { id: "desk0", x: w.desks[0].x, y: FLOOR, what: this.t("whatNext") };
    const s = w.sources.find((x) => !x.got);
    if (s) return { id: `s${s.id}`, x: sourceX(s, w.tick), y: s.y, what: this.t("whatNext") };
    if (open)
      return Math.abs(w.p.x - open.x) < 40
        ? null
        : { id: `d${open.id}`, x: open.x, y: FLOOR, what: this.t("whatNext") };
    return null;
  }

  interact(target) {
    if (target.type === "ask") {
      const s = target.source;
      this.decide(
        "ask",
        { en: `Asked: ${s.show || s.v}`, es: `Preguntó: ${s.show || s.v}` },
        { type: "ask", source: s.id },
        { mechanic: "collect" },
      );
      return;
    }
    const d = target.desk;
    if (!deskOpen(this.world, d) && d.kind !== "question")
      return this.say("ori", this.t("locked"), "thinking");
    const kinds = {
      question: this.questionDesk,
      histogram: this.histogramDesk,
      headline: this.headlineDesk,
      mean: this.meanDesk,
      boxplot: this.boxDesk,
      compare: this.compareDesk,
    };
    kinds[d.kind].call(this, d);
  }

  /** Publish only what can be published; anything else is said in the panel and is no miss. */
  publish(d, label, a, mechanic, line) {
    const act = { ...a, desk: d.id };
    const no = refusal(this.world, d, act);
    if (no) {
      line.textContent = this.t(no);
      return;
    }
    this.closePanel();
    this.decide("story", label, act, { mechanic, detail: a });
  }

  /** What every data desk shows: the collected values, and help after a miss. */
  deskNotes(d) {
    const list = dataFor(this.world, d).join(", ");
    if (d.hint) this.support("hint");
    return [
      d.kind === "mean" ? null : el("p.note", null, this.t("data", { list })),
      d.hint ? el("p.note", null, this.t(d.hint.key, d.hint.vars)) : null,
    ];
  }

  questionDesk(d) {
    this.openPanel(this.t("questionTitle"), (body) => {
      const line = notice();
      body.append(el("p.note", null, this.t("questionNote")));
      for (const q of QUESTIONS)
        body.append(
          action(this.t(`q_${q.id}`), () =>
            this.publish(
              d,
              { en: STRINGS.en[`q_${q.id}`], es: STRINGS.es[`q_${q.id}`] },
              { type: "question", q: q.id },
              "statistical-question",
              line,
            ),
          ),
        );
    });
  }

  histogramDesk(d) {
    const last = d.answer;
    let width = last?.width ?? d.widths[1];
    this.openPanel(this.t("histTitle"), (body) => {
      const bars = el("div.stack");
      const line = notice();
      let counts = [];
      let peak = null;
      const show = () => {
        const mine = last?.width === width ? last : null;
        counts = histogram(dataFor(this.world, d), width).map((b, i) =>
          numberField(this.t("histBin", { a: b.from, b: b.to - 1 }), mine?.counts[i] ?? null),
        );
        peak = numberField(this.t("histPeak"), mine?.peak ?? null);
        bars.textContent = "";
        line.textContent = "";
        bars.append(...counts.map((f) => f.row), peak.row);
      };
      show();
      body.append(
        el("p.note", null, this.t("histNote")),
        ...this.deskNotes(d),
        el("p.muted", null, this.t("histWidth")),
        chips(
          d.widths.map((v) => ({ label: String(v), value: v })),
          (o) => o.value === width,
          (o) => {
            width = o.value;
            show();
          },
        ),
        bars,
        line,
        action(
          this.t("publish"),
          () => {
            const c = counts.map((f) => f.read());
            this.publish(
              d,
              { en: `Histogram: ${c.join(", ")}`, es: `Histograma: ${c.join(", ")}` },
              { type: "histogram", width, counts: c, peak: peak.read() },
              "histogram",
              line,
            );
          },
          ".primary",
        ),
      );
    });
  }

  headlineDesk(d) {
    let measure = d.answer?.measure ?? null;
    this.openPanel(this.t("headTitle"), (body) => {
      const line = notice();
      const field = numberField(this.t("headValue"));
      body.append(
        el("p.note", null, this.t("headNote")),
        ...this.deskNotes(d),
        el("p.muted", null, this.t("headMeasure")),
        chips(
          [
            { label: this.t("mean"), value: "mean" },
            { label: this.t("median"), value: "median" },
          ],
          (o) => o.value === measure,
          (o) => {
            measure = o.value;
          },
        ),
        field.row,
        line,
        action(
          this.t("publish"),
          () => {
            const value = field.read();
            this.publish(
              d,
              {
                en: `Headline: ${STRINGS.en[measure]} ${value}`,
                es: `Titular: ${STRINGS.es[measure]} ${value}`,
              },
              { type: "headline", measure, value },
              "choose-measure",
              line,
            );
          },
          ".primary",
        ),
      );
    });
  }

  meanDesk(d) {
    this.openPanel(this.t("meanTitle"), (body) => {
      const line = notice();
      const field = numberField(this.t("headValue"));
      body.append(
        el("p.note", null, this.t("meanNote", { tips: this.world.tips.join(", ") })),
        ...this.deskNotes(d),
        field.row,
        line,
        action(
          this.t("publish"),
          () => {
            const value = field.read();
            this.publish(
              d,
              { en: `Fair share ${value}`, es: `Reparto justo ${value}` },
              { type: "mean", value },
              "mean",
              line,
            );
          },
          ".primary",
        ),
      );
    });
  }

  boxDesk(d) {
    this.openPanel(this.t("boxTitle", { set: this.t(d.set) }), (body) => {
      const line = notice();
      const fields = ["min", "q1", "median", "q3", "max"].map((k) => [
        k,
        numberField(this.t(k), d.answer?.[k] ?? null),
      ]);
      body.append(
        el("p.note", null, this.t("boxNote")),
        ...this.deskNotes(d),
        ...fields.map(([, f]) => f.row),
        line,
        action(
          this.t("publish"),
          () =>
            this.publish(
              d,
              {
                en: `Box plot: ${STRINGS.en[d.set]}`,
                es: `Diagrama de caja: ${STRINGS.es[d.set]}`,
              },
              { type: "boxplot", five: Object.fromEntries(fields.map(([k, f]) => [k, f.read()])) },
              "box-plot",
              line,
            ),
          ".primary",
        ),
      );
    });
  }

  compareDesk(d) {
    let pick = d.answer?.pick ?? null;
    this.openPanel(this.t("compareTitle"), (body) => {
      const line = notice();
      if (d.hint) this.support("hint");
      const sets = ["north", "south"].map((set) => ({
        set,
        five: this.world.desks.find((x) => x.set === set).answer,
        field: numberField(
          this.t("iqrOf", { set: this.t(set) }),
          d.answer ? d.answer.iqr[set] : null,
        ),
      }));
      body.append(
        el("p.note", null, this.t("compareNote")),
        d.hint ? el("p.note", null, this.t(d.hint.key, d.hint.vars)) : null,
        // The student's own five numbers for each district.
        ...sets.map((s) =>
          el(
            "p.muted",
            null,
            this.t("yourFive", {
              set: this.t(s.set),
              list: [s.five.min, s.five.q1, s.five.median, s.five.q3, s.five.max].join(", "),
            }),
          ),
        ),
        ...sets.map((s) => s.field.row),
        chips(
          sets.map((s) => ({ label: this.t(s.set), value: s.set })),
          (o) => o.value === pick,
          (o) => {
            pick = o.value;
          },
        ),
        line,
        action(
          this.t("publish"),
          () =>
            this.publish(
              d,
              {
                en: `Front page: ${STRINGS.en[pick]}`,
                es: `Primera plana: ${STRINGS.es[pick]}`,
              },
              { type: "compare", iqr: { north: sets[0].field.read(), south: sets[1].field.read() }, pick },
              "compare-spread",
              line,
            ),
          ".primary",
        ),
      );
    });
  }

  onEvent(e) {
    switch (e.type) {
      case "ask":
        this.audio.sfx("pickup");
        break;
      case "allData":
        this.audio.sfx("checkpoint");
        this.toast(
          this.t("objDesk", {
            desk: this.deskName(
              this.world.desks.find((d) => !d.done && d.kind !== "start") ||
                this.world.desks.at(-1),
            ),
          }),
        );
        break;
      case "trail":
        this.audio.sfx(e.n > 1 ? "discover" : "open");
        if (e.n === 1) this.say("ori", this.t("questionOne"), "curious");
        break;
      case "refuse":
        this.say("ori", this.t(e.key), "thinking");
        break;
      case "outcome":
        if (e.ok && e.mechanic === "choose-measure" && !this.asked.outlier)
          this.later(3, () => this.askOnce("outlier"));
        if (e.ok && e.mechanic === "compare-spread" && !this.asked.spread)
          this.later(3, () => this.askOnce("spread"));
        break;
    }
  }

  askOnce(kind) {
    if (this.asked[kind] || this.mode !== "play") return;
    this.asked[kind] = true;
    const o = {
      outlier: {
        prompt: this.t("explainOutlier"),
        frames: [this.t("frameO1"), this.t("frameO2")],
        mechanic: "choose-measure",
      },
      spread: {
        prompt: this.t("explainSpread"),
        frames: [this.t("frameS1"), this.t("frameS2")],
        mechanic: "compare-spread",
      },
    }[kind];
    this.explain(o);
  }
}

define("ewl-data-chase", DataChase);
export { DataChase, LEVELS };
