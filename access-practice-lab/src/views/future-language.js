// Museum of Future Language Learning: a forward-looking exhibit and a small, usable activity-design prototype.
// Scenarios show practical directions for language access; the configurator previews a classroom routine.
import { crumbsHTML } from "../components.js";
import { i18nFor } from "../i18n.js";
import { BASE, ensureStylesheet, html, icon } from "../util.js";

const EXHIBITS = [
  {
    id: "many-ways",
    icon: "language",
    en: ["One idea, many ways in", "Students meet a shared idea through images, objects, audio, movement and text—then choose how to show what they understand."],
    es: ["Una idea, muchas formas de entrar", "Los estudiantes conocen una misma idea con imágenes, objetos, audio, movimiento y texto; luego eligen cómo mostrar lo que comprenden."],
    future: ["A science question opens as a labeled diagram, a short read-aloud and a hands-on model.", "Una pregunta de ciencias aparece como diagrama con etiquetas, lectura en voz alta y modelo práctico."],
    kind: "gallery",
  },
  {
    id: "right-support",
    icon: "growth",
    en: ["Support that shifts with the learner", "Word banks, examples and sentence frames open when they help. Learners can use less support as their language grows."],
    es: ["Apoyos que cambian con quien aprende", "Los bancos de palabras, ejemplos e inicios de oración aparecen cuando ayudan. Los estudiantes pueden usar menos apoyo al desarrollar su lenguaje."],
    future: ["A learner compares two explanations, opens one vocabulary clue, then writes a new explanation independently.", "Un estudiante compara dos explicaciones, abre una pista de vocabulario y luego escribe una explicación nueva de manera independiente."],
    kind: "orbit",
  },
  {
    id: "real-audience",
    icon: "families",
    en: ["Language with a real audience", "Learners use English to make something another person can understand, use or respond to."],
    es: ["Lenguaje para un público real", "Los estudiantes usan el inglés para crear algo que otra persona puede comprender, usar o responder."],
    future: ["A student records a neighborhood audio guide, writes labels for a class museum or presents a design to classmates.", "Un estudiante graba una guía sonora del vecindario, escribe etiquetas para un museo de clase o presenta un diseño a sus compañeros."],
    kind: "signal",
  },
  {
    id: "learner-authorship",
    icon: "writing",
    en: ["Learners as makers", "Choice, revision and reflection make students authors of their own language—not just users of prompts."],
    es: ["Estudiantes que crean", "La elección, la revisión y la reflexión hacen que los estudiantes sean autores de su propio lenguaje, no solo usuarios de instrucciones."],
    future: ["A learner chooses a medium, revises a caption for a visitor, and explains what changed.", "Un estudiante elige un medio, revisa un texto para un visitante y explica qué cambió."],
    kind: "path",
  },
];

const PAIRS = {
  context: [
    ["Science: design a cooler playground", "Ciencias: diseñar un patio más fresco"],
    ["Community: improve a shared space", "Comunidad: mejorar un espacio compartido"],
    ["Story: solve a character's problem", "Cuento: resolver el problema de un personaje"],
  ],
  move: [
    ["Describe what you notice", "Describir lo que observas"],
    ["Explain a cause and effect", "Explicar una causa y un efecto"],
    ["Make a claim and support it with evidence", "Presentar una afirmación y apoyarla con evidencia"],
  ],
  support: [
    ["Visual + picture word bank", "Visual + banco de palabras con imágenes"],
    ["Sentence frame + model", "Inicio de oración + ejemplo"],
    ["Home-language planning + English share-out", "Plan en el idioma del hogar + presentación en inglés"],
  ],
};

export async function render(ctx) {
  await ensureStylesheet("future-language.css");
  const I = i18nFor(ctx);
  const choices = (items) => items.map(([en, es], index) => html`<option value="${index}">${I.S(en, es)}</option>`);
  return {
    title: I.S("The Future of Language Learning", "El futuro del aprendizaje de idiomas"),
    html: html`${crumbsHTML([
      [I.S("Lab", "Laboratorio"), `${BASE}/?grades=${ctx.band}`],
      [I.S("The Future of Language Learning", "El futuro del aprendizaje de idiomas"), null],
    ])}
    <div class="fl-page">
      <header class="fl-hero">
        <div class="fl-hero-copy">
          <p class="fl-eyebrow">${icon("worlds")} ${I.T("A living museum for language educators", "Un museo vivo para docentes de idiomas")}</p>
          <h1 tabindex="-1">${I.T("The Future of Language Learning", "El futuro del aprendizaje de idiomas")}</h1>
          <p>${I.T("Walk through ideas for a more human, creative and language-rich future. Then prototype one small experience you can use with learners.", "Explore ideas para un futuro más humano, creativo y rico en lenguaje. Luego diseñe una experiencia breve para usar con sus estudiantes.")}</p>
          <a class="fl-hero-link" href="#fl-prototype">${I.T("Enter the prototype studio", "Entrar al estudio de prototipos")} <span aria-hidden="true">↓</span></a>
        </div>
        <div class="fl-hero-art" aria-hidden="true">
          <svg viewBox="0 0 520 360" role="img" aria-label="">
            <defs><linearGradient id="flSky" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d4eee7"/><stop offset="1" stop-color="#f7f4ec"/></linearGradient></defs>
            <rect width="520" height="360" rx="28" fill="url(#flSky)"/>
            <path d="M45 285h430" stroke="#17324d" stroke-width="3" stroke-linecap="round" opacity=".5"/>
            <path d="M88 283V112q0-22 22-22h300q22 0 22 22v171" fill="#fffdf8" stroke="#17324d" stroke-width="4"/>
            <path d="M122 125h276v120H122z" fill="#e4f3ef" stroke="#1fa6a2" stroke-width="3"/>
            <circle cx="260" cy="185" r="48" fill="#f2c15b" stroke="#17324d" stroke-width="3"/>
            <path d="M245 184q15 26 30 0M250 174h.1m20 0h.1" fill="none" stroke="#17324d" stroke-width="4" stroke-linecap="round"/>
            <path d="M142 145h60m-60 17h44m130-17h62m-62 17h48" stroke="#1fa6a2" stroke-width="5" stroke-linecap="round"/>
            <path d="M142 218h42m-42 15h74m118-15h55m-55 15h40" stroke="#d88769" stroke-width="5" stroke-linecap="round"/>
            <path d="M70 82q-25-19-42 1 20 24 42 1m380-1q25-19 42 1-20 24-42 1" fill="#f2c15b" stroke="#17324d" stroke-width="3"/>
            <circle cx="84" cy="58" r="7" fill="#1fa6a2"/><circle cx="436" cy="58" r="7" fill="#d88769"/><circle cx="260" cy="54" r="6" fill="#17324d"/>
            <path d="M212 284v40m96-40v40m-123 0h150" stroke="#17324d" stroke-width="4" stroke-linecap="round"/>
          </svg>
          <span>${I.T("Imagine · make · share", "Imaginar · crear · compartir")}</span>
        </div>
      </header>

      <section class="fl-gallery" aria-labelledby="fl-gallery-title">
        <div class="fl-section-heading"><p class="fl-kicker">${I.T("Future gallery", "Galería del futuro")}</p><h2 id="fl-gallery-title">${I.T("Four shifts worth designing for", "Cuatro cambios que vale la pena diseñar")}</h2><p>${I.T("These are design directions, not promises about technology. The learner, the language and the purpose stay at the center.", "Son direcciones de diseño, no promesas sobre la tecnología. El estudiante, el lenguaje y el propósito siguen en el centro.")}</p></div>
        <div class="fl-exhibits">${EXHIBITS.map((exhibit, index) => html`<article class="fl-exhibit fl-exhibit--${exhibit.kind}">
          <div class="fl-exhibit-number" aria-hidden="true">0${index + 1}</div>
          <div class="fl-exhibit-icon" aria-hidden="true">${icon(exhibit.icon)}</div>
          <h3>${I.T(exhibit.en[0], exhibit.es[0])}</h3>
          <p>${I.T(exhibit.en[1], exhibit.es[1])}</p>
          <details><summary>${I.T("Step into this exhibit", "Entrar a esta exposición")}</summary><p>${I.T(...exhibit.future)}</p></details>
          <div class="fl-exhibit-art" aria-hidden="true"><span></span><i></i><b></b></div>
        </article>`)}</div>
      </section>

      <section class="fl-prototype" id="fl-prototype" aria-labelledby="fl-prototype-title">
        <header class="fl-prototype-head"><p class="fl-kicker">${I.T("Try a small future-facing move", "Prueba una pequeña idea para el futuro")}</p><h2 id="fl-prototype-title">${I.T("Design a language-rich moment", "Diseña un momento rico en lenguaje")}</h2><p>${I.T("Choose a context, a language move and a support. The preview updates as you design. This is a planning sketch, not a student assessment.", "Elige un contexto, un uso del lenguaje y un apoyo. La vista previa cambia mientras diseñas. Es un borrador para planear, no una evaluación del estudiante.")}</p></header>
        <div class="fl-builder">
          <form class="fl-controls" aria-label="${I.S("Activity design choices", "Opciones para diseñar la actividad")}">
            <label>${I.T("1. Choose a meaningful context", "1. Elige un contexto significativo")}<select data-fl-choice="context">${choices(PAIRS.context)}</select></label>
            <label>${I.T("2. Name the language move", "2. Nombra el uso del lenguaje")}<select data-fl-choice="move">${choices(PAIRS.move)}</select></label>
            <label>${I.T("3. Open a useful support", "3. Ofrece un apoyo útil")}<select data-fl-choice="support">${choices(PAIRS.support)}</select></label>
            <p class="fl-local-note">${I.T("No student information is requested or saved.", "No se solicita ni se guarda información del estudiante.")}</p>
          </form>
          <article class="fl-preview" aria-live="polite" aria-atomic="true">
            <p class="fl-preview-label">${I.T("Your prototype", "Tu prototipo")}</p>
            <h3 data-fl-preview-title>${I.T(...PAIRS.context[0])}</h3>
            <ol><li><span class="fl-step-dot">1</span><span data-fl-preview-context>${I.T(...PAIRS.context[0])}</span></li><li><span class="fl-step-dot">2</span><span data-fl-preview-move>${I.T(...PAIRS.move[0])}</span></li><li><span class="fl-step-dot">3</span><span data-fl-preview-support>${I.T(...PAIRS.support[0])}</span></li></ol>
            <p class="fl-student-frame"><span>${I.T("A learner might say…", "Un estudiante podría decir…")}</span><strong data-fl-frame>${I.S("I notice ___. My idea is ___ because ___.", "Observo ___. Mi idea es ___ porque ___ .")}</strong></p>
            <button class="fl-copy" type="button" data-fl-copy>${I.T("Copy planning sketch", "Copiar borrador de planificación")}</button><span class="fl-copy-status" role="status" data-fl-status></span>
          </article>
        </div>
      </section>

      <section class="fl-practice-strip" aria-labelledby="fl-practice-title"><div><p class="fl-kicker">${I.T("The future is a practice", "El futuro se construye practicando")}</p><h2 id="fl-practice-title">${I.T("Start with one thoughtful change.", "Empieza con un cambio bien pensado.")}</h2><p>${I.T("Invite learner choice. Give language a real purpose. Make room to revise and reflect.", "Invita a elegir. Da un propósito real al lenguaje. Deja espacio para revisar y reflexionar.")}</p><a class="fl-museum-link" href="${BASE}/exhibition">${I.T("Visit Language World’s science exhibition", "Visita la exposición de ciencias del Mundo del lenguaje")} <span aria-hidden="true">↗</span></a></div><a class="fl-return" href="/access-teacher/?role=esol">${I.T("Back to ESOL Teacher Hub", "Volver al Centro docente de ESOL")} <span aria-hidden="true">→</span></a></section>
    </div>`,
  };
}

function frameFor(move, support, I) {
  const moveId = Number(move) || 0;
  const supportId = Number(support) || 0;
  if (moveId === 1) return I.S("I think ___ caused ___ because I noticed ___.", "Creo que ___ causó ___ porque observé ___.");
  if (moveId === 2) return I.S("My claim is ___. One detail that supports it is ___.", "Mi afirmación es ___. Un detalle que la apoya es ___.");
  if (supportId === 2) return I.S("First I planned in ___. Now I can explain ___ in English.", "Primero planeé en ___. Ahora puedo explicar ___ en inglés.");
  return I.S("I notice ___. My idea is ___ because ___.", "Observo ___. Mi idea es ___ porque ___.");
}

function updatePreview(root, I) {
  const selected = Object.fromEntries([...root.querySelectorAll("[data-fl-choice]")].map((select) => [select.dataset.flChoice, Number(select.value)]));
  const vals = {
    context: PAIRS.context[selected.context || 0],
    move: PAIRS.move[selected.move || 0],
    support: PAIRS.support[selected.support || 0],
  };
  root.querySelector("[data-fl-preview-title]").textContent = I.S(...vals.context);
  root.querySelector("[data-fl-preview-context]").textContent = I.S(...vals.context);
  root.querySelector("[data-fl-preview-move]").textContent = I.S(...vals.move);
  root.querySelector("[data-fl-preview-support]").textContent = I.S(...vals.support);
  root.querySelector("[data-fl-frame]").textContent = frameFor(selected.move, selected.support, I);
}
export function onChange(e, ctx) {
  const select = e.target.closest("[data-fl-choice]");
  if (!select) return;
  updatePreview(document.querySelector(".fl-page"), i18nFor(ctx));
}
export async function onClick(e, ctx) {
  const button = e.target.closest("[data-fl-copy]");
  if (!button) return false;
  const root = document.querySelector(".fl-page");
  const I = i18nFor(ctx);
  const text = ["The Future of Language Learning", ...[...root.querySelectorAll(".fl-preview li")].map((li) => li.textContent.trim()), root.querySelector("[data-fl-frame]").textContent].join("\n");
  try {
    await navigator.clipboard.writeText(text);
    root.querySelector("[data-fl-status]").textContent = I.S("Copied on this device.", "Copiado en este dispositivo.");
  } catch {
    root.querySelector("[data-fl-status]").textContent = I.S("Select and copy the preview text manually.", "Selecciona y copia el texto de la vista previa.");
  }
  return true;
}

export function mount(root, ctx) {
  root = root?.matches?.(".fl-page") ? root : root?.querySelector?.(".fl-page");
  if (root) updatePreview(root, i18nFor(ctx));
}
