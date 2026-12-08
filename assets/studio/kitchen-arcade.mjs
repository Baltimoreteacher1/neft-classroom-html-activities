import { mountRiveAsset } from "../rive/rive-stage.js";

const panel = document.querySelector(".kitchen-arcade");
const host = panel.querySelector("[data-ka-game]");
const bi = (en, es) => `<span class="t-en">${en}</span><span class="t-es" lang="es">${es}</span>`;
const stations = {
  sort: [bi("Pantry Sort", "Ordena la despensa"), "🧺", bi("Group like terms", "Agrupa términos semejantes")],
  trays: [bi("Tray Builder", "Arma las bandejas"), "🍪", bi("Distribute to both terms", "Distribuye a ambos términos")],
  test: [bi("Taste Test", "Prueba la receta"), "🥄", bi("Find a counterexample", "Encuentra un contraejemplo")],
};
const orderCount = 3;
const values = [0, 1, 2, 3];
const pick = (items) => items[Math.floor(Math.random() * items.length)];
const roll = () => 2 + Math.floor(Math.random() * 7);

function shuffle(items) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeOrder(station) {
  const a = roll();
  const b = roll();
  const c = roll();
  const d = roll();
  if (station === "sort") {
    const terms = shuffle([
      { coef: a, kind: "x" }, { coef: b, kind: "x" },
      { coef: c, kind: "y" }, { coef: d, kind: "" }, { coef: 3, kind: "" },
    ]).map((term, id) => ({ ...term, id, text: `${term.coef}${term.kind}` }));
    return { terms, placed: new Set(), selected: null, expr: terms.map((term) => term.text).join(" + "),
      result: `${a + b}x + ${c}y + ${d + 3}` };
  }
  if (station === "trays") {
    return {
      expr: `${a}(${b}x + ${c})`, groups: a, inside: [b, c], totals: [a * b, a * c], step: 0,
      choices: [shuffle([a * b, b, a * b + a]), shuffle([a * c, c, a * c + a])],
    };
  }
  const matchAt = pick(values);
  return {
    first: `${a}(x + ${b})`, second: `${a + 1}x + ${a * b - matchAt}`,
    totalsAt: (x) => [a * (x + b), (a + 1) * x + a * b - matchAt],
    samples: new Map(),
  };
}

host.innerHTML = `
  <div class="ka-stations">
    ${Object.entries(stations).map(([id, [name, icon, desc]]) =>
      `<button type="button" data-station="${id}" aria-pressed="false"><span aria-hidden="true">${icon}</span><strong>${name}</strong><small>${desc}</small></button>`,
    ).join("")}
  </div>
  <div class="ka-work" hidden>
    <p class="ka-count"></p>
    <div class="ka-round"></div>
    <p class="ka-feedback" role="status" aria-atomic="true"></p>
    <button type="button" class="ka-next" data-action="next" hidden></button>
  </div>`;

const work = host.querySelector(".ka-work");
const round = host.querySelector(".ka-round");
const count = host.querySelector(".ka-count");
const feedback = host.querySelector(".ka-feedback");
const next = host.querySelector(".ka-next");
const oven = panel.querySelector("[data-ka-oven]");
let rive;
let station;
let order;
let orders = 0;
let solved = false;

function action(type, value, label, extra = "") {
  return `<button type="button" data-action="${type}" data-value="${value}" ${extra}>${label}</button>`;
}

function render() {
  count.innerHTML = bi(`Orders filled: ${orders} / ${orderCount}`, `Pedidos completados: ${orders} / ${orderCount}`);
  next.hidden = !solved;
  next.innerHTML = orders === orderCount ? bi("Play again", "Juega otra vez") : bi("Next order →", "Siguiente pedido →");
  if (station === "sort") {
    const bins = [{ kind: "x", label: bi("x terms", "Términos con x") },
      { kind: "y", label: bi("y terms", "Términos con y") }, { kind: "", label: bi("Constants", "Constantes") }];
    round.innerHTML = `
      <h3 tabindex="-1">${bi("Put away the ingredients", "Guarda los ingredientes")}</h3>
      <p class="ka-expression">${order.expr}</p>
      <p>${bi("Pick a term, then pick its bin.", "Elige un término y luego su recipiente.")}</p>
      <div class="ka-controls">${order.terms.filter((t) => !order.placed.has(t.id)).map((t) =>
        action("pick", t.id, t.text, `aria-pressed="${order.selected === t.id}"`),
      ).join("")}</div>
      <div class="ka-bins">${bins.map(({ kind, label }) => {
        const contents = order.terms.filter((t) => t.kind === kind && order.placed.has(t.id)).map((t) => t.text);
        return action("bin", kind, `<strong>${label}</strong><span>${contents.join(" + ") || "—"}</span>`, solved ? "disabled" : "");
      }).join("")}</div>`;
  } else if (station === "trays") {
    const step = order.step;
    const tray = `<span>${order.inside[0]}x + ${order.inside[1]}</span>`;
    round.innerHTML = `
      <h3 tabindex="-1">${bi("Pack identical trays", "Prepara bandejas iguales")}</h3>
      <p class="ka-expression">${order.expr}</p>
      <div class="ka-trays" aria-hidden="true">${tray.repeat(order.groups)}</div>
      <p>${step === 0 ? bi("How many x tiles are there across all trays?", "¿Cuántas fichas de x hay entre todas las bandejas?")
        : bi("How many units are there across all trays?", "¿Cuántas unidades hay entre todas las bandejas?")}</p>
      <div class="ka-controls">${solved ? "" : order.choices[step].map((n) =>
        action("total", n, `${n}${step === 0 ? "x" : ""}`),
      ).join("")}</div>
      <p class="ka-expression">${step === 0 ? "□" : `${order.totals[0]}x`} + ${solved ? order.totals[1] : "□"}</p>`;
  } else {
    round.innerHTML = `
      <h3 tabindex="-1">${bi("Find where the recipes differ", "Encuentra dónde difieren las recetas")}</h3>
      <p class="ka-expression">${order.first} &nbsp; ? &nbsp; ${order.second}</p>
      <p>${bi("Taste a value of x. Then serve one that gives different totals.", "Prueba un valor de x. Luego sirve uno que dé totales distintos.")}</p>
      <div class="ka-controls">${values.map((x) => action("sample", x, `x = ${x}`, solved ? "disabled" : "")).join("")}</div>
      ${[...order.samples].map(([x, [left, right]]) =>
        `<div class="ka-sample"><span>x = ${x} → <strong>${left} ${left === right ? "=" : "≠"} ${right}</strong></span>
          ${action("serve", x, bi("Serve", "Sirve"), solved ? "disabled" : "")}</div>`,
      ).join("")}`;
  }
}

function startOrder() {
  order = makeOrder(station);
  solved = false;
  feedback.textContent = "";
  render();
  round.querySelector("h3").focus();
}

function accept(explanation) {
  solved = true;
  orders++;
  rive?.set("orders", orders);
  rive?.fire("bake");
  render();
  feedback.innerHTML = orders === orderCount
    ? `${bi("All orders served!", "¡Serviste todos los pedidos!")} ${explanation}`
    : explanation;
  next.focus();
}

host.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.station) {
    station = button.dataset.station;
    orders = 0;
    rive ??= mountRiveAsset(oven, "kitchen-oven", { fallback: oven.querySelector("img"), values: { orders } });
    rive.set("orders", orders);
    host.querySelectorAll("[data-station]").forEach((choice) => choice.setAttribute("aria-pressed", String(choice === button)));
    work.hidden = false;
    startOrder();
    return;
  }
  const { action: type, value } = button.dataset;
  if (type === "next") {
    if (orders === orderCount) {
      orders = 0;
      rive.set("orders", orders);
    }
    startOrder();
  } else if (type === "pick") {
    order.selected = Number(value);
    render();
    feedback.innerHTML = bi("Now pick a bin.", "Ahora elige un recipiente.");
    round.querySelector('[data-action="bin"]').focus();
  } else if (type === "bin") {
    const term = order.terms.find((item) => item.id === order.selected);
    if (!term) {
      feedback.innerHTML = bi("Pick a term first.", "Primero elige un término.");
    } else if (term.kind !== value) {
      feedback.innerHTML = bi("Look at the variable part. Which bin matches?", "Mira la parte con variable. ¿Qué recipiente corresponde?");
    } else {
      order.placed.add(term.id);
      order.selected = null;
      if (order.placed.size === order.terms.length) {
        accept(`${order.expr} = ${order.result}`);
      } else {
        render();
        feedback.innerHTML = bi("In the right bin. Pick another term.", "Está en el recipiente correcto. Elige otro término.");
        round.querySelector('[data-action="pick"]').focus();
      }
    }
  } else if (type === "total") {
    if (Number(value) !== order.totals[order.step]) {
      feedback.innerHTML = bi("Multiply the amount in one tray by the number of trays.", "Multiplica la cantidad de una bandeja por el número de bandejas.");
    } else if (order.step === 0) {
      order.step = 1;
      render();
      feedback.innerHTML = bi("The x tiles are packed. Count the units next.", "Ya contaste las fichas de x. Ahora cuenta las unidades.");
      round.querySelector("h3").focus();
    } else {
      accept(`${order.expr} = ${order.totals[0]}x + ${order.totals[1]}`);
    }
  } else if (type === "sample") {
    order.samples.set(Number(value), order.totalsAt(Number(value)));
    render();
    const [left, right] = order.samples.get(Number(value));
    feedback.innerHTML = bi(`At x = ${value}, the totals are ${left} and ${right}.`, `Con x = ${value}, los totales son ${left} y ${right}.`);
    round.querySelector(`[data-action="serve"][data-value="${value}"]`).focus();
  } else if (type === "serve") {
    const [left, right] = order.samples.get(Number(value));
    if (left === right) {
      feedback.innerHTML = bi("These totals match. One match cannot prove equivalence. Try another value.", "Estos totales coinciden. Una coincidencia no prueba que sean equivalentes. Prueba otro valor.");
    } else {
      accept(bi(`At x = ${value}, ${left} ≠ ${right}. One counterexample proves the recipes differ.`,
        `Con x = ${value}, ${left} ≠ ${right}. Un contraejemplo demuestra que las recetas difieren.`));
    }
  }
});
