// The Scene Stage: one picture a learner acts on. Used by the activity page (index.js) and by the tour (demo.js).
//
// Order of every move: answer.js decides what it means, the answer is saved, and only then does the picture move.
// Two modes. Supported: a right move gets a reason, a wrong move goes back with a hint (and the host is told that help
// was used). On my own (`solo`): the picture takes every move, says where things went, and gives no verdict, no hint,
// no printed names, no Spanish for the words being practiced and no replay of single sentences.
import { announce, html, icon, raw, toHtml } from "../util.js";
import { foxHTML, setFox } from "../engage/fox.js";
import { animate, motionOK } from "../engage/motion.js";
import { applyTokens } from "../engage/tokens.js";
import { applyMove, cleanAnswer, emptyAnswer, isListScene, judgeMove, sceneCorrect, sceneFull, undoMove } from "./answer.js";
import { baseSVG, liveSVG, pieceSVG, walkerSVG } from "./draw.js";
import { walk } from "./art/walk.js";

const IGN = raw("data-nsr-ignore");
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * el: the host element. o: { id, scene, set, I, root, solo, answer, hear(text), onAnswer(answer), onSupport(), onDone(),
 * actions: extra markup for the finished scene, say(message): replaces the page live region }.
 * Returns { act, reset, hint, destroy, answer }.
 */
export function createStage(el, o) {
  const { scene: d, set, I, solo = false } = o;
  applyTokens();
  const stop = new AbortController();
  const on = (type, fn) => el.addEventListener(type, fn, { signal: stop.signal });
  const spotOf = (id) => d.spots.find((s) => s.id === id);
  const pieceOf = (id) => (d.pieces || []).find((p) => p.id === id);
  const needsPiece = Boolean(d.pieces?.length);
  // The English words being practiced. Spanish joins them only where the page gives help.
  const words = (x) => (solo ? x.en : I.S(x.en, x.es));
  const tell = (x) => I.S(x.en, x.es);
  const say = o.say || ((m) => announce(m, { toast: false }));
  let answer = cleanAnswer(d, o.answer ?? emptyAnswer(d));
  let held = "";
  let at = walkerHome();
  let cue = 0;

  function walkerHome() {
    return isListScene(d) && Array.isArray(answer) && answer.length ? answer.at(-1) : set.start;
  }
  const trail = () => (isListScene(d) && !d.stack ? answer : []);
  const state = () => ({
    placed: isListScene(d) ? {} : answer,
    trail: trail(),
    list: d.stack ? answer : [],
    react: !solo,
  });
  const tray = () => (d.pieces || []).filter((p) => (d.stack ? !answer.includes(p.id) : !answer[p.id]));
  const full = () => sceneFull(d, answer);
  const step = () => (d.type === "sceneFollow" ? Math.min(answer.length, d.steps.length - 1) : 0);

  const pct = (n, of) => `${((n / of) * 100).toFixed(3)}%`;
  const view = html`<div class="stg-top">
      <p class="stg-job">${I.T(d.job.en, d.job.es)}</p>
      <div class="stg-task" data-stg-task></div>
    </div>
    <div class="stg-view" style="aspect-ratio:${set.w}/${set.h}">
      <svg class="stg-art" viewBox="0 0 ${set.w} ${set.h}" aria-hidden="true" focusable="false">
        <g>${raw(baseSVG(set, o.root))}</g><g data-stg-live></g>${set.walker ? raw("<g data-stg-walker></g>") : ""}
      </svg>
      <div class="stg-spots" role="group" aria-label="${I.S("Places in the picture", "Lugares de la imagen")}">
        ${d.spots.map((s) => {
          const [x, y, w, h] = set.spots[s.id].box;
          return html`<button type="button" class="stg-spot ${x < 130 ? "is-left" : x + w > set.w - 130 ? "is-right" : ""}" data-hotspot="${s.id}" data-stg-spot="${s.id}" style="left:${pct(x + w / 2, set.w)};top:${pct(y + h / 2, set.h)};width:${pct(w, set.w)};height:${pct(h, set.h)}" ${IGN}><span class="stg-name" aria-hidden="true"></span></button>`;
        })}
      </div>
    </div>
    <div class="stg-tray" data-stg-tray></div>
    <div class="stg-foot">
      <div class="stg-guide" data-stg-guide>${foxHTML("idle")}<p class="stg-msg" data-stg-msg></p></div>
      <div class="stg-acts" data-stg-acts></div>
    </div>`;
  el.classList.add("stg");
  el.classList.toggle("is-solo", solo);
  el.dataset.scene = d.type;
  el.innerHTML = toHtml(view);
  const $ = (s) => el.querySelector(s);
  const live = $("[data-stg-live]");
  const walkerEl = $("[data-stg-walker]");

  function spotLabel(s) {
    const name = cap(words(s));
    const here = isListScene(d) ? "" : d.pieces.filter((p) => answer[p.id] === s.id).map(words).join(", ");
    return here ? I.S(`${name}. Here now: ${here}`, `${name}. Ahora aquí: ${here}`) : name;
  }
  function drawWalker(dir = 1, id = at) {
    if (!walkerEl || !id) return;
    const [x, y] = set.spots[id].at;
    walkerEl.innerHTML = walkerSVG(set, dir);
    walkerEl.style.transform = `translate(${x}px, ${y}px)`;
  }
  function paint() {
    live.innerHTML = liveSVG(set, state());
    for (const b of el.querySelectorAll("[data-stg-spot]")) {
      const s = spotOf(b.dataset.stgSpot);
      b.setAttribute("aria-label", spotLabel(s));
      b.querySelector(".stg-name").textContent = solo ? "" : cap(words(s));
    }
    el.classList.toggle("is-holding", Boolean(held));
    el.classList.toggle("is-full", full());
    $("[data-stg-tray]").innerHTML = toHtml(trayHTML());
    for (const pic of el.querySelectorAll(".stg-take svg")) fit(pic);
    $("[data-stg-acts]").innerHTML = toHtml(actsHTML());
    $("[data-stg-task]").innerHTML = toHtml(taskHTML());
  }
  /** Small things (a duck, a lettuce leaf) fill their card instead of sitting in a corner of it. */
  function fit(pic) {
    const b = pic.querySelector("g")?.getBBox?.() || pic.getBBox?.();
    if (!b?.width) return;
    const w = Math.max(b.width, 44) + 12;
    const h = Math.max(b.height, 34) + 8;
    pic.setAttribute("viewBox", `${b.x + b.width / 2 - w / 2} ${b.y + b.height / 2 - h / 2} ${w} ${h}`);
  }
  function trayHTML() {
    if (!needsPiece) return "";
    const left = tray();
    if (!left.length) return "";
    return html`<ul class="stg-pieces" aria-label="${I.S("Things to place", "Cosas para colocar")}">
      ${left.map(
        (p) =>
          html`<li><button type="button" class="stg-take" data-stg-piece="${p.id}" aria-pressed="${held === p.id}" ${solo ? raw(`aria-label="${toHtml(html`${cap(words(p))}`)}"`) : ""} ${IGN}>
            <svg viewBox="-80 -104 160 116" aria-hidden="true" focusable="false">${raw(pieceSVG(set, p.id).replace("</defs>", "</defs><g>"))}</g></svg>
            ${solo ? "" : html`<span>${cap(words(p))}</span>`}
          </button></li>`,
      )}
    </ul>`;
  }
  /** What to listen for or look for now. Single-sentence replay is help, so "on my own" never has it. */
  function taskHTML() {
    if (full()) return "";
    const s = d.steps?.[step()];
    if (s?.cue)
      return html`<p class="stg-cue"><span class="stg-n">${I.T(`${step() + 1} of ${d.steps.length}`, `${step() + 1} de ${d.steps.length}`)}</span> ${I.T(s.cue.en, solo ? undefined : s.cue.es)}</p>`;
    const heard = s?.hear ? [s.hear] : d.hear || [];
    if (solo || !heard.length || !o.hear) return s ? html`<p class="stg-cue"><span class="stg-n">${I.T(`${step() + 1} of ${d.steps.length}`, `${step() + 1} de ${d.steps.length}`)}</span></p>` : "";
    const n = heard.length > 1 ? cue : 0;
    return html`<div class="stg-hear">
      ${s ? html`<span class="stg-n">${I.T(`${step() + 1} of ${d.steps.length}`, `${step() + 1} de ${d.steps.length}`)}</span>` : ""}
      <button type="button" class="btn small" data-stg-hear="${n}" ${IGN}>${icon("volume")} ${heard.length > 1 ? I.T(`Hear part ${n + 1} of ${heard.length}`, `Escuchar la parte ${n + 1} de ${heard.length}`) : I.T("Hear this part", "Escuchar esta parte")}</button>
      ${heard.length > 1 ? html`<button type="button" class="ghost small" data-stg-next-part ${IGN}>${n + 1 < heard.length ? I.T("Next part", "Parte siguiente") : I.T("First part", "Primera parte")}</button>` : ""}
    </div>`;
  }
  function actsHTML() {
    const some = isListScene(d) ? answer.length : Object.keys(answer).length;
    return html`${full() ? raw(toHtml(o.actions || "")) : ""}
      ${some && isListScene(d) ? html`<button type="button" class="ghost small" data-stg-undo ${IGN}>${icon("retry")} ${I.T("Take back one", "Quitar el último")}</button>` : ""}
      ${some ? html`<button type="button" class="ghost small" data-stg-reset ${IGN}>${I.T("Start over", "Empezar de nuevo")}</button>` : ""}`;
  }
  function message(text, pose = "idle", { silent = false } = {}) {
    $("[data-stg-msg]").textContent = text;
    setFox(el, pose);
    el.dataset.tone = pose;
    if (text && !silent) say(text);
  }
  const opening = () =>
    full()
      ? doneText()
      : d.stack
        ? I.S("Tap a food to put it on the plate.", "Toca una comida para ponerla en el plato.")
        : needsPiece
          ? tray().length === 1 && !solo
            ? I.S(`Tap a place for ${words(tray()[0])}.`, `Toca un lugar para ${words(tray()[0])}.`)
            : I.S("Tap a picture. Then tap a place.", "Toca un dibujo. Luego toca un lugar.")
          : d.type === "sceneFollow"
            ? I.S("Tap a place in the picture.", "Toca un lugar de la imagen.")
            : I.S("Tap the next place.", "Toca el siguiente lugar.");
  function doneText() {
    if (d.done && !solo) return tell(d.done);
    if (d.type === "sceneBuild") return I.S("Your scene is ready. Now it is your turn to tell about it.", "Tu escena está lista. Ahora te toca contar sobre ella.");
    return solo
      ? I.S("You placed everything you chose. Now answer the question.", "Ya hiciste tu escena. Ahora responde la pregunta.")
      : I.S("You acted it out. Now answer the question.", "Ya lo representaste. Ahora responde la pregunta.");
  }

  /** Plain words for where something is now: the screen-reader form of every move, and all that "on my own" shows. */
  const where = (piece, spot) => (piece ? `${cap(words(pieceOf(piece)))}: ${words(spotOf(spot))}.` : `${cap(words(spotOf(spot)))}.`);

  function hold(id, { quiet = false } = {}) {
    held = held === id ? "" : id;
    for (const b of el.querySelectorAll("[data-stg-piece]")) b.setAttribute("aria-pressed", String(b.dataset.stgPiece === held));
    el.classList.toggle("is-holding", Boolean(held));
    if (held && !quiet) {
      const spoken = I.S(`You picked ${words(pieceOf(held))}. Now tap a place.`, `Elegiste: ${words(pieceOf(held))}. Ahora toca un lugar.`);
      message(solo ? I.S("Now tap a place.", "Ahora toca un lugar.") : spoken, "thinking", { silent: solo });
      if (solo) say(spoken);
    }
    return Boolean(held);
  }

  /** One move. Returns true (right), false (not yet) or null (no single right answer, or no verdict given). */
  async function act({ piece, spot }) {
    if (d.stack) spot = d.spots[0].id;
    if (full() && d.type !== "sceneBuild") return null;
    if (full() && d.route) return null;
    if (d.stack && (!piece || answer.includes(piece))) return null;
    if (needsPiece && !piece) {
      // A press on something already placed picks it up again.
      const here = isListScene(d) ? "" : Object.keys(answer).findLast((p) => answer[p] === spot);
      if (here) {
        answer = undoMove(d, answer, here);
        commit();
        held = "";
        paint();
        hold(here);
        return null;
      }
      const left = tray();
      if (left.length !== 1) {
        message(I.S("Tap a picture first. Then tap a place.", "Primero toca un dibujo. Luego toca un lugar."), "thinking");
        return null;
      }
      piece = left[0].id;
    }
    const ok = judgeMove(d, answer, { piece, spot });
    const p = piece && pieceOf(piece);
    if (d.route && ok === false) {
      message(tell(d.hint), "encourage");
      nudge(spot);
      return false;
    }
    if (ok !== null && !solo && !d.route) o.onSupport?.();
    if (ok === false && !solo) {
      const s = d.steps?.[step()];
      message(tell(p?.notes?.[spot] || s?.hint || d.hint), "encourage");
      nudge(spot);
      return false;
    }
    const from = at;
    answer = applyMove(d, answer, { piece, spot });
    held = "";
    commit();
    const s = d.steps?.[answer.length - 1];
    const text = solo ? (d.stack ? stackText(piece) : where(piece, spot)) : p?.see ? tell(p.see) : p?.at?.[spot] ? tell(p.at[spot]) : s?.see ? tell(s.see) : where(piece, spot);
    const finished = full();
    paint();
    const pose = solo ? "listening" : finished ? "cheer" : "listening";
    // On my own the screen only counts moves: naming the thing and the place would hand over the words being tested.
    // A screen reader still hears both, because that is its only view of the picture.
    if (solo) {
      const n = isListScene(d) ? answer.length : Object.keys(answer).length;
      const of = d.steps?.length || (d.type === "scenePlace" ? d.pieces.length : 0);
      message(finished ? doneText() : of ? I.S(`${n} of ${of} done.`, `${n} de ${of} listos.`) : I.S(`Moves so far: ${n}`, `Movimientos: ${n}`), pose, { silent: true });
      say(finished ? `${text} ${doneText()}` : text);
    } else message(finished ? `${d.stack ? "" : `${text} `}${doneText()}` : d.stack ? stackText(piece) : text, pose);
    if (walkerEl && trail().length) await move(from, spot);
    else reactTo(piece);
    if (finished) o.onDone?.(answer);
    return solo ? null : ok;
  }
  const stackText = (id) => `${answer.length}. ${cap(words(pieceOf(id)))}.`;
  const commit = () => o.onAnswer?.(answer);

  /** The walker follows the road points, so "left" and "past the bakery" look like themselves. */
  async function move(from, to) {
    at = to;
    const { points, dir } = walk(set, from || set.start, to);
    drawWalker(dir, to);
    const lens = points.map((p, i) => (i ? Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0));
    const all = lens.reduce((a, b) => a + b, 0) || 1;
    let run = 0;
    await animate(
      walkerEl,
      points.map(([x, y], i) => ({ transform: `translate(${x}px, ${y}px)`, offset: Math.min(1, (run += lens[i]) / all) })),
      { time: "scene", ease: "inOut" },
    );
  }
  function reactTo(piece) {
    const fresh = [...live.querySelectorAll(piece ? `[data-piece="${piece}"], [data-new], [data-react]` : "[data-react], [data-new]")];
    for (const node of fresh)
      animate(node, node.matches("[data-react]") ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: "translateY(-46px) scale(1.06)", opacity: 0.4 }, { transform: "translateY(5px) scale(1)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], { time: node.matches("[data-react]") ? "reveal" : "pop" });
  }
  function nudge(spot) {
    animate(el.querySelector(`[data-stg-spot="${spot}"]`), [0, -6, 6, -3, 0].map((x) => ({ transform: `translate(calc(-50% + ${x}px), -50%)` })), { time: "shake", ease: "inOut" });
  }
  function reset() {
    answer = emptyAnswer(d);
    held = "";
    at = set.start;
    commit();
    paint();
    drawWalker();
    message(opening());
  }

  /** After a press rebuilds the tray, focus goes to the next useful control, never to the page body. */
  function refocus(where) {
    if (el.contains(document.activeElement) && document.activeElement !== document.body) return;
    const next = full() ? $("[data-stg-acts] a, [data-stg-acts] button") : $(where || "[data-stg-piece]") || $("[data-stg-spot]");
    next?.focus({ preventScroll: true });
  }

  on("click", async (e) => {
    if (dragged) {
      dragged = false;
      return;
    }
    const t = e.target;
    const take = t.closest("[data-stg-piece]");
    const spot = t.closest("[data-stg-spot]");
    const ours = take || spot || t.closest("[data-stg-hear], [data-stg-next-part], [data-stg-undo], [data-stg-reset]");
    if (!ours) return;
    e.stopPropagation();
    if (take) {
      if (d.stack) {
        const done = act({ piece: take.dataset.stgPiece });
        refocus();
        return done;
      }
      if (hold(take.dataset.stgPiece) && e.detail === 0) $("[data-stg-spot]")?.focus({ preventScroll: true });
      return;
    }
    if (spot) {
      const done = act({ piece: held, spot: spot.dataset.stgSpot });
      if (needsPiece && !held && e.detail === 0) (full() ? $("[data-stg-acts] button, [data-stg-acts] a") : $("[data-stg-piece]"))?.focus({ preventScroll: true });
      return done;
    }
    if (t.closest("[data-stg-hear]")) {
      o.onSupport?.();
      const heard = d.steps?.[step()]?.hear ? [d.steps[step()].hear] : d.hear;
      return o.hear?.(heard[Number(t.closest("[data-stg-hear]").dataset.stgHear)]);
    }
    if (t.closest("[data-stg-next-part]")) {
      cue = (cue + 1) % d.hear.length;
      $("[data-stg-task]").innerHTML = toHtml(taskHTML());
      $("[data-stg-hear]")?.focus({ preventScroll: true });
      return;
    }
    if (t.closest("[data-stg-reset]")) reset();
    else {
      answer = undoMove(d, answer);
      at = walkerHome();
      commit();
      paint();
      drawWalker();
      message(I.S("You took back the last one.", "Quitaste el último."));
    }
    refocus();
  });

  // Arrow keys jump to the nearest place in that direction; Escape puts a held piece down.
  on("keydown", (e) => {
    if (e.key === "Escape" && held) {
      const b = el.querySelector(`[data-stg-piece="${held}"]`);
      hold(held, { quiet: true });
      message(opening());
      b?.focus();
      e.stopPropagation();
      return;
    }
    const from = e.target.closest?.("[data-stg-spot]");
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!from || !dir) return;
    e.preventDefault();
    const c = (id) => {
      const [x, y, w, h] = set.spots[id].box;
      return [x + w / 2, y + h / 2];
    };
    const [x0, y0] = c(from.dataset.stgSpot);
    const best = d.spots
      .map((s) => {
        const [x, y] = c(s.id);
        const along = (x - x0) * dir[0] + (y - y0) * dir[1];
        const across = Math.abs((x - x0) * dir[1]) + Math.abs((y - y0) * dir[0]);
        return { id: s.id, along, cost: along + across * 2 };
      })
      .filter((s) => s.along > 8)
      .sort((a, b) => a.cost - b.cost)[0];
    if (best) el.querySelector(`[data-stg-spot="${best.id}"]`).focus();
  });

  // Dragging is a shortcut for the same two presses; the pointer never decides anything act() would not.
  let drag = null;
  let dragged = false;
  on("pointerdown", (e) => {
    dragged = false;
    const b = e.target.closest("[data-stg-piece]");
    if (!b || e.button > 0) return;
    drag = { id: b.dataset.stgPiece, x: e.clientX, y: e.clientY, b, ghost: null, pointer: e.pointerId };
  });
  const under = (e) => document.elementsFromPoint(e.clientX, e.clientY).find((n) => el.contains(n) && n.matches("[data-stg-spot]"));
  const mark = (node) => {
    for (const b of el.querySelectorAll(".is-over")) if (b !== node) b.classList.remove("is-over");
    node?.classList.add("is-over");
  };
  on("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      drag.b.setPointerCapture?.(e.pointerId);
      drag.ghost = drag.b.querySelector("svg").cloneNode(true);
      drag.ghost.classList.add("stg-ghost");
      el.append(drag.ghost);
      drag.b.classList.add("is-away");
      el.classList.add("is-holding");
    }
    const box = el.getBoundingClientRect();
    drag.ghost.style.transform = `translate(${e.clientX - box.left - 60}px, ${e.clientY - box.top - 60}px)`;
    mark(under(e));
  });
  const drop = (e) => {
    if (!drag) return;
    const { id, ghost, b } = drag;
    drag = null;
    if (!ghost) return;
    ghost.remove();
    b.classList.remove("is-away");
    mark(null);
    el.classList.toggle("is-holding", Boolean(held));
    dragged = true;
    const spot = e.type === "pointerup" && under(e);
    if (spot) act({ piece: id, spot: spot.dataset.stgSpot }).then(() => refocus());
  };
  on("pointerup", drop);
  on("pointercancel", drop);

  paint();
  drawWalker();
  message(opening(), "idle", { silent: true });

  return {
    act,
    reset,
    hold,
    message,
    get answer() {
      return answer;
    },
    correct: () => sceneCorrect(d, answer),
    still: () => !motionOK(),
    destroy() {
      stop.abort();
      for (const a of el.getAnimations?.({ subtree: true }) || []) a.cancel();
      el.replaceChildren();
      el.classList.remove("stg", "is-solo", "is-holding", "is-full");
    },
  };
}
