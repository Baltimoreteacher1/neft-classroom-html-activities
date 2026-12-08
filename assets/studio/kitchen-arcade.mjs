import { mountRiveAsset } from "../rive/rive-stage.js";
import {
  ORDERS_PER_SHIFT, RANKS, SHIFTS, TASTE_MAX, makeOrder, splitInto, tastePlan, term, tipsFor,
} from "./kitchen-arcade-orders.mjs";

const panel = document.querySelector(".kitchen-arcade");
const host = panel?.querySelector("[data-ka-game]");
const bi = (en, es) => `<span class="t-en">${en}</span><span class="t-es" lang="es">${es}</span>`;
const stations = {
  sort: [bi("Pantry Sort", "Ordena la despensa"), "🧺", bi("Drag like terms onto shelves", "Arrastra términos semejantes a los estantes")],
  trays: [bi("Tray Builder", "Arma las bandejas"), "🍪", bi("Build trays to distribute and factor", "Arma bandejas para distribuir y factorizar")],
  test: [bi("Taste Test", "Prueba la receta"), "🥄", bi("Slide x to test if recipes match", "Mueve x para ver si las recetas coinciden")],
};
const CUSTOMERS = ["Amara", "Diego", "Mei", "Kofi", "Lena", "Omar", "Priya", "Sam", "Rosa", "Jamal"];
const SHELF_LABEL = {
  x2: bi("x² shelf", "Estante x²"), x: bi("x shelf", "Estante x"), y: bi("y shelf", "Estante y"), "": bi("Constants", "Constantes"),
};
const BEST_KEY = "ka-best-v1";
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function loadBest() {
  try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch { return {}; }
}
function saveBest(best) {
  try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch { /* storage blocked: best score is a convenience */ }
}

const S = { station: null, shift: 1, orders: 0, tips: 0, streak: 0, misses: 0, solved: false, summary: false, ticket: 20, order: null, plan: null };
let best = loadBest();
let rive;

const rank = (i) => bi(...RANKS[i]);
const action = (type, value, label, extra = "") =>
  `<button type="button" data-action="${type}" data-value="${value}" ${extra}>${label}</button>`;
const tiles = (x, u, cls = "") => `<span class="ka-tiles ${cls}" role="img" aria-label="${x} x tiles, ${u} units · ${x} fichas x, ${u} unidades">${
  '<i class="ka-x"></i>'.repeat(x)}${'<i class="ka-u"></i>'.repeat(u)}</span>`;
const numIn = (name, label) => `<input class="ka-num" name="${name}" inputmode="numeric" autocomplete="off" maxlength="3" aria-label="${label}">`;

function stationsHtml() {
  return Object.entries(stations).map(([id, [name, icon, desc]]) => {
    const cleared = best[id] || 0;
    return `<button type="button" data-station="${id}" aria-pressed="${S.station === id}"><span aria-hidden="true">${icon}</span><strong>${name}</strong><small>${desc}</small>${
      cleared ? `<em class="ka-best">🏅 ${rank(cleared)}</em>` : ""}</button>`;
  }).join("");
}

host.innerHTML = `
  <div class="ka-stations">${stationsHtml()}</div>
  <div class="ka-work" hidden>
    <div class="ka-hud"></div>
    <div class="ka-round"></div>
    <p class="ka-feedback" role="status" aria-atomic="true"></p>
    <button type="button" class="ka-next" data-action="next" hidden></button>
  </div>`;

const stationBox = host.querySelector(".ka-stations");
const work = host.querySelector(".ka-work");
const hud = host.querySelector(".ka-hud");
const round = host.querySelector(".ka-round");
const feedback = host.querySelector(".ka-feedback");
const next = host.querySelector(".ka-next");
const oven = panel.querySelector("[data-ka-oven]");
rive = mountRiveAsset(oven, "kitchen-oven", { fallback: oven.querySelector("img"), values: { orders: 0 } });

const say = (html) => { feedback.innerHTML = html; };

// ---- HUD and ticket ------------------------------------------------------------
function renderHud() {
  const dots = Array.from({ length: ORDERS_PER_SHIFT }, (_, i) => `<i class="${i < S.orders ? "on" : ""}"></i>`).join("");
  hud.innerHTML = `
    <span class="ka-chip">${bi(`Shift ${S.shift}`, `Turno ${S.shift}`)} · ${rank(S.shift)}</span>
    <span class="ka-chip ka-dots" aria-label="${S.orders} of ${ORDERS_PER_SHIFT} orders · ${S.orders} de ${ORDERS_PER_SHIFT} pedidos">${dots}</span>
    <span class="ka-chip">⭐ ${bi(`Tips ${S.tips}`, `Propinas ${S.tips}`)}</span>
    <span class="ka-chip${S.streak >= 2 ? " ka-hot" : ""}">🔥 ${bi(`Streak ${S.streak}`, `Racha ${S.streak}`)}</span>`;
}

function ticket(title) {
  const name = CUSTOMERS[S.ticket % CUSTOMERS.length];
  return `<p class="ka-ticket">${bi(`Ticket #${S.ticket} · ${name}`, `Pedido #${S.ticket} · ${name}`)}</p>
    <h3 tabindex="-1">${title}</h3>`;
}

// ---- Station views ---------------------------------------------------------------
function viewSort(o) {
  if (o.phase === "label") {
    const fields = o.shelves.map((k) => k ? `<label>${numIn(k, `${k === "x2" ? "x²" : k} coefficient`)}<b>${k === "x2" ? "x²" : k}</b></label>`
      : `<label>${numIn("c", "constant")}</label>`).join("<b>+</b>");
    return `${ticket(bi("Write the jar label", "Escribe la etiqueta del frasco"))}
      <p class="ka-expression">${o.expr}</p>
      ${shelvesHtml(o, true)}
      <p>${bi("Combine each shelf into one term.", "Combina cada estante en un solo término.")}</p>
      <form class="ka-form" data-form="label">${fields}<button type="submit">${bi("Label it", "Etiquetar")}</button></form>`;
  }
  const left = o.terms.filter((t) => !o.placed.has(t.id));
  return `${ticket(bi("Put away the ingredients", "Guarda los ingredientes"))}
    <p class="ka-expression">${o.expr}</p>
    <p>${bi("Drag each ingredient to its shelf, or tap it and then tap a shelf.", "Arrastra cada ingrediente a su estante, o tócalo y luego toca un estante.")}</p>
    <div class="ka-tokens">${left.map((t) => `<button type="button" class="ka-token" data-action="pick" data-value="${t.id}" aria-pressed="${o.selected === t.id}">${t.text}</button>`).join("")}</div>
    ${shelvesHtml(o, false)}`;
}

function shelvesHtml(o, done) {
  return `<div class="ka-bins" style="--cols:${o.shelves.length}">${o.shelves.map((k) => {
    const items = o.terms.filter((t) => t.kind === k && o.placed.has(t.id)).map((t) => `<span class="ka-jar">${t.text}</span>`).join("");
    return action("shelf", k, `<strong>${SHELF_LABEL[k]}</strong><span class="ka-shelf-items">${items || "—"}</span>`, `data-shelf="${k}" ${done ? "disabled" : ""}`);
  }).join("")}</div>`;
}

function viewTrays(o) {
  if (o.reverse) return viewSplit(o);
  const header = `${ticket(bi("Pack identical trays", "Prepara bandejas iguales"))}<p class="ka-expression">${o.expr}</p>`;
  if (o.phase === "pack") {
    return `${header}
      <p>${bi("Build ONE tray. What goes inside the parentheses?", "Arma UNA bandeja. ¿Qué va dentro de los paréntesis?")}</p>
      <div class="ka-tray ka-tray-solo">${tiles(o.packX, o.packU)}</div>
      <div class="ka-controls">
        ${action("pack", "x+", bi("+ x tile", "+ ficha x"))}${action("pack", "x-", bi("− x tile", "− ficha x"), o.packX ? "" : "disabled")}
        ${action("pack", "u+", bi("+ unit", "+ unidad"))}${action("pack", "u-", bi("− unit", "− unidad"), o.packU ? "" : "disabled")}
        ${action("seal", "", bi("Seal the tray ✓", "Cerrar la bandeja ✓"), 'class="ka-go"')}
      </div>`;
  }
  const fresh = o.fresh;
  o.fresh = null;
  const trays = Array.from({ length: o.trays }, (_, i) =>
    `<div class="ka-tray${fresh === "last" && i === o.trays - 1 ? " ka-new" : ""}">${tiles(o.b, o.c)}</div>`).join("");
  if (o.phase === "count") {
    return `${header}
      <p>${bi("How many copies of this tray does the order need?", "¿Cuántas copias de esta bandeja necesita el pedido?")}</p>
      <div class="ka-stepper">${action("trays", "-", "−", `aria-label="fewer trays" ${o.trays > 1 ? "" : "disabled"}`)}
        <output aria-live="polite">${bi(`${o.trays} tray${o.trays > 1 ? "s" : ""}`, `${o.trays} bandeja${o.trays > 1 ? "s" : ""}`)}</output>
        ${action("trays", "+", "+", `aria-label="more trays" ${o.trays < 9 ? "" : "disabled"}`)}</div>
      <div class="ka-shelf-row">${trays}</div>
      ${action("load", "", bi("Load the van 🚚", "Cargar la camioneta 🚚"), 'class="ka-go"')}`;
  }
  return `${header}
    <div class="ka-shelf-row">${trays}</div>
    <p>${bi("Count everything in the van. Write the order without parentheses.", "Cuenta todo en la camioneta. Escribe el pedido sin paréntesis.")}</p>
    <form class="ka-form" data-form="expand"><span class="ka-expression">${o.expr} =</span>
      <label>${numIn("x", "number of x")}<b>x</b></label><b>+</b><label>${numIn("c", "units")}</label>
      <button type="submit">${bi("Ship it", "Enviar")}</button></form>`;
}

function viewSplit(o) {
  const X = o.a * o.b;
  const U = o.a * o.c;
  const header = `${ticket(bi("Split the big batch", "Divide la tanda grande"))}<p class="ka-expression">${o.expr}</p>`;
  if (o.phase === "split") {
    const s = o.split;
    const view = s ? `<div class="ka-shelf-row">${Array.from({ length: s.n }, (_, i) => `<div class="ka-tray ka-new" style="--i:${i}">${tiles(s.perX, s.perU)}</div>`).join("")}</div>
      ${s.even ? "" : `<p class="ka-left">${bi("Left over:", "Sobran:")} ${tiles(s.leftX, s.leftU, "ka-spill")}</p>`}`
      : `<div class="ka-tray ka-tray-solo ka-pile">${tiles(X, U)}</div>`;
    return `${header}
      <p>${bi("Split the batch into equal trays with nothing left over. The head chef wants as many trays as possible.", "Divide la tanda en bandejas iguales sin que sobre nada. El chef quiere la mayor cantidad posible de bandejas.")}</p>
      <div class="ka-controls">${[2, 3, 4, 5, 6, 7, 8, 9].map((n) => action("split", n, bi(`${n} trays`, `${n} bandejas`), `aria-pressed="${s?.n === n}"`)).join("")}</div>
      ${view}`;
  }
  const trays = Array.from({ length: o.a }, () => `<div class="ka-tray">${tiles(o.b, o.c)}</div>`).join("");
  return `${header}<div class="ka-shelf-row">${trays}</div>
    <p>${bi("Write the batch as trays × one tray.", "Escribe la tanda como bandejas × una bandeja.")}</p>
    <form class="ka-form" data-form="factor"><span class="ka-expression">${o.expr} = ${o.a}(</span>
      <label>${numIn("x", "x in one tray")}<b>x</b></label><b>+</b><label>${numIn("c", "units in one tray")}</label><span class="ka-expression">)</span>
      <button type="submit">${bi("Ship it", "Enviar")}</button></form>`;
}

function barRow(label, value, top, cls) {
  return `<div class="ka-bar ${cls}"><span class="ka-bar-name">${label}</span><span class="ka-bar-track"><span class="ka-bar-fill" style="width:${Math.max(2, (value / top) * 100)}%"></span></span><b class="ka-bar-val">${value}</b></div>`;
}

function viewTest(o) {
  const [l, r] = o.at(o.x);
  const log = [...o.log].map(([x, [a, b]]) => `<li class="${a === b ? "same" : "diff"}">x = ${x}: ${a} ${a === b ? "=" : "≠"} ${b}</li>`).join("");
  return `${ticket(bi("Same recipe, or different?", "¿La misma receta o diferente?"))}
    <div class="ka-recipes"><p class="ka-card ka-a"><small>${bi("Recipe A", "Receta A")}</small><b>${o.left}</b></p>
      <p class="ka-card ka-b"><small>${bi("Recipe B", "Receta B")}</small><b>${o.right}</b></p></div>
    <label class="ka-slider"><span>${bi("Amount of x", "Cantidad de x")}: <output data-out="x">${o.x}</output></span>
      <input type="range" min="0" max="${TASTE_MAX}" step="1" value="${o.x}" data-slider="x"></label>
    <div class="ka-bars" data-bars>${barRow("A", l, o.top, "ka-a")}${barRow("B", r, o.top, "ka-b")}</div>
    <div class="ka-controls">${action("taste", "", bi("🥄 Taste at this x", "🥄 Probar con esta x"))}</div>
    ${log ? `<ul class="ka-log" aria-label="Taste log · Registro">${log}</ul>` : ""}
    <div class="ka-controls ka-verdict">${action("verdict", "same", bi("Same for every x", "Iguales para toda x"), 'class="ka-go"')}${action("verdict", "diff", bi("Different recipes", "Recetas diferentes"), 'class="ka-go"')}</div>`;
}

function viewSummary() {
  const stars = S.tips;
  const max = ORDERS_PER_SHIFT * 3;
  const last = S.shift === SHIFTS;
  return `<div class="ka-summary"><p class="ka-big" aria-hidden="true">${stars >= max - 1 ? "🏆" : "🎉"}</p>
    <h3 tabindex="-1">${bi(`Shift ${S.shift} complete!`, `¡Turno ${S.shift} completado!`)}</h3>
    <p class="ka-expression">⭐ ${stars} / ${max}</p>
    <p>${last ? bi("You run this kitchen. Head Chef!", "Diriges esta cocina. ¡Chef principal!")
      : bi(`Promoted to ${RANKS[S.shift + 1][0]}. The next shift has trickier orders.`, `Ascendiste a ${RANKS[S.shift + 1][1]}. El siguiente turno tiene pedidos más difíciles.`)}</p>
    <div class="ka-controls">${last ? action("shift", 1, bi("Start over at Shift 1", "Empezar de nuevo en el turno 1"), 'class="ka-go"')
      : action("shift", S.shift + 1, bi(`Start Shift ${S.shift + 1} →`, `Empezar el turno ${S.shift + 1} →`), 'class="ka-go"')}
      ${action("shift", S.shift, bi("Replay this shift", "Repetir este turno"))}</div></div>`;
}

const VIEWS = { sort: viewSort, trays: viewTrays, test: viewTest };

function render(focus) {
  renderHud();
  round.innerHTML = S.summary ? viewSummary() : VIEWS[S.station](S.order);
  if (S.solved && !S.summary) round.querySelectorAll("button, input").forEach((el) => { el.disabled = true; });
  next.hidden = !S.solved || S.summary;
  next.innerHTML = S.orders === ORDERS_PER_SHIFT ? bi("See your shift →", "Ver tu turno →") : bi("Next order →", "Siguiente pedido →");
  if (focus) (round.querySelector(focus) || round.querySelector("h3"))?.focus();
}

// ---- Game flow ---------------------------------------------------------------------
function startShift(shift) {
  S.shift = shift;
  S.orders = 0;
  S.tips = 0;
  S.summary = false;
  S.plan = tastePlan();
  rive?.set("orders", 0);
  startOrder();
}

function startOrder() {
  const prev = S.order?.expr;
  let tries = 0;
  do S.order = makeOrder(S.station, S.shift, S.orders, Math.random, S.plan);
  while (S.order.expr === prev && ++tries < 8);
  S.ticket++;
  S.misses = 0;
  S.solved = false;
  say("");
  render("h3");
}

function miss(hint, stronger) {
  S.misses++;
  S.streak = 0;
  renderHud();
  say(`${S.misses >= 2 && stronger ? stronger : hint}`);
  round.classList.remove("ka-shake");
  void round.offsetWidth;
  round.classList.add("ka-shake");
}

function accept(explanation) {
  S.solved = true;
  const earned = tipsFor(S.misses);
  S.tips += earned;
  S.orders++;
  if (!S.misses) S.streak++;
  rive?.set("orders", S.orders);
  rive?.fire("bake");
  render();
  say(`${"⭐".repeat(earned)} ${S.streak >= 2 ? bi(`${S.streak} clean orders in a row! `, `¡${S.streak} pedidos perfectos seguidos! `) : ""}${explanation}`);
  burst(earned);
  next.focus();
}

function finishShift() {
  S.summary = true;
  best = loadBest();
  if ((best[S.station] || 0) < S.shift) {
    best[S.station] = S.shift;
    saveBest(best);
    stationBox.innerHTML = stationsHtml();
  }
  say("");
  render("h3");
  burst(3);
}

function burst(n) {
  if (reducedMotion()) return;
  const icons = ["⭐", "✨", "🍪", "🥐", "🧁"];
  for (let i = 0; i < 6 + n * 3; i++) {
    const p = document.createElement("span");
    p.className = "ka-pop";
    p.setAttribute("aria-hidden", "true");
    p.textContent = icons[i % icons.length];
    p.style.setProperty("--dx", `${Math.round((Math.random() - 0.5) * 320)}px`);
    p.style.setProperty("--dy", `${Math.round(-60 - Math.random() * 160)}px`);
    work.append(p);
    p.addEventListener("animationend", () => p.remove());
  }
}

// ---- Pantry placement (shared by tap and drag) ----------------------------------------
function place(id, kind) {
  const o = S.order;
  const t = o.terms.find((item) => item.id === id);
  if (!t) return say(bi("Pick an ingredient first.", "Primero elige un ingrediente."));
  if (t.kind !== kind) {
    o.selected = null;
    render();
    return miss(bi("That shelf does not match. Look at the variable part of the term.", "Ese estante no corresponde. Mira la parte con variable del término."),
      bi("Only terms with exactly the same variable part go together: x, y, x², or no variable at all.", "Solo van juntos los términos con la misma parte variable: x, y, x² o sin variable."));
  }
  o.placed.add(id);
  o.selected = null;
  if (o.placed.size === o.terms.length) {
    o.phase = "label";
    render("input");
    return say(bi("Pantry sorted! Now combine each shelf.", "¡Despensa ordenada! Ahora combina cada estante."));
  }
  render(".ka-token");
  say(bi(`${t.text} is on the right shelf.`, `${t.text} está en el estante correcto.`));
}

// ---- Event handling ------------------------------------------------------------------
let drag = null;
let suppressClick = false;

host.addEventListener("pointerdown", (e) => {
  const token = e.target.closest(".ka-token");
  if (!token || e.button > 0) return;
  drag = { id: Number(token.dataset.value), el: token, x: e.clientX, y: e.clientY, ghost: null };
  token.setPointerCapture?.(e.pointerId);
});
host.addEventListener("pointermove", (e) => {
  if (!drag) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    drag.ghost = drag.el.cloneNode(true);
    drag.ghost.className = "ka-token ka-ghost";
    drag.el.classList.add("ka-lifted");
    document.body.append(drag.ghost);
  }
  drag.ghost.style.left = `${e.clientX}px`;
  drag.ghost.style.top = `${e.clientY}px`;
  const shelf = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-shelf]");
  host.querySelectorAll("[data-shelf]").forEach((s) => s.classList.toggle("ka-over", s === shelf));
});
const endDrag = (e) => {
  if (!drag) return;
  const { ghost, id, el } = drag;
  drag = null;
  if (!ghost) return;
  ghost.remove();
  el.classList.remove("ka-lifted");
  suppressClick = true;
  setTimeout(() => { suppressClick = false; }, 0);
  const shelf = e.type === "pointerup" && document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-shelf]");
  host.querySelectorAll(".ka-over").forEach((s) => s.classList.remove("ka-over"));
  if (shelf) place(id, shelf.dataset.shelf);
};
host.addEventListener("pointerup", endDrag);
host.addEventListener("pointercancel", endDrag);

host.addEventListener("input", (e) => {
  if (e.target.dataset.slider !== "x") return;
  const o = S.order;
  o.x = Number(e.target.value);
  const [l, r] = o.at(o.x);
  host.querySelector('[data-out="x"]').textContent = o.x;
  host.querySelector("[data-bars]").innerHTML = barRow("A", l, o.top, "ka-a") + barRow("B", r, o.top, "ka-b");
});

host.addEventListener("submit", (e) => {
  e.preventDefault();
  if (S.solved) return;
  const form = e.target;
  const val = (name) => Number.parseInt(form.elements[name]?.value ?? "", 10);
  const o = S.order;
  const mark = (name, ok) => form.elements[name]?.setAttribute("aria-invalid", String(!ok));
  if (form.dataset.form === "label") {
    let ok = true;
    for (const k of o.shelves) {
      const good = val(k || "c") === o.totals[k];
      mark(k || "c", good);
      ok &&= good;
    }
    if (ok) return accept(`${o.expr} = ${o.result}`);
    return miss(bi("Some labels are off. Add only the numbers on that shelf.", "Algunas etiquetas no son correctas. Suma solo los números de ese estante."),
      bi("A term with no number in front, like x, counts as 1.", "Un término sin número delante, como x, cuenta como 1."));
  }
  const want = form.dataset.form === "expand" ? [o.a * o.b, o.a * o.c] : [o.b, o.c];
  const okX = val("x") === want[0];
  const okC = val("c") === want[1];
  mark("x", okX);
  mark("c", okC);
  if (okX && okC) return accept(`${o.expr} = ${o.result}`);
  if (form.dataset.form === "expand") {
    return miss(bi("Count the tiles in all the trays, not just one.", "Cuenta las fichas de todas las bandejas, no solo de una."),
      bi(`Multiply ${o.a} by EACH term inside the parentheses.`, `Multiplica ${o.a} por CADA término dentro de los paréntesis.`));
  }
  return miss(bi("Look at just one tray. What is in it?", "Mira solo una bandeja. ¿Qué tiene?"),
    bi(`Divide each part of the batch by ${o.a}.`, `Divide cada parte de la tanda entre ${o.a}.`));
});

host.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || suppressClick || button.type === "submit") return;
  if (button.dataset.station) {
    S.station = button.dataset.station;
    S.streak = 0;
    work.querySelectorAll(".ka-pop").forEach((p) => p.remove());
    host.querySelectorAll("[data-station]").forEach((c) => c.setAttribute("aria-pressed", String(c === button)));
    work.hidden = false;
    startShift(1);
    return;
  }
  const { action: type, value } = button.dataset;
  const o = S.order;
  if (S.solved && type !== "next") return;
  switch (type) {
    case "next": return S.orders === ORDERS_PER_SHIFT ? finishShift() : startOrder();
    case "shift": return startShift(Number(value));
    case "pick":
      o.selected = Number(value);
      render(`.ka-token[data-value="${value}"]`);
      return say(bi("Now tap its shelf.", "Ahora toca su estante."));
    case "shelf": return place(o.selected, value);
    case "pack":
      if (value === "x+") o.packX = Math.min(9, o.packX + 1);
      if (value === "x-") o.packX = Math.max(0, o.packX - 1);
      if (value === "u+") o.packU = Math.min(12, o.packU + 1);
      if (value === "u-") o.packU = Math.max(0, o.packU - 1);
      return render(`[data-action="pack"][data-value="${value}"]`);
    case "seal":
      if (o.packX === o.b && o.packU === o.c) {
        o.phase = "count";
        render("h3");
        return say(bi("Tray sealed! Now decide how many trays.", "¡Bandeja cerrada! Ahora decide cuántas bandejas."));
      }
      return miss(bi("That tray doesn't match the order. One tray holds what is inside the parentheses.", "Esa bandeja no coincide con el pedido. Una bandeja lleva lo que está dentro de los paréntesis."),
        bi(`Inside the parentheses: ${term(o.b, "x")} + ${o.c}. Count the x tiles and the units separately.`, `Dentro de los paréntesis: ${term(o.b, "x")} + ${o.c}. Cuenta las fichas x y las unidades por separado.`));
    case "trays":
      o.trays = Math.max(1, Math.min(9, o.trays + (value === "+" ? 1 : -1)));
      if (value === "+") o.fresh = "last";
      return render(`[data-action="trays"][data-value="${value}"]`);
    case "load":
      if (o.trays === o.a) {
        o.phase = "total";
        render("input");
        return say(bi("Van loaded! Count what is inside.", "¡Camioneta cargada! Cuenta lo que hay dentro."));
      }
      return miss(bi("The order asks for a different number of trays.", "El pedido pide otro número de bandejas."),
        bi("The number outside the parentheses tells how many groups.", "El número fuera de los paréntesis indica cuántos grupos hay."));
    case "split": {
      const n = Number(value);
      o.split = splitInto(n, o.a * o.b, o.a * o.c);
      if (!o.split.even) {
        render(`[data-action="split"][data-value="${n}"]`);
        return miss(bi(`${n} trays leaves tiles over. Both the x tiles and the units must split evenly.`, `Con ${n} bandejas sobran fichas. Las fichas x y las unidades deben repartirse por igual.`),
          bi("Try a number that divides BOTH amounts.", "Prueba un número que divida AMBAS cantidades."));
      }
      if (n < o.a) {
        render(`[data-action="split"][data-value="${n}"]`);
        return say(bi(`Even split with ${n} trays! But the head chef wants more trays. Can you find a bigger number?`, `¡Reparto exacto con ${n} bandejas! Pero el chef quiere más bandejas. ¿Hay un número mayor?`));
      }
      o.phase = "write";
      render("input");
      return say(bi(`${n} trays is the most that works. That is the greatest common factor.`, `${n} bandejas es lo máximo posible. Ese es el máximo común divisor.`));
    }
    case "taste": {
      const [l, r] = o.at(o.x);
      o.log.set(o.x, [l, r]);
      render('[data-action="taste"]');
      return say(bi(`At x = ${o.x}: A makes ${l}, B makes ${r}.`, `Con x = ${o.x}: A da ${l}, B da ${r}.`));
    }
    case "verdict": return verdict(o, value);
    default:
  }
});

function verdict(o, choice) {
  const counter = [...o.log].find(([, [a, b]]) => a !== b);
  if (choice === "diff") {
    if (o.equivalent) {
      return miss(bi("Every taste matches. Try rewriting one recipe.", "Todas las pruebas coinciden. Intenta reescribir una receta."),
        bi("Use the distributive property or combine like terms, then compare.", "Usa la propiedad distributiva o combina términos semejantes y luego compara."));
    }
    if (!counter) return say(bi("Prove it: taste a value of x where the totals differ.", "Demuéstralo: prueba un valor de x donde los totales sean distintos."));
    const [x, [a, b]] = counter;
    return accept(bi(`At x = ${x}, ${a} ≠ ${b}. One counterexample proves the recipes differ. ${o.why[0]}.`,
      `Con x = ${x}, ${a} ≠ ${b}. Un contraejemplo demuestra que las recetas son diferentes. ${o.why[1]}.`));
  }
  if (o.log.size < 2) return say(bi("Taste at least two values of x before you decide.", "Prueba al menos dos valores de x antes de decidir."));
  if (!o.equivalent) {
    return miss(bi("Not so fast. A match at a few values is not proof. Keep tasting.", "No tan rápido. Coincidir en algunos valores no es prueba. Sigue probando."),
      bi("Try a much bigger x, like 8, 9 or 10.", "Prueba una x mucho mayor, como 8, 9 o 10."));
  }
  return accept(bi(`Equivalent! The rewrite proves it for every x: ${o.why[0]}.`, `¡Equivalentes! La reescritura lo demuestra para toda x: ${o.why[1]}.`));
}
