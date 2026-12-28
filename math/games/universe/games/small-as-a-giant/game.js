// SMALL AS A GIANT — a size-changing adventure about percents (4-1 to 4-5).
//
// Tuck, a felt house spirit, wraps a tape-measure tail around a thing and
// becomes p% of its height. One law, three jobs: find the percent, keep track
// of a whole that moves (the mirror), and find the whole (the beanstalk). The
// student types every number; the house answers by being too low, too high or
// just right. Everything on screen is drawn at one true scale.

import { el } from "../../runtime/chrome.js";
import { action } from "../../runtime/controls.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { HouseCamera } from "./camera.js";
import { CATALOG } from "./catalog.js";
import { drawHouse } from "./house.js";
import { hintLines, mouseNote, tagText } from "./hints.js";
import { createWorld, LEVELS, openTo, TOP, U } from "./levels.js";
import { cmp, num, parseEntry, parsePart, show, stepFor } from "./math.js";
import { clearPuffs, draw, overlay, puff } from "./render.js";
import { bigness, boAt, centerCm, currentRoom, feetCm, fresh, goalGate, plankAt, roomAt, rules, tall } from "./rules.js";
import { STRINGS } from "./strings.js";

const FACE = `<circle cx="24" cy="24" r="23" fill="#0f5f60"/><path d="M7 25Q9 5 27 4q12 3 15 20z" fill="#1f8f8c"/><circle cx="29" cy="5.5" r="3.6" fill="#f2b84b"/><ellipse cx="25" cy="29" rx="16" ry="14.5" fill="#e08a5e"/><path d="M8 25q17-7 34 0l-.6 4.4Q25 22.6 8.6 29.4z" fill="#f4ecd8"/><circle cx="20" cy="31" r="2.7" fill="#14233c"/><circle cx="32" cy="31" r="2.7" fill="#14233c"/><circle cx="21" cy="30" r=".9" fill="#fff"/><circle cx="33" cy="30" r=".9" fill="#fff"/><path d="M23 36.4q3.4 3 6.6 0" stroke="#14233c" stroke-width="1.7" fill="none" stroke-linecap="round"/><circle cx="15.6" cy="35" r="2.4" fill="#d9734e" opacity=".7"/><circle cx="36" cy="35" r="2.4" fill="#d9734e" opacity=".7"/>`;

/** 44px keys for a phone: no on-screen keyboard to cover the scene. */
const PADCSS = `.sizepad{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}.sizepad button{padding:4px 0;font-size:19px;min-width:0}
.type{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.type input{font:inherit;font-weight:700;font-size:26px;width:5.2em;min-height:50px;text-align:center;color:#ffe9b8;background:#061b27;border:2px solid #c9932f;border-radius:12px;padding:2px 8px}
.type .box{display:inline-flex;align-items:center;gap:8px}.type b{font-size:22px;color:var(--gold)}.type.pen input{font-size:18px;min-height:44px;width:4.6em;border-style:dashed;border-color:#7a93a0;color:var(--cream)}.type.pen{font-size:15px;color:var(--cream)}
.type input:focus-visible{outline:3px solid var(--focus);outline-offset:2px}.law{margin:0;font-size:18px;font-weight:700}.panel .note.bad{color:#ffb08f;font-weight:700}
.note.mouse{background:#f4ecd8;color:#2a1a12;border-radius:4px 14px 4px 14px;padding:8px 12px;transform:rotate(-.6deg)}
.frame[data-view=wide] .prompt{bottom:11.4%}
.hintbox{margin:0;border-left:4px solid var(--teal);padding:4px 10px;background:#0b2636}`;

const MECH = { thing: "borrow-percent", mirror: "mirror-percent", pot: "grow-whole", part: "set-part" };

/** Half the width of a thing, in centimeters. */
const SIDE = {
  thimble: 0.38, mug: 0.36, bottle: 0.21, jug: 0.25, matchbox: 0.3, teapot: 0.46,
  ladder: 0.18, broom: 0.15, candle: 0.24, boot: 0.4, clock: 0.4,
};
const reachOf = (t) => (t.cm ? SIDE[t.kind] * num(t.cm) : t.kind === "mirror" ? 14 : 8);

class SmallAsAGiant extends UniverseGame {
  static def = {
    id: "small-as-a-giant",
    title: { en: "SMALL AS A GIANT", es: "PEQUEÑO COMO UN GIGANTE" },
    tagline: {
      en: "Tuck becomes a percent of whatever Tuck's tail wraps around. Find the right size for every arch in a sleeping giant's house.",
      es: "Tuck se convierte en un porcentaje de lo que envuelve con la cola. Halla el tamaño justo para cada arco en la casa de un gigante dormido.",
    },
    bed: "giant",
    lessons: ["4-1", "4-2", "4-3", "4-4", "4-5"],
    uses: {},
    concepts: [],
    levels: CATALOG,
    mechanics: [
      {
        id: "borrow-percent",
        action: "wrap the tail around a thing and type a percent of its height",
        relationship: "new height = percent of the thing's height; the thing is 100%",
        stateChange: "Tuck's height, weight, speed and jump all change",
        visible: "Tuck rings the bell, hits the arch, or stands short of it by the true gap",
        evidence: "accuracy decision with the typed percent; tags for scale and additive slips",
      },
      {
        id: "mirror-percent",
        action: "type a percent of Tuck's own height at the mirror",
        relationship: "the whole is Tuck's present height, not the last thing borrowed",
        stateChange: "Tuck is rescaled from the present size",
        visible: "Tuck's own body carries the 100 bands, then meets the arch",
        evidence: "accuracy decision; the old-whole slip is named by Tuck",
      },
      {
        id: "grow-whole",
        action: "type the height of the beanstalk whose fixed percent Tuck will be",
        relationship: "whole = part divided by percent",
        stateChange: "the beanstalk grows to the typed height and Tuck becomes its percent",
        visible: "the stalk stands beside the arch, too short, too tall or right",
        evidence: "accuracy decision with the typed whole",
      },
      {
        id: "match-form",
        action: "read Bo's fraction, decimal or percent and type the same part in another form",
        relationship: "a/b = decimal = percent out of 100, each of the same whole",
        stateChange: "Tuck's height changes; the plank rests on both caps",
        visible: "the plank lies level and keeps its lamp, or tips by the true difference",
        evidence: "accuracy decision with the typed form; tags for scale and place-value slips",
      },
      {
        id: "set-part",
        action: "set the door bar to the height Tuck is about to be",
        relationship: "part = percent of the whole, both given",
        stateChange: "the bar slides to the typed height, then Tuck becomes the true part",
        visible: "the bar meets the cap, stops Tuck, floats out of reach or goes through the roof",
        evidence: "accuracy decision with the typed part; tags for scale and additive slips",
      },
    ],
  };

  static strings = STRINGS;

  constructor() {
    super();
    this.camera = new HouseCamera(this.view.W, this.view.H);
    this.rules = rules;
    this.tags = [];
    this.tagKey = -1;
    this.lastT = 0;
    this.mood = "calm";
    this.moodUntil = 0;
    this.tried = {};
    this.told = {};
    this.look = { reduced: false, lowfx: false, mood: "calm", subject: null, stack: false, font: "", h: 40, cx: 0, room: null };
    const css = new CSSStyleSheet();
    css.replaceSync(PADCSS);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, css];
    const face = this.shadowRoot.querySelector("svg.fWren");
    if (face) face.innerHTML = FACE;
    // The finger that opened a console by holding the Use button lifts on top of it, and
    // the browser clicks whatever is there. Nothing in a console answers until a new touch.
    this.armed = true;
    const panel = this.shadowRoot.getElementById("panel");
    const arm = () => (this.armed = true);
    panel.addEventListener("pointerdown", arm, true);
    panel.addEventListener("keydown", arm, true);
    panel.addEventListener(
      "click",
      (e) => {
        if (this.armed || !e.detail) return;
        e.preventDefault();
        e.stopPropagation();
      },
      true,
    );
    this.applySettings();
  }

  applySettings() {
    super.applySettings();
    this.fx.scale = 0; // the shell's sparks are in px; dust here is in centimeters
    this.tagKey = -1;
  }

  /** Saving is silent here: a toast would sit on top of the numbers. */
  toast(text) {
    if (text !== this.t("checkpointHit")) super.toast(text);
  }

  // ---------- world ----------
  createWorld(index, seed) {
    return createWorld(index, seed);
  }
  bounds(w) {
    return { x: 0, y: -this.view.H, w: w.w * U, h: this.view.H };
  }
  focus(w) {
    return { x: w.p.x + w.p.w / 2, y: w.p.y, face: w.p.face };
  }
  aim() {
    const c = this.camera;
    c.stack = this.view.mode === "stack";
    c.subject = this.look?.subject || null;
    if (c.point && (c.subject || this.world.morph || this.show.t > c.point.until || Math.abs(centerCm(this.world) - c.point.from) > Math.max(6, tall(this.world) * 0.5)))
      c.point = null;
    c.aim(this.world, this.show.t);
    if (this.mode === "done" && !c.stack) c.want.cx += (this.view.W * 0.2) / c.want.z;
    return this.focus(this.world);
  }
  titleShot(w, wide) {
    const h = tall(w);
    return wide
      ? { x: centerCm(w), y: 0, zoom: (this.view.H * 0.44) / h, fx: 0.24, fy: 0.84 }
      : { x: centerCm(w), y: 0, zoom: (this.view.H * 0.36) / h, fx: 0.4, fy: 0.68 };
  }

  onLevelStart(index, resumed) {
    clearPuffs();
    this.tagKey = -1;
    this.look.subject = null;
    this.mood = "cheer";
    this.moodUntil = this.show.t + 2.5;
    // A level played again keeps its ideas and changes its numbers.
    const id = this.level.id;
    const past = this.evidence.events.filter((e) => e.level === id && e.strand !== "supports" && e.strand !== "completion").length;
    if (!resumed && (this.tried[index] || past)) this.shuffle({ all: 1 }, (this.tried[index] || 0) + past);
    this.tried[index] = (this.tried[index] || 0) + 1;
    this.camera.point = null;
    this.layersUp();
    if (resumed) return;
    const hello = () => this.say("wren", this.t(LEVELS[index].hello), "curious");
    if (index) return hello();
    // The first level says how to move: with keys at once, by touch once the buttons have been seen.
    const the = this.t(`the_${this.world.rooms[0].things[0].kind}`);
    const move = () => this.say("wren", this.t(this.coarse.matches ? "useHint" : "helloKeys", { thing: the.replace(/^the /, ""), the }));
    const waiting = () => this.mode === "play" && !this.world.borrow && !this.world.morph;
    const [first, second] = this.coarse.matches ? [hello, move] : [move, hello];
    first();
    this.later(5.4, () => waiting() && second());
    this.later(11, () => waiting() && move());
  }

  shuffle(o, salt) {
    this.timeline.mark("travel", { en: "New numbers", es: "Números nuevos" }, { type: "renumber", salt, ...o });
    this.timeline.resolve({ ok: true, key: "" });
    this.tagKey = -1;
  }

  /** Rewinding to nudge one number up and down again meets a house that has moved its walls. */
  onRewind(node) {
    clearPuffs();
    this.tagKey = -1;
    this.look.subject = this.camera.point = null;
    this.snapCamera();
    const room = node.action?.room;
    if (node.action?.type !== "borrow") return;
    const group = this.world.rooms[room].group;
    let n = 0;
    for (const x of this.timeline.nodes)
      if (x.action?.type === "borrow" && this.world.rooms[x.action.room].group === group && x.outcome && !x.outcome.ok) n++;
    if (n < 2) return;
    this.shuffle({ room }, n);
    this.later(3.2, () => this.say("wren", this.t("newNumbers"), "curious"));
  }

  // ---------- what is in reach ----------
  thingName(t) {
    return this.t(t.kind);
  }
  interactable(w) {
    if (w.morph || w.dive || w.hold || w.climb >= 0 || w.end) return null;
    const x = centerCm(w);
    const feet = feetCm(w);
    const h = tall(w);
    const r = currentRoom(w);
    let best = null;
    let near = 1e9;
    for (let i = 0; i < r.things.length; i++) {
      const t = r.things[i];
      const d = Math.abs(t.x - x) - reachOf(t);
      if (t.spent || d > Math.max(13, h * 0.7) || d >= near || (t.up > 0 ? feet < t.up - 0.6 : feet > 0.6)) continue;
      near = d;
      best = t;
    }
    if (best) return { id: `t${r.i}.${best.x}`, what: this.thingName(best), room: r.i, thing: r.things.indexOf(best) };
    // After a miss the way back is right here: no walk to the doormat.
    if (w.borrow?.missed && !r.solved && this.matUseful(w, r) && !(this.settings.guide && r.things.some((t) => !t.spent && this.canReach(w, t))))
      return { id: `r${r.i}`, what: this.t("retry"), room: r.i, mat: true };
    if (Math.abs(r.rug - x) < Math.max(13, Math.min(22, h * 0.4)) && feet < 0.6 && this.matUseful(w, r) && !(this.settings.guide && this.nextStop(w)))
      return { id: `m${r.i}`, what: this.t(r.first ? "mat" : "draft"), room: r.i, mat: true };
    return null;
  }
  matUseful(w, r) {
    return w.rooms.some((x) => x.group === r.group && x.things.some((t) => t.spent));
  }

  canReach(w, t) {
    return !t.max || tall(w) <= t.max;
  }

  /** "Guide me there": the next useful place, never the next answer. */
  nextStop(w) {
    if (w.morph || w.dive || w.hold || w.end) return null;
    const r = currentRoom(w);
    const at = centerCm(w);
    const h = tall(w);
    const go = (what, cm, up = 0) => (Math.abs(cm - at) < 3 && Math.abs(up - feetCm(w)) < 1 ? null : { id: `go${r.i}:${Math.round(cm)}`, what, x: cm * U, y: -up * U });
    const mine = fresh(w, r);
    const free = r.things.filter((t) => !t.spent && this.canReach(w, t));
    const to = (t) => go(this.thingName(t), t.x - (reachOf(t) + h * 0.32) * (t.up ? 0 : 1), t.up);
    if (r.solved) {
      const last = r.i === w.rooms.length - 1;
      return last ? go(this.t("bed"), w.exit + 2) : go(this.t("onward"), w.rooms[r.i + 1].x0 + h * 0.3 + 2);
    }
    const fits = h <= openTo(r.gate) + 1e-9;
    // Walking into a low arch at doormat size is allowed, and says so.
    if (!r.things.length || (mine && !w.judged)) {
      const g = r.gate;
      const deep = g.type === "mirror" ? g.thick * 0.85 : g.type === "plank" ? plankAt(g) - g.x : g.thick - 2 - h * 0.231;
      return go(this.t("arch"), fits ? g.x + deep : g.x - h * 0.23);
    }
    if (w.judged && !free.length) return go(this.t(r.first ? "mat" : "draft"), r.rug);
    if (free.length) return to(free.reduce((a, b) => (Math.abs(b.x - at) < Math.abs(a.x - at) ? b : a)));
    return go(this.t(r.first ? "mat" : "draft"), r.rug);
  }

  interact(target) {
    if (target.mat) {
      const r = this.world.rooms[target.room];
      this.timeline.mark("travel", { en: "Back to the doormat", es: "De vuelta al tapete" }, { type: "doormat", room: r.i });
      this.timeline.resolve({ ok: true, key: "" });
      this.subject.drain(this.events);
      for (let i = 0; i < this.events.length; i++) this.handle(this.events[i]);
      this.events.length = 0;
      this.snapCamera();
      return;
    }
    this.openThing(target.room, target.thing);
  }

  // ---------- the console ----------
  n(x) {
    return show(x, this.lang);
  }
  /** The words of a gate: its numbers, its rung, or what Bo's label says. */
  words(g) {
    const n = (f) => (f ? this.n(num(f)) : "");
    const tag = g.tag;
    return {
      t: n(g.type === "bar" ? g.beam || g.handle : g.hi),
      lo: n(g.lo),
      k: g.rung ? g.rung.k : "",
      s: tag ? this.label(tag) : "",
      of: g.of ? this.t(`of_${g.of}`) : "",
    };
  }
  /** 3/8, 0.35 (0,35) or 45%: the form the room is about. */
  label(tag) {
    return tagText(tag, this.lang);
  }
  gateKind(g) {
    if (g.type === "bar") return g.beam ? "Beam" : g.handle ? "Handle" : "Bar";
    return g.type === "plank" ? "Plank" : g.type === "span" ? "Span" : g.rung ? "Rung" : "Latch";
  }
  goalText(g, r) {
    const v = this.words(g);
    if (r.gate.type === "mirror") return this.t("goalGlass", { ...v, p: this.n(num(r.gate.pct)) });
    return this.t(`goal${this.gateKind(g)}`, v);
  }

  openThing(ri, ti) {
    const w = this.world;
    const r = w.rooms[ri];
    const t = r.things[ti];
    const g = goalGate(w, r);
    const kind = t.carved ? "part" : t.kind === "pot" ? "pot" : t.kind === "mirror" ? "mirror" : "thing";
    const one = t.dial === "one";
    const inCm = kind === "pot" || kind === "part";
    const cm = t.cm ? this.n(num(t.cm)) : "";
    this.look.subject = t;
    this.armed = !this.coarse.matches;
    this.audio.sfx("open");
    const title = cm ? `${this.thingName(t)} · ${cm} cm` : this.thingName(t);
    this.openPanel(title, (body) => {
      const coarse = this.coarse.matches;
      const field = (label, cls, unit) => {
        const input = el("input", {
          type: "text",
          inputmode: coarse ? "none" : one ? "text" : "decimal",
          autocomplete: "off",
          maxlength: "8",
          "aria-label": label,
          on: {
            keydown: (e) => {
              if (e.key === "Enter") send();
            },
          },
        });
        return { input, row: el(`label.type${cls}`, null, el("span", null, label), el("span.box", null, input, unit ? el("b", null, unit) : "")) };
      };
      const main = field(this.t(kind === "pot" ? "askStalk" : kind === "part" ? "askBar" : one ? "askPart" : "askPercent"), "", inCm ? "cm" : one ? "" : "%");
      const pen = field(this.t("penLabel"), ".pen", "cm");
      let into = main.input;
      main.input.addEventListener("focus", () => (into = main.input));
      pen.input.addEventListener("focus", () => {
        if (this.armed) into = pen.input;
        else main.input.focus();
      });
      const note = el("p.note.bad", { role: "status" });
      note.hidden = true;
      const send = () => {
        const text = main.input.value;
        if (!(one ? parsePart(text) : parseEntry(text))) {
          note.textContent = this.t(one ? "badPart" : !inCm && text.includes("/") ? "badSlash" : "bad");
          note.hidden = false;
          main.input.focus();
          this.audio.sfx("tick");
          return;
        }
        this.commit(ri, ti, kind, main.input.value, pen.input.value);
      };
      const p = t.pct ? num(t.pct) : 0;
      const law = this.t(kind === "pot" ? "borrowPot" : kind === "part" ? (t.cm ? "borrowPart" : "borrowPartMirror") : kind === "mirror" ? "borrowMirror" : one ? "borrowOne" : "borrowThing", {
        of: this.t(`of_${t.kind}`),
        p: this.n(p),
      });
      const parts = [main.row];
      if (coarse) {
        const pad = el("div.sizepad", { role: "group", "aria-label": this.t("keypad") });
        const keys = ["1", "2", "3", "4", "5", "⌫", "6", "7", "8", "9", "0", this.lang === "es" ? "," : "."];
        if (one) keys.push("/");
        for (const k of keys)
          pad.append(
            el(
              "button",
              {
                type: "button",
                "aria-label": k === "⌫" ? this.t("erase") : k === "/" ? this.t("slash") : k,
                on: {
                  click: () => {
                    into.value = k === "⌫" ? into.value.slice(0, -1) : (into.value + k).slice(0, 8);
                    note.hidden = true;
                    this.audio.sfx("tick");
                  },
                },
              },
              k,
            ),
          );
        parts.push(pad);
      }
      parts.push(note, action(this.t(kind === "pot" ? "goPot" : kind === "part" ? "goPart" : kind === "mirror" ? "goMirror" : "goThing"), send, ".primary"));
      // Someone has already tried, and wrote down why.
      const ask = { r, t, g, kind, last: w.borrow, lang: this.lang, say: (k, v) => this.t(k, v) };
      const wrong = !r.misses && mouseNote({ ...ask, key: LEVELS[w.level].rooms[ri].note });
      body.append(
        el("p.law", null, law),
        el("p.muted", null, this.t("goal", { goal: this.goalText(g, r) })),
        wrong ? el("p.note.mouse", null, this.t("noteAsk", { note: wrong })) : null,
        ...parts,
      );
      if (r.misses) body.append(this.hints(hintLines(ask)));
      if (this.settings.guide) {
        const other = r.things.find((x) => x !== t && !x.spent && this.canReach(w, x));
        if (other)
          body.append(
            action(this.t("moreOther", { what: this.thingName(other) }), () => {
              this.closePanel();
              this.travel({ what: this.thingName(other), x: (other.x - (other.up ? 0 : reachOf(other) + tall(w) * 0.32)) * U, y: -other.up * U });
              this.openThing(ri, r.things.indexOf(other));
            }),
          );
      }
      if (kind !== "part") body.append(pen.row);
    });
  }

  closePanel() {
    if (this.look) this.look.subject = null;
    super.closePanel();
  }

  /** Two hints, only after a miss: the method, then one worked step. Never the number to type. */
  hints(lines) {
    const box = el("div.stack");
    let k = 0;
    const b = action(this.t("hint"), () => {
      box.insertBefore(el("p.hintbox", { role: "status" }, lines[k]), b);
      this.support(k ? "hint-step" : "hint-method");
      k++;
      if (k >= lines.length) b.remove();
      else b.textContent = this.t("hintMore");
    });
    box.append(b);
    return box;
  }
  commit(ri, ti, kind, value, claim) {
    const t = this.world.rooms[ri].things[ti];
    const x = (lang) => (t.dial === "one" ? value.trim() : show(num(parseEntry(value)), lang));
    const label =
      kind === "pot"
        ? { en: `Grew the stalk ${x("en")} cm`, es: `Tallo de ${x("es")} cm` }
        : kind === "part"
          ? { en: `Set the bar at ${x("en")} cm`, es: `Barra a ${x("es")} cm` }
        : { en: `${x("en")}${t.dial === "one" ? "" : "%"} ${STRINGS.en[`of_${t.kind}`].replace("my old height", "Tuck")}`, es: `${x("es")}${t.dial === "one" ? "" : "%"} ${STRINGS.es[`of_${t.kind}`].replace("mi altura anterior", "Tuck")}` };
    this.closePanel();
    this.decide(kind, label, { type: "borrow", room: ri, thing: ti, value, claim: parseEntry(claim) ? claim : "" }, {
      mechanic: this.world.rooms[ri].gate.tag ? "match-form" : MECH[kind],
      lesson: this.level.lesson,
      support: this.world.rooms[ri].misses ? "retry" : undefined,
    });
    this.tagKey = -1;
  }

  // ---------- events ----------
  handle(e) {
    if (e.type === "outcome") {
      const w = this.world;
      const v = e.vars || {};
      const over = v.p > 100;
      let key = e.key;
      if (key === "whySame" && over) key = "whySameOver";
      if (e.ok && v.glass) key = "glassOk";
      else if (key === "latchOk" && v.what === "mirror") key = "latchOkMirror";
      const g = w.rooms[w.borrow?.room ?? 0].gate;
      const b = w.borrow;
      if (key === "plankOk" && b?.label && !b.label.same) key = "plankOkOther";
      if (key === "whyBarWhole" && over) key = "whyBarWholeOver";
      const typed = String(v.x ?? "").replace(/cm|%|\s/gi, "");
      e = {
        ...e,
        key,
        vars: { p: this.n(v.p), w: this.n(v.w), t: this.n(v.t), of: this.t(`of_${v.what}`), g: this.n(this.glassPct()),
          x: this.lang === "es" ? typed.replace(".", ",") : typed.replace(",", "."),
          q: this.n(Math.abs(100 - v.p)),
          a: g.tag?.a ?? "",
          b: g.tag?.b ?? "",
          s: g.tag ? this.label(g.tag) : "",
          k: g.rung?.k ?? "",
          m: g.rung?.m ?? "",
        },
      };
    }
    if ((e.type === "land" && e.speed < 1.2) || e.type === "jump") return this.onEvent(e);
    super.handle(e);
  }
  glassPct() {
    const r = this.world.rooms.find((x) => x.gate.type === "mirror");
    return r ? num(r.gate.pct) : 0;
  }

  layersUp() {
    const rooms = this.world.rooms;
    this.audio.layers?.(rooms.filter((r) => r.solved).length, rooms.length);
  }

  feel(mood, seconds) {
    this.mood = mood;
    this.moodUntil = this.show.t + seconds;
  }

  onEvent(e) {
    const w = this.world;
    const h = tall(w);
    const x = centerCm(w);
    const y = -feetCm(w);
    const a = this.audio;
    const cam = this.camera;
    const calm = this.reduced;
    this.look.subject = null;
    switch (e.type) {
      case "grow":
        a.sfx("creak");
        a.sfx("whoosh", 0.5, { size: "large" });
        break;
      case "slide":
        a.sfx("creak");
        a.sfx("metal", 0.6);
        break;
      case "plank":
        a.sfx("wood", 0.6);
        break;
      case "rest":
        a.sfx(e.ok ? "metal" : "creak", 0.7);
        if (!e.ok) this.cues.play(this.show.t, [[0.5, () => a.sfx("glass", 0.8)]]);
        break;
      case "wrap":
        a.sfx("paper");
        break;
      case "count": {
        // Bands light up along the tail: a run of soft ticks, as many as the student asked for (up to a dozen).
        const m = w.morph;
        const n = m ? Math.max(2, Math.min(12, Math.round(num(m.p) / 10))) : 6;
        for (let i = 0; i < n; i++) this.cues.play(this.show.t, [[(i / n) * 0.46, () => a.sfx("tick", 0.5)]]);
        break;
      }
      case "wind":
        a.sfx("strain", 0.4);
        break;
      case "whoosh": {
        const big = bigness(e.h);
        a.sfx("whoosh", 1, { size: big > 0.62 ? "large" : big > 0.3 ? "medium" : "small" });
        if (!calm) {
          cam.push(e.up > 0 ? 0.05 : 0.03);
          puff(x, y, 14, Math.max(h, Math.min(e.h, 200)) * 0.8, 0.5, 1.4);
        }
        break;
      }
      case "settle": {
        const big = bigness(e.h);
        if (e.up > 0) a.sfx(big > 0.62 ? "heavy" : "land", big);
        else a.sfx("pickup");
        if (!calm) {
          puff(x, y, 12, e.h, 0.25, 1.8);
          if (e.up > 0) {
            cam.kick(1 + big * 5);
            this.show.hit(0.06);
          }
        }
        this.feel("cheer", 1.2);
        break;
      }
      case "roofhit":
        a.sfx("heavy");
        cam.kick(7);
        this.show.hit(0.09);
        if (!calm) puff(e.x ?? x, e.x === undefined ? y - 400 : -400, 20, 120, -0.6, 2);
        if (w.morph?.bar) this.later(4.6, () => this.mode === "play" && this.say("wren", this.t("foundOwl"), "celebrate"));
        break;
      case "puff":
        a.sfx("steam");
        break;
      case "bump":
        a.sfx(h > 90 ? "heavy" : "wood", Math.min(1, 0.4 + bigness(h)));
        cam.kick(2 + bigness(h) * 5);
        if (!calm) puff(e.x, -e.up, 7, Math.max(6, h * 0.6), -0.4, 0.8);
        this.feel("worry", 2);
        break;
      case "opened":
        this.tagKey = -1;
        a.sfx("glass");
        a.sfx("lock");
        this.layersUp();
        this.feel("cheer", 2.4);
        break;
      case "outcome":
        this.feel(e.ok ? "cheer" : "worry", e.ok ? 2.6 : 3.4);
        this.tagKey = -1;
        if (!e.ok) {
          this.pointBack(e.key === e.where);
          this.offerWayBack();
        }
        break;
      case "say":
        this.feel("worry", 1.6);
        if (e.key === "barDown") {
          // Hold the shut door in the shot while Tuck talks about it.
          const g = currentRoom(w).gate;
          cam.point = { x: g.x + g.thick / 2, up: 30, side: g.thick / 2 + 2, gap: false, quiet: true, from: centerCm(w), since: this.show.t, until: this.show.t + 3 };
        }
        break;
      case "found":
        a.sfx("discover");
        this.later(0.2, () => this.say("wren", this.t({ parlour: "foundParlour", cellar: "foundCellar", star: "foundStar" }[e.what]), "celebrate"));
        break;
      case "spring":
        a.sfx("jump");
        a.sfx("metal", 0.5);
        break;
      case "jump":
        a.sfx("jump", 0.4 + bigness(h) * 0.6);
        if (!calm) puff(x, y, 4, h * 0.7, 0.2, 1);
        break;
      case "land": {
        const big = bigness(h);
        if (e.speed > 1.5 && !calm) puff(x, y, 5, h * 0.8, 0.2, 1.6);
        if (e.speed > 1.5 && big > 0.7) {
          a.sfx("heavy", big);
          cam.kick(big * 5);
        }
        break;
      }
      case "step": {
        const big = bigness(e.h);
        if (big > 0.72) {
          a.sfx("land", big);
          cam.kick((big - 0.6) * 6);
          if (!calm) puff(x, y, 3, h * 0.5, 0.12, 1.5);
        } else a.step(big < 0.35 ? "felt" : "wood");
        break;
      }
      case "doormat":
        this.tagKey = -1;
        a.sfx("whoosh", 1, { size: "small" });
        clearPuffs();
        if (!calm) puff(x, 0, 10, 40, 0.4, 1.2);
        this.say("wren", this.t(e.changed ? "newNumbers" : "sameNumbers"), "curious");
        this.layersUp();
        break;
      case "wake":
        this.later(1.6, () => this.say("wren", this.t("wake"), "surprised"));
        a.sfx("heavy", 0.6);
        break;
      case "home":
        this.say("wren", this.t("home"), "celebrate");
        a.sfx("checkpoint");
        break;
    }
  }

  /** After a miss the camera shows what Tuck is talking about: the thing, its height, and the gap. */
  pointBack(gap) {
    const w = this.world;
    const b = w.borrow;
    const t = b && w.rooms[b.room].things.find((x) => x.kind === b.vars.what && x.spent);
    this.camera.point = null;
    if (!t || t.kind === "mirror") return;
    this.camera.point = {
      x: t.x,
      up: t.up + (t.cm ? num(t.cm) : num(t.grown)),
      side: reachOf(t),
      gap,
      quiet: false,
      from: centerCm(w),
      since: this.show.t,
      until: this.show.t + 5,
    };
  }

  /** After a second miss with nothing left to borrow, say where the way back is. Once a level. */
  offerWayBack() {
    const w = this.world;
    const r = currentRoom(w);
    const key = `back${this.levelIndex}`;
    if (this.told[key] || r.things.some((t) => !t.spent && this.canReach(w, t))) return;
    this.told[key] = 1;
    this.later(5.5, () => {
      if (this.mode === "play") this.say("wren", this.t(r.first ? "stuck" : "stuckDraft"), "curious");
    });
  }

  // ---------- words on the HUD ----------
  objective(w) {
    const r = currentRoom(w);
    const g = goalGate(w, r);
    if (r.solved) return this.t(w.rooms.every((x) => x.solved) ? "objBed" : "objOpen");
    const v = this.words(g);
    if (r.gate.type === "mirror") return this.t("objGlass", { ...v, p: this.n(num(r.gate.pct)) });
    return this.t(`obj${this.gateKind(g)}`, v);
  }

  describe(w) {
    const r = currentRoom(w);
    const s = [this.t("dHere", { n: r.i + 1, total: w.rooms.length }), this.objective(w)];
    const g = r.gate;
    if (g.type === "plank" && !r.solved) s.push(this.t("dBo", this.words(g)));
    if (g.type === "bar") s.push(g.bar ? this.t("dBar", { t: this.n(num(g.bar)) }) : this.t("dBarDown"));
    for (const t of r.things)
      s.push(
        t.spent
          ? this.t("dUsed", { what: this.thingName(t) })
          : t.carved
            ? this.t(t.cm ? "dCarved" : "dCarvedMirror", { what: this.thingName(t), w: t.cm ? this.n(num(t.cm)) : "", p: this.n(num(t.pct)) })
          : t.dial === "one"
            ? this.t("dDial", { what: this.thingName(t), w: this.n(num(t.cm)) })
          : t.kind === "pot"
            ? this.t("dPot", { p: this.n(num(t.pct)) })
            : t.kind === "mirror"
              ? this.t("dMirror")
              : this.t("dThing", { what: this.thingName(t), w: this.n(num(t.cm)) }),
      );
    if (!r.solved && (g.type === "latch" || g.type === "span" || g.type === "mirror")) {
      const over = cmp(w.size, r.gate.hi) > 0;
      s.push(this.t(over ? "dTall" : cmp(w.size, r.gate.lo) < 0 ? "dShort" : "dFit"));
    }
    return s.join(" ");
  }

  // ---------- drawing ----------
  buildTags(ctx, w, fs) {
    const out = this.tags;
    out.length = 0;
    let room = 0;
    const add = (kind, x, up, text, on = true, far = text) =>
      out.push({ kind, room, x, up, text, on, w: ctx.measureText(text).width, far, fw: ctx.measureText(far).width });
    for (const r of w.rooms) {
      const g = r.gate;
      room = r.i;
      const v = this.words(g);
      const mid = g.x + g.thick / 2;
      if (!r.solved && g.type === "bar") {
        if (g.beam || g.handle) add("gate", mid, num(g.beam || g.handle), this.t(g.beam ? "tagBeam" : "tagHandle", v));
        add("bar", mid, g.bar ? Math.min(TOP, num(g.bar)) : 3, g.bar ? this.t("tagBar", { t: this.n(num(g.bar)) }) : this.t("tagBarDown"));
      } else if (!r.solved && g.type === "plank") add("gate", boAt(g), num(g.hi), `Bo: ${v.s} ${v.of}`);
      else if (!r.solved) {
        const text =
          g.type === "mirror"
            ? this.t("tagDoor", { p: this.n(num(g.pct)) })
            : g.type === "span"
              ? this.t("tagSpan", v)
              : g.rung
                ? this.t("tagRung", v)
                : `${v.t} cm`;
        add("gate", mid, num(g.hi), text);
      }
      for (const t of r.things) {
        const top = t.kind === "mirror" ? 66 : t.kind === "pot" ? (t.grown ? Math.min(400, num(t.grown)) : 12) : num(t.cm);
        const w1 = t.cm ? this.n(num(t.cm)) : "";
        const p = t.pct ? this.n(num(t.pct)) : "";
        const text = t.carved
          ? this.t(t.cm ? "tagCarved" : "tagCarvedMirror", { w: w1, p })
          : t.kind === "mirror"
            ? this.t("tagMirror")
            : t.kind === "pot"
              ? t.grown
                ? `${this.n(num(t.grown))} cm`
                : this.t("tagPot", { p })
              : t.dial === "one"
                ? this.t("tagDial", { w: w1 })
                : `${w1} cm`;
        add("thing", t.x, t.up + top, text, !t.spent, t.cm ? `${this.thingName(t)}: ${text}` : text);
      }
    }
    for (const o of w.ropes) {
      room = roomAt(w, o.x).i;
      add("rope", o.x, o.up * 0.45, this.t("tagRope", { t: this.n(o.max) }));
    }
    if (w.claim) room = w.claim.room;
    if (w.claim) add("claim", w.rooms[w.claim.room].gate.x - 2, w.claim.cm, this.t("tagClaim", { t: this.n(w.claim.cm) }));
    this.tagFs = fs;
  }
  /** Changes whenever a tag would say something else; plain arithmetic, no garbage. */
  tagsNow(w, fs) {
    let k = w.level + 7 + fs * 31 + (this.lang === "es" ? 3 : 0) + (w.claim ? w.claim.cm : 0);
    for (let i = 0; i < w.rooms.length; i++) {
      const r = w.rooms[i];
      k = (k * 31 + num(r.gate.hi) * 4 + r.solved + r.pick * 13 + (r.gate.bar ? 5 : 0)) % 1000003;
      for (let j = 0; j < r.things.length; j++) k = (k * 7 + r.things[j].spent + (r.things[j].grown ? num(r.things[j].grown) : 0)) % 1000003;
    }
    return k;
  }

  drawBackdrop(ctx, cam, w, t) {
    drawHouse(ctx, cam, w, t, this.look);
  }

  draw(ctx, w, t) {
    const o = this.look;
    const dt = Math.max(0, Math.min(0.05, t - this.lastT));
    this.lastT = t;
    o.reduced = this.reduced;
    o.lowfx = this.lowfx;
    o.stack = this.view.mode === "stack";
    o.mood = this.mode === "title" || this.mode === "done" ? "cheer" : t < this.moodUntil ? this.mood : "calm";
    if (this.mode !== "panel") o.subject = null;
    draw(ctx, w, t, dt, this.camera, o);
  }

  drawOverlay(ctx, w) {
    const fs = Math.round(Math.max(16, 15 / this.view.scale));
    const o = this.look;
    if (this.tagFs !== fs || !o.font) o.font = `700 ${fs}px "Atkinson Hyperlegible", system-ui, sans-serif`;
    const key = this.tagsNow(w, fs);
    if (key !== this.tagKey) {
      this.tagKey = key;
      ctx.font = o.font;
      this.buildTags(ctx, w, fs);
    }
    overlay(ctx, w, this.camera, this.tags, fs, o, this.show.t);
  }
}

define("ewl-small-as-a-giant", SmallAsAGiant);
