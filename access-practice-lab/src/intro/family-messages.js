// Family Hub: ready notes a family can send to the teacher. Many families read little English; writing to school is one
// of the hardest jobs we can take off their plate. Each note is written in plain English (what the teacher reads) with
// its Spanish meaning beside it, and a Copy button. The child's first name is typed into one box that fills every note.
// The name lives only in the page while it is open: it is never saved, sent or put in a link (no student identifiers
// leave the device or persist on it).
import { html, icon } from "../util.js";

const P = (en, es) => [en, es];
export const NAME_SLOT = "{name}";

/** One note per everyday reason to write to school. `en` is what gets copied; `es` is the meaning in Spanish. */
export const FAMILY_MESSAGES = Object.freeze([
  {
    id: "meet",
    label: P("Ask for a meeting", "Pedir una reunión"),
    en: "Hello. I am {name}'s parent. Can we meet to talk about how {name} is doing in school? These days and times work for me: ___. Thank you.",
    es: "Hola. Soy el padre o la madre de {name}. ¿Podemos reunirnos para hablar de cómo le va a {name} en la escuela? Estos días y horas me funcionan: ___. Gracias.",
  },
  {
    id: "interpreter",
    label: P("Ask for an interpreter", "Pedir un intérprete"),
    en: "Hello. I am {name}'s parent. I prefer to speak Spanish. Please have a Spanish interpreter at our meeting or phone call. Thank you.",
    es: "Hola. Soy el padre o la madre de {name}. Prefiero hablar en español. Por favor, tengan un intérprete de español en nuestra reunión o llamada. Gracias.",
  },
  {
    id: "absent",
    label: P("My child will be absent", "Mi hijo o hija va a faltar"),
    en: "Hello. {name} will be absent on ___ because ___. Please tell me what work {name} should do at home. Thank you.",
    es: "Hola. {name} va a faltar el ___ porque ___. Por favor, dígame qué trabajo debe hacer {name} en casa. Gracias.",
  },
  {
    id: "english",
    label: P("How is my child doing in English?", "¿Cómo va mi hijo o hija en inglés?"),
    en: "Hello. How is {name} doing with English in your class? What can we practice at home this month? Thank you.",
    es: "Hola. ¿Cómo va {name} con el inglés en su clase? ¿Qué podemos practicar en casa este mes? Gracias.",
  },
  {
    id: "homework",
    label: P("Help with homework", "Ayuda con la tarea"),
    en: "Hello. {name} had trouble with the homework on ___. Can you explain it again or send an example? Thank you.",
    es: "Hola. {name} tuvo problemas con la tarea de ___. ¿Puede explicarla otra vez o enviar un ejemplo? Gracias.",
  },
  {
    id: "thanks",
    label: P("Say thank you", "Dar las gracias"),
    en: "Hello. Thank you for helping {name} this year. {name} talks about your class at home. We are grateful.",
    es: "Hola. Gracias por ayudar a {name} este año. {name} habla de su clase en casa. Estamos agradecidos.",
  },
]);

/** Put the child's name in a note. With no name, the slot reads "my child" / "mi hijo o hija" so the note still works. */
export function fillMessage(text, name, lang = "en") {
  const clean = String(name || "")
    .replace(/[<>{}]/g, "")
    .trim()
    .slice(0, 40);
  if (clean) return text.replaceAll(NAME_SLOT, clean);
  // No name: introduce the writer without one, then say "my child" (capitalized where a sentence starts).
  const out =
    lang === "es"
      ? text
          .replace("Soy el padre o la madre de {name}.", "Tengo un hijo o una hija en su clase.")
          .replaceAll(NAME_SLOT, "mi hijo o hija")
      : text
          .replace("I am {name}'s parent.", "I am the parent of a child in your class.")
          .replaceAll(`${NAME_SLOT}'s`, "my child's")
          .replaceAll(NAME_SLOT, "my child");
  return out.replace(/(^|[.?!]\s+)([a-z])/g, (_, lead, ch) => lead + ch.toUpperCase());
}

function noteHTML(I, m) {
  const showEs = I.mode !== "en";
  return html`<li class="fs-note" data-fs-note="${m.id}">
    <details>
      <summary>${I.T(m.label[0], m.label[1])}</summary>
      <div class="fs-note-body">
        <p class="fs-note-label">
          ${I.T("For the teacher (English)", "Para el maestro (en inglés)")}
        </p>
        <p class="fs-note-text" lang="en" data-fs-note-text="en" data-template="${m.en}">
          ${fillMessage(m.en, "", "en")}
        </p>
        ${
          showEs
            ? html`<p class="fs-note-label" lang="es">Lo que dice (en español)</p>
                <p
                  class="fs-note-text is-es"
                  lang="es"
                  data-fs-note-text="es"
                  data-template="${m.es}"
                >
                  ${fillMessage(m.es, "", "es")}
                </p>`
            : ""
        }
        <div class="fs-note-actions">
          <button type="button" class="btn btn-primary" data-fs-copy="en">
            ${icon("copy")} ${I.T("Copy in English", "Copiar en inglés")}
          </button>
          ${
            showEs
              ? html`<button type="button" class="btn btn-secondary" data-fs-copy="es" lang="es">
                  ${icon("copy")} Copiar en español
                </button>`
              : ""
          }
        </div>
      </div>
    </details>
  </li>`;
}

/** The "Write to the teacher" section: one name box, then six notes that open one at a time. */
export function familyMessagesHTML(I) {
  return html`<section class="fs-notes" id="fsNotes" aria-labelledby="fsNotesTitle">
    <h2 id="fsNotesTitle">
      ${I.T("Write to your child's teacher", "Escriba al maestro de su hijo o hija")}
    </h2>
    <p>
      ${I.T(
        "Pick a note. Copy it and paste it into an email, text or school app. Fill in each ___ first.",
        "Elija una nota. Cópiela y péguela en un correo, un mensaje o la aplicación de la escuela. Primero complete cada ___.",
      )}
    </p>
    <p class="fs-note-name">
      <label for="fsNoteName"
        >${I.T("Your child's first name (optional)", "Nombre de su hijo o hija (opcional)")}</label
      >
      <input
        id="fsNoteName"
        type="text"
        autocomplete="off"
        maxlength="40"
        spellcheck="false"
        data-fs-note-name
      />
      <span class="fine"
        >${I.T("It is not saved or sent anywhere.", "No se guarda ni se envía a ningún lugar.")}</span
      >
    </p>
    <ul class="fs-note-list">
      ${FAMILY_MESSAGES.map((m) => noteHTML(I, m))}
    </ul>
    <p class="fine" role="status" aria-live="polite" data-fs-copied></p>
  </section>`;
}

/** Live: the name box rewrites every note in place (no re-render, so open notes stay open and focus stays put). */
export function onMessagesInput(e) {
  const box = e.target.closest?.("[data-fs-note-name]");
  if (!box) return false;
  const root = box.closest(".fs-notes");
  for (const p of root.querySelectorAll("[data-fs-note-text]"))
    p.textContent = fillMessage(p.dataset.template, box.value, p.dataset.fsNoteText);
  return true;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const ok = document.execCommand?.("copy") ?? false;
    area.remove();
    return ok;
  }
}

/** Copy a note in the language its button names, then say so in the live region. */
export function onMessagesClick(e, I) {
  const btn = e.target.closest?.("[data-fs-copy]");
  if (!btn) return false;
  const note = btn.closest("[data-fs-note]");
  const lang = btn.dataset.fsCopy;
  const text = note?.querySelector(`[data-fs-note-text="${lang}"]`)?.textContent || "";
  const status = btn.closest(".fs-notes")?.querySelector("[data-fs-copied]");
  void copyText(text).then((ok) => {
    if (!status) return;
    status.textContent = ok
      ? I.S("Copied. Now paste it in your message.", "Copiada. Ahora péguela en su mensaje.")
      : I.S(
          "Could not copy. Press and hold the note to copy it.",
          "No se pudo copiar. Mantenga presionada la nota para copiarla.",
        );
  });
  return true;
}
