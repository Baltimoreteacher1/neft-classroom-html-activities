/**
 * Mission moments: the payoffs that make a finished check feel like part of a story.
 *
 *  - Test step: a three-frame "mission log". A frame unlocks after 2, 4 and 6 matching checks.
 *  - Revise step: the new request arrives as an incoming message from a named character.
 *  - Share step: a printable mission poster built from the student's own checked design and words.
 *
 * Mounted by studio.js after render (and again when a check or a text field changes). It never grades, stores
 * or fetches anything: every number on the poster is the live model's own rule text. A mission with no entry in
 * mission-story.mjs (Units 1 and 10) is left exactly as the Studio drew it.
 */
import { MISSION_STORY, unlockedCount } from "./mission-story.mjs";

const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const pick = (pair, lang) => (lang === "es" ? pair[1] : pair[0]);
const T = {
  log: ["Mission log", "Registro de la misión"],
  locked: ["Pass check {n} to unlock", "Pasa la comprobación {n} para desbloquear"],
  unlocked: ["Unlocked: {line}", "Desbloqueado: {line}"],
  incoming: ["Incoming message · {who}", "Mensaje entrante · {who}"],
  cleared: ["Mission cleared", "Misión cumplida"],
  posterLocked: [
    "Your mission poster is waiting. Pass all 6 checks to unlock it.",
    "Tu póster de la misión te espera. Pasa las 6 comprobaciones para desbloquearlo.",
  ],
  setting: ["Setting", "Escenario"],
  first: ["Design v1", "Diseño v1"],
  now: ["Design v2", "Diseño v2"],
  only: ["My design", "Mi diseño"],
  advice: ["My advice", "Mi consejo"],
  noAdvice: [
    "Write your recommendation in the box above and it appears here.",
    "Escribe tu recomendación en el cuadro de arriba y aparecerá aquí.",
  ],
  print: ["Print my poster", "Imprimir mi póster"],
  foot: [
    "Made in EduWonderLab Project Studio. Classroom numbers are simulated.",
    "Hecho en el Estudio de Proyectos de EduWonderLab. Los números del salón son simulados.",
  ],
};
const t = (key, lang, vars = {}) =>
  Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, v), pick(T[key], lang));

/** The three-frame log. `fresh` marks frames that unlocked since the last draw, so only they animate. */
export function reelHTML(story, passed, lang, previous = 0) {
  const open = unlockedCount(passed);
  const frames = story.unlocks
    .map((line, i) => {
      const on = i < open;
      const body = on ? t("unlocked", lang, { line: pick(line, lang) }) : t("locked", lang, { n: (i + 1) * 2 });
      return `<li class="${on ? "on" : ""} ${on && i >= previous ? "fresh" : ""}"><span class="reel-num" aria-hidden="true">${i + 1}</span><span>${esc(body)}</span></li>`;
    })
    .join("");
  return `<h3 class="reel-title">${esc(t("log", lang))}</h3><ol>${frames}</ol><p class="visually-hidden" role="status" data-reel-status></p>`;
}

/** The poster markup. `old` is the first saved design's rule text, or null when there is none to compare. */
export function posterHTML({ project, story, state, rule, old, passed, lang }) {
  if (passed < 6) return `<p class="poster-locked">${esc(t("posterLocked", lang))}</p>`;
  const claim = String(state.claim || "").trim().slice(0, 240);
  const design = old
    ? `<dt>${esc(t("first", lang))}</dt><dd>${esc(old)}</dd><dt>${esc(t("now", lang))}</dt><dd>${esc(rule)}</dd>`
    : `<dt>${esc(t("only", lang))}</dt><dd>${esc(rule)}</dd>`;
  return `<article class="poster" aria-label="${esc(project.title)}"><p class="poster-stamp">${esc(pick(story.stamp, lang))}</p><p class="eyebrow">${esc(t("cleared", lang))}</p><h3>${esc(project.title)}</h3>${state.choice ? `<p class="poster-setting"><strong>${esc(t("setting", lang))}:</strong> ${esc(state.choice)}</p>` : ""}<dl>${design}</dl><ol class="poster-log">${story.unlocks.map((line) => `<li>${esc(pick(line, lang))}</li>`).join("")}</ol><blockquote><strong>${esc(t("advice", lang))}</strong><br>${claim ? esc(claim) : `<em>${esc(t("noAdvice", lang))}</em>`}</blockquote><p class="poster-foot">${esc(t("foot", lang))}</p></article>`;
}

function printPoster(poster) {
  const root = document.createElement("div");
  root.id = "poster-print";
  root.innerHTML = poster.querySelector(".poster")?.outerHTML || "";
  document.body.append(root);
  document.body.classList.add("print-poster");
  const done = () => {
    root.remove();
    document.body.classList.remove("print-poster");
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  window.print();
}

let announced = 0;
/** Draw (or refresh) this mission's moments. `p` is the Studio's progress object; `modelOf` returns a model for a design. */
export function mountMoments({ project, state, p, modelOf, host }) {
  const story = MISSION_STORY[project.id];
  if (!story || !host) return;
  const lang = state.lang === "es" ? "es" : "en";

  const meter = host.querySelector(".checkpoint-meter");
  if (meter) {
    let reel = host.querySelector("#mission-reel");
    if (!reel) {
      reel = document.createElement("section");
      reel.id = "mission-reel";
      reel.className = "mission-reel";
      reel.setAttribute("aria-label", t("log", lang));
      meter.after(reel);
      announced = unlockedCount(p.passed);
      reel.innerHTML = reelHTML(story, p.passed, lang, announced);
    } else {
      const now = unlockedCount(p.passed);
      reel.innerHTML = reelHTML(story, p.passed, lang, announced);
      if (now > announced) {
        const line = pick(story.unlocks[now - 1], lang);
        reel.querySelector("[data-reel-status]").textContent = t("unlocked", lang, { line });
        const card = document.activeElement?.closest?.(".check-card");
        if (card && host.contains(card)) {
          host.querySelectorAll(".unlock-pop").forEach((old) => old.remove());
          const pop = document.createElement("p");
          pop.className = "unlock-pop";
          pop.setAttribute("aria-hidden", "true"); // The log's status line already says it aloud.
          pop.textContent = `★ ${line}`;
          card.querySelector(".feedback")?.after(pop);
        }
      }
      announced = now;
    }
  }

  const eyebrow = host.querySelector(".mission-update .eyebrow");
  if (eyebrow) eyebrow.textContent = t("incoming", lang, { who: pick(story.crew, lang) });

  const footer = host.querySelector(".stage-footer");
  if (state.stage === 4 && footer) {
    let poster = host.querySelector("#mission-poster");
    if (!poster) {
      poster = document.createElement("section");
      poster.id = "mission-poster";
      poster.className = "card mission-poster";
      footer.before(poster);
      poster.addEventListener("click", (event) => {
        if (event.target.closest("[data-print-poster]")) printPoster(poster);
      });
    }
    const old = state.baseline ? modelOf(state.baseline.design).rule : null;
    poster.innerHTML = `${posterHTML({ project, story, state, rule: p.m.rule, old: old && old !== p.m.rule ? old : null, passed: p.passed, lang })}${p.passed >= 6 ? `<p class="actions"><button type="button" class="secondary" data-print-poster>${esc(t("print", lang))}</button></p>` : ""}`;
  } else {
    host.querySelector("#mission-poster")?.remove();
  }
}
