// COORDINATE COURIERS — a top-down delivery adventure (7-5, 7-6, 7-8, 7-9).
//
// Drive a courier scooter through Meridia, a city laid out on the coordinate
// plane. Parcels are addressed with ordered pairs, and nothing on the map says
// where you are: you read it from the numbered axes. Cable cars cross the river
// only when their cable is set to the true distance between two stations;
// mirror pads send you to your reflection across an axis, the only way into
// walled districts.

import { el } from "../../runtime/chrome.js";
import { action, chips, stepper } from "../../runtime/controls.js";
import { define, UniverseGame } from "../../runtime/shell.js";
import { createWorld, LEVELS, N, SIZE, toPx } from "./levels.js";
import { firstStep, follow, gridDistance, pointText, reflect, same } from "./math.js";
import { cityMap } from "./map.js";
import { draw, drawBackdrop, drawOverlay } from "./render.js";
import { blocked, connected, nearest, nextDelivery, padAt, rules, spot, stationAt } from "./rules.js";
import { STRINGS } from "./strings.js";

class CoordinateCouriers extends UniverseGame {
  static def = {
    id: "coordinate-couriers",
    title: { en: "COORDINATE COURIERS", es: "MENSAJEROS DE COORDENADAS" },
    tagline: {
      en: "Meridia is built on the coordinate plane. Read the streets from the axes, cross the river by cable car, and use mirrors to reach walled districts.",
      es: "Meridia está construida sobre el plano de coordenadas. Lee las calles desde los ejes, cruza el río en teleférico y usa espejos para llegar a los distritos amurallados.",
    },
    bed: "city",
    lessons: ["7-5", "7-6", "7-8", "7-9"],
    uses: {},
    concepts: [],
    levels: [
      {
        id: "four-quadrants",
        lesson: "7-8",
        lessons: ["7-5", "7-8"],
        standard: "6.NOS.7",
        title: { en: "Four Quadrants", es: "Cuatro cuadrantes" },
        discovery: {
          en: "An ordered pair tells you how far to go along the x-axis first, then along the y-axis. The signs tell you the quadrant.",
          es: "Un par ordenado te dice cuánto avanzar primero por el eje x y luego por el eje y. Los signos te dicen el cuadrante.",
        },
      },
      {
        id: "cable-cars",
        lesson: "7-6",
        standard: "6.NOS.9",
        title: { en: "Cable Cars", es: "Teleféricos" },
        discovery: {
          en: "Between points on opposite sides of an axis, add the absolute values. On the same side, subtract them.",
          es: "Entre puntos en lados opuestos de un eje, suma los valores absolutos. Del mismo lado, réstalos.",
        },
      },
      {
        id: "mirror-district",
        lesson: "7-9",
        standard: "6.NOS.7",
        title: { en: "Mirror District", es: "Distrito de espejos" },
        discovery: {
          en: "Reflecting across the x-axis changes the sign of y; across the y-axis, the sign of x. Two reflections change both.",
          es: "Reflejar sobre el eje x cambia el signo de y; sobre el eje y, el signo de x. Dos reflexiones cambian los dos.",
        },
      },
    ],
    mechanics: [
      {
        id: "ordered-pairs",
        action: "drive to the point you read as the address and deliver",
        relationship: "(x, y): x along the x-axis, then y along the y-axis, signs set direction",
        stateChange: "the delivery is checked against the point you stand on",
        visible: "the customer takes the parcel, or nobody there ordered one",
        evidence: "accuracy decision with both points; tags coord-xy-swapped and sign-dropped",
      },
      {
        id: "grid-distance",
        action: "set a cable car's length between two stations on one street",
        relationship:
          "distance = |a − b| on one line; across an axis, the sum of the absolute values",
        stateChange: "the car runs exactly that many units",
        visible: "it docks, stops short over the water, or overshoots into the buffer",
        evidence: "accuracy decision; tag sign-dropped for |a| − |b| across an axis",
      },
      {
        id: "reflection",
        action: "on a mirror pad, set the landing point you expect and choose an axis",
        relationship: "across x: (a, b) → (a, −b); across y: (a, b) → (−a, b)",
        stateChange: "you warp to the reflection if a pad is there",
        visible: "you appear inside the walled district, or the mirror stays dark",
        evidence: "accuracy decision plus the prediction",
      },
    ],
  };

  static strings = STRINGS;

  rules = rules;
  said = {};
  asked = {};
  showStep = false;
  misses = 0;

  createWorld(index, seed) {
    return createWorld(index, seed);
  }

  focus(w) {
    return { x: w.p.x + w.p.w / 2, y: w.p.y + w.p.h / 2, face: 0 };
  }

  bounds() {
    return { x: 0, y: 0, w: SIZE, h: SIZE };
  }

  drawBackdrop(ctx) {
    drawBackdrop(ctx);
  }

  draw(ctx, w, t) {
    draw(ctx, w, t, {
      showStep: this.showStep,
      oriMood: this.oriMood,
      talk: this.caption?.who === "ori",
    });
  }

  drawOverlay(ctx, w) {
    drawOverlay(ctx, w, { parcel: this.t("parcel") });
  }

  onLevelStart(index) {
    this.said = {};
    this.showStep = false;
    this.misses = 0;
    this.say("ori", this.t(["hello", "helloCable", "helloMirror"][index]), "curious");
  }

  onRewind() {
    this.showStep = false;
  }

  objective(w) {
    const d = nextDelivery(w);
    if (!d) return this.t("objDone");
    const address = pointText(d);
    const from = nearest(w);
    if (w.level === 1 && !connected(w, from, d)) return this.t("objCable", { address });
    if (w.level === 2 && !connected(w, from, d)) return this.t("objMirror", { address });
    return this.t("objDeliver", { address });
  }

  describe(w) {
    const d = nextDelivery(w);
    const s = spot(w);
    const parts = [this.tx(this.level.title), this.objective(w)];
    // A screen reader user cannot see the painted axis numbers, so the canvas
    // label states where the scooter is, as the sighted map does by its streets.
    if (s) parts.push(this.t("youAreAt", { at: pointText(s) }));
    if (d) parts.push(`${this.t("parcel")} ${pointText(d)}`);
    if (d && this.showStep) parts.push(this.stepText(d));
    return parts.join(". ");
  }

  interactable(w) {
    if (w.ride || w.warp) return null;
    const st = stationAt(w);
    if (st)
      return {
        id: `cable-${st.cable.id}-${st.end}`,
        type: "cable",
        station: st,
        what: this.t("useCable"),
      };
    const pad = padAt(w);
    if (pad) return { id: `pad-${pad.x},${pad.y}`, type: "pad", pad, what: this.t("usePad") };
    const s = spot(w);
    if (s && nextDelivery(w))
      return { id: `door-${s.x},${s.y}`, type: "deliver", at: s, what: this.t("useDeliver") };
    return null;
  }

  /**
   * "Guide me there": no driving. The student gives the directions (how far right or
   * left, how far up or down) and the scooter follows them, right or wrong.
   * Stations and pads open their own consoles, which lead here too.
   */
  reach(w) {
    const near = this.interactable(w);
    if (!this.settings.guide || w.ride || w.warp || !nextDelivery(w)) return near;
    if (near && near.type !== "deliver") return near;
    return { id: "guide", type: "guide", what: this.t("useGuide") };
  }

  interact(target) {
    if (target.type === "deliver") return this.deliver(target.at);
    if (target.type === "guide") return this.guideConsole();
    if (target.type === "cable") return this.cableConsole(target.station);
    if (target.type === "pad") return this.padConsole(target.pad);
  }

  deliver(at) {
    const d = nextDelivery(this.world);
    if (!d) return;
    // The Time Machine lists this step: a miss must not say there where the scooter was.
    const label = same(d, at)
      ? { en: `Delivered at ${pointText(at)}`, es: `Entregó en ${pointText(at)}` }
      : { en: `Tried a doorstep for ${pointText(d)}`, es: `Probó una puerta para ${pointText(d)}` };
    this.decide("deliver", label, { type: "deliver", at }, { mechanic: "ordered-pairs", detail: { at } });
  }

  /**
   * What every console on a street point also offers: deliver here (a pad or station can
   * be the address), and, with "Guide me there" on, directions to somewhere else.
   */
  streetActions(guide = true) {
    const at = spot(this.world);
    return [
      at && nextDelivery(this.world)
        ? action(this.t("useDeliver"), () => {
            this.closePanel();
            this.deliver(at);
          })
        : null,
      guide && this.settings.guide ? action(this.t("useGuide"), () => this.guideConsole()) : null,
    ];
  }

  guideConsole() {
    const w = this.world;
    const d = nextDelivery(w);
    const go = { across: "", dx: 0, along: "", dy: 0 };
    if (this.mode === "panel") this.closePanel();
    this.openPanel(this.t("useGuide"), (body) => {
      const note = el("p.note", { role: "status" });
      const ride = action(
        this.t("guideGo"),
        () => {
          const to = follow(go);
          const why = blocked(w, to);
          if (why) {
            note.textContent = this.t(why);
            return;
          }
          this.closePanel();
          const say = (l) => {
            const word = l === "es" ? { right: "a la derecha", left: "a la izquierda", up: "arriba", down: "abajo" } : {};
            const part = (n, dir) => (n ? [`${n} ${word[dir] || dir}`] : []);
            return [...part(go.dx, go.across), ...part(go.dy, go.along)].join(", ") || "0";
          };
          this.timeline.mark("travel", { en: `Rode ${say("en")}`, es: `Fue ${say("es")}` }, { type: "travel", ...to });
          this.timeline.resolve({ ok: true, key: "" });
          this.support("guided-travel");
          const f = this.focus(this.world);
          this.camera.snap(f.x, f.y);
          this.refreshHud();
        },
        ".primary",
      );
      const ready = () => {
        ride.disabled = (go.dx > 0 && !go.across) || (go.dy > 0 && !go.along);
      };
      const leg = (title, count, dir, ways) => [
        el("h3", null, this.t(title)),
        chips(
          ways.map((v) => ({ label: this.t(v), value: v })),
          (o) => o.value === go[dir],
          (o) => {
            go[dir] = o.value;
            ready();
          },
        ),
        stepper(
          this,
          this.t("guideUnits"),
          () => go[count],
          (v) => {
            go[count] = v;
            ready();
          },
          0,
          N,
          0.5,
        ),
      ];
      const pts = (list) => list.map(pointText).join(", ");
      const stations = w.cables.flatMap((c) => [c.a, c.b]);
      const at = spot(w);
      const label = [
        this.t("map"),
        at ? this.t("youAreAt", { at: pointText(at) }) : "",
        stations.length ? `${this.t("useCable")}: ${pts(stations)}` : "",
        w.pads.length ? `${this.t("usePad")}: ${pts(w.pads)}` : "",
      ];
      body.append(
        el("p.note", null, `${this.t("parcel")} ${pointText(d)}. ${this.t("guideNote")}`),
        ...this.streetActions(false),
        ...leg("guideFirst", "dx", "across", ["left", "right"]),
        ...leg("guideThen", "dy", "along", ["down", "up"]),
        note,
        ride,
        cityMap(w, at || nearest(w), label.filter(Boolean).join(". "), this.showStep ? d.x : null),
      );
      ready();
    });
  }

  cableConsole({ cable, end }) {
    if (cable.done) {
      const L = gridDistance(cable.a, cable.b);
      const back = () =>
        this.decide(
          "cable",
          { en: "Rode back", es: "Regresó" },
          { type: "cable", cable: cable.id, end, L },
          { mechanic: "grid-distance", support: "known-cable" },
        );
      this.openPanel(this.t("cableTitle"), (body) =>
        body.append(
          action(
            this.t("cableBack"),
            () => {
              this.closePanel();
              back();
            },
            ".primary",
          ),
          ...this.streetActions(),
        ),
      );
      return;
    }
    let L = 1;
    this.openPanel(this.t("cableTitle"), (body) => {
      body.append(
        el(
          "p.note",
          null,
          this.t("cableNote", { from: pointText(cable.a), to: pointText(cable.b) }),
        ),
        stepper(
          this,
          this.t("cableLen"),
          () => L,
          (v) => {
            L = v;
          },
          1,
          12,
        ),
        action(
          this.t("cableGo"),
          () => {
            this.closePanel();
            this.decide(
              "cable",
              {
                en: `Cable ${L} from ${pointText(cable.a)}`,
                es: `Cable ${L} desde ${pointText(cable.a)}`,
              },
              { type: "cable", cable: cable.id, end, L },
              { mechanic: "grid-distance", detail: { L } },
            );
          },
          ".primary",
        ),
        ...this.streetActions(),
      );
    });
  }

  padConsole(pad) {
    const w = this.world;
    const index = w.pads.findIndex((p) => same(p, pad));
    const guess = { x: 0, y: 0 };
    let axis = "";
    this.openPanel(this.t("padTitle"), (body) => {
      const go = action(
        this.t("padGo"),
        () => {
          this.closePanel();
          const to = reflect(pad, axis);
          const predicted = { ...guess };
          this.prediction = {
            mechanic: "reflection",
            choice: pointText(predicted),
            judge: () => same(predicted, to),
          };
          this.decide(
            "mirror",
            {
              en: `Mirror at ${pointText(pad)} across ${axis}`,
              es: `Espejo en ${pointText(pad)} sobre ${axis}`,
            },
            { type: "mirror", pad: index, axis },
            { mechanic: "reflection", detail: { axis, predicted } },
          );
        },
        ".primary",
      );
      go.disabled = true;
      body.append(
        el("p.note", null, this.t("padNote", { at: pointText(pad) })),
        el("h3", null, this.t("padPredict")),
        ...["x", "y"].map((k) =>
          stepper(
            this,
            k,
            () => guess[k],
            (v) => {
              guess[k] = v;
            },
            -N,
            N,
          ),
        ),
        chips(
          [
            { label: this.t("padAxisX"), value: "x" },
            { label: this.t("padAxisY"), value: "y" },
          ],
          (o) => o.value === axis,
          (o) => {
            axis = o.value;
            go.disabled = false;
          },
        ),
        go,
        ...this.streetActions(),
      );
    });
  }

  onEvent(e) {
    switch (e.type) {
      case "bump":
        this.audio.sfx("brake");
        this.camera.kick(3);
        if (!this.said.bump) {
          this.said.bump = 1;
          this.toast(this.t("bump"));
        }
        break;
      case "ride":
        this.audio.sfx("whistle");
        break;
      case "dock":
        this.audio.sfx("lock");
        if (!this.asked.cable) this.later(2.5, () => this.askOnce("cable"));
        break;
      case "short":
        this.audio.sfx("strain");
        if (e.over && !this.said.water) {
          this.said.water = 1;
          this.later(1.5, () => this.say("ori", this.t("shortWater"), "worried"));
        }
        break;
      case "overshoot":
        this.audio.sfx("brake");
        this.camera.kick(3);
        break;
      case "warp":
        this.audio.sfx("shift");
        break;
      case "warped":
        this.sweep();
        if (!this.asked.mirror) this.later(2.5, () => this.askOnce("mirror"));
        break;
      case "outcome":
        if (e.mechanic === "ordered-pairs" && e.ok) {
          this.showStep = false;
          const c = toPx(e.detail.address);
          this.fx.emit(c.X, c.Y, 24, 150, 0, 0, Math.PI * 2, 0.8);
        }
        // The first miss already said the method (wrongDoor). After a second one, offer one
        // concrete step: the walk along the x-axis. The address itself is never marked.
        if (e.mechanic === "ordered-pairs" && !e.ok) {
          this.misses++;
          if (this.misses >= 2 && !this.showStep) this.offerStep();
        } else if (e.mechanic === "ordered-pairs") this.misses = 0;
        break;
    }
  }

  stepText(d) {
    const { key, n } = firstStep(d);
    return this.t(key, { n });
  }

  offerStep() {
    this.later(2.5, () => {
      const d = nextDelivery(this.world);
      if (this.mode !== "play" || !d || this.showStep) return;
      this.openPanel(this.t("firstStep"), (body) => {
        body.append(
          el("p.note", null, this.t("wrongDoorSign")),
          action(
            this.t("firstStepShow"),
            () => {
              this.showStep = true;
              this.support("first-step");
              this.closePanel();
              this.say("ori", this.stepText(d), "focused");
              this.announce();
            },
            ".primary",
          ),
        );
      });
    });
  }

  askOnce(kind) {
    if (this.asked[kind] || this.mode !== "play") return;
    this.asked[kind] = true;
    const o = {
      cable: {
        prompt: this.t("explainCable"),
        frames: [this.t("frameCable1"), this.t("frameCable2")],
        mechanic: "grid-distance",
      },
      mirror: {
        prompt: this.t("explainMirror"),
        frames: [this.t("frameMirror1"), this.t("frameMirror2")],
        mechanic: "reflection",
      },
    }[kind];
    this.explain(o);
  }
}

define("ewl-coordinate-couriers", CoordinateCouriers);
export { CoordinateCouriers, LEVELS };
