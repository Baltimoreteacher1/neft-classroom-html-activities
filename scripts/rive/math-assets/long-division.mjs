// Long division companion (lessons 2-6 whole numbers, 2-7 decimals; lab kind `division`, mode `shipments`).
// Measurement division: the teal bar is the dividend; amber chunks the length of the divisor are laid end to
// end along it, as many as fit; the teal sliver left at the end is the remainder. In decimal lessons a small
// marker shows both decimal points hopping the same number of places (4.8 / 0.6 is the same as 48 / 6).
// The host computes every number (math.mjs evaluate()); Rive only draws them.

const MAX_CHUNKS = 12;
const BAR_X = 30; // left edge of the dividend bar
const BAR_W = 300;
const BAR_Y = 96; // vertical centre of the bar
const BAR_H = 38;
const CHUNK_H = 26;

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
  // Range mapper, optionally followed by the shared glide.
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

  // View model property ids (names and order are the host contract).
  const P = {
    groups: "2:2",
    groupFrac: "2:3",
    remainderFrac: "2:4",
    moreGroups: "2:5",
    decimalShift: "2:6",
    status: "2:7",
  };

  const chunkWidth = mapper("GroupWidth", 0, 1, 0, BAR_W);
  const chunks = [];
  for (let i = 0; i < MAX_CHUNKS; i++) {
    const xConv = mapper(`Chunk${i}X`, 0, 1, BAR_X, BAR_X + i * BAR_W);
    const showConv = mapper(`Chunk${i}Show`, i, i + 1, 0, 1, false);
    chunks.push(
      `<Node x="${BAR_X + i * 40}" y="${BAR_Y}" opacity="${i < 4 ? 1 : 0}" name="chunk${i}">` +
        bind(P.groupFrac, 13, xConv) +
        bind(P.groups, 18, showConv) +
        `<Shape x="0" y="0" name="chunk${i}Shape">${rect(40, CHUNK_H, 3, bind(P.groupFrac, 20, chunkWidth), 'originX="0" originY="0.5"')}${fill(C.amberLight)}${stroke(C.amber, 2)}</Shape>` +
        `</Node>`,
    );
  }
  // Chunk 0 is drawn last among the chunks so it sits under its neighbours (draw order is reversed).
  const chunksXml = chunks.reverse().join("\n    ");

  // Remainder: right-anchored at the bar's end, width = remainderFrac of the bar.
  const remWidth = mapper("RemainderWidth", 0, 1, 0, BAR_W);
  const remShow = mapper("RemainderShow", 0, 0.004, 0, 1, false);
  // Boundary between the last full group and the remainder.
  const boundaryX = mapper("BoundaryX", 0, 1, BAR_X + BAR_W, BAR_X);
  const groupSpan = mapper("GroupSpan", 0, 1, BAR_W, 0);
  const ellipsisX = mapper("EllipsisX", 0, 1, BAR_X + 8, BAR_X + MAX_CHUNKS * BAR_W + 8);

  const statuses = [
    ["idle", "Idle", "2:50", "4:10", "5:20"],
    ["exploring", "Exploring", "2:51", "4:11", "5:21"],
    ["miss", "Miss", "2:52", "4:12", "5:22"],
    ["solved", "Solved", "2:53", "4:13", "5:23"],
  ];
  // Every status keys the same three properties: miss overlay, solved glow, chunk row lift.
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

  const boolLayer = (name, layerId, propId, offId, onId, offAnim, onAnim) => {
    const cond = (v) =>
      `<TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean><DataBindContext sourcePathIds="2:1-${propId}" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator><TransitionValueBooleanComparator value="${v}"/></TransitionViewModelCondition>`;
    return `<StateMachineLayer name="${name}" id="${layerId}">
      <AnyState x="0" y="-120"/>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="${offId}"/></EntryState>
      <AnimationState x="140" y="120" animationId="${offAnim}" id="${offId}"><StateTransition stateToId="${onId}" duration="200" enableEarlyExit="true">${cond("true")}</StateTransition></AnimationState>
      <AnimationState x="300" y="120" animationId="${onAnim}" id="${onId}"><StateTransition stateToId="${offId}" duration="200" enableEarlyExit="true">${cond("false")}</StateTransition></AnimationState>
    </StateMachineLayer>`;
  };

  // Decimal-shift marker: two rows (teal = dividend, amber = divisor), each a decimal point making the
  // same hop to the right. Same hop in both rows = both numbers scaled by the same power of ten.
  const hopRow = (y, color) =>
    `<Shape x="0" y="${y}" name="hopArrow"><PointsPath isClosed="false" name="Path"><StraightVertex x="16" y="-3"/><StraightVertex x="27" y="-10"/><StraightVertex x="37" y="-3"/></PointsPath>${stroke(C.slateMid, 2)}</Shape>` +
    `<Shape x="38" y="${y - 2}" name="hopHead"><PointsPath isClosed="true" name="Path"><StraightVertex x="-4" y="-5"/><StraightVertex x="1" y="1"/><StraightVertex x="-6" y="2"/></PointsPath>${fill(C.slateMid)}</Shape>` +
    `<Shape x="14" y="${y + 4}" name="pointFrom"><Ellipse originX="0.5" originY="0.5" width="4" height="4" name="Path"/>${fill(C.slateSoft)}</Shape>` +
    `<Shape x="40" y="${y + 4}" name="pointTo"><Ellipse originX="0.5" originY="0.5" width="5" height="5" name="Path"/>${fill(C.ink)}</Shape>` +
    `<Shape x="27" y="${y + 4}" name="digits">${rect(44, 12, 3)}${fill(color)}</Shape>`;

  const rml = `<Rive version="1" kind="fragment">
<!-- EduWonderLab Long Division companion: measurement division. Teal bar = dividend; amber chunks = the divisor
     laid end to end as many times as it fits; teal sliver at the end = remainder. Numbers come from the host. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:9" styleId="0:5" width="360" height="170" name="LongDivision" id="0:1">
  <LayoutComponentStyle name="LongDivision Style" id="0:5"/>
  <!-- "continues" ellipsis after the 12th chunk (moreGroups) -->
  <Node x="${BAR_X + 8}" y="${BAR_Y}" opacity="0" name="moreEllipsis" id="1:33">
    ${bind(P.groupFrac, 13, ellipsisX)}
    ${[0, 8, 16].map((dx) => `<Shape x="${dx}" y="0" name="dot"><Ellipse originX="0.5" originY="0.5" width="5" height="5" name="Path"/>${fill(C.amber)}</Shape>`).join("")}
  </Node>
  <!-- Decimal-shift marker (decimalShift) -->
  <Node x="26" y="24" opacity="0" name="shiftMarker" id="1:34">
    ${hopRow(0, C.tealLight)}
    ${hopRow(24, C.amberLight)}
    <Shape x="26" y="11" name="markerCard">${rect(60, 50, 8)}${fill(C.card)}${stroke(C.line, 1.5)}</Shape>
  </Node>
  <!-- Miss overlay: the span of full groups and the boundary where the remainder starts -->
  <Node x="0" y="0" opacity="0" name="missOverlay" id="1:30">
    <Node x="${BAR_X}" y="${BAR_Y}" name="boundaryTick">
      ${bind(P.remainderFrac, 13, boundaryX)}
      <Shape x="0" y="0" name="tick">${rect(4, BAR_H + 22, 2)}${fill(C.coral)}</Shape>
    </Node>
    <Shape x="${BAR_X}" y="${BAR_Y}" name="groupSpanOutline">${rect(BAR_W, CHUNK_H + 10, 5, bind(P.remainderFrac, 20, groupSpan), 'originX="0" originY="0.5"')}${stroke(C.coralLight, 2.5)}</Shape>
  </Node>
  <!-- The groups: chunk i at i * groupFrac * barWidth, width groupFrac * barWidth, shown once groups > i -->
  <Node x="0" y="0" name="chunkRow" id="1:32">
    ${chunksXml}
  </Node>
  <!-- Remainder sliver at the end of the bar -->
  <Node x="${BAR_X + BAR_W}" y="${BAR_Y}" name="remainder">
    ${bind(P.remainderFrac, 18, remShow)}
    <Shape x="0" y="0" name="remainderShape">${rect(20, CHUNK_H, 3, bind(P.remainderFrac, 20, remWidth), 'originX="1" originY="0.5"')}${fill(C.teal)}${stroke(C.ink, 1.5)}</Shape>
  </Node>
  <!-- The dividend: the whole bar -->
  <Shape x="${BAR_X}" y="${BAR_Y}" name="dividendBar">${rect(BAR_W, BAR_H, 6, "", 'originX="0" originY="0.5"')}${fill(C.tealTint)}${stroke(C.teal, 2.5)}</Shape>
  <!-- Solved glow -->
  <Shape x="${BAR_X + BAR_W / 2}" y="${BAR_Y}" opacity="0" name="solvedGlow" id="1:31">${rect(BAR_W + 22, BAR_H + 22, 14)}${fill(C.emeraldTint)}${stroke(C.emeraldLight, 3)}</Shape>
  <!-- Card -->
  <Shape x="180" y="85" name="card">${rect(354, 164, 14)}${fill(C.paper)}${stroke(C.line, 2)}</Shape>

  <StateMachine name="LongDivision" id="5:1">
    <StateMachineLayer name="Status" id="5:2">
      <AnyState x="0" y="-120">${enumTransitions(
        P.status,
        statuses.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
      ${statuses.map(([, , , animId, stId], i) => `<AnimationState x="${120 + i * 100}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
    ${boolLayer("MoreGroups", "5:3", P.moreGroups, "5:30", "5:31", "4:20", "4:21")}
    ${boolLayer("DecimalShift", "5:4", P.decimalShift, "5:40", "5:41", "4:30", "4:31")}
  </StateMachine>
  ${statusAnims}
  <LinearAnimation loopValue="oneShot" duration="12" name="more_off" id="4:20">${keyHold("1:33", "opacity", 0)}</LinearAnimation>
  <LinearAnimation loopValue="oneShot" duration="12" name="more_on" id="4:21">${keyHold("1:33", "opacity", 1)}</LinearAnimation>
  <LinearAnimation loopValue="oneShot" duration="12" name="shift_off" id="4:30">${keyHold("1:34", "opacity", 0)}</LinearAnimation>
  <LinearAnimation loopValue="oneShot" duration="12" name="shift_on" id="4:31">${keyHold("1:34", "opacity", 1)}</LinearAnimation>
</Artboard>
${converters.join("\n")}
<DataEnumCustom name="LongDivisionStatus" id="2:40">
  ${statuses.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<ViewModel defaultInstanceId="2:9" name="LongDivision" id="2:1">
  <ViewModelPropertyNumber name="groups" id="${P.groups}"/>
  <ViewModelPropertyNumber name="groupFrac" id="${P.groupFrac}"/>
  <ViewModelPropertyNumber name="remainderFrac" id="${P.remainderFrac}"/>
  <ViewModelPropertyBoolean name="moreGroups" id="${P.moreGroups}"/>
  <ViewModelPropertyBoolean name="decimalShift" id="${P.decimalShift}"/>
  <ViewModelPropertyEnumCustom enumId="2:40" name="status" id="${P.status}"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    <ViewModelInstanceNumber propertyValue="4" viewModelPropertyId="${P.groups}"/>
    <ViewModelInstanceNumber propertyValue="0.2" viewModelPropertyId="${P.groupFrac}"/>
    <ViewModelInstanceNumber propertyValue="0.2" viewModelPropertyId="${P.remainderFrac}"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="${P.moreGroups}"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="${P.decimalShift}"/>
    <ViewModelInstanceEnum propertyValue="2:50" viewModelPropertyId="${P.status}"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

  const contract = {
    id: "long-division",
    artboard: "LongDivision",
    stateMachine: "LongDivision",
    purpose:
      "Measurement division for long division and decimal division (lessons 2-6, 2-7): how many divisor-length groups fit along the dividend, with the remainder left at the end and, for decimals, both numbers scaled by the same power of ten",
    fallback:
      "Authoritative lab SVG and the equation readout (dividend / divisor = quotient, multiplication check)",
    usedBy: ["assets/rive/rive-math-engine.js", "curriculum/learning-labs/shared/model.mjs"],
    viewModel: {
      name: "LongDivision",
      properties: {
        groups: {
          type: "number",
          range: [0, MAX_CHUNKS],
          source:
            "floor(a / b) capped at 12, from math.mjs division values [a total supply, b amount per shipment]",
        },
        groupFrac: {
          type: "number",
          range: [0, 1],
          source: "One group's length as a fraction of the bar: min(1, b / a)",
        },
        remainderFrac: {
          type: "number",
          range: [0, 1],
          source: "(a - floor(a / b) * b) / a",
        },
        moreGroups: {
          type: "boolean",
          source: "floor(a / b) > 12 (shows the 'continues' ellipsis after the 12th group)",
        },
        decimalShift: {
          type: "boolean",
          source:
            "Decimal lesson (2-7) and a or b has a decimal part (shows the same-shift marker)",
        },
        status: {
          type: "enum",
          values: statuses.map((s) => s[0]),
          source: "Lab check state: idle | exploring | miss (groups/remainder boundary) | solved",
        },
      },
    },
  };

  return { artboard: "LongDivision", rml, contract };
}
