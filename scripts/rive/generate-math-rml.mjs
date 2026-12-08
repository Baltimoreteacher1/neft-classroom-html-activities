#!/usr/bin/env node
// Programmatic authoring script for EduWonderLab's 7 reusable Rive mathematics
// and Family Practice assets. Generates clean, editable RML, rive.yaml, and
// contract.json files under rive/<id>/ that can be verified with `rive --verify`,
// `rive inspect --summary`, rendered with `rive --screenshot`, opened in the
// Rive Editor via `--rev` / `rive push`, and compiled via `npm run build:rive`.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const RIVE_DIR = join(ROOT, "rive");

// EduWonderLab visual design tokens (no purple #4A2580; high-contrast editorial math palette)
export const C = {
  ink: "FF0F172A",
  slate: "FF1E293B",
  slateMid: "FF334155",
  slateSoft: "FF64748B",
  line: "FFCBD5E1",
  paper: "FFF8FAFC",
  card: "FFFFFFFF",
  teal: "FF0D7A74",
  tealLight: "FF14B8A6",
  tealTint: "FFCCFBF1",
  cobalt: "FF2563EB",
  cobaltTint: "FFDBEAFE",
  amber: "FFD97706",
  amberLight: "FFF59E0B",
  amberTint: "FFFEF3C7",
  emerald: "FF059669",
  emeraldLight: "FF10B981",
  emeraldTint: "FFD1FAE5",
  coral: "FFDC2626",
  coralLight: "FFEF4444",
  coralTint: "FFFEE2E2",
  skinWarm: "FFE0AC82",
  skinShade: "FFC98F63",
};

export const EASE = `<CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/>`;

export function enumTransitions(propId, states) {
  return states
    .map(
      ({ stateId, enumValId, duration = 200 }) =>
        `<StateTransition stateToId="${stateId}" duration="${duration}" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyEnum><DataBindContext sourcePathIds="2:1-${propId}" propertyKey="637"/></BindablePropertyEnum></TransitionPropertyViewModelComparator><TransitionValueEnumComparator value="${enumValId}"/></TransitionViewModelCondition></StateTransition>`,
    )
    .join("");
}

export function keyHold(objId, prop, val) {
  return `<KeyedObject objectId="${objId}"><KeyedProperty property="${prop}"><KeyFrameDouble value="${val}" frame="0" interpolationType="hold"/></KeyedProperty></KeyedObject>`;
}

export function keyCubic(objId, prop, frames) {
  const kf = frames
    .map(
      ([f, v]) =>
        `<KeyFrameDouble value="${v}" frame="${f}" interpolationType="cubic">${EASE}</KeyFrameDouble>`,
    )
    .join("");
  return `<KeyedObject objectId="${objId}"><KeyedProperty property="${prop}">${kf}</KeyedProperty></KeyedObject>`;
}

// The mathematics each companion draws, as data/ccss-standards.json `topic` labels (plus single standards whose topic
// label is broader than the picture). validate:rive-alignment refuses a lesson whose standard topic is not listed here.
const TOPICS = {
  "math-balance": { topics: ["inequalities"], standards: [] },
  "algebra-tiles": { topics: ["expressions"], standards: [] },
  "ratio-percent": { topics: ["ratios"], standards: [] },
  "number-coord": { topics: ["number-line", "coordinate-plane"], standards: ["6.AT.11"] },
  "geometry-morph": { topics: ["area", "surface-area", "volume"], standards: [] },
  "stats-balance": { topics: ["statistics"], standards: [] },
  "long-division": { topics: ["decimals"], standards: [] },
  "decimal-place": { topics: ["decimals"], standards: [] },
  "fraction-groups": { topics: ["fractions"], standards: [] },
  "factor-multiple": { topics: ["factors"], standards: ["6.AT.7"] },
  "exponent-grow": { topics: ["exponents"], standards: ["6.AT.6c"] },
  "data-shape": { topics: ["statistics"], standards: [] },
};

export function writeProject(id, artboard, rml, contract) {
  if (TOPICS[id]) contract = { ...contract, ...TOPICS[id] };
  const dir = join(RIVE_DIR, id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "rive.yaml"), `name: ${id}\nmain: ${artboard}\n`);
  writeFileSync(join(dir, `${id}.rml`), `${rml.trim()}\n`);
  writeFileSync(join(dir, "contract.json"), `${JSON.stringify(contract, null, 2)}\n`);
  console.log(`authored rive/${id}/ (${rml.length} chars)`);
}

// ============================================================================
// 1. FAMILY GUIDE (Articulated middle-school-respectful bilingual family mentor)
// ============================================================================
function buildFamilyGuide() {
  const moods = [
    ["welcoming", "Welcoming", "2:50", "4:10", "5:20"],
    ["listening", "Listening", "2:51", "4:11", "5:21"],
    ["thinking", "Thinking", "2:52", "4:12", "5:22"],
    ["explaining", "Explaining", "2:53", "4:13", "5:23"],
    ["demonstrating", "Demonstrating", "2:54", "4:14", "5:24"],
    ["pointing", "Pointing", "2:55", "4:15", "5:25"],
    ["encouraging", "Encouraging", "2:56", "4:16", "5:26"],
    ["celebrating", "Celebrating", "2:57", "4:17", "5:27"],
    ["waiting", "Waiting", "2:58", "4:18", "5:28"],
    ["resting", "Resting", "2:59", "4:19", "5:29"],
  ];

  const stages = [
    ["see", "SeeIt", "2:60", "4:30", "5:40"],
    ["try_together", "TryTogether", "2:61", "4:31", "5:41"],
    ["try_solo", "TrySolo", "2:62", "4:32", "5:42"],
    ["explain", "ExplainIt", "2:63", "4:33", "5:43"],
  ];

  // Pose definitions: [headRot, armRot, armY, bodyY, badgeOpacity, sparkOpacity]
  const poses = {
    welcoming: [0.04, -0.55, 0, -2, 0.9, 0],
    listening: [-0.08, 0.1, 4, 0, 0.5, 0],
    thinking: [0.1, -0.35, -4, 0, 1, 0],
    explaining: [0.02, -0.45, -2, -1, 1, 0],
    demonstrating: [-0.05, -0.75, -6, -2, 1, 0.7],
    pointing: [-0.04, -0.95, -8, -1, 1, 0.5],
    encouraging: [0.06, -0.3, -2, -3, 1, 0.4],
    celebrating: [0, -1.15, -10, -8, 1, 1],
    waiting: [0, 0.15, 4, 0, 0.35, 0],
    resting: [0.06, 0.25, 6, 3, 0.2, 0],
  };

  const moodAnims = moods
    .map(([key, , , animId]) => {
      const [hr, ar, ay, by, bo, so] = poses[key];
      const bob = key === "celebrating" ? by - 6 : by - 2;
      return (
        `<LinearAnimation loopValue="loop" duration="90" name="mood_${key}" id="${animId}">` +
        keyCubic("1:10", "rotation", [
          [0, hr],
          [45, hr + 0.03],
          [90, hr],
        ]) +
        keyCubic("1:12", "rotation", [
          [0, ar],
          [45, ar - 0.08],
          [90, ar],
        ]) +
        keyHold("1:12", "y", -22 + ay) +
        keyCubic("1:11", "y", [
          [0, 118 + by],
          [45, 118 + bob],
          [90, 118 + by],
        ]) +
        keyHold("1:14", "opacity", bo) +
        keyCubic("1:15", "opacity", [
          [0, so],
          [45, so * 0.6],
          [90, so],
        ]) +
        `</LinearAnimation>`
      );
    })
    .join("\n");

  // Stage indicator dots (1:20..1:23)
  const stageAnims = stages
    .map(([key, , , animId], idx) => {
      const keys = [0, 1, 2, 3]
        .map((i) => keyHold(`1:2${i}`, "opacity", i <= idx ? 1 : 0.28))
        .join("");
      return `<LinearAnimation loopValue="oneShot" duration="15" name="stage_${key}" id="${animId}">${keys}</LinearAnimation>`;
    })
    .join("\n");

  const rml = `<Rive version="1" kind="fragment">
<!-- EduWonderLab Family Math Guide: articulated middle-school-respectful mentor for Family Practice.
     Driven strictly by real page events (tab stage, check verdicts, goal progress, hwVoice speech). -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:9" styleId="0:5" width="220" height="180" name="FamilyGuide" id="0:1">
  <LayoutComponentStyle name="FamilyGuide Style" id="0:5"/>
  <!-- Stage progression dots (See it -> Try together -> Try solo -> Explain it) -->
  <Shape x="74" y="164" opacity="1" name="stageDot0" id="1:20"><Ellipse originX="0.5" originY="0.5" width="9" height="9" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill></Shape>
  <Shape x="98" y="164" opacity="0.28" name="stageDot1" id="1:21"><Ellipse originX="0.5" originY="0.5" width="9" height="9" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill></Shape>
  <Shape x="122" y="164" opacity="0.28" name="stageDot2" id="1:22"><Ellipse originX="0.5" originY="0.5" width="9" height="9" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill></Shape>
  <Shape x="146" y="164" opacity="0.28" name="stageDot3" id="1:23"><Ellipse originX="0.5" originY="0.5" width="9" height="9" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.emerald}" name="Color"/></Fill></Shape>
  <!-- Goal progress fill bar -->
  <Shape x="30" y="148" name="goalFill">
    <Rectangle originX="0" originY="0.5" width="0" height="6" cornerRadiusTL="3" name="Path">
      <DataBindContext sourcePathIds="2:1-2:4" propertyKey="20" converterId="3:3"/>
    </Rectangle>
    <Fill name="Fill"><SolidColor colorValue="${C.emerald}" name="Color"/></Fill>
  </Shape>
  <Shape x="110" y="148" name="goalTrack">
    <Rectangle originX="0.5" originY="0.5" width="160" height="6" cornerRadiusTL="3" name="Path"/>
    <Fill name="Fill"><SolidColor colorValue="${C.line}" name="Color"/></Fill>
  </Shape>
  <!-- Spark / insight cue -->
  <Node x="164" y="40" opacity="0" name="insightSpark" id="1:15">
    <Shape x="0" y="0" name="diamond">
      <PointsPath isClosed="true" name="Path">
        <StraightVertex x="0" y="-11"/><StraightVertex x="4" y="-4"/><StraightVertex x="11" y="0"/><StraightVertex x="4" y="4"/>
        <StraightVertex x="0" y="11"/><StraightVertex x="-4" y="4"/><StraightVertex x="-11" y="0"/><StraightVertex x="-4" y="-4"/>
      </PointsPath>
      <Fill name="Fill"><SolidColor colorValue="${C.amberLight}" name="Color"/></Fill>
    </Shape>
  </Node>
  <!-- Math cue badge -->
  <Node x="168" y="72" opacity="0.9" name="cueBadge" id="1:14">
    <Shape x="0" y="-3" name="eqTop"><Rectangle originX="0.5" originY="0.5" width="16" height="3" cornerRadiusTL="1.5" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill></Shape>
    <Shape x="0" y="4" name="eqBot"><Rectangle originX="0.5" originY="0.5" width="16" height="3" cornerRadiusTL="1.5" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill></Shape>
    <Shape x="0" y="0" name="badgeBg">
      <Rectangle originX="0.5" originY="0.5" width="38" height="26" cornerRadiusTL="8" name="Path"/>
      <Fill name="Fill"><SolidColor colorValue="${C.tealTint}" name="Color"/></Fill>
      <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.teal}" name="Color"/></Stroke>
    </Shape>
  </Node>
  <!-- Articulated character rig -->
  <Node x="106" y="118" name="bodyRig" id="1:11">
    <!-- Pointing / gesturing arm (pivots at shoulder) -->
    <Node x="28" y="-22" name="armRig" id="1:12">
      <Shape x="16" y="0" name="armShape">
        <Rectangle originX="0.5" originY="0.5" width="34" height="11" cornerRadiusTL="5.5" name="Path"/>
        <Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"><DataBindContext sourcePathIds="2:1-2:6" propertyKey="37"/></SolidColor></Fill>
        <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke>
      </Shape>
      <Shape x="34" y="0" name="hand">
        <Ellipse originX="0.5" originY="0.5" width="13" height="13" name="Path"/>
        <Fill name="Fill"><SolidColor colorValue="${C.skinWarm}" name="Color"/></Fill>
        <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke>
      </Shape>
    </Node>
    <!-- Collar lapel detail (before torso so it draws on top) -->
    <Shape x="0" y="-18" name="collar">
      <PointsPath isClosed="true" name="Path">
        <StraightVertex x="-12" y="-6"/><StraightVertex x="0" y="6"/><StraightVertex x="12" y="-6"/>
      </PointsPath>
      <Fill name="Fill"><SolidColor colorValue="${C.paper}" name="Color"/></Fill>
    </Shape>
    <!-- Torso -->
    <Shape x="0" y="-4" name="torso">
      <Rectangle originX="0.5" originY="0.5" width="60" height="44" cornerRadiusTL="16" name="Path"/>
      <Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"><DataBindContext sourcePathIds="2:1-2:6" propertyKey="37"/></SolidColor></Fill>
      <Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke>
    </Shape>
    <!-- Articulated head -->
    <Node x="0" y="-48" name="headRig" id="1:10">
      <!-- Mouth (open when hwVoice speaks) -->
      <Shape x="0" y="11" scaleY="0.25" name="mouth" id="1:13">
        <Ellipse originX="0.5" originY="0.5" width="13" height="10" name="Path"/>
        <Fill name="Fill"><SolidColor colorValue="${C.ink}" name="Color"/></Fill>
      </Shape>
      <!-- Eyes + glasses (editorial, middle-school friendly) -->
      <Node x="0" y="-2" name="eyes" id="1:16">
        <Shape x="-10" y="0" name="eyeL"><Ellipse originX="0.5" originY="0.5" width="6" height="6" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.ink}" name="Color"/></Fill></Shape>
        <Shape x="10" y="0" name="eyeR"><Ellipse originX="0.5" originY="0.5" width="6" height="6" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.ink}" name="Color"/></Fill></Shape>
      </Node>
      <Shape x="-10" y="-2" name="glassL"><Rectangle originX="0.5" originY="0.5" width="16" height="12" cornerRadiusTL="4" name="Path"/><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.slate}" name="Color"/></Stroke></Shape>
      <Shape x="10" y="-2" name="glassR"><Rectangle originX="0.5" originY="0.5" width="16" height="12" cornerRadiusTL="4" name="Path"/><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.slate}" name="Color"/></Stroke></Shape>
      <Shape x="0" y="-2" name="bridge"><Rectangle originX="0.5" originY="0.5" width="5" height="2" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.slate}" name="Color"/></Fill></Shape>
      <!-- Hair cap -->
      <Shape x="0" y="-17" name="hair">
        <Rectangle originX="0.5" originY="0.5" width="48" height="18" cornerRadiusTL="9" name="Path"/>
        <Fill name="Fill"><SolidColor colorValue="${C.slate}" name="Color"/></Fill>
      </Shape>
      <!-- Head circle -->
      <Shape x="0" y="0" name="head">
        <Ellipse originX="0.5" originY="0.5" width="46" height="46" name="Path"/>
        <Fill name="Fill"><SolidColor colorValue="${C.skinWarm}" name="Color"/></Fill>
        <Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke>
      </Shape>
    </Node>
  </Node>
  <!-- Background card -->
  <Shape x="110" y="90" name="card">
    <Rectangle originX="0.5" originY="0.5" width="214" height="174" cornerRadiusTL="16" name="Path"/>
    <Fill name="Fill"><SolidColor colorValue="${C.paper}" name="Color"/></Fill>
    <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.line}" name="Color"/></Stroke>
  </Shape>

  <StateMachine name="FamilyGuide" id="5:1">
    <StateMachineLayer name="Mood" id="5:2">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:2",
        moods.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
      ${moods.map(([, , , animId, stId], i) => `<AnimationState x="${120 + i * 70}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
    <StateMachineLayer name="Mouth" id="5:3">
      <AnyState x="0" y="-120"/>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:30"/></EntryState>
      <AnimationState x="160" y="120" animationId="4:20" id="5:30">
        <StateTransition stateToId="5:31" duration="60" enableEarlyExit="true">
          <TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-2:3" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="true"/></TransitionViewModelCondition>
        </StateTransition>
      </AnimationState>
      <AnimationState x="320" y="120" animationId="4:21" id="5:31">
        <StateTransition stateToId="5:30" duration="60" enableEarlyExit="true">
          <TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-2:3" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="false"/></TransitionViewModelCondition>
        </StateTransition>
      </AnimationState>
    </StateMachineLayer>
    <StateMachineLayer name="Stage" id="5:4">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:5",
        stages.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId, duration: 120 })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:40"/></EntryState>
      ${stages.map(([, , , animId, stId], i) => `<AnimationState x="${120 + i * 90}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
    <StateMachineLayer name="Blink" id="5:5">
      <AnyState x="0" y="-120"/>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:50"/></EntryState>
      <AnimationState x="160" y="120" animationId="4:40" id="5:50"/>
    </StateMachineLayer>
  </StateMachine>

  ${moodAnims}
  <LinearAnimation loopValue="oneShot" duration="10" name="mouth_closed" id="4:20">${keyHold("1:13", "scaleY", 0.25)}</LinearAnimation>
  <LinearAnimation loopValue="loop" duration="18" name="mouth_talk" id="4:21">${keyCubic(
    "1:13",
    "scaleY",
    [
      [0, 0.3],
      [9, 1.0],
      [18, 0.3],
    ],
  )}</LinearAnimation>
  ${stageAnims}
  <LinearAnimation loopValue="loop" duration="240" name="blink" id="4:40">${keyCubic(
    "1:16",
    "scaleY",
    [
      [0, 1],
      [218, 1],
      [224, 0.1],
      [230, 1],
      [240, 1],
    ],
  )}</LinearAnimation>
</Artboard>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="0" maxOutput="160" clampLower="true" clampUpper="true" name="GoalToWidth" id="3:1"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.45" name="Glide" id="3:2">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="GoalBar" id="3:3"><DataConverterGroupItem converterId="3:1"/><DataConverterGroupItem converterId="3:2"/></DataConverterGroup>
<DataEnumCustom name="GuideMood" id="2:40">
  ${moods.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<DataEnumCustom name="GuideStage" id="2:41">
  ${stages.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<ViewModel defaultInstanceId="2:9" name="FamilyGuide" id="2:1">
  <ViewModelPropertyEnumCustom enumId="2:40" name="mood" id="2:2"/>
  <ViewModelPropertyBoolean name="mouthOpen" id="2:3"/>
  <ViewModelPropertyNumber name="progress" id="2:4"/>
  <ViewModelPropertyEnumCustom enumId="2:41" name="stage" id="2:5"/>
  <ViewModelPropertyColor name="accent" id="2:6"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    <ViewModelInstanceEnum propertyValue="2:50" viewModelPropertyId="2:2"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="2:3"/>
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="2:4"/>
    <ViewModelInstanceEnum propertyValue="2:60" viewModelPropertyId="2:5"/>
    <ViewModelInstanceColor propertyValue="${C.teal}" viewModelPropertyId="2:6"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

  writeProject("family-guide", "FamilyGuide", rml, {
    id: "family-guide",
    artboard: "FamilyGuide",
    stateMachine: "FamilyGuide",
    purpose:
      "Middle-school-respectful bilingual Family Math Guide reacting to tab stages, check verdicts, goal progress, and real speech boundaries",
    fallback: "Existing Family Studio CSS/SVG buddy and bilingual text cards",
    usedBy: ["assets/rive/rive-math-engine.js", "scripts/lib/homework-v4.core.js"],
    viewModel: {
      name: "FamilyGuide",
      properties: {
        mood: {
          type: "enum",
          values: moods.map((m) => m[0]),
          source: "homework-v4.core.js tab/check/goal events",
        },
        mouthOpen: {
          type: "boolean",
          source: "hwVoice.speak active speech state",
        },
        progress: {
          type: "number",
          range: [0, 1],
          source: "hwGoalSnapshot().done / hwGoalSnapshot().goal",
        },
        stage: {
          type: "enum",
          values: stages.map((s) => s[0]),
          source: "See it -> Try together -> Try solo -> Explain it progression",
        },
        accent: {
          type: "color",
          source: "Unit accent token",
        },
      },
    },
  });
}

// ============================================================================
// 2. MATH BALANCE (Unit 8 Equations & Inequalities Balance Laboratory)
// ============================================================================
function buildMathBalance() {
  const statuses = [
    ["idle", "Idle", "2:50", "4:10", "5:20", [0, 1, 0]],
    ["unbalanced", "Unbalanced", "2:51", "4:11", "5:21", [0, 1, 0]],
    ["balanced", "Balanced", "2:52", "4:12", "5:22", [1, 0, 0]],
    ["misconception", "Misconception", "2:53", "4:13", "5:23", [0, 0, 1]],
    ["solved", "Solved", "2:54", "4:14", "5:24", [1, 0, 0]],
  ];
  const ops = [
    ["idle", "Idle", "2:60", "4:20", "5:30"],
    ["add", "Add", "2:61", "4:21", "5:31"],
    ["remove", "Remove", "2:62", "4:22", "5:32"],
    ["divide", "Divide", "2:63", "4:23", "5:33"],
  ];

  const statusAnims = statuses
    .map(([key, , , animId, , [g, a, r]]) => {
      const shake =
        key === "misconception"
          ? keyCubic("1:1", "x", [
              [0, 180],
              [6, 176],
              [12, 184],
              [18, 178],
              [24, 180],
            ])
          : keyHold("1:1", "x", 180);
      const pulse =
        key === "solved"
          ? keyCubic("1:10", "scaleX", [
              [0, 1],
              [15, 1.25],
              [30, 1],
            ]) +
            keyCubic("1:10", "scaleY", [
              [0, 1],
              [15, 1.25],
              [30, 1],
            ])
          : keyHold("1:10", "scaleX", 1) + keyHold("1:10", "scaleY", 1);
      return (
        `<LinearAnimation loopValue="${key === "misconception" ? "loop" : "oneShot"}" duration="30" name="status_${key}" id="${animId}">` +
        keyHold("1:10", "opacity", g) +
        keyHold("1:11", "opacity", a) +
        keyHold("1:12", "opacity", r) +
        shake +
        pulse +
        `</LinearAnimation>`
      );
    })
    .join("\n");

  const opAnims = ops
    .map(([key, , , animId]) => {
      const y = key === "add" ? -8 : key === "remove" ? 8 : 0;
      const sc = key === "divide" ? 0.85 : 1;
      return (
        `<LinearAnimation loopValue="oneShot" duration="24" name="op_${key}" id="${animId}">` +
        keyCubic("1:20", "y", [
          [0, -18],
          [12, -18 + y],
          [24, -18],
        ]) +
        keyCubic("1:21", "y", [
          [0, -18],
          [12, -18 + y],
          [24, -18],
        ]) +
        keyCubic("1:20", "scaleX", [
          [0, 1],
          [12, sc],
          [24, 1],
        ]) +
        keyCubic("1:21", "scaleX", [
          [0, 1],
          [12, sc],
          [24, 1],
        ]) +
        `</LinearAnimation>`
      );
    })
    .join("\n");

  const rml = `<Rive version="1" kind="fragment">
<!-- EduWonderLab Equation Balance Laboratory: beam tilt & loads driven by authoritative JS math (left - right). -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:9" styleId="0:5" width="360" height="170" name="MathBalance" id="0:1">
  <LayoutComponentStyle name="MathBalance Style" id="0:5"/>
  <!-- Fulcrum indicator lights -->
  <Shape x="180" y="132" opacity="0" name="lightBalanced" id="1:10"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.emerald}" name="Color"/></Fill></Shape>
  <Shape x="180" y="132" opacity="1" name="lightUnbalanced" id="1:11"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.amber}" name="Color"/></Fill></Shape>
  <Shape x="180" y="132" opacity="0" name="lightMisconception" id="1:12"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.coral}" name="Color"/></Fill></Shape>
  <!-- Tilting balance beam (rotation bound to tilt -1..1) -->
  <Node x="180" y="88" name="beamGroup" id="1:1">
    <DataBindContext sourcePathIds="2:1-2:2" propertyKey="15" converterId="3:3"/>
    <!-- Left pan & load bar -->
    <Node x="-108" y="-18" name="leftPan" id="1:20">
      <Shape x="0" y="12" name="panBase"><Rectangle originX="0.5" originY="0.5" width="76" height="8" cornerRadiusTL="4" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.slate}" name="Color"/></Fill></Shape>
      <Shape x="0" y="6" name="leftLoadBar">
        <Rectangle originX="0.5" originY="1" width="52" height="24" cornerRadiusTL="5" name="Path">
          <DataBindContext sourcePathIds="2:1-2:3" propertyKey="21" converterId="3:6"/>
        </Rectangle>
        <Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill>
        <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke>
      </Shape>
    </Node>
    <!-- Right pan & load bar -->
    <Node x="108" y="-18" name="rightPan" id="1:21">
      <Shape x="0" y="12" name="panBase"><Rectangle originX="0.5" originY="0.5" width="76" height="8" cornerRadiusTL="4" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.slate}" name="Color"/></Fill></Shape>
      <Shape x="0" y="6" name="rightLoadBar">
        <Rectangle originX="0.5" originY="1" width="52" height="24" cornerRadiusTL="5" name="Path">
          <DataBindContext sourcePathIds="2:1-2:4" propertyKey="21" converterId="3:6"/>
        </Rectangle>
        <Fill name="Fill"><SolidColor colorValue="${C.cobalt}" name="Color"/></Fill>
        <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke>
      </Shape>
    </Node>
    <!-- Beam bar -->
    <Shape x="0" y="0" name="beamBar">
      <Rectangle originX="0.5" originY="0.5" width="248" height="10" cornerRadiusTL="5" name="Path"/>
      <Fill name="Fill"><SolidColor colorValue="${C.slate}" name="Color"/></Fill>
    </Shape>
    <Shape x="0" y="0" name="pivotPin"><Ellipse originX="0.5" originY="0.5" width="14" height="14" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.paper}" name="Color"/></Fill><Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke></Shape>
  </Node>
  <!-- Fulcrum pedestal -->
  <Shape x="180" y="122" name="fulcrum">
    <PointsPath isClosed="true" name="Path">
      <StraightVertex x="0" y="-32"/><StraightVertex x="30" y="28"/><StraightVertex x="-30" y="28"/>
    </PointsPath>
    <Fill name="Fill"><SolidColor colorValue="${C.slateMid}" name="Color"/></Fill>
    <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke>
  </Shape>
  <Shape x="180" y="152" name="base"><Rectangle originX="0.5" originY="0.5" width="140" height="8" cornerRadiusTL="4" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.slate}" name="Color"/></Fill></Shape>
  <!-- Card background -->
  <Shape x="180" y="85" name="card"><Rectangle originX="0.5" originY="0.5" width="354" height="164" cornerRadiusTL="14" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.paper}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.line}" name="Color"/></Stroke></Shape>

  <StateMachine name="MathBalance" id="5:1">
    <StateMachineLayer name="Status" id="5:2">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:5",
        statuses.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
      ${statuses.map(([, , , animId, stId], i) => `<AnimationState x="${120 + i * 90}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
    <StateMachineLayer name="Operation" id="5:3">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:6",
        ops.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId, duration: 120 })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:30"/></EntryState>
      ${ops.map(([, , , animId, stId], i) => `<AnimationState x="${120 + i * 90}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
  </StateMachine>
  ${statusAnims}
  ${opAnims}
</Artboard>
<DataConverterRangeMapper minInput="-1" maxInput="1" minOutput="-0.28" maxOutput="0.28" clampLower="true" clampUpper="true" name="TiltToRad" id="3:1"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.45" name="TiltGlide" id="3:2">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="TiltSmooth" id="3:3"><DataConverterGroupItem converterId="3:1"/><DataConverterGroupItem converterId="3:2"/></DataConverterGroup>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="8" maxOutput="54" clampLower="true" clampUpper="true" name="LoadToHeight" id="3:4"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.35" name="LoadGlide" id="3:5">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="LoadSmooth" id="3:6"><DataConverterGroupItem converterId="3:4"/><DataConverterGroupItem converterId="3:5"/></DataConverterGroup>
<DataEnumCustom name="BalanceStatus" id="2:40">
  ${statuses.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<DataEnumCustom name="BalanceOp" id="2:41">
  ${ops.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<ViewModel defaultInstanceId="2:9" name="MathBalance" id="2:1">
  <ViewModelPropertyNumber name="tilt" id="2:2"/>
  <ViewModelPropertyNumber name="leftLoad" id="2:3"/>
  <ViewModelPropertyNumber name="rightLoad" id="2:4"/>
  <ViewModelPropertyEnumCustom enumId="2:40" name="status" id="2:5"/>
  <ViewModelPropertyEnumCustom enumId="2:41" name="op" id="2:6"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="2:2"/>
    <ViewModelInstanceNumber propertyValue="0.5" viewModelPropertyId="2:3"/>
    <ViewModelInstanceNumber propertyValue="0.5" viewModelPropertyId="2:4"/>
    <ViewModelInstanceEnum propertyValue="2:50" viewModelPropertyId="2:5"/>
    <ViewModelInstanceEnum propertyValue="2:60" viewModelPropertyId="2:6"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

  writeProject("math-balance", "MathBalance", rml, {
    id: "math-balance",
    artboard: "MathBalance",
    stateMachine: "MathBalance",
    purpose:
      "Equation & inequality balance scale visualizing real left-vs-right difference and equality-preserving operations",
    fallback: "Authoritative SVG balance scale and exact rational equation readout",
    usedBy: ["assets/rive/rive-math-engine.js", "curriculum/learning-labs/shared/model.mjs"],
    viewModel: {
      name: "MathBalance",
      properties: {
        tilt: {
          type: "number",
          range: [-1, 1],
          source: "Normalized (right - left) from math.mjs evaluate()",
        },
        leftLoad: {
          type: "number",
          range: [0, 1],
          source: "Normalized left-hand expression value",
        },
        rightLoad: { type: "number", range: [0, 1], source: "Normalized right-hand target value" },
        status: {
          type: "enum",
          values: statuses.map((s) => s[0]),
          source: "Equality & misconception state",
        },
        op: { type: "enum", values: ops.map((o) => o[0]), source: "Last balance operation" },
      },
    },
  });
}

// ============================================================================
// 3. ALGEBRA TILES (Unit 6 Expressions, Distribution, Like Terms)
// ============================================================================
function buildAlgebraTiles() {
  const statuses = [
    ["idle", "Idle", "2:50", "4:10", "5:20"],
    ["grouped", "Grouped", "2:51", "4:11", "5:21"],
    ["expanded", "Expanded", "2:52", "4:12", "5:22"],
    ["partial_distribute", "PartialDistribute", "2:53", "4:13", "5:23"],
    ["unlike_terms", "UnlikeTerms", "2:54", "4:14", "5:24"],
    ["solved", "Solved", "2:55", "4:15", "5:25"],
  ];

  const statusAnims = statuses
    .map(([key, , , animId]) => {
      const warn = key === "partial_distribute" || key === "unlike_terms" ? 1 : 0;
      const ok = key === "solved" ? 1 : 0;
      const splitX = key === "expanded" || key === "solved" ? 16 : 0;
      const uShake =
        key === "partial_distribute"
          ? keyCubic("1:12", "y", [
              [0, 88],
              [8, 82],
              [16, 92],
              [24, 88],
            ])
          : keyHold("1:12", "y", 88);
      return (
        `<LinearAnimation loopValue="${warn ? "loop" : "oneShot"}" duration="24" name="status_${key}" id="${animId}">` +
        keyCubic("1:11", "x", [
          [0, 112],
          [24, 112 - splitX],
        ]) +
        keyCubic("1:12", "x", [
          [0, 238],
          [24, 238 + splitX],
        ]) +
        uShake +
        keyHold("1:13", "opacity", warn) +
        keyHold("1:14", "opacity", ok) +
        `</LinearAnimation>`
      );
    })
    .join("\n");

  const rml = `<Rive version="1" kind="fragment">
<!-- EduWonderLab Algebra Tiles Studio: visualizes grouping a(x + b) <-> ax + ab, like terms, and partial-distribution traps. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:9" styleId="0:5" width="360" height="170" name="AlgebraTiles" id="0:1">
  <LayoutComponentStyle name="AlgebraTiles Style" id="0:5"/>
  <!-- Status badges -->
  <Shape x="334" y="24" opacity="0" name="badgeWarn" id="1:13"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.coral}" name="Color"/></Fill></Shape>
  <Shape x="334" y="24" opacity="0" name="badgeOk" id="1:14"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.emerald}" name="Color"/></Fill></Shape>
  <!-- Variable x tiles cluster (width bound to xScale, height bound to groups) -->
  <Node x="112" y="88" name="xCluster" id="1:11">
    <Shape x="0" y="0" name="xTileBlock">
      <Rectangle originX="0.5" originY="0.5" width="90" height="60" cornerRadiusTL="8" name="Path">
        <DataBindContext sourcePathIds="2:1-2:3" propertyKey="20" converterId="3:3"/>
        <DataBindContext sourcePathIds="2:1-2:2" propertyKey="21" converterId="3:6"/>
      </Rectangle>
      <Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill>
      <Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke>
    </Shape>
  </Node>
  <!-- Constant unit tiles cluster (width bound to unitScale, height bound to groups) -->
  <Node x="238" y="88" name="unitCluster" id="1:12">
    <Shape x="0" y="0" name="unitTileBlock">
      <Rectangle originX="0.5" originY="0.5" width="76" height="60" cornerRadiusTL="8" name="Path">
        <DataBindContext sourcePathIds="2:1-2:4" propertyKey="20" converterId="3:3"/>
        <DataBindContext sourcePathIds="2:1-2:2" propertyKey="21" converterId="3:6"/>
      </Rectangle>
      <Fill name="Fill"><SolidColor colorValue="${C.amberLight}" name="Color"/></Fill>
      <Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke>
    </Shape>
  </Node>
  <!-- Outer grouping frame (visible when grouped, fades when distributed) -->
  <Shape x="175" y="88" opacity="1" name="groupFrame" id="1:15">
    <Rectangle originX="0.5" originY="0.5" width="290" height="118" cornerRadiusTL="12" name="Path"/>
    <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.cobalt}" name="Color"/></Stroke>
  </Shape>
  <!-- Card background -->
  <Shape x="180" y="85" name="card"><Rectangle originX="0.5" originY="0.5" width="354" height="164" cornerRadiusTL="14" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.paper}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.line}" name="Color"/></Stroke></Shape>

  <StateMachine name="AlgebraTiles" id="5:1">
    <StateMachineLayer name="Status" id="5:2">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:6",
        statuses.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
      ${statuses.map(([, , , animId, stId], i) => `<AnimationState x="${100 + i * 80}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
    <StateMachineLayer name="Distribute" id="5:3">
      <AnyState x="0" y="-120"/>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:30"/></EntryState>
      <AnimationState x="140" y="120" animationId="4:20" id="5:30">
        <StateTransition stateToId="5:31" duration="220" enableEarlyExit="true">
          <TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-2:5" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="true"/></TransitionViewModelCondition>
        </StateTransition>
      </AnimationState>
      <AnimationState x="300" y="120" animationId="4:21" id="5:31">
        <StateTransition stateToId="5:30" duration="220" enableEarlyExit="true">
          <TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-2:5" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="false"/></TransitionViewModelCondition>
        </StateTransition>
      </AnimationState>
    </StateMachineLayer>
  </StateMachine>
  ${statusAnims}
  <LinearAnimation loopValue="oneShot" duration="15" name="frame_grouped" id="4:20">${keyHold("1:15", "opacity", 0.85)}</LinearAnimation>
  <LinearAnimation loopValue="oneShot" duration="15" name="frame_distributed" id="4:21">${keyHold("1:15", "opacity", 0.15)}</LinearAnimation>
</Artboard>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="26" maxOutput="118" clampLower="true" clampUpper="true" name="TileWidth" id="3:1"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.4" name="WGlide" id="3:2">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="TileWSmooth" id="3:3"><DataConverterGroupItem converterId="3:1"/><DataConverterGroupItem converterId="3:2"/></DataConverterGroup>
<DataConverterRangeMapper minInput="1" maxInput="6" minOutput="24" maxOutput="98" clampLower="true" clampUpper="true" name="GroupHeight" id="3:4"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.4" name="HGlide" id="3:5">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="GroupHSmooth" id="3:6"><DataConverterGroupItem converterId="3:4"/><DataConverterGroupItem converterId="3:5"/></DataConverterGroup>
<DataEnumCustom name="TileStatus" id="2:40">
  ${statuses.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<ViewModel defaultInstanceId="2:9" name="AlgebraTiles" id="2:1">
  <ViewModelPropertyNumber name="groups" id="2:2"/>
  <ViewModelPropertyNumber name="xScale" id="2:3"/>
  <ViewModelPropertyNumber name="unitScale" id="2:4"/>
  <ViewModelPropertyBoolean name="distributed" id="2:5"/>
  <ViewModelPropertyEnumCustom enumId="2:40" name="status" id="2:6"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    <ViewModelInstanceNumber propertyValue="3" viewModelPropertyId="2:2"/>
    <ViewModelInstanceNumber propertyValue="0.5" viewModelPropertyId="2:3"/>
    <ViewModelInstanceNumber propertyValue="0.4" viewModelPropertyId="2:4"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="2:5"/>
    <ViewModelInstanceEnum propertyValue="2:50" viewModelPropertyId="2:6"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

  writeProject("algebra-tiles", "AlgebraTiles", rml, {
    id: "algebra-tiles",
    artboard: "AlgebraTiles",
    stateMachine: "AlgebraTiles",
    purpose:
      "Algebra tiles & area-model distributor for Unit 6 expressions, combining like terms, and partial-distribution misconception detection",
    fallback: "Authoritative SVG area/tile diagram and live symbolic expression readout",
    usedBy: ["assets/rive/rive-math-engine.js", "curriculum/learning-labs/shared/model.mjs"],
    viewModel: {
      name: "AlgebraTiles",
      properties: {
        groups: {
          type: "number",
          range: [1, 6],
          source: "Outer multiplier / number of equal groups",
        },
        xScale: { type: "number", range: [0, 1], source: "Normalized variable tile width" },
        unitScale: { type: "number", range: [0, 1], source: "Normalized constant tile width" },
        distributed: {
          type: "boolean",
          source: "Whether groups are separated into expanded terms",
        },
        status: {
          type: "enum",
          values: statuses.map((s) => s[0]),
          source: "Grouping & misconception state",
        },
      },
    },
  });
}

// ============================================================================
// 4. RATIO & PERCENT STUDIO (Units 3 & 4 Linked Tape / Percent / Rate Bars)
// ============================================================================
function buildRatioPercent() {
  const modes = [
    ["tape", "Tape", "2:50", "4:10", "5:20"],
    ["percent", "Percent", "2:51", "4:11", "5:21"],
    ["rate_compare", "RateCompare", "2:52", "4:12", "5:22"],
  ];
  const statuses = [
    ["idle", "Idle", "2:60", "4:20", "5:30"],
    ["exploring", "Exploring", "2:61", "4:21", "5:31"],
    ["additive_trap", "AdditiveTrap", "2:62", "4:22", "5:32"],
    ["solved", "Solved", "2:63", "4:23", "5:33"],
  ];

  const modeAnims = modes
    .map(([key, , , animId]) => {
      const showPct = key === "percent" ? 1 : 0.22;
      const showTape = key === "percent" ? 0.3 : 1;
      return (
        `<LinearAnimation loopValue="oneShot" duration="15" name="mode_${key}" id="${animId}">` +
        keyHold("1:10", "opacity", showTape) +
        keyHold("1:11", "opacity", showTape) +
        keyHold("1:12", "opacity", showPct) +
        `</LinearAnimation>`
      );
    })
    .join("\n");

  const statusAnims = statuses
    .map(([key, , , animId]) => {
      const warn = key === "additive_trap" ? 1 : 0;
      const ok = key === "solved" ? 1 : 0;
      return (
        `<LinearAnimation loopValue="oneShot" duration="18" name="status_${key}" id="${animId}">` +
        keyHold("1:13", "opacity", warn) +
        keyHold("1:14", "opacity", ok) +
        `</LinearAnimation>`
      );
    })
    .join("\n");

  const rml = `<Rive version="1" kind="fragment">
<!-- EduWonderLab Ratio & Percent Studio: synchronized proportional tape bars and percent-of-whole fill. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:9" styleId="0:5" width="360" height="170" name="RatioPercent" id="0:1">
  <LayoutComponentStyle name="RatioPercent Style" id="0:5"/>
  <Shape x="334" y="24" opacity="0" name="badgeTrap" id="1:13"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.coral}" name="Color"/></Fill></Shape>
  <Shape x="334" y="24" opacity="0" name="badgeOk" id="1:14"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.emerald}" name="Color"/></Fill></Shape>
  <!-- Part A tape bar -->
  <Node x="36" y="48" opacity="1" name="partAGroup" id="1:10">
    <Shape x="0" y="0" name="partAFill">
      <Rectangle originX="0" originY="0.5" width="140" height="24" cornerRadiusTL="6" name="Path">
        <DataBindContext sourcePathIds="2:1-2:2" propertyKey="20" converterId="3:3"/>
      </Rectangle>
      <Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill>
      <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke>
    </Shape>
    <Shape x="140" y="0" name="partATrack"><Rectangle originX="0.5" originY="0.5" width="280" height="24" cornerRadiusTL="6" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.tealTint}" name="Color"/></Fill></Shape>
  </Node>
  <!-- Part B tape bar -->
  <Node x="36" y="88" opacity="1" name="partBGroup" id="1:11">
    <Shape x="0" y="0" name="partBFill">
      <Rectangle originX="0" originY="0.5" width="180" height="24" cornerRadiusTL="6" name="Path">
        <DataBindContext sourcePathIds="2:1-2:3" propertyKey="20" converterId="3:3"/>
      </Rectangle>
      <Fill name="Fill"><SolidColor colorValue="${C.cobalt}" name="Color"/></Fill>
      <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke>
    </Shape>
    <Shape x="140" y="0" name="partBTrack"><Rectangle originX="0.5" originY="0.5" width="280" height="24" cornerRadiusTL="6" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.cobaltTint}" name="Color"/></Fill></Shape>
  </Node>
  <!-- Percent bar (0..100%) -->
  <Node x="36" y="132" opacity="1" name="percentGroup" id="1:12">
    <Shape x="0" y="0" name="percentFill">
      <Rectangle originX="0" originY="0.5" width="140" height="22" cornerRadiusTL="6" name="Path">
        <DataBindContext sourcePathIds="2:1-2:4" propertyKey="20" converterId="3:3"/>
      </Rectangle>
      <Fill name="Fill"><SolidColor colorValue="${C.amber}" name="Color"/></Fill>
      <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke>
    </Shape>
    <Shape x="140" y="0" name="percentTrack"><Rectangle originX="0.5" originY="0.5" width="280" height="22" cornerRadiusTL="6" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.amberTint}" name="Color"/></Fill></Shape>
  </Node>
  <Shape x="180" y="85" name="card"><Rectangle originX="0.5" originY="0.5" width="354" height="164" cornerRadiusTL="14" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.paper}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.line}" name="Color"/></Stroke></Shape>

  <StateMachine name="RatioPercent" id="5:1">
    <StateMachineLayer name="Mode" id="5:2">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:5",
        modes.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
      ${modes.map(([, , , animId, stId], i) => `<AnimationState x="${120 + i * 110}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
    <StateMachineLayer name="Status" id="5:3">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:6",
        statuses.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:30"/></EntryState>
      ${statuses.map(([, , , animId, stId], i) => `<AnimationState x="${120 + i * 110}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
  </StateMachine>
  ${modeAnims}
  ${statusAnims}
</Artboard>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="10" maxOutput="280" clampLower="true" clampUpper="true" name="FracToWidth" id="3:1"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.4" name="Glide" id="3:2">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="BarSmooth" id="3:3"><DataConverterGroupItem converterId="3:1"/><DataConverterGroupItem converterId="3:2"/></DataConverterGroup>
<DataEnumCustom name="RatioMode" id="2:40">
  ${modes.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<DataEnumCustom name="RatioStatus" id="2:41">
  ${statuses.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<ViewModel defaultInstanceId="2:9" name="RatioPercent" id="2:1">
  <ViewModelPropertyNumber name="partA" id="2:2"/>
  <ViewModelPropertyNumber name="partB" id="2:3"/>
  <ViewModelPropertyNumber name="percent" id="2:4"/>
  <ViewModelPropertyEnumCustom enumId="2:40" name="mode" id="2:5"/>
  <ViewModelPropertyEnumCustom enumId="2:41" name="status" id="2:6"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    <ViewModelInstanceNumber propertyValue="0.4" viewModelPropertyId="2:2"/>
    <ViewModelInstanceNumber propertyValue="0.6" viewModelPropertyId="2:3"/>
    <ViewModelInstanceNumber propertyValue="0.5" viewModelPropertyId="2:4"/>
    <ViewModelInstanceEnum propertyValue="2:50" viewModelPropertyId="2:5"/>
    <ViewModelInstanceEnum propertyValue="2:60" viewModelPropertyId="2:6"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

  writeProject("ratio-percent", "RatioPercent", rml, {
    id: "ratio-percent",
    artboard: "RatioPercent",
    stateMachine: "RatioPercent",
    purpose:
      "Linked proportional tape bars, unit-rate comparison, and percent-of-whole transformation for Units 3 & 4",
    fallback: "Authoritative SVG tape diagram / hundred-grid and equation readout",
    usedBy: ["assets/rive/rive-math-engine.js", "curriculum/learning-labs/shared/model.mjs"],
    viewModel: {
      name: "RatioPercent",
      properties: {
        partA: { type: "number", range: [0, 1], source: "Normalized first ratio quantity" },
        partB: { type: "number", range: [0, 1], source: "Normalized second ratio quantity" },
        percent: { type: "number", range: [0, 1], source: "Normalized percent of whole" },
        mode: {
          type: "enum",
          values: modes.map((m) => m[0]),
          source: "tape | percent | rate_compare",
        },
        status: {
          type: "enum",
          values: statuses.map((s) => s[0]),
          source: "Exploration & additive-trap state",
        },
      },
    },
  });
}

// ============================================================================
// 5. NUMBER LINE, COORDINATE & TWO-VARIABLE EXPLORER (Units 7 & 9)
// ============================================================================
function buildNumberCoord() {
  const modes = [
    ["number_line", "NumberLine", "2:50", "4:10", "5:20"],
    ["coordinate", "Coordinate", "2:51", "4:11", "5:21"],
    ["io_machine", "IOMachine", "2:52", "4:12", "5:22"],
  ];
  const statuses = [
    ["idle", "Idle", "2:60", "4:20", "5:30"],
    ["exploring", "Exploring", "2:61", "4:21", "5:31"],
    ["reversed_coords", "ReversedCoords", "2:62", "4:22", "5:32"],
    ["sign_flip", "SignFlip", "2:63", "4:23", "5:33"],
    ["solved", "Solved", "2:64", "4:24", "5:34"],
  ];

  const modeAnims = modes
    .map(([key, , , animId]) => {
      const yAxisOp = key === "number_line" ? 0.12 : 1;
      const machineOp = key === "io_machine" ? 1 : 0;
      return (
        `<LinearAnimation loopValue="oneShot" duration="15" name="mode_${key}" id="${animId}">` +
        keyHold("1:10", "opacity", yAxisOp) +
        keyHold("1:11", "opacity", machineOp) +
        `</LinearAnimation>`
      );
    })
    .join("\n");

  const statusAnims = statuses
    .map(([key, , , animId]) => {
      const warn = key === "reversed_coords" || key === "sign_flip" ? 1 : 0;
      const ok = key === "solved" ? 1 : 0;
      return (
        `<LinearAnimation loopValue="oneShot" duration="18" name="status_${key}" id="${animId}">` +
        keyHold("1:13", "opacity", warn) +
        keyHold("1:14", "opacity", ok) +
        `</LinearAnimation>`
      );
    })
    .join("\n");

  const rml = `<Rive version="1" kind="fragment">
<!-- EduWonderLab Integer, Coordinate & Two-Variable Explorer: separates directed position from magnitude. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:9" styleId="0:5" width="360" height="170" name="NumberCoord" id="0:1">
  <LayoutComponentStyle name="NumberCoord Style" id="0:5"/>
  <Shape x="334" y="24" opacity="0" name="badgeWarn" id="1:13"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.coral}" name="Color"/></Fill></Shape>
  <Shape x="334" y="24" opacity="0" name="badgeOk" id="1:14"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.emerald}" name="Color"/></Fill></Shape>
  <!-- Gliding point marker (posX, posY bound to -1..1) -->
  <Node x="180" y="85" name="pointMarker" id="1:12">
    <DataBindContext sourcePathIds="2:1-2:2" propertyKey="13" converterId="3:3"/>
    <DataBindContext sourcePathIds="2:1-2:3" propertyKey="14" converterId="3:6"/>
    <Shape x="0" y="0" name="dot"><Ellipse originX="0.5" originY="0.5" width="14" height="14" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke></Shape>
    <Shape x="0" y="0" name="halo"><Ellipse originX="0.5" originY="0.5" width="26" height="26" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.tealTint}" name="Color"/></Fill></Shape>
  </Node>
  <!-- Unsigned magnitude bar at bottom -->
  <Shape x="60" y="150" name="magFill">
    <Rectangle originX="0" originY="0.5" width="80" height="6" cornerRadiusTL="3" name="Path">
      <DataBindContext sourcePathIds="2:1-2:4" propertyKey="20" converterId="3:9"/>
    </Rectangle>
    <Fill name="Fill"><SolidColor colorValue="${C.amber}" name="Color"/></Fill>
  </Shape>
  <Shape x="180" y="150" name="magTrack"><Rectangle originX="0.5" originY="0.5" width="240" height="6" cornerRadiusTL="3" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.line}" name="Color"/></Fill></Shape>
  <!-- Optional I/O rule box for Unit 9 -->
  <Shape x="180" y="85" opacity="0" name="ioRuleBox" id="1:11">
    <Rectangle originX="0.5" originY="0.5" width="64" height="36" cornerRadiusTL="8" name="Path"/>
    <Fill name="Fill"><SolidColor colorValue="${C.cobaltTint}" name="Color"/></Fill>
    <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.cobalt}" name="Color"/></Stroke>
  </Shape>
  <!-- Axes -->
  <Shape x="180" y="85" name="xAxis"><Rectangle originX="0.5" originY="0.5" width="280" height="2.5" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.slate}" name="Color"/></Fill></Shape>
  <Shape x="180" y="85" opacity="1" name="yAxis" id="1:10"><Rectangle originX="0.5" originY="0.5" width="2.5" height="114" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.slate}" name="Color"/></Fill></Shape>
  <Shape x="180" y="85" name="origin"><Ellipse originX="0.5" originY="0.5" width="8" height="8" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.ink}" name="Color"/></Fill></Shape>
  <Shape x="180" y="85" name="card"><Rectangle originX="0.5" originY="0.5" width="354" height="164" cornerRadiusTL="14" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.paper}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.line}" name="Color"/></Stroke></Shape>

  <StateMachine name="NumberCoord" id="5:1">
    <StateMachineLayer name="Mode" id="5:2">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:5",
        modes.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
      ${modes.map(([, , , animId, stId], i) => `<AnimationState x="${120 + i * 110}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
    <StateMachineLayer name="Status" id="5:3">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:6",
        statuses.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:30"/></EntryState>
      ${statuses.map(([, , , animId, stId], i) => `<AnimationState x="${100 + i * 90}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
  </StateMachine>
  ${modeAnims}
  ${statusAnims}
</Artboard>
<DataConverterRangeMapper minInput="-1" maxInput="1" minOutput="54" maxOutput="306" clampLower="true" clampUpper="true" name="XMap" id="3:1"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.35" name="XGlide" id="3:2">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="XSmooth" id="3:3"><DataConverterGroupItem converterId="3:1"/><DataConverterGroupItem converterId="3:2"/></DataConverterGroup>
<DataConverterRangeMapper minInput="-1" maxInput="1" minOutput="134" maxOutput="36" clampLower="true" clampUpper="true" name="YMap" id="3:4"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.35" name="YGlide" id="3:5">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="YSmooth" id="3:6"><DataConverterGroupItem converterId="3:4"/><DataConverterGroupItem converterId="3:5"/></DataConverterGroup>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="0" maxOutput="240" clampLower="true" clampUpper="true" name="MagMap" id="3:7"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.35" name="MagGlide" id="3:8">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="MagSmooth" id="3:9"><DataConverterGroupItem converterId="3:7"/><DataConverterGroupItem converterId="3:8"/></DataConverterGroup>
<DataEnumCustom name="CoordMode" id="2:40">
  ${modes.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<DataEnumCustom name="CoordStatus" id="2:41">
  ${statuses.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<ViewModel defaultInstanceId="2:9" name="NumberCoord" id="2:1">
  <ViewModelPropertyNumber name="posX" id="2:2"/>
  <ViewModelPropertyNumber name="posY" id="2:3"/>
  <ViewModelPropertyNumber name="magnitude" id="2:4"/>
  <ViewModelPropertyEnumCustom enumId="2:40" name="mode" id="2:5"/>
  <ViewModelPropertyEnumCustom enumId="2:41" name="status" id="2:6"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="2:2"/>
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="2:3"/>
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="2:4"/>
    <ViewModelInstanceEnum propertyValue="2:50" viewModelPropertyId="2:5"/>
    <ViewModelInstanceEnum propertyValue="2:60" viewModelPropertyId="2:6"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

  writeProject("number-coord", "NumberCoord", rml, {
    id: "number-coord",
    artboard: "NumberCoord",
    stateMachine: "NumberCoord",
    purpose:
      "Directed integer, coordinate-plane, reflection, and two-variable input-output motion explorer for Units 7 & 9",
    fallback: "Authoritative SVG number line / coordinate plane / linked table",
    usedBy: ["assets/rive/rive-math-engine.js", "curriculum/learning-labs/shared/model.mjs"],
    viewModel: {
      name: "NumberCoord",
      properties: {
        posX: { type: "number", range: [-1, 1], source: "Normalized x or integer position" },
        posY: { type: "number", range: [-1, 1], source: "Normalized y or output position" },
        magnitude: {
          type: "number",
          range: [0, 1],
          source: "Normalized unsigned distance / absolute value",
        },
        mode: {
          type: "enum",
          values: modes.map((m) => m[0]),
          source: "number_line | coordinate | io_machine",
        },
        status: {
          type: "enum",
          values: statuses.map((s) => s[0]),
          source: "Exploration & coordinate/sign misconception state",
        },
      },
    },
  });
}

// ============================================================================
// 6. GEOMETRY MORPH STUDIO (Unit 5 Area Decomposition, Nets & Volume)
// ============================================================================
function buildGeometryMorph() {
  const modes = [
    ["parallelogram", "Parallelogram", "2:50", "4:10", "5:20"],
    ["triangle", "Triangle", "2:51", "4:11", "5:21"],
    ["prism_net", "PrismNet", "2:52", "4:12", "5:22"],
  ];
  const statuses = [
    ["idle", "Idle", "2:60", "4:20", "5:30"],
    ["exploring", "Exploring", "2:61", "4:21", "5:31"],
    ["perimeter_trap", "PerimeterTrap", "2:62", "4:22", "5:32"],
    ["volume_sa_trap", "VolumeSATrap", "2:63", "4:23", "5:33"],
    ["solved", "Solved", "2:64", "4:24", "5:34"],
  ];

  const modeAnims = modes
    .map(([key, , , animId]) => {
      const flapOp = key === "prism_net" ? 1 : 0;
      const triOp = key === "triangle" ? 1 : 0.35;
      return (
        `<LinearAnimation loopValue="oneShot" duration="15" name="mode_${key}" id="${animId}">` +
        keyHold("1:11", "opacity", triOp) +
        keyHold("1:12", "opacity", flapOp) +
        `</LinearAnimation>`
      );
    })
    .join("\n");

  const statusAnims = statuses
    .map(([key, , , animId]) => {
      const warn = key === "perimeter_trap" || key === "volume_sa_trap" ? 1 : 0;
      const ok = key === "solved" ? 1 : 0;
      return (
        `<LinearAnimation loopValue="oneShot" duration="18" name="status_${key}" id="${animId}">` +
        keyHold("1:13", "opacity", warn) +
        keyHold("1:14", "opacity", ok) +
        `</LinearAnimation>`
      );
    })
    .join("\n");

  const rml = `<Rive version="1" kind="fragment">
<!-- EduWonderLab Geometry Decomposition Studio: shows area-preserving slice/recompose and net unfolding alongside Three.js 3D. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:9" styleId="0:5" width="360" height="170" name="GeometryMorph" id="0:1">
  <LayoutComponentStyle name="GeometryMorph Style" id="0:5"/>
  <Shape x="334" y="24" opacity="0" name="badgeWarn" id="1:13"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.coral}" name="Color"/></Fill></Shape>
  <Shape x="334" y="24" opacity="0" name="badgeOk" id="1:14"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.emerald}" name="Color"/></Fill></Shape>
  <!-- Sliced triangle piece that glides from left to right as morph goes 0..1 -->
  <Node x="96" y="88" opacity="0.35" name="sliceTri" id="1:11">
    <DataBindContext sourcePathIds="2:1-2:4" propertyKey="13" converterId="3:9"/>
    <Shape x="0" y="0" name="triShape">
      <PointsPath isClosed="true" name="Path">
        <StraightVertex x="-18" y="34"/><StraightVertex x="18" y="34"/><StraightVertex x="18" y="-34"/>
      </PointsPath>
      <Fill name="Fill"><SolidColor colorValue="${C.amberLight}" name="Color"/></Fill>
      <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke>
    </Shape>
  </Node>
  <!-- Net flaps (visible in prism_net mode) -->
  <Node x="180" y="88" opacity="0" name="netFlaps" id="1:12">
    <Shape x="-84" y="0" name="flapL"><Rectangle originX="0.5" originY="0.5" width="34" height="58" cornerRadiusTL="4" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.cobaltTint}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.cobalt}" name="Color"/></Stroke></Shape>
    <Shape x="84" y="0" name="flapR"><Rectangle originX="0.5" originY="0.5" width="34" height="58" cornerRadiusTL="4" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.cobaltTint}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.cobalt}" name="Color"/></Stroke></Shape>
  </Node>
  <!-- Main base x height core shape -->
  <Shape x="180" y="88" name="coreRect">
    <Rectangle originX="0.5" originY="0.5" width="120" height="72" cornerRadiusTL="4" name="Path">
      <DataBindContext sourcePathIds="2:1-2:2" propertyKey="20" converterId="3:3"/>
      <DataBindContext sourcePathIds="2:1-2:3" propertyKey="21" converterId="3:6"/>
    </Rectangle>
    <Fill name="Fill"><SolidColor colorValue="${C.tealTint}" name="Color"/></Fill>
    <Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${C.teal}" name="Color"/></Stroke>
  </Shape>
  <Shape x="180" y="85" name="card"><Rectangle originX="0.5" originY="0.5" width="354" height="164" cornerRadiusTL="14" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.paper}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.line}" name="Color"/></Stroke></Shape>

  <StateMachine name="GeometryMorph" id="5:1">
    <StateMachineLayer name="Mode" id="5:2">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:5",
        modes.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
      ${modes.map(([, , , animId, stId], i) => `<AnimationState x="${120 + i * 110}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
    <StateMachineLayer name="Status" id="5:3">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:6",
        statuses.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:30"/></EntryState>
      ${statuses.map(([, , , animId, stId], i) => `<AnimationState x="${100 + i * 90}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
  </StateMachine>
  ${modeAnims}
  ${statusAnims}
</Artboard>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="48" maxOutput="190" clampLower="true" clampUpper="true" name="BaseMap" id="3:1"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.4" name="BGlide" id="3:2">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="BaseSmooth" id="3:3"><DataConverterGroupItem converterId="3:1"/><DataConverterGroupItem converterId="3:2"/></DataConverterGroup>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="32" maxOutput="110" clampLower="true" clampUpper="true" name="HeightMap" id="3:4"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.4" name="HGlide" id="3:5">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="HeightSmooth" id="3:6"><DataConverterGroupItem converterId="3:4"/><DataConverterGroupItem converterId="3:5"/></DataConverterGroup>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="92" maxOutput="268" clampLower="true" clampUpper="true" name="MorphMap" id="3:7"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.5" name="MGlide" id="3:8">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="MorphSmooth" id="3:9"><DataConverterGroupItem converterId="3:7"/><DataConverterGroupItem converterId="3:8"/></DataConverterGroup>
<DataEnumCustom name="GeoMode" id="2:40">
  ${modes.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<DataEnumCustom name="GeoStatus" id="2:41">
  ${statuses.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<ViewModel defaultInstanceId="2:9" name="GeometryMorph" id="2:1">
  <ViewModelPropertyNumber name="baseScale" id="2:2"/>
  <ViewModelPropertyNumber name="heightScale" id="2:3"/>
  <ViewModelPropertyNumber name="morph" id="2:4"/>
  <ViewModelPropertyEnumCustom enumId="2:40" name="mode" id="2:5"/>
  <ViewModelPropertyEnumCustom enumId="2:41" name="status" id="2:6"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    <ViewModelInstanceNumber propertyValue="0.55" viewModelPropertyId="2:2"/>
    <ViewModelInstanceNumber propertyValue="0.55" viewModelPropertyId="2:3"/>
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="2:4"/>
    <ViewModelInstanceEnum propertyValue="2:50" viewModelPropertyId="2:5"/>
    <ViewModelInstanceEnum propertyValue="2:60" viewModelPropertyId="2:6"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

  writeProject("geometry-morph", "GeometryMorph", rml, {
    id: "geometry-morph",
    artboard: "GeometryMorph",
    stateMachine: "GeometryMorph",
    purpose:
      "Area decomposition and net-unfolding companion for Unit 5 geometry lessons (complements Three.js 3D)",
    fallback: "Authoritative SVG geometry diagram / net and Three.js 3D solid viewer",
    usedBy: ["assets/rive/rive-math-engine.js", "curriculum/learning-labs/shared/model.mjs"],
    viewModel: {
      name: "GeometryMorph",
      properties: {
        baseScale: { type: "number", range: [0, 1], source: "Normalized base dimension" },
        heightScale: { type: "number", range: [0, 1], source: "Normalized perpendicular height" },
        morph: { type: "number", range: [0, 1], source: "Decomposition / recompose progress" },
        mode: {
          type: "enum",
          values: modes.map((m) => m[0]),
          source: "parallelogram | triangle | prism_net",
        },
        status: {
          type: "enum",
          values: statuses.map((s) => s[0]),
          source: "Exploration & perimeter/volume trap state",
        },
      },
    },
  });
}

// ============================================================================
// 7. STATS BALANCE LAB (Unit 2 Mean vs Median, Outliers & Spread)
// ============================================================================
function buildStatsBalance() {
  const statuses = [
    ["idle", "Idle", "2:50", "4:10", "5:20"],
    ["exploring", "Exploring", "2:51", "4:11", "5:21"],
    ["mean_median_trap", "MeanMedianTrap", "2:52", "4:12", "5:22"],
    ["solved", "Solved", "2:53", "4:13", "5:23"],
  ];

  const statusAnims = statuses
    .map(([key, , , animId]) => {
      const warn = key === "mean_median_trap" ? 1 : 0;
      const ok = key === "solved" ? 1 : 0;
      return (
        `<LinearAnimation loopValue="oneShot" duration="18" name="status_${key}" id="${animId}">` +
        keyHold("1:13", "opacity", warn) +
        keyHold("1:14", "opacity", ok) +
        `</LinearAnimation>`
      );
    })
    .join("\n");

  const rml = `<Rive version="1" kind="fragment">
<!-- EduWonderLab Statistics & Data Lab: live mean fulcrum vs median marker showing how an outlier pulls the mean. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:9" styleId="0:5" width="360" height="170" name="StatsBalance" id="0:1">
  <LayoutComponentStyle name="StatsBalance Style" id="0:5"/>
  <Shape x="334" y="24" opacity="0" name="badgeWarn" id="1:13"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.coral}" name="Color"/></Fill></Shape>
  <Shape x="334" y="24" opacity="0" name="badgeOk" id="1:14"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.emerald}" name="Color"/></Fill></Shape>
  <!-- Outlier dot (glides across 0..1) -->
  <Node x="260" y="64" name="outlierDot">
    <DataBindContext sourcePathIds="2:1-2:4" propertyKey="13" converterId="3:3"/>
    <Shape x="0" y="0" name="oDot"><Ellipse originX="0.5" originY="0.5" width="18" height="18" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.coral}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke></Shape>
  </Node>
  <!-- Median marker (vertical pin, stable under outlier) -->
  <Node x="160" y="88" name="medianPin">
    <DataBindContext sourcePathIds="2:1-2:3" propertyKey="13" converterId="3:3"/>
    <Shape x="0" y="0" name="medBar"><Rectangle originX="0.5" originY="0.5" width="6" height="58" cornerRadiusTL="3" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.cobalt}" name="Color"/></Fill></Shape>
  </Node>
  <!-- Mean fulcrum triangle (pulls toward outlier) -->
  <Node x="180" y="132" name="meanFulcrum">
    <DataBindContext sourcePathIds="2:1-2:2" propertyKey="13" converterId="3:3"/>
    <Shape x="0" y="0" name="tri">
      <PointsPath isClosed="true" name="Path"><StraightVertex x="0" y="-14"/><StraightVertex x="14" y="10"/><StraightVertex x="-14" y="10"/></PointsPath>
      <Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill>
      <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke>
    </Shape>
  </Node>
  <!-- IQR / spread box -->
  <Shape x="165" y="88" name="spreadBox">
    <Rectangle originX="0.5" originY="0.5" width="100" height="36" cornerRadiusTL="6" name="Path">
      <DataBindContext sourcePathIds="2:1-2:5" propertyKey="20" converterId="3:6"/>
    </Rectangle>
    <Fill name="Fill"><SolidColor colorValue="${C.tealTint}" name="Color"/></Fill>
    <Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.teal}" name="Color"/></Stroke>
  </Shape>
  <!-- Number line axis -->
  <Shape x="180" y="116" name="axis"><Rectangle originX="0.5" originY="0.5" width="286" height="3" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.slate}" name="Color"/></Fill></Shape>
  <Shape x="180" y="85" name="card"><Rectangle originX="0.5" originY="0.5" width="354" height="164" cornerRadiusTL="14" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.paper}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.line}" name="Color"/></Stroke></Shape>

  <StateMachine name="StatsBalance" id="5:1">
    <StateMachineLayer name="Status" id="5:2">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:6",
        statuses.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
      ${statuses.map(([, , , animId, stId], i) => `<AnimationState x="${120 + i * 100}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
  </StateMachine>
  ${statusAnims}
</Artboard>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="46" maxOutput="314" clampLower="true" clampUpper="true" name="AxisMap" id="3:1"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.4" name="AGlide" id="3:2">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="AxisSmooth" id="3:3"><DataConverterGroupItem converterId="3:1"/><DataConverterGroupItem converterId="3:2"/></DataConverterGroup>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="24" maxOutput="200" clampLower="true" clampUpper="true" name="SpreadMap" id="3:4"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.4" name="SGlide" id="3:5">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="SpreadSmooth" id="3:6"><DataConverterGroupItem converterId="3:4"/><DataConverterGroupItem converterId="3:5"/></DataConverterGroup>
<DataEnumCustom name="StatsStatus" id="2:40">
  ${statuses.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<ViewModel defaultInstanceId="2:9" name="StatsBalance" id="2:1">
  <ViewModelPropertyNumber name="meanPos" id="2:2"/>
  <ViewModelPropertyNumber name="medianPos" id="2:3"/>
  <ViewModelPropertyNumber name="outlierPos" id="2:4"/>
  <ViewModelPropertyNumber name="spread" id="2:5"/>
  <ViewModelPropertyEnumCustom enumId="2:40" name="status" id="2:6"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    <ViewModelInstanceNumber propertyValue="0.5" viewModelPropertyId="2:2"/>
    <ViewModelInstanceNumber propertyValue="0.45" viewModelPropertyId="2:3"/>
    <ViewModelInstanceNumber propertyValue="0.8" viewModelPropertyId="2:4"/>
    <ViewModelInstanceNumber propertyValue="0.35" viewModelPropertyId="2:5"/>
    <ViewModelInstanceEnum propertyValue="2:50" viewModelPropertyId="2:6"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

  writeProject("stats-balance", "StatsBalance", rml, {
    id: "stats-balance",
    artboard: "StatsBalance",
    stateMachine: "StatsBalance",
    purpose:
      "Statistics distribution companion showing mean fulcrum pulling toward an extreme value while median stays anchored",
    fallback: "Authoritative SVG dot plot / histogram / box plot and live statistical summary",
    usedBy: ["assets/rive/rive-math-engine.js", "curriculum/learning-labs/shared/model.mjs"],
    viewModel: {
      name: "StatsBalance",
      properties: {
        meanPos: { type: "number", range: [0, 1], source: "Normalized sample mean" },
        medianPos: { type: "number", range: [0, 1], source: "Normalized sample median" },
        outlierPos: {
          type: "number",
          range: [0, 1],
          source: "Normalized maximum/outlier data point",
        },
        spread: { type: "number", range: [0, 1], source: "Normalized IQR / MAD spread" },
        status: {
          type: "enum",
          values: statuses.map((s) => s[0]),
          source: "Exploration & mean-vs-median trap state",
        },
      },
    },
  });
}

// Lesson-specific companions, one module each (scripts/rive/math-assets/<id>.mjs exports build(kit)).
const LESSON_ASSETS = [
  "long-division",
  "fraction-groups",
  "decimal-place",
  "exponent-grow",
  "factor-multiple",
  "data-shape",
];

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  buildFamilyGuide();
  buildMathBalance();
  buildAlgebraTiles();
  buildRatioPercent();
  buildNumberCoord();
  buildGeometryMorph();
  buildStatsBalance();
  for (const id of LESSON_ASSETS) {
    const mod = await import(`./math-assets/${id}.mjs`);
    const { artboard, rml, contract } = mod.build({ C, EASE, enumTransitions, keyHold, keyCubic });
    writeProject(id, artboard, rml, { ...contract, ...(TOPICS[id] || {}) });
  }
}
