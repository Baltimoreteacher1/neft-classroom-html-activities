// Expression Lens: the problem's own expression, rewritten one step at a time, beside the problem card on each stage
// of a Practice Studio. Arrows draw from the outside number to every term inside the parentheses; the next steps
// (multiply, then like terms in matching colours) open with "Show next step"; the combined answer appears only after
// the studio marks the item right. A wrong answer opens the step that shows its mistake.
//
// The studio stays the authority: the lens reads the stem the studio rendered, follows the StudioBus `item` /
// `answer` events, and never checks an answer itself. It shows nothing for a stem it cannot rewrite exactly
// (assets/studio/expression-lens-model.mjs), so most lessons never show it.
import { combined, parseStem, statusForMiss, steps, termText } from "./expression-lens-model.mjs";

const NS = "http://www.w3.org/2000/svg";
const STAGES = [1, 2, 3, 4, 5];
const bi = (en, es) => `<span class="t-en">${en}</span><span class="t-es" lang="es">${es}</span>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const STEP_NAME = {
  distribute: ["Multiply the outside number by each term inside", "Multiplica el número de afuera por cada término de adentro"],
  multiply: ["Like terms share a colour", "Los términos semejantes tienen el mismo color"],
  combine: ["Combine like terms", "Combina los términos semejantes"],
};

/** The written expression with each piece in a span, so the arrows can find the outside number and the inner terms. */
function sourceHtml(model) {
  const term = (t, role) => `<span class="xl-p xl-${t.x ? "x" : "u"}" data-role="${role}">${esc(termText(t.c, t.x, model.v))}</span>`;
  return model.seq
    .map((s, gi) =>
      s.kind === "group"
        ? `<span class="xl-p xl-f" data-group="${gi}">${s.a === 1 ? "" : s.a}</span>(${s.inner.map((t, k) => term(t, `in-${gi}-${k}`)).join(" + ")})`
        : term(s, "loose"),
    )
    .join(" + ");
}

const piecesHtml = (pieces) =>
  pieces.map((p) => (p.k === "op" ? esc(p.t) : `<span class="xl-p xl-${p.k}">${esc(p.t)}</span>`)).join("");

function say(model, status) {
  const v = esc(model.v);
  if (status === "solved")
    return bi(
      `Every ${v} term together, every number together: <strong>${esc(combined(model))}</strong>.`,
      `Todos los términos con ${v} juntos y todos los números juntos: <strong>${esc(combined(model))}</strong>.`,
    );
  if (status === "miss_partial")
    return bi(
      "Follow every arrow. The outside number multiplies each term inside the parentheses, not just the first one.",
      "Sigue cada flecha. El número de afuera multiplica cada término dentro de los paréntesis, no solo el primero.",
    );
  if (status === "miss_unlike")
    return bi(
      `Only terms of the same colour combine. ${v} terms join ${v} terms; numbers join numbers.`,
      `Solo se combinan los términos del mismo color. Los términos con ${v} se juntan entre sí y los números con los números.`,
    );
  return model.hasGroups
    ? bi(
        "Follow the arrows: the outside number multiplies every term inside.",
        "Sigue las flechas: el número de afuera multiplica cada término de adentro.",
      )
    : bi("Find the terms that match, then combine them.", "Busca los términos que coinciden y luego combínalos.");
}

/** Steps a student may open before solving: every step except the combined answer. */
const openable = (lens) => (lens.status === "solved" ? lens.steps.length : lens.steps.length - 1);

function makeLens(tab) {
  const card = document.getElementById(`stage-${tab}`);
  if (!card) return null;
  const box = document.createElement("aside");
  box.className = "xl-lens";
  box.hidden = true;
  box.dataset.xlTab = String(tab);
  box.setAttribute("aria-label", "Expression steps");
  box.innerHTML = `
    <p class="xl-kicker">${bi("Expression steps", "Pasos de la expresión")}</p>
    <div class="xl-source"><svg class="xl-arrows" xmlns="${NS}" aria-hidden="true" focusable="false"></svg><p class="xl-expr"></p></div>
    <ol class="xl-steps"></ol>
    <button type="button" class="xl-next"></button>
    <p class="xl-say"></p>`;
  card.before(box);
  const lens = {
    tab,
    box,
    src: box.querySelector(".xl-source"),
    svg: box.querySelector(".xl-arrows"),
    expr: box.querySelector(".xl-expr"),
    list: box.querySelector(".xl-steps"),
    next: box.querySelector(".xl-next"),
    sayEl: box.querySelector(".xl-say"),
    model: null,
    steps: [],
    shown: 0,
    status: "exploring",
    mark: "",
  };
  lens.next.addEventListener("click", () => {
    lens.shown = Math.min(lens.shown + 1, openable(lens));
    paint(lens, true);
    const last = lens.list.lastElementChild;
    if (last instanceof HTMLElement) last.focus();
  });
  if ("ResizeObserver" in window) new ResizeObserver(() => drawArrows(lens)).observe(lens.src);
  return lens;
}

/** Curved arrows from each outside number to the terms of its parentheses, measured from the rendered text. */
function drawArrows(lens) {
  const { svg, src, model } = lens;
  if (!model?.hasGroups || lens.box.hidden) {
    svg.innerHTML = "";
    return;
  }
  const base = src.getBoundingClientRect();
  svg.setAttribute("viewBox", `0 0 ${base.width} ${base.height}`);
  const head = `xl-head-${lens.tab}`;
  const paths = [];
  model.seq.forEach((s, gi) => {
    if (s.kind !== "group") return;
    const fr = src.querySelector(`[data-group="${gi}"]`)?.getBoundingClientRect();
    if (!fr) return;
    const fx = fr.left + fr.width / 2 - base.left;
    const top = fr.top - base.top;
    s.inner.forEach((_, k) => {
      const t = src.querySelector(`[data-role="in-${gi}-${k}"]`)?.getBoundingClientRect();
      if (!t) return;
      const tx = t.left + t.width / 2 - base.left;
      const ty = t.top - base.top + 2;
      const lift = Math.max(4, top - 16 - k * 7);
      const missed = lens.mark === "partial" && k > 0;
      paths.push(
        `<path d="M${fx.toFixed(1)} ${(top + 3).toFixed(1)} C ${fx.toFixed(1)} ${lift.toFixed(1)}, ${tx.toFixed(1)} ${lift.toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}" class="xl-arrow${missed ? " xl-arrow-missed" : ""}" style="--d:${(k * 0.3).toFixed(1)}s" pathLength="1" marker-end="url(#${head})"/>`,
      );
    });
  });
  svg.innerHTML = `<defs><marker id="${head}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" class="xl-head"/></marker></defs>${paths.join("")}`;
}

function paint(lens, animate = false) {
  const { model, status } = lens;
  lens.box.hidden = !model;
  if (!model) return;
  lens.box.dataset.status = status;
  lens.box.classList.toggle("xl-animate", animate);
  lens.expr.innerHTML = sourceHtml(model);
  lens.list.innerHTML = lens.steps
    .slice(0, lens.shown)
    .map((st) => {
      const [en, es] = STEP_NAME[st.id];
      const mark =
        (lens.mark === "partial" && st.id === "distribute") || (lens.mark === "unlike" && st.id === "multiply")
          ? " xl-mark"
          : "";
      return `<li class="xl-step xl-step-${st.id}${mark}" tabindex="-1"><span class="xl-step-name">${bi(en, es)}</span><span class="xl-step-math">= ${piecesHtml(st.pieces)}</span></li>`;
    })
    .join("");
  lens.next.hidden = lens.shown >= openable(lens);
  lens.next.innerHTML = bi("Show next step", "Mostrar el siguiente paso");
  lens.sayEl.innerHTML = say(model, status);
  requestAnimationFrame(() => drawArrows(lens));
}

/** The stem text the studio rendered, without the Spanish line and the ES button. */
function stemText(tab) {
  const q = document.querySelector(`#stage-${tab} .item-q`);
  if (!q) return "";
  const copy = q.cloneNode(true);
  for (const el of copy.querySelectorAll(".es-text, button, [lang='es']")) el.remove();
  return copy.textContent.trim();
}

/** The English text of the choice the studio just marked wrong (empty for a typed answer). */
function pickedChoice(tab) {
  const b = document.querySelector(`#stage-${tab} .choice-btn.wrong`);
  if (!b) return "";
  const copy = b.cloneNode(true);
  for (const el of copy.querySelectorAll(".es-text, [lang='es']")) el.remove();
  return copy.textContent.trim();
}

const lenses = new Map();
const lensFor = (tab) => {
  if (!STAGES.includes(tab)) return null;
  if (!lenses.has(tab)) {
    const l = makeLens(tab);
    if (l) lenses.set(tab, l);
  }
  return lenses.get(tab) || null;
};
const activeTab = () => Number(document.querySelector(".tab-panel.active")?.id?.replace("panel-", "")) || 0;
/** A solved item re-rendered on a revisit (or after a reload) keeps its solved steps. */
const cardSolved = (tab) => Boolean(document.querySelector(`#stage-${tab} .choice-btn.correct`));

function refresh(tab) {
  const lens = lensFor(tab);
  if (!lens) return;
  const model = parseStem(stemText(tab));
  lens.model = model;
  lens.steps = model ? steps(model) : [];
  lens.status = model && cardSolved(tab) ? "solved" : "exploring";
  lens.mark = "";
  lens.shown = lens.status === "solved" ? lens.steps.length : 0;
  paint(lens);
}

window.addEventListener("studio:item", (e) => {
  const tab = Number(/** @type {CustomEvent} */ (e).detail?.tab);
  if (tab) refresh(tab);
});
window.addEventListener("studio:answer", (e) => {
  const d = /** @type {CustomEvent} */ (e).detail || {};
  if (d.redeem) return;
  const lens = lenses.get(Number(d.tab) || activeTab());
  if (!lens?.model) return;
  if (d.ok) {
    lens.status = "solved";
    lens.mark = "";
    lens.shown = lens.steps.length;
  } else {
    const miss = statusForMiss(d.tag, lens.model, pickedChoice(lens.tab));
    lens.status = miss;
    if (miss === "miss_partial") {
      lens.mark = "partial";
      lens.shown = Math.max(lens.shown, 1);
    } else if (miss === "miss_unlike") {
      lens.mark = "unlike";
      lens.shown = Math.max(lens.shown, lens.steps.findIndex((s) => s.id === "multiply") + 1);
    }
  }
  paint(lens, true);
});

// the sticky rail sits below the studio's sticky tab bar
const tabBar = document.querySelector(".tab-bar");
if (tabBar && "ResizeObserver" in window)
  new ResizeObserver(() =>
    document.documentElement.style.setProperty("--xl-top", `${Math.round(tabBar.getBoundingClientRect().height) + 12}px`),
  ).observe(tabBar);

// the studio may have rendered its first items before this module ran
for (const tab of STAGES) if (document.getElementById(`stage-${tab}`)) refresh(tab);
