#!/usr/bin/env node
// Programmatic RML + contract.json generator for the Science of Reading Studio Rive experiences:
//   1. rive/phonics-mouth/  — Speech-to-Print Articulation & Voiced Throat-Buzz Coach
//   2. rive/blending-train/ — Continuous Blending Sound-Box Track & Magic Silent-E Arch
//
// Strictly uses non-purple EduWonderLab / The Language Page classroom design tokens.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const RIVE_DIR = join(ROOT, "rive");

const C = {
  navy: "FF17324D",
  navySoft: "FF334E68",
  teal: "FF0E7C7B",
  tealDark: "FF08595A",
  tealBg: "FFE3F1EE",
  tealMist: "FFD9F0EC",
  coral: "FFC2452D",
  coralDark: "FF8B2E1C",
  coralSoft: "FFFDE8E3",
  gold: "FFF2C15B",
  goldDark: "FFC4962F",
  goldSoft: "FFFFF4D6",
  emerald: "FF167A55",
  emeraldSoft: "FFD1FAE5",
  cream: "FFF8FAF9",
  sand: "FFECDFC2",
  sandEdge: "FFCDB98D",
  white: "FFFFFFFF",
  skin: "FFF1C5A0",
  skinEdge: "FFD49E74",
  lip: "FFD45B4B",
  cavity: "FF4A1E1B",
  tongue: "FFE87E72",
};

const EASE = `<CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/>`;

function writeProject(id, artboard, rml, contract) {
  const dir = join(RIVE_DIR, id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "rive.yaml"), `name: ${id}\nmain: ${artboard}\n`);
  writeFileSync(join(dir, `${id}.rml`), `${rml.trim()}\n`);
  writeFileSync(join(dir, "contract.json"), `${JSON.stringify(contract, null, 2)}\n`);
  console.log(`authored rive/${id}/ (${rml.length} chars)`);
}

function keyHold(objId, prop, val) {
  return `<KeyedObject objectId="${objId}"><KeyedProperty property="${prop}"><KeyFrameDouble value="${val}" frame="0" interpolationType="hold"/></KeyedProperty></KeyedObject>`;
}

function keyCubic(objId, prop, frames) {
  const kf = frames
    .map(
      ([f, v]) =>
        `<KeyFrameDouble value="${v}" frame="${f}" interpolationType="cubic">${EASE}</KeyFrameDouble>`,
    )
    .join("");
  return `<KeyedObject objectId="${objId}"><KeyedProperty property="${prop}">${kf}</KeyedProperty></KeyedObject>`;
}

function enumTransitions(propId, states) {
  return states
    .map(
      ({ stateId, enumValId, duration = 180 }) =>
        `<StateTransition stateToId="${stateId}" duration="${duration}" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyEnum><DataBindContext sourcePathIds="2:1-${propId}" propertyKey="637"/></BindablePropertyEnum></TransitionPropertyViewModelComparator><TransitionValueEnumComparator value="${enumValId}"/></TransitionViewModelCondition></StateTransition>`,
    )
    .join("");
}

// ============================================================================
// 1. PHONICS MOUTH (Articulation, Lip/Tongue Shape, Airflow & Voiced Throat Buzz)
// ============================================================================
function buildPhonicsMouth() {
  const shapes = [
    ["smile", "Smile", "2:50", "4:10", "5:10", 1.35, 0.42, 1, 0.25, 0],
    ["open", "Open", "2:51", "4:11", "5:11", 1.05, 0.85, 0.85, 0.65, 0],
    ["open_wide", "OpenWide", "2:52", "4:12", "5:12", 1.15, 1.25, 0.7, 0.9, 0],
    ["round", "Round", "2:53", "4:13", "5:13", 0.72, 0.95, 0.3, 0.5, 0],
    ["pursed", "Pursed", "2:54", "4:14", "5:14", 0.48, 0.58, 0.1, 0.3, 0],
    ["lip_teeth", "LipTeeth", "2:55", "4:15", "5:15", 1.12, 0.38, 1, 0.2, 0],
    ["closed_lips", "ClosedLips", "2:56", "4:16", "5:16", 1.15, 0.14, 0, 0, 0],
    ["tongue_tip", "TongueTip", "2:57", "4:17", "5:17", 1.05, 0.62, 0.9, 0.4, 1],
  ];

  const airflows = [
    ["none", "None", "2:60", "4:20", "5:20", 0, 0, 0],
    ["puff", "Puff", "2:61", "4:21", "5:21", 1, 0, 0],
    ["stream", "Stream", "2:62", "4:22", "5:22", 0, 1, 0],
    ["nasal", "Nasal", "2:63", "4:23", "5:23", 0, 0, 1],
  ];

  const shapeAnims = shapes
    .map(
      ([key, , , animId, , sx, sy, teethOp, tongueOp, tipOp]) =>
        `<LinearAnimation loopValue="oneShot" duration="12" name="shape_${key}" id="${animId}">${[
          keyHold("1:20", "scaleX", sx),
          keyHold("1:20", "scaleY", sy),
          keyHold("1:21", "opacity", teethOp),
          keyHold("1:22", "opacity", tongueOp),
          keyHold("1:23", "opacity", tipOp),
        ].join("")}</LinearAnimation>`,
    )
    .join("\n");

  const airflowAnims = airflows
    .map(([key, , , animId]) => {
      if (key === "none") {
        return `<LinearAnimation loopValue="oneShot" duration="10" name="air_none" id="${animId}">${[
          keyHold("1:30", "opacity", 0),
          keyHold("1:30", "x", 214),
          keyHold("1:31", "opacity", 0),
          keyHold("1:31", "x", 216),
          keyHold("1:32", "opacity", 0),
          keyHold("1:32", "y", 72),
        ].join("")}</LinearAnimation>`;
      }
      if (key === "puff") {
        return `<LinearAnimation loopValue="loop" duration="48" name="air_puff" id="${animId}">${[
          keyCubic("1:30", "opacity", [
            [0, 0.2],
            [14, 1],
            [38, 0.15],
            [48, 0.2],
          ]),
          keyCubic("1:30", "x", [
            [0, 208],
            [26, 232],
            [48, 208],
          ]),
          keyHold("1:31", "opacity", 0),
          keyHold("1:31", "x", 216),
          keyHold("1:32", "opacity", 0),
          keyHold("1:32", "y", 72),
        ].join("")}</LinearAnimation>`;
      }
      if (key === "stream") {
        return `<LinearAnimation loopValue="loop" duration="54" name="air_stream" id="${animId}">${[
          keyHold("1:30", "opacity", 0),
          keyHold("1:30", "x", 214),
          keyCubic("1:31", "opacity", [
            [0, 0.45],
            [27, 1],
            [54, 0.45],
          ]),
          keyCubic("1:31", "x", [
            [0, 212],
            [27, 226],
            [54, 212],
          ]),
          keyHold("1:32", "opacity", 0),
          keyHold("1:32", "y", 72),
        ].join("")}</LinearAnimation>`;
      }
      return `<LinearAnimation loopValue="loop" duration="54" name="air_nasal" id="${animId}">${[
        keyHold("1:30", "opacity", 0),
        keyHold("1:30", "x", 214),
        keyHold("1:31", "opacity", 0),
        keyHold("1:31", "x", 216),
        keyCubic("1:32", "opacity", [
          [0, 0.35],
          [27, 1],
          [54, 0.35],
        ]),
        keyCubic("1:32", "y", [
          [0, 74],
          [27, 62],
          [54, 74],
        ]),
      ].join("")}</LinearAnimation>`;
    })
    .join("\n");

  const rml = `<Rive version="1" kind="fragment">
<!-- Speech-to-Print Articulation & Voiced Throat-Buzz Coach (rive/phonics-mouth/contract.json).
     Rive draws only articulatory features computed in access-practice-lab/src/sor/sor-rive.js. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:9" styleId="0:5" width="320" height="220" name="PhonicsMouth" id="0:1">
  <LayoutComponentStyle name="PhonicsMouth Style" id="0:5"/>

  <!-- Celebration sparkles (top layer) -->
  <Node x="150" y="102" opacity="0" scaleX="0.6" scaleY="0.6" name="celebrateBurst" id="1:50">
    <Shape x="-88" y="-58" name="starL"><Ellipse originX="0.5" originY="0.5" width="14" height="14" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.gold}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>
    <Shape x="96" y="-54" name="starR"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.emerald}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>
    <Shape x="86" y="56" name="starB"><Ellipse originX="0.5" originY="0.5" width="12" height="12" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.coral}" name="Color"/></Fill></Shape>
  </Node>

  <!-- Airflow visualizers: puff, stream, nasal -->
  <Node x="214" y="116" opacity="0" name="airPuff" id="1:30">
    <Shape x="0" y="0" name="puff1"><Ellipse originX="0.5" originY="0.5" width="22" height="22" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.goldSoft}" name="Color"/></Fill><Stroke thickness="3" name="Stroke"><SolidColor colorValue="${C.goldDark}" name="Color"/></Stroke></Shape>
    <Shape x="22" y="-8" name="puff2"><Ellipse originX="0.5" originY="0.5" width="14" height="14" name="Path"/><Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.teal}" name="Color"/></Stroke></Shape>
  </Node>
  <Node x="216" y="116" opacity="0" name="airStream" id="1:31">
    <Shape x="0" y="-7" name="wave1"><PointsPath name="Path"><StraightVertex x="0" y="0"/><StraightVertex x="22" y="-4"/><StraightVertex x="44" y="0"/><StraightVertex x="64" y="-3"/></PointsPath><Stroke thickness="3.5" cap="round" join="round" name="Stroke"><SolidColor colorValue="${C.teal}" name="Color"/></Stroke></Shape>
    <Shape x="4" y="7" name="wave2"><PointsPath name="Path"><StraightVertex x="0" y="0"/><StraightVertex x="22" y="4"/><StraightVertex x="44" y="0"/><StraightVertex x="62" y="3"/></PointsPath><Stroke thickness="3" cap="round" join="round" name="Stroke"><SolidColor colorValue="${C.goldDark}" name="Color"/></Stroke></Shape>
  </Node>
  <Node x="150" y="72" opacity="0" name="airNasal" id="1:32">
    <Shape x="-26" y="-8" name="nWaveL"><Ellipse originX="0.5" originY="0.5" width="16" height="10" name="Path"/><Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.goldDark}" name="Color"/></Stroke></Shape>
    <Shape x="26" y="-8" name="nWaveR"><Ellipse originX="0.5" originY="0.5" width="16" height="10" name="Path"/><Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.goldDark}" name="Color"/></Stroke></Shape>
  </Node>

  <!-- Voiced Throat-Buzz indicator at neck -->
  <Node x="148" y="182" opacity="0" name="throatBuzz" id="1:40">
    <Shape x="-32" y="0" name="buzzWaveL"><PointsPath name="Path"><StraightVertex x="-6" y="-10"/><StraightVertex x="-12" y="0"/><StraightVertex x="-6" y="10"/></PointsPath><Stroke thickness="3" cap="round" join="round" name="Stroke"><SolidColor colorValue="${C.emerald}" name="Color"/></Stroke></Shape>
    <Shape x="32" y="0" name="buzzWaveR"><PointsPath name="Path"><StraightVertex x="6" y="-10"/><StraightVertex x="12" y="0"/><StraightVertex x="6" y="10"/></PointsPath><Stroke thickness="3" cap="round" join="round" name="Stroke"><SolidColor colorValue="${C.emerald}" name="Color"/></Stroke></Shape>
    <Shape x="0" y="0" name="buzzCore"><Ellipse originX="0.5" originY="0.5" width="38" height="22" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.gold}" name="Color"/></Fill><Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>
  </Node>
  <Node x="148" y="182" name="throatBase">
    <Shape x="0" y="0" name="quietRing"><Ellipse originX="0.5" originY="0.5" width="32" height="18" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.white}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.navySoft}" name="Color"/></Stroke></Shape>
  </Node>

  <!-- Speaking pulse wrapper around mouth -->
  <Node x="148" y="118" name="talkPulse" id="1:25">
    <!-- Articulated mouth rig -->
    <Node x="0" y="0" name="mouthRig" id="1:20">
      <!-- Tongue tip between teeth (th / t / d / l) -->
      <Shape x="0" y="1" opacity="0" name="tongueTip" id="1:23"><Ellipse originX="0.5" originY="0.5" width="24" height="11" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.tongue}" name="Color"/></Fill><Stroke thickness="1.5" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>
      <!-- Upper teeth strip -->
      <Shape x="0" y="-8" opacity="0.85" name="teeth" id="1:21"><Rectangle originX="0.5" originY="0.5" width="36" height="8" cornerRadiusBL="3" cornerRadiusBR="3" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.white}" name="Color"/></Fill></Shape>
      <!-- Tongue body -->
      <Shape x="0" y="8" opacity="0.7" name="tongue" id="1:22"><Ellipse originX="0.5" originY="0.5" width="32" height="14" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.tongue}" name="Color"/></Fill></Shape>
      <!-- Inner mouth cavity & lip border -->
      <Shape x="0" y="0" name="lips"><Ellipse originX="0.5" originY="0.5" width="54" height="34" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.cavity}" name="Color"/></Fill><Stroke thickness="5" name="Stroke"><SolidColor colorValue="${C.lip}" name="Color"/></Stroke></Shape>
    </Node>
  </Node>

  <!-- Friendly Coach Face -->
  <Node x="148" y="96" name="face">
    <!-- Nose -->
    <Shape x="0" y="-6" name="nose"><PointsPath name="Path"><StraightVertex x="-2" y="-8"/><StraightVertex x="4" y="2"/><StraightVertex x="-3" y="5"/></PointsPath><Stroke thickness="2.5" cap="round" join="round" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>
    <!-- Blinking eyes -->
    <Node x="0" y="-22" name="eyes" id="1:15">
      <Shape x="-23" y="0" name="eyeL"><Ellipse originX="0.5" originY="0.5" width="9" height="9" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.navy}" name="Color"/></Fill></Shape>
      <Shape x="23" y="0" name="eyeR"><Ellipse originX="0.5" originY="0.5" width="9" height="9" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.navy}" name="Color"/></Fill></Shape>
    </Node>
    <!-- Cheeks -->
    <Shape x="-36" y="4" opacity="0.35" name="cheekL"><Ellipse originX="0.5" originY="0.5" width="16" height="10" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.coral}" name="Color"/></Fill></Shape>
    <Shape x="38" y="4" opacity="0.35" name="cheekR"><Ellipse originX="0.5" originY="0.5" width="16" height="10" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.coral}" name="Color"/></Fill></Shape>
    <!-- Hair crown -->
    <Shape x="0" y="-54" name="hair"><Rectangle originX="0.5" originY="0.5" width="112" height="34" cornerRadiusTL="18" cornerRadiusTR="18" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.navy}" name="Color"/></Fill></Shape>
    <!-- Head & Neck -->
    <Shape x="0" y="0" name="head"><Ellipse originX="0.5" originY="0.5" width="124" height="122" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.skin}" name="Color"/></Fill><Stroke thickness="3" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>
    <Shape x="0" y="76" name="neck"><Rectangle originX="0.5" originY="0.5" width="46" height="38" cornerRadiusBL="10" cornerRadiusBR="10" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.skin}" name="Color"/></Fill><Stroke thickness="3" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>
    <Shape x="0" y="102" name="collar"><Rectangle originX="0.5" originY="0.5" width="116" height="28" cornerRadiusTL="14" cornerRadiusTR="14" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill><Stroke thickness="3" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>
  </Node>

  <!-- Studio Card Backdrop -->
  <Shape x="160" y="110" name="bg"><Rectangle originX="0.5" originY="0.5" width="316" height="216" cornerRadiusTL="18" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.tealBg}" name="Color"/></Fill><Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>

  <StateMachine name="PhonicsMouth" id="5:1">
    <StateMachineLayer name="MouthShape" id="5:2">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:2",
        shapes.map(([, , enumValId, , stateId]) => ({ stateId, enumValId })),
      )}</AnyState>
      <ExitState x="200" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:11"/></EntryState>
      ${shapes.map(([, , , animId, stateId], idx) => `<AnimationState x="${140 + idx * 80}" y="120" animationId="${animId}" id="${stateId}"/>`).join("\n      ")}
    </StateMachineLayer>
    <StateMachineLayer name="Airflow" id="5:3">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:3",
        airflows.map(([, , enumValId, , stateId]) => ({ stateId, enumValId })),
      )}</AnyState>
      <ExitState x="200" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:22"/></EntryState>
      ${airflows.map(([, , , animId, stateId], idx) => `<AnimationState x="${140 + idx * 80}" y="120" animationId="${animId}" id="${stateId}"/>`).join("\n      ")}
    </StateMachineLayer>
    <StateMachineLayer name="Voicing" id="5:4">
      <AnyState x="0" y="-120">
        <StateTransition stateToId="5:31" duration="160" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-2:4" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="true"/></TransitionViewModelCondition></StateTransition>
        <StateTransition stateToId="5:30" duration="160" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-2:4" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="false"/></TransitionViewModelCondition></StateTransition>
      </AnyState>
      <ExitState x="200" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:31"/></EntryState>
      <AnimationState x="160" y="120" animationId="4:30" id="5:30"/>
      <AnimationState x="320" y="120" animationId="4:31" id="5:31"/>
    </StateMachineLayer>
    <StateMachineLayer name="Speaking" id="5:5">
      <AnyState x="0" y="-120">
        <StateTransition stateToId="5:41" duration="100" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-2:5" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="true"/></TransitionViewModelCondition></StateTransition>
        <StateTransition stateToId="5:40" duration="100" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-2:5" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="false"/></TransitionViewModelCondition></StateTransition>
      </AnyState>
      <ExitState x="200" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:40"/></EntryState>
      <AnimationState x="160" y="120" animationId="4:40" id="5:40"/>
      <AnimationState x="320" y="120" animationId="4:41" id="5:41"/>
    </StateMachineLayer>
    <StateMachineLayer name="Celebrate" id="5:6">
      <AnyState x="0" y="-120">
        <StateTransition stateToId="5:51" duration="80" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyTrigger><DataBindContext sourcePathIds="2:1-2:6" propertyKey="686"/></BindablePropertyTrigger></TransitionPropertyViewModelComparator><TransitionValueTriggerComparator/></TransitionViewModelCondition></StateTransition>
      </AnyState>
      <ExitState x="200" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:50"/></EntryState>
      <AnimationState x="160" y="120" animationId="4:50" id="5:50"/>
      <AnimationState x="320" y="120" animationId="4:51" id="5:51"><StateTransition stateToId="5:50" duration="120" enableExitTime="true" exitTimeIsPercetange="true" exitTime="100"/></AnimationState>
    </StateMachineLayer>
    <StateMachineLayer name="Blink" id="5:7">
      <EntryState x="0" y="0"><StateTransition stateToId="5:60"/></EntryState>
      <AnimationState x="160" y="120" animationId="4:60" id="5:60"/>
    </StateMachineLayer>
  </StateMachine>

  ${shapeAnims}
  ${airflowAnims}
  <LinearAnimation loopValue="oneShot" duration="10" name="voice_off" id="4:30">${[keyHold("1:40", "opacity", 0), keyHold("1:40", "scaleX", 1), keyHold("1:40", "scaleY", 1)].join("")}</LinearAnimation>
  <LinearAnimation loopValue="loop" duration="40" name="voice_on" id="4:31">${[
    keyHold("1:40", "opacity", 1),
    keyCubic("1:40", "scaleX", [
      [0, 0.96],
      [20, 1.12],
      [40, 0.96],
    ]),
    keyCubic("1:40", "scaleY", [
      [0, 0.96],
      [20, 1.12],
      [40, 0.96],
    ]),
  ].join("")}</LinearAnimation>
  <LinearAnimation loopValue="oneShot" duration="10" name="talk_idle" id="4:40">${[keyHold("1:25", "scaleX", 1), keyHold("1:25", "scaleY", 1)].join("")}</LinearAnimation>
  <LinearAnimation loopValue="loop" duration="22" name="talk_active" id="4:41">${[
    keyCubic("1:25", "scaleX", [
      [0, 0.96],
      [11, 1.08],
      [22, 0.96],
    ]),
    keyCubic("1:25", "scaleY", [
      [0, 0.9],
      [11, 1.14],
      [22, 0.9],
    ]),
  ].join("")}</LinearAnimation>
  <LinearAnimation loopValue="oneShot" duration="10" name="cel_idle" id="4:50">${[keyHold("1:50", "opacity", 0), keyHold("1:50", "scaleX", 0.6), keyHold("1:50", "scaleY", 0.6)].join("")}</LinearAnimation>
  <LinearAnimation loopValue="oneShot" duration="48" name="cel_pop" id="4:51">${[
    keyCubic("1:50", "opacity", [
      [0, 0],
      [10, 1],
      [36, 1],
      [48, 0],
    ]),
    keyCubic("1:50", "scaleX", [
      [0, 0.6],
      [16, 1.12],
      [48, 1],
    ]),
    keyCubic("1:50", "scaleY", [
      [0, 0.6],
      [16, 1.12],
      [48, 1],
    ]),
  ].join("")}</LinearAnimation>
  <LinearAnimation loopValue="loop" duration="220" name="blink" id="4:60">${keyCubic(
    "1:15",
    "scaleY",
    [
      [0, 1],
      [200, 1],
      [206, 0.12],
      [212, 1],
      [220, 1],
    ],
  )}</LinearAnimation>
</Artboard>
<DataEnumCustom name="MouthShape" id="2:40">
  ${shapes.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<DataEnumCustom name="AirflowKind" id="2:41">
  ${airflows.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<ViewModel defaultInstanceId="2:9" name="PhonicsMouth" id="2:1">
  <ViewModelPropertyEnumCustom enumId="2:40" name="mouthShape" id="2:2"/>
  <ViewModelPropertyEnumCustom enumId="2:41" name="airflow" id="2:3"/>
  <ViewModelPropertyBoolean name="voiced" id="2:4"/>
  <ViewModelPropertyBoolean name="speaking" id="2:5"/>
  <ViewModelPropertyTrigger name="celebrate" id="2:6"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    <ViewModelInstanceEnum propertyValue="2:51" viewModelPropertyId="2:2"/>
    <ViewModelInstanceEnum propertyValue="2:62" viewModelPropertyId="2:3"/>
    <ViewModelInstanceBoolean propertyValue="true" viewModelPropertyId="2:4"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="2:5"/>
    <ViewModelInstanceTrigger viewModelPropertyId="2:6"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

  writeProject("phonics-mouth", "PhonicsMouth", rml, {
    id: "phonics-mouth",
    artboard: "PhonicsMouth",
    stateMachine: "PhonicsMouth",
    purpose:
      "Speech-to-Print Articulation Coach in the Science of Reading Studio and K-2 Phonics pages. Shows mouth/lip/tongue posture, airflow type (puff, continuous stream, nasal resonance), and voiced vocal-cord vibration at the throat. Driven strictly by host phoneme data in access-practice-lab/src/sor/sor-rive.js.",
    fallback:
      "Inline SVG articulation diagram and plain-language mouth, airflow, and throat-buzz cue cards underneath, carrying full meaning when Rive is off or reduced motion is active.",
    usedBy: [
      "access-practice-lab/src/sor/sor-rive.js",
      "access-practice-lab/src/views/science-of-reading.js",
    ],
    viewModel: {
      name: "PhonicsMouth",
      properties: {
        mouthShape: {
          type: "enum",
          values: shapes.map(([k]) => k),
          source: "mouthValuesFor() in access-practice-lab/src/sor/sor-rive.js",
        },
        airflow: {
          type: "enum",
          values: airflows.map(([k]) => k),
          source: "mouthValuesFor() in access-practice-lab/src/sor/sor-rive.js",
        },
        voiced: {
          type: "boolean",
          source: "true when vocal folds vibrate for the selected phoneme",
        },
        speaking: {
          type: "boolean",
          source: "true while Web Speech / audio read-aloud is active",
        },
        celebrate: {
          type: "trigger",
          source: "fired when the student matches a phoneme in Sound Spotlight or Ear Gym",
        },
      },
    },
  });
}

// ============================================================================
// 2. BLENDING TRAIN (Continuous Sound-Box Glide, Sweep Rail & Magic Silent-E Arch)
// ============================================================================
function buildBlendingTrain() {
  const rml = `<Rive version="1" kind="fragment">
<!-- Continuous Sound-Box Blending Track & Magic Silent-E Arch (rive/blending-train/contract.json).
     Host JS computes boxesTotal (2-4), boxesFilled (0-4), blendProgress (0-100), magicE, wordComplete,
     and fires place, gentleRetry, or celebrate. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:12" styleId="0:5" width="440" height="156" name="BlendingTrain" id="0:1">
  <LayoutComponentStyle name="BlendingTrain Style" id="0:5"/>

  <!-- Celebration check badge & stars -->
  <Node x="398" y="34" opacity="0" scaleX="0.5" scaleY="0.5" name="completeBadge" id="1:50">
    <Shape x="0" y="0" name="checkMark"><PointsPath name="Path"><StraightVertex x="-7" y="0"/><StraightVertex x="-2" y="6"/><StraightVertex x="8" y="-6"/></PointsPath><Stroke thickness="3.5" cap="round" join="round" name="Stroke"><SolidColor colorValue="${C.white}" name="Color"/></Stroke></Shape>
    <Shape x="0" y="0" name="badgeCircle"><Ellipse originX="0.5" originY="0.5" width="32" height="32" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.emerald}" name="Color"/></Fill><Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>
  </Node>

  <!-- Magic Silent-E Golden Arch bridging from box4 (x=305) back to vowel box2 (x=193) -->
  <Node x="0" y="0" opacity="0" name="magicArch" id="1:45">
    <Shape x="193" y="28" name="vowelCrown"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.gold}" name="Color"/></Fill><Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>
    <Shape x="0" y="0" name="archCurve">
      <PointsPath name="Path">
        <StraightVertex x="305" y="42"/>
        <StraightVertex x="278" y="16"/>
        <StraightVertex x="220" y="16"/>
        <StraightVertex x="193" y="34"/>
      </PointsPath>
      <Stroke thickness="4.5" cap="round" join="round" name="Stroke"><SolidColor colorValue="${C.gold}" name="Color"/></Stroke>
    </Shape>
  </Node>

  <!-- Carriages row with shake wrapper (first RML child draws on top: fill node precedes empty ring) -->
  <Node x="220" y="76" name="shakeRow" id="1:40">
    <!-- Box 1: Onset Consonant (Teal, 1 dot) glides from -114 to -82 as blendProgress 0->100 -->
    <Node x="-112" y="0" name="box1"><DataBindContext sourcePathIds="2:1-2:4" propertyKey="13" converterId="3:21"/>
      <Node x="0" y="0" opacity="0" name="fill1"><DataBindContext sourcePathIds="2:1-2:3" propertyKey="18" converterId="3:11"/>
        <Shape x="0" y="0" name="dot1"><Ellipse originX="0.5" originY="0.5" width="9" height="9" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.white}" name="Color"/></Fill></Shape>
        <Shape x="0" y="0" name="tile1"><Rectangle originX="0.5" originY="0.5" width="54" height="58" cornerRadiusTL="12" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill><Stroke thickness="3" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>
      </Node>
      <Shape x="0" y="0" name="ring1"><Rectangle originX="0.5" originY="0.5" width="54" height="58" cornerRadiusTL="12" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.white}" name="Color"/></Fill><Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.navySoft}" name="Color"/></Stroke></Shape>
    </Node>

    <!-- Box 2: Vowel Core (Warm Coral, 2 dots) glides from -38 to -27 -->
    <Node x="-38" y="0" name="box2"><DataBindContext sourcePathIds="2:1-2:4" propertyKey="13" converterId="3:22"/>
      <Node x="0" y="0" opacity="0" name="fill2"><DataBindContext sourcePathIds="2:1-2:3" propertyKey="18" converterId="3:12"/>
        <Shape x="-7" y="0" name="dot2a"><Ellipse originX="0.5" originY="0.5" width="9" height="9" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.white}" name="Color"/></Fill></Shape>
        <Shape x="7" y="0" name="dot2b"><Ellipse originX="0.5" originY="0.5" width="9" height="9" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.white}" name="Color"/></Fill></Shape>
        <Shape x="0" y="0" name="tile2"><Rectangle originX="0.5" originY="0.5" width="54" height="58" cornerRadiusTL="12" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.coral}" name="Color"/></Fill><Stroke thickness="3" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>
      </Node>
      <Shape x="0" y="0" name="ring2"><Rectangle originX="0.5" originY="0.5" width="54" height="58" cornerRadiusTL="12" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.white}" name="Color"/></Fill><Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.navySoft}" name="Color"/></Stroke></Shape>
    </Node>

    <!-- Box 3: Coda / Rime (Teal, 3 dots, visible when boxesTotal >= 3) glides from 38 to 27 -->
    <Node x="38" y="0" name="box3"><DataBindContext sourcePathIds="2:1-2:2" propertyKey="18" converterId="3:3"/><DataBindContext sourcePathIds="2:1-2:4" propertyKey="13" converterId="3:23"/>
      <Node x="0" y="0" opacity="0" name="fill3"><DataBindContext sourcePathIds="2:1-2:3" propertyKey="18" converterId="3:13"/>
        <Shape x="-12" y="0" name="dot3a"><Ellipse originX="0.5" originY="0.5" width="8" height="8" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.white}" name="Color"/></Fill></Shape>
        <Shape x="0" y="0" name="dot3b"><Ellipse originX="0.5" originY="0.5" width="8" height="8" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.white}" name="Color"/></Fill></Shape>
        <Shape x="12" y="0" name="dot3c"><Ellipse originX="0.5" originY="0.5" width="8" height="8" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.white}" name="Color"/></Fill></Shape>
        <Shape x="0" y="0" name="tile3"><Rectangle originX="0.5" originY="0.5" width="54" height="58" cornerRadiusTL="12" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill><Stroke thickness="3" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>
      </Node>
      <Shape x="0" y="0" name="ring3"><Rectangle originX="0.5" originY="0.5" width="54" height="58" cornerRadiusTL="12" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.white}" name="Color"/></Fill><Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.navySoft}" name="Color"/></Stroke></Shape>
    </Node>

    <!-- Box 4: Silent-E / Team / Suffix (Gold, 4 dots, visible when boxesTotal >= 4) glides from 114 to 82 -->
    <Node x="112" y="0" name="box4"><DataBindContext sourcePathIds="2:1-2:2" propertyKey="18" converterId="3:4"/><DataBindContext sourcePathIds="2:1-2:4" propertyKey="13" converterId="3:24"/>
      <Node x="0" y="0" opacity="0" name="fill4"><DataBindContext sourcePathIds="2:1-2:3" propertyKey="18" converterId="3:14"/>
        <Shape x="-8" y="-7" name="dot4a"><Ellipse originX="0.5" originY="0.5" width="7" height="7" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.navy}" name="Color"/></Fill></Shape>
        <Shape x="8" y="-7" name="dot4b"><Ellipse originX="0.5" originY="0.5" width="7" height="7" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.navy}" name="Color"/></Fill></Shape>
        <Shape x="-8" y="7" name="dot4c"><Ellipse originX="0.5" originY="0.5" width="7" height="7" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.navy}" name="Color"/></Fill></Shape>
        <Shape x="8" y="7" name="dot4d"><Ellipse originX="0.5" originY="0.5" width="7" height="7" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.navy}" name="Color"/></Fill></Shape>
        <Shape x="0" y="0" name="tile4"><Rectangle originX="0.5" originY="0.5" width="54" height="58" cornerRadiusTL="12" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.gold}" name="Color"/></Fill><Stroke thickness="3" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>
      </Node>
      <Shape x="0" y="0" name="ring4"><Rectangle originX="0.5" originY="0.5" width="54" height="58" cornerRadiusTL="12" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.white}" name="Color"/></Fill><Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.navySoft}" name="Color"/></Stroke></Shape>
    </Node>
  </Node>

  <!-- Continuous Blending Sweep Arrow & Track -->
  <Node x="74" y="128" name="sweepPuck"><DataBindContext sourcePathIds="2:1-2:4" propertyKey="13" converterId="3:30"/>
    <Shape x="0" y="0" name="puck"><Ellipse originX="0.5" originY="0.5" width="22" height="22" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.gold}" name="Color"/></Fill><Stroke thickness="3" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>
  </Node>
  <Shape x="220" y="128" name="trackFill"><Rectangle originX="0.5" originY="0.5" width="300" height="10" cornerRadiusTL="5" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.sand}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>

  <!-- Backdrop -->
  <Shape x="220" y="78" name="bg"><Rectangle originX="0.5" originY="0.5" width="436" height="152" cornerRadiusTL="18" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.cream}" name="Color"/></Fill><Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.navy}" name="Color"/></Stroke></Shape>

  <StateMachine name="BlendingTrain" id="5:1">
    <StateMachineLayer name="React" id="5:2">
      <AnyState x="0" y="-120">
        <StateTransition stateToId="5:11" duration="80" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyTrigger><DataBindContext sourcePathIds="2:1-2:7" propertyKey="686"/></BindablePropertyTrigger></TransitionPropertyViewModelComparator><TransitionValueTriggerComparator/></TransitionViewModelCondition></StateTransition>
        <StateTransition stateToId="5:12" duration="80" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyTrigger><DataBindContext sourcePathIds="2:1-2:8" propertyKey="686"/></BindablePropertyTrigger></TransitionPropertyViewModelComparator><TransitionValueTriggerComparator/></TransitionViewModelCondition></StateTransition>
      </AnyState>
      <ExitState x="200" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:10"/></EntryState>
      <AnimationState x="160" y="120" animationId="4:10" id="5:10"/>
      <AnimationState x="320" y="120" animationId="4:11" id="5:11"><StateTransition stateToId="5:10" duration="100" enableExitTime="true" exitTimeIsPercetange="true" exitTime="100"/></AnimationState>
      <AnimationState x="480" y="120" animationId="4:12" id="5:12"><StateTransition stateToId="5:10" duration="100" enableExitTime="true" exitTimeIsPercetange="true" exitTime="100"/></AnimationState>
    </StateMachineLayer>
    <StateMachineLayer name="MagicE" id="5:3">
      <AnyState x="0" y="-120">
        <StateTransition stateToId="5:21" duration="200" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-2:5" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="true"/></TransitionViewModelCondition></StateTransition>
        <StateTransition stateToId="5:20" duration="200" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-2:5" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="false"/></TransitionViewModelCondition></StateTransition>
      </AnyState>
      <ExitState x="200" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
      <AnimationState x="160" y="120" animationId="4:20" id="5:20"/>
      <AnimationState x="320" y="120" animationId="4:21" id="5:21"/>
    </StateMachineLayer>
    <StateMachineLayer name="Complete" id="5:4">
      <AnyState x="0" y="-120">
        <StateTransition stateToId="5:31" duration="160" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-2:6" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="true"/></TransitionViewModelCondition></StateTransition>
        <StateTransition stateToId="5:31" duration="120" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyTrigger><DataBindContext sourcePathIds="2:1-2:9" propertyKey="686"/></BindablePropertyTrigger></TransitionPropertyViewModelComparator><TransitionValueTriggerComparator/></TransitionViewModelCondition></StateTransition>
        <StateTransition stateToId="5:30" duration="160" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-2:6" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="false"/></TransitionViewModelCondition></StateTransition>
      </AnyState>
      <ExitState x="200" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:30"/></EntryState>
      <AnimationState x="160" y="120" animationId="4:30" id="5:30"/>
      <AnimationState x="320" y="120" animationId="4:31" id="5:31"/>
    </StateMachineLayer>
  </StateMachine>

  <LinearAnimation loopValue="oneShot" duration="10" name="row_idle" id="4:10">${[keyHold("1:40", "x", 220), keyHold("1:40", "scaleX", 1), keyHold("1:40", "scaleY", 1)].join("")}</LinearAnimation>
  <LinearAnimation loopValue="oneShot" duration="22" name="row_place" id="4:11">${[
    keyHold("1:40", "x", 220),
    keyCubic("1:40", "scaleX", [
      [0, 1],
      [8, 1.05],
      [22, 1],
    ]),
    keyCubic("1:40", "scaleY", [
      [0, 1],
      [8, 1.06],
      [22, 1],
    ]),
  ].join("")}</LinearAnimation>
  <LinearAnimation loopValue="oneShot" duration="42" name="row_retry" id="4:12">${[
    keyCubic("1:40", "x", [
      [0, 220],
      [8, 227],
      [18, 214],
      [28, 224],
      [42, 220],
    ]),
    keyHold("1:40", "scaleX", 1),
    keyHold("1:40", "scaleY", 1),
  ].join("")}</LinearAnimation>
  <LinearAnimation loopValue="oneShot" duration="10" name="magic_off" id="4:20">${keyHold("1:45", "opacity", 0)}</LinearAnimation>
  <LinearAnimation loopValue="oneShot" duration="18" name="magic_on" id="4:21">${keyCubic(
    "1:45",
    "opacity",
    [
      [0, 0],
      [18, 1],
    ],
  )}</LinearAnimation>
  <LinearAnimation loopValue="oneShot" duration="10" name="done_off" id="4:30">${[keyHold("1:50", "opacity", 0), keyHold("1:50", "scaleX", 0.5), keyHold("1:50", "scaleY", 0.5)].join("")}</LinearAnimation>
  <LinearAnimation loopValue="oneShot" duration="24" name="done_on" id="4:31">${[
    keyCubic("1:50", "opacity", [
      [0, 0],
      [12, 1],
      [24, 1],
    ]),
    keyCubic("1:50", "scaleX", [
      [0, 0.5],
      [14, 1.15],
      [24, 1],
    ]),
    keyCubic("1:50", "scaleY", [
      [0, 0.5],
      [14, 1.15],
      [24, 1],
    ]),
  ].join("")}</LinearAnimation>
</Artboard>

<!-- Visibility converters for boxesTotal & boxesFilled -->
<DataConverterRangeMapper minInput="2" maxInput="3" minOutput="0" maxOutput="1" clampLower="true" clampUpper="true" name="ShowBox3" id="3:3"/>
<DataConverterRangeMapper minInput="3" maxInput="4" minOutput="0" maxOutput="1" clampLower="true" clampUpper="true" name="ShowBox4" id="3:4"/>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="0" maxOutput="1" clampLower="true" clampUpper="true" name="Fill1" id="3:11"/>
<DataConverterRangeMapper minInput="1" maxInput="2" minOutput="0" maxOutput="1" clampLower="true" clampUpper="true" name="Fill2" id="3:12"/>
<DataConverterRangeMapper minInput="2" maxInput="3" minOutput="0" maxOutput="1" clampLower="true" clampUpper="true" name="Fill3" id="3:13"/>
<DataConverterRangeMapper minInput="3" maxInput="4" minOutput="0" maxOutput="1" clampLower="true" clampUpper="true" name="Fill4" id="3:14"/>

<!-- Smooth glide converters for continuous blending -->
<DataConverterInterpolator interpolationType="cubic" duration="0.28" name="SmoothBlend" id="3:20">${EASE}</DataConverterInterpolator>
<DataConverterRangeMapper minInput="0" maxInput="100" minOutput="-114" maxOutput="-82" clampLower="true" clampUpper="true" name="MapX1" id="3:25"/>
<DataConverterGroup name="GlideX1" id="3:21"><DataConverterGroupItem converterId="3:25"/><DataConverterGroupItem converterId="3:20"/></DataConverterGroup>
<DataConverterRangeMapper minInput="0" maxInput="100" minOutput="-38" maxOutput="-27" clampLower="true" clampUpper="true" name="MapX2" id="3:26"/>
<DataConverterGroup name="GlideX2" id="3:22"><DataConverterGroupItem converterId="3:26"/><DataConverterGroupItem converterId="3:20"/></DataConverterGroup>
<DataConverterRangeMapper minInput="0" maxInput="100" minOutput="38" maxOutput="27" clampLower="true" clampUpper="true" name="MapX3" id="3:27"/>
<DataConverterGroup name="GlideX3" id="3:23"><DataConverterGroupItem converterId="3:27"/><DataConverterGroupItem converterId="3:20"/></DataConverterGroup>
<DataConverterRangeMapper minInput="0" maxInput="100" minOutput="114" maxOutput="82" clampLower="true" clampUpper="true" name="MapX4" id="3:28"/>
<DataConverterGroup name="GlideX4" id="3:24"><DataConverterGroupItem converterId="3:28"/><DataConverterGroupItem converterId="3:20"/></DataConverterGroup>
<DataConverterRangeMapper minInput="0" maxInput="100" minOutput="74" maxOutput="366" clampLower="true" clampUpper="true" name="MapPuck" id="3:29"/>
<DataConverterGroup name="GlidePuck" id="3:30"><DataConverterGroupItem converterId="3:29"/><DataConverterGroupItem converterId="3:20"/></DataConverterGroup>

<ViewModel defaultInstanceId="2:12" name="BlendingTrain" id="2:1">
  <ViewModelPropertyNumber name="boxesTotal" id="2:2"/>
  <ViewModelPropertyNumber name="boxesFilled" id="2:3"/>
  <ViewModelPropertyNumber name="blendProgress" id="2:4"/>
  <ViewModelPropertyBoolean name="magicE" id="2:5"/>
  <ViewModelPropertyBoolean name="wordComplete" id="2:6"/>
  <ViewModelPropertyTrigger name="place" id="2:7"/>
  <ViewModelPropertyTrigger name="gentleRetry" id="2:8"/>
  <ViewModelPropertyTrigger name="celebrate" id="2:9"/>
  <ViewModelInstance exports="true" name="Default" id="2:12">
    <ViewModelInstanceNumber propertyValue="3" viewModelPropertyId="2:2"/>
    <ViewModelInstanceNumber propertyValue="3" viewModelPropertyId="2:3"/>
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="2:4"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="2:5"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="2:6"/>
    <ViewModelInstanceTrigger viewModelPropertyId="2:7"/>
    <ViewModelInstanceTrigger viewModelPropertyId="2:8"/>
    <ViewModelInstanceTrigger viewModelPropertyId="2:9"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

  writeProject("blending-train", "BlendingTrain", rml, {
    id: "blending-train",
    artboard: "BlendingTrain",
    stateMachine: "BlendingTrain",
    purpose:
      "Continuous Sound-Box Blending Track and Magic Silent-E Arch in the Science of Reading Studio, K-2 Phonics pages, and Phonics Path Player. Sound carriages glide smoothly together as the student sweeps the blending slider, and a golden arch connects final silent-e back to the long vowel.",
    fallback:
      "Semantic HTML Elkonin sound boxes, continuous blending slider, and word readout underneath carry all meaning when Rive is off or reduced motion is active.",
    usedBy: [
      "access-practice-lab/src/sor/sor-rive.js",
      "access-practice-lab/src/views/science-of-reading.js",
    ],
    viewModel: {
      name: "BlendingTrain",
      properties: {
        boxesTotal: {
          type: "number",
          range: [2, 4],
          source: "Number of phoneme/grapheme boxes in the current word (2..4)",
        },
        boxesFilled: {
          type: "number",
          range: [0, 4],
          source: "Count of boxes filled or mapped so far (0..4)",
        },
        blendProgress: {
          type: "number",
          range: [0, 100],
          source: "Continuous blending slider percentage (0 = segmented, 100 = blended whole word)",
        },
        magicE: {
          type: "boolean",
          source: "true when demonstrating a VCe silent-e pattern bridging back to the vowel",
        },
        wordComplete: {
          type: "boolean",
          source: "true when the host checker confirms the word is built or blended",
        },
        place: {
          type: "trigger",
          source: "fired when a sound chip or grapheme tile is placed",
        },
        gentleRetry: {
          type: "trigger",
          source: "fired when a check needs another look (no progress lost)",
        },
        celebrate: {
          type: "trigger",
          source: "fired when a word build or blend completes",
        },
      },
    },
  });
}

buildPhonicsMouth();
buildBlendingTrain();
