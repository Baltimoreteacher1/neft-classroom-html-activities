#!/usr/bin/env node
// Authors rive/fl-engine/: the Future Language Lab's Language-to-Action Engine, drawn as a constellation.
//
// A glowing "voice core" sits at the centre; six lab stars orbit it (Living Worlds, Simulations, Character
// Encounters, Voice-to-Meaning, Director Studio, Problem-Solving Council). Each star fills and its beam to the
// core brightens in proportion to the share of that lab's missions the learner has finished, as computed by
// labProgress() in access-practice-lab/src/future-language/engine-progress.js. The core's halo follows overall
// progress. `focus` (the lab filter the learner chose) lifts one star forward and dims the rest.
//
// The file computes nothing. Run: node scripts/rive/generate-future-engine-rml.mjs
// Then: rive rive/fl-engine --verify && rive inspect rive/fl-engine --summary && npm run build:rive
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ENGINE_FRAME,
  ENGINE_LABS,
} from "../../access-practice-lab/src/future-language/engine-progress.js";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const DIR = join(ROOT, "rive", "fl-engine");

const { width: W, height: H, cx: CX, cy: CY, rx: RX, ry: RY } = ENGINE_FRAME;

// Lab order, colours and angles come from engine-progress.js, the same layout the static SVG draws.
// Rive RML colours are FFRRGGBB.
const LABS = ENGINE_LABS.map((l) => ({ ...l, color: `FF${l.color.slice(1).toUpperCase()}` }));

const C = {
  sky: "FF0E2639",
  skyDeep: "FF0A1C2B",
  ring: "FF2D5670",
  starDim: "FF1C3D55",
  white: "FFFFFFFF",
  core: "FFFDE18C",
  coreDeep: "FFF0B443",
  ink: "FF0E2639",
};

const EASE = `<CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/>`;
const rad = (d) => (d * Math.PI) / 180;
const f = (n) => Number(n.toFixed(3));

// ---- ids -------------------------------------------------------------------------------------------------
const VM = "2:1";
const P = { focus: "2:2", overall: "2:3" };
LABS.forEach((l, i) => (P[l.id] = `2:${4 + i}`));
const INSTANCE = "2:30";
const ENUM = "2:40";
const FOCUS_VALUES = ["all", ...LABS.map((l) => l.id)];
const ENUM_VAL = Object.fromEntries(FOCUS_VALUES.map((v, i) => [v, `2:${50 + i}`]));

const CV = {
  toScale: "3:1",
  toBeam: "3:2",
  toHalo: "3:3",
  glide: "3:4",
  scaleGroup: "3:10",
  beamGroup: "3:11",
  haloGroup: "3:12",
};

const ID = {
  core: "1:1",
  halo: "1:2",
  bars: ["1:3", "1:4", "1:5", "1:6", "1:7"],
  comet: "1:8",
  comet2: "1:9",
  stars: [],
};
LABS.forEach((l, i) => {
  l.group = `1:${20 + i}`;
  l.fill = `1:${30 + i}`;
  l.beam = `1:${40 + i}`;
  l.spark = `1:${50 + i}`;
});

// ---- helpers ---------------------------------------------------------------------------------------------
const bind = (prop, key, conv) =>
  `<DataBindContext sourcePathIds="${VM}-${P[prop]}" propertyKey="${key}"${conv ? ` converterId="${conv}"` : ""}/>`;

const circle = ({ x = 0, y = 0, d, fill, stroke, thick = 2, opacity, name = "c", id }) =>
  `<Shape x="${f(x)}" y="${f(y)}"${opacity !== undefined ? ` opacity="${opacity}"` : ""} name="${name}"${id ? ` id="${id}"` : ""}>
  <Ellipse originX="0.5" originY="0.5" width="${d}" height="${d}" name="Path"/>
  ${fill ? `<Fill name="Fill"><SolidColor colorValue="${fill}" name="Color"/></Fill>` : ""}
  ${stroke ? `<Stroke thickness="${thick}" name="Stroke"><SolidColor colorValue="${stroke}" name="Color"/></Stroke>` : ""}
</Shape>`;

const hold = (id, prop, v) =>
  `<KeyedObject objectId="${id}"><KeyedProperty property="${prop}"><KeyFrameDouble value="${v}" frame="0" interpolationType="hold"/></KeyedProperty></KeyedObject>`;

const cubic = (id, prop, frames) =>
  `<KeyedObject objectId="${id}"><KeyedProperty property="${prop}">${frames
    .map(
      ([fr, v]) =>
        `<KeyFrameDouble value="${v}" frame="${fr}" interpolationType="cubic">${EASE}</KeyFrameDouble>`,
    )
    .join("")}</KeyedProperty></KeyedObject>`;

const linear = (id, prop, frames) =>
  `<KeyedObject objectId="${id}"><KeyedProperty property="${prop}">${frames
    .map(([fr, v]) => `<KeyFrameDouble value="${v}" frame="${fr}" interpolationType="linear"/>`)
    .join("")}</KeyedProperty></KeyedObject>`;

// Deterministic star field (no randomness, so the source is stable between runs).
const STARS = [
  [34, 30, 3],
  [92, 52, 2],
  [150, 22, 2.5],
  [300, 28, 2],
  [404, 34, 3],
  [438, 92, 2],
  [24, 140, 2],
  [440, 150, 2.5],
  [40, 240, 2.5],
  [118, 258, 2],
  [330, 256, 2],
  [420, 236, 3],
  [190, 70, 1.6],
  [272, 212, 1.6],
];
STARS.forEach((_, i) => ID.stars.push(`1:${60 + i}`));

// ---- art -------------------------------------------------------------------------------------------------
function labNode(l) {
  const x = CX + RX * Math.cos(rad(l.angle));
  const y = CY + RY * Math.sin(rad(l.angle));
  l.x = x;
  l.y = y;
  // First child draws on top.
  return `<Node x="${f(x)}" y="${f(y)}" name="lab_${l.id}" id="${l.group}">
  ${circle({ d: 9, fill: C.white, opacity: 0.9, name: "pip" })}
  <Node name="fill_${l.id}" id="${l.fill}">
    ${bind(l.id, 16, CV.scaleGroup)}
    ${bind(l.id, 17, CV.scaleGroup)}
    ${circle({ d: 34, fill: l.color, name: "fill" })}
  </Node>
  ${circle({ d: 44, fill: C.skyDeep, stroke: l.color, thick: 3, name: "ring" })}
  <Node name="spark_${l.id}" id="${l.spark}">
    ${bind(l.id, 18, CV.beamGroup)}
    ${circle({ d: 64, fill: l.color, opacity: 0.22, name: "glow" })}
  </Node>
</Node>`;
}

function beam(l) {
  const x = CX + RX * Math.cos(rad(l.angle));
  const y = CY + RY * Math.sin(rad(l.angle));
  const len = Math.hypot(x - CX, y - CY);
  const rot = Math.atan2(y - CY, x - CX);
  return `<Node x="${CX}" y="${CY}" rotation="${f(rot)}" name="beam_${l.id}" id="${l.beam}">
  ${bind(l.id, 18, CV.beamGroup)}
  <Shape x="0" y="0" name="beam">
    <Rectangle originX="0" originY="0.5" width="${f(len)}" height="4" cornerRadiusTL="2" name="Path"/>
    <Fill name="Fill"><SolidColor colorValue="${l.color}" name="Color"/></Fill>
  </Shape>
</Node>`;
}

function core() {
  const bars = [-16, -8, 0, 8, 16]
    .map(
      (dx, i) => `<Node x="${dx}" y="0" name="bar${i}" id="${ID.bars[i]}">
  <Shape x="0" y="0" name="bar">
    <Rectangle originX="0.5" originY="0.5" width="4.5" height="${[10, 18, 26, 18, 10][i]}" cornerRadiusTL="2.25" name="Path"/>
    <Fill name="Fill"><SolidColor colorValue="${C.ink}" name="Color"/></Fill>
  </Shape>
</Node>`,
    )
    .join("\n");
  return `<Node x="${CX}" y="${CY}" name="core" id="${ID.core}">
  ${bars}
  ${circle({ d: 58, fill: C.core, name: "coreFace" })}
  ${circle({ d: 70, fill: C.coreDeep, name: "coreRim" })}
  <Node name="haloWrap">
    ${bind("overall", 18, CV.haloGroup)}
    <Node name="halo" id="${ID.halo}">
      ${circle({ d: 118, fill: C.core, opacity: 0.35, name: "halo" })}
    </Node>
  </Node>
</Node>`;
}

function comets() {
  // A node rotated about the core and squashed vertically turns a circular path into the orbit ellipse.
  const one = (
    id,
    startDeg,
    color,
    d,
  ) => `<Node x="${CX}" y="${CY}" scaleY="${f(RY / RX)}" name="orbit" >
  <Node rotation="${f(rad(startDeg))}" name="spin" id="${id}">
    ${circle({ x: RX, y: 0, d, fill: color, name: "comet" })}
  </Node>
</Node>`;
  return one(ID.comet, 0, C.white, 7) + one(ID.comet2, 180, C.core, 5);
}

const orbit = `<Shape x="${CX}" y="${CY}" name="orbitRing">
  <Ellipse originX="0.5" originY="0.5" width="${RX * 2}" height="${RY * 2}" name="Path"/>
  <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.ring}" name="Color"/></Stroke>
</Shape>
<Shape x="${CX}" y="${CY}" name="innerRing">
  <Ellipse originX="0.5" originY="0.5" width="${RX * 1.2}" height="${RY * 1.2}" name="Path"/>
  <Stroke thickness="1.5" name="Stroke"><SolidColor colorValue="${C.starDim}" name="Color"/></Stroke>
</Shape>`;

const stars = STARS.map(([x, y, d], i) =>
  circle({ x, y, d: d * 2, fill: C.white, opacity: 0.55, name: "star", id: ID.stars[i] }),
).join("\n");

const background = `<Shape x="${CX}" y="${CY}" name="sky">
  <Rectangle originX="0.5" originY="0.5" width="${W}" height="${H}" cornerRadiusTL="22" name="Path"/>
  <Fill name="Fill"><SolidColor colorValue="${C.sky}" name="Color"/></Fill>
</Shape>`;

// ---- animation -------------------------------------------------------------------------------------------
const IDLE_FRAMES = 480; // 8 s at 60 fps
function idleAnimation() {
  const k = [];
  k.push(
    linear(ID.comet, "rotation", [
      [0, 0],
      [IDLE_FRAMES, f(Math.PI * 2)],
    ]),
  );
  k.push(
    linear(ID.comet2, "rotation", [
      [0, f(Math.PI)],
      [IDLE_FRAMES, f(Math.PI * 3)],
    ]),
  );
  for (const prop of ["scaleX", "scaleY"])
    k.push(
      cubic(ID.halo, prop, [
        [0, 0.86],
        [120, 1.08],
        [240, 0.86],
        [360, 1.08],
        [480, 0.86],
      ]),
    );
  // The core's sound bars move like a voice: the meaning of the core is "your words".
  ID.bars.forEach((id, i) => {
    const frames = [];
    for (let fr = 0; fr <= IDLE_FRAMES; fr += 60)
      frames.push([fr, (fr / 60 + i) % 2 === 0 ? 1 : 0.45]);
    k.push(cubic(id, "scaleY", frames));
  });
  ID.stars.forEach((id, i) => {
    const a = (i * 37) % 240;
    k.push(
      cubic(id, "opacity", [
        [0, 0.55],
        [a + 60, 0.15],
        [a + 180, 0.8],
        [IDLE_FRAMES, 0.55],
      ]),
    );
  });
  return `<LinearAnimation loopValue="loop" fps="60" duration="${IDLE_FRAMES}" name="idle" id="4:1">${k.join("")}</LinearAnimation>`;
}

function focusAnimation(focus, id) {
  const k = [];
  for (const l of LABS) {
    const on = focus === "all" || focus === l.id;
    const scale = focus === l.id ? 1.3 : 1;
    k.push(
      hold(l.group, "scaleX", scale),
      hold(l.group, "scaleY", scale),
      hold(l.group, "opacity", on ? 1 : 0.4),
    );
  }
  return `<LinearAnimation fps="60" duration="1" name="focus_${focus}" id="${id}">${k.join("")}</LinearAnimation>`;
}

const FOCUS_ANIM = Object.fromEntries(FOCUS_VALUES.map((v, i) => [v, `4:${10 + i}`]));
const FOCUS_STATE = Object.fromEntries(FOCUS_VALUES.map((v, i) => [v, `5:${20 + i}`]));

function focusTransitions() {
  return FOCUS_VALUES.map(
    (v) =>
      `<StateTransition stateToId="${FOCUS_STATE[v]}" duration="350" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyEnum><DataBindContext sourcePathIds="${VM}-${P.focus}" propertyKey="637"/></BindablePropertyEnum></TransitionPropertyViewModelComparator><TransitionValueEnumComparator value="${ENUM_VAL[v]}"/></TransitionViewModelCondition></StateTransition>`,
  ).join("");
}

// ---- document --------------------------------------------------------------------------------------------
function rml() {
  const nodes = LABS.map(labNode).join("\n");
  const beams = LABS.map(beam).join("\n");
  return `<Rive version="1" kind="fragment">
<!-- Future Language Lab: the Language-to-Action Engine (generated by scripts/rive/generate-future-engine-rml.mjs).
       focus                     enum   all | worlds | simulations | encounters | voice | director | council
       worlds..council, overall  number 0..1, share of that lab's missions finished (labProgress()) -->
<Artboard defaultStateMachineId="5:1" viewModelId="${VM}" viewModelInstanceId="${INSTANCE}" styleId="0:5" width="${W}" height="${H}" name="FutureEngine" id="0:1">
<LayoutComponentStyle name="FutureEngine Style" id="0:5"/>
${core()}
${nodes}
${comets()}
${beams}
${orbit}
${stars}
${background}
<StateMachine name="FutureEngine" id="5:1">
  <StateMachineLayer name="Idle" id="5:2">
    <AnyState x="0" y="-120"/>
    <ExitState x="160" y="-120"/>
    <EntryState x="0" y="0"><StateTransition stateToId="5:10"/></EntryState>
    <AnimationState x="160" y="120" animationId="4:1" id="5:10"/>
  </StateMachineLayer>
  <StateMachineLayer name="Focus" id="5:3">
    <AnyState x="0" y="-120">${focusTransitions()}</AnyState>
    <ExitState x="160" y="-120"/>
    <EntryState x="0" y="0"><StateTransition stateToId="${FOCUS_STATE.all}"/></EntryState>
    ${FOCUS_VALUES.map((v, i) => `<AnimationState x="${160 * i}" y="120" animationId="${FOCUS_ANIM[v]}" id="${FOCUS_STATE[v]}"/>`).join("")}
  </StateMachineLayer>
</StateMachine>
${idleAnimation()}
${FOCUS_VALUES.map((v) => focusAnimation(v, FOCUS_ANIM[v])).join("\n")}
</Artboard>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="0.22" maxOutput="1" clampLower="true" clampUpper="true" name="ProgressToScale" id="${CV.toScale}"/>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="0.12" maxOutput="0.95" clampLower="true" clampUpper="true" name="ProgressToBeam" id="${CV.toBeam}"/>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="0.25" maxOutput="1" clampLower="true" clampUpper="true" name="OverallToHalo" id="${CV.toHalo}"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.8" name="Glide" id="${CV.glide}">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="Fill" id="${CV.scaleGroup}"><DataConverterGroupItem converterId="${CV.toScale}"/><DataConverterGroupItem converterId="${CV.glide}"/></DataConverterGroup>
<DataConverterGroup name="Beam" id="${CV.beamGroup}"><DataConverterGroupItem converterId="${CV.toBeam}"/><DataConverterGroupItem converterId="${CV.glide}"/></DataConverterGroup>
<DataConverterGroup name="Halo" id="${CV.haloGroup}"><DataConverterGroupItem converterId="${CV.toHalo}"/><DataConverterGroupItem converterId="${CV.glide}"/></DataConverterGroup>
<DataEnumCustom name="EngineFocus" id="${ENUM}">
${FOCUS_VALUES.map((v) => `<DataEnumValue key="${v}" value="${v}" id="${ENUM_VAL[v]}"/>`).join("\n")}
</DataEnumCustom>
<ViewModel defaultInstanceId="${INSTANCE}" name="FutureEngine" id="${VM}">
  <ViewModelPropertyEnumCustom enumId="${ENUM}" name="focus" id="${P.focus}"/>
  <ViewModelPropertyNumber name="overall" id="${P.overall}"/>
${LABS.map((l) => `  <ViewModelPropertyNumber name="${l.id}" id="${P[l.id]}"/>`).join("\n")}
  <ViewModelInstance exports="true" name="Default" id="${INSTANCE}">
    <ViewModelInstanceEnum propertyValue="${ENUM_VAL.all}" viewModelPropertyId="${P.focus}"/>
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="${P.overall}"/>
${LABS.map((l) => `    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="${P[l.id]}"/>`).join("\n")}
  </ViewModelInstance>
</ViewModel>
</Rive>
`;
}

const contract = {
  id: "fl-engine",
  artboard: "FutureEngine",
  stateMachine: "FutureEngine",
  purpose:
    "The Future Language Lab's Language-to-Action Engine, drawn as a constellation in the lab's hero. A voice core sits at the centre and the six labs orbit it. Each lab star fills, and its beam to the core brightens, as the learner finishes that lab's missions for their grade band; the core's halo follows overall progress; the lab the learner is browsing is lifted forward. It shows the learner, at a glance, where their language has already changed a world and where it has not yet travelled.",
  fallback:
    "renderEngineSVG() in access-practice-lab/src/future-language/illustrations.js draws the same constellation with the same fill per lab, and the HTML legend beside it states each lab's missions finished in words.",
  usedBy: [
    "access-practice-lab/src/future-language/engine-rive.js",
    "access-practice-lab/src/future-language/illustrations.js",
    "access-practice-lab/src/views/future-language.js",
  ],
  viewModel: {
    name: "FutureEngine",
    properties: {
      focus: {
        type: "enum",
        values: FOCUS_VALUES,
        source:
          "ui.systemFilter in views/future-language.js (the lab filter the learner chose), via engineValues()",
      },
      overall: {
        type: "number",
        range: [0, 1],
        source: "labProgress().overall in future-language/engine-progress.js",
      },
      ...Object.fromEntries(
        LABS.map((l) => [
          l.id,
          {
            type: "number",
            range: [0, 1],
            source: `labProgress().systems["${l.id}"].value (missions finished / missions in the band)`,
          },
        ]),
      ),
    },
  },
};

mkdirSync(DIR, { recursive: true });
writeFileSync(join(DIR, "rive.yaml"), "name: fl-engine\nmain: FutureEngine\n");
writeFileSync(join(DIR, "fl-engine.rml"), rml());
writeFileSync(join(DIR, "contract.json"), `${JSON.stringify(contract, null, 2)}\n`);
console.log("wrote rive/fl-engine/{rive.yaml,fl-engine.rml,contract.json}");
