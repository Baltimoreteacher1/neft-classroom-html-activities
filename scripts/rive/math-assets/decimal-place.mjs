// DecimalPlace: place-value columns for a decimal product (lessons 2-11, 2-12; lab kind `decimal`).
// Four columns (tens | ones | . | tenths | hundredths). Each column's bar height is its digit / 9 of
// round(a*b*100)/100, written by the host; Rive prints no numbers. The decimal point sits fixed between
// ones and tenths. `miss` = coral ring on the point and the ones|tenths boundary (right digits, wrong
// magnitude); `solved` = calm emerald glow.
const STATUSES = [
  ["idle", "Idle", "2:50", "4:10", "5:20"],
  ["exploring", "Exploring", "2:51", "4:11", "5:21"],
  ["miss", "Miss", "2:52", "4:12", "5:22"],
  ["solved", "Solved", "2:53", "4:13", "5:23"],
];

// [property, view-model id, column centre x, fill colour key, place-size dot diameter]
const COLUMNS = [
  ["tens", "2:2", 70, "teal", 14],
  ["ones", "2:3", 126, "teal", 10],
  ["tenths", "2:4", 234, "tealLight", 7],
  ["hundredths", "2:5", 290, "tealLight", 4],
];

const BASE_Y = 146;
const BAR_MAX = 104;
const COL_W = 40;
const POINT_X = 180;

export function build({ C, EASE, enumTransitions, keyHold, keyCubic }) {
  const rect = (w, h, extra = "") =>
    `<Rectangle originX="0.5" originY="0.5" width="${w}" height="${h}" ${extra} name="Path"/>`;
  const fill = (c) => `<Fill name="Fill"><SolidColor colorValue="${C[c]}" name="Color"/></Fill>`;
  const stroke = (c, t) =>
    `<Stroke thickness="${t}" name="Stroke"><SolidColor colorValue="${C[c]}" name="Color"/></Stroke>`;

  const bars = COLUMNS.map(
    ([name, vmId, x, colour]) =>
      `<Shape x="${x}" y="${BASE_Y}" name="${name}Bar">` +
      `<Rectangle originX="0.5" originY="1" width="${COL_W - 6}" height="0" cornerRadiusTL="4" cornerRadiusTR="4" name="Path">` +
      `<DataBindContext sourcePathIds="2:1-${vmId}" propertyKey="21" converterId="3:3"/></Rectangle>` +
      fill(colour) +
      stroke("ink", 1.5) +
      `</Shape>`,
  ).join("\n  ");

  const tracks = COLUMNS.map(
    ([name, , x]) =>
      `<Shape x="${x}" y="${BASE_Y - BAR_MAX / 2}" name="${name}Track">${rect(COL_W, BAR_MAX, 'cornerRadiusTL="6"')}${fill("tealTint")}</Shape>`,
  ).join("\n  ");

  // Static magnitude cue above each column: each place is drawn smaller than the one to its left (no text).
  const placeDots = COLUMNS.map(
    ([name, , x, , d]) =>
      `<Shape x="${x}" y="24" name="${name}Place"><Ellipse originX="0.5" originY="0.5" width="${d}" height="${d}" name="Path"/>${fill("slateSoft")}</Shape>`,
  ).join("\n  ");

  // Status animation: every status keys every shared property (no pose leaks).
  const statusAnims = STATUSES.map(([key, , , animId]) => {
    const miss = key === "miss";
    const ok = key === "solved";
    const parts = [
      miss
        ? keyCubic("1:20", "opacity", [
            [0, 0.55],
            [45, 1],
            [90, 0.55],
          ])
        : keyHold("1:20", "opacity", 0),
      keyHold("1:21", "opacity", miss ? 0.5 : 0),
      ok
        ? keyCubic("1:22", "opacity", [
            [0, 0.6],
            [60, 1],
            [120, 0.6],
          ])
        : keyHold("1:22", "opacity", 0),
      keyHold("1:23", "opacity", ok ? 1 : 0),
      key === "exploring"
        ? keyCubic("1:24", "scaleX", [
            [0, 1],
            [45, 1.18],
            [90, 1],
          ]) +
          keyCubic("1:24", "scaleY", [
            [0, 1],
            [45, 1.18],
            [90, 1],
          ])
        : keyHold("1:24", "scaleX", 1) + keyHold("1:24", "scaleY", 1),
    ];
    const loop = key === "idle" ? "oneShot" : "loop";
    const dur = ok ? 120 : 90;
    return `<LinearAnimation loopValue="${loop}" duration="${dur}" name="status_${key}" id="${animId}">${parts.join("")}</LinearAnimation>`;
  }).join("\n");

  const rml = `<Rive version="1" kind="fragment">
<!-- EduWonderLab DecimalPlace: place-value columns of a decimal product, decimal point fixed between ones and tenths. -->
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:9" styleId="0:5" width="360" height="170" name="DecimalPlace" id="0:1">
  <LayoutComponentStyle name="DecimalPlace Style" id="0:5"/>
  <Shape x="334" y="24" opacity="0" name="badgeOk" id="1:23"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/>${fill("emerald")}</Shape>
  <!-- Decimal point: fixed, prominent, between ones and tenths -->
  <Shape x="${POINT_X}" y="${BASE_Y - 6}" name="decimalPoint" id="1:24"><Ellipse originX="0.5" originY="0.5" width="16" height="16" name="Path"/>${fill("ink")}</Shape>
  <Shape x="${POINT_X}" y="${BASE_Y - 6}" opacity="0" name="missRing" id="1:20"><Ellipse originX="0.5" originY="0.5" width="32" height="32" name="Path"/>${fill("coralTint")}${stroke("coral", 3)}</Shape>
  ${bars}
  <Shape x="${POINT_X}" y="${BASE_Y - BAR_MAX / 2 - 4}" opacity="0" name="missBoundary" id="1:21">${rect(6, BAR_MAX + 8, 'cornerRadiusTL="3"')}${fill("coralLight")}</Shape>
  ${tracks}
  ${placeDots}
  <Shape x="180" y="${BASE_Y + 6}" name="baseline">${rect(270, 2)}${fill("line")}</Shape>
  <Shape x="180" y="${BASE_Y - BAR_MAX / 2 + 2}" opacity="0" name="solvedGlow" id="1:22">${rect(300, BAR_MAX + 20, 'cornerRadiusTL="12"')}${fill("emeraldTint")}${stroke("emeraldLight", 3)}</Shape>
  <Shape x="180" y="85" name="card">${rect(354, 164, 'cornerRadiusTL="14"')}${fill("paper")}${stroke("line", 2)}</Shape>

  <StateMachine name="DecimalPlace" id="5:1">
    <StateMachineLayer name="Status" id="5:2">
      <AnyState x="0" y="-120">${enumTransitions(
        "2:6",
        STATUSES.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="5:20"/></EntryState>
      ${STATUSES.map(([, , , animId, stId], i) => `<AnimationState x="${120 + i * 100}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>
  </StateMachine>
  ${statusAnims}
</Artboard>
<DataConverterRangeMapper minInput="0" maxInput="9" minOutput="0" maxOutput="${BAR_MAX}" clampLower="true" clampUpper="true" name="DigitToHeight" id="3:1"/>
<DataConverterInterpolator interpolationType="cubic" duration="0.35" name="Glide" id="3:2">${EASE}</DataConverterInterpolator>
<DataConverterGroup name="DigitSmooth" id="3:3"><DataConverterGroupItem converterId="3:1"/><DataConverterGroupItem converterId="3:2"/></DataConverterGroup>
<DataEnumCustom name="DecimalStatus" id="2:40">
  ${STATUSES.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<ViewModel defaultInstanceId="2:9" name="DecimalPlace" id="2:1">
  ${COLUMNS.map(([name, id]) => `<ViewModelPropertyNumber name="${name}" id="${id}"/>`).join("\n  ")}
  <ViewModelPropertyEnumCustom enumId="2:40" name="status" id="2:6"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    ${COLUMNS.map(([, id], i) => `<ViewModelInstanceNumber propertyValue="${[1, 2, 5, 0][i]}" viewModelPropertyId="${id}"/>`).join("\n    ")}
    <ViewModelInstanceEnum propertyValue="2:50" viewModelPropertyId="2:6"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

  const digit = (place) => ({
    type: "number",
    range: [0, 9],
    source: `${place} digit of round(a*b*100)/100 (a = price per item, b = number of items); host computes, values above 9 draw as a full column`,
  });

  return {
    artboard: "DecimalPlace",
    rml,
    contract: {
      id: "decimal-place",
      artboard: "DecimalPlace",
      stateMachine: "DecimalPlace",
      purpose:
        "Place-value columns (tens, ones, tenths, hundredths) of a decimal product with the decimal point fixed between ones and tenths, for adding, subtracting and multiplying decimals (lessons 2-11, 2-12)",
      fallback: "Authoritative SVG decimal model and equation readout",
      usedBy: ["assets/rive/rive-math-engine.js", "curriculum/learning-labs/shared/model.mjs"],
      viewModel: {
        name: "DecimalPlace",
        properties: {
          tens: digit("Tens"),
          ones: digit("Ones"),
          tenths: digit("Tenths"),
          hundredths: digit("Hundredths"),
          status: {
            type: "enum",
            values: STATUSES.map((s) => s[0]),
            source:
              "Lab check state; miss = right digits, wrong magnitude (decimal point placement)",
          },
        },
      },
    },
  };
}
