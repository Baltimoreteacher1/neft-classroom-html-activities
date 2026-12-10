// WIDA Practice Tests 2-Minute Tool Try-It dialog: lets students practice ACCESS Online tools
// (Highlighter, Line Guide, Magnifier & Colors, Speaking Countdown) in a calm, on-demand modal
// before starting a test. Zero external dependencies, keyboard accessible, bilingual EN/ES.
import { html, icon } from "../util.js";

const FALLBACK_I = { T: (en) => en, S: (en) => en };

const CONTRAST_STYLE = {
  default: { bg: "#ffffff", fg: "#14213d", border: "#cbd5e1" },
  "black-cream": { bg: "#fff8e1", fg: "#14213d", border: "#d6c38d" },
  "yellow-blue": { bg: "#0b2545", fg: "#ffeb3b", border: "#1d4f91" },
};

const LINES_EN = [
  "1. Scientists watch how bees move between bright flowers.",
  "2. Pollen sticks to each bee as it gathers nectar.",
  "3. When the bee visits the next flower, new seeds can grow.",
];

/** Render the on-demand 2-Minute Tool Try-It `<dialog>` markup. */
export function sandboxDialogHTML(I = FALLBACK_I) {
  return html`<dialog class="wt-dialog wt-sandbox" aria-labelledby="wtSandboxTitle">
    <header class="wt-sandbox-head">
      <div>
        <h2 id="wtSandboxTitle">${I.T("2-Minute Tool Try-It", "Prueba de herramientas (2 min)")}</h2>
        <p class="wt-sandbox-intro">
          ${I.T(
            "Try each ACCESS Online tool before you start. None of this is scored.",
            "Prueba cada herramienta de ACCESS Online antes de empezar. Nada de esto se califica.",
          )}
        </p>
      </div>
      <span class="wt-sandbox-progress" data-sb-progress>
        ${I.T("0 / 4 tried", "0 / 4 probadas")}
      </span>
    </header>

    <ol class="wt-sandbox-steps">
      <li class="wt-sandbox-step" data-sb-step="1">
        <div class="wt-sandbox-step-head">
          <h3>
            ${icon("highlighter")}
            <span>${I.T("1. Highlighter", "1. Resaltador")}</span>
          </h3>
          <span class="wt-sandbox-done" data-sb-done hidden>
            ${icon("check")} ${I.T("Tried", "Probado")}
          </span>
        </div>
        <p class="wt-sandbox-hint">
          ${I.T(
            "Select any word or phrase below to turn yellow highlight on or off.",
            "Selecciona una palabra o frase abajo para activar o quitar el resaltado amarillo.",
          )}
        </p>
        <p class="wt-sb-sentence">
          The class
          <button type="button" class="wt-sb-word" data-sb-hl aria-pressed="false">planted</button>
          three
          <button type="button" class="wt-sb-word" data-sb-hl aria-pressed="false">sunflower seeds</button>
          in the
          <button type="button" class="wt-sb-word" data-sb-hl aria-pressed="false">school garden</button>.
        </p>
      </li>

      <li class="wt-sandbox-step" data-sb-step="2">
        <div class="wt-sandbox-step-head">
          <h3>
            ${icon("line-guide")}
            <span>${I.T("2. Line Guide", "2. Guía de línea")}</span>
          </h3>
          <span class="wt-sandbox-done" data-sb-done hidden>
            ${icon("check")} ${I.T("Tried", "Probado")}
          </span>
        </div>
        <p class="wt-sandbox-hint">
          ${I.T(
            "Drag the bar, tap a line, or press Up and Down arrows to move the reading guide.",
            "Arrastra la barra, toca una línea o usa las flechas Arriba y Abajo para mover la guía.",
          )}
        </p>
        <div class="wt-sb-guide-wrap">
          <div class="wt-sb-lines" data-sb-lines style="position:relative">
            ${LINES_EN.map(
              (line, idx) =>
                html`<p class="wt-sb-line" data-sb-line="${idx}">${line}</p>`,
            )}
            <div
              class="wt-sb-guide"
              data-sb-guide
              role="slider"
              tabindex="0"
              aria-label="${I.S("Line Guide position", "Posición de la guía de línea")}"
              aria-valuemin="1"
              aria-valuemax="3"
              aria-valuenow="1"
              style="position:absolute;left:0;right:0;top:0;height:2.1rem;background:rgba(148,163,184,0.28);border-bottom:3px solid #1d4f91;border-radius:6px;cursor:ns-resize"
            ></div>
          </div>
          <div class="wt-sb-guide-btns">
            <button
              type="button"
              class="btn btn-small"
              data-sb-move="-1"
              aria-label="${I.S("Move line guide up", "Subir la guía de línea")}"
            >
              ↑ ${I.T("Up", "Subir")}
            </button>
            <button
              type="button"
              class="btn btn-small"
              data-sb-move="1"
              aria-label="${I.S("Move line guide down", "Bajar la guía de línea")}"
            >
              ↓ ${I.T("Down", "Bajar")}
            </button>
          </div>
        </div>
      </li>

      <li class="wt-sandbox-step" data-sb-step="3">
        <div class="wt-sandbox-step-head">
          <h3>
            ${icon("search")}
            <span>${I.T("3. Magnifier & Colors", "3. Lupa y colores")}</span>
          </h3>
          <span class="wt-sandbox-done" data-sb-done hidden>
            ${icon("check")} ${I.T("Tried", "Probado")}
          </span>
        </div>
        <p class="wt-sandbox-hint">
          ${I.T(
            "Test zooming in or switching screen colors.",
            "Prueba acercar el texto o cambiar los colores de la pantalla.",
          )}
        </p>
        <div class="wt-sb-controls">
          <button type="button" class="btn btn-small" data-sb-zoom aria-pressed="false">
            ${I.T("Zoom x1.5", "Lupa x1.5")}
          </button>
          <button
            type="button"
            class="btn btn-small"
            data-sb-color="black-cream"
            aria-pressed="false"
          >
            ${I.T("Black on cream", "Negro sobre crema")}
          </button>
          <button
            type="button"
            class="btn btn-small"
            data-sb-color="yellow-blue"
            aria-pressed="false"
          >
            ${I.T("Yellow on blue", "Amarillo sobre azul")}
          </button>
          <button
            type="button"
            class="btn btn-small btn-ghost"
            data-sb-color="default"
            aria-pressed="true"
          >
            ${I.T("Default", "Normal")}
          </button>
        </div>
        <div
          class="wt-sb-preview"
          data-sb-preview
          data-sb-contrast="default"
          style="padding:0.75rem 1rem;border-radius:10px;border:1px solid #cbd5e1;background:#ffffff;color:#14213d;margin-top:0.5rem"
        >
          ${I.T(
            "Preview: Reading tools stay on the top bar during the test.",
            "Vista previa: Las herramientas de lectura están siempre en la barra superior.",
          )}
        </div>
      </li>

      <li class="wt-sandbox-step" data-sb-step="4">
        <div class="wt-sandbox-step-head">
          <h3>
            ${icon("speaking")}
            <span>${I.T("4. Speaking Countdown", "4. Cuenta regresiva oral")}</span>
          </h3>
          <span class="wt-sandbox-done" data-sb-done hidden>
            ${icon("check")} ${I.T("Tried", "Probado")}
          </span>
        </div>
        <p class="wt-sandbox-hint">
          ${I.T(
            "During Speaking, a green circle means keep talking. In the last 10 seconds it becomes a red octagon.",
            "En Expresión oral, el círculo verde significa sigue hablando. En los últimos 10 segundos cambia a un octágono rojo.",
          )}
        </p>
        <div class="wt-sb-countdown">
          <button type="button" class="btn btn-small" data-sb-countdown>
            ${I.T("Preview 10s countdown", "Ver cuenta regresiva de 10 s")}
          </button>
          <span class="wt-rec-indicator is-go" data-sb-ind aria-hidden="true"></span>
          <span class="wt-sb-cd-label" data-sb-cd-label>
            ${I.T("Green circle: keep speaking", "Círculo verde: sigue hablando")}
          </span>
        </div>
      </li>
    </ol>

    <p class="sr-only" data-sb-live role="status" aria-live="polite"></p>

    <form method="dialog" class="wt-sandbox-foot">
      <button class="btn btn-primary" value="close">${I.T("Done", "Listo")}</button>
    </form>
  </dialog>`;
}

/**
 * Wire up interactive handlers for the 2-Minute Tool Try-It dialog inside `root`.
 * Returns a cleanup function that removes all listeners and stops any active preview timer.
 */
export function mountSandbox(root, I = FALLBACK_I) {
  if (!root) return () => {};
  const dialog = root.querySelector("dialog.wt-sandbox");
  if (!dialog) return () => {};

  const tried = new Set();
  const progress = dialog.querySelector("[data-sb-progress]");
  const live = dialog.querySelector("[data-sb-live]");
  const linesBox = dialog.querySelector("[data-sb-lines]");
  const guide = dialog.querySelector("[data-sb-guide]");
  const preview = dialog.querySelector("[data-sb-preview]");
  const zoomBtn = dialog.querySelector("[data-sb-zoom]");
  const cdBtn = dialog.querySelector("[data-sb-countdown]");
  const cdInd = dialog.querySelector("[data-sb-ind]");
  const cdLabel = dialog.querySelector("[data-sb-cd-label]");

  let lineIndex = 0;
  let dragging = false;
  let zoomed = false;
  let contrast = "default";
  let cdTimer = 0;

  const say = (msg) => {
    if (!live) return;
    live.textContent = "";
    setTimeout(() => {
      live.textContent = msg;
    }, 20);
  };

  const markDone = (step) => {
    if (tried.has(step)) return;
    tried.add(step);
    const card = dialog.querySelector(`[data-sb-step="${step}"]`);
    card?.classList.add("is-done");
    const badge = card?.querySelector("[data-sb-done]");
    if (badge) badge.hidden = false;
    if (progress) {
      progress.textContent = I.S(`${tried.size} / 4 tried`, `${tried.size} / 4 probadas`);
    }
  };

  const placeGuide = (idx, announceChange = true) => {
    const lines = [...dialog.querySelectorAll("[data-sb-line]")];
    const max = Math.max(0, lines.length - 1);
    lineIndex = Math.max(0, Math.min(max, idx));
    const target = lines[lineIndex];
    if (guide) {
      const top = target ? target.offsetTop : lineIndex * 34;
      const height = target && target.offsetHeight ? target.offsetHeight : 34;
      guide.style.top = `${top}px`;
      guide.style.height = `${height}px`;
      guide.setAttribute("aria-valuenow", String(lineIndex + 1));
    }
    if (announceChange) {
      markDone(2);
      say(I.S(`Line guide on line ${lineIndex + 1} of 3`, `Guía de línea en la línea ${lineIndex + 1} de 3`));
    }
  };

  const applyPreview = () => {
    if (!preview) return;
    const theme = CONTRAST_STYLE[contrast] || CONTRAST_STYLE.default;
    preview.dataset.sbContrast = contrast;
    preview.style.backgroundColor = theme.bg;
    preview.style.color = theme.fg;
    preview.style.borderColor = theme.border;
    preview.style.fontSize = zoomed ? "1.35em" : "";
    if (zoomBtn) zoomBtn.setAttribute("aria-pressed", String(zoomed));
    for (const b of dialog.querySelectorAll("[data-sb-color]")) {
      b.setAttribute("aria-pressed", String(b.dataset.sbColor === contrast));
    }
  };

  const stopCountdown = () => {
    if (cdTimer) {
      clearInterval(cdTimer);
      cdTimer = 0;
    }
  };

  const runCountdown = () => {
    stopCountdown();
    markDone(4);
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (reduced) {
      if (cdInd) {
        cdInd.className = "wt-rec-indicator is-stop";
        cdInd.style.setProperty("--fill", "1");
      }
      const msg = I.S(
        "Red octagon: last 10 seconds, then Recording Finished.",
        "Octágono rojo: últimos 10 segundos y luego Grabación terminada.",
      );
      if (cdLabel) cdLabel.textContent = msg;
      say(msg);
      return;
    }

    // Accelerated 3-second preview: 5 steps of 600ms (green -> red octagon filling -> finished).
    const frames = [
      {
        cls: "wt-rec-indicator is-go",
        fill: "0",
        text: I.S("Green circle: keep speaking...", "Círculo verde: sigue hablando..."),
      },
      {
        cls: "wt-rec-indicator is-stop",
        fill: "0.25",
        text: I.S("Red octagon: 10 seconds left", "Octágono rojo: quedan 10 segundos"),
      },
      {
        cls: "wt-rec-indicator is-stop",
        fill: "0.5",
        text: I.S("Red octagon: 6 seconds left", "Octágono rojo: quedan 6 segundos"),
      },
      {
        cls: "wt-rec-indicator is-stop",
        fill: "0.8",
        text: I.S("Red octagon: 2 seconds left", "Octágono rojo: quedan 2 segundos"),
      },
      {
        cls: "wt-rec-indicator is-stop",
        fill: "1",
        text: I.S("Recording Finished", "Grabación terminada"),
      },
    ];

    let step = 0;
    const renderFrame = (f) => {
      if (cdInd) {
        cdInd.className = f.cls;
        cdInd.style.setProperty("--fill", f.fill);
      }
      if (cdLabel) cdLabel.textContent = f.text;
    };

    renderFrame(frames[0]);
    say(frames[0].text);
    cdTimer = setInterval(() => {
      step += 1;
      if (step >= frames.length) {
        stopCountdown();
        return;
      }
      renderFrame(frames[step]);
      if (step === 1 || step === frames.length - 1) say(frames[step].text);
    }, 600);
  };

  const onClick = (e) => {
    const hl = e.target.closest("[data-sb-hl]");
    if (hl) {
      const next = hl.getAttribute("aria-pressed") !== "true";
      hl.setAttribute("aria-pressed", String(next));
      hl.classList.toggle("is-hl", next);
      hl.style.backgroundColor = next ? "#fef08a" : "";
      hl.style.color = next ? "#14213d" : "";
      markDone(1);
      say(
        next
          ? I.S(`Highlighted "${hl.textContent.trim()}"`, `Resaltado "${hl.textContent.trim()}"`)
          : I.S(`Removed highlight on "${hl.textContent.trim()}"`, `Se quitó el resaltado de "${hl.textContent.trim()}"`),
      );
      return;
    }

    const moveBtn = e.target.closest("[data-sb-move]");
    if (moveBtn) {
      placeGuide(lineIndex + Number(moveBtn.dataset.sbMove || 0), true);
      return;
    }

    const lineEl = e.target.closest("[data-sb-line]");
    if (lineEl) {
      placeGuide(Number(lineEl.dataset.sbLine || 0), true);
      return;
    }

    if (e.target.closest("[data-sb-zoom]")) {
      zoomed = !zoomed;
      applyPreview();
      markDone(3);
      say(zoomed ? I.S("Magnifier set to x1.5", "Lupa en x1.5") : I.S("Magnifier off", "Lupa apagada"));
      return;
    }

    const colorBtn = e.target.closest("[data-sb-color]");
    if (colorBtn) {
      contrast = colorBtn.dataset.sbColor || "default";
      applyPreview();
      markDone(3);
      say(I.S(`Color preview: ${colorBtn.textContent.trim()}`, `Vista previa de color: ${colorBtn.textContent.trim()}`));
      return;
    }

    if (e.target.closest("[data-sb-countdown]")) {
      runCountdown();
    }
  };

  const onGuideKey = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      placeGuide(lineIndex + 1, true);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      placeGuide(lineIndex - 1, true);
    }
  };

  const indexFromPointer = (clientY) => {
    if (!linesBox) return lineIndex;
    const rect = linesBox.getBoundingClientRect();
    const rel = Math.max(0, Math.min(rect.height - 1, clientY - rect.top));
    return Math.min(2, Math.floor((rel / Math.max(1, rect.height)) * 3));
  };

  const onPointerDown = (e) => {
    dragging = true;
    guide?.setPointerCapture?.(e.pointerId);
    placeGuide(indexFromPointer(e.clientY), true);
  };
  const onPointerMove = (e) => {
    if (!dragging) return;
    const next = indexFromPointer(e.clientY);
    if (next !== lineIndex) placeGuide(next, true);
  };
  const onPointerUp = () => {
    dragging = false;
  };

  const onTriggerClick = (e) => {
    if (!e.target.closest("[data-wida-sandbox]")) return;
    if (!dialog.open) dialog.showModal?.();
    placeGuide(lineIndex, false);
  };

  const onClose = () => {
    stopCountdown();
  };

  dialog.addEventListener("click", onClick);
  dialog.addEventListener("close", onClose);
  guide?.addEventListener("keydown", onGuideKey);
  guide?.addEventListener("pointerdown", onPointerDown);
  guide?.addEventListener("pointermove", onPointerMove);
  guide?.addEventListener("pointerup", onPointerUp);
  root.addEventListener("click", onTriggerClick);

  placeGuide(0, false);

  return () => {
    stopCountdown();
    dialog.removeEventListener("click", onClick);
    dialog.removeEventListener("close", onClose);
    guide?.removeEventListener("keydown", onGuideKey);
    guide?.removeEventListener("pointerdown", onPointerDown);
    guide?.removeEventListener("pointermove", onPointerMove);
    guide?.removeEventListener("pointerup", onPointerUp);
    root.removeEventListener("click", onTriggerClick);
  };
}
