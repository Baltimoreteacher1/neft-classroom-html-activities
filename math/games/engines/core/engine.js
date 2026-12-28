// EduWonder engine core: the base Web Component every unit engine extends.
//
// What the base owns, so each unit file only builds its machine:
//  - a deterministic 60 Hz fixed-step loop with render interpolation, paused
//    when the tab is hidden or the stage is off screen;
//  - zero allocation per frame: the loop is one pre-bound method, and every
//    string a frame draws is built on state change (refreshLabels), not per frame;
//  - the shadow-DOM shell: canvas apparatus + a control deck of NATIVE controls
//    (range, button, radio). Native controls are what give real Tab / Shift+Tab /
//    Arrow / Space / Enter behaviour and real screen-reader names and values;
//  - live regions (polite for readings, assertive for solves and strain);
//  - English / Spanish toggle that re-binds every string without resetting state;
//  - CRA tiers 0-2, with guided support selected by default and every tier
//    available from the first round;
//  - round flow, progress and receipts in IndexedDB;
//  - test hooks on window.__ewEngines for the keyboard, FPS and GC audits.
//
// Subclass contract (see any unit's game.js):
//   static meta = { gameId, unit, lessons: string[], title: {en, es} }
//   static strings = { en: {...}, es: {...} }
//   initWorld()            allocate every buffer, spring and pool once
//   buildControls(deck)    add native controls with this.slider / this.button
//   newRound(level, next)  set up a round from the seeded rng `next`
//   evaluate()             -> { ok, key, misconception?, vars? }
//   updatePhysics(dt)      fixed-step simulation, no allocation
//   renderScene(ctx, a)    draw the apparatus, no allocation
//   refreshLabels()        rebuild the strings render uses (state/lang change)
//   describe()             one sentence for the canvas label + polite region
//   testPlan()             [{ control, key, times? }] that solves this round
// Optional: static play3d = playStage(createView) turns the play field 3D (see stage3d.js).
// renderScene() is then the fallback drawn only when WebGL is not available.

import { haptic, Synth } from "./audio.js";
import { attachEngineScene } from "./scene3d.js";
import { roundRect, staticLayer } from "./draw.js";
import { rng } from "./math.js";
import { CHROME, shellStyle } from "./shell.js";
import { addReceipt, loadProgress, saveProgress, storeStatus } from "./store.js";

export const W = 960;
export const H = 540;
const STEP = 1 / 60;
const MAX_FRAME = 0.25;
const LEVELS = 4;
const SOLVES_PER_LEVEL = 3;
const CLOCK_LAST = 0;
const CLOCK_ACC = 1;
const CLOCK_ALPHA = 2;
const CLOCK_NOW = 3;

/**
 * Advance the fixed-step clock to clock[CLOCK_NOW] (ms). Returns how many 1/60 s
 * steps to run and leaves interpolation in clock[CLOCK_ALPHA]. Pure typed-array
 * math, and no double crosses the call (an optimized caller would re-box it).
 * @param {Float64Array} clock
 */
function advance(clock) {
  const now = clock[CLOCK_NOW];
  let dt = (now - clock[CLOCK_LAST]) / 1000;
  if (dt > MAX_FRAME) dt = MAX_FRAME;
  if (dt < 0) dt = 0;
  clock[CLOCK_LAST] = now;
  let acc = clock[CLOCK_ACC] + dt;
  let steps = 0;
  while (acc >= STEP) {
    acc -= STEP;
    steps++;
  }
  clock[CLOCK_ACC] = acc;
  clock[CLOCK_ALPHA] = acc / STEP;
  return steps;
}

// Warm advance() into optimized code before the first frame: interpreted code
// boxes every intermediate double, optimized code keeps them in registers.
{
  const scratch = new Float64Array(4);
  for (let i = 0; i < 40000; i++) {
    scratch[CLOCK_NOW] += 16.6667;
    advance(scratch);
  }
}

/** @param {string} s @param {Record<string, any>} [vars] */
function fill(s, vars) {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] === undefined ? `{${k}}` : String(vars[k])));
}

export class EduWonderEngine extends HTMLElement {
  constructor() {
    super();
    const ctor = /** @type {any} */ (this.constructor);
    this.meta = ctor.meta;
    this.strings = ctor.strings;
    // A unit string may not reuse a shell key (except its own title): it would
    // silently replace the shell's text, as "level" once did in the header.
    for (const key of Object.keys(CHROME.en)) {
      if (key !== "title" && this.strings?.en && key in this.strings.en)
        console.error(`${ctor.meta?.gameId}: string key "${key}" collides with the engine shell`);
    }
    this.lang = new URLSearchParams(location.search).get("lang") === "es" ? "es" : "en";
    this.synth = new Synth();
    this.tier = 1;
    this.maxTier = 2;
    this.level = 1;
    this.solvedAtLevel = 0;
    this.totalSolved = 0;
    this.cores = 0;
    this.roundIndex = 0;
    this.misses = 0;
    this.solved = false;
    this.roundStart = 0;
    this.streak = 0;
    this.shield = false;
    this.misconceptions = [];
    this.tiersUsed = 0;
    this.seed = Number(new URLSearchParams(location.search).get("seed")) || Date.now() % 1e9;
    this.random = rng(this.seed);
    this.running = false;
    this.visible = true;
    this.onScreen = true;
    this.clock = new Float64Array(4);
    this.frameCount = 0;
    this.reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.frame = this.frame.bind(this);
    /** @type {Map<string, HTMLElement>} */
    this.controls = new Map();
    /** @type {Array<() => void>} */
    this.binders = [];

    const root = this.attachShadow({ mode: "open" });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(shellStyle(W));
    root.adoptedStyleSheets = [sheet];
    root.innerHTML = `
      <div class="shell" data-game="${this.meta.gameId}">
        <div class="bar">
          <h1 id="title"></h1>
          <div class="meta"><span id="round"></span><span id="level"></span><span id="cores"></span><span id="streak" class="streak-pill" hidden></span></div>
          <div class="bar-end">
            <div class="tools">
              <fieldset id="tiers"><legend id="tierLegend"></legend></fieldset>
              <button id="sound" type="button" aria-pressed="true"></button>
              <button id="lang" type="button" lang=""></button>
            </div>
            <div class="game-3d" id="game3d"></div>
          </div>
          <div class="campaign">
            <p id="campaign-label" class="campaign-label"></p>
            <div id="campaign-track" class="campaign-track" role="progressbar" aria-valuemin="0" aria-valuemax="${LEVELS * SOLVES_PER_LEVEL}" aria-valuenow="0"></div>
            <p id="checkpoint" class="checkpoint" role="status" aria-live="polite" hidden></p>
          </div>
        </div>
        <div class="stage"><canvas id="stage" width="${W}" height="${H}" role="img"></canvas></div>
        <div class="mission" id="mission"></div>
        <div class="feedback" id="feedback"></div>
        <section class="deck" id="deck" aria-labelledby="deckLabel"><h2 class="sr" id="deckLabel"></h2></section>
        <p class="note" id="note"></p>
        <div class="sr" aria-live="polite" id="polite"></div>
        <div class="sr" aria-live="assertive" id="assertive"></div>
      </div>`;
    this.$ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (root.getElementById(id));
    this.canvas = /** @type {HTMLCanvasElement} */ (this.$("stage"));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    // Under a 3D play field this canvas is the transparent focus and keyboard surface.
    this.ctx = /** @type {CanvasRenderingContext2D} */ (
      this.canvas.getContext("2d", { alpha: Boolean(ctor.play3d) })
    );
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---------- strings ----------
  /** @param {string} key @param {Record<string, any>} [vars] */
  t(key, vars) {
    const table = this.strings[this.lang];
    const s = table && key in table ? table[key] : CHROME[this.lang][key];
    if (s === undefined)
      throw new Error(`${this.meta.gameId}: missing string "${key}" (${this.lang})`);
    return fill(s, vars);
  }

  /** Bind an element's text to a key; re-run on language change. */
  bindText(el, key, vars) {
    const apply = () => {
      el.textContent = this.t(key, typeof vars === "function" ? vars() : vars);
    };
    apply();
    this.binders.push(apply);
  }

  // ---------- controls (native, keyboard + AT by construction) ----------
  /**
   * @param {{id: string, label: string, min: number, max: number, step?: number, value: number,
   *   format?: (v: number) => string, onInput: (v: number) => void}} o
   */
  slider(o) {
    const wrap = document.createElement("div");
    wrap.className = "ctl";
    const label = document.createElement("label");
    label.htmlFor = o.id;
    const name = document.createElement("span");
    const out = document.createElement("output");
    out.htmlFor = o.id;
    label.append(name, out);
    const input = document.createElement("input");
    input.type = "range";
    input.id = o.id;
    input.min = String(o.min);
    input.max = String(o.max);
    input.step = String(o.step ?? 1);
    input.value = String(o.value);
    const format = o.format || ((v) => String(v));
    const show = () => {
      const v = Number(input.value);
      const text = format(v);
      out.textContent = text;
      input.setAttribute("aria-valuetext", text);
    };
    input.addEventListener("input", () => {
      this.synth.unlock();
      this.synth.tick();
      show();
      o.onInput(Number(input.value));
    });
    this.bindText(name, o.label);
    this.binders.push(show);
    show();
    wrap.append(label, input);
    this.$("deck").append(wrap);
    this.controls.set(o.id, input);
    /** Set the value from code (new round) without counting as a move. */
    return {
      input,
      wrap,
      set: (v) => {
        input.value = String(v);
        show();
      },
      setRange: (min, max, step) => {
        input.min = String(min);
        input.max = String(max);
        if (step !== undefined) input.step = String(step);
        show();
      },
      show,
    };
  }

  /** @param {{id: string, label: string, primary?: boolean, onPress: () => void, parent?: HTMLElement}} o */
  button(o) {
    const b = document.createElement("button");
    b.type = "button";
    b.id = o.id;
    if (o.primary) b.className = "primary";
    b.addEventListener("click", () => {
      this.synth.unlock();
      o.onPress();
    });
    this.bindText(b, o.label);
    (o.parent || this.actionRow()).append(b);
    this.controls.set(o.id, b);
    return b;
  }

  actionRow() {
    if (!this.actions) {
      this.actions = document.createElement("div");
      this.actions.className = "actions";
      this.$("deck").append(this.actions);
    }
    return this.actions;
  }

  // ---------- announcements ----------
  say(text) {
    const el = this.$("polite");
    el.textContent = "";
    el.textContent = text;
  }

  shout(text) {
    const el = this.$("assertive");
    el.textContent = "";
    el.textContent = text;
  }

  setFeedback(text, ok = false) {
    const el = this.$("feedback");
    el.textContent = text;
    el.classList.toggle("ok", ok);
  }

  /** Re-describe the scene: canvas label + labels + polite reading. Event-time only. */
  sync(announce = true) {
    this.refreshLabels();
    const d = this.describe();
    this.canvas.setAttribute("aria-label", d);
    if (announce) this.say(d);
  }

  // ---------- lifecycle ----------
  async connectedCallback() {
    if (this.started) return;
    this.started = true;
    this.buildChrome();
    this.initWorld();
    this.buildControls(this.$("deck"));
    this.attachScene();
    this.nextButton = this.button({ id: "next", label: "next", onPress: () => this.startRound() });
    this.nextButton.hidden = true;
    const saved = await loadProgress(this.meta.gameId);
    if (saved) {
      this.level = Math.min(LEVELS, Math.max(1, saved.level | 0 || 1));
      const savedSolvedAtLevel = Math.max(0, saved.solvedAtLevel | 0);
      this.solvedAtLevel = this.level === LEVELS
        ? savedSolvedAtLevel % SOLVES_PER_LEVEL
        : Math.min(SOLVES_PER_LEVEL - 1, savedSolvedAtLevel);
      this.totalSolved = saved.totalSolved | 0;
      this.cores = saved.cores | 0;
    }
    this.$("note").textContent = this.t(storeStatus.persistent ? "saved" : "notSaved");
    this.startRound(false);
    document.addEventListener("visibilitychange", () => {
      this.visible = !document.hidden;
      this.resume();
    });
    new IntersectionObserver((entries) => {
      this.onScreen = entries[entries.length - 1].isIntersecting;
      this.resume();
    }).observe(this.canvas);
    this.addEventListener("pointerdown", () => this.synth.unlock(), { passive: true });
    this.addEventListener("keydown", () => this.synth.unlock());
    window.__ewEngines = window.__ewEngines || [];
    window.__ewEngines.push(this);
    this.resume();
  }


  disconnectedCallback() {
    this.running = false;
    this.scene3d?.dispose();
    this.play?.dispose();
  }

  /** A 3D play field when the game has one; otherwise the small themed model in the header. */
  attachScene() {
    this.play = /** @type {any} */ (this.constructor).play3d?.(this) ?? null;
    this.$("game3d").hidden = Boolean(this.play);
    if (this.play) return;
    this.scene3d = attachEngineScene(this.$("game3d"), this.meta.gameId, this.reducedMotion);
    this.scene3d.setLabel?.(`${this.t("title")}. ${this.t("inspectScene")}`);
  }

  buildChrome() {
    this.bindText(this.$("title"), "title");
    this.bindText(this.$("round"), "round", () => ({ n: this.roundIndex }));
    this.bindText(this.$("level"), "level", () => ({ n: this.level }));
    this.bindText(this.$("cores"), "cores", () => ({ n: this.cores }));
    this.binders.push(() => {
      const st = this.$("streak");
      const sh = this.shield ? " 🛡️" : "";
      if (st) {
        st.hidden = this.streak < 1 && !this.shield;
        st.textContent =
          (this.streak >= 3
            ? this.t("fever", { n: this.streak })
            : this.streak > 0
              ? this.t("streak", { n: this.streak })
              : "") + sh;
      }
      this.shadowRoot.querySelector(".shell")?.classList.toggle("fever", this.streak >= 3);
    });
    this.campaignPips = Array.from({ length: LEVELS * SOLVES_PER_LEVEL }, () => {
      const pip = document.createElement("i");
      pip.setAttribute("aria-hidden", "true");
      this.$("campaign-track").append(pip);
      return pip;
    });
    this.bindText(this.$("tierLegend"), "tierGroup");
    this.bindText(this.$("deckLabel"), "controls");
    const tiers = this.$("tiers");
    this.tierInputs = [0, 1, 2].map((n) => {
      const lab = document.createElement("label");
      lab.className = "tier";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "tier";
      input.value = String(n);
      input.checked = n === this.tier;
      input.disabled = n > this.maxTier;
      const span = document.createElement("span");
      lab.append(input, span);
      tiers.append(lab);
      this.binders.push(() => {
        span.textContent = this.t(`tier${n}`);
        lab.title = input.disabled ? this.t("tierLocked") : "";
      });
      input.addEventListener("change", () => {
        if (!input.checked) return;
        this.setTier(n);
      });
      return input;
    });
    const sound = this.$("sound");
    sound.addEventListener("click", () => {
      this.synth.unlock();
      this.synth.setMuted(!this.synth.muted);
      sound.setAttribute("aria-pressed", String(!this.synth.muted));
      sound.textContent = this.t(this.synth.muted ? "soundOff" : "soundOn");
    });
    this.binders.push(() => {
      sound.textContent = this.t(this.synth.muted ? "soundOff" : "soundOn");
    });
    const lang = this.$("lang");
    lang.addEventListener("click", () => this.setLanguage(this.lang === "en" ? "es" : "en"));
    this.binders.push(() => {
      lang.textContent = this.t("lang");
      lang.setAttribute("lang", this.lang === "en" ? "es" : "en");
      lang.setAttribute("aria-label", this.t("langName"));
    });
  }

  setLanguage(lang) {
    this.lang = lang;
    document.documentElement.lang = lang;
    this.onLanguage?.();
    this.scene3d?.setLabel?.(`${this.t("title")}. ${this.t("inspectScene")}`);
    for (const b of this.binders) b();
    this.$("note").textContent = this.t(storeStatus.persistent ? "saved" : "notSaved");
    this.renderMission();
    this.updateCampaign();
    this.sync(false);
    this.play?.emit("lang", lang);
  }

  setTier(n) {
    if (n > this.maxTier) return;
    this.tier = /** @type {0|1|2} */ (n);
    this.tiersUsed = Math.max(this.tiersUsed, n);
    this.tierInputs[n].checked = true;
    this.onTier(n);
    this.sync(false);
    this.play?.emit("tier", n);
    this.say(this.t("tierNow", { name: this.t(`tier${n}`) }));
  }

  /** Called when the tier changes; subclasses show or hide scaffolds. */
  onTier(_n) {}

  unlockTier(n) {
    if (n <= this.maxTier) return;
    this.maxTier = n;
    for (let i = 0; i <= n; i++) this.tierInputs[i].disabled = false;
    for (const b of this.binders) b();
    this.say(this.t(n === 1 ? "tierOpened" : "tier2Opened"));
  }

  startRound(announce = true) {
    this.roundIndex++;
    this.misses = 0;
    this.solved = false;
    this.misconceptions = [];
    this.tiersUsed = this.tier;
    this.roundStart = performance.now();
    this.nextButton.hidden = true;
    this.setFeedback("");
    // Give students more time in the simpler task bands. Campaign levels still
    // advance every checkpoint, while challenge numbers step up more gradually.
    this.newRound(Math.max(1, this.level - 1), this.random);
    for (const b of this.binders) b();
    this.renderMission();
    this.updateCampaign();
    this.$("checkpoint").hidden = true;
    this.sync(false);
    this.play?.emit("round");
    if (announce) this.shout(this.missionText());
  }

  missionText() {
    return this.$("mission").textContent || "";
  }

  /** Subclasses write the round's prompt into the mission panel. */
  renderMission() {
    const el = this.$("mission");
    el.textContent = "";
    const p = document.createElement("p");
    p.textContent = this.mission();
    el.append(p);
  }

  /** @returns {string} the round's prompt in the current language */
  mission() {
    return "";
  }

  /** Run the subclass check, then the shared reward / strain flow. */
  check() {
    if (this.solved) return;
    const r = this.evaluate();
    if (r.ok) {
      const levelCleared = this.solvedAtLevel + 1 >= SOLVES_PER_LEVEL;
      const wasFinalLevel = this.level === LEVELS;
      this.solved = true;
      if (this.misses === 0) this.streak++;
      if ((this.streak === 3 || levelCleared) && !this.shield) this.shield = true;
      // Support and retries never reduce a student's reward for finishing.
      const stars = 3 + (this.streak >= 3 ? 1 : 0) + (levelCleared ? 2 : 0);
      this.cores += stars;
      this.totalSolved++;
      this.solvedAtLevel++;
      if (levelCleared) {
        this.solvedAtLevel = 0;
        if (this.level < LEVELS) this.level++;
        // Level 4 stays replayable; each three-machine circuit earns a fresh
        // milestone instead of silently continuing an unbounded counter.
      }
      this.synth.success();
      haptic([30, 40, 60]);
      this.scene3d?.celebrate();
      const text = `${this.t(r.key, r.vars)} ${this.t("solvedAt", { stars })}`;
      this.setFeedback(text, true);
      let announcement = text;
      if (levelCleared) {
        const milestone = wasFinalLevel
          ? this.t("masteryCheckpoint")
          : this.t("checkpoint", { level: this.level });
        this.showCheckpoint(milestone);
        announcement += ` ${milestone}`;
      }
      this.shout(announcement);
      this.updateCampaign();
      this.nextButton.hidden = false;
      this.onSolved();
      this.play?.emit("solved", r);
      this.persist(true);
    } else {
      this.misses++;
      let shieldNote = "";
      if (this.shield && this.streak > 0) {
        this.shield = false;
        shieldNote = this.t("shieldSaved");
      } else {
        this.streak = 0;
      }
      if (r.misconception && !this.misconceptions.includes(r.misconception))
        this.misconceptions.push(r.misconception);
      this.synth.strain();
      haptic([15]);
      this.scene3d?.stumble();
      const text = this.t(r.key, r.vars) + shieldNote;
      this.setFeedback(text);
      this.shout(text);
      this.onMiss(r);
      this.play?.emit("miss", r);
      if (this.misses >= 1) this.unlockTier(1);
      if (this.misses >= 2) this.unlockTier(2);
    }
    for (const b of this.binders) b();
    this.sync(false);
  }

  /** Reflect solved machines in the current three-step level objective. */
  updateCampaign() {
    const label = this.$("campaign-label");
    const track = this.$("campaign-track");
    if (!label || !track) return;
    const value = this.t("levelProgress", { level: this.level, done: this.solvedAtLevel });
    const completed = (this.level - 1) * SOLVES_PER_LEVEL + this.solvedAtLevel;
    label.textContent = value;
    track.setAttribute("aria-valuenow", String(completed));
    track.setAttribute("aria-label", value);
    track.setAttribute("aria-valuetext", value);
    this.campaignPips.forEach((pip, i) => {
      pip.dataset.complete = String(i < completed);
      if (i === completed && !this.solved) pip.setAttribute("aria-current", "step");
      else pip.removeAttribute("aria-current");
    });
  }

  /** Keep checkpoint praise visible until the learner advances to the next machine. */
  showCheckpoint(text) {
    const node = this.$("checkpoint");
    node.hidden = false;
    node.textContent = text;
    node.classList.remove("pop");
    if (!this.reducedMotion) {
      void node.offsetWidth;
      node.classList.add("pop");
    }
  }

  onSolved() {}
  /** @param {any} _r */
  onMiss(_r) {}

  persist(resolved) {
    const m = this.meta;
    saveProgress({
      gameId: m.gameId,
      level: this.level,
      solvedAtLevel: this.solvedAtLevel,
      totalSolved: this.totalSolved,
      cores: this.cores,
      updated: Date.now(),
    });
    addReceipt({
      gameId: m.gameId,
      unitNumber: m.unit,
      timestamp: Date.now(),
      elapsedMs: Math.round(performance.now() - this.roundStart),
      craTierUsed: this.tiersUsed,
      misconceptionsEncountered: this.misconceptions.slice(),
      resolvedSuccessfully: resolved,
    });
  }

  // ---------- loop ----------
  resume() {
    const want = this.visible && this.onScreen;
    if (want && !this.running) {
      this.running = true;
      this.clock[CLOCK_LAST] = performance.now();
      this.clock[CLOCK_ACC] = 0;
      requestAnimationFrame(this.frame);
    } else if (!want) {
      this.running = false;
    }
  }

  /**
   * One display frame. All double arithmetic lives in advance(), which is
   * JIT-warmed at module load; this method only moves integers, so it allocates
   * nothing even while V8 is still interpreting it.
   * @param {number} now
   */
  frame(now) {
    if (!this.running) return;
    this.clock[CLOCK_NOW] = now;
    const steps = advance(this.clock);
    for (let i = 0; i < steps; i++) this.updatePhysics(STEP);
    this.paint();
    this.frameCount++;
    requestAnimationFrame(this.frame);
  }

  /** Audit hook: run n fixed steps + renders synchronously. */
  stepFrames(n) {
    for (let i = 0; i < n; i++) {
      this.updatePhysics(STEP);
      this.paint();
    }
  }

  /** The 3D field draws on its own clock and only needs to hear that state moved. */
  paint() {
    if (this.play) this.play.sync();
    else this.renderScene(this.ctx);
  }

  // ---------- drawing helpers shared by every apparatus (no allocation) ----------
  /** Rounded rectangle path (integer-snapped; see draw.js). */
  roundRect(ctx, x, y, w, h, r) {
    roundRect(ctx, x, y, w, h, r);
  }

  /** Clear the stage to the backdrop: a pre-rendered engineering grid. */
  backdrop(ctx) {
    if (!this.backdropLayer) {
      this.backdropLayer = staticLayer(W, H, (g) => {
        g.fillStyle = "#070d1a";
        g.fillRect(0, 0, W, H);
        g.strokeStyle = "rgba(90,120,170,0.08)";
        g.lineWidth = 1;
        g.beginPath();
        for (let x = 0; x <= W; x += 40) {
          g.moveTo(x + 0.5, 0);
          g.lineTo(x + 0.5, H);
        }
        for (let y = 0; y <= H; y += 40) {
          g.moveTo(0, y + 0.5);
          g.lineTo(W, y + 0.5);
        }
        g.stroke();
      });
    }
    ctx.drawImage(this.backdropLayer, 0, 0, W, H);
  }

  // ---------- abstract ----------
  initWorld() {}
  /** @param {HTMLElement} _deck */
  buildControls(_deck) {}
  /** @param {number} _level @param {() => number} _next */
  newRound(_level, _next) {}
  /** @returns {{ok: boolean, key: string, misconception?: string, vars?: Record<string, any>}} */
  evaluate() {
    return { ok: false, key: "title" };
  }
  /** @param {number} _dt */
  updatePhysics(_dt) {}
  /** Interpolation 0..1 between fixed steps is this.clock[2]. @param {CanvasRenderingContext2D} _ctx */
  renderScene(_ctx) {}
  refreshLabels() {}
  describe() {
    return "";
  }
  /** @returns {Array<{control: string, key: string, times?: number}>} */
  testPlan() {
    return [];
  }
}

/** Register a custom element once. */
export function define(tag, ctor) {
  if (!customElements.get(tag)) customElements.define(tag, ctor);
}
