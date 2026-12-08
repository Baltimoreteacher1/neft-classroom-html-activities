// DataShape: a histogram of six touching bins (2-1, 2-2) and a box plot over a 0..50 number line (2-4), with the
// range line drawn against the IQR box in spread mode (2-5). The host (lab model kind `data`) computes every value.
// Draw order: the first child is on top, so highlights come before the art they sit over and the card comes last.

const X0 = 30; // 0 on the 0..50 axis
const W = 300; // 50 on the axis (6 px per unit; a bin of 50/6 units is 50 px)
const BINS = 6;
const BIN_W = W / BINS;
const BASE = 140; // histogram baseline
const BIN_MAX = 108; // tallest bin
const AXIS = 140; // box-plot number line
const BOX_Y = 96; // box-plot centre line
const BOX_H = 40;
const RANGE_Y = 46; // spread mode: range line above the box

const VM = "2:1";
const P = {
  mode: "2:2",
  b1: "2:3",
  b2: "2:4",
  b3: "2:5",
  b4: "2:6",
  b5: "2:7",
  b6: "2:8",
  minPos: "2:11",
  q1Pos: "2:12",
  medPos: "2:13",
  q3Pos: "2:14",
  maxPos: "2:15",
  status: "2:20",
};
const bind = (prop, key, conv) =>
  `<DataBindContext sourcePathIds="${VM}-${P[prop]}" propertyKey="${key}" converterId="${conv}"/>`;

export function build({ C, EASE, enumTransitions, keyHold }) {
  const modes = [
    ["histogram", "Histogram", "2:50", "4:10", "5:20"],
    ["box", "Box", "2:51", "4:11", "5:21"],
    ["spread", "Spread", "2:52", "4:12", "5:22"],
  ];
  const statuses = [
    ["idle", "Idle", "2:60", "4:20", "5:30"],
    ["exploring", "Exploring", "2:61", "4:21", "5:31"],
    ["miss", "Miss", "2:62", "4:22", "5:32"],
    ["solved", "Solved", "2:63", "4:23", "5:33"],
  ];

  // ---- converters (each range mapper is followed by one shared cubic glide) --------------------------------
  const conv = [];
  let cid = 1;
  const mapper = (name, minOut, maxOut) => {
    const m = `3:${cid++}`;
    const g = `3:${cid++}`;
    conv.push(
      `<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="${minOut}" maxOutput="${maxOut}" clampLower="true" clampUpper="true" name="${name}" id="${m}"/>`,
      `<DataConverterGroup name="${name}Glide" id="${g}"><DataConverterGroupItem converterId="${m}"/><DataConverterGroupItem converterId="3:900"/></DataConverterGroup>`,
    );
    return g;
  };
  const binH = mapper("CountToHeight", 0, BIN_MAX);
  const axisX = mapper("AxisX", X0, X0 + W);
  const axisXIn = mapper("AxisXLeftPad", X0 - 6, X0 + W - 6);
  const axisXOut = mapper("AxisXRightPad", X0 + 6, X0 + W + 6);

  // a closed four-corner band whose left and right edges follow two positions on the axis
  const band = (left, right, top, bottom, conv = [axisX, axisX]) => {
    const v = (prop, c, y) =>
      `<StraightVertex x="${X0}" y="${y}">${bind(prop, 24, c)}</StraightVertex>`;
    return `<PointsPath isClosed="true" name="Path">${v(left, conv[0], top)}${v(right, conv[1], top)}${v(right, conv[1], bottom)}${v(left, conv[0], bottom)}</PointsPath>`;
  };
  const paint = (fill, stroke, t = 2) =>
    `${fill ? `<Fill name="Fill"><SolidColor colorValue="${fill}" name="Color"/></Fill>` : ""}${stroke ? `<Stroke thickness="${t}" name="Stroke"><SolidColor colorValue="${stroke}" name="Color"/></Stroke>` : ""}`;
  const at = (prop, name, inner) =>
    `<Node x="${X0}" y="0" name="${name}">${bind(prop, 13, axisX)}${inner}</Node>`;
  const ticks = Array.from(
    { length: 6 },
    (_, k) =>
      `<Shape x="${X0 + k * 60}" y="${AXIS + 4}" name="tick${k * 10}"><Rectangle originX="0.5" originY="0.5" width="2" height="9" name="Path"/>${paint(C.slateSoft)}</Shape>`,
  ).join("");

  // ---- histogram ---------------------------------------------------------------------------------------------
  const bins = Array.from(
    { length: BINS },
    (_, k) =>
      `<Shape x="${X0 + k * BIN_W}" y="${BASE}" name="bin${k + 1}"><Rectangle originX="0" originY="1" width="${BIN_W}" height="40" name="Path">${bind(`b${k + 1}`, 21, binH)}</Rectangle>${paint(C.teal, C.ink, 1.5)}</Shape>`,
  ).join("");
  const edges = Array.from(
    { length: BINS + 1 },
    (_, k) =>
      `<Shape x="${X0 + k * BIN_W}" y="${BASE - BIN_MAX / 2 - 4}" name="edge${k}"><Rectangle originX="0.5" originY="0.5" width="3" height="${BIN_MAX + 16}" cornerRadiusTL="1.5" name="Path"/>${paint(C.coral)}</Shape>`,
  ).join("");
  const histGroup = `
  <Node x="0" y="0" opacity="1" name="histogramView" id="1:10">
    <Node x="0" y="0" opacity="0" name="missEdges" id="1:20">${edges}</Node>
    ${bins}
    <Shape x="${X0 - 6}" y="${BASE}" name="baseline"><Rectangle originX="0" originY="0.5" width="${W + 12}" height="2.5" name="Path"/>${paint(C.slateMid)}</Shape>
    <Shape x="${X0 + W / 2}" y="${BASE - BIN_MAX / 2 - 4}" opacity="0" name="solvedGlow" id="1:24"><Rectangle originX="0.5" originY="0.5" width="${W + 16}" height="${BIN_MAX + 20}" cornerRadiusTL="8" name="Path"/>${paint(C.emeraldTint, C.emeraldLight, 2)}</Shape>
    <Shape x="${X0 + W / 2}" y="${BASE - BIN_MAX / 2 - 4}" opacity="0" name="missTint" id="1:25"><Rectangle originX="0.5" originY="0.5" width="${W + 16}" height="${BIN_MAX + 20}" cornerRadiusTL="8" name="Path"/>${paint(C.coralTint)}</Shape>
  </Node>`;

  // ---- box plot (box and spread modes) -----------------------------------------------------------------------
  const top = BOX_Y - BOX_H / 2;
  const bot = BOX_Y + BOX_H / 2;
  const boxGroup = `
  <Node x="0" y="0" opacity="0" name="boxView" id="1:11">
    <Node x="0" y="0" opacity="0" name="rangeView" id="1:12">
      ${at("minPos", "rangeMinCap", `<Shape x="0" y="${RANGE_Y}" name="cap"><Ellipse originX="0.5" originY="0.5" width="9" height="9" name="Path"/>${paint(C.teal, C.ink, 1.5)}</Shape>`)}
      ${at("maxPos", "rangeMaxCap", `<Shape x="0" y="${RANGE_Y}" name="cap"><Ellipse originX="0.5" originY="0.5" width="9" height="9" name="Path"/>${paint(C.teal, C.ink, 1.5)}</Shape>`)}
      <Shape x="0" y="0" name="rangeLine">${band("minPos", "maxPos", RANGE_Y - 1.5, RANGE_Y + 1.5)}${paint(C.teal)}</Shape>
      <Shape x="0" y="0" opacity="0" name="rangeMiss" id="1:22">${band("minPos", "maxPos", RANGE_Y - 9, RANGE_Y + 9, [axisXIn, axisXOut])}${paint(C.coralTint, C.coral, 2)}</Shape>
    </Node>
    ${at("medPos", "median", `<Shape x="0" y="${BOX_Y}" name="medLine"><Rectangle originX="0.5" originY="0.5" width="4" height="${BOX_H}" name="Path"/>${paint(C.slate)}</Shape>`)}
    <Shape x="0" y="0" opacity="1" name="boxTeal" id="1:13">${band("q1Pos", "q3Pos", top, bot)}${paint(C.tealTint, C.teal, 2.5)}</Shape>
    <Shape x="0" y="0" opacity="0" name="boxAmber" id="1:14">${band("q1Pos", "q3Pos", top, bot)}${paint(C.amberTint, C.amber, 2.5)}</Shape>
    <Shape x="0" y="0" opacity="0" name="boxGlow" id="1:23">${band("q1Pos", "q3Pos", top - 6, bot + 6, [axisXIn, axisXOut])}${paint(C.emeraldTint, C.emerald, 2.5)}</Shape>
    ${at("minPos", "whiskerMinCap", `<Shape x="0" y="${BOX_Y}" name="cap"><Rectangle originX="0.5" originY="0.5" width="3" height="20" name="Path"/>${paint(C.slateMid)}</Shape>`)}
    ${at("maxPos", "whiskerMaxCap", `<Shape x="0" y="${BOX_Y}" name="cap"><Rectangle originX="0.5" originY="0.5" width="3" height="20" name="Path"/>${paint(C.slateMid)}</Shape>`)}
    <Shape x="0" y="0" name="whisker">${band("minPos", "maxPos", BOX_Y - 1.5, BOX_Y + 1.5)}${paint(C.slateMid)}</Shape>
    <Node x="0" y="0" opacity="1" name="whiskerMissWrap" id="1:15">
      <Shape x="0" y="0" opacity="0" name="whiskerMiss" id="1:21">${band("minPos", "maxPos", BOX_Y - 14, BOX_Y + 14, [axisXIn, axisXOut])}${paint(C.coralTint, C.coral, 2)}</Shape>
    </Node>
    ${ticks}
    <Shape x="${X0 - 6}" y="${AXIS}" name="axis"><Rectangle originX="0" originY="0.5" width="${W + 12}" height="2.5" name="Path"/>${paint(C.slateMid)}</Shape>
  </Node>`;

  // ---- animations: mode picks the view; status keys every highlight so no pose leaks -----------------------
  const modeAnims = modes
    .map(([key, , , animId]) => {
      const h = key === "histogram" ? 1 : 0;
      const s = key === "spread" ? 1 : 0;
      return (
        `<LinearAnimation loopValue="oneShot" duration="12" name="mode_${key}" id="${animId}">` +
        keyHold("1:10", "opacity", h) +
        keyHold("1:11", "opacity", 1 - h) +
        keyHold("1:12", "opacity", s) +
        keyHold("1:13", "opacity", 1 - s) +
        keyHold("1:14", "opacity", s) +
        keyHold("1:15", "opacity", 1 - s) +
        `</LinearAnimation>`
      );
    })
    .join("\n  ");
  const statusAnims = statuses
    .map(([key, , , animId]) => {
      const miss = key === "miss" ? 1 : 0;
      const ok = key === "solved" ? 1 : 0;
      return (
        `<LinearAnimation loopValue="oneShot" duration="18" name="status_${key}" id="${animId}">` +
        ["1:20", "1:21", "1:22"].map((id) => keyHold(id, "opacity", miss * 0.85)).join("") +
        keyHold("1:25", "opacity", miss * 0.5) +
        ["1:23", "1:24"].map((id) => keyHold(id, "opacity", ok)).join("") +
        `</LinearAnimation>`
      );
    })
    .join("\n  ");

  const layer = (name, id, prop, list, first) => `
    <StateMachineLayer name="${name}" id="${id}">
      <AnyState x="0" y="-120">${enumTransitions(
        P[prop],
        list.map(([, , valId, , stId]) => ({ stateId: stId, enumValId: valId })),
      )}</AnyState>
      <ExitState x="160" y="-120"/>
      <EntryState x="0" y="0"><StateTransition stateToId="${first}"/></EntryState>
      ${list.map(([, , , animId, stId], i) => `<AnimationState x="${120 + i * 110}" y="120" animationId="${animId}" id="${stId}"/>`).join("")}
    </StateMachineLayer>`;

  // Defaults = lesson 2-4's worked example (4, 6, 8, 10, 12, 14, 15, 18, 22, 24, 28): five-number summary 4, 8, 14, 22, 28;
  // bins of 50/6 over the same data hold 3, 4, 3, 1, 0, 0 -> relative to the tallest.
  const defaults = {
    b1: 3 / 4,
    b2: 1,
    b3: 3 / 4,
    b4: 1 / 4,
    b5: 0,
    b6: 0,
    minPos: 4 / 50,
    q1Pos: 8 / 50,
    medPos: 14 / 50,
    q3Pos: 22 / 50,
    maxPos: 28 / 50,
  };
  const numKeys = Object.keys(defaults);

  const rml = `<Rive version="1" kind="fragment">
<!-- EduWonderLab DataShape: histogram bins that touch (frequency per interval) and a box plot whose IQR box is read against the full range.
     Every value comes from the lab model (math.mjs data statistics); nothing here computes or prints a number. -->
<Artboard defaultStateMachineId="5:1" viewModelId="${VM}" viewModelInstanceId="2:9" styleId="0:5" width="360" height="170" name="DataShape" id="0:1">
  <LayoutComponentStyle name="DataShape Style" id="0:5"/>
  ${histGroup}
  ${boxGroup}
  <Shape x="180" y="85" name="card"><Rectangle originX="0.5" originY="0.5" width="354" height="164" cornerRadiusTL="14" name="Path"/>${paint(C.paper, C.line, 2)}</Shape>
  <StateMachine name="DataShape" id="5:1">${layer("Mode", "5:2", "mode", modes, "5:20")}${layer("Status", "5:3", "status", statuses, "5:30")}
  </StateMachine>
  ${modeAnims}
  ${statusAnims}
</Artboard>
<DataConverterInterpolator interpolationType="cubic" duration="0.4" name="Glide" id="3:900">${EASE}</DataConverterInterpolator>
${conv.join("\n")}
<DataEnumCustom name="DataMode" id="2:40">
  ${modes.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<DataEnumCustom name="DataStatus" id="2:41">
  ${statuses.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<ViewModel defaultInstanceId="2:9" name="DataShape" id="${VM}">
  <ViewModelPropertyEnumCustom enumId="2:40" name="mode" id="${P.mode}"/>
  ${numKeys.map((k) => `<ViewModelPropertyNumber name="${k}" id="${P[k]}"/>`).join("\n  ")}
  <ViewModelPropertyEnumCustom enumId="2:41" name="status" id="${P.status}"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    <ViewModelInstanceEnum propertyValue="2:50" viewModelPropertyId="${P.mode}"/>
    ${numKeys.map((k) => `<ViewModelInstanceNumber propertyValue="${+defaults[k].toFixed(4)}" viewModelPropertyId="${P[k]}"/>`).join("\n    ")}
    <ViewModelInstanceEnum propertyValue="2:60" viewModelPropertyId="${P.status}"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

  const frac = (source) => ({ type: "number", range: [0, 1], source });
  const props = {
    mode: {
      type: "enum",
      values: modes.map((m) => m[0]),
      source: "lab model mode: histogram | box | spread",
    },
  };
  for (let k = 1; k <= BINS; k++) {
    props[`b${k}`] = frac(
      `histogram: count in bin ${k} of six equal intervals over 0..50, divided by the largest bin count`,
    );
  }
  const five = {
    minPos: "minimum",
    q1Pos: "Q1 (median of the lower half)",
    medPos: "median",
    q3Pos: "Q3 (median of the upper half)",
    maxPos: "maximum",
  };
  for (const [k, what] of Object.entries(five))
    props[k] = frac(`box/spread: ${what} / 50, from math.mjs statistics()`);
  props.status = {
    type: "enum",
    values: statuses.map((s) => s[0]),
    source:
      "lab check state; miss = histogram: coral on the bin edges (value reported where a frequency was asked), box/spread: coral on the full-range line vs the IQR box (range used for IQR); solved = emerald glow",
  };

  return {
    artboard: "DataShape",
    rml,
    contract: {
      id: "data-shape",
      artboard: "DataShape",
      stateMachine: "DataShape",
      purpose:
        "Shape of a data set: a histogram's touching bins show frequency per interval; a box plot's IQR box (amber in spread mode) is read against the full range line",
      fallback:
        "Authoritative lab SVG (dot plot / histogram / box plot) and the statistics readout from math.mjs evaluate()",
      usedBy: ["assets/rive/rive-math-engine.js", "curriculum/learning-labs/shared/model.mjs"],
      topics: ["statistics"],
      viewModel: { name: "DataShape", properties: props },
    },
  };
}
