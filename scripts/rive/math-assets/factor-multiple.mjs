// FactorMultiple: GCF bars cut into common blocks (6-7, 6-8 regroup) and LCM skip-count tracks that meet (6-12, 6-13).
// The host (lab model kind `factors`) computes every number; Rive only draws the stated fact.
// Draw order: the first child is on top, so highlights come before the art they sit over and the card comes last.

const X0 = 30; // left end of every track / bar
const W = 300; // full width: 1.0 of a step track, 36 units of a bar
const MARKS = 18; // jump marks per LCM track
const BLOCKS = 18; // dark (alternate) blocks per bar; the light ones between come from the bar itself, so 36 cells read
const TRACK_A = 72; // LCM baselines
const TRACK_B = 138;
const BAR_A = 62; // GCF bar centres
const BAR_B = 118;
const BAR_H = 28;

const VM = "2:1";
const P = {
  mode: "2:2",
  stepA: "2:3",
  stepB: "2:4",
  meet: "2:5",
  lenA: "2:6",
  lenB: "2:7",
  blockFrac: "2:8",
  status: "2:10",
};
const bind = (prop, key, conv) =>
  `<DataBindContext sourcePathIds="${VM}-${P[prop]}" propertyKey="${key}" converterId="${conv}"/>`;

export function build({ C, EASE, enumTransitions, keyHold }) {
  const modes = [
    ["gcf", "Gcf", "2:50", "4:10", "5:20"],
    ["lcm", "Lcm", "2:51", "4:11", "5:21"],
  ];
  const statuses = [
    ["idle", "Idle", "2:60", "4:20", "5:30"],
    ["exploring", "Exploring", "2:61", "4:21", "5:31"],
    ["miss", "Miss", "2:62", "4:22", "5:32"],
    ["solved", "Solved", "2:63", "4:23", "5:33"],
  ];

  // ---- converters -------------------------------------------------------------------------------------------
  const conv = [];
  let cid = 1;
  const glide = `<DataConverterInterpolator interpolationType="cubic" duration="0.4" name="Glide" id="3:900">${EASE}</DataConverterInterpolator>`;
  const mapper = (name, minIn, maxIn, minOut, maxOut, smooth = true) => {
    const m = `3:${cid++}`;
    conv.push(
      `<DataConverterRangeMapper minInput="${minIn}" maxInput="${maxIn}" minOutput="${minOut}" maxOutput="${maxOut}" clampLower="true" clampUpper="true" name="${name}" id="${m}"/>`,
    );
    if (!smooth) return m;
    const g = `3:${cid++}`;
    conv.push(
      `<DataConverterGroup name="${name}Glide" id="${g}"><DataConverterGroupItem converterId="${m}"/><DataConverterGroupItem converterId="3:900"/></DataConverterGroup>`,
    );
    return g;
  };
  const toWidth = mapper("FracToWidth", 0, 1, 0, W); // stepA/B arc width, lenA/B bar width, blockFrac block width
  const toWidthPad = mapper("FracToWidthPad", 0, 1, 12, W + 12); // first-block halo, 6 px each side
  const toX = mapper("FracToX", 0, 1, X0, X0 + W); // meet line
  const hopH = mapper("HopHeight", 0, 0.15, 8, 60); // short jumps get shallow (but visible) hops
  const markX = Array.from({ length: MARKS + 1 }, (_, i) =>
    i ? mapper(`Mark${i}X`, 0, 1, X0, X0 + i * W) : null,
  );
  // mark i shows while i*step <= 1. The smallest real step past 1/i is 1/i + 1/(i*lcm) >= 1/i + 3.1e-4 (lcm <= 180),
  // so a 1e-4..2e-4 window above 1/i absorbs float error without hiding a real mark or showing a wrong one.
  const markOn = Array.from({ length: MARKS + 1 }, (_, i) =>
    i
      ? mapper(`Mark${i}On`, (1 / i + 1e-4).toFixed(6), (1 / i + 2e-4).toFixed(6), 1, 0, false)
      : null,
  );
  const blockX = Array.from({ length: BLOCKS }, (_, j) =>
    j ? mapper(`Block${j}X`, 0, 1, 0, 2 * j * W) : null,
  );

  // ---- LCM: two skip-count tracks ---------------------------------------------------------------------------
  const track = (key, step, base, color, clipId) => {
    const arcs = [];
    const dots = [];
    for (let i = 1; i <= MARKS; i++) {
      const pos = `${bind(step, 13, markX[i])}${bind(step, 18, markOn[i])}`;
      arcs.push(
        `<Node x="${X0 + i * 20}" y="${base}" name="${key}Arc${i}">${pos}<Shape x="0" y="0" name="arc"><Ellipse originX="1" originY="0.5" width="20" height="40" name="Path">${bind(step, 20, toWidth)}${bind(step, 21, hopH)}</Ellipse><Stroke thickness="2.5" name="Stroke"><SolidColor colorValue="${color}" name="Color"/></Stroke></Shape></Node>`,
      );
      dots.push(
        `<Node x="${X0 + i * 20}" y="${base}" name="${key}Dot${i}">${pos}<Shape x="0" y="0" name="dot"><Ellipse originX="0.5" originY="0.5" width="8" height="8" name="Path"/><Fill name="Fill"><SolidColor colorValue="${color}" name="Color"/></Fill><Stroke thickness="1.5" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke></Shape></Node>`,
      );
    }
    return `
    <Node x="0" y="0" name="${key}Dots">${dots.join("")}</Node>
    <Shape x="${X0}" y="${base}" name="${key}Start"><Ellipse originX="0.5" originY="0.5" width="8" height="8" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.slateMid}" name="Color"/></Fill></Shape>
    <Node x="0" y="0" name="${key}Arcs"><ClippingShape sourceId="${clipId}" name="Clip"/>${arcs.join("")}</Node>
    <Shape x="0" y="${base - 46}" name="${key}ArcClip" id="${clipId}"><Rectangle originX="0" originY="0" width="360" height="46" name="Path"/></Shape>
    <Shape x="${X0 - 6}" y="${base}" name="${key}Line"><Rectangle originX="0" originY="0.5" width="${W + 12}" height="2.5" cornerRadiusTL="1.25" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.slateSoft}" name="Color"/></Fill></Shape>`;
  };
  const missBand = (base, id) =>
    `<Shape x="180" y="${base - 16}" opacity="0" name="missBand" id="${id}"><Rectangle originX="0.5" originY="0.5" width="${W + 28}" height="44" cornerRadiusTL="10" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.coralTint}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.coral}" name="Color"/></Stroke></Shape>`;

  const lcmGroup = `
  <Node x="0" y="0" opacity="0" name="lcmView" id="1:11">
    <Node x="${X0 + W}" y="0" name="meet">${bind("meet", 13, toX)}
      <Shape x="0" y="88" opacity="0.5" name="meetLine" id="1:27"><Rectangle originX="0.5" originY="0.5" width="3.5" height="124" cornerRadiusTL="1.75" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.emerald}" name="Color"/></Fill></Shape>
    </Node>
    ${track("a", "stepA", TRACK_A, C.teal, "1:40")}
    ${track("b", "stepB", TRACK_B, C.amber, "1:41")}
    ${missBand(TRACK_A, "1:20")}
    ${missBand(TRACK_B, "1:28")}
    <Node x="${X0 + W}" y="0" name="meetGlowAt">${bind("meet", 13, toX)}<Shape x="0" y="88" opacity="0" name="meetGlow" id="1:22"><Rectangle originX="0.5" originY="0.5" width="16" height="130" cornerRadiusTL="8" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.emeraldTint}" name="Color"/></Fill></Shape></Node>
  </Node>`;

  // ---- GCF: two bars cut into equal common blocks -----------------------------------------------------------
  const bar = (key, len, y, clipId, frameId, glowId, missId, haloId) => {
    const blocks = [];
    for (let j = 0; j < BLOCKS; j++) {
      blocks.push(
        `<Node x="0" y="0" name="${key}Block${j * 2}">${j ? bind("blockFrac", 13, blockX[j]) : ""}<Shape x="0" y="0" name="cell"><Rectangle originX="0" originY="0.5" width="16" height="${BAR_H}" name="Path">${bind("blockFrac", 20, toWidth)}</Rectangle><Fill name="Fill"><SolidColor colorValue="${C.tealLight}" name="Color"/></Fill></Shape></Node>`,
      );
    }
    const sized = (extra = "") =>
      `<Rectangle originX="0" originY="0.5" width="200" height="${BAR_H}" cornerRadiusTL="3" name="Path">${bind(len, 20, toWidth)}${extra}</Rectangle>`;
    return `
    <Node x="${X0}" y="${y}" name="${key}Bar">
      <Shape x="0" y="0" name="firstBlockGlow" opacity="0" id="${glowId}"><Rectangle originX="0" originY="0.5" width="16" height="${BAR_H + 6}" cornerRadiusTL="4" name="Path">${bind("blockFrac", 20, toWidth)}</Rectangle><Stroke thickness="3.5" name="Stroke"><SolidColor colorValue="${C.emerald}" name="Color"/></Stroke></Shape>
      <Shape x="0" y="0" name="firstBlockFrame" id="${frameId}"><Rectangle originX="0" originY="0.5" width="16" height="${BAR_H + 6}" cornerRadiusTL="4" name="Path">${bind("blockFrac", 20, toWidth)}</Rectangle><Stroke thickness="3" name="Stroke"><SolidColor colorValue="${C.amber}" name="Color"/></Stroke></Shape>
      <Shape x="0" y="0" name="outline">${sized()}<Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.ink}" name="Color"/></Stroke></Shape>
      <Node x="0" y="0" name="cells"><ClippingShape sourceId="${clipId}" name="Clip"/>
        ${blocks.join("")}
        <Shape x="0" y="0" name="body"><Rectangle originX="0" originY="0.5" width="${W}" height="${BAR_H}" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.teal}" name="Color"/></Fill></Shape>
      </Node>
      <Shape x="0" y="0" name="clip" id="${clipId}">${sized()}</Shape>
      <Shape x="0" y="0" opacity="0" name="missHalo" id="${missId}"><Rectangle originX="0" originY="0.5" width="200" height="${BAR_H + 14}" cornerRadiusTL="8" name="Path">${bind(len, 20, toWidth)}</Rectangle><Fill name="Fill"><SolidColor colorValue="${C.coralTint}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.coral}" name="Color"/></Stroke></Shape>
      <Shape x="-6" y="0" opacity="0" name="firstBlockHalo" id="${haloId}"><Rectangle originX="0" originY="0.5" width="28" height="${BAR_H + 18}" cornerRadiusTL="8" name="Path">${bind("blockFrac", 20, toWidthPad)}</Rectangle><Fill name="Fill"><SolidColor colorValue="${C.emeraldTint}" name="Color"/></Fill><Stroke thickness="1.5" name="Stroke"><SolidColor colorValue="${C.emeraldLight}" name="Color"/></Stroke></Shape>
      <Shape x="0" y="0" name="track"><Rectangle originX="0" originY="0.5" width="${W}" height="${BAR_H}" cornerRadiusTL="3" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.card}" name="Color"/></Fill><Stroke thickness="1.5" name="Stroke"><SolidColor colorValue="${C.line}" name="Color"/></Stroke></Shape>
    </Node>`;
  };

  const gcfGroup = `
  <Node x="0" y="0" opacity="1" name="gcfView" id="1:10">
    ${bar("a", "lenA", BAR_A, "1:42", "1:25", "1:23", "1:21", "1:30")}
    ${bar("b", "lenB", BAR_B, "1:43", "1:26", "1:24", "1:29", "1:31")}
  </Node>`;

  // ---- animations: mode shows one view; status keys every highlight so no pose leaks ------------------------
  const modeAnims = modes
    .map(
      ([key, , , animId]) =>
        `<LinearAnimation loopValue="oneShot" duration="12" name="mode_${key}" id="${animId}">${keyHold("1:10", "opacity", key === "gcf" ? 1 : 0)}${keyHold("1:11", "opacity", key === "lcm" ? 1 : 0)}</LinearAnimation>`,
    )
    .join("\n  ");
  const statusAnims = statuses
    .map(([key, , , animId]) => {
      const miss = key === "miss" ? 1 : 0;
      const ok = key === "solved" ? 1 : 0;
      const frame = key === "idle" ? 0.55 : key === "solved" ? 0 : 1;
      const meet = key === "solved" ? 1 : key === "idle" ? 0.35 : 0.6;
      return (
        `<LinearAnimation loopValue="oneShot" duration="18" name="status_${key}" id="${animId}">` +
        ["1:20", "1:28", "1:21", "1:29"].map((id) => keyHold(id, "opacity", miss * 0.85)).join("") +
        ["1:22", "1:23", "1:24", "1:30", "1:31"].map((id) => keyHold(id, "opacity", ok)).join("") +
        ["1:25", "1:26"].map((id) => keyHold(id, "opacity", frame)).join("") +
        keyHold("1:27", "opacity", meet) +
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

  const num = (name, id, v) => ({
    decl: `<ViewModelPropertyNumber name="${name}" id="${id}"/>`,
    inst: `<ViewModelInstanceNumber propertyValue="${v}" viewModelPropertyId="${id}"/>`,
  });
  // Defaults = lesson 6-12's worked example in lcm terms (4 and 6 meet at 12) and 6-7's GCF picture scaled (12 and 18 share blocks of 6).
  const nums = [
    num("stepA", P.stepA, 4 / 12),
    num("stepB", P.stepB, 6 / 12),
    num("meet", P.meet, 1),
    num("lenA", P.lenA, 12 / 36),
    num("lenB", P.lenB, 18 / 36),
    num("blockFrac", P.blockFrac, 6 / 36),
  ];

  const rml = `<Rive version="1" kind="fragment">
<!-- EduWonderLab FactorMultiple: GCF = equal common blocks that build both bars; LCM = where two skip-count tracks first land together.
     Every value comes from the lab model (math.mjs factors); nothing here computes or prints a number. -->
<Artboard defaultStateMachineId="5:1" viewModelId="${VM}" viewModelInstanceId="2:9" styleId="0:5" width="360" height="170" name="FactorMultiple" id="0:1">
  <LayoutComponentStyle name="FactorMultiple Style" id="0:5"/>
  ${lcmGroup}
  ${gcfGroup}
  <Shape x="180" y="85" name="card"><Rectangle originX="0.5" originY="0.5" width="354" height="164" cornerRadiusTL="14" name="Path"/><Fill name="Fill"><SolidColor colorValue="${C.paper}" name="Color"/></Fill><Stroke thickness="2" name="Stroke"><SolidColor colorValue="${C.line}" name="Color"/></Stroke></Shape>
  <StateMachine name="FactorMultiple" id="5:1">${layer("Mode", "5:2", "mode", modes, "5:20")}${layer("Status", "5:3", "status", statuses, "5:30")}
  </StateMachine>
  ${modeAnims}
  ${statusAnims}
</Artboard>
${glide}
${conv.join("\n")}
<DataEnumCustom name="FactorMode" id="2:40">
  ${modes.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<DataEnumCustom name="FactorStatus" id="2:41">
  ${statuses.map(([k, v, id]) => `<DataEnumValue key="${k}" value="${v}" id="${id}"/>`).join("\n  ")}
</DataEnumCustom>
<ViewModel defaultInstanceId="2:9" name="FactorMultiple" id="${VM}">
  <ViewModelPropertyEnumCustom enumId="2:40" name="mode" id="${P.mode}"/>
  ${nums.map((n) => n.decl).join("\n  ")}
  <ViewModelPropertyEnumCustom enumId="2:41" name="status" id="${P.status}"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    <ViewModelInstanceEnum propertyValue="2:50" viewModelPropertyId="${P.mode}"/>
    ${nums.map((n) => n.inst).join("\n    ")}
    <ViewModelInstanceEnum propertyValue="2:60" viewModelPropertyId="${P.status}"/>
  </ViewModelInstance>
</ViewModel>
</Rive>`;

  const frac = (source) => ({ type: "number", range: [0, 1], source });
  return {
    artboard: "FactorMultiple",
    rml,
    contract: {
      id: "factor-multiple",
      artboard: "FactorMultiple",
      stateMachine: "FactorMultiple",
      purpose:
        "GCF as the largest equal block that builds both numbers (and regroups a + b = GCF(a/GCF + b/GCF)); LCM as the first place two skip-count tracks land together",
      fallback:
        "Authoritative lab SVG (factor lists / bars) and the equation readout from math.mjs evaluate()",
      usedBy: ["assets/rive/rive-math-engine.js", "curriculum/learning-labs/shared/model.mjs"],
      topics: ["factors"],
      standards: ["6.AT.7"],
      viewModel: {
        name: "FactorMultiple",
        properties: {
          mode: {
            type: "enum",
            values: modes.map((m) => m[0]),
            source: "lab model mode: gcf and regroup -> gcf, lcm -> lcm",
          },
          stepA: frac(
            "lcm mode: a / lcmShown, lcmShown = min(lcm, 180); mark i drawn at i*stepA while i*stepA <= 1 (up to 18)",
          ),
          stepB: frac(
            "lcm mode: b / lcmShown; mark i drawn at i*stepB while i*stepB <= 1 (up to 18)",
          ),
          meet: frac("lcm mode: lcm / lcmShown (1 unless capped); the meeting line"),
          lenA: frac("gcf mode: a / 36"),
          lenB: frac("gcf mode: b / 36"),
          blockFrac: frac(
            "gcf mode: gcf / 36; bars are cut into blocks of this size (alternate shades, cells clipped to each bar)",
          ),
          status: {
            type: "enum",
            values: statuses.map((s) => s[0]),
            source:
              "lab check state; miss = factors confused with multiples (coral on the jumps in lcm, on the blocks in gcf); solved = emerald glow on the meet line / the common block",
          },
        },
      },
    },
  };
}
