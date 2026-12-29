// Interactive visual models. Every control is a real button or slider (keyboard and touch), and every picture has
// a text readout that says the same thing, so nothing depends on seeing colour or shape.
import { T, pick } from "./core.js";

const el = (html) => {
  const box = document.createElement("div");
  box.innerHTML = html.trim();
  return box.firstElementChild;
};
const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const MODEL_NAME = {
  tenframe: T("Ten-frames", "Marcos de diez"),
  takeaway: T("Take-away counters", "Fichas para quitar"),
  blocks: T("Place-value blocks", "Bloques de valor posicional"),
  numberline: T("Number line", "Recta numérica"),
  array: T("Array you can split", "Arreglo que puedes separar"),
  groups: T("Equal groups", "Grupos iguales"),
  share: T("Fair sharing", "Repartir por igual"),
  area: T("Area model", "Modelo de área"),
  areaparts: T("Area model", "Modelo de área"),
  strips: T("Fraction strips", "Tiras de fracciones"),
};

// Starting pictures for the Learn tab.
export const DEFAULTS = {
  addition: { tenframe: { a: 8, b: 6 }, blocks: { a: 47, b: 35, op: "+" }, numberline: { start: -3, jumps: [8] } },
  subtraction: { takeaway: { a: 14, b: 8 }, blocks: { a: 62, b: 27, op: "−" }, numberline: { start: 52, jumps: [-30, -8] } },
  multiplication: { array: { rows: 7, cols: 8 }, groups: { groups: 4, size: 5 } },
  division: { share: { total: 12, groups: 3 }, array: { rows: 4, cols: 6 } },
};

function frames(total, classOf) {
  const count = Math.max(1, Math.ceil(total / 10));
  return Array.from({ length: count }, (_, f) => `<span class="ten">${Array.from({ length: 10 }, (_, i) => `<i class="${classOf(f * 10 + i)}"></i>`).join("")}</span>`).join("");
}

const BUILD = {
  tenframe(box, spec, t) {
    let { a, b } = spec;
    let moved = false;
    const draw = () => {
      const toTen = Math.min(10 - a, b);
      // Before moving: a fills its own frame and b sits in the next one. After: part of b fills the first frame.
      const cls = (i) => (i < a ? "c1" : moved ? (i < a + b ? "c2" : "") : i >= 10 && i < 10 + b ? "c2" : "");
      box.querySelector(".pic").innerHTML = `<div class="tens">${frames(moved ? a + b : 10 + b, cls)}</div>`;
      box.querySelector(".read").textContent = moved
        ? t(T(`${toTen} counters moved to fill the ten: ${a + toTen} + ${b - toTen} = ${a + b}.`, `${toTen} fichas pasaron para completar diez: ${a + toTen} + ${b - toTen} = ${a + b}.`))
        : t(T(`${a} solid counters and ${b} striped counters.`, `${a} fichas lisas y ${b} fichas rayadas.`));
      box.querySelector("[data-go]").textContent = moved ? t(T("Put them back", "Regresarlas")) : t(T("Fill the ten", "Completar diez"));
    };
    box.querySelector(".ctl").innerHTML = `<button type="button" class="btn btn-secondary" data-go></button>`;
    box.querySelector("[data-go]").onclick = () => ((moved = !moved), draw());
    draw();
  },
  takeaway(box, spec, t) {
    const { a, b } = spec;
    let gone = 0;
    const draw = () => {
      box.querySelector(".pic").innerHTML = `<div class="tens">${frames(a, (i) => (i < a ? (i >= a - gone ? "gone" : "c1") : ""))}</div>`;
      box.querySelector(".read").textContent = t(T(`Started with ${a}. Taken away: ${gone} of ${b}. Left: ${a - gone}.`, `Había ${a}. Quitadas: ${gone} de ${b}. Quedan: ${a - gone}.`));
      box.querySelector("[data-one]").disabled = gone >= b;
    };
    box.querySelector(".ctl").innerHTML = `<button type="button" class="btn btn-secondary" data-one>${esc(t(T("Take one away", "Quitar una")))}</button><button type="button" class="btn btn-quiet" data-reset>${esc(t(T("Start over", "Empezar de nuevo")))}</button>`;
    box.querySelector("[data-one]").onclick = () => ((gone += 1), draw());
    box.querySelector("[data-reset]").onclick = () => ((gone = 0), draw());
    draw();
  },
  blocks(box, spec, t) {
    const { a, b, op } = spec;
    const minus = op === "−";
    let tens;
    let ones;
    const reset = () => {
      tens = Math.floor(a / 10) + (minus ? 0 : Math.floor(b / 10));
      ones = (a % 10) + (minus ? 0 : b % 10);
    };
    let removed = false;
    const draw = () => {
      const canTrade = minus ? !removed && ones < b % 10 && tens > 0 : ones >= 10;
      const canRemove = minus && !removed && ones >= b % 10 && tens >= Math.floor(b / 10);
      box.querySelector(".pic").innerHTML = `<div class="blocks">${'<i class="rod"></i>'.repeat(tens)}<span class="units">${'<i class="unit"></i>'.repeat(ones)}</span></div>`;
      box.querySelector(".read").textContent =
        t(T(`${tens} tens and ${ones} ones = ${tens * 10 + ones}.`, `${tens} decenas y ${ones} unidades = ${tens * 10 + ones}.`)) +
        (minus && !removed ? " " + t(T(`Take away ${Math.floor(b / 10)} tens and ${b % 10} ones.`, `Quita ${Math.floor(b / 10)} decenas y ${b % 10} unidades.`)) : "");
      const trade = box.querySelector("[data-trade]");
      trade.disabled = !canTrade;
      trade.textContent = minus ? t(T("Trade 1 ten for 10 ones", "Cambiar 1 decena por 10 unidades")) : t(T("Trade 10 ones for 1 ten", "Cambiar 10 unidades por 1 decena"));
      const take = box.querySelector("[data-take]");
      if (take) take.disabled = !canRemove;
    };
    box.querySelector(".ctl").innerHTML = `<button type="button" class="btn btn-secondary" data-trade></button>${minus ? `<button type="button" class="btn btn-secondary" data-take>${esc(t(T("Take away", "Quitar")))}</button>` : ""}<button type="button" class="btn btn-quiet" data-reset>${esc(t(T("Start over", "Empezar de nuevo")))}</button>`;
    box.querySelector("[data-trade]").onclick = () => {
      if (minus) ((tens -= 1), (ones += 10));
      else ((tens += 1), (ones -= 10));
      draw();
    };
    if (minus)
      box.querySelector("[data-take]").onclick = () => {
        tens -= Math.floor(b / 10);
        ones -= b % 10;
        removed = true;
        draw();
      };
    box.querySelector("[data-reset]").onclick = () => ((removed = false), reset(), draw());
    reset();
    draw();
  },
  numberline(box, spec, t) {
    const { start, jumps } = spec;
    let shown = 0;
    const points = jumps.reduce((list, j) => [...list, list.at(-1) + j], [start]);
    const lo = Math.min(...points, start);
    const hi = Math.max(...points, start);
    const pad = (hi - lo) * 0.1 || 1;
    const x = (v) => 20 + (560 * (v - (lo - pad))) / (hi - lo + 2 * pad);
    const label = (v) => (v < 0 ? `−${Math.abs(v)}` : String(v));
    const draw = () => {
      let arcs = "";
      for (let i = 0; i < shown; i += 1) {
        const x1 = x(points[i]);
        const x2 = x(points[i + 1]);
        const height = clamp(Math.abs(x2 - x1) / 2, 16, 56);
        arcs += `<path d="M${x1} 90 Q${(x1 + x2) / 2} ${90 - height * 1.6} ${x2} 90" class="arc"/><text x="${(x1 + x2) / 2}" y="${82 - height}" class="jl">${jumps[i] < 0 ? "−" : "+"}${Math.abs(jumps[i])}</text>`;
      }
      const marks = points.slice(0, shown + 1).map((p, i) => `<circle cx="${x(p)}" cy="90" r="5" class="dot"/><text x="${x(p)}" y="${i % 2 ? 130 : 114}">${label(p)}</text>`).join("");
      box.querySelector(".pic").innerHTML = `<svg viewBox="0 0 600 140" aria-hidden="true"><line x1="6" y1="90" x2="594" y2="90" class="axis"/>${arcs}${marks}</svg>`;
      box.querySelector(".read").textContent = shown ? t(T(`Start at ${label(start)}. After ${shown} jump(s) you are at ${label(points[shown])}.`, `Empieza en ${label(start)}. Después de ${shown} salto(s) estás en ${label(points[shown])}.`)) : t(T(`Start at ${label(start)}.`, `Empieza en ${label(start)}.`));
      box.querySelector("[data-next]").disabled = shown >= jumps.length;
    };
    box.querySelector(".ctl").innerHTML = `<button type="button" class="btn btn-secondary" data-next>${esc(t(T("Next jump", "Siguiente salto")))}</button><button type="button" class="btn btn-quiet" data-reset>${esc(t(T("Start over", "Empezar de nuevo")))}</button>`;
    box.querySelector("[data-next]").onclick = () => ((shown += 1), draw());
    box.querySelector("[data-reset]").onclick = () => ((shown = 0), draw());
    draw();
  },
  array(box, spec, t) {
    // When the number in each row is the unknown (division), do not offer controls that print it.
    const { rows, cols, hideCols } = spec;
    let split = 0;
    const draw = () => {
      box.querySelector(".pic").innerHTML = `<div class="array" style="--cols:${cols}">${Array.from({ length: rows * cols }, (_, i) => `<i class="${split && i >= split * cols ? "c2" : "c1"}"></i>`).join("")}</div>`;
      box.querySelector(".read").textContent = hideCols
        ? t(T(`${rows} equal rows hold ${rows * cols} squares. How many are in one row?`, `${rows} filas iguales tienen ${rows * cols} cuadros. ¿Cuántos hay en una fila?`))
        : split
          ? t(T(`Split: ${split} rows of ${cols} and ${rows - split} rows of ${cols}. ${split} × ${cols} + ${rows - split} × ${cols}.`, `Separado: ${split} filas de ${cols} y ${rows - split} filas de ${cols}. ${split} × ${cols} + ${rows - split} × ${cols}.`))
          : t(T(`${rows} rows of ${cols}.`, `${rows} filas de ${cols}.`));
    };
    box.querySelector(".ctl").innerHTML = hideCols || rows < 2 ? "" : `<label class="slide">${esc(t(T("Split after row", "Separar después de la fila")))} <input type="range" min="0" max="${rows - 1}" value="0"></label>`;
    box.querySelector("input")?.addEventListener("input", (e) => ((split = Number(e.target.value)), draw()));
    draw();
  },
  groups(box, spec, t) {
    let { groups, size } = spec;
    const draw = () => {
      box.querySelector(".pic").innerHTML = `<div class="groups">${Array.from({ length: groups }, () => `<span class="group">${'<i class="c1"></i>'.repeat(size)}</span>`).join("")}</div>`;
      box.querySelector(".read").textContent = t(T(`${groups} groups of ${size}. Count by ${size}: ${Array.from({ length: groups }, (_, i) => (i + 1) * size).join(", ")}.`, `${groups} grupos de ${size}. Cuenta de ${size} en ${size}: ${Array.from({ length: groups }, (_, i) => (i + 1) * size).join(", ")}.`));
    };
    box.querySelector(".ctl").innerHTML = `<label class="slide">${esc(t(T("Groups", "Grupos")))} <input type="range" min="1" max="8" value="${groups}" data-g></label><label class="slide">${esc(t(T("In each group", "En cada grupo")))} <input type="range" min="1" max="10" value="${size}" data-s></label>`;
    box.querySelector("[data-g]").oninput = (e) => ((groups = Number(e.target.value)), draw());
    box.querySelector("[data-s]").oninput = (e) => ((size = Number(e.target.value)), draw());
    draw();
  },
  share(box, spec, t) {
    const { total, groups } = spec;
    let dealt = 0;
    const draw = () => {
      box.querySelector(".pic").innerHTML = `<div class="pile">${'<i class="c2"></i>'.repeat(total - dealt)}</div><div class="groups">${Array.from({ length: groups }, (_, g) => `<span class="group">${'<i class="c1"></i>'.repeat(Math.floor(dealt / groups) + (g < dealt % groups ? 1 : 0))}</span>`).join("")}</div>`;
      box.querySelector(".read").textContent = t(T(`${total - dealt} left to share among ${groups} groups. Rounds completed: ${Math.floor(dealt / groups)}.`, `Quedan ${total - dealt} para repartir en ${groups} grupos. Rondas completas: ${Math.floor(dealt / groups)}.`));
      box.querySelector("[data-deal]").disabled = total - dealt < groups;
    };
    box.querySelector(".ctl").innerHTML = `<button type="button" class="btn btn-secondary" data-deal>${esc(t(T("Give one to each group", "Dar uno a cada grupo")))}</button><button type="button" class="btn btn-quiet" data-reset>${esc(t(T("Start over", "Empezar de nuevo")))}</button>`;
    box.querySelector("[data-deal]").onclick = () => ((dealt += groups), draw());
    box.querySelector("[data-reset]").onclick = () => ((dealt = 0), draw());
    draw();
  },
  area(box, spec, t) {
    const { rows, cols, shadeRows, shadeCols } = spec;
    box.querySelector(".pic").innerHTML = `<div class="array" style="--cols:${cols}">${Array.from({ length: rows * cols }, (_, i) => `<i class="${i % cols < shadeCols && Math.floor(i / cols) < shadeRows ? "c2" : i % cols < shadeCols ? "c1" : ""}"></i>`).join("")}</div>`;
    box.querySelector(".read").textContent = t(T(`${shadeCols} of ${cols} columns are shaded. Take ${shadeRows} of ${rows} rows of that shading. The striped part is the product.`, `Están sombreadas ${shadeCols} de ${cols} columnas. Toma ${shadeRows} de ${rows} filas de esa parte. La parte rayada es el producto.`));
  },
  areaparts(box, spec, t) {
    const { a, b } = spec;
    const open = new Set();
    const draw = () => {
      box.querySelector(".pic").innerHTML = `<table class="areatable"><thead><tr><th scope="col">×</th>${a.map((x) => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${b.map((y, j) => `<tr><th scope="row">${y}</th>${a.map((x, i) => `<td><button type="button" data-cell="${i}-${j}" aria-label="${x} × ${y}">${open.has(`${i}-${j}`) ? x * y : "?"}</button></td>`).join("")}</tr>`).join("")}</tbody></table>`;
      box.querySelector(".read").textContent = t(T(`Open each box to see one partial product. Opened: ${open.size} of ${a.length * b.length}.`, `Abre cada casilla para ver un producto parcial. Abiertas: ${open.size} de ${a.length * b.length}.`));
      box.querySelectorAll("[data-cell]").forEach((btn) => {
        btn.onclick = () => {
          open.add(btn.dataset.cell);
          draw();
          box.querySelector(`[data-cell="${btn.dataset.cell}"]`).focus();
        };
      });
    };
    draw();
  },
  strips(box, spec, t) {
    const { parts } = spec;
    let times = 1;
    const draw = () => {
      box.querySelector(".pic").innerHTML = parts.map(([n, d]) => `<div class="strip-row"><b>${n * times}/${d * times}</b><span class="strip">${Array.from({ length: d * times }, (_, i) => `<i class="${i < n * times ? "c1" : ""}"></i>`).join("")}</span></div>`).join("");
      box.querySelector(".read").textContent = t(T(`${parts.map(([n, d]) => `${n * times}/${d * times}`).join(" and ")}. Cutting every part again changes the name, not the amount.`, `${parts.map(([n, d]) => `${n * times}/${d * times}`).join(" y ")}. Volver a cortar cada parte cambia el nombre, no la cantidad.`));
    };
    box.querySelector(".ctl").innerHTML = `<label class="slide">${esc(t(T("Cut each part into", "Cortar cada parte en")))} <input type="range" min="1" max="6" value="1"></label>`;
    box.querySelector("input").oninput = (e) => ((times = Number(e.target.value)), draw());
    draw();
  },
};

export function mountModel(host, type, spec, lang) {
  host.innerHTML = "";
  if (!BUILD[type] || !spec) return;
  const t = (text) => pick(text, lang);
  const box = el(`<figure class="model" data-model="${type}"><figcaption>${esc(t(MODEL_NAME[type]))}</figcaption><div class="pic"></div><p class="read" role="status"></p><div class="ctl"></div></figure>`);
  host.append(box);
  BUILD[type](box, spec, t);
}
