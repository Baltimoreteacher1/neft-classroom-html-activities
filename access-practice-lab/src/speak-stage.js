// "Say it, see it": the picture for a Speaking task, with a word tray under it. Each tap on a key word says the word
// and drops a pin on the picture; pins can be dragged, moved with the arrow keys, or removed. The picture the student
// builds while talking stays on the page, so there is something to look back at. Pins live on this device only.
//
// Every path works without a mouse (chips are buttons, pins move with arrow keys), without a microphone, without
// motion and without sound: speech is an extra, not a requirement. Nothing here grades or scores a student.
import { writingPicture } from "./writing-support/scene-map.js";
import { pictureHTML } from "./media.js";
import { asList, html, raw, rawText } from "./util.js";

const KEY = "lab.speakPins.v1";
const MAX_PINS = 8;
const STEP = 3; // percent moved by one arrow key

/** Where new pins land, so a row of taps spreads over the picture instead of stacking. */
const SPOTS = [
  [22, 30],
  [70, 28],
  [46, 58],
  [20, 74],
  [76, 70],
  [48, 22],
  [32, 46],
  [64, 48],
];

const clamp = (n) => Math.max(4, Math.min(96, Math.round(n * 10) / 10));

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
function save(all) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {}
}

/** Up to six single words from the task's vocabulary, as plain strings. */
export function stageWords(a) {
  const seen = new Set();
  const out = [];
  for (const v of asList(a.vocabulary)) {
    const w = String(Array.isArray(v) ? v[0] : v?.word || v?.term || v || "").trim();
    const key = w.toLowerCase();
    if (w && w.length <= 24 && !seen.has(key)) {
      seen.add(key);
      out.push(w);
    }
  }
  return out.slice(0, 6);
}

/** The picture a task shows: its own pictures, else an original lab scene or idea card for what it is about. */
function pictureBlock(a, I) {
  const own = asList(a.picture).filter((p) => p?.src);
  if (own.length) return html`${own.map((p) => pictureHTML(p))}`;
  if (a.chart || a.table) return ""; // the task's own data is the picture
  const pic = writingPicture(a, I.spanish ? "es" : "en");
  if (!pic) return "";
  return html`<figure class="lab-picture ss-scene" role="img" aria-label="${pic.alt}">
    ${raw(pic.svg)}
  </figure>`;
}

function pinHTML(p, n) {
  return html`<button
    type="button"
    class="ss-pin ss-c${n % 4}"
    data-ss-pin="${n}"
    style="left:${p.x}%;top:${p.y}%"
    aria-label="${p.w}: ${p.x < 50 ? "left" : "right"} ${p.y < 50 ? "top" : "bottom"}. Arrow keys move it. Delete removes it."
  >
    ${p.w}
  </button>`;
}

/** The whole stage. `I` is the page's i18n (I.T(en, es)). */
export function speakStageHTML(a, I) {
  const words = stageWords(a);
  const pins = asList(load()[a.id]);
  const art = pictureBlock(a, I);
  if (!art) return "";
  return html`<section
    class="ss"
    data-ss="${a.id}"
    aria-label="${I.S("Say it, see it", "Dilo y velo")}"
  >
    <div class="ss-board">
      ${art}
      <div class="ss-pins" data-ss-pins>${pins.map((p, n) => pinHTML(p, n))}</div>
    </div>
    ${
      words.length
        ? html`<div class="ss-tray no-print">
            <p class="ss-lead">
              <span class="ss-badge" aria-hidden="true">+</span
              >${I.T("Say it, see it. Tap a word as you say it. It lands on the picture.", "Dilo y velo. Toca una palabra mientras la dices. Cae en la imagen.")}
            </p>
            <ul class="ss-words" aria-label="${I.S("Words to say", "Palabras para decir")}">
              ${words.map((w) => html`<li><button type="button" class="ss-word" data-ss-word="${w}" data-say="${w}">${w}</button></li>`)}
            </ul>
            <p class="ss-help fine" data-ss-help>
              ${I.T("Drag a word, or use the arrow keys to move it. Delete takes it off.", "Arrastra una palabra o usa las flechas para moverla. Suprimir la quita.")}
              <button type="button" class="ss-clear ghost small" data-ss-clear>
                ${I.T("Clear the picture", "Limpiar la imagen")}
              </button>
            </p>
            <p class="visually-hidden" role="status" aria-live="polite" data-ss-live></p>
          </div>`
        : ""
    }
  </section>`;
}

/** Wire one stage after render. Safe to call on every render; it only touches the stage it finds. */
export function mountSpeakStage(root) {
  const stage = root.querySelector("[data-ss]");
  if (!stage || stage.dataset.ssBound) return;
  stage.dataset.ssBound = "1";
  const id = stage.dataset.ss;
  const layer = stage.querySelector("[data-ss-pins]");
  const live = stage.querySelector("[data-ss-live]");
  const say = (t) => {
    if (live) live.textContent = t;
  };
  const read = () => asList(load()[id]);
  const write = (pins) => {
    const all = load();
    if (pins.length) all[id] = pins;
    else delete all[id];
    save(all);
  };
  const redraw = (focusN) => {
    layer.innerHTML = read()
      .map((p, n) => rawText(pinHTML(p, n)))
      .join("");
    if (focusN != null) layer.querySelector(`[data-ss-pin="${focusN}"]`)?.focus();
  };

  stage.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-ss-word]");
    if (chip) {
      const pins = read();
      if (pins.length >= MAX_PINS) {
        say("The picture is full. Clear it to start again.");
        return;
      }
      const [x, y] = SPOTS[pins.length % SPOTS.length];
      pins.push({ w: chip.dataset.ssWord, x, y });
      write(pins);
      redraw();
      say(`${chip.dataset.ssWord} added to the picture.`);
      return;
    }
    if (e.target.closest("[data-ss-clear]")) {
      write([]);
      redraw();
      say("The picture is clear.");
    }
  });

  // Keyboard: arrows nudge, Delete or Backspace removes.
  layer.addEventListener("keydown", (e) => {
    const pin = e.target.closest("[data-ss-pin]");
    if (!pin) return;
    const n = Number(pin.dataset.ssPin);
    const pins = read();
    const p = pins[n];
    if (!p) return;
    const move = {
      ArrowLeft: [-STEP, 0],
      ArrowRight: [STEP, 0],
      ArrowUp: [0, -STEP],
      ArrowDown: [0, STEP],
    }[e.key];
    if (move) {
      e.preventDefault();
      p.x = clamp(p.x + move[0]);
      p.y = clamp(p.y + move[1]);
      write(pins);
      pin.style.left = `${p.x}%`;
      pin.style.top = `${p.y}%`;
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      pins.splice(n, 1);
      write(pins);
      redraw(Math.min(n, pins.length - 1));
      say(`${p.w} removed.`);
    }
  });

  // Pointer: drag a pin anywhere on the picture.
  let drag = null;
  layer.addEventListener("pointerdown", (e) => {
    const pin = e.target.closest("[data-ss-pin]");
    if (!pin) return;
    drag = { pin, n: Number(pin.dataset.ssPin), moved: false };
    pin.setPointerCapture?.(e.pointerId);
  });
  layer.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const r = layer.getBoundingClientRect();
    if (!r.width || !r.height) return;
    drag.moved = true;
    drag.x = clamp(((e.clientX - r.left) / r.width) * 100);
    drag.y = clamp(((e.clientY - r.top) / r.height) * 100);
    drag.pin.style.left = `${drag.x}%`;
    drag.pin.style.top = `${drag.y}%`;
  });
  const end = () => {
    if (drag?.moved) {
      const pins = read();
      if (pins[drag.n]) {
        pins[drag.n].x = drag.x;
        pins[drag.n].y = drag.y;
        write(pins);
      }
    }
    drag = null;
  };
  layer.addEventListener("pointerup", end);
  layer.addEventListener("pointercancel", end);
}
