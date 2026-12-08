// ExponentGrow: repeated multiplication vs repeated addition (lessons 6-3, 6-4; lab kind `power`, mode `order`).
// Five teal bars a^1..a^5 (bar k height = a^k / a^b, hidden when k > b), so each bar is `base` times the one
// before; a thin amber bar for a*b (the "base times exponent" misconception); and a "+c" cap stacked on the last
// visible bar, applied after the power. The host computes every value; Rive prints no numbers.
// `miss` = coral highlight on the amber bar and on the +c cap; `solved` = calm emerald glow.
const STATUSES = [
  ["idle", "Idle", "2:50", "4:10", "5:20"],
  ["exploring", "Exploring", "2:51", "4:11", "5:21"],
  ["miss", "Miss", "2:52", "4:12", "5:22"],
  ["solved", "Solved", "2:53", "4:13", "5:23"],
];

// [property, view-model id, bar index k]
const BARS = [
  ["h1", "2:3", 1],
  ["h2", "2:4", 2],
  ["h3", "2:5", 3],
  ["h4", "2:6", 4],
  ["h5", "2:7", 5],
];

const BASE_Y = 150;
const BAR_MAX = 100;
const CAP_MAX = 46;
const BAR_W = 32;
const barX = (k) => 40 + (k - 1) * 52;
const PRODUCT_X = 312;

export function build({ C, EASE, enumTransitions, keyHold, keyCubic }) {
  const rect = (w, h, extra = "") =>
    `<Rectangle originX="0.5" originY="0.5" width="${w}" height="${h}" ${extra} name="Path"/>`;
  const fill = (c) => `<Fill name="Fill"><SolidColor colorValue="${C[c]}" name="Color"/></Fill>`;
  const stroke = (c, t) =>
    `<Stroke thickness="${t}" name="Stroke"><SolidColor colorValue="${C[c]}" name="Color"/></Stroke>`;
  const grow = (w, vmId, conv) =>
    `<Rectangle originX="0.5" originY="1" width="${w}" height="0" cornerRadiusTL="4" cornerRadiusTR="4" name="Path">` +
    `<DataBindContext sourcePathIds="2:1-${vmId}" propertyKey="21" converterId="${conv}"/></Rectangle>`;

  // Bar k: height from h_k, opacity from `shown` through [k-1, k] -> [0, 1] (appears once shown reaches k).
  const bars = BARS.map(
    ([name, vmId, k]) =>
      `<Shape x="${barX(k)}" y="${BASE_Y}" name="bar_${name}">` +
      `<DataBindContext sourcePathIds="2:1-2:2" propertyKey="18" converterId="3:${10 + k}"/>` +
      grow(BAR_W, vmId, "3:3") +
      fill("teal") +
      stroke("ink", 1.5) +
      `</Shape>`,
  ).join("\n  ");

  const shownMappers = BARS.map(
    ([, , k]) =>
      `<DataConverterRangeMapper minInput="${k - 1}" maxInput="${k}" minOutput="0" maxOutput="1" clampLower="true" clampUpper="true" name="Show${k}" id="3:${10 + k}"/>`,
  ).join("\n");

  const statusAnims = STATUSES.map(([key, , , animId]) => {
    const miss = key === "miss";
    const ok = key === "solved";
    const pulse = (id) =>
      keyCubic(id, "opacity", [
        [0, 0.5],
        [45, 1],
        [90, 0.5],
      ]);
    const parts = [
      miss ? pulse("1:30") : keyHold("1:30", "opacity", 0),
      miss ? pulse("1:31") : keyHold("1:31", "opacity", 0),
      ok
        ? keyCubic("1:32", "opacity", [
            [0, 0.6],
            [60, 1],
            [120, 0.6],
          ])
        : keyHold("1:32", "opacity", 0),
      keyHold("1:33", "opacity", ok ? 1 : 0),
    ];
    const loop = miss || ok ? "loop" : "oneShot";
    return `<LinearAnimation loopValue="${loop}" duration="${ok ? 120 : 90}" name="status_${key}" id="${animId}">${parts.join("")}</LinearAnimation>`;
  }).join("\n");

  const rml = `<Rive version="1" kind="fragment">
<!-- EduWonderLab ExponentGrow: a^1..a^b as bars that each grow by the base, a thin a*b bar beside them, +c added after the power. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:9" styleId="0:5" width="360" height="170" name="ExponentGrow" id="0:1">
  <LayoutComponentStyle name="ExponentGrow Style" id="0:5"/>
  <Shape x="340" y="18" opacity="0" name="badgeOk" id="1:33"><Ellipse originX="0.5" originY="0.5" width="14" height="14" name="Path"/>${fill("emerald")}</Shape>
  <!-- +c cap: rides on top of the last visible bar (a^b always has height 1) -->
  <Node x="${barX(1)}" y="${BASE_Y - BAR_MAX}" name="capNode">
    <DataBindContext sourcePathIds="2:1-2:2" propertyKey="13" converterId="3:6"/>
    <Shape x="0" y="0" name="capFill">${grow(BAR_W, "2:11", "3:9")}${fill("cobalt")}${stroke("ink", 1.5)}</Shape>
    <Shape x="0" y="2" opacity="0" name="capMiss" id="1:31">${grow(BAR_W + 12, "2:11", "3:9")}${fill("coralTint")}${stroke("coral", 3)}</Shape>
  </Node>
  ${bars}
  <!-- a*b: what "base times exponent" would give, thin amber bar -->
  <Shape x="${PRODUCT_X}" y="${BASE_Y}" name="productBar">${grow(12, "2:8", "3:3")}${fill("amber")}${stroke("ink", 1)}</Shape>
  <Shape x="${PRODUCT_X}" y="${BASE_Y - BAR_MAX / 2 - 2}" opacity="0" name="productMiss" id="1:30">${rect(30, BAR_MAX + 12, 'cornerRadiusTL="8"')}${fill("coralTint")}${stroke("coral", 3)}</Shape>
  <Shape x="${PRODUCT_X}" y="${BASE_Y - BAR_MAX / 2}" name="productTrack">${rect(18, BAR_MAX, 'cornerRadiusTL="5"')}${fill("amberTint")}</Shape>
  <Shape x="${(barX(5) + PRODUCT_X) / 2}" y="${BASE_Y - BAR_MAX / 2}" name="divider">${rect(2, BAR_MAX)}${fill("line")}</Shape>
  <Shape x="180" y="${BASE_Y + 3}" name="baseline">${rect(320, 2)}${fill("slateSoft")}</Shape>
  <Shape x="${(barX(1) + barX(5)) / 2}" y="${BASE_Y - 64}" opacity="0" name="solvedGlow" id="1:32">${rect(barX(5) - barX(1) + BAR_W + 24, 140, 'cornerRadiusTL="12"')}${fill("emeraldTint")}${stroke("emeraldLight", 3)}</Shape>
  <Shape x="180" y="85" name="card">${rect(354, 164, 'cornerRadiusTL="14"')}${fill("paper")}${stroke("line", 2)}</Shape>

  <StateMachine name="ExponentGrow" id="5:1">
    <StateMachineLayer name="Status" id="5:2">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:10",
        STATUSES.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
      ${STATUSES.map(([, , , animId, stId], i) => `<AnimationState x="${120 + i * 100}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
  </StateMachine>
  ${statusAnims}
</Artboard>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="0" maxOutput="${BAR_MAX}" clampLower="true" clampUpper="true" name="FracToHeight" id="3:1"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.4" name="Glide" id="3:2">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="HeightSmooth" id="3:3"><DataConverterGroupItem converterId="3:1"/><DataConverterGroupItem converterId="3:2"/></DataConverterGroup>
<DataConverterRangeMapper minInput="1" maxInput="5" minOutput="${barX(1)}" maxOutput="${barX(5)}" clampLower="true" clampUpper="true" name="ShownToX" id="3:4"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.4" name="XGlide" id="3:5">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="CapX" id="3:6"><DataConverterGroupItem converterId="3:4"/><DataConverterGroupItem converterId="3:5"/></DataConverterGroup>
<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="0" maxOutput="${CAP_MAX}" clampLower="true" clampUpper="true" name="AddToHeight" id="3:7"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.4" name="CapGlide" id="3:8">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="CapHeight" id="3:9"><DataConverterGroupItem converterId="3:7"/><DataConverterGroupItem converterId="3:8"/></DataConverterGroup>
${shownMappers}
<DataEnumCustom name="ExponentStatus" id="2:40">
  ${STATUSES.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<ViewModel defaultInstanceId="2:9" name="ExponentGrow" id="2:1">
  <ViewModelPropertyNumber name="shown" id="2:2"/>
  ${BARS.map(([name, id]) => `<ViewModelPropertyNumber name="${name}" id="${id}"/>`).join("\n  ")}
  <ViewModelPropertyNumber name="productH" id="2:8"/>
  <ViewModelPropertyNumber name="addH" id="2:11"/>
  <ViewModelPropertyEnumCustom enumId="2:40" name="status" id="2:10"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    <ViewModelInstanceNumber propertyValue="3" viewModelPropertyId="2:2"/>
    ${BARS.map(([, id], i) => `<ViewModelInstanceNumber propertyValue="${[0.25, 0.5, 1, 0, 0][i]}" viewModelPropertyId="${id}"/>`).join("\n    ")}
    <ViewModelInstanceNumber propertyValue="0.75" viewModelPropertyId="2:8"/>
    <ViewModelInstanceNumber propertyValue="0.33" viewModelPropertyId="2:11"/>
    <ViewModelInstanceEnum propertyValue="2:50" viewModelPropertyId="2:10"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

  const bar = (k) => ({
    type: "number",
    range: [0, 1],
    source: `a^${k} / a^b (a = base, b = exponent); host computes, 0 when ${k} > b`,
  });

  return {
    artboard: "ExponentGrow",
    rml,
    contract: {
      id: "exponent-grow",
      artboard: "ExponentGrow",
      stateMachine: "ExponentGrow",
      purpose:
        "Powers as repeated multiplication: bars a^1..a^b each base times the one before, a thin a*b bar for the base-times-exponent misconception, and +c added after the power (lessons 6-3, 6-4)",
      fallback: "Authoritative SVG power model and expression readout",
      usedBy: ["assets/rive/rive-math-engine.js", "curriculum/learning-labs/shared/model.mjs"],
      viewModel: {
        name: "ExponentGrow",
        properties: {
          shown: {
            type: "number",
            range: [1, 5],
            source: "Exponent b (bars k <= shown are visible)",
          },
          h1: bar(1),
          h2: bar(2),
          h3: bar(3),
          h4: bar(4),
          h5: bar(5),
          productH: {
            type: "number",
            range: [0, 1],
            source: "min(1, (a*b) / a^b): base times exponent, the misconception",
          },
          addH: {
            type: "number",
            range: [0, 1],
            source: "c / max(1, a^b + c): the +c cap added after the power",
          },
          status: {
            type: "enum",
            values: STATUSES.map((s) => s[0]),
            source:
              "Lab check state; miss = multiplied base by exponent, or added c before the power",
          },
        },
      },
    },
  };
}
