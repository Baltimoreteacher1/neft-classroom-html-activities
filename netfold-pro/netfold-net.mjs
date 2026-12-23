// The flat net students work on: the same polygons the 3D lab folds, drawn to fit the card, with unit
// squares, fold lines, dimension labels and faces that can be selected by pointer or keyboard.
import { centroid, unitGrid } from "./netfold-geometry.mjs";
import { faceLabel, faceSentence, markText } from "./netfold-text.mjs";

const SVG = "http://www.w3.org/2000/svg";
const VIEW = 400;
const PAD = 34;

function element(name, attributes = {}, text = null) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== null) node.textContent = text;
  return node;
}

export function createNet(svg, { onHover, onLeave, onToggle }) {
  const faceAt = (event) => event.target.closest?.("[data-face]")?.dataset.face || null;

  svg.addEventListener("pointerover", (event) => {
    const id = faceAt(event);
    if (id) onHover(id);
  });
  svg.addEventListener("pointerout", (event) => {
    if (faceAt(event) && !event.relatedTarget?.closest?.("[data-face]")) onLeave();
  });
  svg.addEventListener("click", (event) => {
    const id = faceAt(event);
    if (id) onToggle(id);
  });
  svg.addEventListener("keydown", (event) => {
    const id = faceAt(event);
    if (!id || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    onToggle(id);
  });
  svg.addEventListener("focusin", (event) => faceAt(event) && onHover(faceAt(event)));
  svg.addEventListener("focusout", () => onLeave());

  function render(solid, lang) {
    const points = solid.faces.flatMap((face) => face.polygon);
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const [left, right, low, high] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const scale = (VIEW - PAD * 2) / Math.max(right - left, high - low);
    const at = ([x, y]) => [VIEW / 2 + (x - (left + right) / 2) * scale, VIEW / 2 - (y - (low + high) / 2) * scale];
    const path = (polygon) => polygon.map((p) => at(p).join(",")).join(" ");
    const line = (a, b, attributes) => {
      const [x1, y1] = at(a);
      const [x2, y2] = at(b);
      return element("line", { x1, y1, x2, y2, ...attributes });
    };

    const faces = solid.faces.map((face) => {
      const group = element("g", {
        class: `net-face net-${face.group}`,
        "data-face": face.id,
        tabindex: "0",
        role: "button",
        "aria-pressed": "false",
        "aria-label": faceSentence(solid.shape, face, lang),
      });
      group.append(element("polygon", { points: path(face.polygon) }));
      for (const [a, b] of unitGrid(face)) group.append(line(a, b, { class: "net-unit" }));
      const [x, y] = at(centroid(face.polygon));
      const size = face.polygon.map(at);
      // The name shrinks to fit its face; a sliver keeps only its screen-reader name.
      const [wide, tall] = [0, 1].map((axis) => Math.max(...size.map((p) => p[axis])) - Math.min(...size.map((p) => p[axis])));
      const name = faceLabel(face.id, lang);
      const font = Math.min(15, tall * 0.4, (wide - 6) / (name.length * 0.6));
      if (font >= 8) group.append(element("text", { x, y, class: "net-name", "font-size": font }, name));
      return group;
    });

    const folds = solid.faces
      .filter((face) => face.parent)
      .map((face) => line(face.polygon[face.hinge], face.polygon[(face.hinge + 1) % face.polygon.length], { class: "net-fold-line" }));

    const marks = solid.marks.map((mark) => {
      const face = solid.faces.find((item) => item.id === mark.face);
      const group = element("g", { class: "net-mark", "aria-hidden": "true" });
      group.append(line(mark.a, mark.b, { class: mark.dashed ? "net-measure dashed" : "net-measure" }));
      const a = at(mark.a);
      const b = at(mark.b);
      const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let normal = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
      // Put the label on the outer side of the face; a dashed altitude gets it just above the line.
      const center = at(centroid(face.polygon));
      if ((middle[0] - center[0]) * normal[0] + (middle[1] - center[1]) * normal[1] < 0) normal = [-normal[0], -normal[1]];
      if (mark.dashed) normal = [0, -1];
      const reach = Math.abs(normal[0]) > 0.6 ? 22 : 13;
      group.append(
        element("text", { x: middle[0] + normal[0] * reach, y: middle[1] + normal[1] * reach, class: "net-dim" }, markText(mark)),
      );
      return group;
    });

    svg.setAttribute("viewBox", `0 0 ${VIEW} ${VIEW}`);
    svg.replaceChildren(...faces, ...folds, ...marks);
  }

  function select(active, partners, pinned) {
    for (const node of svg.querySelectorAll("[data-face]")) {
      const id = node.dataset.face;
      node.classList.toggle("active", id === active);
      node.classList.toggle("partner", id !== active && partners.includes(id));
      node.setAttribute("aria-pressed", String(id === pinned));
    }
  }

  return { render, select };
}
