// Writing Lab purpose step: choose a real reader and name the idea they need to understand.
import { announce, get, h, markDone, save, textBox } from "./wl-core.js";
import { bi } from "./wl-lang.js";

const READERS = [
  {
    id: "classmate",
    title: "A classmate",
    es: "Un compañero de clase",
    help: "Build on the ideas your class has studied.",
    helpEs: "Conecta con las ideas que estudió tu clase.",
  },
  {
    id: "younger",
    title: "A younger student",
    es: "Un estudiante menor",
    help: "Explain important words and include a clear example.",
    helpEs: "Explica las palabras importantes e incluye un ejemplo claro.",
  },
  {
    id: "community",
    title: "A family or community reader",
    es: "Alguien de tu familia o comunidad",
    help: "Make the idea clear to someone outside your class.",
    helpEs: "Aclara la idea para alguien fuera de tu clase.",
  },
];

export function stepAudience(root) {
  const saved = get("pub");
  const status = h("p", { class: "wl-audience__status", role: "status", "aria-live": "polite" });
  const options = h("div", { class: "wl-audience__options", role: "group", "aria-label": "Choose the reader for your writing" });
  const readerNote = h("p", { class: "wl-audience__note" });

  function paint(selected) {
    for (const button of options.children)
      button.setAttribute("aria-pressed", String(button.dataset.reader === selected));
    const reader = READERS.find((item) => item.id === selected);
    readerNote.replaceChildren(
      ...(reader
        ? [h("b", null, ...bi("Write for this reader: ", "Escribe para este lector: ")), ...bi(reader.help, reader.helpEs)]
        : bi("Choose a reader. You can change your choice later.", "Elige a quién le escribes. Puedes cambiarlo después.")),
    );
  }

  for (const reader of READERS) {
    options.append(
      h(
        "button",
        {
          type: "button",
          class: "wl-audience__choice",
          "aria-pressed": String(saved.reader === reader.id),
          "data-reader": reader.id,
          onclick: () => {
            save("pub", { reader: reader.id, readerLabel: reader.title });
            markDone("audience");
            paint(reader.id);
            status.textContent = `${reader.title} chosen. Your choice is saved on this device.`;
            announce(`${reader.title} chosen as your reader.`);
          },
        },
        h("span", { class: "wl-audience__icon", "aria-hidden": "true" }, reader.id === "classmate" ? "01" : reader.id === "younger" ? "02" : "03"),
        h("span", { class: "wl-audience__copy" }, h("b", null, ...bi(reader.title, reader.es)), h("span", null, ...bi(reader.help, reader.helpEs))),
        h("span", { class: "wl-audience__check", "aria-hidden": "true" }, "✓"),
      ),
    );
  }

  root.append(
    h("p", { class: "wl-field__hint" }, ...bi("Before you plan, decide who will read your writing. A real audience gives your ideas a purpose.", "Antes de planear, decide quién leerá tu texto. Un lector real les da propósito a tus ideas.")),
    options,
    readerNote,
    textBox({
      section: "pub",
      field: "purpose",
      label: "What is one important idea you want your reader to understand?",
      hint: "A few words are enough. You can answer in English or Spanish.",
      rows: 2,
    }),
    status,
  );
  paint(saved.reader);
}
