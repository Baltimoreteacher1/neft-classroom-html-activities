// "Draw and guess": one person draws a secret word, the others say what they see. Supports on both sides: the drawer
// gets a picture, sound, three drawing steps and a paper option; the guessers get things to say and three clues that
// open one at a time (what kind of thing, the letters, four pictures to tap). No clock and no score. The drawing stays
// in memory for the round; "Save our drawing" downloads it to the family's own device.
import { html, icon } from "../../util.js";
import { DRAW_WORDS, letterHint } from "./draw-words.js";
import { big, btn, hear, pickOne, who, word } from "./parts.js";

const PENS = [
  ["#17324d", "Dark blue", "Azul oscuro"],
  ["#c0311a", "Red", "Rojo"],
  ["#e08a00", "Orange", "Anaranjado"],
  ["#13803c", "Green", "Verde"],
  ["#2f6fd0", "Blue", "Azul"],
  ["#7a4a21", "Brown", "Café"],
];
const W = 900;
const H = 600;
const ASKS = [
  ["I see ___.", "Veo ___."],
  ["Is it ___?", "¿Es ___?"],
  ["Can you draw more of it?", "¿Puedes dibujar un poco más?"],
];

const deal = (s, hard, not) => {
  const item = pickOne(DRAW_WORDS[hard ? "hard" : "easy"], not);
  const pool = DRAW_WORDS[hard ? "hard" : "easy"].filter((x) => x !== item);
  const four = [item];
  while (four.length < 4) four.push(pickOne(pool.filter((x) => !four.includes(x))));
  return { item, hard, four: four.sort(() => Math.random() - 0.5), strokes: [], clues: 0, out: new Set(), paper: false };
};

const board = (I, label) =>
  html`<canvas class="fpl-canvas" data-fpl-canvas width="${W}" height="${H}" role="img" aria-label="${label}"></canvas>`;

function cluesHTML(I, s) {
  const next = [
    I.T("What kind of thing is it?", "¿Qué tipo de cosa es?"),
    I.T("Show the letters", "Mostrar las letras"),
    I.T("Show four pictures", "Mostrar cuatro imágenes"),
  ][s.clues];
  return html`<div class="fpl-clues">
    <div role="status">
      ${s.clues > 0 ? html`<p>${I.T("It is", "Es")} <strong>${I.T(...s.item.kind)}</strong>.</p>` : ""}
      ${s.clues > 1 ? html`<p class="fpl-letters" lang="en" aria-label="${I.S(`Starts with ${letterHint(s.item.en)[0]}`, `Empieza con ${letterHint(s.item.en)[0]}`)}">${letterHint(s.item.en)}</p>` : ""}
      ${s.out.size ? html`<p class="fpl-status">${I.T("Not that one. Look again!", "Esa no es. ¡Miren otra vez!")}</p>` : ""}
    </div>
    ${
      s.clues > 2
        ? html`<div class="fpl-four" role="group" aria-label="${I.S("Which picture is it?", "¿Qué imagen es?")}">${s.four.map(
            (c, i) => html`<button type="button" class="fpl-tile${s.out.has(i) ? " is-out" : ""}" data-fpl="four${i}" ${s.out.has(i) ? html`disabled` : ""}><span aria-hidden="true">${c.pic}</span><span lang="en">${word(I, c)}</span></button>`,
          )}</div>`
        : btn("clue", html`${icon("help")} ${s.clues ? I.T("Another clue:", "Otra pista:") : I.T("Need a clue?", "¿Una pista?")} ${next}`, "fpl-clue")
    }
  </div>`;
}

export const drawRules = {
  // The first round follows the child's grade; after that the family's own choice stays.
  start: (s) => ({ phase: "ready", ...deal(s, s.hard ?? s.deck === "older", s.item) }),
  view(I, s) {
    if (s.phase === "ready")
      return html`${who(I, s.child)}<h3 tabindex="-1">${I.T("You are the artist", "Te toca dibujar")}</h3>
        <p>${I.T("Draw a secret word. Your family guesses. No letters or numbers in the drawing!", "Dibuja una palabra secreta. Tu familia adivina. ¡Sin letras ni números en el dibujo!")}</p>
        <div class="fpl-acts" role="group" aria-label="${I.S("How hard?", "¿Qué tan difícil?")}">
          <button type="button" class="btn fpl-level" data-fpl="easy" aria-pressed="${String(!s.hard)}">${I.T("Easy words", "Palabras fáciles")}</button>
          <button type="button" class="btn fpl-level" data-fpl="hard" aria-pressed="${String(s.hard)}">${I.T("Challenge words", "Palabras con reto")}</button>
        </div>
        <p>${I.T("Everyone else, look away.", "Los demás, miren a otro lado.")}</p>
        ${btn("see", I.T("Show me my word", "Ver mi palabra"), "btn-primary")}`;
    if (s.phase === "see")
      return html`<h3 tabindex="-1">${I.T("Your secret word", "Tu palabra secreta")}</h3>${big(I, s.item)}${hear(I, [s.item.en, s.item.es])}
        <div class="fpl-steps"><p><strong>${I.T("Not sure how? Try this:", "¿No sabes cómo? Prueba así:")}</strong></p>
          <ol>${s.item.steps.map((x) => html`<li>${I.T(...x)}</li>`)}</ol></div>
        <div class="fpl-acts">${btn("go", s.strokes.length ? I.T("Back to my drawing", "Volver a mi dibujo") : I.T("Hide it and draw", "Ocultar y dibujar"), "btn-primary")}
          ${s.strokes.length ? "" : btn("swap", I.T("Different word", "Otra palabra"))}
          ${btn("paper", I.T("Draw on paper", "Dibujar en papel"))}</div>`;
    if (s.phase === "won")
      return html`<h3 tabindex="-1">${I.T("You guessed it!", "¡Adivinaron!")}</h3>
        <div class="fpl-reveal">${s.strokes.length ? board(I, I.S("Our drawing", "Nuestro dibujo")) : ""}${big(I, s.item)}</div>
        <p>${I.T("Say it together:", "Díganlo juntos:")}</p>
        <p class="fpl-frame" lang="en">${I.TARGET(`It is ${s.item.en}.`, `Es ${s.item.es}.`)}</p>${hear(I, [`It is ${s.item.en}.`, `Es ${s.item.es}.`])}
        ${s.strokes.length ? btn("save", html`${icon("save")} ${I.T("Save our drawing", "Guardar nuestro dibujo")}`) : ""}`;
    return html`<h3 tabindex="-1">${I.T("Draw! Everyone, guess out loud.", "¡A dibujar! Todos adivinen en voz alta.")}</h3>
      ${
        s.paper
          ? html`<p class="fpl-paper"><span aria-hidden="true">📝</span> ${I.T("Draw on paper, or give clues with words. Keep the clues here.", "Dibuja en papel o da pistas con palabras. Las pistas están aquí.")}</p>`
          : html`<div class="fpl-draw">
              ${board(I, I.S("Drawing space. Draw with a finger, pen or mouse. You can also choose to draw on paper.", "Espacio para dibujar. Dibuja con el dedo, un lápiz o el ratón. También puedes dibujar en papel."))}
              <div class="fpl-tools" role="group" aria-label="${I.S("Drawing tools", "Herramientas de dibujo")}">
                ${PENS.map(([c, en, es], i) => html`<button type="button" class="fpl-pen is-pen${i}" data-fpl-pen="${i}" aria-label="${I.S(en, es)}" aria-pressed="false"><span aria-hidden="true"></span></button>`)}
                <button type="button" class="btn" data-fpl-size aria-pressed="false">${I.T("Thick line", "Línea gruesa")}</button>
                <button type="button" class="btn" data-fpl-undo>${I.T("Undo", "Deshacer")}</button>
                <button type="button" class="btn" data-fpl-wipe>${I.T("Clear", "Borrar todo")}</button>
              </div>
            </div>`
      }
      <div class="fpl-acts">${btn("got", I.T("They guessed it!", "¡Adivinaron!"), "btn-primary")}${btn("see", I.T("See my word again", "Ver mi palabra otra vez"))}</div>
      <div class="fpl-guess">
        ${cluesHTML(I, s)}
        <p><strong>${I.T("Guessers can say, in any language:", "Para adivinar pueden decir, en cualquier idioma:")}</strong></p>
        <ul class="fpl-ask">${ASKS.map((q) => html`<li><span lang="en">${I.TARGET(...q)}</span></li>`)}</ul>
      </div>`;
  },
  act(a, s) {
    const won = { phase: "won", found: s.item.pic };
    if (a === "easy" || a === "hard") return { ...deal(s, a === "hard", s.item), focus: `[data-fpl="${a}"]` };
    if (a === "swap") return { ...deal(s, s.hard, s.item) };
    if (a === "see") return { phase: "see" };
    if (a === "go" || a === "paper") return { phase: "go", paper: a === "paper" };
    if (a === "clue") return { clues: s.clues + 1, focus: s.clues === 2 ? ".fpl-four button" : ".fpl-clue" };
    if (a === "got") return won;
    if (!a.startsWith("four")) return null;
    const i = Number(a.slice(4));
    return s.four[i] === s.item ? won : { out: new Set(s.out).add(i), focus: ".fpl-four button:not(:disabled)" };
  },
  /** After each redraw: paint what is drawn so far and, while drawing, listen for the pen. */
  mount(stage, s, I) {
    const canvas = stage.querySelector("[data-fpl-canvas]");
    const ctx = canvas?.ownerDocument.defaultView?.CanvasRenderingContext2D ? canvas.getContext("2d") : null;
    if (!canvas) return;
    const paint = () => {
      if (!ctx) return;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, W, H);
      ctx.lineCap = ctx.lineJoin = "round";
      for (const { pen, size, pts } of s.strokes) {
        ctx.strokeStyle = PENS[pen][0];
        ctx.lineWidth = size;
        ctx.beginPath();
        ctx.moveTo(...pts[0]);
        for (const p of pts.length > 1 ? pts.slice(1) : [[pts[0][0] + 0.1, pts[0][1]]]) ctx.lineTo(...p);
        ctx.stroke();
      }
    };
    paint();
    const save = stage.querySelector('[data-fpl="save"]');
    save?.addEventListener("click", () => {
      const link = canvas.ownerDocument.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `${I.S("our-drawing", "nuestro-dibujo").split(" ")[0]}.png`;
      link.click();
    });
    if (s.phase !== "go") return;

    s.pen ??= 0;
    s.size ??= 10;
    const tools = stage.querySelector(".fpl-tools");
    const sync = () => {
      for (const b of tools.querySelectorAll("[data-fpl-pen]"))
        b.setAttribute("aria-pressed", String(Number(b.dataset.fplPen) === s.pen));
      tools.querySelector("[data-fpl-size]").setAttribute("aria-pressed", String(s.size > 10));
      for (const k of ["undo", "wipe"]) tools.querySelector(`[data-fpl-${k}]`).disabled = !s.strokes.length;
    };
    sync();
    tools.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.fplPen) s.pen = Number(b.dataset.fplPen);
      else if (b.hasAttribute("data-fpl-size")) s.size = s.size > 10 ? 10 : 26;
      else if (b.hasAttribute("data-fpl-undo")) s.strokes.pop();
      else s.strokes.length = 0;
      paint();
      sync();
    });
    const at = (e) => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    };
    let line = null;
    canvas.addEventListener("pointerdown", (e) => {
      if (line || e.button > 0) return;
      e.preventDefault();
      canvas.setPointerCapture?.(e.pointerId);
      line = { id: e.pointerId, pen: s.pen, size: s.size, pts: [at(e)] };
      s.strokes.push(line);
      paint();
      sync();
    });
    canvas.addEventListener("pointermove", (e) => {
      if (line?.id !== e.pointerId) return;
      for (const p of e.getCoalescedEvents?.() || [e]) line.pts.push(at(p));
      paint();
    });
    for (const type of ["pointerup", "pointercancel"])
      canvas.addEventListener(type, (e) => {
        if (line?.id === e.pointerId) line = null;
      });
  },
};
