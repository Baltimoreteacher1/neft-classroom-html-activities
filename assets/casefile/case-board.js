// Case File evidence board for language learning (Explain: claim, evidence, reasoning).
// The student pins clues; the board answers with meaning: a red string connects a clue that supports the claim and says
// why, a grey dashed string says why a clue does not. The student always decides what stays pinned. No scores are stored.
import { CASES, LEVELS } from "./language-cases.mjs";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const UI = {
  en: {
    level: "Support level",
    pin: "Pin this clue",
    unpin: "Unpin",
    claim: "Claim",
    board: "Evidence board",
    say: "Say it",
    check: "Check",
    ok: "That works.",
    again: "Look at the board again.",
    fewer: "Try with fewer supports",
    watch: "Listen",
    slow: "Slower",
    all: "Both supports are pinned. Now say it.",
    lang: "Español",
    noteTitle: "Practice, not an official test item.",
  },
  es: {
    level: "Nivel de apoyo",
    pin: "Fijar esta pista",
    unpin: "Quitar",
    claim: "Afirmación",
    board: "Tablero de evidencia",
    say: "Dilo",
    check: "Revisar",
    ok: "Eso funciona.",
    again: "Mira el tablero otra vez.",
    fewer: "Intentar con menos apoyos",
    watch: "Escuchar",
    slow: "Más lento",
    all: "Las dos pistas clave están fijadas. Ahora dilo.",
    lang: "English",
    noteTitle: "Práctica, no es un ítem de examen oficial.",
  },
};
const h = (tag, attrs = {}, kids = []) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs))
    k === "text" ? (n.textContent = v) : n.setAttribute(k, v);
  for (const c of [].concat(kids)) n.append(c);
  return n;
};
const NS = "http://www.w3.org/2000/svg";
const PIC = {
  soil: '<rect x="6" y="14" width="48" height="26" fill="#7a5233"/><path d="M12 18l8 8-5 6M34 16l6 10-6 8M46 20l-4 8" stroke="#3b2814" stroke-width="2" fill="none"/>',
  can: '<path d="M14 40h28l-4-18H18z" fill="#9aa3ad" stroke="#18181c" stroke-width="2"/><path d="M42 26l12-8" stroke="#18181c" stroke-width="3"/><circle cx="26" cy="32" r="2" fill="#fff"/>',
  sun: '<circle cx="30" cy="26" r="10" fill="#ecd628" stroke="#18181c" stroke-width="2"/><path d="M30 6v6M30 40v6M10 26h6M44 26h6M16 12l4 4M44 12l-4 4" stroke="#18181c" stroke-width="2"/>',
  sign: '<rect x="12" y="10" width="36" height="22" fill="#2c3e63" stroke="#18181c" stroke-width="2"/><path d="M30 32v12" stroke="#18181c" stroke-width="3"/>',
};

export function mountCaseBoard(host, caseId = "wilted-plant", opts = {}) {
  const C = CASES[caseId];
  let lang = opts.lang === "es" ? "es" : "en";
  let level = opts.level || 1;
  let slow = false;
  const pinned = new Set();
  const T = (v) => v[lang];
  const U = () => UI[lang];
  let audio = null;
  const speak = (key) => {
    if (!opts.audioBase) return;
    audio?.pause();
    try {
      audio = new Audio(`${opts.audioBase}/case-${caseId}.${lang}.${key}.mp3`);
      audio.playbackRate = slow ? 0.8 : 1;
      audio.play().catch(() => {});
    } catch {}
  };

  host.classList.add("cf-card", "cf-board");
  host.dataset.band = "6-8";
  const status = h("p", { class: "cf-caption", role: "status", "aria-live": "polite" });
  const wrap = h("div", { class: "cb-wrap" });
  const strings = document.createElementNS(NS, "svg");
  strings.setAttribute("class", "cb-strings");
  strings.setAttribute("aria-hidden", "true");
  const claim = h("div", { class: "cb-claim" });
  const grid = h("div", { class: "cb-grid" });
  wrap.append(strings, claim, grid);
  const sayBox = h("div", { class: "cb-say" });
  const bar = h("div", { class: "cf-bar" });
  host.append(
    h("p", { class: "cf-help", text: "" }),
    h("div", { class: "cb-title" }),
    wrap,
    status,
    sayBox,
    bar,
  );
  const help = host.firstChild,
    title = host.children[1];

  const clueText = (c) => (level === 1 ? T(c.word) : T(c.sentence));

  function drawStrings() {
    strings.replaceChildren();
    const w = wrap.getBoundingClientRect();
    strings.setAttribute("viewBox", `0 0 ${w.width} ${w.height}`);
    const cr = claim.getBoundingClientRect();
    for (const id of pinned) {
      const btn = grid.querySelector(`[data-clue="${id}"]`);
      if (!btn) continue;
      const clue = C.clues.find((c) => c.id === id);
      const r = btn.getBoundingClientRect();
      const x1 = r.left + r.width / 2 - w.left,
        y1 = r.top - w.top,
        x2 = cr.left + cr.width / 2 - w.left,
        y2 = cr.bottom - w.top;
      const ln = document.createElementNS(NS, "line");
      const good = clue.role !== "unrelated";
      for (const [k, v] of Object.entries({
        x1,
        y1,
        x2,
        y2,
        stroke: good ? "#b2181e" : "#6b6b6b",
        "stroke-width": good ? 4 : 3,
        "stroke-linecap": "round",
        "stroke-dasharray": good ? (clue.role === "context" ? "10 6" : "0") : "3 7",
      }))
        ln.setAttribute(k, v);
      strings.append(ln);
      if (!reduced() && !ln.dataset.done && good)
        ln.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
    }
  }

  function render() {
    title.textContent = `${T(C.title)} · ${T(C.question)}`;
    help.textContent = U().noteTitle;
    claim.replaceChildren(h("strong", { text: `${U().claim}: ` }), T(C.claim));
    grid.replaceChildren(
      ...C.clues.map((c) => {
        const on = pinned.has(c.id);
        const svg = `<svg viewBox="0 0 60 50" width="60" height="50" aria-hidden="true">${PIC[c.pic]}</svg>`;
        const b = h("button", {
          type: "button",
          class: "cb-clue",
          "data-clue": c.id,
          "aria-pressed": String(on),
        });
        b.innerHTML = `${svg}<span>${clueText(c).replace(/</g, "&lt;")}</span><em>${on ? U().unpin : U().pin}</em>`;
        b.addEventListener("click", () => toggle(c));
        return b;
      }),
    );
    bar.replaceChildren(
      ...LEVELS.map((l) => {
        const b = h("button", {
          type: "button",
          class: "cf-btn",
          "aria-pressed": String(l.id === level),
          text: `${l.id}. ${T(l.name)}`,
        });
        b.addEventListener("click", () => ((level = l.id), render()));
        return b;
      }),
      (() => {
        const b = h("button", {
          type: "button",
          class: "cf-btn",
          "aria-pressed": String(slow),
          text: U().slow,
        });
        b.addEventListener("click", () => ((slow = !slow), render()));
        return b;
      })(),
      (() => {
        const b = h("button", { type: "button", class: "cf-btn", text: U().lang });
        b.addEventListener("click", () => ((lang = lang === "en" ? "es" : "en"), render()));
        return b;
      })(),
    );
    bar.setAttribute("aria-label", U().level);
    requestAnimationFrame(drawStrings);
    renderSay();
  }

  function toggle(c) {
    if (pinned.has(c.id)) {
      pinned.delete(c.id);
      status.textContent = "";
    } else {
      pinned.add(c.id);
      status.textContent = T(c.link);
      speak(c.id);
    }
    render();
    grid.querySelector(`[data-clue="${c.id}"]`)?.focus();
    if (C.clues.filter((x) => x.role === "supports").every((x) => pinned.has(x.id)))
      status.textContent += ` ${U().all}`;
  }

  function renderSay() {
    sayBox.replaceChildren();
    const ready = C.clues.filter((x) => x.role === "supports").every((x) => pinned.has(x.id));
    if (!ready) return;
    const S = C.say[level];
    const out = h("p", { class: "cf-caption", role: "status", "aria-live": "polite" });
    sayBox.append(h("h4", { text: U().say }));
    if (level < 3) {
      const sel = h("select", { "aria-label": level === 1 ? T(S.frame) : T(S.frame) });
      sel.append(h("option", { value: "", text: "…" }));
      S.options.forEach((o, i) => sel.append(h("option", { value: String(i), text: T(o.t) })));
      const line =
        level === 1 ? [T(S.frame), " ", sel, "."] : [T(S.frame), " ", sel, " ", T(S.tail)];
      const check = h("button", { type: "button", class: "cf-btn cf-primary", text: U().check });
      check.addEventListener("click", () => {
        const o = S.options[Number(sel.value)];
        out.textContent = !sel.value
          ? ""
          : o.ok
            ? `${U().ok} ${level < 3 ? U().fewer + "?" : ""}`
            : U().again;
      });
      sayBox.append(h("p", {}, line), check, out);
    } else {
      const ta = h("textarea", { rows: "4", "aria-label": T(S.prompt) });
      sayBox.append(
        h("p", { text: T(S.prompt) }),
        ta,
        ...S.checks.map((c) =>
          h("label", { class: "cb-check" }, [h("input", { type: "checkbox" }), ` ${T(c)}`]),
        ),
        out,
      );
      sayBox.onchange = () => {
        out.textContent =
          [...sayBox.querySelectorAll("input:checked")].length === S.checks.length ? T(C.done) : "";
      };
    }
  }

  const ro = new ResizeObserver(drawStrings);
  ro.observe(wrap);
  render();
  return {
    destroy() {
      ro.disconnect();
      audio?.pause();
      host.textContent = "";
    },
  };
}
