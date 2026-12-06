// Homepage flow charts (tools/lp/site/pathfinder.mjs). Each card walks a small tree one step at a time: grade band,
// then subject (or what the family wants help with), then grade, then the page. The choices made so far stay on the
// chart as a chain of navy steps; tapping one goes back to it. Back and Escape step back one. Without this script
// the card shows a short map of links instead. Nothing is stored or sent.
import { readJson, uiLang } from "./lib.js";

const trees = readJson("pf-data");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const ICONS = "/lp/assets/icons.svg";
const UI = {
  back: { en: "Back", es: "Atrás" },
  open: { en: "Open", es: "Abrir" },
  step: { en: "Step", es: "Paso" },
  choices: { en: "choices", es: "opciones" },
};

if (trees)
  for (const card of document.querySelectorAll("[data-pf]")) setup(card, trees[card.dataset.pf]);

function el(tag, attrs = {}, kids = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "text") e.textContent = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids) if (k) e.append(k);
  return e;
}
function svg(name) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("class", "pf-ic");
  s.setAttribute("aria-hidden", "true");
  s.setAttribute("focusable", "false");
  const u = document.createElementNS("http://www.w3.org/2000/svg", "use");
  u.setAttribute("href", `${ICONS}#i-${name}`);
  s.append(u);
  return s;
}

function setup(card, tree) {
  const chart = card.querySelector("[data-pf-chart]");
  if (!tree || !chart) return;
  card.classList.add("is-live");
  const sr = el("p", { class: "pf-sr", "aria-live": "polite" });
  card.append(sr);
  const path = []; // indexes into .k, one per step taken
  const L = (o) => (o ? o[uiLang()] || o.en : "");
  const nodeAt = (depth) => path.slice(0, depth).reduce((n, i) => n.k[i], tree);

  function render(focus) {
    const here = nodeAt(path.length);
    const chain = el("ol", { class: "pf-path" });
    path.forEach((_, d) => {
      const n = nodeAt(d + 1);
      const b = el(
        "button",
        {
          type: "button",
          class: "pf-node pf-picked",
          "data-depth": d,
          "aria-label": `${L(nodeAt(d).q)} ${L(n.l)}`,
        },
        [
          svg(n.i),
          el("span", { class: "pf-text" }, [
            el("span", { class: "pf-name", text: L(n.l) }),
            n.s && el("span", { class: "pf-sub", text: L(n.s) }),
          ]),
          el("span", { class: "pf-edit", "aria-hidden": "true", text: "↺" }),
        ],
      );
      b.addEventListener("click", () => go(d));
      chain.append(el("li", {}, [b]));
    });

    const head = el("div", { class: "pf-trail" });
    if (path.length) {
      const back = el("button", {
        type: "button",
        class: "pf-back",
        "data-pf-back": true,
        text: `← ${L(UI.back)}`,
      });
      back.addEventListener("click", () => go(path.length - 1));
      head.append(back);
    }

    const q = el("p", { class: "pf-root", id: `pf-${card.dataset.pf}-q` }, [
      el("span", {
        class: "pf-step",
        "aria-label": `${L(UI.step)} ${path.length + 1}`,
        text: String(path.length + 1),
      }),
      el("span", {
        class: "pf-q",
        text: L(here.q) || L({ en: "Pick a page", es: "Elija una página" }),
      }),
    ]);

    const list = el("ul", { class: "pf-branches", "aria-labelledby": q.id });
    here.k.forEach((n, i) => {
      const inner = [
        svg(n.i),
        el("span", { class: "pf-text" }, [
          el("span", { class: "pf-name", text: L(n.l) }),
          n.s && el("span", { class: "pf-sub", text: L(n.s) }),
        ]),
      ];
      let node;
      if (n.h) {
        node = el("a", { class: "pf-node pf-leaf", href: n.h }, [
          ...inner,
          el("span", { class: "pf-go" }, [
            el("span", { class: "pf-go-word", text: L(UI.open) }),
            " →",
          ]),
        ]);
      } else {
        node = el("button", { type: "button", class: "pf-node pf-choice" }, [
          ...inner,
          el("span", { class: "pf-chev", "aria-hidden": "true", text: "›" }),
        ]);
        node.addEventListener("click", () => {
          path.push(i);
          render("first");
        });
      }
      list.append(el("li", { class: n.h ? "is-leaf" : "" }, [node]));
    });

    chart.replaceChildren(head, chain, q, list);
    card.classList.toggle("is-open", path.length > 0);
    if (!focus) return;
    sr.textContent = `${L(UI.step)} ${path.length + 1}: ${L(here.q)} (${here.k.length} ${L(UI.choices)})`;
    const target = focus === "first" ? list.querySelector(".pf-node") : chart.querySelector(focus);
    setTimeout(() => target?.focus({ preventScroll: true }), reduce.matches ? 0 : 120);
    card.scrollIntoView?.({ block: "nearest", behavior: reduce.matches ? "auto" : "smooth" });
  }

  // Go back to the question at `depth` (0 = the first question); focus lands on the choice that was made there.
  function go(depth) {
    const was = path[depth];
    path.length = depth;
    render(`.pf-branches > li:nth-child(${was + 1}) .pf-node`);
  }

  card.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && path.length) {
      e.preventDefault();
      go(path.length - 1);
    }
  });
  document.addEventListener("lp:lang", () => render());
  render();
}
