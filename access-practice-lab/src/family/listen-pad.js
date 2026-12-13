// Scratch work is separate from saved activity answers and the strategy lab's persistent notes.
// Keep a small number of recent pages through rerenders and back navigation, in memory only.
import { BASE, html, icon, raw } from "../util.js";
import { freshSupport, recordAttempt, restoreSupport } from "../ui/support-fade.js";

const pages = new Map();
let support = freshSupport();
const prompts = {
  gist: [
    [
      "Draw or write one thing you hear. Listen again for a detail.",
      "Dibuja o escribe algo que escuches. Vuelve a escuchar para captar un detalle.",
    ],
    "I heard ___. One detail was ___.",
  ],
  sequence: [
    [
      "Draw the steps. Use arrows to show the order.",
      "Dibuja los pasos. Usa flechas para mostrar el orden.",
    ],
    "First ___. Then ___.",
  ],
  quantity: [
    [
      "Write the number. Sketch what it counts or measures.",
      "Escribe el número. Dibuja lo que cuenta o mide.",
    ],
    "I heard ___ (how many) ___ (what).",
  ],
  stance: [
    [
      "Note what the speaker thinks. Listen for a reason.",
      "Anota lo que piensa la persona. Escucha para descubrir una razón.",
    ],
    "The speaker thinks ___ because ___.",
  ],
};

export function listenAttempt(correct, firstTry, helpUsed) {
  support = recordAttempt(support, { correct, firstTry, helpUsed }).support;
}

function pageFor(key) {
  if (!pages.has(key)) {
    if (pages.size >= 12) pages.delete(pages.keys().next().value);
    pages.set(key, { strokes: [], words: "", pen: 0, open: null });
  }
  return pages.get(key);
}

const tools = [
  ["Guide me", "Con guía"],
  ["One tip", "Una pista"],
  ["On my own", "Sin ayuda"],
];
const pens = [
  ["Blue", "Azul", "#153c5b"],
  ["Orange", "Naranja", "#ae431e"],
  ["Green", "Verde", "#006750"],
];

export function listenPadHTML(I, key, kind = "gist", compact = false) {
  const page = pageFor(key);
  const [cue, frame] = prompts[kind] || prompts.gist;
  return html`<link rel="stylesheet" href="${BASE}/family-listen-pad.css" />
    <details
      class="flp no-print"
      data-flp="${key}"
      data-nsr-ignore
      ${(page.open ?? !compact) ? raw("open") : ""}
    >
      <summary>
        ${icon("writing")}
        ${I.T("Sketch or write as you listen", "Dibuja o escribe mientras escuchas")}
      </summary>
      <div class="flp-body">
        <div role="group" aria-label="${I.S("Listening support", "Apoyo para escuchar")}">
          ${tools.map((pair, i) => html`<button type="button" data-flp-level="${2 - i}" aria-pressed="${support.level === 2 - i}">${I.T(...pair)}</button>`)}
        </div>
        <div aria-live="polite">
          <p data-flp-tip ${support.level === 0 ? raw("hidden") : ""}>${I.T(...cue)}</p>
          <p data-flp-frame lang="en" ${support.level < 2 ? raw("hidden") : ""}>${frame}</p>
        </div>
        <canvas
          width="1080"
          height="720"
          role="img"
          aria-label="${I.S("Sketch here with a finger or pen, or type below.", "Dibuja aquí con el dedo o lápiz, o escribe abajo.")}"
        ></canvas>
        <div role="group" aria-label="${I.S("Drawing tools", "Herramientas de dibujo")}">
          ${pens.map(([en, es], i) => html`<button type="button" data-flp-pen="${i}" aria-label="${I.S(en, es)}" aria-pressed="${page.pen === i}"><span aria-hidden="true"></span></button>`)}
          <button type="button" data-flp-undo>${I.T("Undo", "Deshacer")}</button>
          <button type="button" data-flp-clear>${I.T("Clear sketch", "Borrar dibujo")}</button>
        </div>
        <label
          >${I.T("My ideas in any language", "Mis ideas en cualquier idioma")}
          <textarea data-nsr-ignore dir="auto" rows="2" maxlength="2000">${page.words}</textarea>
        </label>
        <p class="fine">
          ${I.T("Compare notes with your partner. What did each of you hear? These notes disappear when you reload.", "Comparen sus notas. ¿Qué escuchó cada uno? Estas notas se borran al recargar la página.")}
        </p>
      </div>
    </details>`;
}

const mounted = new WeakSet();
export function mountListenPad(root) {
  for (const pad of root.querySelectorAll("[data-flp]")) {
    if (mounted.has(pad)) continue;
    mounted.add(pad);
    const page = pageFor(pad.dataset.flp);
    const canvas = pad.querySelector("canvas");
    const ctx = canvas.ownerDocument.defaultView?.CanvasRenderingContext2D
      ? canvas.getContext("2d")
      : null;
    const undo = pad.querySelector("[data-flp-undo]");
    const clear = pad.querySelector("[data-flp-clear]");
    const update = () => {
      undo.disabled = !page.strokes.length;
      clear.disabled = !page.strokes.length || page.strokes.at(-1) === null;
    };
    function line(pen, [x, y], [u, v]) {
      if (!ctx) return;
      ctx.strokeStyle = pens[pen][2];
      ctx.lineCap = "round";
      // 14 canvas px reads as about 3 px on a phone (the canvas is 1080 wide there shown at about 240) and 8 px on a laptop.
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u === x && v === y ? u + 0.1 : u, v);
      ctx.stroke();
    }
    function redraw() {
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      for (const { pen, points } of page.strokes.slice(page.strokes.lastIndexOf(null) + 1)) {
        points.forEach((point, i) => line(pen, points[i - 1] || point, point));
      }
      update();
    }
    redraw();
    pad.addEventListener("toggle", () => {
      if (pad.isConnected) page.open = pad.open;
    });
    pad.querySelector("textarea").addEventListener("input", (e) => {
      page.words = e.target.value;
    });
    pad.addEventListener("click", (e) => {
      const button = e.target.closest("button");
      if (!button) return;
      if (button === undo) page.strokes.pop();
      else if (button === clear)
        page.strokes.push(null); // Clearing can be undone too.
      else if (button.hasAttribute("data-flp-pen")) {
        page.pen = Number(button.dataset.flpPen);
        pad
          .querySelectorAll("[data-flp-pen]")
          .forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      } else if (button.hasAttribute("data-flp-level")) {
        const level = Number(button.dataset.flpLevel);
        support = level === 2 ? restoreSupport() : { ...freshSupport(), level };
        pad
          .querySelectorAll("[data-flp-level]")
          .forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
        pad.querySelector("[data-flp-tip]").hidden = !level;
        pad.querySelector("[data-flp-frame]").hidden = level < 2;
      }
      if (button === undo || button === clear) redraw();
    });
    let active = null;
    function draw(e) {
      if (active !== e.pointerId) return;
      const rect = canvas.getBoundingClientRect();
      const point = [
        ((e.clientX - rect.left) * canvas.width) / rect.width,
        ((e.clientY - rect.top) * canvas.height) / rect.height,
      ];
      const stroke = page.strokes.at(-1);
      if (!stroke) return;
      line(stroke.pen, stroke.points.at(-1) || point, point);
      stroke.points.push(point);
    }
    canvas.addEventListener("pointerdown", (e) => {
      if (active !== null || e.button !== 0) return;
      active = e.pointerId;
      canvas.setPointerCapture(active);
      page.strokes.push({ pen: page.pen, points: [] });
      draw(e);
      update();
    });
    canvas.addEventListener("pointermove", draw);
    canvas.addEventListener("lostpointercapture", (e) => {
      if (e.pointerId === active) active = null;
    });
  }
}
