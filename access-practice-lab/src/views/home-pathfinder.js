// "Find your way": the teacher and family flow charts under the audience doors on the lab home
// (thelanguagepage.com/). Grade band first, then subject or what the family wants help with, then grade, then the page.
// The tree, the drawing code and the styles belong to the Language Page front layer (tools/lp/site/pathfinder.mjs
// builds /lp/assets/pathfinder-data.json; /lp/assets/pathfinder.js and pathfinder.css draw it), so the two homes can
// never show different charts. This module only places the cards and mounts them. Nothing is stored or sent.
import { onLanguagePage } from "../brand.js";
import { html } from "../util.js";

const ASSETS = "/lp/assets";
// The chart's pages live on thelanguagepage.com; on any other host (eduwonderlab.com/access-practice-lab) the links go there.
const linkPrefix = () =>
  onLanguagePage() || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
    ? ""
    : "https://thelanguagepage.com";

const badge = (name) =>
  html`<span class="fyw-badge"
    ><svg class="fyw-ic" aria-hidden="true" focusable="false">
      <use href="${ASSETS}/icons.svg#i-${name}"></use></svg
  ></span>`;

const card = (I, kind, title) =>
  html`<article
    class="fyw-card fyw-card--${kind}"
    data-pf="${kind}"
    aria-labelledby="lab-pf-${kind}-title"
  >
    <header class="fyw-head">
      ${badge(kind)}
      <h3 id="lab-pf-${kind}-title">${I.T(...title)}</h3>
    </header>
    <div class="fyw-chart" data-fyw-chart></div>
  </article>`;

const KIND_TITLES = {
  teacher: ["Teacher path", "Ruta para docentes"],
  family: ["Family path", "Ruta para familias"],
};

/** The fold's markup (shown below the hub's own grade picker, never above it); mountPathfinders fills each chart once the tree has loaded. */
export function pathfinderHostHTML(I, { kinds = ["teacher", "family"] } = {}) {
  const active = kinds.filter((k) => KIND_TITLES[k]);
  const single = active.length === 1;
  return html`<details
    class="fyw-wrap fyw-fold lab-pf${single ? " lab-pf--single" : ""}"
    data-lab-pathfinder
    hidden
  >
    <summary>
      <span class="fyw-fold-title">${I.T("Not sure where to go?", "¿No sabe por dónde empezar?")}</span>
      <span class="fyw-fold-sub"
        >${I.T(
          "Follow the step-by-step path. Each step narrows it down until you reach the right page.",
          "Siga la ruta paso a paso. Cada paso le acerca a la página correcta.",
        )}</span
      >
    </summary>
    <div class="fyw-cards${single ? " fyw-cards--single" : ""}">
      ${active.map((k) => card(I, k, KIND_TITLES[k]))}
    </div>
  </details>`;
}

function ensureCss(v = "") {
  if (document.querySelector(`link[href^="${ASSETS}/pathfinder.css"]`)) return Promise.resolve();
  return new Promise((resolve) => {
    const link = Object.assign(document.createElement("link"), {
      rel: "stylesheet",
      href: `${ASSETS}/pathfinder.css?v=${v}`,
    });
    link.addEventListener("load", resolve, { once: true });
    link.addEventListener("error", resolve, { once: true });
    document.head.append(link);
  });
}

let pathfinder = null;
/** The home is going away (a student activity may come next): take away Luma if a chart step opened it. */
export function unmountPathfinders() {
  pathfinder?.closeLuma();
}

/** Load the tree and draw both charts. A failure leaves the section hidden: the doors above still work. */
export async function mountPathfinders(root, ctx) {
  const host = root.querySelector("[data-lab-pathfinder]");
  if (!host) return;
  try {
    const res = await fetch(`${ASSETS}/pathfinder-data.json`, { cache: "no-cache" });
    if (!res.ok) throw new Error(`pathfinder-data ${res.status}`);
    const trees = await res.json();
    // The script and styles are cached for hours and the tree is not, so the tree names their versions.
    // A runtime URL the lab bundler leaves alone (RUNTIME_URL_IMPORTS in tools/lib/access-js-plugin.mjs).
    const script = `${ASSETS}/pathfinder.js?v=${trees.v?.js || ""}`;
    const [chart] = await Promise.all([import(script), ensureCss(trees.v?.css)]);
    pathfinder = chart;
    if (!host.isConnected) return;
    const lang = () => (ctx.prefs?.lang === "es" ? "es" : "en");
    const prefix = linkPrefix();
    for (const el of host.querySelectorAll("[data-pf]"))
      chart.mountPathfinder(el, trees[el.dataset.pf], { lang, prefix });
    host.hidden = false;
  } catch {
    host.remove();
  }
}
