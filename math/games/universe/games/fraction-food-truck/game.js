// FRACTION FOOD TRUCK — a real-time kitchen game about dividing fractions
// (6-1, 6-2, 6-9, 6-10, 6-11).
//
// Every order on the ticket rail is a batch to portion: 3 cups of soup in
// 3/4-cup bowls, 3/4 of a pan shared on 3 plates. Walk the truck, set the
// serving station, and the ladle portions the batch one serving at a time, so
// the division is something you watch: every bowl full and the pot empty, or
// every bowl under its line, or soup still in the pot. No clock: customers wait.

import { el } from "../../runtime/chrome.js";
import { action, stepper } from "../../runtime/controls.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { createWorld, FLOOR, LEVELS, STATIONS } from "./levels.js";
import { text } from "./math.js";
import { spot, SPOT } from "./food.js";
import { draw, drawBackdrop, Stage } from "./render.js";
import { TANK } from "./truck.js";
import { missesOn, order, rules } from "./rules.js";
import { STRINGS } from "./strings.js";

const UNIT = { soup: "bowl", pizza: "plate", cake: "tin" };

class FractionFoodTruck extends UniverseGame {
  static def = {
    id: "fraction-food-truck",
    title: { en: "FRACTION FOOD TRUCK", es: "FOOD TRUCK DE FRACCIONES" },
    tagline: {
      en: "Every order is a batch to portion. Set the serving station and watch the ladle prove your division, one serving at a time.",
      es: "Cada pedido es una tanda para repartir. Ajusta la estación de servir y mira cómo el cucharón comprueba tu división, porción por porción.",
    },
    bed: "kitchen",
    lessons: ["6-1", "6-2", "6-9", "6-10", "6-11"],
    uses: {},
    /** The title's words stand on the left here: the window and the crew are on the right. */
    titleSide: "left",
    floor: "wood",
    concepts: [],
    levels: [
      {
        id: "soup-station",
        lesson: "6-1",
        lessons: ["6-1", "6-9"],
        standard: "6.NOS.1",
        title: { en: "Soup Station", es: "Estación de sopa" },
        discovery: {
          en: "3 ÷ 3/4 asks how many 3/4s fit in 3: four. Sharing 3/4 on 3 plates gives each 1/4.",
          es: "3 ÷ 3/4 pregunta cuántos 3/4 caben en 3: cuatro. Repartir 3/4 en 3 platos da 1/4 a cada uno.",
        },
      },
      {
        id: "pizza-line",
        lesson: "6-2",
        lessons: ["6-2", "6-10"],
        standard: "6.NOS.1",
        title: { en: "Pizza Line", es: "Línea de pizza" },
        discovery: {
          en: "With mixed numbers, think in the portion's pieces: 2 1/4 is 9/4, and 9 fourths make 3 servings of 3/4.",
          es: "Con números mixtos, piensa en piezas de la porción: 2 1/4 es 9/4, y 9 cuartos hacen 3 porciones de 3/4.",
        },
      },
      {
        id: "catering",
        lesson: "6-11",
        standard: "6.NOS.1",
        title: { en: "Catering", es: "Catering" },
        discovery: {
          en: "When a batch does not split evenly, the quotient has a whole part (the full servings) and a remainder (what is left).",
          es: "Cuando una tanda no se reparte exacta, el cociente tiene una parte entera (las porciones completas) y un residuo (lo que sobra).",
        },
      },
    ],
    mechanics: [
      {
        id: "measurement-division",
        action: "set how many servings a batch makes",
        relationship: "servings = batch ÷ portion",
        stateChange: "the ladle takes one portion per serving from the batch",
        visible: "every bowl full and the pot empty; every bowl under its line; or soup left",
        evidence: "accuracy decision; tags fraction-no-reciprocal and op-reversed-division",
      },
      {
        id: "share-division",
        action: "set how much goes on each of n plates",
        relationship: "each = batch ÷ plates",
        stateChange: "each plate gets that amount, in turn",
        visible: "the last plates short, or batch left over",
        evidence: "accuracy decision with the fraction",
      },
      {
        id: "division-remainder",
        action: "set how many FULL servings a batch makes",
        relationship: "whole part of batch ÷ portion; the remainder stays",
        stateChange: "full servings ladled; the rest stays in the pot",
        visible: "the leftover on the gauge",
        evidence: "accuracy decision",
      },
    ],
  };

  static strings = STRINGS;

  rules = rules;
  said = {};
  asked = {};
  groups = false;
  stage = new Stage();
  widths = new Map();
  wraps = new Map();

  createWorld(index, seed) {
    return createWorld(index, seed);
  }

  focus(w) {
    // The camera clamps to the truck; the focus is the cook.
    return { x: w.p.x + w.p.w / 2, y: 376, face: w.p.face };
  }

  /** At the serving station the shot takes in the vessel, the counter and the customers. */
  aim() {
    const f = super.aim();
    const w = this.world;
    const px = w.p.x + w.p.w / 2;
    if (Math.abs(px - STATIONS.serve) > 70) return f;
    if (this.view.mode === "wide") return { x: 676, y: f.y - 14, face: 0 };
    // A phone cannot hold it all: the batch and the cook first, then along with the pour.
    // With the measuring board in use the console shot is the board, the ticket and the batch.
    if (this.mode === "panel") return { x: this.groups ? 436 : 690, y: f.y, face: 0 };
    if (w.serving) {
      const n = w.serving.got.length;
      spot(Math.min(n - 1, Math.floor(w.serving.t / 34)), n);
      return { x: Math.max(838, Math.min(925, SPOT.x - 40)), y: f.y, face: 0 };
    }
    const last = w.served.at(-1);
    if (last && !last.ok && last.order === w.current) return { x: last.rest.n > 0 ? 836 : 880, y: f.y, face: 0 };
    return { x: last && this.show.t - this.stage.at < 3.4 ? 880 : 690, y: f.y, face: 0 };
  }

  progress(w) {
    return [Math.min(w.current, w.orders.length), w.orders.length];
  }

  /** The title: Wren at the window with the first bowl of the evening. */
  titleShot(_w, wide) {
    return wide
      ? { x: 940, y: 372, zoom: 1.5, fx: 0.7, fy: 0.57 }
      : { x: 930, y: 380, zoom: 1.16, fx: 0.5, fy: 0.52 };
  }

  bounds(w) {
    return { x: 0, y: 0, w: w.w, h: w.h };
  }

  drawBackdrop(ctx) {
    drawBackdrop(ctx);
  }

  ticketLines(o) {
    const food = this.t(this.world.food);
    const unit = this.t(UNIT[this.world.food]);
    if (o.kind === "share")
      return [
        this.t("tShare", { total: text(o.total), food }),
        this.t("tShareQ", { plates: o.plates }),
      ];
    return [
      this.t("tCount", { total: text(o.total), food }),
      this.t(o.kind === "full" ? "tFullQ" : "tCountQ", { portion: text(o.portion), unit }),
    ];
  }

  draw(ctx, w, t) {
    if (this.wordsLang !== this.lang) {
      this.wordsLang = this.lang;
      this.words = Object.fromEntries(
        ["window", "ticket", "groups", "left"].map((k) => [k, this.t(k)]),
      );
    }
    // One view object for the life of the page: drawing allocates nothing.
    const v = (this.picture ||= {
      stage: this.stage,
      cam: this.camera,
      lines: (c, o) => this.slipLines(c, o),
      lead: () => 1,
      board: () => this.wrap(this.words.groups, 18.5, 204),
      wide: (s) => this.textWidth(s) * 18 + 20,
    });
    v.words = this.words;
    v.groups = this.groups;
    v.title = this.mode === "title";
    v.acting = this.mode === "panel";
    v.oriMood = this.oriMood;
    v.talk = this.caption?.who === "ori";
    draw(ctx, w, t, v);
  }

  /** Width of a line at size 1, measured once. */
  textWidth(s) {
    let n = this.widths.get(s);
    if (n === undefined) {
      this.ctx.font = '700 100px "Atkinson Hyperlegible", system-ui, sans-serif';
      n = this.ctx.measureText(s).width / 100;
      this.widths.set(s, n);
    }
    return n;
  }

  /** Break a line to a width. Kept, so asking every frame costs a lookup. */
  wrap(line, size, width) {
    const had = this.wraps.get(line);
    if (had) return had;
    const out = [];
    let now = "";
    for (const word of line.split(" ")) {
      const next = now ? `${now} ${word}` : word;
      if (now && this.textWidth(next) * size > width) {
        out.push(now);
        now = word;
      } else now = next;
    }
    out.push(now);
    this.wraps.set(line, out);
    return out;
  }

  /** The order, wrapped to the paper slip. Built once per order and language. */
  slipLines(_ctx, o) {
    const key = this.lang === "es" ? "linesEs" : "linesEn";
    this.slips ||= { linesEn: new Map(), linesEs: new Map() };
    const id = this.world.food + JSON.stringify(o);
    const had = o === this.slipFor && this.slipLang === key ? this.slipNow : this.slips[key].get(id);
    if (had) {
      this.slipFor = o;
      this.slipLang = key;
      this.slipNow = had;
      return had;
    }
    const out = this.ticketLines(o).flatMap((line) => this.wrap(line, 19, 132));
    this.slips[key].set(id, out);
    return out;
  }

  onLevelStart(index) {
    this.said = {};
    this.groups = false;
    this.stage.reset(this.world);
    this.audio.machine("pump", false, { quiet: true });
    this.say("ori", this.t(["hello", "helloPizza", "helloCake"][index]), "curious");
  }

  onRewind() {
    this.audio.machine("pump", false, { quiet: true });
    this.groups = false;
    this.stage.reset(this.world);
  }

  objective(w) {
    if (!order(w)) return this.t("objDone");
    if (w.serving) return this.t("objServing");
    // The HUD can cover the ticket on a small screen, so it carries the order itself.
    return this.ticketLines(order(w)).join(": ");
  }

  describe(w) {
    const o = order(w);
    const now = o && !w.serving ? this.t("objOrder") : this.objective(w);
    return [this.tx(this.level.title), now, ...(o ? this.ticketLines(o) : [])].join(". ");
  }

  interactable(w) {
    if (w.serving || !order(w) || !w.p.ground) return null;
    const px = w.p.x + w.p.w / 2;
    if (Math.abs(px - STATIONS.serve) < 70)
      return { id: "serve", type: "serve", what: this.t("useServe") };
    // The measuring board is help, so it opens only after a miss.
    if (Math.abs(px - STATIONS.pantry) < 70 && order(w).kind !== "share" && missesOn(w) > 0)
      return { id: "pantry", type: "pantry", what: this.t("usePantry") };
    return null;
  }

  nextStop(w) {
    if (!order(w)) return null;
    return Math.abs(w.p.x + w.p.w / 2 - STATIONS.serve) < 40
      ? null
      : { id: "serve", x: STATIONS.serve, y: FLOOR, what: this.t("whatNext") };
  }

  interact(s) {
    if (s.type === "pantry") return this.groupsConsole();
    const o = order(this.world);
    if (o.kind === "share") return this.shareConsole(o);
    return this.countConsole(o);
  }

  groupsConsole() {
    this.openPanel(this.t("groupsTitle"), (body) => {
      body.append(
        el("p.note", null, this.t("groupsNote")),
        action(
          this.t("groupsGo"),
          () => {
            this.groups = true;
            this.support("group-model");
            this.closePanel();
          },
          ".primary",
        ),
      );
    });
  }

  /** Help on a retry: the method after one miss, one concrete step after more. */
  hint(o) {
    const misses = missesOn(this.world);
    if (!misses) return null;
    this.support("hint");
    const step = misses > 1 ? "Step" : "";
    return el(
      "p.note",
      null,
      o.kind === "share"
        ? this.t(`hintShare${step}`, { total: text(o.total, false), plates: o.plates })
        : this.t(`hintCount${step}`, {
            total: text(o.total),
            portion: text(o.portion),
            n: o.portion.n,
            d: o.portion.d,
          }),
    );
  }

  countConsole(o) {
    let count = 1;
    this.openPanel(this.t("serveTitle"), (body) => {
      body.append(
        ...this.ticketLines(o).map((l) => el("p.note", null, l)),
        this.hint(o),
        stepper(
          this,
          this.t("serveCount"),
          () => count,
          (v) => {
            count = v;
          },
          1,
          16,
        ),
        action(
          this.t("serveGo"),
          () => {
            this.closePanel();
            this.groups = false;
            this.decide(
              "serve",
              { en: `Served ${count}`, es: `Sirvió ${count}` },
              { type: "serve", count },
              {
                mechanic: o.kind === "full" ? "division-remainder" : "measurement-division",
                detail: { count },
              },
            );
          },
          ".primary",
        ),
      );
    });
  }

  shareConsole(o) {
    let n = 1;
    let d = 2;
    this.openPanel(this.t("serveTitle"), (body) => {
      const math = el("div.math");
      const show = () => {
        math.textContent = `${n}/${d}`;
      };
      body.append(
        ...this.ticketLines(o).map((l) => el("p.note", null, l)),
        this.hint(o),
        el("p.muted", null, this.t("serveEach")),
        math,
        stepper(
          this,
          this.t("num"),
          () => n,
          (v) => {
            n = v;
            show();
          },
          1,
          12,
        ),
        stepper(
          this,
          this.t("den"),
          () => d,
          (v) => {
            d = v;
            show();
          },
          1,
          12,
        ),
        action(
          this.t("serveGo"),
          () => {
            this.closePanel();
            this.decide(
              "serve",
              { en: `Served ${n}/${d} each`, es: `Sirvió ${n}/${d} cada uno` },
              { type: "serve", each: { n, d } },
              { mechanic: "share-division", detail: { each: `${n}/${d}` } },
            );
          },
          ".primary",
        ),
      );
      show();
    });
  }

  onEvent(e) {
    switch (e.type) {
      case "serve":
        this.stage.serve(this.show.t);
        this.audio.sfx("lock", 1, this.audio.at(STATIONS.serve + 64, this.camera));
        if (this.world.food !== "pizza") this.pump(0);
        this.cues.play(this.show.t, [[0.2, () => this.audio.sfx("metal", 1, this.audio.at(TANK.x + 56, this.camera))]]);
        break;
      case "ladle":
        this.landed(e);
        break;
      case "outcome":
        this.stage.outcome(e, this.show.t);
        this.audio.machine("pump", false);
        if (e.ok) this.orderUp();
        else this.letDown(e);
        if (!e.ok) {
          if (!this.said.groups && order(this.world)?.kind !== "share") {
            this.said.groups = 1;
            this.later(2.5, () => this.say("ori", this.t("groupsHint"), "thinking"));
          }
        } else {
          if (e.mechanic === "measurement-division" && !this.asked.count)
            this.later(4, () => this.askOnce("count"));
          if (e.mechanic === "share-division" && !this.asked.share)
            this.later(4, () => this.askOnce("share"));
        }
        break;
    }
  }

  /** The pump runs while food moves, a little higher as the vessel empties, over the bowl it fills. */
  pump(i) {
    const s = this.world.serving;
    if (!s) return;
    const n = s.got.length;
    spot(Math.min(i, n - 1), n);
    this.audio.machine("pump", true, { ...this.audio.at(SPOT.x, this.camera), pitch: 0.8 + (0.35 * i) / n, level: 0.7 });
  }

  /** One serving lands: a splash or a slap, and the counter feels it. */
  landed(e) {
    const s = this.world.serving;
    if (!s) return;
    const got = s.got[e.i];
    const n = s.got.length;
    spot(e.i, n);
    const { x, y } = SPOT;
    const at = this.audio.at(x, this.camera);
    if (!got.n) {
      this.fx.burst("dust", x, y - 60, { count: 3, speed: 40, size: 5 });
      this.audio.sfx("steam", 0.5, at);
    } else if (this.world.food === "pizza") {
      this.camera.kick(1.6);
      this.fx.burst("crumb", x, y - 8, { count: 5, speed: 150, color: 7, spread: 2.4, size: 2.6 });
      this.audio.sfx("wood", 0.7, at);
    } else {
      const soup = this.world.food === "soup";
      this.fx.burst("drop", x, y - 34, { count: 4, speed: 110, color: soup ? 6 : 7, spread: 1.5, size: 2.6 });
      this.audio.sfx("glass", 0.6, at);
    }
    if (this.world.food !== "pizza") this.pump(e.i + 1);
    // The next one starts to pour.
    if (s.got[e.i + 1]?.n && this.world.food !== "pizza") this.audio.sfx("pour", 0.7, at);
  }

  /** Every serving full: the counter jumps, the bell rings, the street lights up. */
  orderUp() {
    const n = this.world.served.at(-1).got.length;
    this.cues.play(this.show.t, [
      [0.1, () => {
        for (let i = 0; i < n; i++) {
          spot(i, n);
          this.fx.burst("spark", SPOT.x, SPOT.y - 40, { count: 5, speed: 170, color: i % 3, spread: 2 });
        }
        this.fx.burst("ring", 954, 400, { count: 1, speed: 0, color: 0 });
      }],
      [0.55, () => {
        for (const x of [812, 934, 1058])
          this.fx.burst("confetti", x, 300, { count: 12, speed: 230, spread: 2 });
      }],
      [1.2, () => {
        for (const x of [812, 934, 1058]) this.fx.burst("heart", x + 22, 320, { count: 2, speed: 40, color: 3 });
      }],
    ]);
  }

  /** Not right: the machine says so with its whole body. */
  letDown(e) {
    if (e.key === "leftover") {
      const jet = () => {
        this.fx.burst("steam", 640, 124, { count: 5, speed: 150, angle: -2.2, spread: 0.6, size: 9 });
        this.fx.burst("steam", 700, 124, { count: 5, speed: 150, angle: -0.9, spread: 0.6, size: 9 });
        this.audio.sfx("steam", 1, this.audio.at(TANK.x + 56, this.camera));
      };
      this.cues.play(this.show.t, [[0.12, jet], [0.7, jet], [0.75, () => this.camera.kick(2)], [1.4, jet]]);
      return;
    }
    const n = this.world.served.at(-1).got.length;
    spot(n - 1, n);
    const { x, y } = SPOT;
    this.cues.play(this.show.t, [
      [0.05, () => this.fx.burst("dust", x, 262, { count: 7, speed: 80, angle: Math.PI / 2, spread: 1, size: 7 })],
      [0.35, () => this.fx.burst("dust", x, 262, { count: 5, speed: 60, angle: Math.PI / 2, spread: 1, size: 5 })],
      [0.6, () => {
        this.fx.burst("drop", x, 262, { count: 1, speed: 8, angle: Math.PI / 2, color: 6, size: 5 });
        this.audio.sfx("tick", 1, this.audio.at(x, this.camera));
      }],
      [0.95, () => this.fx.burst("splat", x, y, { count: 1, speed: 0, color: 6, size: 3 })],
    ]);
  }

  askOnce(kind) {
    if (this.asked[kind] || this.mode !== "play") return;
    this.asked[kind] = true;
    const o = {
      count: {
        prompt: this.t("explainCount"),
        frames: [this.t("frameCount1"), this.t("frameCount2")],
        mechanic: "measurement-division",
      },
      share: {
        prompt: this.t("explainShare"),
        frames: [this.t("frameShare1"), this.t("frameShare2")],
        mechanic: "share-division",
      },
    }[kind];
    this.explain(o);
  }
}

define("ewl-fraction-food-truck", FractionFoodTruck);
export { FractionFoodTruck, LEVELS };
