// Fraction division companion (lessons 6-1, 6-2 servings; 6-9, 6-10 ribbon; 6-11 field; lab kind `fraction`).
// "How many groups of the divisor fit in the dividend": a track of 8 unit wholes (tick marks), the supply a
// shaded teal from the left, amber servings of size b/c laid end to end across it, and the next serving drawn
// as a light outline so the teal under it shows the part of one more serving that is filled.
// The host computes every number (math.mjs evaluate()); Rive only draws them.

const MAX_SERVINGS = 16;
const UNITS = 8;
const TRACK_X = 28; // left edge of the track
const TRACK_W = 304; // 38 px per unit whole
const TRACK_Y = 94; // vertical centre of the track
const TRACK_H = 38;
const SERVING_H = 24;

export function build({ C, EASE, enumTransitions, keyHold, keyCubic }) {
  const converters = [];
  let convN = 0;
  const conv = (xml) => {
    convN += 1;
    const id = `3:${convN}`;
    converters.push(xml(id));
    return id;
  };
  const glide = conv(
    (id) =>
      `<DataConverterInterpolator interpolationType="cubic" duration="0.35" name="Glide" id="${id}">${EASE}</DataConverterInterpolator>`,
  );
  const mapper = (name, inMin, inMax, outMin, outMax, smooth = true) => {
    const m = conv(
      (id) =>
        `<DataConverterRangeMapper minInput="${inMin}" maxInput="${inMax}" minOutput="${outMin}" maxOutput="${outMax}" clampLower="true" clampUpper="true" name="${name}" id="${id}"/>`,
    );
    if (!smooth) return m;
    return conv(
      (id) =>
        `<DataConverterGroup name="${name}Smooth" id="${id}"><DataConverterGroupItem converterId="${m}"/><DataConverterGroupItem converterId="${glide}"/></DataConverterGroup>`,
    );
  };
  const bind = (prop, key, converterId) =>
    `<DataBindContext sourcePathIds="2:1-${prop}" propertyKey="${key}" converterId="${converterId}"/>`;
  const fill = (color) =>
    `<Fill name="Fill"><SolidColor colorValue="${color}" name="Color"/></Fill>`;
  const stroke = (color, t = 2) =>
    `<Stroke thickness="${t}" name="Stroke"><SolidColor colorValue="${color}" name="Color"/></Stroke>`;
  const rect = (w, h, r, extra = "", origin = 'originX="0.5" originY="0.5"') =>
    `<Rectangle ${origin} width="${w}" height="${h}" cornerRadiusTL="${r}" name="Path">${extra}</Rectangle>`;
  const LEFT = 'originX="0" originY="0.5"';

  const P = {
    supplyFrac: "2:2",
    servingFrac: "2:3",
    groups: "2:4",
    partialFrac: "2:5",
    moreGroups: "2:6",
    status: "2:7",
  };

  const servingWidth = mapper("ServingWidth", 0, 1, 0, TRACK_W);

  // Full servings: serving i at i * servingFrac * trackWidth, shown once groups > i.
  const servings = [];
  for (let i = 0; i < MAX_SERVINGS; i++) {
    const xConv = mapper(`Serving${i}X`, 0, 1, TRACK_X, TRACK_X + i * TRACK_W);
    const showConv = mapper(`Serving${i}Show`, i, i + 1, 0, 1, false);
    servings.push(
      `<Node x="${TRACK_X + i * 28}" y="${TRACK_Y}" opacity="${i < 4 ? 1 : 0}" name="serving${i}">` +
        bind(P.servingFrac, 13, xConv) +
        bind(P.groups, 18, showConv) +
        `<Shape x="0" y="0" name="serving${i}Shape">${rect(28, SERVING_H, 3, bind(P.servingFrac, 20, servingWidth), LEFT)}${fill(C.amberLight)}${stroke(C.amber, 2)}</Shape>` +
        `</Node>`,
    );
  }

  // The next, partly filled serving: an outline at slot `groups`. Slot i shows only when groups == i
  // (outer node fades out once groups > i, inner node fades in once groups >= i; opacities multiply).
  const partials = [];
  for (let i = 0; i <= MAX_SERVINGS; i++) {
    const notPast = mapper(`Partial${i}NotPast`, i, i + 1, 1, 0, false);
    const reached = i === 0 ? null : mapper(`Partial${i}Reached`, i - 1, i, 0, 1, false);
    const xConv = mapper(`Partial${i}X`, 0, 1, TRACK_X, TRACK_X + i * TRACK_W);
    const shape = `<Shape x="0" y="0" name="partial${i}Shape">${rect(28, SERVING_H, 3, bind(P.servingFrac, 20, servingWidth), LEFT)}${stroke(C.amber, 2)}</Shape>`;
    const inner =
      `<Node x="${TRACK_X}" y="${TRACK_Y}" name="partial${i}Slot">` +
      bind(P.servingFrac, 13, xConv) +
      (reached ? bind(P.groups, 18, reached) : "") +
      shape +
      `</Node>`;
    partials.push(
      `<Node x="0" y="0" name="partial${i}">${bind(P.groups, 18, notPast)}${inner}</Node>`,
    );
  }

  const supplyWidth = mapper("SupplyWidth", 0, 1, 0, TRACK_W);
  const partialShow = mapper("PartialShow", 0, 0.001, 0, 1, false);
  const ellipsisX = mapper("EllipsisX", 0, 1, TRACK_X + 8, TRACK_X + MAX_SERVINGS * TRACK_W + 8);

  // Whole-unit tick marks (static: the track is always 8 wholes).
  const ticks = Array.from({ length: UNITS + 1 }, (_, k) => {
    const edge = k === 0 || k === UNITS;
    return `<Shape x="${TRACK_X + (k * TRACK_W) / UNITS}" y="${TRACK_Y}" name="unitTick${k}">${rect(edge ? 2.5 : 1.5, TRACK_H + 14, 1)}${fill(edge ? C.slate : C.slateSoft)}</Shape>`;
  }).join("\n  ");

  const statuses = [
    ["idle", "Idle", "2:50", "4:10", "5:20"],
    ["exploring", "Exploring", "2:51", "4:11", "5:21"],
    ["miss", "Miss", "2:52", "4:12", "5:22"],
    ["solved", "Solved", "2:53", "4:13", "5:23"],
  ];
  // Every status keys the same three properties: miss overlay, solved glow, serving row lift.
  const statusAnims = statuses
    .map(([key, , , animId]) => {
      const miss =
        key === "miss"
          ? keyCubic("1:30", "opacity", [
              [0, 0.55],
              [30, 1],
              [60, 0.55],
            ])
          : keyHold("1:30", "opacity", 0);
      const glow =
        key === "solved"
          ? keyCubic("1:31", "opacity", [
              [0, 0.75],
              [45, 1],
              [90, 0.75],
            ])
          : keyHold("1:31", "opacity", 0);
      const lift =
        key === "exploring"
          ? keyCubic("1:32", "y", [
              [0, -5],
              [14, 0],
            ])
          : keyHold("1:32", "y", 0);
      const loop = key === "miss" || key === "solved";
      return `<LinearAnimation loopValue="${loop ? "loop" : "oneShot"}" duration="${key === "solved" ? 90 : 60}" name="status_${key}" id="${animId}">${miss}${glow}${lift}</LinearAnimation>`;
    })
    .join("\n  ");

  const cond = (propId, v) =>
    `<TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-${propId}" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="${v}"/></TransitionViewModelCondition>`;

  const rml = `<Rive version="1" kind="fragment">
<!-- EduWonderLab Fraction Groups companion: how many servings of size b/c fit in a supply of a wholes.
     Track = 8 unit wholes; teal = supply; amber = full servings; outline = the next, partly filled serving. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:9" styleId="0:5" width="360" height="170" name="FractionGroups" id="0:1">
  <LayoutComponentStyle name="FractionGroups Style" id="0:5"/>
  <!-- "continues" ellipsis after the 16th serving (moreGroups) -->
  <Node x="${TRACK_X + 8}" y="${TRACK_Y}" opacity="0" name="moreEllipsis" id="1:33">
    ${bind(P.servingFrac, 13, ellipsisX)}
    ${[0, 7, 14].map((dx) => `<Shape x="${dx}" y="0" name="dot"><Ellipse originX="0.5" originY="0.5" width="5" height="5" name="Path"/>${fill(C.amber)}</Shape>`).join("")}
  </Node>
  <!-- Miss overlay: the size of one serving (the divisor) -->
  <Node x="${TRACK_X}" y="${TRACK_Y}" opacity="0" name="missOverlay" id="1:30">
    <Shape x="0" y="-${TRACK_H / 2 + 10}" name="bracketBar">${rect(28, 3.5, 1.5, bind(P.servingFrac, 20, servingWidth), LEFT)}${fill(C.coral)}</Shape>
    <Shape x="0" y="-${TRACK_H / 2 + 6}" name="bracketL">${rect(3, 10, 1.5, "", LEFT)}${fill(C.coral)}</Shape>
    <Node x="0" y="0" name="bracketREnd">
      ${bind(P.servingFrac, 13, mapper("BracketRX", 0, 1, -3, TRACK_W - 3))}
      <Shape x="0" y="-${TRACK_H / 2 + 6}" name="bracketR">${rect(3, 10, 1.5, "", LEFT)}${fill(C.coral)}</Shape>
    </Node>
    <Shape x="0" y="0" name="servingOutline">${rect(28, SERVING_H + 8, 5, bind(P.servingFrac, 20, servingWidth), LEFT)}${stroke(C.coral, 3)}</Shape>
  </Node>
  <!-- Rows that the exploring status lifts together -->
  <Node x="0" y="0" name="servingRow" id="1:32">
    <ClippingShape sourceId="1:36" name="clipToTrack"/>
    <!-- The next, partly filled serving (hidden when there is no partial or the row continues) -->
    <Node x="0" y="0" name="partialWrap" id="1:35">
    <Node x="0" y="0" name="partialGate">
      ${bind(P.partialFrac, 18, partialShow)}
      ${partials.join("\n      ")}
    </Node>
    </Node>
    ${servings.reverse().join("\n    ")}
  </Node>
  <!-- Clip source: servings and the partial outline never draw past the 8-whole track (no paint, never drawn) -->
  <Shape x="${TRACK_X - 2}" y="${TRACK_Y}" name="trackClip" id="1:36">${rect(TRACK_W + 4, TRACK_H + 20, 0, "", LEFT)}</Shape>
  <!-- Whole-unit tick marks -->
  ${ticks}
  <!-- The supply (dividend) -->
  <Shape x="${TRACK_X}" y="${TRACK_Y}" name="supply">${rect(152, TRACK_H, 4, bind(P.supplyFrac, 20, supplyWidth), LEFT)}${fill(C.tealLight)}${stroke(C.teal, 2)}</Shape>
  <!-- The track of 8 wholes -->
  <Shape x="${TRACK_X}" y="${TRACK_Y}" name="track">${rect(TRACK_W, TRACK_H, 4, "", LEFT)}${fill(C.card)}${stroke(C.line, 2)}</Shape>
  <!-- Solved glow -->
  <Shape x="${TRACK_X + TRACK_W / 2}" y="${TRACK_Y}" opacity="0" name="solvedGlow" id="1:31">${rect(TRACK_W + 22, TRACK_H + 30, 14)}${fill(C.emeraldTint)}${stroke(C.emeraldLight, 3)}</Shape>
  <!-- Card -->
  <Shape x="180" y="85" name="card">${rect(354, 164, 14)}${fill(C.paper)}${stroke(C.line, 2)}</Shape>

  <StateMachine name="FractionGroups" id="5:1">
    <StateMachineLayer name="Status" id="5:2">
      <AnyState x="0" y="-120">${enumTransitions(
        P.status,
        statuses.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
      ${statuses.map(([, , , animId, stId], i) => `<AnimationState x="${120 + i * 100}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
    <StateMachineLayer name="MoreGroups" id="5:3">
      <AnyState x="0" y="-120"/>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:30"/></EntryState>
      <AnimationState x="140" y="120" animationId="4:20" id="5:30"><StateTransition stateToId="5:31" duration="200" enableEarlyExit="true">${cond(P.moreGroups, "true")}</StateTransition></AnimationState>
      <AnimationState x="300" y="120" animationId="4:21" id="5:31"><StateTransition stateToId="5:30" duration="200" enableEarlyExit="true">${cond(P.moreGroups, "false")}</StateTransition></AnimationState>
    </StateMachineLayer>
  </StateMachine>
  ${statusAnims}
  <LinearAnimation loopValue="oneShot" duration="12" name="more_off" id="4:20">${keyHold("1:33", "opacity", 0)}${keyHold("1:35", "opacity", 1)}</LinearAnimation>
  <LinearAnimation loopValue="oneShot" duration="12" name="more_on" id="4:21">${keyHold("1:33", "opacity", 1)}${keyHold("1:35", "opacity", 0)}</LinearAnimation>
</Artboard>
${converters.join("\n")}
<DataEnumCustom name="FractionGroupsStatus" id="2:40">
  ${statuses.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<ViewModel defaultInstanceId="2:9" name="FractionGroups" id="2:1">
  <ViewModelPropertyNumber name="supplyFrac" id="${P.supplyFrac}"/>
  <ViewModelPropertyNumber name="servingFrac" id="${P.servingFrac}"/>
  <ViewModelPropertyNumber name="groups" id="${P.groups}"/>
  <ViewModelPropertyNumber name="partialFrac" id="${P.partialFrac}"/>
  <ViewModelPropertyBoolean name="moreGroups" id="${P.moreGroups}"/>
  <ViewModelPropertyEnumCustom enumId="2:40" name="status" id="${P.status}"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    <ViewModelInstanceNumber propertyValue="0.375" viewModelPropertyId="${P.supplyFrac}"/>
    <ViewModelInstanceNumber propertyValue="0.03125" viewModelPropertyId="${P.servingFrac}"/>
    <ViewModelInstanceNumber propertyValue="12" viewModelPropertyId="${P.groups}"/>
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="${P.partialFrac}"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="${P.moreGroups}"/>
    <ViewModelInstanceEnum propertyValue="2:50" viewModelPropertyId="${P.status}"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

  const contract = {
    id: "fraction-groups",
    artboard: "FractionGroups",
    stateMachine: "FractionGroups",
    purpose:
      "Fraction division as measurement (lessons 6-1, 6-2, 6-9, 6-10, 6-11): how many servings, pieces or groups of size b/c fit in a supply of a wholes, with the part of one more serving that is filled",
    fallback:
      "Authoritative lab SVG and the readout (a / (b/c) = quotient, complete portions, units left, multiplication check)",
    usedBy: ["assets/rive/rive-math-engine.js", "curriculum/learning-labs/shared/model.mjs"],
    viewModel: {
      name: "FractionGroups",
      properties: {
        supplyFrac: {
          type: "number",
          range: [0, 1],
          source:
            "a / 8, from math.mjs fraction values [a supply in whole units, b serving numerator, c serving denominator]",
        },
        servingFrac: { type: "number", range: [0, 1], source: "(b / c) / 8" },
        groups: {
          type: "number",
          range: [0, MAX_SERVINGS],
          source: "floor(a / (b / c)) capped at 16 (math.mjs extra.full)",
        },
        partialFrac: {
          type: "number",
          range: [0, 1],
          source: "Fractional part of a / (b / c): the filled part of one more serving",
        },
        moreGroups: {
          type: "boolean",
          source: "a / (b / c) > 16 (shows the 'continues' ellipsis after the 16th serving)",
        },
        status: {
          type: "enum",
          values: statuses.map((s) => s[0]),
          source:
            "Lab check state: idle | exploring | miss (size of one serving, the divisor) | solved",
        },
      },
    },
  };

  return { artboard: "FractionGroups", rml, contract };
}
