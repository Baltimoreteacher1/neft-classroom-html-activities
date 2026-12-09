// Draw your version (Art Museum room studio). The learner draws their own version of a painting with that painting's
// colours, can trace over a faint copy of it, and then tells how their version is the same and different, by
// typing or by saying it (speech becomes editable text). WIDA domains: Writing and Speaking.
// Drawing works with a pointer, a finger, or the keyboard (arrow keys move the brush, Space lifts or lowers it).
// The picture is saved on this device only (its own storage key, a small WebP), never uploaded.
import { artSVG } from "../art-museum/art.js";
import { BAND_DEMAND, countWords, STORE_PREFIX } from "../art-museum/model.js";
import { storage, html, raw } from "../util.js";
import {
  closeButtonHTML,
  dictateButtonHTML,
  domainTagsHTML,
  markDomain,
  openDialog,
  wireDictation,
} from "./art-museum-kit.js";

const W = 800;
const H = 600;
const SIZES = { s: 6, m: 14, l: 28 };
const drawKey = (band, artId) => `${STORE_PREFIX}${band}:draw:${artId}`;

/** The learner's saved picture for an artwork, as a data URL, or "". */
export function savedDrawing(band, artId) {
  const v = storage.get(drawKey(band, artId)) || "";
  return /^data:image\/(webp|png|jpeg);base64,/.test(v) ? v : "";
}

/** The painting's own colours, most used first (up to 8), plus black and white for outlines and erasing mistakes. */
export function paletteOf(artId) {
  const counts = new Map();
  for (const m of artSVG(artId).matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)) {
    let hex = m[1].toLowerCase();
    if (hex.length === 3) hex = hex.replace(/./g, (c) => c + c);
    counts.set(`#${hex}`, (counts.get(`#${hex}`) || 0) + 1);
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  return [...new Set([...top.slice(0, 8), "#1f2430", "#ffffff"])];
}

/** The frame for talking about a drawing, sized to the band. Spanish is a draft. */
export function drawFrame(band) {
  if (band === "K" || band === "1")
    return { en: "My picture has ___.", es: "Mi dibujo tiene ___." };
  if (band === "2-3")
    return {
      en: "In my version, I added ___. I changed ___.",
      es: "En mi versión, agregué ___. Cambié ___.",
    };
  if (band === "3-5")
    return {
      en: "My version is like the painting because ___. It is different because ___.",
      es: "Mi versión se parece a la pintura porque ___. Es diferente porque ___.",
    };
  return {
    en: "I kept ___ from the original, but I changed ___ to show ___.",
    es: "Conservé ___ del original, pero cambié ___ para mostrar ___.",
  };
}

/** The button under a painting. */
export function drawButtonHTML(I, band, art, drawn) {
  const done = Boolean(drawn[art.id]);
  return html`<button
    type="button"
    class="am-tool ${done ? "is-done" : ""}"
    data-am-draw="${art.id}"
  >
    <span class="am-tool-ico" aria-hidden="true">🎨</span>
    <span class="am-tool-name">${I.T("Draw", "Dibuja")}</span>
    <span class="am-tool-state"
      >${done ? I.T("Saved ✓", "Guardado ✓") : I.T("Your version", "Tu versión")}</span
    >
  </button>`;
}

/** The learner's picture beside the painting, once saved. */
export function drawingThumbHTML(I, band, art, drawn) {
  const src = drawn[art.id] ? savedDrawing(band, art.id) : "";
  if (!src) return "";
  const said = drawn[art.id].text;
  return html`<figure class="am-mine">
    <img
      src="${src}"
      alt="${said ? I.S(`Your drawing: ${said}`, `Tu dibujo: ${said}`) : I.S(`Your drawing of ${art.title.en}`, `Tu dibujo de ${art.title.es}`)}"
      width="120"
      height="90"
    />
    <figcaption>${I.T("Your version", "Tu versión")}</figcaption>
  </figure>`;
}

function dialogHTML(I, band, art, prev) {
  const frame = drawFrame(band);
  const colors = paletteOf(art.id);
  return html`<dialog class="am-dark am-dr" aria-labelledby="amDrTitle">
    <div class="am-dark-inner">
      <header class="am-dark-head">
        <div>
          <p class="am-dark-kicker">${I.T("Draw your version", "Dibuja tu versión")}</p>
          <h2 id="amDrTitle" lang="en">${I.TARGET(art.title.en, art.title.es)}</h2>
          ${domainTagsHTML(I, ["write", "speak"])}
        </div>
        ${closeButtonHTML(I, I.S("Close the drawing studio", "Cerrar el estudio de dibujo"))}
      </header>
      <div
        class="am-dr-tools"
        role="toolbar"
        aria-label="${I.S("Drawing tools", "Herramientas de dibujo")}"
      >
        <div
          class="am-dr-colors"
          role="radiogroup"
          aria-label="${I.S("Colors from the painting", "Colores de la pintura")}"
        >
          ${colors.map(
            (c, i) =>
              html`<button
                type="button"
                class="am-dr-color"
                role="radio"
                aria-checked="${i === 0 ? "true" : "false"}"
                style="--c:${c}"
                data-am-color="${c}"
                aria-label="${I.S(`Color ${i + 1}`, `Color ${i + 1}`)}"
              ></button>`,
          )}
        </div>
        <div
          class="am-dr-sizes"
          role="radiogroup"
          aria-label="${I.S("Brush size", "Tamaño del pincel")}"
        >
          ${Object.keys(SIZES).map(
            (k) =>
              html`<button
                type="button"
                class="am-dr-size"
                role="radio"
                aria-checked="${k === "m" ? "true" : "false"}"
                data-am-size="${k}"
                aria-label="${I.S({ s: "Small brush", m: "Medium brush", l: "Big brush" }[k], { s: "Pincel pequeño", m: "Pincel mediano", l: "Pincel grande" }[k])}"
              >
                <span style="--d:${SIZES[k] / 2 + 4}px"></span>
              </button>`,
          )}
        </div>
        <button type="button" class="am-dr-btn" data-am-trace aria-pressed="true">
          👁 ${I.T("Trace", "Calcar")}
        </button>
        <button type="button" class="am-dr-btn" data-am-undo>↶ ${I.T("Undo", "Deshacer")}</button>
        <button type="button" class="am-dr-btn" data-am-clear>
          ${I.T("Start over", "Empezar de nuevo")}
        </button>
      </div>
      <div class="am-dr-stage is-trace" data-am-dr-stage>
        <div class="am-dr-under" aria-hidden="true">${raw(artSVG(art.id))}</div>
        <canvas
          width="${W}"
          height="${H}"
          tabindex="0"
          role="img"
          data-am-canvas
          aria-label="${I.S("Drawing area. Arrow keys move the brush. Space puts the brush down or lifts it.", "Área de dibujo. Las flechas mueven el pincel. Espacio baja o levanta el pincel.")}"
        ></canvas>
        <span class="am-dr-cursor" aria-hidden="true" data-am-cursor hidden></span>
      </div>
      <p class="visually-hidden" aria-live="polite" data-am-dr-live></p>
      <section class="am-dr-tell" aria-labelledby="amDrTell">
        <h3 id="amDrTell">${I.T("Tell about your version", "Cuenta sobre tu versión")}</h3>
        <p class="am-dr-frame">
          <span>${I.T("Try:", "Prueba:")}</span> <strong lang="en">${frame.en}</strong>
        </p>
        ${I.mode === "en" ? "" : html`<p class="am-fine" lang="es">${frame.es}</p>`}
        <div class="am-iv-row">
          <textarea
            id="amDrText"
            class="am-iv-input"
            aria-labelledby="amDrTell"
            rows="2"
            maxlength="600"
            lang="en"
            spellcheck="true"
          >
${prev?.text || ""}</textarea>
          ${dictateButtonHTML(I, "#amDrText")}
        </div>
        <div class="am-dr-save">
          <button type="button" class="btn btn-primary" data-am-dr-save>
            ${I.T("Save my version", "Guardar mi versión")}
          </button>
          <p class="am-dr-msg" role="status" data-am-dr-msg></p>
        </div>
      </section>
    </div>
  </dialog>`;
}

/** Open the drawing studio for one artwork. */
export function openDraw(I, band, room, art, h, ctx) {
  const lang = I.mode === "es" ? "es" : "en";
  let changed = false;
  let stopDictation = null;
  const prev = h.load(band).lab.drawn?.[art.id];
  const { dlg } = openDialog(dialogHTML(I, band, art, prev), () => {
    stopDictation?.();
    if (changed) ctx.rerender();
  });
  const canvas = dlg.querySelector("[data-am-canvas]");
  const g = canvas.getContext("2d");
  g.lineCap = "round";
  g.lineJoin = "round";
  const old = savedDrawing(band, art.id);
  if (old) {
    const img = new Image();
    img.onload = () => g.drawImage(img, 0, 0, W, H);
    img.src = old;
  }
  let color = paletteOf(art.id)[0];
  let size = SIZES.m;
  let strokes = old ? 1 : 0;
  const history = [];
  const snapshot = () => {
    history.push(g.getImageData(0, 0, W, H));
    if (history.length > 20) history.shift();
  };
  const ink = () => {
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineWidth = size;
  };
  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  let last = null;
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    snapshot();
    ink();
    last = toCanvas(e);
    g.beginPath();
    g.arc(last.x, last.y, size / 2, 0, Math.PI * 2);
    g.fill();
    strokes++;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!last) return;
    const p = toCanvas(e);
    g.beginPath();
    g.moveTo(last.x, last.y);
    g.lineTo(p.x, p.y);
    g.stroke();
    last = p;
  });
  const lift = () => {
    last = null;
  };
  canvas.addEventListener("pointerup", lift);
  canvas.addEventListener("pointercancel", lift);

  // Keyboard drawing: a visible brush that arrow keys move; Space lowers or lifts it.
  const cursor = dlg.querySelector("[data-am-cursor]");
  const live = dlg.querySelector("[data-am-dr-live]");
  let key = { x: W / 2, y: H / 2, down: false };
  const showCursor = () => {
    cursor.hidden = false;
    cursor.style.left = `${(key.x / W) * 100}%`;
    cursor.style.top = `${(key.y / H) * 100}%`;
    cursor.classList.toggle("is-down", key.down);
  };
  canvas.addEventListener("focus", showCursor);
  canvas.addEventListener("blur", () => {
    cursor.hidden = true;
  });
  canvas.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? 60 : 20;
    const move = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[e.key];
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      key.down = !key.down;
      if (key.down) {
        snapshot();
        ink();
        g.beginPath();
        g.arc(key.x, key.y, size / 2, 0, Math.PI * 2);
        g.fill();
        strokes++;
      }
      live.textContent = key.down
        ? lang === "es"
          ? "Pincel abajo: al moverte, dibujas."
          : "Brush down: moving draws."
        : lang === "es"
          ? "Pincel arriba."
          : "Brush up.";
      showCursor();
      return;
    }
    if (!move) return;
    e.preventDefault();
    const nx = Math.max(0, Math.min(W, key.x + move[0]));
    const ny = Math.max(0, Math.min(H, key.y + move[1]));
    if (key.down) {
      ink();
      g.beginPath();
      g.moveTo(key.x, key.y);
      g.lineTo(nx, ny);
      g.stroke();
    }
    key = { ...key, x: nx, y: ny };
    showCursor();
  });

  const pick = (sel, btn) => {
    for (const b of dlg.querySelectorAll(sel)) b.setAttribute("aria-checked", String(b === btn));
  };
  dlg.addEventListener("click", (e) => {
    const c = e.target.closest("[data-am-color]");
    if (c) {
      color = c.dataset.amColor;
      return pick("[data-am-color]", c);
    }
    const s = e.target.closest("[data-am-size]");
    if (s) {
      size = SIZES[s.dataset.amSize];
      return pick("[data-am-size]", s);
    }
    const t = e.target.closest("[data-am-trace]");
    if (t) {
      const on = t.getAttribute("aria-pressed") !== "true";
      t.setAttribute("aria-pressed", String(on));
      dlg.querySelector("[data-am-dr-stage]").classList.toggle("is-trace", on);
      return;
    }
    if (e.target.closest("[data-am-undo]")) {
      const img = history.pop();
      if (img) g.putImageData(img, 0, 0);
      else g.clearRect(0, 0, W, H);
      strokes = Math.max(0, strokes - 1);
      return;
    }
    if (e.target.closest("[data-am-clear]")) {
      snapshot();
      g.clearRect(0, 0, W, H);
      strokes = 0;
      return;
    }
    if (e.target.closest("[data-am-dr-save]")) save();
  });

  const save = () => {
    const msg = dlg.querySelector("[data-am-dr-msg]");
    const text = dlg.querySelector("#amDrText").value.trim();
    if (!strokes) {
      msg.textContent =
        lang === "es" ? "Primero dibuja algo en el lienzo." : "Draw something on the canvas first.";
      return;
    }
    // Composite onto white at half size so the saved file stays small.
    const out = document.createElement("canvas");
    out.width = 400;
    out.height = 300;
    const o = out.getContext("2d");
    o.fillStyle = "#ffffff";
    o.fillRect(0, 0, 400, 300);
    o.drawImage(canvas, 0, 0, 400, 300);
    let url = out.toDataURL("image/webp", 0.72);
    if (!url.startsWith("data:image/webp")) url = out.toDataURL("image/jpeg", 0.72);
    storage.set(drawKey(band, art.id), url);
    const need = Math.max(3, Math.round((BAND_DEMAND[band]?.minWords || 6) / 2));
    const wrote = countWords(text) >= need;
    const p = h.load(band);
    h.save(band, {
      ...p,
      lab: { ...p.lab, drawn: { ...p.lab.drawn, [art.id]: { text: text.slice(0, 600), wrote } } },
    });
    if (wrote) markDomain(h, band, room.id, "write", I);
    changed = true;
    msg.textContent = wrote
      ? lang === "es"
        ? "¡Guardado! Tu versión está junto a la pintura."
        : "Saved! Your version is next to the painting."
      : lang === "es"
        ? `Dibujo guardado. Agrega unas palabras más sobre él (al menos ${need}).`
        : `Drawing saved. Add a few more words about it (at least ${need}).`;
  };
  stopDictation = wireDictation(dlg, I, () => markDomain(h, band, room.id, "speak", I));
  canvas.focus();
}
