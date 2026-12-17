// Word Tiles: put the words of a sentence in order. Thin on purpose, so it can be swapped for another tile control:
//   mountTiles(host, { words, answer, I, lang, onDone(result) }) -> cleanup
// `words` is the shuffled tray, `answer` the words in order. Tap a tile to place it or take it back; drag it to a spot;
// or with a placed tile focused, use the left and right arrow keys to move it and Backspace to take it back.
import { feedback } from "../engage/feedback.js";
import { foxHTML } from "../engage/fox.js";
import { animate, pop } from "../engage/motion.js";
import { playSound } from "../engage/sound.js";
import { announce, html, icon, toHtml } from "../util.js";

/** How many words from the start are already right. Words are compared as text, so two equal tiles may trade places. */
export function rightFromStart(line, answer) {
  let n = 0;
  while (n < line.length && line[n] === answer[n]) n += 1;
  return n;
}

export function mountTiles(host, { words, answer, I, lang = "en", onDone }) {
  const S = I.S;
  let line = []; // indexes into `words`, in the order placed
  let kept = 0; // words from the start that a check has confirmed
  let tries = 0;
  let shown = 0;
  let solved = false;
  let note = "";
  let drag = null;
  let skipClick = false;
  const text = (i) => words[i];

  host.dataset.nsrIgnore = "";
  const tile = (i, at) => {
    const placed = at >= 0;
    const locked = placed && at < kept;
    const name = locked
      ? S(`${text(i)}, right place, word ${at + 1}`, `${text(i)}, en su lugar, palabra ${at + 1}`)
      : placed
        ? S(`${text(i)}, word ${at + 1} of ${line.length}. Press to take it back, or use the arrow keys to move it.`, `${text(i)}, palabra ${at + 1} de ${line.length}. Presiona para quitarla o usa las flechas para moverla.`)
        : text(i);
    return html`<button type="button" class="qt-tile${locked ? " is-kept" : ""}" data-qt="${i}" data-at="${at}" aria-label="${name}" aria-disabled="${String(locked || solved)}">${locked ? icon("check") : ""}<span lang="${lang}">${text(i)}</span></button>`;
  };
  function draw(focus) {
    const tray = words.map((_, i) => i).filter((i) => !line.includes(i));
    host.innerHTML = toHtml(html`<div class="qt${solved ? " is-solved" : ""}">
      <div class="qt-line" data-qt-line role="group" aria-label="${S("Your sentence", "Tu oración")}">
        ${line.map((i, at) => tile(i, at))}${line.length ? "" : html`<p class="qt-empty">${I.T("Tap a word to start the sentence.", "Toca una palabra para empezar la oración.")}</p>`}
      </div>
      ${solved ? "" : html`<div class="qt-tray" data-qt-tray role="group" aria-label="${S("Words to use", "Palabras para usar")}">${tray.map((i) => tile(i, -1))}</div>`}
      <div class="qt-foot">
        ${foxHTML(solved ? "cheer" : tries ? "encourage" : "idle", note)}
        <div class="qt-actions">
          ${solved
            ? html`<button type="button" class="btn btn-primary btn-big" data-qt-next>${I.T("Next", "Siguiente")}${icon("arrow-right")}</button>`
            : html`<button type="button" class="btn btn-primary btn-big" data-qt-check aria-disabled="${String(tray.length > 0)}">${icon("check")}${I.T("Check", "Revisar")}</button>
              ${tries >= 2 ? html`<button type="button" class="btn" data-qt-show>${I.T("Show the next word", "Mostrar la siguiente palabra")}</button>` : ""}`}
        </div>
      </div>
    </div>`);
    if (focus) (host.querySelector(focus) || host.querySelector("[data-qt-tray] .qt-tile, [data-qt-check]"))?.focus();
  }
  const place = (i, at = line.length) => {
    line = line.filter((x) => x !== i);
    line.splice(Math.max(kept, Math.min(at, line.length)), 0, i);
    playSound("tile");
  };
  function check() {
    const left = words.length - line.length;
    if (left) {
      announce(S(left === 1 ? "Use the last word first." : `Use all the words first. ${left} are left.`, left === 1 ? "Primero usa la última palabra." : `Primero usa todas las palabras. Quedan ${left}.`));
      return;
    }
    tries += 1;
    const now = line.map(text);
    if (now.join(" ") === answer.join(" ")) {
      solved = true;
      note = S("That sentence works!", "¡Esa oración funciona!");
      draw("[data-qt-next]");
      feedback("correct", { root: host, target: host.querySelector("[data-qt-line]"), I, say: `${note} ${answer.join(" ")}` });
      return;
    }
    kept = rightFromStart(now, answer);
    note = kept
      ? S(kept === 1 ? "The first word is right. Move the others." : `The first ${kept} words are right. Move the others.`, kept === 1 ? "La primera palabra está bien. Mueve las otras." : `Las primeras ${kept} palabras están bien. Mueve las otras.`)
      : S("Which word starts with a capital letter? Put it first.", "¿Qué palabra empieza con mayúscula? Ponla primero.");
    draw(`[data-at="${kept}"]`);
    feedback(kept ? "partial" : "incorrect", { root: host, target: host.querySelector("[data-qt-line]"), say: note });
    const said = host.querySelector("[data-eg-fox-line]");
    if (said) {
      said.textContent = note;
      said.hidden = false;
    }
  }
  function showNext() {
    const i = words.findIndex((w, n) => w === answer[kept] && line.indexOf(n) !== -1 && line.indexOf(n) >= kept) ;
    const from = i >= 0 ? i : words.findIndex((w, n) => w === answer[kept] && !line.includes(n));
    if (from < 0) return;
    place(from, kept);
    kept += 1;
    shown += 1;
    note = S(`“${answer[kept - 1]}” comes next.`, `Sigue «${answer[kept - 1]}».`);
    draw(`[data-at="${kept}"]`);
    pop(host.querySelector(`[data-at="${kept - 1}"]`));
    announce(note, { toast: false });
  }
  const onClick = (e) => {
    if (skipClick) {
      skipClick = false;
      return;
    }
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-qt-next")) onDone({ first: tries === 1 && !shown, tries, shown });
    else if (b.hasAttribute("data-qt-check")) check();
    else if (b.hasAttribute("data-qt-show")) showNext();
    else if (b.dataset.qt && b.getAttribute("aria-disabled") !== "true") {
      const i = Number(b.dataset.qt);
      const at = Number(b.dataset.at);
      if (at >= 0) {
        line = line.filter((x) => x !== i);
        draw(`[data-qt="${i}"]`);
        announce(S(`${text(i)} taken back.`, `${text(i)} quitada.`), { toast: false });
      } else {
        const next = [...host.querySelectorAll("[data-qt-tray] .qt-tile")];
        const follow = next[next.indexOf(b) + 1] || next[next.indexOf(b) - 1];
        const from = b.getBoundingClientRect();
        place(i);
        draw(follow ? `[data-qt="${follow.dataset.qt}"]` : "[data-qt-check]");
        const to = host.querySelector(`[data-qt="${i}"]`);
        const box = to.getBoundingClientRect();
        animate(to, [{ transform: `translate(${from.left - box.left}px, ${from.top - box.top}px)` }, { transform: "none" }], { time: "slide", ease: "out" });
        announce(S(`${text(i)} is word ${line.length}.`, `${text(i)} es la palabra ${line.length}.`), { toast: false });
      }
    }
  };
  const onKey = (e) => {
    const b = e.target.closest?.("[data-qt]");
    if (!b || solved || Number(b.dataset.at) < kept || e.altKey || e.ctrlKey || e.metaKey) return;
    const i = Number(b.dataset.qt);
    const at = line.indexOf(i);
    if (at < 0) return;
    if (e.key === "Backspace" || e.key === "Delete") line = line.filter((x) => x !== i);
    else if (e.key === "ArrowLeft" && at > kept) place(i, at - 1);
    else if (e.key === "ArrowRight" && at < line.length - 1) place(i, at + 1);
    else return;
    e.preventDefault();
    draw(`[data-qt="${i}"]`);
    announce(line.includes(i) ? S(`${text(i)} is word ${line.indexOf(i) + 1}.`, `${text(i)} es la palabra ${line.indexOf(i) + 1}.`) : S(`${text(i)} taken back.`, `${text(i)} quitada.`), { toast: false });
  };
  // ── drag ──
  const down = (e) => {
    const b = e.target.closest(".qt-tile");
    skipClick = false;
    if (!b || e.button > 0 || b.getAttribute("aria-disabled") === "true") return;
    drag = { b, i: Number(b.dataset.qt), x: e.clientX, y: e.clientY, id: e.pointerId, on: false };
  };
  const spot = (x, y) => {
    const rest = [...host.querySelectorAll("[data-qt-line] .qt-tile")].filter((n) => Number(n.dataset.qt) !== drag.i);
    const n = rest.findIndex((t) => {
      const r = t.getBoundingClientRect();
      return y < r.top || (y <= r.bottom && x < r.left + r.width / 2);
    });
    return n < 0 ? rest.length : n;
  };
  const over = (sel, x, y) => {
    const r = host.querySelector(sel)?.getBoundingClientRect();
    return Boolean(r && x >= r.left - 20 && x <= r.right + 20 && y >= r.top - 24 && y <= r.bottom + 24);
  };
  const move = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    drag.on = true;
    e.preventDefault();
    drag.b.classList.add("is-dragged");
    drag.b.style.transform = `translate(${e.clientX - drag.x}px, ${e.clientY - drag.y}px)`;
    host.querySelector("[data-qt-line]").classList.toggle("is-over", over("[data-qt-line]", e.clientX, e.clientY));
  };
  const up = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    if (d.on) {
      skipClick = true;
      setTimeout(() => {
        skipClick = false;
      }, 0);
      if (over("[data-qt-line]", e.clientX, e.clientY)) place(d.i, spot(e.clientX, e.clientY));
      else if (e.type === "pointerup") line = line.filter((x) => x !== d.i);
      drag = null;
      draw(`[data-qt="${d.i}"]`);
    }
    drag = null;
  };
  host.addEventListener("click", onClick);
  host.addEventListener("keydown", onKey);
  host.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", move, { passive: false });
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  draw();
  return () => {
    host.removeEventListener("click", onClick);
    host.removeEventListener("keydown", onKey);
    host.removeEventListener("pointerdown", down);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
  };
}
