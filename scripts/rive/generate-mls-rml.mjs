#!/usr/bin/env node
// Authors rive/mls-compass/ and rive/mls-bridge/ for the Math Literacy Studio Language Quest
// (thelanguagepage.com /access-practice-lab/math-literacy/quest/<skill>, the studio landing and every skill page).
//
// Geometry and colours come from access-practice-lab/src/mls/quest-art.js, the same module that draws the static
// SVG fallbacks, so the Rive file and the SVG cannot drift. The files compute nothing: the host
// (access-practice-lab/src/mls/quest-rive.js) writes the numbers quest-model.js computed.
//
// Run:  node scripts/rive/generate-mls-rml.mjs
// Then: rive rive/mls-compass --verify && rive inspect rive/mls-compass --summary   (same for mls-bridge)
//       npm run build:rive
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  BRIDGE,
  COMPASS,
  connector,
  DOMAIN_COLORS,
  DOMAIN_ORDER,
  HUB_TAPE,
  ICONS,
  INK,
  plankRect,
} from "../../access-practice-lab/src/mls/quest-art.js";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const argb = (hex) => `FF${hex.slice(1).toUpperCase()}`;
const n = (v) => Number(Number(v).toFixed(3));
const EASE = `<CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/>`;
const fill = (hex) =>
  `<Fill name="Fill"><SolidColor colorValue="${argb(hex)}" name="Color"/></Fill>`;
const stroke = (hex, t, extra = "") =>
  `<Stroke thickness="${t}"${extra} name="Stroke"><SolidColor colorValue="${argb(hex)}" name="Color"/></Stroke>`;
const bind = (prop, key, conv) =>
  `<DataBindContext sourcePathIds="2:1-${prop}" propertyKey="${key}"${conv ? ` converterId="${conv}"` : ""}/>`;
const rect = (w, h, r = 0) =>
  `<Rectangle originX="0.5" originY="0.5" width="${n(w)}" height="${n(h)}"${r ? ` cornerRadiusTL="${r}"` : ""} name="Path"/>`;
const ellipse = (d) =>
  `<Ellipse originX="0.5" originY="0.5" width="${n(d)}" height="${n(d)}" name="Path"/>`;
const polygon = (pts) =>
  `<PointsPath isClosed="true" name="Path">${pts.map(([x, y]) => `<StraightVertex x="${n(x)}" y="${n(y)}"/>`).join("")}</PointsPath>`;
const segment = (x1, y1, x2, y2) =>
  `<PointsPath name="Path"><StraightVertex x="${n(x1)}" y="${n(y1)}"/><StraightVertex x="${n(x2)}" y="${n(y2)}"/></PointsPath>`;

/** Shape helper. `children` are path + paint strings. */
const shape = (name, { x = 0, y = 0, id, extra = "", attrs = "" } = {}, ...children) =>
  `<Shape x="${n(x)}" y="${n(y)}"${attrs} name="${name}"${id ? ` id="${id}"` : ""}>${extra}${children.join("")}</Shape>`;
/** Node helper. Children are given in PAINT order (bottom first); RML wants the top-most first, so they are reversed. */
const node = (name, { x = 0, y = 0, id, attrs = "", extra = "" } = {}, children = []) =>
  `<Node x="${n(x)}" y="${n(y)}"${attrs} name="${name}"${id ? ` id="${id}"` : ""}>${extra}${[...children].reverse().join("\n")}</Node>`;

const kf = (value, frame, interp = "cubic") =>
  `<KeyFrameDouble value="${n(value)}" frame="${frame}" interpolationType="${interp}">${interp === "cubic" ? EASE : ""}</KeyFrameDouble>`
    .replace(`interpolationType="hold"></KeyFrameDouble>`, `interpolationType="hold"/>`)
    .replace(`interpolationType="linear"></KeyFrameDouble>`, `interpolationType="linear"/>`);
const keyed = (objectId, props) =>
  `<KeyedObject objectId="${objectId}">${Object.entries(props)
    .map(([p, frames]) => `<KeyedProperty property="${p}">${frames.join("")}</KeyedProperty>`)
    .join("")}</KeyedObject>`;
const hold = (v) => [kf(v, 0, "hold")];

const numCond = (prop, value, op = "equal") =>
  `<TransitionViewModelCondition opValue="${op}"><TransitionPropertyViewModelComparator><BindablePropertyNumber>${bind(prop, 636)}</BindablePropertyNumber></TransitionPropertyViewModelComparator><TransitionValueNumberComparator value="${value}"/></TransitionViewModelCondition>`;
const boolCond = (prop, value) =>
  `<TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean>${bind(prop, 634)}</BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="${value}"/></TransitionViewModelCondition>`;
const trigCond = (prop) =>
  `<TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyTrigger>${bind(prop, 686)}</BindablePropertyTrigger></TransitionPropertyViewModelComparator><TransitionValueTriggerComparator/></TransitionViewModelCondition>`;

const range = (id, name, inMin, inMax, outMin = 0, outMax = 1) =>
  `<DataConverterRangeMapper minInput="${inMin}" maxInput="${inMax}" minOutput="${outMin}" maxOutput="${outMax}" clampLower="true" clampUpper="true" name="${name}" id="${id}"/>`;
const glide = (id, name, s = 0.6) =>
  `<DataConverterInterpolator interpolationType="cubic" duration="${s}" name="${name}" id="${id}">${EASE}</DataConverterInterpolator>`;
const group = (id, name, ...items) =>
  `<DataConverterGroup name="${name}" id="${id}">${items.map((c) => `<DataConverterGroupItem converterId="${c}"/>`).join("")}</DataConverterGroup>`;

function write(id, main, rml, contract) {
  const dir = join(ROOT, "rive", id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "rive.yaml"), `name: ${id}\nmain: ${main}\n`);
  writeFileSync(join(dir, `${id}.rml`), rml);
  writeFileSync(join(dir, "contract.json"), `${JSON.stringify(contract, null, 2)}\n`);
  console.log(`wrote rive/${id}/{rive.yaml,${id}.rml,contract.json}`);
}

/* ================================================================================================ compass */
function compass() {
  const { w, h, hub, r, ring, ringW, halo } = COMPASS;
  const P = {
    listen: "2:2",
    speak: "2:3",
    read: "2:4",
    write: "2:5",
    focus: "2:6",
    audio: "2:7",
    celebrate: "2:8",
  };
  const converters = [];
  const paint = []; // bottom first

  paint.push(
    shape(
      "background",
      { x: w / 2, y: h / 2 },
      rect(w - 2, h - 2, 18),
      fill(INK.paper),
      stroke(INK.track, 2),
    ),
  );

  COMPASS.stations.forEach((st, i) => {
    const c = connector(st);
    const col = DOMAIN_COLORS[st.id].fill;
    paint.push(
      shape(
        `link_${st.id}`,
        {},
        segment(c.x1, c.y1, c.x2, c.y2),
        stroke(INK.line, 3, ` cap="round"`),
      ),
    );
    const conv = `3:${20 + i}`;
    converters.push(
      range(`3:${10 + i}`, `LinkRange${i}`, 0, 1),
      glide(`3:${15 + i}`, `LinkGlide${i}`),
      group(conv, `Link${i}`, `3:${10 + i}`, `3:${15 + i}`),
    );
    paint.push(
      shape(
        `linkLit_${st.id}`,
        { attrs: ` opacity="0"`, extra: bind(P[st.id], 18, conv) },
        segment(c.x1, c.y1, c.x2, c.y2),
        stroke(col, 3, ` cap="round"`),
      ),
    );
  });

  // hub: disc + tape glyph, in one node so it can pop
  const hubKids = [shape("hubDisc", {}, ellipse(hub.r * 2), fill(INK.white), stroke(INK.navy, 3))];
  for (const row of HUB_TAPE.rows) {
    const total = row.n * HUB_TAPE.block + (row.n - 1) * HUB_TAPE.gap;
    for (let k = 0; k < row.n; k++)
      hubKids.push(
        shape(
          `tape_${row.n}_${k}`,
          {
            x: -total / 2 + k * (HUB_TAPE.block + HUB_TAPE.gap) + HUB_TAPE.block / 2,
            y: row.y + HUB_TAPE.block / 2,
          },
          rect(HUB_TAPE.block, HUB_TAPE.block, 3),
          fill(row.color),
          stroke(INK.navy, 1.5),
        ),
      );
  }
  paint.push(node("hub", { x: hub.x, y: hub.y, id: "1:2" }, hubKids));

  // burst behind nothing: drawn above the hub
  const rays = [];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    rays.push(
      segment(
        Math.cos(a) * (hub.r + 8),
        Math.sin(a) * (hub.r + 8),
        Math.cos(a) * (hub.r + 18),
        Math.sin(a) * (hub.r + 18),
      ),
    );
  }
  paint.push(
    node("burst", { x: hub.x, y: hub.y, id: "1:3", attrs: ` opacity="0"` }, [
      shape("rays", {}, ...rays, stroke(INK.amber, 4, ` cap="round"`)),
    ]),
  );

  COMPASS.stations.forEach((st, i) => {
    const id = st.id;
    const col = DOMAIN_COLORS[id];
    const kids = [];
    kids.push(
      shape(
        `halo_${id}`,
        { id: `1:${30 + i}`, attrs: ` opacity="0"` },
        ellipse(halo * 2),
        fill(col.fill),
      ),
    );
    kids.push(shape(`track_${id}`, {}, ellipse(ring * 2), stroke(INK.track, ringW)));
    const trim = `3:${40 + i}`;
    converters.push(
      range(`3:${50 + i}`, `RingRange${i}`, 0, 1),
      glide(`3:${55 + i}`, `RingGlide${i}`),
      group(trim, `Ring${i}`, `3:${50 + i}`, `3:${55 + i}`),
    );
    kids.push(
      shape(
        `ring_${id}`,
        { attrs: ` rotation="-1.5707964" scaleY="-1"` },
        ellipse(ring * 2),
        `<Stroke thickness="${ringW}" cap="round" name="Stroke"><SolidColor colorValue="${argb(col.fill)}" name="Color"/><TrimPath start="0" end="0" name="Trim">${bind(P[id], 115, trim)}</TrimPath></Stroke>`,
      ),
    );
    kids.push(shape(`disc_${id}`, {}, ellipse(r * 2), fill(col.fill)));
    const I = ICONS[id];
    if (id === "listen")
      I.bars.forEach((b, k) =>
        kids.push(
          shape(`bar${k}`, { x: b.x, y: 0, id: `1:${60 + k}` }, rect(I.bw, b.h, 3), fill(col.ink)),
        ),
      );
    if (id === "speak") {
      kids.push(
        shape(
          "bubble",
          { x: 0, y: I.bubble.y },
          rect(I.bubble.w, I.bubble.h, I.bubble.r),
          fill(col.ink),
        ),
      );
      kids.push(shape("tail", {}, polygon(I.tail), fill(col.ink)));
      for (const d of I.dots)
        kids.push(shape(`dot${d}`, { x: d, y: I.bubble.y }, ellipse(5.2), fill(col.fill)));
    }
    if (id === "read") {
      kids.push(shape("pageL", {}, polygon(I.left), fill(col.ink)));
      kids.push(shape("pageR", {}, polygon(I.right), fill(col.ink)));
    }
    if (id === "write") {
      kids.push(shape("pencil", {}, polygon(I.body), fill(col.ink)));
      kids.push(shape("tip", {}, polygon(I.tip), fill(INK.navy)));
    }
    const badge = `3:${70 + i}`;
    converters.push(
      range(`3:${75 + i}`, `DoneRange${i}`, 0.98, 1),
      glide(`3:${80 + i}`, `DoneFade${i}`, 0.35),
      group(badge, `Done${i}`, `3:${75 + i}`, `3:${80 + i}`),
    );
    kids.push(
      node("badge", { x: 27, y: -27, attrs: ` opacity="0"`, extra: bind(P[id], 18, badge) }, [
        shape("badgeDisc", {}, ellipse(20), fill(INK.navy)),
        shape(
          "tick",
          {},
          `<PointsPath name="Path"><StraightVertex x="-5" y="0"/><StraightVertex x="-1" y="4"/><StraightVertex x="5" y="-4"/></PointsPath>`,
          stroke(INK.white, 2.5, ` cap="round" join="round"`),
        ),
      ]),
    );
    paint.push(node(`station_${id}`, { x: st.x, y: st.y, id: `1:${20 + i}` }, kids));
  });

  // ---- animations
  const anims = [];
  for (let f = 0; f <= 4; f++) {
    const objs = COMPASS.stations.map((_, i) => {
      const on = f === i + 1;
      return (
        keyed(`1:${20 + i}`, { scaleX: hold(on ? 1.1 : 1), scaleY: hold(on ? 1.1 : 1) }) +
        keyed(`1:${30 + i}`, { opacity: hold(on ? 0.22 : 0) })
      );
    });
    anims.push(
      `<LinearAnimation loopValue="oneShot" duration="1" name="focus${f}" id="4:${10 + f}">${objs.join("")}</LinearAnimation>`,
    );
  }
  const bars = ICONS.listen.bars;
  anims.push(
    `<LinearAnimation loopValue="oneShot" duration="1" name="quiet" id="4:20">${bars.map((_, k) => keyed(`1:${60 + k}`, { scaleY: hold(1) })).join("")}</LinearAnimation>`,
  );
  const wave = [
    [1, 0.45, 1, 0.7, 1],
    [1, 0.7, 0.4, 0.9, 1],
    [1, 0.85, 0.5, 0.6, 1],
  ];
  anims.push(
    `<LinearAnimation loopValue="loop" duration="48" name="hearing" id="4:21">${bars
      .map((_, k) => keyed(`1:${60 + k}`, { scaleY: wave[k].map((v, j) => kf(v, j * 12)) }))
      .join("")}</LinearAnimation>`,
  );
  anims.push(
    `<LinearAnimation loopValue="oneShot" duration="1" name="rest" id="4:30">${keyed("1:2", { scaleX: hold(1), scaleY: hold(1) })}${keyed("1:3", { opacity: hold(0), scaleX: hold(1), scaleY: hold(1) })}</LinearAnimation>`,
  );
  const pop = [kf(1, 0), kf(1.18, 9), kf(0.95, 18), kf(1, 28, "hold")];
  anims.push(
    `<LinearAnimation loopValue="oneShot" duration="48" name="celebrate" id="4:31">${keyed("1:2", { scaleX: pop, scaleY: pop })}${keyed(
      "1:3",
      {
        opacity: [kf(0, 0, "linear"), kf(1, 8, "linear"), kf(1, 24, "linear"), kf(0, 48, "hold")],
        scaleX: [kf(0.85, 0, "linear"), kf(1.15, 48, "hold")],
        scaleY: [kf(0.85, 0, "linear"), kf(1.15, 48, "hold")],
      },
    )}</LinearAnimation>`,
  );

  // ---- state machine
  const focusAny = [0, 1, 2, 3, 4]
    .map(
      (f) =>
        `<StateTransition stateToId="5:${10 + f}" duration="180" enableEarlyExit="true">${numCond(P.focus, f)}</StateTransition>`,
    )
    .join("");
  const sm = `<StateMachine name="MlsCompass" id="5:1">
  <StateMachineLayer name="Focus" id="5:2">
    <AnyState x="0" y="-120">${focusAny}</AnyState>
    <ExitState x="200" y="-120"/>
    <EntryState x="0" y="0"><StateTransition stateToId="5:10"/></EntryState>
    ${[0, 1, 2, 3, 4].map((f) => `<AnimationState x="${160 * f}" y="120" animationId="4:${10 + f}" id="5:${10 + f}"/>`).join("\n    ")}
  </StateMachineLayer>
  <StateMachineLayer name="Audio" id="5:3">
    <AnyState x="0" y="-120"><StateTransition stateToId="5:21" duration="120" enableEarlyExit="true">${boolCond(P.audio, "true")}</StateTransition><StateTransition stateToId="5:20" duration="200" enableEarlyExit="true">${boolCond(P.audio, "false")}</StateTransition></AnyState>
    <ExitState x="200" y="-120"/>
    <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
    <AnimationState x="160" y="120" animationId="4:20" id="5:20"/>
    <AnimationState x="320" y="120" animationId="4:21" id="5:21"/>
  </StateMachineLayer>
  <StateMachineLayer name="Celebrate" id="5:4">
    <AnyState x="0" y="-120"><StateTransition stateToId="5:31" enableEarlyExit="true">${trigCond(P.celebrate)}</StateTransition></AnyState>
    <ExitState x="200" y="-120"/>
    <EntryState x="0" y="0"><StateTransition stateToId="5:30"/></EntryState>
    <AnimationState x="160" y="120" animationId="4:30" id="5:30"/>
    <AnimationState x="320" y="120" animationId="4:31" id="5:31"><StateTransition stateToId="5:30" enableExitTime="true" exitTimeIsPercetange="true" exitTime="100"/></AnimationState>
  </StateMachineLayer>
</StateMachine>`;

  const rml = `<Rive version="1" kind="fragment">
<!-- Math Literacy Studio Language Compass. GENERATED by scripts/rive/generate-mls-rml.mjs from
     access-practice-lab/src/mls/quest-art.js; do not edit by hand. Host: access-practice-lab/src/mls/quest-rive.js.
       listen, speak, read, write  number 0..1  finished share of that WIDA domain's station (quest-model.js)
       focus                       number 0..4  0 none, 1 listen, 2 speak, 3 read, 4 write (the station in view or hovered)
       audio                       boolean      true only while the page is really speaking the listening script
       celebrate                   trigger      fired once when all four stations are finished in this session -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:30" styleId="0:5" width="${w}" height="${h}" name="MlsCompass" id="0:1">
<LayoutComponentStyle name="MlsCompass Style" id="0:5"/>
${[...paint].reverse().join("\n")}
${sm}
${anims.join("\n")}
</Artboard>
${converters.join("\n")}
<ViewModel defaultInstanceId="2:30" name="MlsCompass" id="2:1">
${DOMAIN_ORDER.map((d) => `  <ViewModelPropertyNumber name="${d}" id="${P[d]}"/>`).join("\n")}
  <ViewModelPropertyNumber name="focus" id="${P.focus}"/>
  <ViewModelPropertyBoolean name="audio" id="${P.audio}"/>
  <ViewModelPropertyTrigger name="celebrate" id="${P.celebrate}"/>
  <ViewModelInstance exports="true" name="Default" id="2:30">
${DOMAIN_ORDER.map((d) => `    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="${P[d]}"/>`).join("\n")}
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="${P.focus}"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="${P.audio}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="${P.celebrate}"/>
  </ViewModelInstance>
</ViewModel>
</Rive>
`;
  const contract = {
    id: "mls-compass",
    artboard: "MlsCompass",
    stateMachine: "MlsCompass",
    purpose:
      "Math Literacy Studio Language Compass: four WIDA domain stations (Listen, Speak, Read, Write) around a math hub. Each ring fills with the share of that domain's Language Quest station the learner finished; one station lifts when it is in view; the listening bars move only while speech plays; the hub celebrates once when all four are done.",
    fallback:
      "Inline SVG compass drawn by compassSVG() in access-practice-lab/src/mls/quest-art.js (same geometry), inside a role=img host whose aria-label states each domain's progress in words, plus the visible station list.",
    usedBy: ["access-practice-lab/src/mls/quest-rive.js"],
    viewModel: {
      name: "MlsCompass",
      properties: {
        ...Object.fromEntries(
          DOMAIN_ORDER.map((d) => [
            d,
            {
              type: "number",
              range: [0, 1],
              source: `questValues(progress).${d} in access-practice-lab/src/mls/quest-model.js`,
            },
          ]),
        ),
        focus: {
          type: "number",
          range: [0, 4],
          source:
            "focusIndex(station) in quest-model.js: the station on screen, or the domain door hovered/focused on the landing and skill page",
        },
        audio: {
          type: "boolean",
          source:
            "true while speak() from access-practice-lab/src/speech.js is playing the listening script",
        },
        celebrate: {
          type: "trigger",
          source: "fired by the host when questComplete() turns true during this page session",
        },
      },
    },
  };
  write("mls-compass", "MlsCompass", rml, contract);
}

/* ================================================================================================ bridge */
function bridge() {
  const B = BRIDGE;
  const P = { progress: "2:2", wobble: "2:3", cross: "2:4" };
  const converters = [];
  const paint = [];
  paint.push(
    shape(
      "background",
      { x: B.w / 2, y: B.h / 2 },
      rect(B.w - 2, B.h - 2, 16),
      fill(INK.paper),
      stroke(INK.track, 2),
    ),
  );
  const waterW = B.right.x - B.left.w;
  paint.push(
    shape(
      "water",
      { x: B.left.w + waterW / 2, y: 129 },
      rect(waterW, 22),
      fill(DOMAIN_COLORS.listen.soft),
    ),
  );
  const cliffH = B.h - B.cliffTop - 8;
  paint.push(
    shape(
      "mathCliff",
      { x: B.left.x + 8 + (B.left.w - 8) / 2, y: B.cliffTop + cliffH / 2 },
      rect(B.left.w - 8, cliffH, 6),
      fill(INK.teal),
    ),
  );
  paint.push(
    shape(
      "wordsCliff",
      { x: B.right.x + (B.right.w - 8) / 2, y: B.cliffTop + cliffH / 2 },
      rect(B.right.w - 8, cliffH, 6),
      fill(INK.amber),
    ),
  );
  paint.push(shape("tapeA", { x: 27, y: 107 }, rect(14, 10, 2), fill(INK.white)));
  paint.push(shape("tapeB", { x: 43, y: 107 }, rect(14, 10, 2), fill(INK.white)));
  paint.push(shape("line1", { x: 324, y: 102 }, rect(36, 4, 2), fill(INK.navy)));
  paint.push(shape("line2", { x: 319, y: 110 }, rect(26, 4, 2), fill(INK.navy)));
  paint.push(shape("line3", { x: 322, y: 118 }, rect(32, 4, 2), fill(INK.navy)));
  paint.push(
    shape(
      "rope",
      {},
      segment(B.left.w, B.deckY - 14, B.right.x, B.deckY - 14),
      stroke(INK.line, 2),
    ),
  );

  const deck = [];
  for (let i = 0; i < B.slots; i++) {
    const p = plankRect(i);
    const cx = p.x + p.w / 2 - B.w / 2; // relative to the deck node at the artboard centre
    const cy = B.deckY + B.plankH / 2 - B.deckY;
    deck.push(
      shape(
        `slot${i}`,
        { x: cx, y: cy },
        rect(p.w, B.plankH, 3),
        fill(INK.white),
        stroke(INK.line, 1.5),
      ),
    );
    // a plank is lit once progress reaches its whole share (i+1)/slots; the fade covers the last half-plank only
    const lo = (i + 0.5) / B.slots;
    const hi = (i + 1) / B.slots - 0.0001;
    const conv = `3:${30 + i}`;
    converters.push(
      range(`3:${10 + i}`, `Plank${i}`, n(lo), n(hi)),
      glide(`3:${20 + i}`, `PlankFade${i}`, 0.3),
      group(conv, `PlankLit${i}`, `3:${10 + i}`, `3:${20 + i}`),
    );
    deck.push(
      shape(
        `plank${i}`,
        { x: cx, y: cy, attrs: ` opacity="0"`, extra: bind(P.progress, 18, conv) },
        rect(p.w, B.plankH, 3),
        fill(DOMAIN_COLORS.write.fill),
        stroke(INK.navy, 1.5),
      ),
    );
  }
  paint.push(node("deck", { x: B.w / 2, y: B.deckY, id: "1:2" }, deck));

  paint.push(
    node("walker", { x: B.walker.from, y: B.walker.y, id: "1:3" }, [
      shape("body", { x: 0, y: 14 }, rect(14, 10, 4), fill(INK.navy)),
      shape("head", {}, ellipse(16), fill(INK.navy)),
    ]),
  );
  // flag on the Words cliff, raised when the learner crosses
  paint.push(
    node("flag", { x: 344, y: 84, id: "1:4", attrs: ` scaleY="0.2" opacity="0"` }, [
      shape("pole", {}, segment(0, 0, 0, -34), stroke(INK.navy, 2)),
      shape(
        "cloth",
        {},
        polygon([
          [0, -34],
          [-18, -28],
          [0, -22],
        ]),
        fill(DOMAIN_COLORS.speak.fill),
      ),
    ]),
  );

  const anims = [];
  anims.push(
    `<LinearAnimation loopValue="oneShot" duration="1" name="rest" id="4:10">${keyed("1:3", { x: hold(B.walker.from), y: hold(B.walker.y) })}${keyed("1:4", { scaleY: hold(0.2), opacity: hold(0) })}</LinearAnimation>`,
  );
  const stepY = [];
  for (let k = 0; k <= 8; k++) stepY.push(kf(k % 2 ? B.walker.y - 5 : B.walker.y, k * 9, "linear"));
  anims.push(
    `<LinearAnimation loopValue="oneShot" duration="90" name="cross" id="4:11">${keyed("1:3", {
      x: [kf(B.walker.from, 0), kf(B.walker.to, 72, "hold")],
      y: stepY,
    })}${keyed("1:4", { scaleY: [kf(0.2, 0, "hold"), kf(0.2, 66), kf(1, 84, "hold")], opacity: [kf(0, 0, "hold"), kf(0, 64, "linear"), kf(1, 70, "hold")] })}</LinearAnimation>`,
  );
  anims.push(
    `<LinearAnimation loopValue="oneShot" duration="1" name="crossed" id="4:12">${keyed("1:3", { x: hold(B.walker.to), y: hold(B.walker.y) })}${keyed("1:4", { scaleY: hold(1), opacity: hold(1) })}</LinearAnimation>`,
  );
  anims.push(
    `<LinearAnimation loopValue="oneShot" duration="1" name="still" id="4:20">${keyed("1:2", { rotation: hold(0), y: hold(B.deckY) })}</LinearAnimation>`,
  );
  const rot = (d) => (d * Math.PI) / 180;
  anims.push(
    `<LinearAnimation loopValue="oneShot" duration="36" name="wobble" id="4:21">${keyed("1:2", {
      rotation: [
        kf(0, 0),
        kf(rot(-2.2), 6),
        kf(rot(1.8), 13),
        kf(rot(-1), 20),
        kf(rot(0.5), 27),
        kf(0, 36, "hold"),
      ],
      y: [kf(B.deckY, 0), kf(B.deckY + 3, 8), kf(B.deckY, 20, "hold")],
    })}</LinearAnimation>`,
  );

  const sm = `<StateMachine name="MlsBridge" id="5:1">
  <StateMachineLayer name="Walk" id="5:2">
    <AnyState x="0" y="-120"><StateTransition stateToId="5:11" enableEarlyExit="true">${trigCond(P.cross)}</StateTransition><StateTransition stateToId="5:10" duration="150" enableEarlyExit="true">${numCond(P.progress, 1, "lessThan")}</StateTransition></AnyState>
    <ExitState x="200" y="-120"/>
    <EntryState x="0" y="0"><StateTransition stateToId="5:10"/></EntryState>
    <AnimationState x="160" y="120" animationId="4:10" id="5:10"/>
    <AnimationState x="320" y="120" animationId="4:11" id="5:11"><StateTransition stateToId="5:12" enableExitTime="true" exitTimeIsPercetange="true" exitTime="100"/></AnimationState>
    <AnimationState x="480" y="120" animationId="4:12" id="5:12"/>
  </StateMachineLayer>
  <StateMachineLayer name="Wobble" id="5:3">
    <AnyState x="0" y="-120"><StateTransition stateToId="5:21" enableEarlyExit="true">${trigCond(P.wobble)}</StateTransition></AnyState>
    <ExitState x="200" y="-120"/>
    <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
    <AnimationState x="160" y="120" animationId="4:20" id="5:20"/>
    <AnimationState x="320" y="120" animationId="4:21" id="5:21"><StateTransition stateToId="5:20" enableExitTime="true" exitTimeIsPercetange="true" exitTime="100"/></AnimationState>
  </StateMachineLayer>
</StateMachine>`;

  const rml = `<Rive version="1" kind="fragment">
<!-- Math Literacy Studio Sentence Bridge. GENERATED by scripts/rive/generate-mls-rml.mjs from
     access-practice-lab/src/mls/quest-art.js; do not edit by hand. Host: access-practice-lab/src/mls/quest-rive.js.
       progress  number 0..1  tiles placed in the right order / all tiles (bridgeProgress() in quest-model.js); planks light whole
       wobble    trigger      the learner placed a tile that does not come next (checkTile() said no)
       cross     trigger      the sentence is complete and correct; the walker crosses from Math to Words -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:30" styleId="0:5" width="${B.w}" height="${B.h}" name="MlsBridge" id="0:1">
<LayoutComponentStyle name="MlsBridge Style" id="0:5"/>
${[...paint].reverse().join("\n")}
${sm}
${anims.join("\n")}
</Artboard>
${converters.join("\n")}
<ViewModel defaultInstanceId="2:30" name="MlsBridge" id="2:1">
  <ViewModelPropertyNumber name="progress" id="${P.progress}"/>
  <ViewModelPropertyTrigger name="wobble" id="${P.wobble}"/>
  <ViewModelPropertyTrigger name="cross" id="${P.cross}"/>
  <ViewModelInstance exports="true" name="Default" id="2:30">
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="${P.progress}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="${P.wobble}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="${P.cross}"/>
  </ViewModelInstance>
</ViewModel>
</Rive>
`;
  const contract = {
    id: "mls-bridge",
    artboard: "MlsBridge",
    stateMachine: "MlsBridge",
    purpose:
      "Math Literacy Studio Sentence Bridge (Language Quest, Write station): each phrase tile the learner puts in the right order lays planks from the Math cliff to the Words cliff; a tile in the wrong place wobbles the deck; the finished because-sentence walks the learner across.",
    fallback:
      "Inline SVG bridge drawn by bridgeSVG() in access-practice-lab/src/mls/quest-art.js (same geometry) plus the HTML sentence slots and the 'N of M phrases in place' readout.",
    usedBy: ["access-practice-lab/src/mls/quest-rive.js"],
    viewModel: {
      name: "MlsBridge",
      properties: {
        progress: {
          type: "number",
          range: [0, 1],
          source: "bridgeProgress(state) in access-practice-lab/src/mls/quest-model.js",
        },
        wobble: { type: "trigger", source: "fired when checkTile() rejects a tile" },
        cross: { type: "trigger", source: "fired when the sentence becomes complete" },
      },
    },
  };
  write("mls-bridge", "MlsBridge", rml, contract);
}

compass();
bridge();
