// THE OPPOSITE OF FALLING — a flying-trapeze game about the number line (7-1 to 7-4).
//
// Pull the bar to a number and let go: a swing always carries you to its opposite.
// Someone has to be standing there. The student sets every place, length and order;
// the ring then plays it out exactly as the numbers say.

import { define, UniverseGame } from "../../runtime/shell.js";
import { IN, STEP } from "../../runtime/sim.js";
import { setView } from "../../runtime/chrome.js";
import { Desk } from "./desk.js";
import { Dock, DOCKCSS } from "./dock.js";
import { barAt, CAUGHT, fit, geo, TOP } from "./geo.js";
import { hintKeys } from "./hints.js";
import { CATALOG, createWorld } from "./levels.js";
import { neg, num, show, showTurns } from "./math.js";
import { Stage } from "./render.js";
import { lampOn, ROLL, rules, swung } from "./rules.js";
import { goes, remember, renewal, shown } from "./seen.js";
import { HELLO, STRINGS } from "./strings.js";

const FOX = `<circle cx="24" cy="24" r="23" fill="#0f5f60"/><path d="M9 20 8 5l12 8zM39 20 40 5l-12 8z" fill="#c9572f"/><path d="M12 14l-1-5 5 4zM36 14l1-5-5 4z" fill="#4a2217"/><path d="M6 24Q10 10 24 10t18 14L24 42z" fill="#dd6c3e"/><path d="M6 24q9 1 13 5l5 8 5-8q4-4 13-5L24 43z" fill="#fbeed3"/><circle cx="17" cy="23" r="2.8" fill="#12222b"/><circle cx="31" cy="23" r="2.8" fill="#12222b"/><circle cx="16.2" cy="22" r=".9" fill="#fff"/><circle cx="30.2" cy="22" r=".9" fill="#fff"/><ellipse cx="24" cy="38.5" rx="3.2" ry="2.4" fill="#12222b"/>`;
const BADGER = `<circle cx="24" cy="24" r="23" fill="#a5482a"/><circle cx="12" cy="12" r="5" fill="#17394a"/><circle cx="36" cy="12" r="5" fill="#17394a"/><path d="M7 25Q8 8 24 8t17 17q-3 16-17 17Q10 41 7 25z" fill="#f3ead6"/><path d="M11 13q9 2 10 13-2 7-9 8-6-9-1-21zM37 13q-9 2-10 13 2 7 9 8 6-9 1-21z" fill="#173848"/><circle cx="16.6" cy="25" r="2.4" fill="#fffdf4"/><circle cx="31.4" cy="25" r="2.4" fill="#fffdf4"/><circle cx="17" cy="25.2" r="1.4" fill="#12222b"/><circle cx="31" cy="25.2" r="1.4" fill="#12222b"/><ellipse cx="24" cy="33" rx="4" ry="2.8" fill="#12222b"/><path d="M20 37q4 3 8 0" stroke="#12222b" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;

const MECH = { fly: "stand-opposite", rope: "pay-rope", spot: "stand-between", cue: "order-light" };

class OppositeOfFalling extends UniverseGame {
  static def = {
    id: "opposite-of-falling",
    title: { en: "THE OPPOSITE OF FALLING", es: "LO OPUESTO DE CAER" },
    tagline: {
      en: "Pull the bar, let go, and a swing carries Brasa to the opposite number. Have someone standing there.",
      es: "Tira de la barra, suelta, y el columpio lleva a Brasa al número opuesto. Que haya alguien esperando allí.",
    },
    bed: "circus",
    lessons: ["7-1", "7-2", "7-3", "7-4"],
    uses: {},
    concepts: [],
    levels: CATALOG,
    mechanics: [
      {
        id: "stand-opposite",
        action: "place a bar, a catcher or a hoop on an exact mark, after choosing the equal parts",
        relationship: "a swing from n arrives at the opposite of n",
        stateChange: "each flyer is caught, or meets the net",
        visible: "the arc, the pause at the top, and arms that are there or are not",
        evidence: "accuracy decision; a dropped sign is tagged, own-side places keep their detail",
      },
      {
        id: "pay-rope",
        action: "set how much rope the drum pays out",
        relationship: "the swing reaches every place whose absolute value is no more than the rope",
        stateChange: "bells ring, a lion wakes, lamps change",
        visible: "one length, both sides of 0",
        evidence: "accuracy decision with the length",
      },
      {
        id: "stand-between",
        action: "stand Tejo where order and distance both allow",
        relationship: "order on the line and distance from 0 are different questions",
        stateChange: "the light meets the performers from least to greatest",
        visible: "who is lit first, a rope that is taut or slack, inside or outside the net",
        evidence: "accuracy decision; ranking negatives by digits is tagged",
      },
      {
        id: "order-light",
        action: "write four numbers in the order the light will meet them",
        relationship: "numbers grow from left to right",
        stateChange: "the band plays for whoever was written",
        visible: "a tune that fits, or the frog's tune for the stork",
        evidence: "accuracy decision; magnitude and digit order are tagged",
      },
    ],
  };

  static strings = STRINGS;

  constructor() {
    super();
    this.rules = rules;
    this.stage = new Stage();
    this.desk = new Desk();
    this.actKey = "";
    this.hints = 0;
    this.helped = "";
    this.ftBase = 0;
    this.drag = null;
    this.look = {};
    const css = new CSSStyleSheet();
    css.replaceSync(DOCKCSS);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, css];
    this.shadowRoot.querySelector("svg.fWren").innerHTML = FOX;
    this.shadowRoot.querySelector("svg.fOri").innerHTML = BADGER;
    this.dock = new Dock(this);
    this.listen();
  }

  /** The rules name the troupe by key; a line of text says the name itself. */
  t(key, vars) {
    const who = vars?.who && this.strings[this.lang][vars.who];
    return super.t(key, who ? { ...vars, who } : vars);
  }

  /* ---------- worlds ---------- */
  /** The numbers a level was written with come once; after any "Let go" there, new ones. */
  createWorld(index, seed) {
    const id = CATALOG[index].id;
    const played = this.evidence.events.filter((e) => e.level === id && e.strand !== "completion").length;
    return createWorld(index, seed, played + goes(this.save, id), [0, 1, 2].flatMap((i) => shown(this.save, id, i)));
  }
  /** An act that was let go once answers nothing again, by whatever way the student comes back to it. */
  freshen(back) {
    const go = renewal(this.save, this.level.id, this.world, back, this.timeline.nodes.length);
    if (!go) return;
    this.timeline.mark("travel", { en: STRINGS.en.again, es: STRINGS.es.again }, go);
    this.timeline.resolve({ ok: true, key: "" });
  }
  get act() {
    return this.world.acts[this.world.i];
  }
  place() {
    const v = this.view;
    const act = this.mode === "title" || !this.subject ? { range: 8 } : this.world.run?.kind === "finale" ? this.world.acts[0] : this.act;
    fit(v.W, v.H, act.range, v.mode === "stack", !!act.chalk);
  }
  bounds() {
    this.place();
    return { x: -geo.W / 2, y: -geo.floor, w: geo.W, h: geo.H };
  }
  relayout() {
    super.relayout();
    this.grow();
    if (!this.subject || !this.stage) return;
    const b = this.bounds();
    this.camera.setBounds(b.x, b.y, b.w, b.h);
    this.dock?.where();
  }
  /** On a tall phone the ring takes the room the captions leave over. */
  grow() {
    const v = this.view;
    const more = Math.min(90, v.strip + v.pads - 208);
    if (v.mode !== "stack" || !v.strip || more < 12) return;
    this.view = { ...v, H: Math.round(v.H + more / v.scale), h: v.h + more, strip: v.strip - more };
    const { W, H, h, strip } = this.view;
    setView(W, H);
    this.camera.resize(W, H);
    const css = this.$("frame").style;
    css.setProperty("--sh", `${h}px`);
    css.setProperty("--strip", `${strip}px`);
    this.canvas.height = Math.round(H * this.camera.px);
    this.ctx.setTransform(this.camera.px, 0, 0, this.camera.px, 0, 0);
    this.measureCover();
  }
  /** What the student is moving; the arrow keys change it. */
  focus() {
    const d = this.desk;
    const x = d?.act && d.sel ? num(d.at[d.sel]) * geo.u : d?.rope ? num(d.rope) : 0;
    return { x: Math.round(x * 1000) / 1000, y: -geo.floor + geo.H / 2, face: 0 };
  }
  aim() {
    const run = this.world.run;
    if (this.mode === "done") {
      // The card takes one side: whoever took the last bow keeps the other.
      const who = run?.res.flyers.length ? run.res.flyers.at(-1).who : "tejo";
      return { x: this.stage.fly[who].p.x, y: -geo.floor + geo.H * 0.56, face: 0 };
    }
    const live = run && this.mode === "play" && this.view.mode === "stack" && !this.reduced && this.world.phase === "run" && run.kind !== "spot";
    // On a phone the picture closes in and rides the swing, then opens at the top.
    const ft = live ? this.flightTime() : 0;
    const near = live && run.res.flyers.length === 1 && ft > 0.2 && ft < TOP + 0.1;
    this.camera.targetZoom = near ? 1.22 : 1;
    const p = near ? this.stage.fly[run.res.flyers[0].who].p : null;
    return p ? { x: p.x, y: p.y - 10, face: 0 } : { x: 0, y: -geo.floor + geo.H * 0.56, face: 0 };
  }
  titleShot(_w, wide) {
    this.camera.setBounds(-2000, -2000, 4000, 4000);
    return wide ? { x: 0, y: -geo.floor + 270, zoom: 1, fx: 0.245, fy: 0.5 } : { x: 0, y: -geo.floor + geo.H / 2, zoom: 1, fx: 0.5, fy: this.view.H > 660 ? 0.25 : 0.44 };
  }

  onLevelStart() {
    this.actKey = "";
    this.stage.seats = this.seats();
    const b = this.bounds();
    this.camera.setBounds(b.x, b.y, b.w, b.h);
    this.camera.zoom = this.camera.targetZoom = 1;
    this.freshen(true);
    this.setAct();
    this.snapCamera();
  }
  onRewind() {
    this.freshen(true);
    this.setAct();
    this.snapCamera();
  }

  /** Lay out the act the world is on. */
  setAct(quiet) {
    const w = this.world;
    const act = this.act;
    const floor = geo.floor;
    const b = this.bounds();
    this.camera.setBounds(b.x, b.y, b.w, b.h);
    // The floor moves up for a magnifier: the picture goes with it at once.
    if (floor !== geo.floor) this.snapCamera();
    this.desk.load(act, w.swings > 0);
    this.hints = 0;
    this.helped = "";
    this.drag = null;
    this.dock.build(act);
    this.dock.show(w.phase === "set");
    this.refreshHud();
    if (!quiet) this.say("wren", this.t(w.swings ? "helloAgain" : HELLO[act.key]));
  }
  seats() {
    const done = this.save.completed.length;
    return Math.min(28, 7 + done * 1.5 + (this.world.i || 0) * 2);
  }

  /* ---------- words ---------- */
  objective(w) {
    const n = show;
    if (w.run?.kind === "finale") return this.t("goal-finale");
    const act = w.acts[w.i];
    const [a, b] = act.flyers || [];
    const v = {};
    if (act.flyers) {
      if (a.start) v.a = n(a.start);
      if (a.turns) v.e = showTurns(a.start, a.turns);
      if (b?.start) v.b = n(b.start);
      if (a.call === "bar") v.t = n({ ...neg(a.start), as: a.start.as });
      if (act.reach) Object.assign(v, { n: n(neg(act.reach)), m: n(act.reach) });
      if (act.limit) v.r = n(act.limit);
    } else if (act.target) v.a = n(act.target);
    else if (act.ring) Object.assign(v, { a: n(act.ring[0]), b: n(act.ring[1]), c: n(act.spare) });
    else if (act.lamps) Object.assign(v, { a: n(act.lamps[act.goal[0]]), b: n(act.lamps[act.goal[1]]) });
    else if (act.inside || act.outside) v.r = n(act.inside || act.outside);
    return this.t(`goal-${act.key}`, v);
  }
  /** Tonight's sign: everything that is called, and nothing that is asked. */
  cards(w) {
    const act = w.acts[w.i];
    if (w.run?.kind === "finale") return w.acts[0].cast.map((c) => ({ who: c.who, v: c.at }));
    if (act.type === "fly") {
      const out = act.flyers.filter((f) => f.start && f.call !== "bar").map((f) => ({ who: f.who, v: f.turns ? { ...f.start, turns: f.turns, used: swung(w.run) } : f.start }));
      if (act.key === "pull") out.push({ who: "tejo", v: neg(act.flyers[0].start) });
      if (act.reach) out.push({ icon: "hoops", v: neg(act.reach) }, { icon: "hoops", v: act.reach });
      if (act.limit) out.push({ icon: "limit", v: act.limit });
      return out;
    }
    if (act.target) return [{ who: "brasa", v: act.target }];
    if (act.ring) return [...act.ring.map((v) => ({ icon: "bell", v })), { icon: act.what, v: act.spare }];
    if (act.lamps) return act.lamps.map((v, i) => ({ icon: "lamp", v, want: act.goal.includes(i), on: lampOn(w, i) }));
    const out = act.cast.map((c) => ({ who: c.who, v: c.at }));
    if (act.inside) out.push({ icon: "rope", sign: "<", v: act.inside });
    if (act.outside) out.push({ icon: "net", v: act.outside });
    return out;
  }
  describe(w) {
    const act = w.acts[w.i];
    if (w.phase !== "set") return `${this.t("dScene", { n: w.i + 1, total: 3 })} ${this.t("dRun")}`;
    const name = (c) => (c.who ? this.t(c.who) : c.icon === "lamp" ? `${this.t("lamp")} (${this.t(c.on ? "lampOn" : "lampOff")}${c.want ? `, ${this.t("lampWant")}` : ""})` : c.icon === "rope" ? this.t("ropeLabel") : c.icon === "limit" ? "" : this.t(c.icon));
    const cards = this.cards(w).filter((c) => name(c)).map((c) => this.t("cardIs", { who: name(c), v: showTurns(c.v, c.v.turns || 0) }));
    for (const q of act.traps || []) cards.push(this.t("cardIs", { who: this.t("trapdoor"), v: show(q) }));
    return [this.t("dScene", { n: w.i + 1, total: 3 }), this.objective(w), `${cards.join("; ")}.`, this.t("dRange", { n: act.range })].join(" ");
  }
  progress(w) {
    return [w.i + (w.phase === "over" ? 1 : 0), 3];
  }
  pieceName(s) {
    if (s.role === "bar") return this.t("pBar", { who: this.t(s.who) });
    if (s.role === "hoop") return this.t("pHoop");
    if (s.role === "stand") return this.t("pTejo");
    return this.act.flyers.length > 1 ? this.t("pCatFor", { who: this.t(s.who) }) : this.t("pCat");
  }

  /* ---------- the student's hands ---------- */
  get setting() {
    return this.mode === "play" && this.world.phase === "set";
  }
  select(id) {
    this.desk.sel = id;
  }
  moved(did) {
    if (did) this.audio.sfx("creak", 0.35);
    this.dock.sync();
  }
  nudge(d) {
    if (!this.setting || !this.desk.sel) return;
    this.moved(this.desk.nudge(this.desk.sel, d));
  }
  chalk(n, typed) {
    if (!this.setting) return;
    if (this.desk.setChalk(n)) this.audio.sfx("tick");
    if (!typed) this.shadowRoot.activeElement === this.dock.chalk && this.dock.chalk.blur();
    this.dock.sync();
  }
  pay(d) {
    if (!this.setting) return;
    this.audio.sfx(this.desk.stepRope(d) ? "tick" : "lock");
    this.dock.sync();
  }
  /** Keys for the piece in hand. Returns true when the key was used. */
  pieceKey(e) {
    if (!this.setting || e.altKey || e.ctrlKey || e.metaKey) return false;
    const { desk } = this;
    const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.code];
    if (d) {
      if (desk.act.type === "rope") this.pay(d);
      else this.nudge(d);
    } else if (e.code === "Home" && desk.sel) this.moved(desk.put(desk.sel, { n: 0, d: 1 }));
    else if ((e.code === "Space" || e.code === "Enter") && !e.repeat) this.letGo();
    else return false;
    e.preventDefault();
    return true;
  }

  listen() {
    const c = this.canvas;
    c.style.touchAction = "none";
    c.addEventListener("keydown", (e) => this.pieceKey(e));
    const at = (e) => {
      const r = c.getBoundingClientRect();
      const s = this.camera.scale;
      return { x: ((e.clientX - r.left) / r.width) * this.view.W / s + this.camera.x, y: ((e.clientY - r.top) / r.height) * this.view.H / s + this.camera.y };
    };
    c.addEventListener("pointerdown", (e) => {
      if (this.mode !== "play") return;
      if (this.world.phase === "run") {
        this.input.press(IN.ACT); // tuck, or go on once it is over
        return;
      }
      const p = at(e);
      const { desk } = this;
      if (!desk.slots.length) return;
      const b = geo.strip;
      const strip = !!b && p.x > b.x && p.x < b.x + b.w && p.y > b.y - 4 && p.y < b.y + b.h + 4;
      if (!strip && p.y > 60) return;
      if (strip) this.drag = { strip, x: p.x };
      else {
        const id = this.pick(p);
        if (!id) return;
        desk.sel = id;
        // A piece picked up by its side keeps that distance; a tap on the bare floor calls it over.
        const off = desk.x(id) * geo.u - p.x;
        this.drag = { strip, off: Math.abs(off) < 46 ? off : 0 };
      }
      c.setPointerCapture?.(e.pointerId);
      this.haul(p);
    });
    c.addEventListener("pointermove", (e) => {
      if (this.drag && this.setting) this.haul(at(e));
    });
    const drop = () => {
      this.input.lift(IN.ACT);
      this.drag = null;
    };
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) c.addEventListener(n, drop);
  }
  /** The piece under a finger: bodies first, then whichever is nearest along the line. */
  pick(p) {
    const { desk } = this;
    let best = "";
    let least = 1e9;
    for (const s of desk.slots) {
      const x = desk.x(s.id) * geo.u;
      const y = s.role === "bar" ? this.barY(x) + 40 : s.role === "hoop" ? this.stage.hoopY || -90 : -60;
      const dx = Math.abs(p.x - x);
      const dy = Math.abs(p.y - y);
      const q = dx * 1.6 + dy * 0.7 - (s.id === desk.sel ? 24 : 0);
      if (q < least) {
        least = q;
        best = s.id;
      }
    }
    return best;
  }
  /** Stage units per whole number: the browser driver aims its mouse with this. */
  lineUnit() {
    return geo.u;
  }
  barY(x) {
    return barAt({ x: 0, y: 0, a: 0 }, x / geo.u).y;
  }
  haul(p) {
    const { desk, drag } = this;
    if (drag.strip) {
      drag.x = p.x;
      const b = geo.strip;
      this.moved(desk.drag(desk.sel, this.stage.strip.c + (p.x - b.x - b.w / 2) / this.stage.strip.k));
    } else this.moved(desk.drag(desk.sel, (p.x + drag.off) / geo.u));
  }
  /** Held near the end of the magnifier, the line runs on under the finger. */
  runOn(dt) {
    const d = this.drag;
    if (!d?.strip) return;
    const b = geo.strip;
    const k = (d.x - b.x - b.w / 2) / (b.w / 2);
    if (Math.abs(k) < 0.74) return;
    const S = this.stage.strip;
    const lim = this.act.range + 0.5;
    S.c = Math.max(-lim, Math.min(lim, S.c + Math.sign(k) * (Math.abs(k) - 0.74) * S.span * 2.6 * dt));
    this.haul({ x: d.x, y: 0 });
  }

  letGo() {
    if (!this.setting) return;
    const { desk } = this;
    const act = this.act;
    const need = desk.missing();
    if (need) {
      const s = desk.slots.find((x) => x.id === need);
      this.audio.sfx("lock");
      this.say("ori", s ? this.t("placeFirst", { what: this.pieceName(s) }) : this.t(need === "cue" ? "cueBad" : "ropeBad"));
      if (s) desk.sel = s.id;
      else this.dock.inputs.find((i) => need === "rope" || !i.value || i.classList.contains("bad"))?.focus({ preventScroll: true });
      return;
    }
    this.drag = null;
    const set = desk.setting();
    const goal = { en: "", es: "" };
    for (const lang of ["en", "es"]) {
      const was = this.lang;
      this.lang = lang;
      goal[lang] = this.objective(this.world).split(/[.?] /)[0].replace(/[.?]$/, "");
      this.lang = was;
    }
    // Written down before anything can be seen, so that leaving in mid-air changes nothing.
    remember(this.save, this.level.id, this.world.i, act);
    this.persist();
    this.canvas.focus({ preventScroll: true });
    this.dock.show(false);
    this.caption && (this.caption.until = 0);
    this.stage.burst = -1;
    this.decide("go", goal, { type: "go", set }, { mechanic: MECH[act.type], support: this.helped || undefined, detail: { set } });
  }

  giveHint() {
    if (!this.setting) return;
    const keys = hintKeys(this.act);
    const k = Math.min(this.hints, 1);
    this.hints++;
    this.helped = k ? "hint-step" : "hint-method";
    this.support(this.helped);
    this.say("ori", this.t(keys[k]));
    const b = this.dock.hint;
    const next = this.t(this.hints === 1 ? "hintMore" : "hint");
    b.textContent = next;
    b.setAttribute("aria-label", next);
  }

  /* ---------- what the ring does ---------- */
  flightTime() {
    const run = this.world.run;
    if (!run) return -1;
    const t = (run.t + (this.mode === "play" ? Math.min(1, this.acc / STEP) : 0)) / 60;
    return this.act.type === "rope" && run.kind !== "finale" && !run.res.back ? t - ROLL : t;
  }
  onEvent(e) {
    const a = this.audio;
    switch (e.type) {
      case "roll":
        a.sfx("machine-run", 0.4);
        break;
      case "pull":
        a.sfx("creak", 1);
        break;
      case "drop":
        a.sfx("whoosh", 0.6);
        break;
      case "zero":
        a.sfx("whoosh", 1);
        a.sfx("paper", 0.5);
        break;
      case "top":
        // The band holds its breath with everybody else.
        a.duckFor(0.04, 0.75);
        a.sfx("creak", 0.25);
        break;
      case "burst":
        a.sfx("paper", 1);
        a.sfx("pickup", 1);
        break;
      case "catch":
        a.sfx("heavy", 0.7);
        a.sfx("land", 0.7);
        this.camera.push(0.03);
        break;
      case "net":
        a.sfx("land", 0.9);
        a.sfx("creak", 1);
        break;
      case "touch":
        this.touch(e.i);
        break;
      case "clunk":
        a.sfx("lock", 1);
        a.sfx("machine-stop", 0.6);
        break;
      case "spot":
        a.sfx("power", 0.8);
        a.duckFor(0.3, 3);
        break;
      case "lit":
        a.sfx(e.band === e.who ? "pickup" : "open", 1);
        this.$("polite").textContent = `${this.t("sNow")} ${this.t(e.who)}.${this.act.type === "cue" && e.band ? ` ${this.t("sBand")} ${this.t(e.band)}.` : ""}`;
        break;
      case "finale":
        a.sfx("discover", 1);
        this.say("wren", this.t("byeFinale"));
        break;
      case "ready":
        this.freshen();
        this.setAct(e.missed);
        if (e.missed) this.say("ori", this.t("again"));
        if (e.finale) {
          this.dock.show(false);
          this.say("wren", this.t("helloFinale"));
        }
        break;
    }
  }
  touch(i) {
    const act = this.act;
    const a = this.audio;
    if (act.lamps) a.sfx("power", 0.7);
    else if (i < 2) a.sfx("metal", 1);
    else if (act.what === "lion") a.sfx("talk", 1);
    else a.sfx("glass", 1);
  }

  /* ---------- drawing ---------- */
  drawBackdrop(ctx) {
    this.place();
    if (this.camera.scale === 1 && this.mode !== "title") {
      const x = -geo.W / 2 - this.camera.x;
      const y = -geo.floor - this.camera.y;
      if (Math.abs(x) + Math.abs(y) > 0.5) {
        ctx.fillStyle = "#07222b";
        ctx.fillRect(0, 0, geo.W, geo.H);
      }
      this.stage.backdrop(ctx, x, y);
      // Beside the final card the view slides over: the tent goes on there.
      if (x < -0.5) this.stage.backdrop(ctx, x + geo.W, y);
    } else {
      ctx.fillStyle = "#07222b";
      ctx.fillRect(0, 0, geo.W, geo.H);
    }
  }
  backdrop(ctx, world) {
    // The tent is painted for the real height of the stage: no enlarging.
    this.drawBackdrop(ctx, this.camera, world, this.show.t);
  }
  draw(ctx, w, t) {
    const o = this.look;
    const title = this.mode === "title";
    const dt = Math.min(0.05, Math.max(0, t - (this.lastT || 0)));
    this.lastT = t;
    if (this.camera.scale !== 1 || title) {
      ctx.save();
      ctx.translate(-geo.W / 2, -geo.floor);
      this.stage.backdrop(ctx);
      if (title && geo.W > 700) {
        ctx.translate(geo.W, 0);
        this.stage.backdrop(ctx);
      }
      ctx.restore();
    }
    this.dock.fly(this.mode === "play" && w.phase === "run" ? (w.run.judged ? "skipOn" : w.run.kind === "spot" ? "" : "tuck") : "");
    const phase = `${w.i}|${w.swings}|${JSON.stringify(w.acts[w.i])}`;
    if (this.mode === "replay" && w.phase === "set" && phase !== this.actKey) this.desk.load(this.act, w.swings > 0);
    this.actKey = phase;
    if (!title) {
      this.dock.show(this.setting || (this.mode !== "play" && this.mode !== "done" && this.mode !== "replay" && w.phase === "set"));
      this.runOn(dt);
      this.desk.step(dt, this.reduced);
    } else this.dock.show(false);
    o.lang = this.lang;
    o.calm = this.reduced;
    o.plain = this.lowfx || this.plain;
    o.title = title;
    o.seats = title ? 20 : this.seats();
    if (this.mode === "done") this.doneT = (this.doneT || 0) + dt;
    else this.doneT = 0;
    o.ft = w.run ? (w.run.t + (this.mode === "play" ? Math.min(1, this.acc / STEP) : 0)) / 60 + this.doneT : -1;
    if (title) return this.titleScene(ctx, t, o);
    if (this.desk.act !== this.act && w.phase === "set" && this.mode !== "replay") this.setAct(true);
    this.stage.draw(ctx, w, this.desk, t, o);
    if (this.mode === "done") return;
    if (w.phase === "set" && this.desk.sel) {
      this.stage.cursor(ctx, this.desk.x(this.desk.sel) * geo.u, this.reduced ? 0 : t);
      this.stage.magnify(ctx, this.desk, dt, !!this.drag?.strip);
      this.dock.follow();
    }
    // On a phone the close-up stays in its place while the act runs.
    else if (w.phase === "run" && this.view.mode === "stack" && this.desk.act === this.act && w.run.kind !== "finale") this.stage.magnify(ctx, this.desk, dt, false);
    if (this.camera.scale < 1.1 || this.view.mode === "wide") this.stage.sign(ctx, this.cards(w), this.view.mode);
  }
  /** The title is the whole idea with no words: a swing, a pause, two arms. */
  titleScene(ctx, t, o) {
    const loop = 6.4;
    const k = Math.floor(t / loop);
    const v = k % 2 ? 3 : -3;
    const f = { who: "brasa", start: { n: v, d: 1 }, cat: { n: -v, d: 1 }, caught: 1, back: 0 };
    TITLE.run.res.flyers[0] = f;
    TITLE.run.judged = 0;
    o.ft = o.calm ? CAUGHT + 0.6 : t % loop;
    this.stage.draw(ctx, TITLE, this.desk, t, o);
  }
}
const TITLE = {
  level: 1, i: 0, lit: [], swings: 0,
  acts: [{ type: "fly", key: "title", range: 8, dark: 0, chalk: 0, flyers: [{ who: "brasa", start: { n: -5, d: 1 }, call: "cat" }] }],
  run: { kind: "title", t: 0, tuck: 0, judged: 0, set: { chalk: 1 }, res: { ok: true, flyers: [null], touched: [] } },
};

define("ewl-opposite-of-falling", OppositeOfFalling);
