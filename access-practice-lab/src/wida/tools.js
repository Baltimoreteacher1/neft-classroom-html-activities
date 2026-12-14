// Test tools for WIDA Practice Tests, matching the ACCESS Online embedded universal tools (WIDA, "Preparing
// Students for ACCESS Online", rev. 9/2026): Help, Options > Color Preferences, Highlighter, Magnifier
// (Off, x1.5, x2.0, x3.0, x4.0), Line Guide (underline or gray bar) and, in Writing only, a Notepad.
// Every tool is a real button with a name and works by keyboard. Highlights live on screen only.
import { html, icon, raw } from "../util.js";
import { saveSettings } from "./store.js";

export const COLOR_PREFS = [
  ["default", "Black on white", "Negro sobre blanco"],
  ["black-rose", "Black on rose", "Negro sobre rosa"],
  ["yellow-blue", "Yellow on blue", "Amarillo sobre azul"],
  ["white-black", "White on black", "Blanco sobre negro"],
  ["black-cream", "Black on cream", "Negro sobre crema"],
  ["gray-green", "Dark gray on light green", "Gris oscuro sobre verde claro"],
];
export const ZOOMS = [1, 1.5, 2, 3, 4];

const toolBtn = (I, id, ico, en, es, pressed = null, extra = "") =>
  html`<button
    type="button"
    class="wt-tool"
    data-wt-tool="${id}"
    ${raw(pressed === null ? "" : `aria-pressed="${pressed}"`)}
    ${raw(extra)}
    title="${I.S(en, es)}"
  >
    ${icon(ico)}<span class="wt-tool-label">${I.T(en, es)}</span>
  </button>`;

export const zoomLabel = (z) => (z === 1 ? "Off" : `x${z.toFixed(1)}`);

export function toolbarHTML(I, S) {
  const z = S.settings.zoom;
  return html`<div
    class="wt-tools"
    role="toolbar"
    aria-label="${I.S("Test tools", "Herramientas de la prueba")}"
  >
    ${toolBtn(I, "help", "info", "Help", "Ayuda")}
    ${toolBtn(I, "options", "settings", "Options", "Opciones", null, `aria-haspopup="dialog"`)}
    ${toolBtn(I, "highlight", "highlighter", "Highlighter", "Resaltador", S.tool === "highlight")}
    ${toolBtn(I, "cross", "x", "Cross Off", "Tachar", S.tool === "cross")}
    ${toolBtn(I, "mask", "lock", "Answer Masking", "Ocultar respuestas", Boolean(S.mask))}
    ${toolBtn(I, "zoom", "search", `Magnifier ${zoomLabel(z)}`, `Lupa ${zoomLabel(z)}`, z > 1)}
    ${toolBtn(I, "line", "line-guide", "Line Guide", "Guía de línea", S.lineGuide)}
    ${toolBtn(I, "pause", "pause", "Pause", "Pausa", Boolean(S.paused))}
    ${S.domain === "writing" ? toolBtn(I, "notepad", "notepad", "Notepad", "Bloc de notas", S.notepadOpen) : ""}
  </div>`;
}

export function optionsHTML(I, S) {
  const s = S.settings;
  return html`<dialog class="wt-dialog wt-options" aria-labelledby="wtOptTitle">
    <h2 id="wtOptTitle">${I.T("Options", "Opciones")}</h2>
    <fieldset>
      <legend>${I.T("Color Preferences", "Preferencias de color")}</legend>
      <div class="wt-swatches">
        ${COLOR_PREFS.map(
          ([v, en, es]) =>
            html`<label class="wt-swatch" data-swatch="${v}">
              <input
                type="radio"
                name="wtColor"
                value="${v}"
                data-wt-setting="contrast"
                ${raw(s.contrast === v ? "checked" : "")}
              />
              <span class="wt-swatch-chip" aria-hidden="true">Aa</span><span>${I.T(en, es)}</span>
            </label>`,
        )}
      </div>
    </fieldset>
    <fieldset>
      <legend>${I.T("Line Guide", "Guía de línea")}</legend>
      <label
        ><input
          type="radio"
          name="wtLine"
          value="bar"
          data-wt-setting="lineStyle"
          ${raw(s.lineStyle !== "underline" ? "checked" : "")}
        />
        ${I.T("Gray bar", "Barra gris")}</label
      >
      <label
        ><input
          type="radio"
          name="wtLine"
          value="underline"
          data-wt-setting="lineStyle"
          ${raw(s.lineStyle === "underline" ? "checked" : "")}
        />
        ${I.T("Underline", "Subrayado")}</label
      >
    </fieldset>
    <fieldset>
      <legend>${I.T("Volume", "Volumen")}</legend>
      <label class="wt-volume">
        <span aria-hidden="true">${icon("volume")}</span>
        <input
          type="range"
          min="0.2"
          max="1"
          step="0.1"
          value="${Number(s.volume ?? 1)}"
          data-wt-setting="volume"
          aria-label="${I.S("Test audio volume", "Volumen del audio de la prueba")}"
        />
      </label>
    </fieldset>
    <form method="dialog">
      <button class="btn btn-primary" value="close">${I.T("Done", "Listo")}</button>
    </form>
  </dialog>`;
}

export function helpHTML(I) {
  const rows = [
    [
      "Next arrow",
      "Flecha Siguiente",
      "Goes to the next screen. It turns on after the audio ends or after you choose an answer. You cannot go back to change an answer, except in Writing.",
      "Pasa a la siguiente pantalla. Se activa cuando termina el audio o cuando eliges una respuesta. No puedes regresar a cambiar una respuesta, excepto en Escritura.",
    ],
    [
      "Play",
      "Reproducir",
      "Press Play to start the audio. It plays one time.",
      "Presiona Reproducir para empezar el audio. Suena una sola vez.",
    ],
    [
      "Options",
      "Opciones",
      "Color Preferences change the text and background colors. You can also choose how the Line Guide looks.",
      "Las preferencias de color cambian los colores del texto y del fondo. También puedes elegir cómo se ve la guía de línea.",
    ],
    [
      "Highlighter",
      "Resaltador",
      "Turn it on, then drag across words. Drag across a highlight again to remove it. You cannot choose an answer while the highlighter is on.",
      "Actívalo y arrastra sobre las palabras. Vuelve a arrastrar para quitarlo. No puedes elegir una respuesta mientras el resaltador está activado.",
    ],
    [
      "Cross Off",
      "Tachar",
      "Turn it on, then click an answer to cross it out. Click it again to undo. Press A, B, C or D to cross off an answer from the keyboard. A crossed-out answer is still a choice; crossing off does not change your answer.",
      "Actívalo y haz clic en una respuesta para tacharla. Haz clic otra vez para deshacer. Presiona A, B, C o D para tachar desde el teclado. Una respuesta tachada sigue siendo una opción; tachar no cambia tu respuesta.",
    ],
    [
      "Answer Masking",
      "Ocultar respuestas",
      "Hides the answer choices until you point at one, so you can think before you look. Move the pointer away or press Tab to hide them again.",
      "Oculta las respuestas hasta que señalas una, para que pienses antes de mirar. Aleja el puntero o presiona Tab para ocultarlas otra vez.",
    ],
    [
      "Pause",
      "Pausa",
      "Covers the screen and stops the audio. Press Pause again, or Escape, to go back to the question.",
      "Cubre la pantalla y detiene el audio. Presiona Pausa otra vez, o Escape, para volver a la pregunta.",
    ],
    [
      "Magnifier",
      "Lupa",
      "Makes the screen bigger: x1.5, x2.0, x3.0, x4.0, then Off.",
      "Agranda la pantalla: x1.5, x2.0, x3.0, x4.0 y luego apagado.",
    ],
    [
      "Line Guide",
      "Guía de línea",
      "A gray bar or line that helps you keep your place. Drag the arrow box, or use the arrow keys.",
      "Una barra o línea que te ayuda a no perderte. Arrastra el cuadro de flechas o usa las flechas del teclado.",
    ],
    [
      "Notepad (Writing)",
      "Bloc de notas (Escritura)",
      "Plan your ideas. You can move it. What you write in the Notepad is not scored.",
      "Planea tus ideas. Puedes moverlo. Lo que escribes en el bloc de notas no se califica.",
    ],
  ];
  return html`<dialog class="wt-dialog wt-help" aria-labelledby="wtHelpTitle">
    <h2 id="wtHelpTitle">${I.T("Help", "Ayuda")}</h2>
    <dl>
      ${rows.map(
        ([en, es, d, de]) =>
          html`<dt>${I.T(en, es)}</dt>
            <dd>${I.T(d, de)}</dd>`,
      )}
    </dl>
    <form method="dialog">
      <button class="btn btn-primary" value="close">${I.T("Close", "Cerrar")}</button>
    </form>
  </dialog>`;
}

/** Apply display settings and tool states to the app root. */
export function applyDisplay(root, S) {
  const app = root.querySelector(".wt-app");
  if (!app) return;
  app.dataset.contrast = S.settings.contrast;
  app.dataset.lineStyle = S.settings.lineStyle || "bar";
  app.style.setProperty("--wt-zoom", String(S.settings.zoom));
  app.classList.toggle("is-zoomed", S.settings.zoom > 1);
  app.classList.toggle("is-highlighting", S.tool === "highlight");
  app.classList.toggle("is-crossing", S.tool === "cross");
  app.classList.toggle("is-masked", Boolean(S.mask));
  app.classList.toggle("is-paused", Boolean(S.paused));
  const guide = app.querySelector(".wt-lineguide");
  if (guide) guide.hidden = !S.lineGuide;
  const pad = app.querySelector(".wt-notepad");
  if (pad) pad.hidden = !(S.notepadOpen && S.domain === "writing");
  for (const b of app.querySelectorAll("[data-wt-tool]")) {
    const t = b.dataset.wtTool;
    if (t === "highlight") b.setAttribute("aria-pressed", String(S.tool === "highlight"));
    if (t === "cross") b.setAttribute("aria-pressed", String(S.tool === "cross"));
    if (t === "mask") b.setAttribute("aria-pressed", String(Boolean(S.mask)));
    if (t === "pause") b.setAttribute("aria-pressed", String(Boolean(S.paused)));
    if (t === "line") b.setAttribute("aria-pressed", String(S.lineGuide));
    if (t === "notepad") b.setAttribute("aria-pressed", String(Boolean(S.notepadOpen)));
    if (t === "zoom") {
      b.setAttribute("aria-pressed", String(S.settings.zoom > 1));
      const label = b.querySelector(".wt-tool-label");
      if (label)
        label.textContent = label.textContent.replace(/(Off|x\d\.\d)$/, zoomLabel(S.settings.zoom));
    }
  }
  // While the highlighter is on, answers cannot be chosen (as on ACCESS Online).
  for (const input of app.querySelectorAll(".wt-choice input"))
    input.disabled = S.tool === "highlight" || input.dataset.locked === "1";
}
/** The highlighted phrases on screen, in reading order. */
export function collectHighlights(scope) {
  return [...(scope?.querySelectorAll("mark.wt-hl") || [])]
    .map((m) => m.textContent.trim())
    .filter(Boolean);
}

/** Re-apply saved highlight phrases to a freshly rendered passage (each phrase once, never inside a mark). */
export function applyHighlights(scope, phrases = []) {
  if (!scope || !phrases.length) return 0;
  let applied = 0;
  for (const phrase of phrases.slice(0, 30)) {
    if (!phrase) continue;
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement?.closest("mark.wt-hl")) continue;
      const at = node.nodeValue.indexOf(phrase);
      if (at < 0) continue;
      const range = document.createRange();
      range.setStart(node, at);
      range.setEnd(node, at + phrase.length);
      const mark = document.createElement("mark");
      mark.className = "wt-hl";
      try {
        range.surroundContents(mark);
        applied += 1;
      } catch {}
      break;
    }
  }
  return applied;
}

/** Wrap the current selection in a highlight, or remove highlights it touches. */
export function highlightSelection(root) {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  const node = range.commonAncestorContainer;
  const host = node.nodeType === 1 ? node : node.parentElement;
  if (!host?.closest(".wt-hl-zone") || !root.contains(host)) return;
  const marks = [...root.querySelectorAll("mark.wt-hl")].filter((m) => range.intersectsNode(m));
  if (marks.length) {
    for (const m of marks) m.replaceWith(...m.childNodes);
  } else {
    const mark = document.createElement("mark");
    mark.className = "wt-hl";
    try {
      range.surroundContents(mark);
    } catch {
      mark.append(range.extractContents());
      range.insertNode(mark);
    }
  }
  sel.removeAllRanges();
}

/** Handle a toolbar click. Returns true when the click was a tool. */
export function onToolClick(e, root, S) {
  const btn = e.target.closest("[data-wt-tool]");
  if (!btn) return false;
  const t = btn.dataset.wtTool;
  if (t === "highlight") S.tool = S.tool === "highlight" ? "pointer" : "highlight";
  if (t === "cross") S.tool = S.tool === "cross" ? "pointer" : "cross";
  if (t === "mask") S.mask = !S.mask;
  if (t === "line") {
    S.lineGuide = !S.lineGuide;
    if (S.lineGuide) requestAnimationFrame(() => root.querySelector(".wt-lineguide-grip")?.focus());
  }
  if (t === "zoom") {
    S.settings.zoom = ZOOMS[(ZOOMS.indexOf(S.settings.zoom) + 1) % ZOOMS.length] || 1;
    saveSettings({ zoom: S.settings.zoom });
  }
  if (t === "notepad") S.notepadOpen = !S.notepadOpen;
  if (t === "help") root.querySelector(".wt-help")?.showModal?.();
  if (t === "options") root.querySelector(".wt-options")?.showModal?.();
  applyDisplay(root, S);
  return true;
}

export function onSettingChange(e, root, S) {
  const el = e.target.closest("[data-wt-setting]");
  if (!el) return false;
  const key = el.dataset.wtSetting;
  const value = el.type === "range" ? Number(el.value) : el.value;
  S.settings[key] = value;
  saveSettings({ [key]: value });
  applyDisplay(root, S);
  return true;
}

/** Line guide: drag its arrow box, or move it with the arrow keys while the box has focus. */
export function mountLineGuide(root) {
  const guide = root.querySelector(".wt-lineguide");
  const grip = root.querySelector(".wt-lineguide-grip");
  if (!guide || !grip) return () => {};
  let y = Math.round(window.innerHeight * 0.45);
  let dragging = false;
  const place = () => {
    y = Math.max(60, Math.min(window.innerHeight - 40, y));
    guide.style.top = `${y}px`;
  };
  const down = (e) => {
    dragging = true;
    grip.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    if (!dragging) return;
    y = e.clientY;
    place();
  };
  const up = () => {
    dragging = false;
  };
  const key = (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    y += e.key === "ArrowDown" ? 20 : -20;
    place();
  };
  place();
  grip.addEventListener("pointerdown", down);
  grip.addEventListener("pointermove", move);
  grip.addEventListener("pointerup", up);
  grip.addEventListener("keydown", key);
  return () => {
    grip.removeEventListener("pointerdown", down);
    grip.removeEventListener("pointermove", move);
    grip.removeEventListener("pointerup", up);
    grip.removeEventListener("keydown", key);
  };
}

/** Writing Notepad: a movable panel (drag its title bar). Not part of the answer. */
export function mountNotepad(root) {
  const pad = root.querySelector(".wt-notepad");
  const bar = pad?.querySelector(".wt-notepad-bar");
  if (!pad || !bar) return () => {};
  let start = null;
  const down = (e) => {
    if (e.target.closest("button")) return;
    const r = pad.getBoundingClientRect();
    start = { x: e.clientX - r.left, y: e.clientY - r.top };
    bar.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    if (!start) return;
    pad.style.left = `${Math.max(0, e.clientX - start.x)}px`;
    pad.style.top = `${Math.max(0, e.clientY - start.y)}px`;
    pad.style.right = "auto";
  };
  const up = () => {
    start = null;
  };
  bar.addEventListener("pointerdown", down);
  bar.addEventListener("pointermove", move);
  bar.addEventListener("pointerup", up);
  return () => {
    bar.removeEventListener("pointerdown", down);
    bar.removeEventListener("pointermove", move);
    bar.removeEventListener("pointerup", up);
  };
}
