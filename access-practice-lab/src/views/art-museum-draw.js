// Draw your version (Art Museum room studio). The learner draws their own version of a painting with that painting's
// colours, can trace over a faint copy of it, and then tells how their version is the same and different, by
// typing or by saying it (speech becomes editable text). WIDA domains: Writing and Speaking.
// Drawing works with a pointer, a finger, or the keyboard (arrow keys move the brush, Space lifts or lowers it).
// The picture is saved on this device only (its own storage key, a small WebP), never uploaded.
import { artSVG } from "../art-museum/art.js";
import {
  addPlacedWord,
  CANVAS_H,
  CANVAS_W,
  clampPoint,
  cleanPlacedWords,
  meterLine,
  mirrorPoint,
  nextStickerSpot,
  rainbowColor,
  STAMPS,
  wordBank,
  wordMeter,
} from "../art-museum/draw-model.js";
import { BAND_DEMAND, countWords, STORE_PREFIX } from "../art-museum/model.js";
import { createSpeaker } from "../studio/player/speech.js";
import { storage, html, raw } from "../util.js";
import {
  closeButtonHTML,
  dictateButtonHTML,
  domainTagsHTML,
  markDomain,
  openDialog,
  wireDictation,
} from "./art-museum-kit.js";

const W = CANVAS_W;
const H = CANVAS_H;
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
  const bank = wordBank(art.vocab);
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
      <div
        class="am-dr-tools am-dr-tools2"
        role="toolbar"
        aria-label="${I.S("Brush styles and stamps", "Estilos de pincel y sellos")}"
      >
        <button type="button" class="am-dr-btn" data-am-mode="eraser" aria-pressed="false">
          🧽 ${I.T("Eraser", "Borrador")}
        </button>
        <button type="button" class="am-dr-btn" data-am-mode="mirror" aria-pressed="false">
          🦋 ${I.T("Mirror", "Espejo")}
        </button>
        <button type="button" class="am-dr-btn" data-am-mode="rainbow" aria-pressed="false">
          🌈 ${I.T("Rainbow", "Arcoíris")}
        </button>
        <span class="am-dr-sep" aria-hidden="true"></span>
        ${STAMPS.map(
          (s) =>
            html`<button
              type="button"
              class="am-dr-btn am-dr-stamp"
              data-am-stamp="${s.id}"
              aria-pressed="false"
              aria-label="${I.S(`Stamp: ${s.en}`, `Sello: ${s.es}`)}"
            >
              <span aria-hidden="true">${s.glyph}</span>
            </button>`,
        )}
      </div>
      <section class="am-dr-words" aria-labelledby="amDrWords">
        <h3 id="amDrWords">${I.T("Art words", "Palabras de arte")}</h3>
        <p class="am-fine">
          ${I.T(
            "Tap a word. Then tap your picture to put it there. Tap the speaker to hear the word.",
            "Toca una palabra. Luego toca tu dibujo para ponerla allí. Toca el altavoz para oír la palabra.",
          )}
        </p>
        <ul class="am-dr-bank">
          ${bank.map(
            (b) =>
              html`<li>
                <button
                  type="button"
                  class="am-dr-btn am-dr-word"
                  data-am-word="${b.en}"
                  aria-pressed="false"
                >
                  <span aria-hidden="true">${b.pic}</span>
                  <span lang="en">${b.en}</span>
                  ${I.mode === "en" || !b.es
                    ? ""
                    : html`<small lang="es">${b.es}</small>`}
                </button>
                <button
                  type="button"
                  class="am-dr-hear"
                  data-am-hear="${b.en}"
                  aria-label="${I.S(`Hear the word ${b.en}`, `Escuchar la palabra ${b.en}`)}"
                >
                  🔊
                </button>
              </li>`,
          )}
        </ul>
        <p class="am-dr-meter" role="status" aria-live="polite" data-am-meter></p>
      </section>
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
          <button type="button" class="am-dr-btn" data-am-hear-mine>
            🔊 ${I.T("Hear my sentence", "Escuchar mi oración")}
          </button>
          <button type="button" class="am-dr-btn" data-am-download>
            ⬇ ${I.T("Download picture", "Descargar dibujo")}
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
    try {
      globalThis.speechSynthesis?.cancel();
    } catch {
      /* nothing is speaking */
    }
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
  // Upgrades: eraser / mirror / rainbow brush, shape stamps, and art-word stickers.
  const mode = { eraser: false, mirror: false, rainbow: false };
  let armed = null; // { kind: "word" | "stamp", value }
  let markCount = 0;
  let placed = cleanPlacedWords(prev?.words);
  const bank = wordBank(art.vocab);
  const speaker = createSpeaker();
  const stickerCount = { n: 0 };
  const history = [];
  const snapshot = () => {
    history.push(g.getImageData(0, 0, W, H));
    if (history.length > 20) history.shift();
  };
  const ink = () => {
    const c = mode.rainbow && !mode.eraser ? rainbowColor(markCount) : color;
    g.globalCompositeOperation = mode.eraser ? "destination-out" : "source-over";
    g.strokeStyle = mode.eraser ? "#000" : c;
    g.fillStyle = mode.eraser ? "#000" : c;
    g.lineWidth = mode.eraser ? Math.max(size, 18) : size;
  };
  /** One dab of the brush, and its mirror twin when Mirror is on. */
  const dab = (p) => {
    for (const q of mode.mirror ? [p, mirrorPoint(p)] : [p]) {
      g.beginPath();
      g.arc(q.x, q.y, (mode.eraser ? Math.max(size, 18) : size) / 2, 0, Math.PI * 2);
      g.fill();
    }
  };
  /** One stretch of line from a to b, and its mirror twin when Mirror is on. */
  const seg = (a, b) => {
    markCount++;
    ink();
    for (const [from, to] of mode.mirror ? [[a, b], [mirrorPoint(a), mirrorPoint(b)]] : [[a, b]]) {
      g.beginPath();
      g.moveTo(from.x, from.y);
      g.lineTo(to.x, to.y);
      g.stroke();
    }
  };
  const meterEl = dlg.querySelector("[data-am-meter]");
  const textEl = dlg.querySelector("#amDrText");
  const refreshMeter = () => {
    const m = wordMeter(bank, textEl.value, placed, art.id);
    meterEl.innerHTML = "";
    if (!m.total) return;
    const line = document.createElement("span");
    line.textContent = meterLine(m, lang);
    meterEl.append(line, " ");
    for (const b of bank) {
      const on = m.used.includes(b.en);
      const chip = document.createElement("span");
      chip.className = `am-dr-chip${on ? " is-on" : ""}`;
      chip.lang = "en";
      chip.textContent = `${on ? "✓ " : ""}${b.en}`;
      meterEl.append(chip);
    }
    for (const btn of dlg.querySelectorAll("[data-am-word]"))
      btn.classList.toggle("is-used", m.used.includes(btn.dataset.amWord));
  };
  /** Press a word label or a shape onto the picture at p. */
  const place = (p) => {
    if (!armed) return false;
    snapshot();
    g.globalCompositeOperation = "source-over";
    const q = clampPoint(p.x, p.y);
    if (armed.kind === "stamp") {
      g.font = '64px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(STAMPS.find((s) => s.id === armed.value)?.glyph || "⭐", q.x, q.y);
    } else {
      g.font = "700 34px system-ui, -apple-system, 'Segoe UI', sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      const wd = g.measureText(armed.value).width + 28;
      const x = Math.max(wd / 2 + 4, Math.min(W - wd / 2 - 4, q.x));
      const y = Math.max(28, Math.min(H - 28, q.y));
      g.fillStyle = "#fffdf5";
      g.strokeStyle = "#1f2430";
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(x - wd / 2, y - 24, wd, 48, 14);
      g.fill();
      g.stroke();
      g.fillStyle = "#1f2430";
      g.fillText(armed.value, x, y + 1);
      placed = addPlacedWord(placed, armed.value);
      refreshMeter();
    }
    strokes++;
    stickerCount.n++;
    live.textContent =
      lang === "es" ? "Puesto en tu dibujo." : "Placed on your picture.";
    return true;
  };
  const disarm = () => {
    armed = null;
    for (const b of dlg.querySelectorAll("[data-am-word],[data-am-stamp]")) b.setAttribute("aria-pressed", "false");
    canvas.classList.remove("is-stamping");
  };
  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  let last = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (armed) {
      place(toCanvas(e));
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    snapshot();
    ink();
    last = toCanvas(e);
    dab(last);
    strokes++;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!last) return;
    const p = toCanvas(e);
    seg(last, p);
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
      if (armed) {
        place({ x: key.x, y: key.y });
        return;
      }
      key.down = !key.down;
      if (key.down) {
        snapshot();
        ink();
        dab({ x: key.x, y: key.y });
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
    if (key.down) seg({ x: key.x, y: key.y }, { x: nx, y: ny });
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
    const md = e.target.closest("[data-am-mode]");
    if (md) {
      const k = md.dataset.amMode;
      mode[k] = !mode[k];
      if (k === "eraser" && mode.eraser) mode.rainbow = false;
      if (k === "rainbow" && mode.rainbow) mode.eraser = false;
      for (const b of dlg.querySelectorAll("[data-am-mode]"))
        b.setAttribute("aria-pressed", String(mode[b.dataset.amMode]));
      disarm();
      return;
    }
    const arm = (kind, value, btn) => {
      const was = btn.getAttribute("aria-pressed") === "true";
      disarm();
      if (was) return;
      armed = { kind, value };
      btn.setAttribute("aria-pressed", "true");
      canvas.classList.add("is-stamping");
      live.textContent =
        lang === "es"
          ? "Toca tu dibujo para ponerlo. En teclado: mueve el cursor y pulsa Espacio."
          : "Tap your picture to place it. On a keyboard, move the brush and press Space.";
      if (kind === "word") speaker.speak(value);
    };
    const wd = e.target.closest("[data-am-word]");
    if (wd) return arm("word", wd.dataset.amWord, wd);
    const st = e.target.closest("[data-am-stamp]");
    if (st) return arm("stamp", st.dataset.amStamp, st);
    const hear = e.target.closest("[data-am-hear]");
    if (hear) {
      if (!speaker.speak(hear.dataset.amHear))
        live.textContent =
          lang === "es" ? "Este aparato no tiene voz." : "This device has no voice to read aloud.";
      return;
    }
    if (e.target.closest("[data-am-hear-mine]")) {
      const said = textEl.value.trim();
      if (!said)
        live.textContent = lang === "es" ? "Escribe primero tu oración." : "Write your sentence first.";
      else if (!speaker.speak(said))
        live.textContent =
          lang === "es" ? "Este aparato no tiene voz." : "This device has no voice to read aloud.";
      return;
    }
    if (e.target.closest("[data-am-download]")) {
      const out = flatten(800, 600);
      const a = document.createElement("a");
      a.download = `my-${art.id}.png`;
      a.href = out.toDataURL("image/png");
      a.click();
      return;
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

  /** The picture composited onto white at the given size. */
  const flatten = (w, hgt) => {
    const out = document.createElement("canvas");
    out.width = w;
    out.height = hgt;
    const o = out.getContext("2d");
    o.fillStyle = "#ffffff";
    o.fillRect(0, 0, w, hgt);
    o.drawImage(canvas, 0, 0, w, hgt);
    return out;
  };
  textEl.addEventListener("input", refreshMeter);
  refreshMeter();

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
      lab: {
        ...p.lab,
        drawn: { ...p.lab.drawn, [art.id]: { text: text.slice(0, 600), wrote, words: placed } },
      },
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
