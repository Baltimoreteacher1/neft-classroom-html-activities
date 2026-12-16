// The Artwork You Can't See: the curator challenge of the Art Museum Tour.
//   /art-museum/curator/<artwork>?grades=<band>&step=look|describe|revise   notice, describe, revise
//   /art-museum/exhibit/<artwork>?grades=<band>                            curate: pair a second work, write the label
// The learner describes one detail to Imani, a (fictional, scripted) visitor who is blind and makes raised-line
// drawings. She draws exactly what the choices say, asks one question that depends on them, and the learner revises.
// Rules: src/art-museum/curator-model.js. Saved in the tour's own per-band key. Nothing the learner writes or says
// is ever sent anywhere.
import { creditLine, challengeHref, CURATOR_TITLES, exhibitHref, homeHref, leadFor, teachHref, transferFor } from "../art-museum/curator-catalog.js";
import { AUDIENCES, SECONDS } from "../art-museum/curator-data.js";
import {
  changed,
  cleanSlots,
  describe,
  detailOf,
  followUp,
  heardFrom,
  labelFields,
  labelMissing,
  labelParts,
  missingFirst,
  planFor,
  secondsFor,
  visitorTakes,
  workOf,
} from "../art-museum/curator-model.js";
import { curatorWork, STEPS, withCurator } from "../art-museum/curator-state.js";
import { completeQuest } from "../art-museum/play-model.js";
import { characterHTML } from "../ui/character-state.js";
import { html, raw, toHtml } from "../util.js";
import {
  artMarkup,
  cropHTML,
  drawingHTML,
  evidenceHTML,
  factsHTML,
  fieldHTML,
  labelCardHTML,
  pairEvidenceHTML,
  pairPickHTML,
  rehearseHTML,
  sentenceHTML,
  slotHTML,
  stageHTML,
} from "./art-museum-curator-parts.js";
import { openZoom } from "./art-museum-zoom.js";

const STEP_COPY = {
  look: ["Notice", "Observa"],
  describe: ["Describe", "Describe"],
  revise: ["Revise", "Mejora"],
  curate: ["Curate", "Arma"],
};
const recKey = (id) => `art-museum:curator:${id}`;
const stepHref = (band, id, step) => (step === "curate" ? exhibitHref(band, id) : challengeHref(band, id, step));

// Screen state that is not worth saving: what the parser was unsure of, the message shown, the open folds.
let ui = null;
const freshUi = (key) => ({ key, unsure: [], heard: "", msg: "", open: new Set() });

/** The artwork a route asks for, or the band's own first artwork. */
export function curatorRoute(ctx, band) {
  const work = workOf(ctx.route.sub) || workOf(leadFor(band));
  const asked = new URLSearchParams(location.search).get("step");
  const step = ctx.route.id === "exhibit" ? "curate" : ["look", "describe", "revise"].includes(asked) ? asked : "look";
  return { work, step };
}

const isSolo = (band, work) => transferFor(band) === work.id;
/** Independent work starts with the lightest support; asking for help is always one tap and never a penalty. */
const supportTier = (band, work, entry, tier) => (isSolo(band, work) && !entry.helped ? 1 : tier);

const fold = (id, title, body) =>
  html`<details class="cu-fold" data-cu-fold="${id}" ${ui.open.has(id) ? raw("open") : ""}><summary>${title}</summary><div>${body}</div></details>`;

const imani = (I, state, en, es) =>
  characterHTML(I, { id: "cu-imani", name: "Imani", role: "Museum visitor. She is blind and makes raised-line drawings.", esRole: "Visitante del museo. Es ciega y hace dibujos en relieve.", portrait: "maker", state, line: [en, es] });

// ── steps ───────────────────────────────────────────────────────────────────────────────────────────────────────────
function lookHTML(v) {
  const { I, work, entry, band, early } = v;
  const first = v.solo
    ? ["Here is a new artwork. I have not heard anything about it yet. Look first. Then tell me one thing.", "Esta es una obra nueva. Todavía no me han contado nada de ella. Primero mira. Luego cuéntame una cosa."]
    : ["Hi, I am Imani. I make raised-line drawings: pictures you can feel with your fingers. The museum asked me to make one of this artwork. I need to know where things are. Will you tell me?", "Hola, soy Imani. Hago dibujos en relieve: imágenes que se sienten con los dedos. El museo me pidió uno de esta obra. Necesito saber dónde está cada cosa. ¿Me lo cuentas?"];
  const n = entry.seen.length;
  return html`${imani(I, "greet", ...first)}
    <section class="cu-panel" aria-labelledby="cu-look-h">
      <h2 id="cu-look-h" tabindex="-1">${I.T("Look closely", "Mira de cerca")}</h2>
      <p>${I.T("Find each part in the picture or in the list. Both show the same parts.", "Busca cada parte en la imagen o en la lista. Las dos muestran las mismas partes.")}</p>
      <ul class="cu-asks">${work.questions.map((q) => html`<li>${I.T(q.en, q.es)}</li>`)}</ul>
      <p class="cu-count" role="status">${I.T(`${n} of ${work.details.length} found`, `${n} de ${work.details.length} encontradas`)}</p>
      ${evidenceHTML(I, work, entry, { find: true, icons: early })}
      <p class="cu-go"><a class="btn btn-primary" href="${stepHref(band, work.id, "describe")}" data-key="next">${I.T("Tell Imani about one part", "Cuéntale a Imani una parte")} <span aria-hidden="true">→</span></a></p>
      ${fold("facts", I.T("What we know, and what we do not", "Lo que sabemos y lo que no"), factsHTML(I, work))}
    </section>`;
}

const slotView = (v, asked = "") => ({ asked, unsure: ui.unsure, icons: v.early || v.sup === 3, gloss: v.sup === 3 });

function typedHTML(v) {
  const { I } = v;
  return fold(
    "typed",
    I.T("Type it in your own words", "Escríbelo con tus palabras"),
    html`<label for="cu-typed">${I.T("Write what you see. Use any words. You can mix languages.", "Escribe lo que ves. Usa las palabras que quieras. Puedes mezclar idiomas.")}</label>
      ${v.sup >= 2 ? html`<p class="cu-frame-line" lang="en">${I.TARGET("The ___ is ___ the ___ and looks ___ than the ___.", "___ está ___ de ___ y se ve más ___ que ___.")}</p>` : ""}
      <textarea id="cu-typed" data-cu-typed data-key="typed" rows="2" maxlength="600" spellcheck="true">${v.entry.words}</textarea>
      <button type="button" class="btn" data-cu-hear data-key="hear">${I.T("Show what Imani understood", "Mostrar lo que entendió Imani")}</button>
      <p class="cu-heard" role="status">${ui.heard}</p>`,
  );
}

function describeHTML(v) {
  const { I, work, entry, band, s } = v;
  const plan = planFor(band);
  const missing = missingFirst(band, s);
  const drawn = entry.drawn && cleanSlots(work, band, entry.drawn);
  const ask = drawn && followUp(work, band, drawn);
  const stale = drawn && changed(drawn, s).length > 0;
  return html`<section class="cu-panel" aria-labelledby="cu-desc-h">
      <h2 id="cu-desc-h" tabindex="-1">${I.T("Tell Imani about one part", "Cuéntale a Imani una parte")}</h2>
      <p>${I.T("Choose your words. Imani draws only what you say.", "Elige tus palabras. Imani dibuja solo lo que dices.")}</p>
      ${plan.first.filter((k) => k !== "vs").map((k) => slotHTML(I, work, band, s, k, slotView(v)))}
      ${typedHTML(v)}
      ${sentenceHTML(I, work, s, { es: v.sup === 3 })}
      <p class="cu-go">
        <button type="button" class="btn btn-primary" data-cu-draw data-key="draw">${drawn ? I.T("Draw it again", "Dibujar otra vez") : I.T("Imani, please draw it", "Imani, dibújalo, por favor")}</button>
        <span class="cu-msg" role="status">${ui.msg || (missing.length && (s.a || s.b) ? I.T("Choose one answer in each group first.", "Primero elige una respuesta en cada grupo.") : "")}</span>
      </p>
      ${fold("say", I.T("Say it out loud first (optional)", "Dilo en voz alta primero (opcional)"), rehearseHTML(I, recKey(work.id)))}
    </section>
    ${
      drawn
        ? html`<section class="cu-panel cu-result" aria-labelledby="cu-res-h">
            <h2 id="cu-res-h" tabindex="-1">${I.T("What Imani drew", "Lo que dibujó Imani")}</h2>
            ${drawingHTML(I, work, drawn, { title: I.T("Imani's drawing, made only from your words", "El dibujo de Imani, hecho solo con tus palabras") })}
            ${stale ? html`<p class="cu-note">${I.T("You changed some words after this drawing.", "Cambiaste algunas palabras después de este dibujo.")}</p>` : ""}
            ${imani(I, ask.why === "ready" ? "acknowledge" : "clarify", ask.q.en, ask.q.es)}
            <p class="cu-go"><a class="btn btn-primary" href="${stepHref(band, work.id, "revise")}" data-key="to-revise">${ask.slot ? I.T("Answer Imani", "Responder a Imani") : I.T("Read it again. Make it clearer.", "Léelo otra vez. Hazlo más claro.")} <span aria-hidden="true">→</span></a></p>
          </section>`
        : ""
    }`;
}

const needFirst = (v) =>
  html`<section class="cu-panel"><h2 tabindex="-1">${v.I.T("First, tell Imani about one part", "Primero, cuéntale a Imani una parte")}</h2>
    <p>${v.I.T("She needs your words before she can draw.", "Necesita tus palabras antes de dibujar.")}</p>
    <p class="cu-go"><a class="btn btn-primary" href="${stepHref(v.band, v.work.id, "describe")}">${v.I.T("Go to Describe", "Ir a Describe")}</a></p></section>`;

function reviseHTML(v) {
  const { I, work, entry, band, s } = v;
  if (!entry.first) return needFirst(v);
  const plan = planFor(band);
  const first = cleanSlots(work, band, entry.first);
  const drawn = cleanSlots(work, band, entry.drawn);
  const ask = followUp(work, band, drawn);
  const slots = [...plan.first.filter((k) => k !== "vs"), ...plan.more];
  const pending = changed(drawn, s).length > 0;
  const diffs = changed(first, drawn);
  const names = (list) => html`${list.map((d, i) => html`${i ? ", " : ""}${I.T(d.en, d.es)}`)}`;
  return html`${imani(I, ask.why === "ready" ? "acknowledge" : diffs.length ? "react" : "clarify", ask.q.en, ask.q.es)}
    <section class="cu-panel" aria-labelledby="cu-rev-h">
      <h2 id="cu-rev-h" tabindex="-1">${ask.slot ? I.T("Answer Imani", "Responde a Imani") : I.T("Your words are clear", "Tus palabras son claras")}</h2>
      ${ask.slot ? slotHTML(I, work, band, s, ask.slot, slotView(v, ask.slot)) : html`<p>${I.T("You can change any part. Or go on to the label.", "Puedes cambiar cualquier parte. O sigue con la etiqueta.")}</p>`}
      ${sentenceHTML(I, work, s, { es: v.sup === 3 })}
      <p class="cu-go">
        <button type="button" class="btn ${pending || !entry.revised ? "btn-primary" : ""}" data-cu-draw data-key="draw">${I.T("Show Imani my new words", "Mostrar a Imani mis nuevas palabras")}</button>
        ${entry.revised && !pending ? html`<a class="btn btn-primary" href="${stepHref(band, work.id, "curate")}" data-key="to-curate">${I.T("Write the museum label", "Escribir la etiqueta del museo")} <span aria-hidden="true">→</span></a>` : ""}
        <span class="cu-msg" role="status">${ui.msg}</span>
      </p>
      ${fold("other", I.T("Change another part", "Cambiar otra parte"), slots.filter((k) => k !== ask.slot).map((k) => slotHTML(I, work, band, s, k, slotView(v))))}
    </section>
    <section class="cu-panel cu-compare" aria-labelledby="cu-cmp-h">
      <h2 id="cu-cmp-h" tabindex="-1">${I.T("Before, the artwork, and now", "Antes, la obra y ahora")}</h2>
      <p>${diffs.length ? html`${I.T("You changed:", "Cambiaste:")} <strong>${names(diffs)}</strong>.` : I.T("Change some words above. Then show Imani. Her new drawing will be here.", "Cambia algunas palabras arriba. Luego enséñaselas a Imani. Su nuevo dibujo estará aquí.")}</p>
      <div class="cu-three">
        ${drawingHTML(I, work, first, { title: I.T("Imani's first drawing", "El primer dibujo de Imani") })}
        ${cropHTML(I, work, drawn)}
        ${entry.revised && diffs.length ? drawingHTML(I, work, drawn, { title: I.T("Imani's new drawing", "El nuevo dibujo de Imani") }) : html`<div class="cu-film is-empty"><p>${I.T("New drawing", "Dibujo nuevo")}</p></div>`}
      </div>
      ${fold("pair", I.T("The evidence in words", "La evidencia en palabras"), pairEvidenceHTML(I, work, drawn))}
      <dl class="cu-ba"><div><dt>${I.T("First words", "Primeras palabras")}</dt><dd lang="en">${describe(work, first).en}</dd></div>${diffs.length ? html`<div><dt>${I.T("Words now", "Palabras de ahora")}</dt><dd lang="en">${describe(work, drawn).en}</dd></div>` : ""}</dl>
      ${entry.revised ? html`<p class="cu-go"><a class="btn btn-primary" href="${stepHref(band, work.id, "curate")}">${I.T("Write the museum label", "Escribir la etiqueta del museo")} <span aria-hidden="true">→</span></a></p>` : ""}
    </section>`;
}

function curateHTML(v) {
  const { I, work, entry, band } = v;
  if (!entry.drawn) return needFirst(v);
  const drawn = cleanSlots(work, band, entry.drawn);
  const l = entry.label;
  const paired = secondsFor(work).length > 0;
  const fields = labelFields(band, paired);
  const aud = AUDIENCES.find((a) => a.id === l.audience);
  const tip = fields.includes("observe") && paired ? aud?.tip : null;
  const takes = l.done && visitorTakes(work, drawn);
  const line = takes || tip || { en: "Those words help me. Now write the label that will hang on the wall, so every visitor can use it.", es: "Esas palabras me ayudan. Ahora escribe la etiqueta que irá en la pared, para que la use cualquier visitante." };
  const chips = (f) => {
    if (v.sup < 2 || f === "interpret") return [];
    const own = [drawn.a, drawn.b].map((id) => detailOf(work, id)).map((d) => d.look);
    return f === "observe" ? own : [...own.slice(0, 1), ...(SECONDS[l.pair]?.evidence || [])];
  };
  const write = !paired || l.pair;
  return html`${imani(I, takes ? "conclude" : tip ? "demonstrate" : "listen", line.en, line.es)}
    <section class="cu-panel" aria-labelledby="cu-cur-h">
      <h2 id="cu-cur-h" tabindex="-1">${paired ? I.T("Show two artworks together", "Muestra dos obras juntas") : I.T("Write your label", "Escribe tu etiqueta")}</h2>
      ${paired ? pairPickHTML(I, work, entry, { both: v.early }) : ""}
      ${
        paired && fields.includes("observe")
          ? html`<fieldset class="cu-slot"><legend>${I.T("Who is this label for?", "¿Para quién es esta etiqueta?")}</legend><div class="cu-choices">
              ${AUDIENCES.map((a) => html`<label class="cu-choice"><input type="radio" name="cu-aud" value="${a.id}" data-cu-audience data-key="aud-${a.id}" ${l.audience === a.id ? raw("checked") : ""} /><span>${I.T(a.en, a.es)}</span></label>`)}</div></fieldset>`
          : ""
      }
      ${write && !fields.includes("observe") ? html`<div class="cu-words"><p class="cu-words-k">${I.T("Your label starts with your new words", "Tu etiqueta empieza con tus palabras nuevas")}</p><p class="cu-words-en" lang="en">${describe(work, drawn).en}</p></div>` : ""}
      ${write ? fields.map((f) => fieldHTML(I, f, l[f], { frames: v.sup >= 2, chips: chips(f) })) : ""}
      <p class="cu-go"><button type="button" class="btn btn-primary" data-cu-finish data-key="finish">${l.done ? I.T("Update my label", "Actualizar mi etiqueta") : I.T("Hang my label", "Colgar mi etiqueta")}</button> <span class="cu-msg" role="status">${ui.msg}</span></p>
      <p class="cu-fine">${I.T("Imani is a made-up visitor. Your label stays on this device. You can save it or print it.", "Imani es una visitante inventada. Tu etiqueta se queda en este dispositivo. Puedes guardarla o imprimirla.")}</p>
    </section>
    ${l.done ? doneHTML(v, paired) : ""}`;
}

function doneHTML(v, paired) {
  const { I, work, entry, band } = v;
  const next = transferFor(band);
  return html`<section class="cu-panel cu-done" aria-labelledby="cu-done-h">
    <h2 id="cu-done-h" tabindex="-1">${I.T("Your label is on the wall", "Tu etiqueta está en la pared")}</h2>
    <p class="cu-kind">${v.solo && !entry.helped ? I.T("Done on your own", "Hecho por tu cuenta") : I.T("Done with help", "Hecho con ayuda")}</p>
    ${labelCardHTML(I, work, entry, labelParts(work, band, entry))}
    <p class="cu-go">
      <button type="button" class="btn" data-cu-save>${I.T("Save as a text file", "Guardar como archivo de texto")}</button>
      <button type="button" class="btn" data-am-print>${I.T("Print", "Imprimir")}</button>
      <a class="btn" href="/access-practice-lab/art-museum/journal?grades=${band}">${I.T("See it in my Visitor's Journal", "Verla en mi Diario del visitante")}</a>
    </p>
    <div class="cu-next">
      ${paired && next !== work.id ? html`<a href="${challengeHref(band, next, "look")}"><strong>${I.T("Try a new artwork on your own", "Prueba una obra nueva por tu cuenta")}</strong><span>${I.T("You can skip this. Tell Imani about something new to her. You will get less help.", "Puedes saltar esto. Cuéntale a Imani sobre algo nuevo para ella. Tendrás menos ayuda.")}</span></a>` : ""}
      <a href="${homeHref(work.id, band)}"><strong>${I.T("Play it at home", "Juega en casa")}</strong><span>${I.T("Tell about the picture. Someone else draws it. Five minutes, any language.", "Describe la imagen. Otra persona la dibuja. Cinco minutos, en cualquier idioma.")}</span></a>
    </div>
  </section>`;
}

// ── page ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const BODY = { look: lookHTML, describe: describeHTML, revise: reviseHTML, curate: curateHTML };

function viewOf(I, band, progress, work, step) {
  const entry = curatorWork(progress, work.id);
  const solo = isSolo(band, work);
  return { I, band, work, step, entry, solo, early: Boolean(planFor(band).early), sup: supportTier(band, work, entry, progress.tier), s: cleanSlots(work, band, entry.now) };
}

const sideHTML = (v) => html`${stageHTML(v.I, v.work, v.entry, { pins: v.step === "look" })}
  ${v.step === "look" ? "" : fold("evidence", v.I.T("Every part, in words", "Todas las partes, en palabras"), evidenceHTML(v.I, v.work, v.entry))}`;

export function renderCurator(ctx, I, band, progress, hrefFor, tierPicker) {
  const { work, step } = curatorRoute(ctx, band);
  const key = `${band}/${work.id}/${step}`;
  if (ui?.key !== key) ui = freshUi(key);
  const v = viewOf(I, band, progress, work, step);
  const title = I.S("The Artwork You Can't See", "La obra que no puedes ver");
  const t = CURATOR_TITLES[work.id];
  const done = { look: v.entry.seen.length > 1, describe: Boolean(v.entry.first), revise: v.entry.revised, curate: v.entry.label.done };
  return {
    chrome: "activity",
    title: `${I.S(...STEP_COPY[step])} · ${title}`,
    html: html`<div class="am cu" data-cu-step="${step}">
      <nav class="am-crumbs" aria-label="${I.S("Breadcrumb", "Ruta")}">
        <a href="${hrefFor(band)}">${I.T("Art Museum Tour", "Recorrido por el museo de arte")}</a> <span aria-hidden="true">/</span>
        ${step === "curate" ? html`<a href="${hrefFor(band, "exhibit")}">${I.T("Curate an Exhibit", "Arma una exposición")}</a> <span aria-hidden="true">/</span>` : ""}
        <span aria-current="page">${I.T(t.title.en, t.title.es)}</span>
      </nav>
      <header class="cu-head">
        <div><p class="cu-kicker">${v.solo ? (v.entry.helped ? I.T("Curator challenge · With help", "Reto de curaduría · Con ayuda") : I.T("Curator challenge · On your own", "Reto de curaduría · Por tu cuenta")) : I.T("Curator challenge", "Reto de curaduría")}</p>
        <h1>${I.T("The Artwork You Can't See", "La obra que no puedes ver")}</h1></div>
        <nav aria-label="${I.S("Steps", "Pasos")}"><ol class="cu-steps">
          ${STEPS.map((x, i) => html`<li><a href="${stepHref(band, work.id, x)}" ${x === step ? raw('aria-current="step"') : ""} class="${done[x] ? "is-done" : ""}"><span aria-hidden="true">${done[x] ? "✓" : i + 1}</span>${I.T(...STEP_COPY[x])}${done[x] ? html`<span class="visually-hidden">${I.S(" (done)", " (hecho)")}</span>` : ""}</a></li>`)}
        </ol></nav>
      </header>
      <div class="cu-grid">
        <div class="cu-side" data-cu-region="side">${sideHTML(v)}</div>
        <div class="cu-main" data-cu-region="main">${BODY[step](v)}</div>
      </div>
      ${
        v.solo && !v.entry.helped
          ? html`<p class="cu-support"><button type="button" class="btn" data-cu-help>${I.T("Bring back my help", "Volver a mostrar mi ayuda")}</button> <span class="cu-fine">${I.T("You can use help any time. Your work will say it was done with help.", "Puedes usar ayuda en cualquier momento. Tu trabajo dirá que lo hiciste con ayuda.")}</span></p>`
          : html`<details class="cu-support"><summary>${I.T(`English help: Tier ${progress.tier}`, `Ayuda en inglés: nivel ${progress.tier}`)}</summary>${tierPicker}</details>`
      }
      <p class="cu-foot"><a href="${teachHref(work.id, band)}">${I.T("Teach this artwork", "Enseña esta obra")}</a> <span class="cu-fine">${I.T("This is practice, not a test. Your words and recordings stay on this device. The Spanish is a draft. A native speaker still needs to check it.", "Esto es práctica, no una prueba. Tus palabras y grabaciones se quedan en este dispositivo. El español es un borrador. Una persona hablante nativa todavía tiene que revisarlo.")}</span></p>
    </div>`,
  };
}

// ── events ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const exportText = (I, work, entry, band) => {
  const ids = [work.id, entry.label.pair].filter(Boolean);
  const lang = I.mode === "es" ? "es" : "en";
  const L = (o) => o[lang] || o.en;
  return [
    ids.map((id) => L(CURATOR_TITLES[id].title)).join(" + "),
    "",
    ...labelParts(work, band, entry).flatMap((x) => [`${L(x.head)}:`, x.text, ""]),
    lang === "es" ? "Créditos de las obras:" : "Artwork credits:",
    ...ids.map((id) => creditLine(id, lang)),
  ].join("\n");
};

export function mountCurator(host, ctx, I, band, h) {
  const { work, step } = curatorRoute(ctx, band);
  const entry = () => curatorWork(h.load(band), work.id);
  const save = (patch) => h.save(band, withCurator(h.load(band), work.id, { ...patch, step }));
  const setNow = (patch) => {
    const now = cleanSlots(work, band, { ...entry().now, ...patch });
    // The reason is written from the chosen details, so it starts again when they change.
    if (patch.a || patch.b || patch.rel) now.because = patch.because || "";
    if (patch.a) now.look = "";
    save({ now });
  };
  const paint = () => {
    const v = viewOf(I, band, h.load(band), work, step);
    const key = document.activeElement?.dataset?.key;
    for (const [name, markup] of [["side", sideHTML(v)], ["main", BODY[step](v)]]) {
      const el = host.querySelector(`[data-cu-region="${name}"]`);
      const next = toHtml(markup);
      if (el.cuHtml === next) continue;
      el.innerHTML = next;
      el.cuHtml = next;
    }
    if (key) host.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
  };
  for (const el of host.querySelectorAll("[data-cu-region]")) el.cuHtml = el.innerHTML;
  const land = (sel) => {
    const el = host.querySelector(sel);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.a11yMotion === "reduce" ? "auto" : "smooth" });
  };
  // Remember the step for "Continue", but only once the learner has started.
  if (h.load(band).lab.curator?.works[work.id] && entry().step !== step) save({});

  host.addEventListener("toggle", (e) => {
    const id = e.target.dataset?.cuFold;
    if (id) e.target.open ? ui.open.add(id) : ui.open.delete(id);
  }, true);

  host.addEventListener("change", (e) => {
    const t = e.target;
    ui.msg = "";
    if (t.matches("[data-cu-pick]")) {
      const slot = t.dataset.cuPick;
      ui.unsure = ui.unsure.filter((x) => x !== slot);
      setNow({ [slot]: t.value });
      return paint();
    }
    const label = (patch) => { save({ label: { ...entry().label, ...patch } }); paint(); };
    if (t.matches("[data-cu-pair]")) {
      const l = entry().label;
      const patch = { pair: t.value, both: "" };
      if (labelFields(band).includes("observe") && !l.observe) patch.observe = describe(work, cleanSlots(work, band, entry().drawn)).en;
      return label(patch);
    }
    if (t.matches("[data-cu-both]")) return label({ both: t.value });
    if (t.matches("[data-cu-audience]")) return label({ audience: t.value });
  });

  host.addEventListener("input", (e) => {
    const t = e.target;
    if (t.matches("[data-cu-typed]")) save({ words: t.value });
    if (t.matches("[data-cu-field]")) save({ label: { ...entry().label, [t.dataset.cuField]: t.value } });
  });

  host.addEventListener("click", (e) => {
    const t = e.target;
    const find = t.closest("[data-cu-find]");
    if (find) {
      const id = find.dataset.cuFind;
      const seen = entry().seen;
      save({ seen: seen.includes(id) ? seen.filter((x) => x !== id) : [...seen, id] });
      return paint();
    }
    if (t.closest("[data-cu-zoom]")) {
      const meta = CURATOR_TITLES[work.id];
      return void openZoom(I, { id: work.id, title: meta.title, alt: { en: work.details.map((d) => d.say.en).join(" "), es: work.details.map((d) => d.say.es).join(" ") }, markup: artMarkup(work.id) });
    }
    if (t.closest("[data-cu-help]")) {
      save({ helped: true });
      return ctx.rerender();
    }
    if (t.closest("[data-cu-hear]")) {
      const text = host.querySelector("[data-cu-typed]").value;
      const r = heardFrom(work, band, text);
      ui.unsure = r.heard ? r.unsure : [];
      ui.open.add("typed");
      ui.heard = !r.heard
        ? I.S("Imani did not find a part she knows in your words. Look above. Choose what you mean.", "Imani no encontró en tus palabras una parte que conozca. Mira arriba. Elige lo que quieres decir.")
        : r.unsure.length
          ? I.S("Imani understood some of your words. Look at the marked groups above. Choose what you mean.", "Imani entendió algunas de tus palabras. Mira los grupos marcados arriba. Elige lo que quieres decir.")
          : I.S("This is what Imani understood. Read it below. Change anything that is wrong.", "Esto es lo que Imani entendió. Léelo abajo. Cambia lo que esté mal.");
      if (r.heard) setNow(r.slots);
      return paint();
    }
    if (t.closest("[data-cu-draw]")) {
      const cur = entry();
      const s = cleanSlots(work, band, cur.now);
      const missing = missingFirst(band, s);
      if (missing.length) {
        ui.msg = I.S("Choose one answer in each group first.", "Primero elige una respuesta en cada grupo.");
        paint();
        return void host.querySelector(`[data-cu-slot="${missing[0]}"] input:not(:disabled)`)?.focus();
      }
      const same = cur.drawn && !changed(cleanSlots(work, band, cur.drawn), s).length;
      if (step === "revise" && same) {
        save({ revised: true });
        ui.msg = I.S("These are the same words as before. Keep them, or change one part.", "Son las mismas palabras de antes. Déjalas o cambia una parte.");
        return paint();
      }
      ui.msg = "";
      save(step === "revise" ? { drawn: s, revised: true } : { drawn: s, first: s, revised: false });
      paint();
      return land(step === "revise" ? "#cu-cmp-h" : "#cu-res-h");
    }
    const add = t.closest("[data-cu-add]");
    if (add) {
      const box = host.querySelector(`[data-cu-field="${add.dataset.cuAdd}"]`);
      box.value = `${box.value.trim()}${box.value.trim() ? " " : ""}${add.dataset.cuText}`.slice(0, 600);
      box.dispatchEvent(new Event("input", { bubbles: true }));
      return box.focus();
    }
    if (t.closest("[data-cu-finish]")) {
      const cur = entry();
      const missing = labelMissing(band, cur.label, secondsFor(work).length > 0);
      if (missing.length) {
        ui.msg = missing[0] === "pair" ? I.S("Choose a second artwork first.", "Primero elige una segunda obra.") : missing[0] === "both" ? I.S("Choose one thing both pictures have.", "Elige una cosa que tengan las dos imágenes.") : I.S("One box is still empty. You can write any words.", "Todavía hay un cuadro vacío. Puedes escribir cualquier palabra.");
        paint();
        return void host.querySelector(missing[0] === "pair" ? "[data-cu-pair]" : missing[0] === "both" ? "[data-cu-both]" : `[data-cu-field="${missing[0]}"]`)?.focus();
      }
      ui.msg = "";
      const label = { ...cur.label, done: true };
      const kind = isSolo(band, work) && !cur.helped ? "[Independent work] " : "";
      label.card = kind + exportText({ mode: "en" }, work, { ...cur, label }, band);
      const p = withCurator(h.load(band), work.id, { label, step });
      h.save(band, secondsFor(work).length ? completeQuest(p, band, "exhibit", new Date().toLocaleDateString("en-CA")) : p);
      paint();
      return land("#cu-done-h");
    }
    if (t.closest("[data-cu-save]")) {
      const a = Object.assign(document.createElement("a"), { download: `museum-label-${work.id}.txt`, href: URL.createObjectURL(new Blob([exportText(I, work, entry(), band)], { type: "text/plain" })) });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  });
}

export function unmountCurator() {
  ui = null;
}
