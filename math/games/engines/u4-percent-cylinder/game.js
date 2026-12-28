// Percent Rocket — Unit 4: Percent (6.AT.4; lessons 4-1 to 4-5).
//
// One verb, three questions. The student chooses a number, launches, and the rocket flies exactly
// as far as that number is worth: the height of the sky is 100%. Convert: a station "3/5 of the
// way up" hides in cloud and the power is set as a percent. Part: a tank of N liters flies to
// 100%, load p% of it. Whole: P liters flies p% of the way, load what reaches 100%. A miss shows
// where the fuel really went, which is the double number line read backwards.
//
// The folder, gameId and saved progress keep their original "percent cylinder" names.

import { EduWonderEngine, define } from "../core/engine.js";
import { SpringBank } from "../core/spring.js";
import { playStage } from "../core/stage3d.js";
import { createArena } from "./arena.js";
import { arrange, tuckOffer } from "./layout.js";
import {
  CAP_MAX,
  CAP_MIN,
  formText,
  fractionText,
  judgeCalibrate,
  judgePart,
  judgeWhole,
  makeRound,
  modeForRound,
  percentText,
  thouText,
} from "./math.js";
import { drawSky } from "./render.js";
import { STRINGS } from "./strings.js";

export const FLIGHT = 1.7; // seconds
export const CEILING = 1.2; // the rocket stays on screen however much fuel is loaded
const STEPS = [
  ["m10", -10],
  ["m1", -1],
  ["md", -0.1],
  ["pd", 0.1],
  ["p1", 1],
  ["p10", 10],
];

class PercentRocket extends EduWonderEngine {
  static meta = {
    gameId: "u4-percent-cylinder",
    unit: 4,
    lessons: ["4-1", "4-2", "4-3", "4-4", "4-5"],
    checkId: "lock",
  };

  static strings = STRINGS;

  static play3d = playStage(createArena, { fov: 30 });

  initWorld() {
    this.springs = new SpringBank(1); // the rocket's little bounce when the number changes
    this.flight = new Float64Array(4); // height, from, to, seconds in the air
    this.phase = 0; // 0 on the pad, 1 flying, 2 arrived
    this.mode = "calibrate";
    this.q = null;
    this.amount = 0;
    this.lastTry = -1;
    this.flown = 0; // how far the last launch's number is worth, uncapped
    this.revealed = false;
    this.docked = false;
    this.queued = null;
    this.stKey = "stIdle";
    this.labels = { pct: Array.from({ length: 11 }, (_, i) => `${i * 10}%`) };
    // The chord and the groan belong to the arrival, not to the button press.
    for (const name of ["success", "strain"]) {
      const sound = this.synth[name].bind(this.synth);
      this.synth[name] = () => {
        if (this.phase === 1) this.queued = sound;
        else sound();
      };
    }
  }

  get calm() {
    return this.play ? this.play.stage.calm : this.reducedMotion;
  }

  buildControls() {
    this.dial = this.slider({
      id: "amount",
      label: "amountCal",
      min: 0,
      max: 1000,
      value: 0,
      format: (v) =>
        this.mode === "calibrate"
          ? this.t("pctV", { n: v / 10 })
          : this.t("litersV", { n: v }),
      onInput: () => this.changed(),
    });
    this.dial.wrap.classList.add("dial");
    const name = this.dial.wrap.querySelector("label span");
    this.steps = document.createElement("div");
    this.steps.className = "steps";
    this.dial.input.before(this.steps);
    const buttons = STEPS.map(([id, by]) => [
      id,
      this.button({ id, label: id, parent: this.steps, onPress: () => this.step(by) }),
    ]);
    this.lockBtn = this.button({ id: "lock", label: "lock", primary: true, onPress: () => this.check() });
    this.binders.push(() => {
      name.textContent = this.t(this.mode === "calibrate" ? "amountCal" : "amountFuel");
      for (const [id, button] of buttons) button.setAttribute("aria-label", this.t(`${id}Name`));
    });
    arrange(this);
  }

  val() {
    return Number(this.dial.input.value);
  }

  step(by) {
    if (this.solved) return;
    const { input } = this.dial;
    const unit = this.mode === "calibrate" ? 10 : 1;
    const next = this.val() + Math.round(by * unit);
    this.dial.set(Math.min(Number(input.max), Math.max(Number(input.min), next)));
    this.synth.tick();
    this.changed();
  }

  /** A new number sends the rocket back to the pad and keeps a marker where it got to. */
  changed() {
    if (this.solved) {
      this.dial.set(this.amount);
      return;
    }
    this.amount = this.val();
    if (this.phase !== 0) this.toPad();
    if (!this.calm) this.springs.impulse(0, 2.2);
    this.sync(false);
  }

  toPad() {
    this.lastTry = this.flown;
    this.flight[0] = 0;
    this.phase = 0;
    this.queued = null;
    this.stKey = "stIdle";
    this.shadowRoot.querySelector(".shell").classList.remove("launching");
    this.play?.emit("pad");
  }

  layout() {
    const fine = this.mode === "calibrate" && Boolean(this.q?.thou);
    this.controls.get("md").hidden = !fine;
    this.controls.get("pd").hidden = !fine;
    this.steps.classList.toggle("fine", fine);
  }

  onTier() {
    this.renderMission();
  }

  newRound(level, next) {
    tuckOffer(this);
    this.mode = modeForRound(this.roundIndex);
    const q = makeRound(this.mode, level, next);
    this.q = q;
    this.flight.fill(0);
    this.phase = 0;
    this.lastTry = -1;
    this.revealed = this.mode !== "calibrate";
    this.docked = false;
    this.queued = null;
    this.stKey = "stIdle";
    this.springs.snap(0, 0);
    this.shadowRoot.querySelector(".shell").classList.remove("launching");
    if (q.mode === "calibrate") this.dial.setRange(0, 1000, q.thou ? 1 : 10);
    else if (q.mode === "part") this.dial.setRange(0, q.N, 1);
    else this.dial.setRange(CAP_MIN, CAP_MAX, 1);
    this.dial.set(q.mode === "whole" ? CAP_MIN : 0);
    this.amount = this.val();
    this.layout();
  }

  /** How high the station floats, as a share of the sky. */
  stationAt() {
    const { q } = this;
    if (q.mode === "calibrate") return q.T / 1000;
    return q.mode === "part" ? q.p / 100 : 1;
  }

  /** How high a setting flies, as a share of the sky. */
  reachOf(v) {
    const { q } = this;
    if (q.mode === "calibrate") return v / 1000;
    return v / (q.mode === "part" ? q.N : q.C);
  }

  judge(v) {
    const { q } = this;
    const at = percentText(Math.round(this.reachOf(v) * 1000));
    const miss = (key, misconception, vars) => ({ ok: false, key, misconception, vars });
    if (q.mode === "calibrate") {
      const r = judgeCalibrate(q, v);
      const vars = { at, target: formText(q.T, q.form) };
      if (r === "ok") {
        const forms = `${fractionText(q.T)} = ${thouText(q.T)} = ${percentText(q.T)}`;
        return { ok: true, key: "solvedCal", vars: { forms } };
      }
      if (r === "shift") return miss("shiftLow", "percent-place-value", vars);
      if (r === "numTenths")
        return miss(v > q.T ? "numHigh" : "numLow", "numerator-as-tenths", vars);
      return miss(r === "high" ? "calHigh" : "calLow", "decimal-place-value", vars);
    }
    if (q.mode === "part") {
      const r = judgePart(q, v);
      const high = v * 100 > q.exact100;
      const vars = { p: q.p, N: q.N, v, at };
      const estimate = q.variant === "estimate";
      if (r === "ok") return { ok: true, key: estimate ? "solvedEst" : "solvedPart", vars };
      if (estimate) return miss(high ? "estHigh" : "estLow", "estimate-percent", vars);
      if (r === "pctAsUnits") return miss(high ? "pctHigh" : "pctLow", "percent-as-amount", vars);
      if (r === "complement") return miss(high ? "compHigh" : "compLow", "percent-complement", vars);
      return miss(high ? "partHigh" : "partLow", "percent-of-number", vars);
    }
    const r = judgeWhole(q, v);
    const vars = { p: q.p, P: q.P, C: v, v, at };
    if (r === "ok") return { ok: true, key: "solvedWhole", vars };
    if (r === "times") return miss("timesLow", "multiplied-not-divided", vars);
    if (r === "partAsWhole") return miss("partWholeLow", "part-as-whole", vars);
    return miss(v * q.p > 100 * q.P ? "wholeHigh" : "wholeLow", "whole-from-part", vars);
  }

  // Grading is immediate; the flight is the replay the student watches.
  evaluate() {
    const v = this.val();
    const result = this.judge(v);
    const reach = this.reachOf(v);
    this.docked = result.ok;
    this.flown = reach;
    this.stKey = result.ok ? "stOk" : reach > this.stationAt() ? "stHigh" : "stLow";
    this.launch(result.ok ? this.stationAt() : Math.min(CEILING, reach));
    return result;
  }

  launch(to) {
    const f = this.flight;
    f[0] = 0;
    f[1] = 0;
    f[2] = to;
    f[3] = 0;
    this.phase = 1;
    this.queued = null;
    const shell = this.shadowRoot.querySelector(".shell");
    shell.classList.remove("launching");
    this.synth.impact(0.9);
    this.play?.emit("launch", to);
    if (this.calm) {
      this.arrive();
      return;
    }
    void shell.offsetWidth; // restart the delayed reveal of the feedback
    shell.classList.add("launching");
  }

  arrive() {
    this.flight[0] = this.flight[2];
    this.phase = 2;
    // A hidden station appears only when reached: a miss must not turn into reading the ruler.
    this.revealed = this.docked || this.mode !== "calibrate";
    this.lastTry = -1;
    const sound = this.queued;
    this.queued = null;
    sound?.();
    this.play?.emit("arrive", this.docked);
    this.sync(false);
  }

  updatePhysics(dt) {
    this.springs.step(dt);
    if (this.phase !== 1) return;
    const f = this.flight;
    f[3] = this.calm ? FLIGHT : f[3] + dt;
    const u = f[3] >= FLIGHT ? 1 : f[3] / FLIGHT;
    // Push off hard, brake into the stop.
    const eased = u < 0.5 ? 4 * u * u * u : 1 - ((2 - 2 * u) * (2 - 2 * u) * (2 - 2 * u)) / 2;
    f[0] = f[1] + (f[2] - f[1]) * eased;
    if (u === 1) this.arrive();
  }

  updateCampaign() {
    super.updateCampaign();
    const value = this.t("stationProgress", { level: this.level, done: this.solvedAtLevel });
    this.$("campaign-label").textContent = value;
    const track = this.$("campaign-track");
    track.setAttribute("aria-label", value);
    track.setAttribute("aria-valuetext", value);
  }

  onSolved() {
    const active = this.shadowRoot.activeElement;
    if (active === this.lockBtn) this.nextButton.focus({ preventScroll: true });
  }

  renderScene(ctx) {
    drawSky(ctx, this);
  }

  // ---------- words (built on state change, never per frame) ----------
  refreshLabels() {
    const { q } = this;
    if (!q) return;
    const L = this.labels;
    const litersTag = (n) => this.t("litersTag", { n });
    const liters = q.mode !== "calibrate";
    L.zero = liters ? this.t("zeroL") : "";
    L.top = "";
    L.mark = "";
    L.markAt = 0;
    const landed = this.docked && this.phase === 2; // the answer appears with the rocket
    if (q.mode === "part") {
      L.top = litersTag(q.N);
      L.mark = landed ? litersTag(this.amount) : this.t("unknownL");
      L.markAt = q.p / 100;
      L.station = this.t("stationTag", { p: q.p });
    } else if (q.mode === "whole") {
      L.top = landed ? litersTag(q.C) : this.t("unknownL");
      L.mark = litersTag(q.P);
      L.markAt = q.p / 100;
      L.station = this.t("stationTag", { p: 100 });
    } else {
      L.station = this.revealed ? percentText(q.T) : "";
    }
    L.cloud = this.revealed ? "" : this.t("cloudTag", { target: formText(q.T, q.form) });
    const at = (f) => percentText(Math.round(f * 1000));
    L.you = this.phase === 2 ? this.t("youTag", { at: at(this.reachOf(this.amount)) }) : "";
    L.last = this.phase === 0 && this.lastTry >= 0 ? this.t("lastTag", { at: at(this.lastTry) }) : "";
    if (this.nextButton) this.nextButton.textContent = this.t("nextTrip");
    this.lockBtn.hidden = this.solved;
  }

  describe() {
    const { q } = this;
    if (!q) return "";
    const state = this.t(this.stKey);
    const v = this.val();
    if (q.mode === "calibrate")
      return this.t("descCal", { target: formText(q.T, q.form), v: v / 10, state });
    if (q.mode === "part") return this.t("descPart", { N: q.N, p: q.p, v, state });
    return this.t("descWhole", { P: q.P, p: q.p, v, state });
  }

  mission() {
    const { q } = this;
    if (q.mode === "calibrate") return this.t("missionCal", { target: formText(q.T, q.form) });
    if (q.mode === "part")
      return this.t(q.variant === "estimate" ? "missionEst" : "missionPart", { p: q.p, N: q.N });
    return this.t("missionWhole", { P: q.P, p: q.p });
  }

  /** Hands-on support adds one thinking step under the mission, never the answer. */
  renderMission() {
    super.renderMission();
    const { q } = this;
    if (!q || this.tier < 2) return;
    const key = { calibrate: "hintCal", part: "hintPart", whole: "hintWhole" }[q.mode];
    const hint = document.createElement("p");
    hint.className = "hint";
    hint.textContent = this.t(key, { target: q.mode === "calibrate" ? formText(q.T, q.form) : "" });
    this.$("mission").append(hint);
  }

  testPlan() {
    const { q } = this;
    const cal = q.mode === "calibrate";
    const answer = cal ? q.T : q.mode === "part" ? Math.round(q.exact100 / 100) : q.C;
    let rest = answer - (q.mode === "whole" ? CAP_MIN : 0); // "Home" parks at the minimum
    const ten = cal ? 100 : 10;
    const plan = [{ control: "amount", key: "Home" }];
    plan.push({ control: "p10", key: "Enter", times: Math.floor(rest / ten) });
    rest %= ten;
    plan.push({ control: "p1", key: "Enter", times: cal ? Math.floor(rest / 10) : rest });
    if (cal && q.thou) plan.push({ control: "pd", key: "Enter", times: rest % 10 });
    plan.push({ control: "lock", key: "Enter" });
    return plan;
  }
}

define("ew-percent-cylinder", PercentRocket);
