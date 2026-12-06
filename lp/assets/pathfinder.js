// Homepage flow charts (tools/lp/site/pathfinder.mjs). Each card walks a small tree one step at a time: grade band,
// then subject (or what the family wants help with), then grade, then the page. The choices made so far stay on the
// chart as a chain of navy steps; tapping one goes back to it. Back and Escape step back one. Without this script
// the card shows a short map of links instead. Nothing is stored or sent.
// Two hosts use it: the Language Page front-layer homepage (the tree is inline as #pf-data, booted below) and the
// Practice Lab home on thelanguagepage.com/ (access-practice-lab/src/views/home-pathfinder.js), which imports
// mountPathfinder and reads the same tree from /lp/assets/pathfinder-data.json. It imports nothing, so either can load it.
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const ICONS = "/lp/assets/icons.svg";
const UI = {
  back: { en: "Back", es: "Atrás" },
  open: { en: "Open", es: "Abrir" },
  step: { en: "Step", es: "Paso" },
  choices: { en: "choices", es: "opciones" },
  ask: { en: "Ask", es: "Preguntar" },
};

// Luma, the family guide (lp/assets/luma). A step with `a` opens Luma right here on that topic instead of going to a
// page. The same URL the Practice Lab's family view imports, so both share one Luma.
let luma = null;
function openLuma(start, opener) {
  luma ||= import("/lp/assets/luma/luma.js").catch(() => null);
  return luma.then((m) => {
    if (m?.askLuma) return m.askLuma({ start, opener });
    if (m?.showLuma) return m.showLuma(); // an older cached luma.js: open Luma without the topic
    location.href = "/access-guide/families/luma/"; // Luma could not load here: its own page still works
  });
}
/** Take Luma away when the page that opened it goes away (the lab home before a student activity). */
export function closeLuma() {
  void luma?.then((m) => m?.hideLuma());
}

const inline = document.getElementById("pf-data");
if (inline) {
  const trees = JSON.parse(inline.textContent);
  const lang = () => document.documentElement.getAttribute("data-ui-lang") || "en";
  for (const card of document.querySelectorAll("[data-pf]")) {
    const redraw = mountPathfinder(card, trees[card.dataset.pf], { lang });
    document.addEventListener("lp:lang", () => redraw?.());
  }
}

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
  s.setAttribute("class", "fyw-ic");
  s.setAttribute("aria-hidden", "true");
  s.setAttribute("focusable", "false");
  const u = document.createElementNS("http://www.w3.org/2000/svg", "use");
  u.setAttribute("href", `${ICONS}#i-${name}`);
  s.append(u);
  return s;
}

/**
 * Draw one card's chart. `lang()` returns "en" or "es"; `prefix` goes before every page link (the lab uses it to
 * send eduwonderlab.com visitors to thelanguagepage.com, where these pages live). Returns a function that redraws
 * the current step, for a language change.
 */
export function mountPathfinder(card, tree, { lang = () => "en", prefix = "" } = {}) {
  const chart = card.querySelector("[data-fyw-chart]");
  if (!tree || !chart) return null;
  card.classList.add("is-live");
  const sr = el("p", { class: "fyw-sr", "aria-live": "polite" });
  card.append(sr);
  const path = []; // indexes into .k, one per step taken
  const L = (o) => (o ? o[lang()] || o.en : "");
  const nodeAt = (depth) => path.slice(0, depth).reduce((n, i) => n.k[i], tree);

  function render(focus) {
    const here = nodeAt(path.length);
    const chain = el("ol", { class: "fyw-path" });
    path.forEach((_, d) => {
      const n = nodeAt(d + 1);
      const b = el(
        "button",
        {
          type: "button",
          class: "fyw-node fyw-picked",
          "data-depth": d,
          "aria-label": `${L(nodeAt(d).q)} ${L(n.l)}`,
        },
        [
          svg(n.i),
          el("span", { class: "fyw-text" }, [
            el("span", { class: "fyw-name", text: L(n.l) }),
            n.s && el("span", { class: "fyw-sub", text: L(n.s) }),
          ]),
          el("span", { class: "fyw-edit", "aria-hidden": "true", text: "↺" }),
        ],
      );
      b.addEventListener("click", () => go(d));
      chain.append(el("li", {}, [b]));
    });

    const head = el("div", { class: "fyw-trail" });
    if (path.length) {
      const back = el("button", {
        type: "button",
        class: "fyw-back",
        "data-fyw-back": true,
        text: `← ${L(UI.back)}`,
      });
      back.addEventListener("click", () => go(path.length - 1));
      head.append(back);
    }

    const q = el("p", { class: "fyw-root", id: `pf-${card.dataset.pf}-q` }, [
      el("span", {
        class: "fyw-step",
        "aria-label": `${L(UI.step)} ${path.length + 1}`,
        text: String(path.length + 1),
      }),
      el("span", {
        class: "fyw-q",
        text: L(here.q) || L({ en: "Pick a page", es: "Elija una página" }),
      }),
    ]);

    const list = el("ul", { class: "fyw-branches", "aria-labelledby": q.id });
    here.k.forEach((n, i) => {
      const inner = [
        svg(n.i),
        el("span", { class: "fyw-text" }, [
          el("span", { class: "fyw-name", text: L(n.l) }),
          n.s && el("span", { class: "fyw-sub", text: L(n.s) }),
        ]),
      ];
      let node;
      if (n.a) {
        node = el("button", { type: "button", class: "fyw-node fyw-luma", "aria-haspopup": "dialog", "data-luma-topic": n.a }, [
          ...inner,
          el("span", { class: "fyw-go" }, [el("span", { class: "fyw-go-word", text: L(UI.ask) }), " ✦"]),
        ]);
        node.addEventListener("click", () => openLuma(n.a, node));
      } else if (n.h) {
        node = el("a", { class: "fyw-node fyw-leaf", href: prefix + n.h }, [
          ...inner,
          el("span", { class: "fyw-go" }, [
            el("span", { class: "fyw-go-word", text: L(UI.open) }),
            " →",
          ]),
        ]);
      } else {
        node = el("button", { type: "button", class: "fyw-node fyw-choice" }, [
          ...inner,
          el("span", { class: "fyw-chev", "aria-hidden": "true", text: "›" }),
        ]);
        node.addEventListener("click", () => {
          path.push(i);
          render("first");
        });
      }
      list.append(el("li", { class: n.a ? "is-leaf is-luma" : n.h ? "is-leaf" : "" }, [node]));
    });

    chart.replaceChildren(head, chain, q, list);
    card.classList.toggle("is-open", path.length > 0);
    if (!focus) return;
    sr.textContent = `${L(UI.step)} ${path.length + 1}: ${L(here.q)} (${here.k.length} ${L(UI.choices)})`;
    const target = focus === "first" ? list.querySelector(".fyw-node") : chart.querySelector(focus);
    setTimeout(() => target?.focus({ preventScroll: true }), reduce.matches ? 0 : 120);
    card.scrollIntoView?.({ block: "nearest", behavior: reduce.matches ? "auto" : "smooth" });
  }

  // Go back to the question at `depth` (0 = the first question); focus lands on the choice that was made there.
  function go(depth) {
    const was = path[depth];
    path.length = depth;
    render(`.fyw-branches > li:nth-child(${was + 1}) .fyw-node`);
  }

  card.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && path.length) {
      e.preventDefault();
      go(path.length - 1);
    }
  });
  render();
  return () => render();
}
