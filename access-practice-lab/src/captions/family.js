// Family message composer (teacher-facing). Authored English and Spanish templates with a few short slots.
// The site sends nothing: the teacher copies the text or prints it. No model writes any of it. The Spanish is a
// draft until a native speaker reviews it, and every screen and printout says so.
import { crumbsHTML } from "../components.js";
import { BASE, esc, html, raw, toHtml } from "../util.js";

export const SPANISH_DRAFT = {
  en: "Spanish draft. A native speaker has not reviewed it yet.",
  es: "Borrador en español. Todavía no lo ha revisado un hablante nativo.",
};

const SLOTS = {
  student: { max: 30, en: "Student's first name", es: "Nombre del estudiante" },
  teacher: { max: 40, en: "Your name", es: "Su nombre" },
  date: { max: 30, en: "Day or date", es: "Día o fecha", perLang: true },
  time: { max: 20, en: "Time", es: "Hora" },
  minutes: { max: 3, en: "Minutes", es: "Minutos", digits: true },
  topic: { max: 50, en: "Topic", es: "Tema", perLang: true },
  item: { max: 50, en: "What is needed", es: "Qué se necesita", perLang: true },
  win: { max: 90, en: "What went well (a short phrase)", es: "Qué salió bien (una frase corta)", perLang: true },
};

export const TEMPLATES = [
  {
    id: "homework",
    title: { en: "Homework reminder", es: "Recordatorio de tarea" },
    slots: ["student", "date", "minutes", "teacher"],
    en: "Hello, family of {student}. {student} has math practice due {date}. It should take about {minutes} minutes. Please look at it together, or tell me if {student} needs help.\n\nThank you,\n{teacher}",
    es: "Hola, familia de {student}. {student} tiene práctica de matemáticas para el {date}. Debe tomar unos {minutes} minutos. Por favor, véanla juntos, o avísenme si {student} necesita ayuda.\n\nGracias,\n{teacher}",
  },
  {
    id: "good-news",
    title: { en: "Good news", es: "Buenas noticias" },
    slots: ["student", "win", "teacher"],
    en: "Hello, family of {student}. I want to share something good. This week {student} {win}. Thank you for your support at home.\n\n{teacher}",
    es: "Hola, familia de {student}. Quiero compartir algo bueno. Esta semana {student} {win}. Gracias por su apoyo en casa.\n\n{teacher}",
  },
  {
    id: "meeting",
    title: { en: "Ask to talk", es: "Pedir una conversación" },
    slots: ["student", "date", "time", "teacher"],
    en: "Hello, family of {student}. I would like to talk about how {student} is doing in class. Could we meet or talk by phone on {date} at {time}? If that time does not work, please tell me a time that does.\n\nThank you,\n{teacher}",
    es: "Hola, familia de {student}. Me gustaría hablar sobre cómo le va a {student} en clase. ¿Podemos reunirnos o hablar por teléfono el {date} a las {time}? Si no les conviene esa hora, díganme otra que sí les sirva.\n\nGracias,\n{teacher}",
  },
  {
    id: "supplies",
    title: { en: "Something is needed for class", es: "Se necesita algo para la clase" },
    slots: ["student", "item", "date", "teacher"],
    en: "Hello, family of {student}. {student} needs {item} for class on {date}. If this is hard to get, please tell me. We can help.\n\nThank you,\n{teacher}",
    es: "Hola, familia de {student}. {student} necesita {item} para la clase del {date}. Si es difícil conseguirlo, avísenme. Podemos ayudar.\n\nGracias,\n{teacher}",
  },
  {
    id: "absence",
    title: { en: "We missed you", es: "Lo extrañamos en clase" },
    slots: ["student", "date", "topic", "teacher"],
    en: "Hello, family of {student}. We missed {student} in class on {date}. When {student} is back, I will help with what was missed: {topic}. Please tell me if there is anything I can do.\n\n{teacher}",
    es: "Hola, familia de {student}. Extrañamos a {student} en clase el {date}. Cuando regrese, le ayudaré con lo que se perdió: {topic}. Avísenme si puedo hacer algo.\n\n{teacher}",
  },
  {
    id: "captions-info",
    title: {
      en: "About live captions in our class",
      es: "Sobre los subtítulos en vivo en nuestra clase",
    },
    slots: ["teacher"],
    en: "Hello, families. In our class we use live captions. When I speak or type, short lines of text show on each student's own device, so students can read along at the text size that works for them. The captions are text only. They are not recorded, and they disappear after about two minutes. A student can ask for a simpler version of a line, or ask me to check one. Please ask me if you have questions.\n\n{teacher}",
    es: "Hola, familias. En nuestra clase usamos subtítulos en vivo. Cuando hablo o escribo, líneas cortas de texto aparecen en el dispositivo de cada estudiante, para que lean en el tamaño de letra que les sirva. Los subtítulos son solo texto. No se graban y desaparecen después de unos dos minutos. Un estudiante puede pedir una versión más sencilla de una línea, o pedirme que la revise. Pregúntenme si tienen dudas.\n\n{teacher}",
  },
];

/** One slot value made safe to paste into a message: no braces, angle brackets or control characters, trimmed, capped. */
export function cleanSlot(key, value) {
  const spec = SLOTS[key];
  if (!spec) return "";
  let v = String(value ?? "")
    .replace(/[\u0000-\u001f\u007f{}<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (spec.digits) v = v.replace(/\D/g, "");
  return v.slice(0, spec.max);
}

/** The key a slot's value is stored under: words a teacher must write in each language have a Spanish twin (`date_es`). */
const keyFor = (k, lang) => (SLOTS[k].perLang && lang === "es" ? `${k}_es` : k);

/** { text, missing } for one template in one language. `missing` lists the value keys still empty; their `{slot}` stays in the text. */
export function composeMessage(templateId, values, lang) {
  const t = TEMPLATES.find((x) => x.id === templateId);
  if (!t || (lang !== "en" && lang !== "es")) return { text: "", missing: [], error: "unknown-template" };
  const clean = Object.fromEntries(t.slots.map((k) => [k, cleanSlot(k, values?.[keyFor(k, lang)])]));
  const missing = t.slots.filter((k) => !clean[k]).map((k) => keyFor(k, lang));
  const text = t[lang].replace(/\{(\w+)\}/g, (m, k) => (clean[k] ? clean[k] : m));
  return { text, missing };
}

const state = { id: TEMPLATES[0].id, values: {}, show: "both" };
const shown = () => (state.show === "both" ? ["en", "es"] : [state.show]);
const missingFor = () => shown().flatMap((l) => composeMessage(state.id, state.values, l).missing);

const bodyHTML = (I) => {
  const t = TEMPLATES.find((x) => x.id === state.id);
  const langs = shown();
  const fields = t.slots
    .flatMap((k) =>
      (SLOTS[k].perLang ? langs : ["en"]).map((lang) => {
        const s = SLOTS[k];
        const key = keyFor(k, lang);
        const label = I.S(s.en, s.es) + (s.perLang ? ` (${lang === "en" ? "English" : "Español"})` : "");
        return `<label class="field">${esc(label)}<input type="text" data-slot="${key}" maxlength="${s.max}" value="${esc(state.values[key] ?? "")}" ${s.digits ? 'inputmode="numeric"' : ""} autocomplete="off"${lang === "es" && s.perLang ? ' lang="es"' : ""}></label>`;
      }),
    )
    .join("");
  const previews = langs
    .map((lang) => {
      const out = composeMessage(state.id, state.values, lang);
      return `<section class="fm-preview" lang="${lang}"><h2>${esc(lang === "en" ? "English" : "Español")}</h2>${lang === "es" ? `<p class="fm-draft"><strong>${esc(SPANISH_DRAFT.es)}</strong> ${esc(SPANISH_DRAFT.en)}</p>` : ""}<pre class="fm-text" data-lang="${lang}">${esc(out.text)}</pre></section>`;
    })
    .join("");
  const missing = missingFor();
  return toHtml(
    html`<div class="fm-fields">${raw(fields)}</div>
      <p class="fm-status" role="status" aria-live="polite">
        ${missing.length ? I.T("Fill every blank to copy or print.", "Llene todos los espacios para copiar o imprimir.") : I.T("Ready to copy or print. Nothing is sent by this site.", "Listo para copiar o imprimir. Este sitio no envía nada.")}
      </p>
      ${raw(previews)}
      <div class="fm-actions">
        <button type="button" class="btn" data-fm="copy" ${missing.length ? "disabled" : ""}>
          ${I.T("Copy", "Copiar")}
        </button>
        <button type="button" class="btn ghost" data-fm="print" ${missing.length ? "disabled" : ""}>
          ${I.T("Print", "Imprimir")}
        </button>
      </div>`,
  );
};

const plainText = () =>
  shown()
    .map(
      (l) =>
        composeMessage(state.id, state.values, l).text +
        (l === "es" ? `\n(${SPANISH_DRAFT.es})` : ""),
    )
    .join("\n\n----\n\n");

export function renderFamilyComposer(ctx, I) {
  const options = TEMPLATES.map(
    (t) => `<option value="${t.id}">${esc(I.S(t.title.en, t.title.es))}</option>`,
  ).join("");
  return {
    title: I.S("Family message", "Mensaje para las familias"),
    html: html`${crumbsHTML([
        [I.S("Lab", "Laboratorio"), `${BASE}/?grades=${ctx.band}`],
        [I.S("Family message", "Mensaje para las familias"), null],
      ])}
      <section class="fm-page" aria-labelledby="fmTitle">
        <h1 id="fmTitle" tabindex="-1">${I.T("Family message", "Mensaje para las familias")}</h1>
        <p class="fine">
          ${I.T("Pick a message, fill the blanks, then copy it or print it. This page does not send anything and does not save your answers.", "Elija un mensaje, llene los espacios y luego cópielo o imprímalo. Esta página no envía nada ni guarda sus respuestas.")}
        </p>
        <div id="fmOff" class="fine" hidden></div>
        <div id="fmMain">
          <label class="field"
            >${I.T("Message", "Mensaje")}<select id="fmPick">
              ${raw(options)}
            </select></label
          >
          <label class="field"
            >${I.T("Show", "Mostrar")}<select id="fmShow">
              <option value="both">English + Español</option>
              <option value="en">English</option>
              <option value="es">Español</option>
            </select></label
          >
          <div id="fmBody"></div>
        </div>
        <p class="fine">${I.T("Not an official WIDA test, score or placement.", "No es una prueba, puntuación ni ubicación oficial de WIDA.")}</p>
      </section>`,
  };
}

export function mountFamilyComposer(
  root,
  I,
  { copy = (t) => navigator.clipboard.writeText(t), print } = {},
) {
  const body = root.querySelector("#fmBody");
  const paint = () => {
    body.innerHTML = bodyHTML(I);
  };
  const status = (msg) => {
    const el = root.querySelector(".fm-status");
    if (el) el.textContent = msg;
  };
  const onInput = (e) => {
    const k = e.target.dataset?.slot;
    if (!k) return;
    state.values[k] = cleanSlot(k.replace(/_es$/, ""), e.target.value);
    // Repaint only what depends on the values, so typing keeps focus in the field.
    const miss = missingFor();
    for (const pre of body.querySelectorAll(".fm-text"))
      pre.textContent = composeMessage(state.id, state.values, pre.dataset.lang).text;
    for (const b of body.querySelectorAll("[data-fm]")) b.disabled = miss.length > 0;
    status(
      miss.length
        ? I.S(
            "Fill every blank to copy or print.",
            "Llene todos los espacios para copiar o imprimir.",
          )
        : I.S(
            "Ready to copy or print. Nothing is sent by this site.",
            "Listo para copiar o imprimir. Este sitio no envía nada.",
          ),
    );
  };
  const onClick = async (e) => {
    const b = e.target.closest?.("[data-fm]");
    if (!b || b.disabled) return;
    if (b.dataset.fm === "copy") {
      try {
        await copy(plainText());
        status(I.S("Copied.", "Copiado."));
      } catch {
        status(
          I.S(
            "Your browser did not allow copying. Select the text and copy it by hand.",
            "Su navegador no permitió copiar. Seleccione el texto y cópielo a mano.",
          ),
        );
      }
    } else if (print) print(plainText());
  };
  const onChange = (e) => {
    if (e.target.id === "fmPick") {
      state.id = e.target.value;
      state.values = Object.fromEntries(
        Object.entries(state.values).filter(([k]) => ["student", "teacher"].includes(k)),
      );
      paint();
    } else if (e.target.id === "fmShow") {
      state.show = e.target.value;
      paint();
    }
  };
  root.addEventListener("input", onInput);
  root.addEventListener("click", onClick);
  root.addEventListener("change", onChange);
  paint();
  return () => {
    root.removeEventListener("input", onInput);
    root.removeEventListener("click", onClick);
    root.removeEventListener("change", onChange);
  };
}

export const printHTML = (text) =>
  html`<article class="fm-sheet">
    <pre style="white-space:pre-wrap;font:inherit">${text}</pre>
  </article>`;
