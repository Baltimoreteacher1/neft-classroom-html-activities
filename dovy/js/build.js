// Brick builder: choose a color, tap squares to copy a blueprint (or build freely when there is none).
import { button, el } from "./dom.js";
import { buildErrors } from "./logic.js";
import { play } from "./sound.js";

export const COLORS = {
  R: ["#d8323c", "red", "●"], B: ["#2f66e8", "blue", "■"], Y: ["#ffc531", "yellow", "▲"],
  G: ["#2fb56b", "green", "◆"], W: ["#ffffff", "white", "○"], N: ["#a56a3a", "brown", "✚"],
};

function paint(node, key, where) {
  const [hex, name, mark] = COLORS[key] || ["", "empty", ""];
  node.style.setProperty("--brick", hex || "transparent");
  node.classList.toggle("filled", Boolean(hex));
  node.textContent = mark;
  node.setAttribute("aria-label", `${where}: ${name}`);
}

export function build(spec, host, done) {
  const rows = spec.blueprint?.length || spec.rows;
  const cols = spec.blueprint?.[0].length || spec.cols;
  const palette = spec.blueprint ? [...new Set(spec.blueprint.join("").replace(/\./g, ""))] : Object.keys(COLORS);
  const cells = Array.from({ length: rows * cols }, (_, i) => spec.start?.[i] || ".");
  let brush = palette[0];
  const where = (i) => `Row ${Math.floor(i / cols) + 1}, column ${(i % cols) + 1}`;

  if (spec.blueprint) {
    const plan = el("div", { class: "grid plan", style: `--cols:${cols}` }, spec.blueprint.join("").split("").map((c, i) => {
      const n = el("span", { role: "img" });
      if (spec.mirror && i % cols >= cols / 2) {
        n.textContent = "?";
        n.setAttribute("aria-label", `${where(i)}: hidden. Mirror the left side.`);
      } else paint(n, c, where(i));
      return n;
    }));
    host.append(el("h3", {}, "Blueprint"), plan, el("h3", {}, "Your build"));
  }

  const squares = cells.map((c, i) => {
    const b = button("", () => {
      cells[i] = cells[i] === brush ? "." : brush;
      paint(b, cells[i], where(i));
      b.classList.remove("check-me");
      play([[cells[i] === "." ? 300 : 620, 0.08]]);
      spec.onchange?.(cells);
    });
    paint(b, c, where(i));
    return b;
  });
  const swatches = palette.map((key) => {
    const b = button(`${COLORS[key][2]} ${COLORS[key][1]}`, () => {
      brush = key;
      swatches.forEach((s, j) => s.setAttribute("aria-pressed", palette[j] === brush));
    }, { class: "swatch", "aria-pressed": key === brush, style: `--brick:${COLORS[key][0]}` });
    return b;
  });
  host.append(el("div", { class: "palette", role: "group", "aria-label": "Brick color" }, swatches),
    el("div", { class: "grid", style: `--cols:${cols}` }, squares));
  if (!spec.blueprint) return undefined;

  const say = el("p", { class: "feedback", role: "status" });
  host.append(say, el("div", { class: "actions" }, button("Check my build", () => {
    const wrong = buildErrors(spec, cells);
    squares.forEach((b, i) => b.classList.toggle("check-me", wrong.includes(i)));
    if (!wrong.length) return done();
    say.textContent = `${wrong.length} ${wrong.length === 1 ? "square is" : "squares are"} different from the blueprint. Look for the striped squares.`;
  }, { class: "primary" })));
  return () => {
    spec.blueprint.join("").split("").forEach((c, i) => {
      cells[i] = c;
      paint(squares[i], c, where(i));
      squares[i].classList.remove("check-me");
    });
    done();
  };
}
