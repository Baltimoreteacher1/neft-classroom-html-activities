#!/usr/bin/env node
// Authors the four 2.5D isometric Rive domain studio state machines for thelanguagepage.com:
//   rive/studio-listening   2.5D Acoustic Resonance & Signal Stage
//   rive/studio-reading     2.5D Reading Atelier & Evidence Prism
//   rive/studio-speaking    2.5D Expression Amphitheater & Vocal Aura
//   rive/studio-writing     2.5D Composition Architect & Interlocking Discourse Monument
//
// Geometry and palette come directly from access-practice-lab/src/domain-studios/studio-art.js so the compiled
// .riv animations and the static HTML/SVG fallbacks share exact coordinates and palette tokens.
//
// Run:
//   node scripts/rive/generate-domain-studios-rml.mjs
//   for d in listening reading speaking writing; do rive rive/studio-$d --verify && rive inspect rive/studio-$d --summary; done
//   node scripts/rive/build-rive.mjs --publish

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  BEACON_SPOTS,
  DOMAIN_STUDIO_META,
  isoBoxFaces,
  STUDIO_BOX,
  STUDIO_INK,
} from "../../access-practice-lab/src/domain-studios/studio-art.js";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const argb = (hex) => `FF${hex.slice(1).toUpperCase()}`;
const n = (v) => Number(Number(v).toFixed(2));
const EASE = `<CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/>`;

const fill = (hex) =>
  `<Fill name="Fill"><SolidColor colorValue="${argb(hex)}" name="Color"/></Fill>`;
const stroke = (hex, t, extra = "") =>
  `<Stroke thickness="${n(t)}"${extra} name="Stroke"><SolidColor colorValue="${argb(hex)}" name="Color"/></Stroke>`;
const bind = (prop, key, conv) =>
  `<DataBindContext sourcePathIds="2:1-${prop}" propertyKey="${key}"${conv ? ` converterId="${conv}"` : ""}/>`;

const rect = (w, h, r = 0) =>
  `<Rectangle originX="0.5" originY="0.5" width="${n(w)}" height="${n(h)}"${r ? ` cornerRadiusTL="${n(r)}"` : ""} name="Path"/>`;
const ellipse = (w, h = w) =>
  `<Ellipse originX="0.5" originY="0.5" width="${n(w)}" height="${n(h)}" name="Path"/>`;
const polygon = (pts) =>
  `<PointsPath isClosed="true" name="Path">${pts.map(([x, y]) => `<StraightVertex x="${n(x)}" y="${n(y)}"/>`).join("")}</PointsPath>`;
const segment = (x1, y1, x2, y2) =>
  `<PointsPath name="Path"><StraightVertex x="${n(x1)}" y="${n(y1)}"/><StraightVertex x="${n(x2)}" y="${n(y2)}"/></PointsPath>`;

const shape = (name, { x = 0, y = 0, id, extra = "", attrs = "" } = {}, ...children) =>
  `<Shape x="${n(x)}" y="${n(y)}"${attrs} name="${name}"${id ? ` id="${id}"` : ""}>${extra}${children.join("")}</Shape>`;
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
  `<DataConverterRangeMapper minInput="${n(inMin)}" maxInput="${n(inMax)}" minOutput="${n(outMin)}" maxOutput="${n(outMax)}" clampLower="true" clampUpper="true" name="${name}" id="${id}"/>`;
const glide = (id, name, s = 0.45) =>
  `<DataConverterInterpolator interpolationType="cubic" duration="${s}" name="${name}" id="${id}">${EASE}</DataConverterInterpolator>`;
const group = (id, name, ...items) =>
  `<DataConverterGroup name="${name}" id="${id}">${items.map((c) => `<DataConverterGroupItem converterId="${c}"/>`).join("")}</DataConverterGroup>`;

/** Builds a 3-face isometric box as an array of 3 RML <Shape> items (left, right, top) relative to origin (ox, oy). */
function isoBoxShapes(
  prefix,
  faces,
  {
    topFill,
    leftFill,
    rightFill,
    strokeHex = STUDIO_INK.navy,
    sw = 1.6,
    ox = 0,
    oy = 0,
    attrs = "",
    extra = "",
  },
) {
  const shift = (pts) => pts.map(([x, y]) => [x - ox, y - oy]);
  return [
    shape(
      `${prefix}_left`,
      { attrs, extra },
      polygon(shift(faces.left)),
      fill(leftFill),
      stroke(strokeHex, sw, ` join="round"`),
    ),
    shape(
      `${prefix}_right`,
      { attrs, extra },
      polygon(shift(faces.right)),
      fill(rightFill),
      stroke(strokeHex, sw, ` join="round"`),
    ),
    shape(
      `${prefix}_top`,
      { attrs, extra },
      polygon(shift(faces.top)),
      fill(topFill),
      stroke(strokeHex, sw, ` join="round"`),
    ),
  ];
}

function writeProject(id, artboard, rml, contract) {
  const dir = join(ROOT, "rive", id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "rive.yaml"), `name: ${id}\nmain: ${artboard}\n`);
  writeFileSync(join(dir, `${id}.rml`), rml);
  writeFileSync(join(dir, "contract.json"), `${JSON.stringify(contract, null, 2)}\n`);
  console.log(`wrote rive/${id}/{rive.yaml,${id}.rml,contract.json}`);
}

/** Shared base stage plinth, isometric progress perimeter ring, and back/front corner 3D beacons. */
function buildBaseStage({ domain, progressProp, converters, paint }) {
  const { w, h } = STUDIO_BOX;
  const meta = DOMAIN_STUDIO_META[domain];

  // Atmospheric studio card backdrop + soft horizon halo + ground shadow
  paint.push(
    shape(
      "cardBg",
      { x: w / 2, y: h / 2 },
      rect(w - 2, h - 2, 18),
      fill(STUDIO_INK.paper),
      stroke(STUDIO_INK.line, 1.8),
    ),
    shape("horizonGlow", { x: 180, y: 82 }, ellipse(248, 108), fill(meta.soft)),
    shape("floorShadow", { x: 180, y: 176 }, ellipse(264, 42), fill(STUDIO_INK.track)),
  );

  // 3D Isometric Studio Plinth
  const plinth = isoBoxFaces({ u: 0, v: 4, z: 0, wu: 168, wv: 136, h: 14, cy: 138 });
  const inner = isoBoxFaces({ u: 0, v: 4, z: 14, wu: 146, wv: 116, h: 2, cy: 138 });
  paint.push(
    ...isoBoxShapes("plinth", plinth, {
      topFill: STUDIO_INK.cream,
      leftFill: "#D5E2EC",
      rightFill: "#BCCFDE",
    }),
    ...isoBoxShapes("innerFloor", inner, {
      topFill: meta.soft,
      leftFill: STUDIO_INK.track,
      rightFill: STUDIO_INK.line,
      sw: 1.1,
    }),
  );

  // Isometric progress halo ellipse around the central monument
  paint.push(
    shape("haloTrack", { x: 180, y: 128 }, ellipse(188, 88), stroke(STUDIO_INK.line, 3.5)),
  );
  converters.push(
    range("3:1", "ProgRange", 0, 1),
    glide("3:2", "ProgGlide", 0.5),
    group("3:3", "ProgTrim", "3:1", "3:2"),
  );
  paint.push(
    shape(
      "haloFill",
      { x: 180, y: 128, attrs: ` rotation="-1.5707964"` },
      ellipse(188, 88),
      `<Stroke thickness="4.5" cap="round" name="Stroke"><SolidColor colorValue="${argb(meta.accent)}" name="Color"/><TrimPath start="0" end="0" name="Trim">${bind(progressProp, 115, "3:3")}</TrimPath></Stroke>`,
    ),
  );

  const frontBeacons = [];
  // 4 Corner Isometric 3D Beacons (back beacons paint before central monument; front beacons paint after!)
  BEACON_SPOTS.forEach((spot, i) => {
    const basePed = isoBoxFaces({ u: spot.u, v: spot.v, z: 16, wu: 20, wv: 20, h: 10, cy: 138 });
    const litPed = isoBoxFaces({ u: spot.u, v: spot.v, z: 16, wu: 20, wv: 20, h: 17, cy: 138 });
    const [gx, gy] = litPed.centerTop;
    const lo = i * 0.25 + 0.05;
    const hi = (i + 1) * 0.25;
    const rId = `3:${10 + i}`;
    const gId = `3:${15 + i}`;
    const cId = `3:${20 + i}`;
    converters.push(
      range(rId, `BeaconR${i}`, lo, hi),
      glide(gId, `BeaconG${i}`, 0.35),
      group(cId, `BeaconC${i}`, rId, gId),
    );

    const beaconNode = node(`beacon_${i}`, { x: gx, y: gy, id: `1:${10 + i}` }, [
      ...isoBoxShapes(`bBase${i}`, basePed, {
        topFill: STUDIO_INK.white,
        leftFill: "#CBD6E0",
        rightFill: "#B4C3D0",
        ox: gx,
        oy: gy,
      }),
      node(`bLitWrap${i}`, { attrs: ` opacity="0"`, extra: bind(progressProp, 18, cId) }, [
        ...isoBoxShapes(`bLit${i}`, litPed, {
          topFill: STUDIO_INK.amber,
          leftFill: meta.accent,
          rightFill: meta.accentDark,
          ox: gx,
          oy: gy,
        }),
        shape(
          `bGem${i}`,
          { x: 0, y: -11 },
          polygon([
            [0, -8],
            [7, 0],
            [0, 8],
            [-7, 0],
          ]),
          fill(STUDIO_INK.amber),
          stroke(STUDIO_INK.navy, 1.6, ` join="round"`),
        ),
      ]),
    ]);
    if (spot.front) frontBeacons.push(beaconNode);
    else paint.push(beaconNode);
  });

  // Burst rays node (id 1:90) triggered on milestone/solve
  const rays = [];
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    rays.push(segment(Math.cos(a) * 44, Math.sin(a) * 26, Math.cos(a) * 68, Math.sin(a) * 40));
  }
  const finishForeground = () => {
    paint.push(...frontBeacons);
    paint.push(
      node("burst", { x: 180, y: 92, id: "1:90", attrs: ` opacity="0"` }, [
        shape("burstRays", {}, ...rays, stroke(STUDIO_INK.amber, 3.6, ` cap="round"`)),
      ]),
    );
  };
  return finishForeground;
}

function buildStandardStateMachine({
  name,
  stageProp,
  activeProp,
  triggerProp,
  stagePoses,
  activeAnim,
  restActiveAnim,
  burstTargetId = "1:50",
}) {
  const anims = [];
  // Stage poses 0..3
  for (let s = 0; s <= 3; s++) {
    anims.push(
      `<LinearAnimation loopValue="oneShot" duration="1" name="stage${s}" id="4:${10 + s}">${stagePoses(s)}</LinearAnimation>`,
    );
  }
  // Active loop vs calm rest
  anims.push(
    `<LinearAnimation loopValue="oneShot" duration="1" name="idleRest" id="4:20">${restActiveAnim}</LinearAnimation>`,
    `<LinearAnimation loopValue="loop" duration="60" name="activeLoop" id="4:21">${activeAnim}</LinearAnimation>`,
  );
  // Burst celebration one-shot
  const pop = [kf(1, 0), kf(1.14, 10), kf(0.97, 20), kf(1, 32, "hold")];
  anims.push(
    `<LinearAnimation loopValue="oneShot" duration="1" name="burstRest" id="4:30">${keyed(burstTargetId, { scaleX: hold(1), scaleY: hold(1) })}${keyed("1:90", { opacity: hold(0), scaleX: hold(0.85), scaleY: hold(0.85) })}</LinearAnimation>`,
    `<LinearAnimation loopValue="oneShot" duration="48" name="burstPop" id="4:31">${keyed(burstTargetId, { scaleX: pop, scaleY: pop })}${keyed(
      "1:90",
      {
        opacity: [kf(0, 0, "linear"), kf(1, 8, "linear"), kf(1, 24, "linear"), kf(0, 48, "hold")],
        scaleX: [kf(0.82, 0, "linear"), kf(1.22, 48, "hold")],
        scaleY: [kf(0.82, 0, "linear"), kf(1.22, 48, "hold")],
      },
    )}</LinearAnimation>`,
  );

  const stageAny = [0, 1, 2, 3]
    .map(
      (s) =>
        `<StateTransition stateToId="5:${10 + s}" duration="220" enableEarlyExit="true">${numCond(stageProp, s)}</StateTransition>`,
    )
    .join("");

  const sm = `<StateMachine name="${name}" id="5:1">
  <StateMachineLayer name="StageLayer" id="5:2">
    <AnyState x="0" y="-120">${stageAny}</AnyState>
    <ExitState x="200" y="-120"/>
    <EntryState x="0" y="0"><StateTransition stateToId="5:10"/></EntryState>
    ${[0, 1, 2, 3].map((s) => `<AnimationState x="${150 * s}" y="120" animationId="4:${10 + s}" id="5:${10 + s}"/>`).join("\n    ")}
  </StateMachineLayer>
  <StateMachineLayer name="ActiveLayer" id="5:3">
    <AnyState x="0" y="-120"><StateTransition stateToId="5:21" duration="150" enableEarlyExit="true">${boolCond(activeProp, "true")}</StateTransition><StateTransition stateToId="5:20" duration="200" enableEarlyExit="true">${boolCond(activeProp, "false")}</StateTransition></AnyState>
    <ExitState x="200" y="-120"/>
    <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
    <AnimationState x="150" y="120" animationId="4:20" id="5:20"/>
    <AnimationState x="300" y="120" animationId="4:21" id="5:21"/>
  </StateMachineLayer>
  <StateMachineLayer name="BurstLayer" id="5:4">
    <AnyState x="0" y="-120"><StateTransition stateToId="5:31" enableEarlyExit="true">${trigCond(triggerProp)}</StateTransition></AnyState>
    <ExitState x="200" y="-120"/>
    <EntryState x="0" y="0"><StateTransition stateToId="5:30"/></EntryState>
    <AnimationState x="150" y="120" animationId="4:30" id="5:30"/>
    <AnimationState x="300" y="120" animationId="4:31" id="5:31"><StateTransition stateToId="5:30" enableExitTime="true" exitTimeIsPercetange="true" exitTime="100"/></AnimationState>
  </StateMachineLayer>
</StateMachine>`;

  return { anims, sm };
}

/* ============================================================================
 * 1. STUDIO LISTENING — 2.5D Acoustic Resonance & Signal Stage
 * ========================================================================== */
function buildListening() {
  const P = { progress: "2:2", stage: "2:3", playing: "2:4", pulse: "2:5" };
  const converters = [];
  const paint = [];
  const finishForeground = buildBaseStage({
    domain: "Listening",
    progressProp: P.progress,
    converters,
    paint,
  });

  // 3 concentric isometric acoustic wave ellipses on the floor
  [0, 1, 2].forEach((i) => {
    const rx = (38 + i * 22) * 2.1;
    const ry = (38 + i * 22) * 0.95;
    paint.push(
      shape(
        `wave_${i}`,
        { x: 180, y: 124, id: `1:${30 + i}`, attrs: ` opacity="0.28"` },
        ellipse(rx, ry),
        stroke(i === 1 ? STUDIO_INK.amber : STUDIO_INK.teal, 2.4),
      ),
    );
  });

  // Central 3D Acoustic Tower Monument (node 1:50) + Rising Apex Crown (node 1:51)
  const tower = isoBoxFaces({ u: 0, v: 2, z: 16, wu: 44, wv: 44, h: 48, cy: 138 });
  const [tx, ty] = tower.centerTop;
  const crown = isoBoxFaces({ u: 0, v: 2, z: 64, wu: 28, wv: 28, h: 12, cy: 138 });

  paint.push(
    node("acousticMonument", { x: tx, y: ty, id: "1:50" }, [
      ...isoBoxShapes("tower", tower, {
        topFill: STUDIO_INK.teal,
        leftFill: STUDIO_INK.navy,
        rightFill: STUDIO_INK.tealDark,
        ox: tx,
        oy: ty,
      }),
      shape(
        "speakerConeOuter",
        { x: -10, y: 24 },
        ellipse(18, 22),
        fill(STUDIO_INK.amber),
        stroke(STUDIO_INK.navy, 1.8),
      ),
      shape("speakerConeInner", { x: -10, y: 24 }, ellipse(8, 10), fill(STUDIO_INK.navy)),
      shape(
        "speakerRightCone",
        { x: 11, y: 24 },
        ellipse(14, 18),
        fill(STUDIO_INK.cream),
        stroke(STUDIO_INK.navy, 1.6),
      ),
      node("apexCrown", { x: 0, y: 0, id: "1:51" }, [
        ...isoBoxShapes("crown", crown, {
          topFill: STUDIO_INK.amber,
          leftFill: STUDIO_INK.amberDark,
          rightFill: STUDIO_INK.navy,
          ox: tx,
          oy: ty,
        }),
      ]),
    ]),
  );
  finishForeground();

  const { anims, sm } = buildStandardStateMachine({
    name: "StudioListening",
    stageProp: P.stage,
    activeProp: P.playing,
    triggerProp: P.pulse,
    stagePoses: (s) =>
      keyed("1:51", {
        y: hold(s >= 3 ? -10 : s === 1 ? -4 : 0),
        scaleX: hold(s >= 3 ? 1.12 : 1),
        scaleY: hold(s >= 3 ? 1.12 : 1),
      }),
    restActiveAnim:
      [0, 1, 2]
        .map((i) =>
          keyed(`1:${30 + i}`, {
            scaleX: hold(1),
            scaleY: hold(1),
            opacity: hold(0.26 - i * 0.06),
          }),
        )
        .join("") + keyed("1:50", { y: hold(ty) }),
    activeAnim:
      [0, 1, 2]
        .map((i) =>
          keyed(`1:${30 + i}`, {
            scaleX: [kf(0.86, 0), kf(1.18, 30), kf(0.86, 60)],
            scaleY: [kf(0.86, 0), kf(1.18, 30), kf(0.86, 60)],
            opacity: [kf(0.18, 0), kf(0.75 - i * 0.16, 24), kf(0.18, 60)],
          }),
        )
        .join("") +
      keyed("1:50", {
        y: [kf(ty, 0), kf(ty - 4, 30), kf(ty, 60)],
      }),
  });

  const rml = `<Rive version="1" kind="fragment">
<!-- 2.5D Isometric Listening Studio Stage. GENERATED by scripts/rive/generate-domain-studios-rml.mjs. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:30" styleId="0:5" width="${STUDIO_BOX.w}" height="${STUDIO_BOX.h}" name="StudioListening" id="0:1">
<LayoutComponentStyle name="StudioListening Style" id="0:5"/>
${[...paint].reverse().join("\n")}
${sm}
${anims.join("\n")}
</Artboard>
${converters.join("\n")}
<ViewModel defaultInstanceId="2:30" name="StudioListening" id="2:1">
  <ViewModelPropertyNumber name="progress" id="${P.progress}"/>
  <ViewModelPropertyNumber name="stage" id="${P.stage}"/>
  <ViewModelPropertyBoolean name="playing" id="${P.playing}"/>
  <ViewModelPropertyTrigger name="pulse" id="${P.pulse}"/>
  <ViewModelInstance exports="true" name="Default" id="2:30">
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="${P.progress}"/>
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="${P.stage}"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="${P.playing}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="${P.pulse}"/>
  </ViewModelInstance>
</ViewModel>
</Rive>
`;

  const contract = {
    id: "studio-listening",
    artboard: "StudioListening",
    stateMachine: "StudioListening",
    purpose:
      "2.5D isometric Acoustic Resonance & Signal Stage for Listening studios and lab activities on thelanguagepage.com. Lights four isometric 3D signal beacons (Context, Signal Clue, Key Detail, Outcome) as the student plays audio, notes clues, and checks comprehension; ripples acoustic floor rings only while audio is playing.",
    fallback:
      "Deterministic 2.5D isometric SVG drawn by studioFallbackSVG('Listening') in access-practice-lab/src/domain-studios/studio-art.js alongside visible HTML stage status pills and keyboard controls.",
    usedBy: ["access-practice-lab/src/domain-studios/studio-rive.js"],
    viewModel: {
      name: "StudioListening",
      properties: {
        progress: {
          type: "number",
          range: [0, 1],
          source:
            "Computed by host listening studio/activity model from audio plays, clue tags, and verified items (0..1)",
        },
        stage: {
          type: "number",
          range: [0, 3],
          source:
            "Host listening phase: 0 ready, 1 listening/clues active, 2 hint/recheck, 3 outcome unlocked",
        },
        playing: {
          type: "boolean",
          source: "true only while speech/audio playback is actively running on the page",
        },
        pulse: {
          type: "trigger",
          source: "Fired by the host when a signal clue is tagged or a listening check succeeds",
        },
      },
    },
  };
  writeProject("studio-listening", "StudioListening", rml, contract);
}

/* ============================================================================
 * 2. STUDIO READING — 2.5D Reading Atelier & Evidence Prism
 * ========================================================================== */
function buildReading() {
  const P = { progress: "2:2", stage: "2:3", scanning: "2:4", unlock: "2:5" };
  const converters = [];
  const paint = [];
  const finishForeground = buildBaseStage({
    domain: "Reading",
    progressProp: P.progress,
    converters,
    paint,
  });

  // Central Reading Monument (1:50): 3 Rising Evidence Pillars (1:60..62), Keystone Arch (1:51), Open 3D Folio Codex, Gliding Lens (1:52)
  const desk = isoBoxFaces({ u: 0, v: 10, z: 16, wu: 84, wv: 58, h: 12, cy: 138 });
  const pageL = isoBoxFaces({ u: -20, v: 10, z: 28, wu: 36, wv: 46, h: 6, cy: 138 });
  const pageR = isoBoxFaces({ u: 20, v: 10, z: 28, wu: 36, wv: 46, h: 6, cy: 138 });
  const [dx, dy] = desk.centerTop;

  const pillarNodes = [-34, 0, 34].map((u, idx) => {
    const pFaces = isoBoxFaces({ u, v: -24, z: 16, wu: 18, wv: 18, h: 32, cy: 138 });
    const [px, py] = pFaces.centerTop;
    const rId = `3:${40 + idx}`;
    const gId = `3:${45 + idx}`;
    const cId = `3:${50 + idx}`;
    converters.push(
      range(rId, `PillarR${idx}`, idx * 0.28 + 0.1, (idx + 1) * 0.32),
      glide(gId, `PillarG${idx}`, 0.4),
      group(cId, `PillarC${idx}`, rId, gId),
    );
    return node(`pillar_${idx}`, { x: px - dx, y: py - dy, id: `1:${60 + idx}` }, [
      ...isoBoxShapes(`pBase${idx}`, pFaces, {
        topFill: STUDIO_INK.cream,
        leftFill: "#CBD8E3",
        rightFill: "#B0C2D1",
        ox: px,
        oy: py,
      }),
      node(`pLit${idx}`, { attrs: ` opacity="0"`, extra: bind(P.progress, 18, cId) }, [
        ...isoBoxShapes(`pGold${idx}`, pFaces, {
          topFill: STUDIO_INK.amber,
          leftFill: STUDIO_INK.teal,
          rightFill: STUDIO_INK.tealDark,
          ox: px,
          oy: py,
        }),
      ]),
    ]);
  });

  const keystone = isoBoxFaces({ u: 0, v: -24, z: 54, wu: 74, wv: 20, h: 11, cy: 138 });
  const [kx, ky] = keystone.centerTop;

  paint.push(
    node("readingAtelier", { x: dx, y: dy, id: "1:50" }, [
      ...pillarNodes,
      node("keystoneArch", { x: kx - dx, y: ky - dy, id: "1:51" }, [
        ...isoBoxShapes("arch", keystone, {
          topFill: STUDIO_INK.amber,
          leftFill: STUDIO_INK.navy,
          rightFill: STUDIO_INK.tealDark,
          ox: kx,
          oy: ky,
        }),
      ]),
      ...isoBoxShapes("desk", desk, {
        topFill: STUDIO_INK.navy,
        leftFill: STUDIO_INK.navyDeep,
        rightFill: "#23476B",
        ox: dx,
        oy: dy,
      }),
      ...isoBoxShapes("pageL", pageL, {
        topFill: STUDIO_INK.cream,
        leftFill: "#E8E2D2",
        rightFill: "#DDD5C1",
        ox: dx,
        oy: dy,
      }),
      ...isoBoxShapes("pageR", pageR, {
        topFill: STUDIO_INK.cream,
        leftFill: "#E8E2D2",
        rightFill: "#DDD5C1",
        ox: dx,
        oy: dy,
      }),
      shape("evHighlightL", { x: -18, y: -4 }, rect(18, 4, 2), fill(STUDIO_INK.amber)),
      shape("evHighlightR", { x: 18, y: -2 }, rect(20, 4, 2), fill(STUDIO_INK.teal)),
      node("languageLens", { x: -16, y: -14, id: "1:52" }, [
        shape(
          "lensHandle",
          {},
          segment(8, 8, 17, 17),
          stroke(STUDIO_INK.navy, 3.2, ` cap="round"`),
        ),
        shape("lensRim", {}, ellipse(20, 20), fill("#E6F6F5"), stroke(STUDIO_INK.tealDark, 2.6)),
      ]),
    ]),
  );
  finishForeground();

  const { anims, sm } = buildStandardStateMachine({
    name: "StudioReading",
    stageProp: P.stage,
    activeProp: P.scanning,
    triggerProp: P.unlock,
    stagePoses: (s) =>
      keyed("1:51", {
        y: hold(ky - dy - (s >= 3 ? 8 : s >= 1 ? 3 : 0)),
        scaleX: hold(s >= 3 ? 1.08 : 1),
        scaleY: hold(s >= 3 ? 1.08 : 1),
      }),
    restActiveAnim: keyed("1:52", { x: hold(-16), y: hold(-14) }),
    activeAnim: keyed("1:52", {
      x: [kf(-22, 0), kf(22, 30), kf(-22, 60)],
      y: [kf(-14, 0), kf(-8, 15), kf(-16, 45), kf(-14, 60)],
    }),
  });

  const rml = `<Rive version="1" kind="fragment">
<!-- 2.5D Isometric Reading Atelier & Evidence Prism. GENERATED by scripts/rive/generate-domain-studios-rml.mjs. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:30" styleId="0:5" width="${STUDIO_BOX.w}" height="${STUDIO_BOX.h}" name="StudioReading" id="0:1">
<LayoutComponentStyle name="StudioReading Style" id="0:5"/>
${[...paint].reverse().join("\n")}
${sm}
${anims.join("\n")}
</Artboard>
${converters.join("\n")}
<ViewModel defaultInstanceId="2:30" name="StudioReading" id="2:1">
  <ViewModelPropertyNumber name="progress" id="${P.progress}"/>
  <ViewModelPropertyNumber name="stage" id="${P.stage}"/>
  <ViewModelPropertyBoolean name="scanning" id="${P.scanning}"/>
  <ViewModelPropertyTrigger name="unlock" id="${P.unlock}"/>
  <ViewModelInstance exports="true" name="Default" id="2:30">
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="${P.progress}"/>
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="${P.stage}"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="${P.scanning}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="${P.unlock}"/>
  </ViewModelInstance>
</ViewModel>
</Rive>
`;

  const contract = {
    id: "studio-reading",
    artboard: "StudioReading",
    stateMachine: "StudioReading",
    purpose:
      "2.5D isometric Reading Atelier & Evidence Prism for Reading studios, Reading Room, and Reading lab activities on thelanguagepage.com. Raises and illuminates three 3D evidence pillars under a golden keystone arch over an open folio codex as the learner reads, pins text evidence, and verifies comprehension.",
    fallback:
      "Deterministic 2.5D isometric SVG drawn by studioFallbackSVG('Reading') in access-practice-lab/src/domain-studios/studio-art.js alongside semantic passage/evidence controls.",
    usedBy: ["access-practice-lab/src/domain-studios/studio-rive.js"],
    viewModel: {
      name: "StudioReading",
      properties: {
        progress: {
          type: "number",
          range: [0, 1],
          source:
            "Computed by host reading model from passage completion, pinned evidence sentences, and verified questions (0..1)",
        },
        stage: {
          type: "number",
          range: [0, 3],
          source:
            "Host reading phase: 0 reading, 1 evidence pinned, 2 recheck text clue, 3 keystone idea verified",
        },
        scanning: {
          type: "boolean",
          source: "true while evidence pin-mode, annotation tool, or Language X-Ray lens is active",
        },
        unlock: {
          type: "trigger",
          source: "Fired by the host when an evidence slot or comprehension check is verified",
        },
      },
    },
  };
  writeProject("studio-reading", "StudioReading", rml, contract);
}

/* ============================================================================
 * 3. STUDIO SPEAKING — 2.5D Expression Amphitheater & Vocal Aura
 * ========================================================================== */
function buildSpeaking() {
  const P = { progress: "2:2", stage: "2:3", speaking: "2:4", energy: "2:5", celebrate: "2:6" };
  const converters = [];
  const paint = [];
  const finishForeground = buildBaseStage({
    domain: "Speaking",
    progressProp: P.progress,
    converters,
    paint,
  });

  const tier1 = isoBoxFaces({ u: 0, v: 4, z: 16, wu: 92, wv: 72, h: 10, cy: 138 });
  const tier2 = isoBoxFaces({ u: 0, v: 4, z: 26, wu: 58, wv: 46, h: 12, cy: 138 });
  const pod = isoBoxFaces({ u: 0, v: 4, z: 38, wu: 26, wv: 26, h: 26, cy: 138 });
  const [mx, my] = pod.centerTop;

  converters.push(
    range("3:60", "EnergyR", 0, 1, 0.2, 1),
    glide("3:61", "EnergyG", 0.18),
    group("3:62", "EnergyC", "3:60", "3:61"),
  );

  const auraNodes = [0, 1, 2].map((i) =>
    shape(
      `aura_${i}`,
      {
        x: 0,
        y: -14,
        id: `1:${70 + i}`,
        attrs: ` opacity="0.3"`,
        extra: bind(P.energy, 18, "3:62"),
      },
      ellipse(34 + i * 20, 22 + i * 13),
      stroke(i === 1 ? STUDIO_INK.amber : STUDIO_INK.coral, 2.5),
    ),
  );

  paint.push(
    node("speakingAmphitheater", { x: mx, y: my, id: "1:50" }, [
      ...isoBoxShapes("tier1", tier1, {
        topFill: STUDIO_INK.coralSoft,
        leftFill: "#E6C7BA",
        rightFill: "#D5AE9E",
        ox: mx,
        oy: my,
      }),
      ...isoBoxShapes("tier2", tier2, {
        topFill: STUDIO_INK.amberSoft,
        leftFill: STUDIO_INK.coral,
        rightFill: "#9E4326",
        ox: mx,
        oy: my,
      }),
      ...isoBoxShapes("podium", pod, {
        topFill: STUDIO_INK.navy,
        leftFill: STUDIO_INK.navyDeep,
        rightFill: "#264B70",
        ox: mx,
        oy: my,
      }),
      ...auraNodes,
      node("micHead", { x: 0, y: -12, id: "1:51" }, [
        shape("micStem", {}, segment(0, 12, 0, 2), stroke(STUDIO_INK.navy, 3, ` cap="round"`)),
        shape(
          "micCapsule",
          { x: 0, y: -8 },
          rect(15, 22, 7.5),
          fill(STUDIO_INK.coral),
          stroke(STUDIO_INK.navy, 2),
        ),
        shape("micGrille", { x: 0, y: -11 }, rect(9, 3, 1.5), fill(STUDIO_INK.amber)),
      ]),
    ]),
  );
  finishForeground();

  const { anims, sm } = buildStandardStateMachine({
    name: "StudioSpeaking",
    stageProp: P.stage,
    activeProp: P.speaking,
    triggerProp: P.celebrate,
    stagePoses: (s) =>
      keyed("1:51", {
        y: hold(-12 - (s >= 3 ? 6 : s >= 1 ? 2 : 0)),
        scaleX: hold(s >= 3 ? 1.1 : 1),
        scaleY: hold(s >= 3 ? 1.1 : 1),
      }),
    restActiveAnim: [0, 1, 2]
      .map((i) => keyed(`1:${70 + i}`, { scaleX: hold(1), scaleY: hold(1) }))
      .join(""),
    activeAnim: [0, 1, 2]
      .map((i) =>
        keyed(`1:${70 + i}`, {
          scaleX: [kf(0.88, 0), kf(1.2 + i * 0.05, 30), kf(0.88, 60)],
          scaleY: [kf(0.88, 0), kf(1.2 + i * 0.05, 30), kf(0.88, 60)],
        }),
      )
      .join(""),
  });

  const rml = `<Rive version="1" kind="fragment">
<!-- 2.5D Isometric Expression Amphitheater. GENERATED by scripts/rive/generate-domain-studios-rml.mjs. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:30" styleId="0:5" width="${STUDIO_BOX.w}" height="${STUDIO_BOX.h}" name="StudioSpeaking" id="0:1">
<LayoutComponentStyle name="StudioSpeaking Style" id="0:5"/>
${[...paint].reverse().join("\n")}
${sm}
${anims.join("\n")}
</Artboard>
${converters.join("\n")}
<ViewModel defaultInstanceId="2:30" name="StudioSpeaking" id="2:1">
  <ViewModelPropertyNumber name="progress" id="${P.progress}"/>
  <ViewModelPropertyNumber name="stage" id="${P.stage}"/>
  <ViewModelPropertyBoolean name="speaking" id="${P.speaking}"/>
  <ViewModelPropertyNumber name="energy" id="${P.energy}"/>
  <ViewModelPropertyTrigger name="celebrate" id="${P.celebrate}"/>
  <ViewModelInstance exports="true" name="Default" id="2:30">
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="${P.progress}"/>
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="${P.stage}"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="${P.speaking}"/>
    <ViewModelInstanceNumber propertyValue="0.2" viewModelPropertyId="${P.energy}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="${P.celebrate}"/>
  </ViewModelInstance>
</ViewModel>
</Rive>
`;

  const contract = {
    id: "studio-speaking",
    artboard: "StudioSpeaking",
    stateMachine: "StudioSpeaking",
    purpose:
      "2.5D isometric Expression Amphitheater for Speaking Studio, Context Lab Speaking, and Speaking lab activities on thelanguagepage.com. Lights four 3D speech beacons (Plan Idea, Key Words, Speak & Record, Self-Check) and animates harmonic vocal aura rings while the learner speaks, records, or listens to a partner.",
    fallback:
      "Deterministic 2.5D isometric SVG drawn by studioFallbackSVG('Speaking') in access-practice-lab/src/domain-studios/studio-art.js paired with keyboard/typed and non-microphone speaking options.",
    usedBy: ["access-practice-lab/src/domain-studios/studio-rive.js"],
    viewModel: {
      name: "StudioSpeaking",
      properties: {
        progress: {
          type: "number",
          range: [0, 1],
          source:
            "Computed by host speaking model from plan slots, word pins, takes/turns, and self-check items (0..1)",
        },
        stage: {
          type: "number",
          range: [0, 3],
          source:
            "Host speaking phase: 0 plan, 1 rehearse/words, 2 record/converse, 3 self-checked/complete",
        },
        speaking: {
          type: "boolean",
          source: "true while recording microphone is open or model/partner speech is playing",
        },
        energy: {
          type: "number",
          range: [0, 1],
          source:
            "Smoothed microphone loudness envelope (0..1) or active rehearsal level computed on device",
        },
        celebrate: {
          type: "trigger",
          source: "Fired by the host when a speaking take, turn, or self-check completes",
        },
      },
    },
  };
  writeProject("studio-speaking", "StudioSpeaking", rml, contract);
}

/* ============================================================================
 * 4. STUDIO WRITING — 2.5D Composition Architect & Discourse Monument
 * ========================================================================== */
function buildWriting() {
  const P = { progress: "2:2", stage: "2:3", drafting: "2:4", build: "2:5" };
  const converters = [];
  const paint = [];
  const finishForeground = buildBaseStage({
    domain: "Writing",
    progressProp: P.progress,
    converters,
    paint,
  });

  const baseClaim = isoBoxFaces({ u: 0, v: 8, z: 16, wu: 92, wv: 64, h: 14, cy: 138 });
  const [bx, by] = baseClaim.centerTop;
  const colL = isoBoxFaces({ u: -26, v: 8, z: 30, wu: 26, wv: 26, h: 26, cy: 138 });
  const colR = isoBoxFaces({ u: 26, v: 8, z: 30, wu: 26, wv: 26, h: 26, cy: 138 });
  const span = isoBoxFaces({ u: 0, v: 8, z: 56, wu: 82, wv: 28, h: 11, cy: 138 });
  const spire = isoBoxFaces({ u: 0, v: 8, z: 67, wu: 24, wv: 24, h: 16, cy: 138 });

  // Data converters lighting each architectural tier as writing grows
  const tiers = [
    ["3:40", "3:41", "3:42", 0.08, 0.25],
    ["3:43", "3:44", "3:45", 0.26, 0.52],
    ["3:46", "3:47", "3:48", 0.53, 0.78],
    ["3:49", "3:50", "3:51", 0.79, 0.98],
  ];
  tiers.forEach(([rId, gId, cId, lo, hi], idx) => {
    converters.push(
      range(rId, `TierR${idx}`, lo, hi),
      glide(gId, `TierG${idx}`, 0.4),
      group(cId, `TierC${idx}`, rId, gId),
    );
  });

  paint.push(
    node("writingMonument", { x: bx, y: by, id: "1:50" }, [
      // Tier 1: Claim Foundation
      ...isoBoxShapes("claimGhost", baseClaim, {
        topFill: STUDIO_INK.cream,
        leftFill: "#CBD6E0",
        rightFill: "#B4C3D0",
        ox: bx,
        oy: by,
      }),
      node("claimLit", { attrs: ` opacity="0"`, extra: bind(P.progress, 18, "3:42") }, [
        ...isoBoxShapes("claimSolid", baseClaim, {
          topFill: STUDIO_INK.teal,
          leftFill: STUDIO_INK.navy,
          rightFill: STUDIO_INK.tealDark,
          ox: bx,
          oy: by,
        }),
      ]),
      // Tier 2: Evidence Columns (architectural blueprint base + illuminated solid columns)
      ...isoBoxShapes("colLGhost", colL, {
        topFill: STUDIO_INK.white,
        leftFill: "#DCE6EE",
        rightFill: "#C5D4E0",
        ox: bx,
        oy: by,
      }),
      ...isoBoxShapes("colRGhost", colR, {
        topFill: STUDIO_INK.white,
        leftFill: "#DCE6EE",
        rightFill: "#C5D4E0",
        ox: bx,
        oy: by,
      }),
      node("evidenceCols", { attrs: ` opacity="0"`, extra: bind(P.progress, 18, "3:45") }, [
        ...isoBoxShapes("colL", colL, {
          topFill: STUDIO_INK.amber,
          leftFill: STUDIO_INK.teal,
          rightFill: STUDIO_INK.tealDark,
          ox: bx,
          oy: by,
        }),
        ...isoBoxShapes("colR", colR, {
          topFill: STUDIO_INK.amber,
          leftFill: STUDIO_INK.teal,
          rightFill: STUDIO_INK.tealDark,
          ox: bx,
          oy: by,
        }),
      ]),
      // Tier 3: Cohesion Bridge Span (blueprint arch + illuminated span node 1:51)
      ...isoBoxShapes("bridgeGhost", span, {
        topFill: STUDIO_INK.cream,
        leftFill: "#D5E0E8",
        rightFill: "#BCCBD8",
        ox: bx,
        oy: by,
      }),
      node(
        "cohesionBridge",
        { x: 0, y: 0, id: "1:51", attrs: ` opacity="0"`, extra: bind(P.progress, 18, "3:48") },
        [
          ...isoBoxShapes("bridgeSpan", span, {
            topFill: STUDIO_INK.amber,
            leftFill: STUDIO_INK.amberDark,
            rightFill: STUDIO_INK.navy,
            ox: bx,
            oy: by,
          }),
        ],
      ),
      // Tier 4: Polished Revision Spire + Floating Nib Beacon (node 1:52)
      node("revisionSpire", { x: 0, y: 0, id: "1:52" }, [
        ...isoBoxShapes("spireGhost", spire, {
          topFill: STUDIO_INK.white,
          leftFill: "#D5E0E8",
          rightFill: "#BCCBD8",
          ox: bx,
          oy: by,
        }),
        node("spireLit", { attrs: ` opacity="0"`, extra: bind(P.progress, 18, "3:51") }, [
          ...isoBoxShapes("spireBox", spire, {
            topFill: STUDIO_INK.amber,
            leftFill: STUDIO_INK.teal,
            rightFill: STUDIO_INK.navy,
            ox: bx,
            oy: by,
          }),
        ]),
        shape(
          "architectNib",
          { x: 0, y: -56 },
          polygon([
            [0, -11],
            [8, -1],
            [3, 8],
            [-3, 8],
            [-8, -1],
          ]),
          fill(STUDIO_INK.amber),
          stroke(STUDIO_INK.navy, 1.8, ` join="round"`),
        ),
      ]),
    ]),
  );
  finishForeground();

  const { anims, sm } = buildStandardStateMachine({
    name: "StudioWriting",
    stageProp: P.stage,
    activeProp: P.drafting,
    triggerProp: P.build,
    stagePoses: (s) =>
      keyed("1:51", { y: hold(s >= 2 ? 0 : -5) }) +
      keyed("1:52", {
        y: hold(s >= 3 ? -6 : 0),
        scaleX: hold(s >= 3 ? 1.08 : 1),
        scaleY: hold(s >= 3 ? 1.08 : 1),
      }),
    restActiveAnim: keyed("1:52", { x: hold(0) }),
    activeAnim: keyed("1:52", {
      x: [kf(-5, 0), kf(5, 30), kf(-5, 60)],
    }),
  });

  const rml = `<Rive version="1" kind="fragment">
<!-- 2.5D Isometric Composition Architect. GENERATED by scripts/rive/generate-domain-studios-rml.mjs. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:30" styleId="0:5" width="${STUDIO_BOX.w}" height="${STUDIO_BOX.h}" name="StudioWriting" id="0:1">
<LayoutComponentStyle name="StudioWriting Style" id="0:5"/>
${[...paint].reverse().join("\n")}
${sm}
${anims.join("\n")}
</Artboard>
${converters.join("\n")}
<ViewModel defaultInstanceId="2:30" name="StudioWriting" id="2:1">
  <ViewModelPropertyNumber name="progress" id="${P.progress}"/>
  <ViewModelPropertyNumber name="stage" id="${P.stage}"/>
  <ViewModelPropertyBoolean name="drafting" id="${P.drafting}"/>
  <ViewModelPropertyTrigger name="build" id="${P.build}"/>
  <ViewModelInstance exports="true" name="Default" id="2:30">
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="${P.progress}"/>
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="${P.stage}"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="${P.drafting}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="${P.build}"/>
  </ViewModelInstance>
</ViewModel>
</Rive>
`;

  const contract = {
    id: "studio-writing",
    artboard: "StudioWriting",
    stateMachine: "StudioWriting",
    purpose:
      "2.5D isometric Composition Architect for Writing Studio, Context Lab Writing, and Writing lab activities on thelanguagepage.com. Stacks and illuminates four interlocking 3D architectural blocks (Claim Foundation, Evidence Columns, Cohesion Connector Bridge, Polished Revision Spire) as the student plans, writes, connects ideas, and revises.",
    fallback:
      "Deterministic 2.5D isometric SVG drawn by studioFallbackSVG('Writing') in access-practice-lab/src/domain-studios/studio-art.js paired with live HTML word/connector/revision indicators.",
    usedBy: ["access-practice-lab/src/domain-studios/studio-rive.js"],
    viewModel: {
      name: "StudioWriting",
      properties: {
        progress: {
          type: "number",
          range: [0, 1],
          source:
            "Computed by host writing model from plan notes, word/sentence development, linking connectors, and checks (0..1)",
        },
        stage: {
          type: "number",
          range: [0, 3],
          source: "Host writing phase: 0 plan, 1 draft, 2 connect/revise, 3 completed/saved",
        },
        drafting: {
          type: "boolean",
          source: "true while the learner is actively typing or editing in the writing workspace",
        },
        build: {
          type: "trigger",
          source:
            "Fired by the host when a writing check, evidence insertion, or draft revision is recorded",
        },
      },
    },
  };
  writeProject("studio-writing", "StudioWriting", rml, contract);
}

buildListening();
buildReading();
buildSpeaking();
buildWriting();
