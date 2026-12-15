// Teach this artwork and Play it at home: the classroom and family sides of the curator challenge.
//   /art-museum/teach/<artwork>    projector routine, prompts at three support levels, printable gallery card
//   /art-museum/at-home/<artwork>  five-minute family game, English and Spanish, any home language
// No account, no setup. What a family types is saved on this device only.
import { artworkEntry, challengeHref, CURATOR_TITLES, homeHref, leadFor } from "../art-museum/curator-catalog.js";
import { planFor, RELS, workOf } from "../art-museum/curator-model.js";
import { cleanCurator } from "../art-museum/curator-state.js";
import { html, raw, toHtml } from "../util.js";
import { artMarkup, creditHTML, evidenceHTML, factsHTML } from "./art-museum-curator-parts.js";

const p = (en, es) => ({ en, es });
let ui = null;

export const teachWork = (ctx, band) => workOf(ctx.route.sub) || workOf(leadFor(band));
const learnerBand = (work, band) => {
  const bands = artworkEntry(work.id).bands;
  return bands.includes(band) ? band : bands[bands.length - 1];
};

/** The routine: one thinking goal per slide. Support changes the help on the slide, never the question. */
function slides(work, band) {
  const words = planFor(band).rels.map((r) => RELS[r]);
  const bank = p(words.map((r) => r.en).join(", "), words.map((r) => r.es).join(", "));
  const [a, b] = work.details;
  return [
    { min: 2, title: p("Notice", "Observa"), ask: work.questions[0], starter: p("I notice ___.", "Veo ___."), frame: p("I notice ___. It is near ___.", "Veo ___. Está cerca de ___."), bank: p(work.details.map((d) => d.np.en).join(", "), work.details.map((d) => d.np.es).join(", ")), teach: p("Give a quiet half minute to look. Read the evidence list aloud at the same time, so everyone starts with the same facts.", "Da medio minuto de silencio para mirar. Lee en voz alta la lista de evidencia para que todos empiecen con los mismos datos.") },
    { min: 3, title: p("Describe", "Describe"), ask: p("Where is one part? Tell a partner who is not looking at the screen.", "¿Dónde está una parte? Cuéntaselo a alguien que no mira la pantalla."), starter: p("The ___ is ___.", "___ está ___."), frame: p("The ___ is ___ the ___. It looks ___ than the ___.", "___ está ___ de ___. Se ve más ___ que ___."), bank, teach: p("Partners turn their chairs. No one covers their eyes. The listener's job is to ask for what is missing.", "Las parejas giran las sillas. Nadie se tapa los ojos. Quien escucha pide lo que falta.") },
    { min: 4, title: p("Draw the words", "Dibuja las palabras"), ask: p("Draw only what you heard. What is still missing?", "Dibuja solo lo que escuchaste. ¿Qué falta?"), starter: p("I drew ___.", "Dibujé ___."), frame: p("I drew ___ because you said ___. I still need to know ___.", "Dibujé ___ porque dijiste ___. Todavía necesito saber ___."), bank: p("where, how big, what shape", "dónde, de qué tamaño, qué forma"), teach: p("A listener who does not draw can say the picture back in words instead.", "Quien no dibuja puede contar la imagen con palabras.") },
    { min: 4, title: p("Ask and revise", "Pregunta y mejora"), ask: p(`Ask one question about the drawing. For example: is ${a.np.en} above ${b.np.en} or beside ${b.np.pl ? "them" : "it"}?`, `Haz una pregunta sobre el dibujo. Por ejemplo: ¿${a.np.es} está arriba o al lado de ${b.np.es}?`.replace("de el ", "del ")), starter: p("Is it ___ or ___?", "¿Está ___ o ___?"), frame: p("First I said ___. Now I say ___ because ___.", "Primero dije ___. Ahora digo ___ porque ___."), bank, teach: p("Compare both drawings with the artwork. Accept every description that fits the evidence.", "Comparen los dos dibujos con la obra. Acepta toda descripción que coincida con la evidencia.") },
    { min: 3, title: p("Write a label", "Escribe una etiqueta"), ask: p("Write two sentences that any visitor can use.", "Escribe dos oraciones que le sirvan a cualquier visitante."), starter: p("In this artwork, ___.", "En esta obra, ___."), frame: p("In this artwork, the ___ is ___. I can tell because ___.", "En esta obra, ___ está ___. Lo sé porque ___."), bank: p("because, near, part of", "porque, cerca, parte de"), teach: p("Keep what anyone can check apart from what you think it means.", "Separa lo que cualquiera puede comprobar de lo que crees que significa.") },
  ];
}

function projectorHTML(I, work, band) {
  const list = slides(work, band);
  const s = list[ui.slide];
  const help = ui.tier === 1 ? s.starter : s.frame;
  return html`<div class="cu-proj-art">${raw(artMarkup(work.id, { alt: I.S(work.details.map((d) => d.say.en).join(" "), work.details.map((d) => d.say.es).join(" ")), eager: true }))}</div>
    <div class="cu-proj-copy" aria-live="polite">
      <p class="cu-kicker">${ui.slide + 1} / ${list.length} · ${I.T(s.title.en, s.title.es)} · ${s.min} min</p>
      <p class="cu-proj-ask" lang="en">${I.TARGET(s.ask.en, s.ask.es)}</p>
      <p class="cu-proj-help" lang="en">${I.TARGET(help.en, help.es)}</p>
      ${ui.tier === 3 ? html`<p class="cu-proj-bank" lang="en">${s.bank.en}</p>${I.mode === "en" ? html`<p class="cu-proj-bank" lang="es">${s.frame.es}<br />${s.bank.es}</p>` : html`<p class="cu-proj-bank" lang="es">${s.bank.es}</p>`}` : ""}
    </div>
    <div class="cu-proj-bar">
      <button type="button" class="btn" data-ct-go="-1" data-key="back" ${ui.slide === 0 ? raw('aria-disabled="true"') : ""}>← ${I.T("Back", "Atrás")}</button>
      <button type="button" class="btn btn-primary" data-ct-go="1" data-key="next" ${ui.slide === list.length - 1 ? raw('aria-disabled="true"') : ""}>${I.T("Next", "Siguiente")} →</button>
      <button type="button" class="btn" data-ct-full data-key="full">${I.T("Full screen", "Pantalla completa")}</button>
    </div>`;
}

const TIER = { 1: p("Light: a starter", "Poco: un inicio"), 2: p("Frames", "Marcos"), 3: p("Frames, words and Spanish", "Marcos, palabras y español") };

function cardHTML(I, work) {
  const t = CURATOR_TITLES[work.id];
  return html`<article class="cu-card" aria-label="${I.S("Gallery card", "Tarjeta de galería")}">
    <h3>${I.T(t.title.en, t.title.es)}</h3>
    <div class="cu-card-cols"><div><div class="cu-card-art">${raw(artMarkup(work.id))}</div>
    <p class="cu-credit">${creditHTML(I, work.id)}</p></div><div>
    <h4>${I.T("The artwork in words", "La obra en palabras")}</h4>
    <ol>${work.details.map((d) => html`<li><strong>${I.T(d.np.en, d.np.es)}:</strong> ${I.T(d.say.en, d.say.es)}</li>`)}</ol></div></div>
    <h4>${I.T("Talk about it", "Conversa")}</h4>
    <ul>${work.questions.map((q) => html`<li>${I.T(q.en, q.es)}</li>`)}<li>${I.T("What would you tell someone who cannot see it?", "¿Qué le dirías a alguien que no puede verla?")}</li></ul>
    <h4>${I.T("My label", "Mi etiqueta")}</h4>
    <div class="cu-lines" aria-hidden="true"><i></i><i></i><i></i></div>
  </article>`;
}

function teachHTML(I, band, work, hrefFor) {
  const t = CURATOR_TITLES[work.id];
  const lb = learnerBand(work, band);
  const list = slides(work, lb);
  const learner = `${location.origin}${challengeHref(lb, work.id)}`;
  return html`<div class="am cu cu-teach">
    <nav class="am-crumbs cu-noprint" aria-label="${I.S("Breadcrumb", "Ruta")}"><a href="${hrefFor(band)}">${I.T("Art Museum Tour", "Recorrido por el museo de arte")}</a> <span aria-hidden="true">/</span> <span aria-current="page">${I.T("Teach this artwork", "Enseña esta obra")}</span></nav>
    <header class="cu-noprint">
      <p class="cu-kicker">${I.T("Teach this artwork", "Enseña esta obra")} · ${list.reduce((n, s) => n + s.min, 0)} min</p>
      <h1>${I.T(t.title.en, t.title.es)}</h1>
      <p>${I.T("Students describe one part of the artwork so well that a listener can picture it, then revise and write a museum label. Nothing to prepare.", "Los estudiantes describen una parte de la obra tan bien que alguien que escucha puede imaginarla. Luego mejoran sus palabras y escriben una etiqueta. No hay que preparar nada.")}</p>
    </header>
    <section class="cu-panel cu-noprint" aria-labelledby="ct-link">
      <h2 id="ct-link">${I.T("Student link", "Enlace para estudiantes")}</h2>
      <p>${I.T("No login. Work stays on each student's device.", "Sin cuenta. El trabajo se queda en el dispositivo de cada estudiante.")}</p>
      <div class="cu-linkrow"><input type="text" readonly value="${learner}" aria-label="${I.S("Student link", "Enlace para estudiantes")}" data-ct-link /><button type="button" class="btn btn-primary" data-ct-copy>${I.T("Copy link", "Copiar enlace")}</button><a class="btn" href="${challengeHref(lb, work.id)}">${I.T("Open it", "Abrir")}</a></div>
      <p class="cu-msg" role="status" data-ct-msg></p>
    </section>
    <section class="cu-noprint" aria-labelledby="ct-proj">
      <h2 id="ct-proj">${I.T("Project it", "Proyéctala")}</h2>
      <fieldset class="cu-slot cu-tierrow"><legend>${I.T("Help on the screen. The question stays the same.", "Ayuda en la pantalla. La pregunta es la misma.")}</legend><div class="cu-choices">
        ${[1, 2, 3].map((n) => html`<label class="cu-choice"><input type="radio" name="ct-tier" value="${n}" data-ct-tier ${ui.tier === n ? raw("checked") : ""} /><span>${I.T(TIER[n].en, TIER[n].es)}</span></label>`)}</div></fieldset>
      <div class="cu-proj" data-ct-proj>${projectorHTML(I, work, lb)}</div>
    </section>
    <section class="cu-panel cu-noprint" aria-labelledby="ct-steps">
      <h2 id="ct-steps">${I.T("What to do at each step", "Qué hacer en cada paso")}</h2>
      <ol class="cu-routine">${list.map((s) => html`<li><strong>${I.T(s.title.en, s.title.es)}</strong> <span>${s.min} min</span><p>${I.T(s.teach.en, s.teach.es)}</p></li>`)}</ol>
    </section>
    <section class="cu-panel cu-noprint" aria-labelledby="ct-all">
      <h2 id="ct-all">${I.T("For every learner", "Para cada estudiante")}</h2>
      <ul>
        <li>${I.T("Blind and low-vision students can be the curator. The evidence list gives the same facts as the picture, and every choice has a text label and works with a keyboard.", "Los estudiantes ciegos o con baja visión pueden ser curadores. La lista de evidencia da los mismos datos que la imagen, y cada opción tiene un nombre en texto y funciona con el teclado.")}</li>
        <li>${I.T("Do not use blindfolds. The task is about clear words for a real listener, not about pretending.", "No uses vendas en los ojos. La tarea trata de usar palabras claras para alguien que escucha, no de fingir.")}</li>
        <li>${I.T("Accept any wording, accent or language mix that fits the evidence.", "Acepta cualquier forma de decirlo, acento o mezcla de idiomas que coincida con la evidencia.")}</li>
      </ul>
      <details class="cu-fold"><summary>${I.T("Evidence list", "Lista de evidencia")}</summary><div>${evidenceHTML(I, work, { seen: [] })}</div></details>
      <details class="cu-fold"><summary>${I.T("What we know, and what we do not", "Lo que sabemos y lo que no")}</summary><div>${factsHTML(I, work)}</div></details>
    </section>
    <section aria-labelledby="ct-card">
      <div class="cu-cardhead cu-noprint"><h2 id="ct-card">${I.T("Gallery card", "Tarjeta de galería")}</h2><button type="button" class="btn btn-primary" data-am-print>${I.T("Print the card", "Imprimir la tarjeta")}</button></div>
      ${cardHTML(I, work)}
    </section>
    <p class="cu-foot cu-noprint"><a href="${homeHref(work.id, lb)}">${I.T("Send home: a five-minute family game", "Para la casa: un juego familiar de cinco minutos")}</a> <span class="cu-fine">${I.T("The Spanish is a draft that still needs review by a native speaker.", "El español es un borrador que aún necesita la revisión de una persona hispanohablante.")}</span></p>
  </div>`;
}

// ── at home ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const HOME_STEPS = [
  p("One person looks at the picture. The other person has paper and a pencil, and sits where they cannot see the picture.", "Una persona mira la imagen. La otra tiene papel y lápiz, y se sienta donde no ve la imagen."),
  p("The first person tells where things are and how big they look. Use the language you like best, or mix them.", "La primera persona dice dónde están las cosas y qué tan grandes se ven. Usen el idioma que más les guste o mézclenlos."),
  p("The second person draws only what they hear. They can ask one question at a time.", "La segunda persona dibuja solo lo que escucha. Puede hacer una pregunta a la vez."),
  p("Put the drawing beside the picture. What did the words do well? Change one phrase and try again.", "Pongan el dibujo al lado de la imagen. ¿Qué lograron las palabras? Cambien una frase y prueben otra vez."),
  p("Trade places.", "Cambien de lugar."),
];

function homeHTML(I, band, work, progress, hrefFor) {
  const home = progress.lab.curator?.home || { text: "", changed: "" };
  return html`<div class="am cu cu-home">
    <nav class="am-crumbs cu-noprint" aria-label="${I.S("Breadcrumb", "Ruta")}"><a href="${hrefFor(band)}">${I.T("Art Museum Tour", "Recorrido por el museo de arte")}</a> <span aria-hidden="true">/</span> <span aria-current="page">${I.T("At home", "En casa")}</span></nav>
    <header>
      <p class="cu-kicker">5 min · English · Español</p>
      <h1>Describe it so someone else can draw it</h1>
      <p class="cu-h1-es" lang="es">Descríbelo para que otra persona lo dibuje</p>
    </header>
    <div class="cu-homegrid">
      <figure class="cu-stage"><div class="cu-frame">${raw(artMarkup(work.id, { alt: I.S(work.details.map((d) => d.say.en).join(" "), work.details.map((d) => d.say.es).join(" ")), eager: true }))}</div><figcaption class="cu-credit">${creditHTML(I, work.id)}</figcaption></figure>
      <ol class="cu-homesteps">${HOME_STEPS.map((s) => html`<li><p lang="en">${s.en}</p><p lang="es">${s.es}</p></li>`)}</ol>
    </div>
    <p class="cu-note"><span lang="en">Your family's language is a strength here. There is no wrong accent and no score. If someone does not draw, they can tell the picture back in words.</span><br /><span lang="es">El idioma de su familia es una fortaleza aquí. No hay acentos incorrectos ni puntaje. Si alguien no dibuja, puede contar la imagen con palabras.</span></p>
    <section class="cu-panel cu-noprint" aria-labelledby="ct-keep">
      <h2 id="ct-keep">${I.T("Keep your words (optional)", "Guarden sus palabras (opcional)")}</h2>
      <div class="cu-field"><label for="ct-said">${I.T("What we said first", "Lo que dijimos primero")}</label><textarea id="ct-said" data-ct-home="text" rows="2" maxlength="600">${home.text}</textarea></div>
      <div class="cu-field"><label for="ct-chg">${I.T("The phrase we changed", "La frase que cambiamos")}</label><textarea id="ct-chg" data-ct-home="changed" rows="2" maxlength="600">${home.changed}</textarea></div>
      <p class="cu-go"><button type="button" class="btn btn-primary" data-ct-homesave>${I.T("Save as a text file", "Guardar como archivo de texto")}</button> <button type="button" class="btn" data-am-print>${I.T("Print this page", "Imprimir esta página")}</button></p>
      <p class="cu-fine">${I.T("Your words stay on this device. Nothing is sent. The Spanish is a draft that still needs review by a native speaker.", "Sus palabras se quedan en este dispositivo. No se envía nada. El español es un borrador que aún necesita la revisión de una persona hispanohablante.")}</p>
    </section>
    <p class="cu-foot cu-noprint"><a href="${challengeHref(learnerBand(work, band), work.id)}">${I.T("Do the whole curator challenge", "Hacer el reto de curaduría completo")}</a></p>
  </div>`;
}

// ── page ────────────────────────────────────────────────────────────────────────────────────────────────────────────
export function renderTeach(ctx, I, band, progress, hrefFor) {
  const work = teachWork(ctx, band);
  if (ui?.id !== work.id) ui = { id: work.id, slide: 0, tier: 2 };
  const t = CURATOR_TITLES[work.id];
  return ctx.route.id === "teach"
    ? { title: `${I.S("Teach this artwork", "Enseña esta obra")}: ${I.S(t.title.en, t.title.es)}`, html: teachHTML(I, band, work, hrefFor) }
    : { title: I.S("Describe it so someone else can draw it", "Descríbelo para que otra persona lo dibuje"), html: homeHTML(I, band, work, progress, hrefFor) };
}

export function mountTeach(host, ctx, I, band, h) {
  const work = teachWork(ctx, band);
  const lb = learnerBand(work, band);
  const proj = host.querySelector("[data-ct-proj]");
  const paint = () => {
    const key = document.activeElement?.dataset?.key;
    proj.innerHTML = toHtml(projectorHTML(I, work, lb));
    if (key) proj.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true });
  };
  const go = (n) => {
    ui.slide = Math.max(0, Math.min(slides(work, lb).length - 1, ui.slide + n));
    paint();
  };
  proj?.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      go(e.key === "ArrowRight" ? 1 : -1);
    }
  });
  host.addEventListener("change", (e) => {
    if (!e.target.matches("[data-ct-tier]")) return;
    ui.tier = Number(e.target.value);
    paint();
  });
  host.addEventListener("input", (e) => {
    const k = e.target.dataset?.ctHome;
    if (!k) return;
    const prog = h.load(band);
    const cur = prog.lab.curator || cleanCurator(null);
    h.save(band, { ...prog, lab: { ...prog.lab, curator: { ...cur, home: { ...cur.home, [k]: e.target.value } } } });
  });
  host.addEventListener("click", async (e) => {
    const step = e.target.closest("[data-ct-go]");
    if (step) return go(Number(step.dataset.ctGo));
    if (e.target.closest("[data-ct-full]")) {
      if (document.fullscreenElement) return document.exitFullscreen();
      return proj.requestFullscreen?.().catch(() => {});
    }
    if (e.target.closest("[data-ct-copy]")) {
      const box = host.querySelector("[data-ct-link]");
      let ok = true;
      try {
        await navigator.clipboard.writeText(box.value);
      } catch {
        ok = false;
        box.select();
      }
      host.querySelector("[data-ct-msg]").textContent = ok ? I.S("Link copied.", "Enlace copiado.") : I.S("The link is selected. Copy it with your keyboard.", "El enlace está seleccionado. Cópialo con el teclado.");
      return;
    }
    if (e.target.closest("[data-ct-homesave]")) {
      const v = (k) => host.querySelector(`[data-ct-home="${k}"]`).value.trim();
      const text = ["Describe it so someone else can draw it / Descríbelo para que otra persona lo dibuje", CURATOR_TITLES[work.id].title.en, "", v("text"), "", v("changed")].join("\n");
      const a = Object.assign(document.createElement("a"), { download: "describe-it-at-home.txt", href: URL.createObjectURL(new Blob([text], { type: "text/plain" })) });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  });
}
export function unmountTeach() {
  ui = null;
}
