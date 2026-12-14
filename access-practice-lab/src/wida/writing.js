// Writing flow for WIDA Practice Tests, following ACCESS Online Writing: the input (directions, text, pictures,
// a model or sentence starter) on the left and the response box on the right; Cut, Copy, Paste and Underline;
// the Notepad (not scored); students may go back to earlier screens in Writing only. Tier A and Tier B/C each
// have two tasks. Grades 1–3 write in a paper booklet: the screen shows the task and a booklet to print.
import { BASE, html, icon } from "../util.js";
import { writingTasks } from "./engine.js";
import {
  S,
  T,
  domainRec,
  doneScreen,
  go,
  persist,
  pictureHTML,
  playButtonHTML,
  setNext,
  showScreen,
} from "./player.js";

const tasks = () => writingTasks(S.form, domainRec().tier || "BC");
const paper = () => S.form.writingMode === "paper";
/** Words at which the on-screen space gauge reads full. It is a page gauge, not a limit. */
const PAGE_WORDS = 220;

/** Keep only the markup the editor makes (underline and line breaks); everything else becomes text. */
export function cleanResponse(htmlText) {
  const tpl = document.createElement("template");
  tpl.innerHTML = String(htmlText || "");
  const walk = (node) => {
    let out = "";
    for (const c of node.childNodes) {
      if (c.nodeType === 3)
        out += c.textContent.replace(
          /[&<>]/g,
          (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch],
        );
      else if (c.nodeType === 1) {
        const tag = c.tagName.toLowerCase();
        if (tag === "br") out += "<br>";
        else if (tag === "u") out += `<u>${walk(c)}</u>`;
        else if (tag === "div" || tag === "p") out += `<div>${walk(c) || "<br>"}</div>`;
        else out += walk(c);
      }
    }
    return out;
  };
  return walk(tpl.content);
}
export const plainText = (htmlText) => {
  const tpl = document.createElement("template");
  tpl.innerHTML = String(htmlText || "").replace(/<br>|<\/div>/g, "\n");
  return tpl.content.textContent.trim();
};
export const wordCount = (text) => (text.match(/[\p{L}\p{N}'’-]+/gu) || []).length;

function inputHTML(task) {
  const key = `${task.id}:directions`;
  return html`<article class="wt-passage wt-writing-input">
    <p class="wt-folder-name">
      ${T(`Task ${tasks().indexOf(task) + 1} of ${tasks().length}`, `Tarea ${tasks().indexOf(task) + 1} de ${tasks().length}`)}
    </p>
    <h2 data-focus>${task.title}</h2>
    <p class="wt-directions-line">${task.directions}</p>
    ${playButtonHTML(key, T("Hear the directions", "Escuchar las instrucciones"))}
    ${pictureHTML(task.picture)} ${task.stimulus.map((p) => html`<p>${p}</p>`)}
    ${
      task.model
        ? html`<div class="wt-model">
            <strong>${T("Model", "Modelo")}</strong>
            <p>${task.model}</p>
          </div>`
        : ""
    }
    <div class="wt-prompt">
      <strong>${T("Write", "Escribe")}</strong>
      <p>${task.prompt}</p>
    </div>
    <details class="wt-planning">
      <summary>${T("Plan your writing", "Planea tu escritura")}</summary>
      <ul>
        ${task.planning.map((p) => html`<li>${p}</li>`)}
      </ul>
    </details>
  </article>`;
}

function editorHTML(task) {
  const saved = domainRec().responses?.[task.id] || "";
  return html`<div class="wt-response">
    <div
      class="wt-edit-tools"
      role="toolbar"
      aria-label="${S.I.S("Editing tools", "Herramientas de edición")}"
    >
      <button type="button" data-edit="cut">${T("Cut", "Cortar")}</button>
      <button type="button" data-edit="copy">${T("Copy", "Copiar")}</button>
      <button type="button" data-edit="paste">${T("Paste", "Pegar")}</button>
      <button type="button" data-edit="underline"><u>${T("Underline", "Subrayar")}</u></button>
      <button type="button" data-edit="undo">${T("Undo", "Deshacer")}</button>
      <button type="button" data-edit="redo">${T("Redo", "Rehacer")}</button>
    </div>
    ${paper() ? html`<p class="wt-paper-note">${icon("print")} ${T("In grades 1–3, you write your answer in your Writing booklet. You can also type here to practice.", "En los grados 1–3, escribes tu respuesta en tu cuadernillo de escritura. También puedes escribir aquí para practicar.")} <a href="${BASE}/wida-test/${S.cluster}/booklet" target="_blank" rel="noopener">${T("Print the booklet", "Imprimir el cuadernillo")}</a></p>` : ""}
    <div
      class="wt-editor"
      contenteditable="true"
      role="textbox"
      aria-multiline="true"
      spellcheck="false"
      autocorrect="off"
      autocapitalize="sentences"
      aria-label="${S.I.S("Your response", "Tu respuesta")}"
      data-wt-editor="${task.id}"
    >
      ${{ [Symbol.for("raw")]: "" }}
    </div>
    <div class="wt-space" aria-hidden="true">
      <span class="wt-space-fill" data-space-fill style="width:${Math.min(100, Math.round((wordCount(plainText(saved)) / PAGE_WORDS) * 100))}%"></span>
    </div>
    <p class="wt-wordcount" data-wordcount aria-live="polite">
      ${T(`${wordCount(plainText(saved))} words`, `${wordCount(plainText(saved))} palabras`)}
    </p>
  </div>`;
}

function taskScreen(n) {
  const task = tasks()[n];
  const last = n + 1 >= tasks().length;
  showScreen(
    html`<section class="wt-item is-split wt-writing">
      ${inputHTML(task)}${editorHTML(task)}
    </section>`,
    {
      next: {
        enabled: true,
        label: last ? S.I.S("Review", "Revisar") : S.I.S("Next", "Siguiente"),
        onNext: () => go(last ? "review" : `task:${n + 1}`),
      },
      back: n > 0 ? { onBack: () => go(`task:${n - 1}`) } : { onBack: () => go("directions") },
      progress: [n, tasks().length],
    },
  );
  const ed = S.root.querySelector("[data-wt-editor]");
  const saved = cleanResponse(domainRec().responses?.[task.id] || "");
  ed.innerHTML = saved;
  // The directions and the prompt can be heard, like the rest of the Writing directions in ACCESS Online.
  S.current = {
    key: `${task.id}:directions`,
    audioLines: [`Narrator: ${task.directions}`, `Narrator: ${task.prompt}`],
  };
  // Undo / Redo keep their own history: execCommand's undo stack is not dependable across browsers.
  const history = [saved];
  let pos = 0;
  const setWords = (text) => {
    const words = wordCount(plainText(text));
    const wc = S.root.querySelector("[data-wordcount]");
    if (wc) wc.textContent = S.I.S(`${words} words`, `${words} palabras`);
    const fill = S.root.querySelector("[data-space-fill]");
    if (fill) fill.style.width = `${Math.min(100, Math.round((words / PAGE_WORDS) * 100))}%`;
  };
  const save = (text) => {
    const d = domainRec();
    d.responses ||= {};
    d.responses[task.id] = text;
    persist();
    setWords(text);
  };
  const remember = (text) => {
    if (text === history[pos]) return;
    history.splice(pos + 1);
    history.push(text);
    if (history.length > 80) history.shift();
    pos = history.length - 1;
  };
  S.onStageInput = (e) => {
    if (!e.target.matches("[data-wt-editor]")) return;
    const text = cleanResponse(e.target.innerHTML);
    save(text);
    remember(text);
  };
  S.onStageClick = async (e) => {
    const b = e.target.closest("[data-edit]");
    if (!b) return;
    ed.focus();
    const cmd = b.dataset.edit;
    if (cmd === "undo" || cmd === "redo") {
      const next = cmd === "undo" ? pos - 1 : pos + 1;
      if (next < 0 || next >= history.length) return;
      pos = next;
      ed.innerHTML = history[pos];
      save(history[pos]);
      return;
    }
    if (cmd === "paste") {
      try {
        const text = await navigator.clipboard.readText();
        document.execCommand("insertText", false, text);
      } catch {
        b.title = S.I.S("Use Ctrl+V (or ⌘V) to paste.", "Usa Ctrl+V (o ⌘V) para pegar.");
      }
    } else document.execCommand(cmd);
    ed.dispatchEvent(new Event("input", { bubbles: true }));
  };
}

function reviewScreen() {
  const d = domainRec();
  const n = tasks().length;
  showScreen(
    html`<section class="wt-directions">
      <h2 data-focus>${T("Review your writing", "Revisa tu escritura")}</h2>
      ${
        !paper() && tasks().every((t) => !wordCount(plainText(d.responses?.[t.id] || "")))
          ? html`<p class="wt-alert" role="alert">
              ${T("You have not written anything yet. Choose Go to task and write your answer.", "Todavía no has escrito nada. Elige Ir a la tarea y escribe tu respuesta.")}
            </p>`
          : ""
      }
      <ul class="wt-review">
        ${tasks().map((t, i) => {
          const words = wordCount(plainText(d.responses?.[t.id] || ""));
          return html`<li>
            <span>${T(`Task ${i + 1}: ${t.title}`, `Tarea ${i + 1}: ${t.title}`)}</span>
            <span class="${words ? "" : "is-empty"}"
              >${words ? T(`${words} words`, `${words} palabras`) : paper() ? T("Written in the booklet", "Escrita en el cuadernillo") : T("Not started", "Sin empezar")}</span
            >
            <button type="button" class="btn btn-small" data-goto="${i}">
              ${T("Go to task", "Ir a la tarea")}
            </button>
          </li>`;
        })}
      </ul>
      <p>
        ${T("When you submit, your Writing test is finished.", "Cuando envíes, tu prueba de escritura termina.")}
      </p>
    </section>`,
    {
      next: {
        enabled: true,
        label: S.I.S("Submit", "Enviar"),
        onNext: () => {
          d.done = true;
          d.finishedAt = new Date().toISOString();
          go("done");
        },
      },
      back: { onBack: () => go(`task:${n - 1}`) },
      progress: [n, n],
    },
  );
  S.onStageClick = (e) => {
    const g = e.target.closest("[data-goto]");
    if (g) go(`task:${g.dataset.goto}`);
  };
}

function directions() {
  const tier = domainRec().tier === "BC" ? "B/C" : "A";
  showScreen(
    html`<section class="wt-directions">
      <h2>${T("Writing Test", "Prueba de escritura")}</h2>
      ${pictureHTML({ emoji: [paper() ? "✏️" : "⌨️"], alt: "" }, "is-small")}
      <ol class="wt-steps">
        <li>
          ${T("Read the directions and look at the pictures on the left.", "Lee las instrucciones y mira las imágenes a la izquierda.")}
        </li>
        <li>
          ${paper() ? T("Write your answer in your Writing booklet.", "Escribe tu respuesta en tu cuadernillo de escritura.") : T("Type your answer in the box on the right. There is no spell check.", "Escribe tu respuesta en el cuadro de la derecha. No hay corrector de ortografía.")}
        </li>
        <li>
          ${T("Use the Notepad to plan. The Notepad is not scored.", "Usa el bloc de notas para planear. El bloc de notas no se califica.")}
        </li>
        <li>
          ${T("In Writing you can go back to an earlier screen.", "En Escritura puedes regresar a una pantalla anterior.")}
        </li>
      </ol>
      <p class="wt-note">
        ${T(`Writing tier: ${tier} · ${tasks().length} tasks`, `Nivel de la prueba: ${tier} · ${tasks().length} tareas`)}
      </p>
    </section>`,
    {
      next: {
        enabled: true,
        label: S.I.S("Begin the test", "Comenzar la prueba"),
        onNext: () => go("task:0"),
      },
    },
  );
  S.onStageClick = null;
  S.onStageInput = null;
}

export function writingStep(step) {
  S.onStageInput = null;
  setNext(true);
  if (step === "directions") return directions();
  if (step === "review") return reviewScreen();
  if (step === "done") return doneScreen();
  const n = Number(step.split(":")[1]);
  if (!tasks()[n]) return go("directions");
  return taskScreen(n);
}
