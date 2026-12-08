#!/usr/bin/env node
// Generates rive/luma-studio/ (rive.yaml, luma-studio.rml, contract.json):
// Luma's dedicated Interactive English-Language Learning Studio stage in Rive.
// Features: 4-domain WIDA mastery pillars (Listening/Speaking/Reading/Writing),
// live acoustic voice-wave bars, animated sentence-architecture blocks, and
// smooth mastery meter driven strictly by lp/assets/luma/agent.js.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const DIR = join(ROOT, "rive/luma-studio");
mkdirSync(DIR, { recursive: true });

// The Language Page brand palette (no purple)
const C = {
  navy: "FF17324D",
  navyDeep: "FF0D1F33",
  teal: "FF1FA6A2",
  tealDark: "FF0B6E6A",
  tealTint: "FFDDF5F3",
  coral: "FFF2765A",
  coralTint: "FFFDE6DF",
  gold: "FFF2C15B",
  goldTint: "FFFFF6DC",
  emerald: "FF059669",
  paper: "FFF8FAFC",
  line: "FFCBD5E1",
  slate: "FF334155",
};

const EASE = `<CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/>`;

function enumTransitions(propId, list) {
  return list
    .map(
      ({ stateId, enumValId, duration = 180 }) =>
        `<StateTransition stateToId="${stateId}" duration="${duration}" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyEnum><DataBindContext sourcePathIds="2:1-${propId}" propertyKey="637"/></BindablePropertyEnum></TransitionPropertyViewModelComparator><TransitionValueEnumComparator value="${enumValId}"/></TransitionViewModelCondition></StateTransition>`,
    )
    .join("");
}

function keyHold(id, prop, val) {
  return `<KeyedObject objectId="${id}"><KeyedProperty property="${prop}"><KeyFrameDouble value="${val}" frame="0" interpolationType="hold"/></KeyedProperty></KeyedObject>`;
}

function keyCubic(id, prop, frames) {
  return `<KeyedObject objectId="${id}"><KeyedProperty property="${prop}">${frames
    .map(
      ([f, v]) =>
        `<KeyFrameDouble value="${v}" frame="${f}" interpolationType="cubic">${EASE}</KeyFrameDouble>`,
    )
    .join("")}</KeyedProperty></KeyedObject>`;
}

const domains = [
  ["listening", "Listening", "2:50", "4:10", "5:20"],
  ["speaking", "Speaking", "2:51", "4:11", "5:21"],
  ["reading", "Reading", "2:52", "4:12", "5:22"],
  ["writing", "Writing", "2:53", "4:13", "5:23"],
];

const moods = [
  ["ready", "Ready", "2:60", "4:20", "5:30"],
  ["guiding", "Guiding", "2:61", "4:21", "5:31"],
  ["listening", "Listening", "2:62", "4:22", "5:32"],
  ["speaking", "Speaking", "2:63", "4:23", "5:33"],
  ["building", "Building", "2:64", "4:24", "5:34"],
  ["hint", "Hint", "2:65", "4:25", "5:35"],
  ["celebrating", "Celebrating", "2:66", "4:26", "5:36"],
];

// Domain pillar animations: active pillar rises (y=44) and brightens (opacity=1); others rest at y=52, opacity=0.45
const domainAnims = domains
  .map(([key, , , animId], activeIdx) => {
    const keys = [0, 1, 2, 3]
      .map((i) => {
        const y = i === activeIdx ? 42 : 52;
        const op = i === activeIdx ? 1 : 0.42;
        return keyHold(`1:1${i}`, "y", y) + keyHold(`1:1${i}`, "opacity", op);
      })
      .join("");
    return `<LinearAnimation loopValue="oneShot" duration="15" name="domain_${key}" id="${animId}">${keys}</LinearAnimation>`;
  })
  .join("\n");

// Mood animations: beacon lights (1:30 teal, 1:31 gold, 1:32 emerald) + spark burst (1:33)
const moodAnims = moods
  .map(([key, , , animId]) => {
    const t =
      key === "ready" ||
      key === "guiding" ||
      key === "listening" ||
      key === "speaking" ||
      key === "building"
        ? 1
        : 0;
    const g = key === "hint" ? 1 : 0;
    const e = key === "celebrating" ? 1 : 0;
    const sp =
      key === "celebrating"
        ? keyCubic("1:33", "opacity", [
            [0, 1],
            [15, 0.3],
            [30, 1],
          ]) +
          keyCubic("1:33", "scaleX", [
            [0, 0.8],
            [15, 1.2],
            [30, 0.8],
          ]) +
          keyCubic("1:33", "scaleY", [
            [0, 0.8],
            [15, 1.2],
            [30, 0.8],
          ])
        : keyHold("1:33", "opacity", 0) +
          keyHold("1:33", "scaleX", 1) +
          keyHold("1:33", "scaleY", 1);
    return (
      `<LinearAnimation loopValue="${e ? "loop" : "oneShot"}" duration="30" name="mood_${key}" id="${animId}">` +
      keyHold("1:30", "opacity", t) +
      keyHold("1:31", "opacity", g) +
      keyHold("1:32", "opacity", e) +
      sp +
      `</LinearAnimation>`
    );
  })
  .join("\n");

const rml = `<Rive version="1" kind="fragment">
<!-- Luma Personal English Studio Stage: 4 WIDA domain pillars, live acoustic voice waves,
     sentence architecture progress bar, and mastery halo driven by lp/assets/luma/agent.js. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:9" styleId="0:5" width="360" height="156" name="LumaStudio" id="0:1">
  <LayoutComponentStyle name="LumaStudio Style" id="0:5"/>
  <!-- Celebration spark -->
  <Node x="328" y="34" opacity="0" name="spark" id="1:33">
    <Shape x="0" y="0" name="star">
      <PointsPath isClosed="true" name="Path">
        <StraightVertex x="0" y="-12"/><StraightVertex x="4" y="-4"/><StraightVertex x="12" y="0"/><StraightVertex x="4" y="4"/>
        <StraightVertex x="0" y="12"/><StraightVertex x="-4" y="4"/><StraightVertex x="-12" y="0"/><StraightVertex x="-4" y="-4"/>
      </PointsPath>
      <Fill name="Fill"><SolidColor colorValue="${C.gold}" name="Color"/></Fill>
    </Shape>
  </Node>
  <!-- Status beacon -->
  <Shape x="330" y="24" opacity="1" name="beaconTeal" id="1:30"><Ellipse originX="0.5" originY="0.5" width="12" height="12" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill></Shape>
  <Shape x="330" y="24" opacity="0" name="beaconGold" id="1:31"><Ellipse originX="0.5" originY="0.5" width="12" height="12" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.gold}" name="Color"/></Fill></Shape>
  <Shape x="330" y="24" opacity="0" name="beaconEmerald" id="1:32"><Ellipse originX="0.5" originY="0.5" width="12" height="12" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.emerald}" name="Color"/></Fill></Shape>

  <!-- Live acoustic voice-wave bars (pulse when speaking === true) -->
  <Node x="278" y="54" name="voiceWaves">
    <Shape x="-16" y="0" scaleY="0.35" name="wave0" id="1:20"><Rectangle originX="0.5" originY="0.5" width="7" height="36" cornerRadiusTL="3.5" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill></Shape>
    <Shape x="0" y="0" scaleY="0.45" name="wave1" id="1:21"><Rectangle originX="0.5" originY="0.5" width="7" height="44" cornerRadiusTL="3.5" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.coral}" name="Color"/></Fill></Shape>
    <Shape x="16" y="0" scaleY="0.35" name="wave2" id="1:22"><Rectangle originX="0.5" originY="0.5" width="7" height="36" cornerRadiusTL="3.5" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.gold}" name="Color"/></Fill></Shape>
  </Node>

  <!-- 4 WIDA Language Domain Pillars (Listening, Speaking, Reading, Writing) -->
  <Node x="46" y="42" opacity="1" name="pillarListening" id="1:10">
    <Shape x="0" y="0" name="pill"><Rectangle originX="0.5" originY="0.5" width="42" height="42" cornerRadiusTL="10" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.navyDeep}" name="Color"/></Stroke></Shape>
  </Node>
  <Node x="98" y="52" opacity="0.42" name="pillarSpeaking" id="1:11">
    <Shape x="0" y="0" name="pill"><Rectangle originX="0.5" originY="0.5" width="42" height="42" cornerRadiusTL="10" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.coral}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.navyDeep}" name="Color"/></Stroke></Shape>
  </Node>
  <Node x="150" y="52" opacity="0.42" name="pillarReading" id="1:12">
    <Shape x="0" y="0" name="pill"><Rectangle originX="0.5" originY="0.5" width="42" height="42" cornerRadiusTL="10" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.navy}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.navyDeep}" name="Color"/></Stroke></Shape>
  </Node>
  <Node x="202" y="52" opacity="0.42" name="pillarWriting" id="1:13">
    <Shape x="0" y="0" name="pill"><Rectangle originX="0.5" originY="0.5" width="42" height="42" cornerRadiusTL="10" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.gold}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.navyDeep}" name="Color"/></Stroke></Shape>
  </Node>

  <!-- Sentence Architecture progress bar (0..1) -->
  <Shape x="26" y="102" name="sentenceFill">
    <Rectangle originX="0" originY="0.5" width="0" height="14" cornerRadiusTL="7" name="Path">
      <DataBindContext sourcePathIds="2:1-2:5" propertyKey="20" converterId="3:6"/>
    </Rectangle>
    <Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill>
  </Shape>
  <Shape x="180" y="102" name="sentenceTrack"><Rectangle originX="0.5" originY="0.5" width="308" height="14" cornerRadiusTL="7" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.tealTint}" name="Color"/></Fill></Shape>

  <!-- Mastery Progress Bar (0..100) -->
  <Shape x="26" y="130" name="masteryFill">
    <Rectangle originX="0" originY="0.5" width="0" height="10" cornerRadiusTL="5" name="Path">
      <DataBindContext sourcePathIds="2:1-2:4" propertyKey="20" converterId="3:3"/>
    </Rectangle>
    <Fill name="Fill"><SolidColor colorValue="${C.gold}" name="Color"/></Fill>
  </Shape>
  <Shape x="180" y="130" name="masteryTrack"><Rectangle originX="0.5" originY="0.5" width="308" height="10" cornerRadiusTL="5" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.line}" name="Color"/></Fill></Shape>

  <!-- Card background -->
  <Shape x="180" y="78" name="card"><Rectangle originX="0.5" originY="0.5" width="354" height="150" cornerRadiusTL="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.paper}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.line}" name="Color"/></Stroke></Shape>

  <StateMachine name="LumaStudio" id="5:1">
    <StateMachineLayer name="Domain" id="5:2">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:2",
        domains.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
      ${domains.map(([, , , animId, stId], i) => `<AnimationState x="${100 + i * 95}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
    <StateMachineLayer name="Mood" id="5:3">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:3",
        moods.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:30"/></EntryState>
      ${moods.map(([, , , animId, stId], i) => `<AnimationState x="${90 + i * 80}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
    <StateMachineLayer name="Voice" id="5:4">
      <AnyState x="0" y="-120"/>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:40"/></EntryState>
      <AnimationState x="140" y="120" animationId="4:30" id="5:40">
        <StateTransition stateToId="5:41" duration="80" enableEarlyExit="true">
          <TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-2:6" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="true"/></TransitionViewModelCondition>
        </StateTransition>
      </AnimationState>
      <AnimationState x="300" y="120" animationId="4:31" id="5:41">
        <StateTransition stateToId="5:40" duration="120" enableEarlyExit="true">
          <TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-2:6" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="false"/></TransitionViewModelCondition>
        </StateTransition>
      </AnimationState>
    </StateMachineLayer>
  </StateMachine>

  ${domainAnims}
  ${moodAnims}
  <LinearAnimation loopValue="oneShot" duration="12" name="voice_idle" id="4:30">
    ${keyHold("1:20", "scaleY", 0.35)}${keyHold("1:21", "scaleY", 0.45)}${keyHold("1:22", "scaleY", 0.35)}
  </LinearAnimation>
  <LinearAnimation loopValue="loop" duration="24" name="voice_active" id="4:31">
    ${keyCubic("1:20", "scaleY", [
      [0, 0.35],
      [8, 1.0],
      [16, 0.45],
      [24, 0.35],
    ])}
    ${keyCubic("1:21", "scaleY", [
      [0, 0.5],
      [6, 0.35],
      [14, 1.0],
      [24, 0.5],
    ])}
    ${keyCubic("1:22", "scaleY", [
      [0, 0.4],
      [10, 0.95],
      [18, 0.3],
      [24, 0.4],
    ])}
  </LinearAnimation>
</Artboard>
<DataConverterRangeMapper minInput="0" maxInput="100" minOutput="0" maxOutput="308" clampLower="true" clampUpper="true" name="MasteryMap" id="3:1"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.45" name="MGlide" id="3:2">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="MasterySmooth" id="3:3"><DataConverterGroupItem converterId="3:1"/><DataConverterGroupItem converterId="3:2"/></DataConverterGroup>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="0" maxOutput="308" clampLower="true" clampUpper="true" name="SentMap" id="3:4"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.35" name="SGlide" id="3:5">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="SentSmooth" id="3:6"><DataConverterGroupItem converterId="3:4"/><DataConverterGroupItem converterId="3:5"/></DataConverterGroup>
<DataEnumCustom name="StudioDomain" id="2:40">
  ${domains.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<DataEnumCustom name="StudioMood" id="2:41">
  ${moods.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<ViewModel defaultInstanceId="2:9" name="LumaStudio" id="2:1">
  <ViewModelPropertyEnumCustom enumId="2:40" name="domain" id="2:2"/>
  <ViewModelPropertyEnumCustom enumId="2:41" name="mood" id="2:3"/>
  <ViewModelPropertyNumber name="mastery" id="2:4"/>
  <ViewModelPropertyNumber name="sentenceProgress" id="2:5"/>
  <ViewModelPropertyBoolean name="speaking" id="2:6"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    <ViewModelInstanceEnum propertyValue="2:50" viewModelPropertyId="2:2"/>
    <ViewModelInstanceEnum propertyValue="2:60" viewModelPropertyId="2:3"/>
    <ViewModelInstanceNumber propertyValue="20" viewModelPropertyId="2:4"/>
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="2:5"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="2:6"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

const contract = {
  id: "luma-studio",
  artboard: "LumaStudio",
  stateMachine: "LumaStudio",
  purpose:
    "Interactive Rive learning stage for Luma Personal English Studio: 4 WIDA domain pillars, live voice-wave bars, sentence-architecture bar, and mastery meter.",
  fallback:
    "Accessible HTML/SVG domain pillar strip and progress readout inside lp/assets/luma/agent.js.",
  usedBy: ["lp/assets/luma/agent.js"],
  viewModel: {
    name: "LumaStudio",
    properties: {
      domain: {
        type: "enum",
        values: domains.map((d) => d[0]),
        source: "Active WIDA domain in agent.js",
      },
      mood: { type: "enum", values: moods.map((m) => m[0]), source: "Coach state in agent.js" },
      mastery: { type: "number", range: [0, 100], source: "Session mastery score (0..100)" },
      sentenceProgress: {
        type: "number",
        range: [0, 1],
        source: "Fraction of sentence blocks assembled",
      },
      speaking: { type: "boolean", source: "Active TTS or microphone state" },
    },
  },
};

writeFileSync(join(DIR, "rive.yaml"), "name: luma-studio\nmain: LumaStudio\n");
writeFileSync(join(DIR, "luma-studio.rml"), `${rml.trim()}\n`);
writeFileSync(join(DIR, "contract.json"), `${JSON.stringify(contract, null, 2)}\n`);
console.log("authored rive/luma-studio/");
