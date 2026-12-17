// Bridge City festivals (flag memorable_festivals) and characters that grow (flag memorable_growing_characters): the screens.
//   /path/<band>/festival         the festival calendar
//   /path/<band>/festival/<id>    one festival: what it is, a short story, the greeting wall
//   /path/<band>/remember         the friends through the years, and the "remember me?" story
// Everything is on this device. The two stories play in a small player of their own: they are not Path episodes, so they never
// touch the ledger, the stones or the independent-work record. A finished story is remembered as a "seen" mark in moments.js.
import { BASE, announce, html, raw, toHtml } from "../util.js";
import { i18nFor } from "../i18n.js";
import { speak } from "../speech.js";
import { person } from "./art-cast.js";
import { at, circle, frame, line, path, INK, NO } from "./art-core.js";
import { propSVG } from "./art-props.js";
import { PATH_BANDS, judgeLine, judgeTask } from "./model.js";
import { activeOn, cameUpFrom, movedUpFrom, shownWindow, wallOf } from "./festivals.js";
import { loadMoments, localDay, markSeen, saveMoments, wasSeen } from "./moments.js";
import { panelHTML } from "./player.js";
import { linesOf, loadCity } from "./state.js";
import { helpsFor, lineHTML, pick, str, taskHTML } from "./task-ui.js";
import { pathHref } from "./load.js";

// ── data ─────────────────────────────────────────────────────────────────────
const cache = new Map();
const get = (file) => {
  if (!cache.has(file)) {
    const p = fetch(`${BASE}/content/city/${file}`, { cache: "no-cache" }).then((r) => {
      if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`);
      return r.json();
    });
    cache.set(file, p);
    p.catch(() => cache.delete(file));
  }
  return cache.get(file);
};
export const loadFestivals = () => get("festivals.json");
export const loadFestivalEpisodes = () => get("festival-episodes.json");
export const loadRemember = () => get("remember.json");

const fmt = (I, day) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString(I.mode === "es" ? "es" : "en-US", {
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
const festival = (cal, id) => cal.festivals.find((f) => f.id === id);

// ── decoration: the city art kit, hung over the map ───────────────────────────
/** Bunting across the top of the city map and the festival's own props at the four corners. Decorative; the words sit beside it. */
export function decorSVG(f, { strip = false } = {}) {
  const cols = f.decor.bunting;
  let s = line("M0 18Q240 70 480 24T960 18", INK, 3);
  for (let i = 0; i < 16; i++) {
    const x = 30 + i * 59;
    const y = 18 + Math.sin(i / 2.4) * 22 + 22;
    s += path(`M${x - 13} ${y}L${x + 13} ${y}L${x} ${y + 30}z`, cols[i % cols.length]);
  }
  // On the map the props sit at the four corners; on the festival page they stand in a row under the bunting.
  const spots = strip ? f.decor.props.map((_, i) => [150 + i * (660 / Math.max(1, f.decor.props.length - 1 || 1)), 170]) : [[306, 196], [650, 200], [306, 470], [660, 474]];
  f.decor.props.slice(0, 4).forEach((p, i) => (s += at(spots[i][0], spots[i][1], propSVG(p), strip ? 1.6 : 0.7)));
  return strip ? frame(960, 250, s, "bc-fest-art") : frame(960, 560, s, "bc-fest-art");
}

/** The festival banner in the city: what is near, a link, and nothing that counts down. */
export function bannerHTML(I, band, f, phase) {
  const words = {
    soon: [`${f.name[0]} is coming.`, `Viene ${f.name[1]}.`],
    now: [`${f.name[0]} is here.`, `Ya llegó ${f.name[1]}.`],
    just: [`${f.name[0]} was just here.`, `Hace poco fue ${f.name[1]}.`],
  }[phase];
  return html`<section class="bc-fest" data-bc-fest="${f.id}" aria-labelledby="bcFest-${f.id}">
    <h2 id="bcFest-${f.id}">${I.T(...words)}</h2>
    <p>
      <a class="btn btn-secondary" href="${pathHref(band, `festival/${f.id}`)}"
        >${I.T("See the festival", "Ver la fiesta")}</a
      >
    </p>
  </section>`;
}
export const rememberBannerHTML = (I, band) =>
  html`<section class="bc-fest bc-remember-banner" data-bc-remember aria-labelledby="bcRem">
    <h2 id="bcRem">${I.T("Tilo asks: remember me?", "Tilo pregunta: ¿te acuerdas de mí?")}</h2>
    <p>
      ${I.T("You moved up. The friends are older now.", "Subiste de nivel. Los amigos ahora son mayores.")}
    </p>
    <p>
      <a class="btn btn-secondary" href="${pathHref(band, "remember")}"
        >${I.T("Say hello again", "Saludar otra vez")}</a
      >
    </p>
  </section>`;

/** City screen: festival banner and decoration, and the remember-me banner. Loads only what a flag turned on. */
export async function mountCity(root, ctx, I, flags, token) {
  const host = root.querySelector(".bc-city");
  const map = root.querySelector(".bc-map");
  if (!host || !map) return;
  const { band } = ctx.route;
  const today = localDay(new Date());
  const extras = [];
  if (flags.memorable_festivals) {
    const cal = await loadFestivals();
    const act = activeOn(cal, today).sort(
      (a, b) => (a.phase === "now" ? -1 : 1) - (b.phase === "now" ? -1 : 1),
    )[0];
    if (act && token()) {
      const f = festival(cal, act.id);
      extras.push(toHtml(bannerHTML(I, band, f, act.phase)));
      map.style.position = "relative";
      map.insertAdjacentHTML(
        "beforeend",
        `<div class="bc-fest-decor" data-bc-decor="${f.id}" aria-hidden="true">${decorSVG(f)}</div>`,
      );
    }
  }
  if (
    flags.memorable_growing_characters &&
    movedUpFrom(loadCity(), band, loadMoments().seen) &&
    token()
  )
    extras.push(toHtml(rememberBannerHTML(I, band)));
  if (extras.length && token()) map.insertAdjacentHTML("beforebegin", extras.join(""));
}

// ── the festival pages ────────────────────────────────────────────────────────
function listHTML(I, band, cal) {
  const day = localDay(new Date());
  const rows = cal.festivals
    .map((f) => ({ f, w: shownWindow(f, day) }))
    .sort((a, b) => (a.w?.start || "").localeCompare(b.w?.start || ""));
  return html`<div class="bc bc-festivals">
    ${back(I, band)}
    <h1 tabindex="-1" data-bc-focus>
      ${I.T("Festivals in Bridge City", "Fiestas en Ciudad Puente")}
    </h1>
    <p>
      ${I.T("Families in the city celebrate in many ways. Each festival here has a short story and a wall of greetings. They stay open all year.", "Las familias de la ciudad celebran de muchas maneras. Cada fiesta tiene una historia corta y un muro de saludos. Quedan abiertas todo el año.")}
    </p>
    <ul class="bc-fest-list" role="list">
      ${rows.map(
        ({ f, w }) =>
          html`<li>
            <a href="${pathHref(band, `festival/${f.id}`)}"
              ><strong>${pick(I, f.name)}</strong
              >${w ? html` <span class="bc-small">${fmt(I, w.start)}</span>` : ""}</a
            >
          </li>`,
      )}
    </ul>
  </div>`;
}
const back = (I, band) =>
  html`<p class="bc-back">
    <a class="btn small" href="${pathHref(band)}"
      >${I.T("Back to the city", "Volver a la ciudad")}</a
    >
  </p>`;

/** The wall: only greetings that cite a source and carry a review note. Withheld ones are not mentioned. */
export function wallHTML(I, f) {
  const wall = wallOf(f);
  return html`<section class="bc-wall" aria-labelledby="bcWall">
    <h2 id="bcWall">${I.T("Greeting wall", "Muro de saludos")}</h2>
    ${
      wall.length
        ? html`<ul class="bc-greetings" role="list">
            ${wall.map(
              (g) =>
                html`<li class="bc-greeting">
                  <p
                    class="bc-greeting-text"
                    lang="${g.lang}"
                    ${g.dir ? raw(`dir="${g.dir}"`) : ""}
                  >
                    ${g.text}
                  </p>
                  ${g.roman ? html`<p class="bc-small" lang="und-Latn">${g.roman}</p>` : ""}
                  <p>${pick(I, g.meaning)}</p>
                  <details>
                    <summary class="bc-small">
                      ${I.T("Where this comes from", "De dónde viene")}
                    </summary>
                    <p class="bc-small">
                      ${I.T("Source:", "Fuente:")} ${g.source.title}. “${g.source.quote}”
                      (${g.source.checked}).
                    </p>
                    <p class="bc-small">${g.review}</p>
                  </details>
                </li>`,
            )}
          </ul>`
        : html`<p class="bc-empty">
            ${I.T("The greetings for this festival are still being checked. They will appear when a source and a review note are in place.", "Los saludos de esta fiesta todavía se están revisando. Aparecerán cuando tengan fuente y nota de revisión.")}
          </p>`
    }
  </section>`;
}

export function festivalHTML(I, base, cal, id, ep) {
  const { band } = base;
  const f = festival(cal, id);
  if (!f) return listHTML(I, band, cal);
  const w = shownWindow(f, localDay(new Date()));
  const seen = wasSeen(loadMoments(), `festival:${id}`);
  return html`<div class="bc bc-festival" data-festival="${id}">
    ${back(I, band)}
    <h1 tabindex="-1" data-bc-focus>${pick(I, f.name)}</h1>
    ${w ? html`<p class="bc-small">${I.T(`Starts ${fmt(I, w.start)}${f.days > 1 ? `, for ${f.days} days` : ""}.`, `Empieza el ${fmt(I, w.start)}${f.days > 1 ? `, por ${f.days} días` : ""}.`)}${f.rule.kind === "table" && id === "eid-al-fitr" ? " " + I.T("The date depends on the moon and can move by a day or two.", "La fecha depende de la luna y puede moverse uno o dos días.") : ""}</p>` : ""}
    <div class="bc-pic bc-fest-hero" aria-hidden="true">${raw(decorSVG(f, { strip: true }))}</div>
    <p>${pick(I, f.about)}</p>
    <section aria-labelledby="bcFestStory">
      <h2 id="bcFestStory">${I.T("A short story", "Una historia corta")}</h2>
      ${seen ? html`<p class="bc-small">${I.T("You have read this one. You can read it again.", "Ya leíste esta. Puedes leerla otra vez.")}</p>` : ""}
      <div data-bc-stage>${miniHTML(I)}</div>
    </section>
    ${wallHTML(I, f)}
    <p class="bc-small">${I.T("Sources and review:", "Fuentes y revisión:")} ${f.review}</p>
    <p>
      <a class="btn" href="${pathHref(band, "festival")}"
        >${I.T("All festivals", "Todas las fiestas")}</a
      >
    </p>
  </div>`;
}

// ── characters that grow ──────────────────────────────────────────────────────
const FRIENDS = ["amara", "mateo", "linh", "yusuf", "nia"];
/** One friend at one band, standing on a ground line. Skin, hair and clothes never change; height and build do. */
const figureSVG = (who, age) =>
  frame(110, 190, at(55, 184, person(who, "stand", { age })), "bc-grow-art");

export function growthHTML(I, band, cast) {
  return html`<section class="bc-grow" aria-labelledby="bcGrow">
    <h2 id="bcGrow">${I.T("The friends through the years", "Los amigos a través de los años")}</h2>
    ${FRIENDS.map((who) => {
      const f = cast.friends[who];
      return html`<article class="bc-grow-friend">
        <h3>${f.name}</h3>
        <p>${pick(I, f.trait)}</p>
        <p class="bc-small">${pick(I, f.k1)}</p>
        <ol class="bc-grow-row" role="list">
          ${PATH_BANDS.map(
            (b) =>
              html`<li class="${b === band ? "is-here" : ""}">
                <span
                  class="bc-pic"
                  role="img"
                  aria-label="${I.S(`${f.name}, ${cast.bands[b].age[0]} years old`, `${f.name}, ${cast.bands[b].age[1]}`)}"
                  >${raw(figureSVG(who, b))}</span
                >
                <span class="bc-small"
                  >${I.T(`${cast.bands[b].age[0]} years`, cast.bands[b].age[1])}${b === band ? html` <strong>${I.T("(you are here)", "(aquí estás)")}</strong>` : ""}</span
                >
              </li>`,
          )}
        </ol>
      </article>`;
    })}
    <ul class="bc-grow-jobs" role="list">
      ${PATH_BANDS.map((b) => html`<li><strong>${I.T(`Ages ${cast.bands[b].age[0]}.`, `${cast.bands[b].age[1]}.`)}</strong> ${pick(I, cast.bands[b].job)}</li>`)}
    </ul>
  </section>`;
}

/** What Tilo remembers about this learner's own earlier band: their last sentence there, when there is one. */
export function memoryHTML(I, from) {
  const last =
    from &&
    linesOf(loadCity(), from)
      .filter((l) => !l.spoken)
      .at(-1);
  return last
    ? html`<blockquote class="bc-mine" lang="en">
        <span class="bc-small"
          >${I.T("Tilo remembers what you wrote before:", "Tilo recuerda lo que escribiste antes:")}</span
        >
        ${last.line}
      </blockquote>`
    : "";
}

export function rememberHTML(I, base, rem, ep) {
  const { band } = base;
  const from = cameUpFrom(loadCity(), band);
  return html`<div class="bc bc-remember" data-band="${band}">
    ${back(I, band)}
    <h1 tabindex="-1" data-bc-focus>${I.T("Remember me?", "¿Te acuerdas de mí?")}</h1>
    ${memoryHTML(I, from)}
    ${
      ep
        ? html`<section aria-labelledby="bcRemStory">
            <h2 id="bcRemStory">${I.T("A short story", "Una historia corta")}</h2>
            <div data-bc-stage>${miniHTML(I)}</div>
          </section>`
        : html`<p>
            ${I.T("You are in the first band. The friends are five or six years old here. Come back when you move up and they will say hello.", "Estás en el primer nivel. Aquí los amigos tienen cinco o seis años. Vuelve cuando subas de nivel y te van a saludar.")}
          </p>`
    }
    ${growthHTML(I, band, rem.cast)}
  </div>`;
}

// ── the small player: panels, one closed question, the learner's own line, a result, a goodbye ───
let M = null;
const fresh = () => ({
  help: new Set(),
  answer: null,
  tried: new Set(),
  hint: null,
  text: "",
  checks: new Set(),
  said: false,
  heard: false,
  tries: 0,
});
export function openMini(kind, ep, band, key) {
  M = { kind, ep, band, key, i: 0, path: "", task: fresh(), line: fresh() };
}
export const closeMini = () => {
  M = null;
};
const steps = () => [
  ...M.ep.open.map((p) => ({ k: "panel", p })),
  { k: "task" },
  { k: "line" },
  ...(M.path ? [...M.ep[M.path], ...M.ep.end].map((p) => ({ k: "panel", p })) : []),
  ...(M.path ? [{ k: "done" }] : []),
];
/** The length of the whole story, counted for the branch it is on (the strong branch before the learner has chosen). */
const total = () => M.ep.open.length + 2 + (M.ep[M.path || "strong"].length + M.ep.end.length) + 1;
const cur = () => steps()[M.i];
const scr = () => (cur().k === "task" ? M.task : M.line);

export function miniHTML(I) {
  if (!M) return "";
  const st = cur();
  const s = scr();
  const ep = M.ep;
  let body;
  if (st.k === "panel") body = panelHTML(I, st.p, M.band, { stage: 2, extra: 6 });
  else if (st.k === "done")
    body = html`<div class="bc-done">
      <h2 tabindex="-1" data-bc-focus>
        ${M.kind === "festival" ? I.T("Thank you for visiting.", "Gracias por la visita.") : I.T("Good to see you again.", "Qué bueno verte otra vez.")}
      </h2>
      ${M.line.text ? html`<blockquote class="bc-mine" lang="en">${M.line.text}</blockquote>` : ""}
      <p class="bc-small">
        ${I.T("This story is not part of your Path and is not saved as practice.", "Esta historia no es parte de tu Camino ni se guarda como práctica.")}
      </p>
      <p class="bc-go">
        <a
          class="btn btn-primary"
          href="${M.kind === "festival" ? pathHref(M.band, "festival") : pathHref(M.band)}"
          >${M.kind === "festival" ? I.T("All festivals", "Todas las fiestas") : I.T("Back to the city", "Volver a la ciudad")}</a
        >
      </p>
    </div>`;
  else {
    const src = st.k === "task" ? ep.task : ep.line;
    const offers = helpsFor(ep, st.k).filter(([k]) => !s.help.has(k));
    body = html`<div class="bc-work-screen">
      <h2 tabindex="-1" data-bc-focus>${pick(I, src.ask)}</h2>
      <p class="bc-hint" role="status" ${s.hint ? "" : raw("hidden")}>
        ${s.hint ? html`<strong>${I.T("The story waits for you.", "La historia te espera.")}</strong> ${pick(I, s.hint)}` : ""}
      </p>
      ${st.k === "task" ? taskHTML(I, ep, s) : lineHTML(I, ep, s)}
      ${offers.length ? html`<div class="bc-helps">${offers.map(([k, t]) => html`<button type="button" class="btn small" data-bc="help" data-v="${k}" data-fk="help-${k}">${pick(I, t)}</button> `)}</div>` : ""}
    </div>`;
  }
  return html`<div class="bc-play bc-mini" data-kind="${st.k}">
    <p class="bc-small">
      ${I.T(`Part ${M.i + 1} of ${total()}`, `Parte ${M.i + 1} de ${total()}`)}
    </p>
    ${body}
    ${st.k === "done" ? "" : html`<div class="bc-nav">${M.i ? html`<button type="button" class="btn" data-bc="back" data-fk="back">${I.T("Back", "Atrás")}</button>` : ""}${st.k === "panel" ? html`<button type="button" class="btn btn-primary btn-big" data-bc="next" data-fk="next">${I.T("Next", "Siguiente")}</button>` : ""}</div>`}
  </div>`;
}

function paint(root, ctx, focus = "") {
  const stage = root.querySelector("[data-bc-stage]");
  if (!stage) return;
  stage.innerHTML = toHtml(miniHTML(i18nFor(ctx)));
  const to =
    (focus && stage.querySelector(`[data-fk="${CSS.escape(focus)}"]`)) ||
    stage.querySelector("[data-bc-focus]");
  to?.focus({ preventScroll: Boolean(focus) });
}

function finish(path) {
  M.path = path;
  const m = loadMoments();
  saveMoments(markSeen(m, M.key));
}
function miss(root, ctx, hint, focus) {
  const s = scr();
  s.hint = hint;
  s.tries++;
  paint(root, ctx, focus);
  announce(
    `${i18nFor(ctx).S("The story waits for you.", "La historia te espera.")} ${str(i18nFor(ctx), hint)}`,
    { toast: false },
  );
}
const say = (text) => void speak([text], { lang: "en-US" });

/** Click handler for the two stories. Returns true when the click was one of ours. */
export function miniClick(e, ctx, root) {
  const b = e.target.closest?.("[data-bc]");
  if (!b || !M || !root.querySelector("[data-bc-stage]")) return false;
  if (b.getAttribute("aria-disabled") === "true") {
    announce(i18nFor(ctx).S("Finish your answer first.", "Primero termina tu respuesta."));
    return true;
  }
  const v = b.dataset.v;
  const s = scr();
  const ep = M.ep;
  const go = (i, focus) => (
    (M.i = Math.max(0, Math.min(steps().length - 1, i))),
    paint(root, ctx, focus),
    true
  );
  switch (b.dataset.bc) {
    case "next":
      return go(M.i + 1);
    case "back":
      return go(M.i - 1);
    case "help":
      s.help.add(v);
      paint(root, ctx, `help-${v}`);
      return true;
    case "answer": {
      const r = judgeTask(ep.task, v);
      if (r.ok) return go(M.i + 1);
      s.tried.add(v);
      miss(root, ctx, r.hint, `o-${v}`);
      return true;
    }
    case "line": {
      const r = judgeLine(ep.line, v);
      if (r.path === "hint") {
        s.tried.add(v);
        miss(root, ctx, r.hint || ep.line.hint, `o-${v}`);
        return true;
      }
      M.line.text = ep.line.options.find((o) => o.id === v).t[0];
      finish(r.path);
      return go(M.i + 1);
    }
    case "send": {
      const r = judgeLine(ep.line, s.text);
      if (r.path === "hint") {
        miss(root, ctx, r.hint || ep.line.hint, "send");
        return true;
      }
      M.line.text = s.text.trim();
      finish(r.path);
      return go(M.i + 1);
    }
    case "hear": {
      const k = b.dataset.key || "";
      const o = k.startsWith("l-")
        ? ep.line.options?.find((x) => `l-${x.id}` === k)
        : ep.task.options?.find((x) => `t-${x.id}` === k);
      if (o) say(o.t[0]);
      return true;
    }
    case "clip":
      return true;
    default:
      return false;
  }
}
/** Typing updates the learner's text in place, so the caret never jumps. */
export function miniInput(e, root) {
  if (!M || !e.target.matches?.("[data-bc-text]")) return;
  M.line.text = e.target.value;
  root
    .querySelector('[data-bc="send"]')
    ?.[M.line.text.trim() ? "removeAttribute" : "setAttribute"]("aria-disabled", "true");
}
