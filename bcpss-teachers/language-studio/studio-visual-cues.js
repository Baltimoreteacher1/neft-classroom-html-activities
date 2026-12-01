// Publisher-quality visual debriefs for concepts that benefit from a model.
// Native SVG keeps the scenes crisp, light, offline-safe, and screen-reader describable.
const NS = "http://www.w3.org/2000/svg";

const COLORS = { ink: "#1e3a5f", teal: "#0f766e", gold: "#d97706", pale: "#e8eef6", mint: "#d9f0ec" };
const MODELS = new Map([
  ["net", ["A net unfolds into the faces of a solid.", "net"]],
  ["surface area", ["Surface area adds the area of every outside face.", "net"]],
  ["cube", ["A cube has six equal square faces.", "solid"]],
  ["rectangular prism", ["A rectangular prism is built from six rectangular faces.", "solid"]],
  ["volume", ["Volume counts the unit cubes that fill a solid.", "volume"]],
  ["cubic unit", ["A cubic unit is one unit cube of space.", "volume"]],
  ["face", ["A face is one flat surface of a solid.", "solid"]],
  ["edge", ["An edge is where two faces meet.", "solid"]],
  ["polygon", ["A polygon is a closed, flat shape with straight sides.", "polygon"]],
  ["decompose", ["Decomposing breaks one shape into smaller shapes.", "decompose"]],
  ["area", ["Area measures the space covered by a flat shape.", "polygon"]],
]);

function svgEl(name, attrs = {}, ...children) {
  const el = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
  for (const child of children) if (child) el.append(child);
  return el;
}

function rect(x, y, w, h, fill, extra = {}) {
  return svgEl("rect", { x, y, width: w, height: h, rx: 5, fill, stroke: COLORS.ink, "stroke-width": 2, ...extra });
}

function caption(text) {
  const p = document.createElement("p");
  p.className = "sg-visual__caption";
  p.textContent = text;
  return p;
}

function netScene() {
  const svg = svgEl("svg", {
    viewBox: "0 0 300 190",
    role: "img",
    "aria-label": "Six equal squares laid out as a net, beside the solid cube they fold into.",
  });
  const flat = svgEl("g", { class: "sg-visual__net", "aria-hidden": "true" });
  // A familiar cross net: four side faces, with the top and bottom attached.
  [[110, 16], [58, 68], [110, 68], [162, 68], [214, 68], [110, 120]].forEach(([x, y], i) =>
    flat.append(rect(x, y, 52, 52, i % 2 ? COLORS.mint : COLORS.pale)),
  );
  const solid = svgEl("g", { class: "sg-visual__solid", "aria-hidden": "true", hidden: "hidden" });
  solid.append(
    svgEl("polygon", {
      points: "150,34 220,70 150,106 80,70",
      fill: COLORS.pale,
      stroke: COLORS.ink,
      "stroke-width": 3,
    }),
    svgEl("polygon", {
      points: "80,70 150,106 150,174 80,138",
      fill: COLORS.mint,
      stroke: COLORS.ink,
      "stroke-width": 3,
    }),
    svgEl("polygon", {
      points: "150,106 220,70 220,138 150,174",
      fill: "#f8e9c7",
      stroke: COLORS.ink,
      "stroke-width": 3,
    }),
  );
  svg.append(flat, solid);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "st-btn st-btn--sm sg-visual__toggle";
  button.textContent = "Fold the net into a solid";
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", () => {
    const folded = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(folded));
    button.textContent = folded ? "Show the flat net" : "Fold the net into a solid";
    flat.toggleAttribute("hidden", folded);
    solid.toggleAttribute("hidden", !folded);
    svg.setAttribute(
      "aria-label",
      folded
        ? "The six square faces are folded into a solid cube."
        : "Six equal squares laid out as a net, beside the solid cube they fold into.",
    );
  });
  const figure = document.createElement("figure");
  figure.className = "sg-visual sg-visual--net";
  figure.append(svg, caption("Six flat squares become the six faces of a cube."), button);
  return figure;
}

function modelSvg(kind) {
  const svg = svgEl("svg", { viewBox: "0 0 300 180", role: "img" });
  if (kind === "volume" || kind === "solid") {
    svg.setAttribute(
      "aria-label",
      kind === "volume"
        ? "An isometric rectangular prism filled with unit cubes."
        : "An isometric cube with three visible square faces and marked edges.",
    );
    const fills = kind === "volume" ? [COLORS.mint, COLORS.pale, "#f8e9c7"] : [COLORS.pale, COLORS.mint, "#f8e9c7"];
    svg.append(
      svgEl("polygon", {
        points: "150,18 236,62 150,106 64,62",
        fill: fills[0],
        stroke: COLORS.ink,
        "stroke-width": 3,
      }),
      svgEl("polygon", {
        points: "64,62 150,106 150,164 64,120",
        fill: fills[1],
        stroke: COLORS.ink,
        "stroke-width": 3,
      }),
      svgEl("polygon", {
        points: "150,106 236,62 236,120 150,164",
        fill: fills[2],
        stroke: COLORS.ink,
        "stroke-width": 3,
      }),
    );
    if (kind === "volume") {
      [93, 122, 179, 208].forEach((x) => {
        const y = x < 150 ? 77 - (x - 93) * 0.5 : 77 + (x - 179) * 0.5;
        svg.append(
          svgEl("path", {
            d: `M${x} ${y}v38`,
            stroke: COLORS.teal,
            "stroke-width": 2,
            opacity: 0.8,
          }),
        );
      });
      svg.append(
        svgEl("path", {
          d: "M65 91l85 44 85-44M65 106l85 44 85-44",
          fill: "none",
          stroke: COLORS.teal,
          "stroke-width": 2,
          opacity: 0.75,
        }),
      );
    } else {
      svg.append(
        svgEl("path", {
          d: "M150 18v88M64 62l86 44 86-44",
          fill: "none",
          stroke: COLORS.gold,
          "stroke-width": 3,
          "stroke-dasharray": "6 5",
        }),
      );
    }
  } else {
    svg.setAttribute(
      "aria-label",
      kind === "decompose"
        ? "A concave L-shaped polygon split into two rectangles."
        : "A flat polygon with straight sides and a shaded interior.",
    );
    if (kind === "decompose") {
      svg.append(
        svgEl("polygon", {
          points: "55,28 245,28 245,82 162,82 162,152 55,152",
          fill: COLORS.pale,
          stroke: COLORS.ink,
          "stroke-width": 3,
        }),
        svgEl("path", {
          d: "M162 28v124M55 82h190",
          fill: "none",
          stroke: COLORS.gold,
          "stroke-width": 3,
          "stroke-dasharray": "7 5",
        }),
      );
    } else {
      svg.append(
        svgEl("polygon", {
          points: "150,22 242,74 210,154 90,154 58,74",
          fill: COLORS.mint,
          stroke: COLORS.ink,
          "stroke-width": 3,
        }),
        svgEl("path", {
          d: "M150 22v132M58 74h184",
          fill: "none",
          stroke: COLORS.teal,
          "stroke-width": 2,
          opacity: 0.65,
        }),
      );
    }
  }
  return svg;
}

function simpleScene(kind, text) {
  const figure = document.createElement("figure");
  figure.className = `sg-visual sg-visual--${kind}`;
  figure.append(modelSvg(kind), caption(text));
  return figure;
}

/** Return a visual only when an authored vocabulary term has a safe, accurate model. */
export function visualCue(term) {
  const key = String(term || "").trim().toLocaleLowerCase();
  const model = MODELS.get(key);
  if (!model) return null;
  if (model[1] === "net") return netScene();
  return simpleScene(model[1], model[0]);
}

/** Neutral 2D/3D reference for authored sorts that explicitly teach flat versus solid shapes. */
export function dimensionReference(dimension) {
  if (dimension === "2D") return simpleScene("polygon", "2D: a flat shape has length and width.");
  if (dimension === "3D") return netScene();
  return null;
}
