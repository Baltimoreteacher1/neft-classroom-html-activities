// The grammar activities (the three picture-led ones are in visual.js). Each is a pure render plus one act() that changes
// its small state object, so the lesson player and the mixed review run the same code. Tap or keyboard does everything;
// dragging (drag.js) is a second way to make the same move.
import { feedbackPanelHTML, hintLadderHTML } from "../activity-kit.js";
import { html, icon, raw } from "../util.js";
import { en, hearHTML, starsHTML } from "./bits.js";
import {
  buildIsRight,
  closeDash,
  fixIsRight,
  flipRows,
  markIsRight,
  markSentence,
  parseBuild,
  parseFix,
  parseMark,
  parsePick,
  parseTap,
  pickSentence,
  plain,
  scrambled,
  shuffled,
  sortCards,
} from "./model.js";
import { VISUAL, visualAct } from "./visual.js";

const TITLES = {
  sort: ["Sort the words", "Clasifica las palabras"],
  tap: ["Find it", "Encuéntralo"],
  match: ["Match the pairs", "Une las parejas"],
  build: ["Build the sentence", "Arma la oración"],
  mark: ["Add the punctuation", "Añade la puntuación"],
  pick: ["Choose the best words", "Elige las mejores palabras"],
  fix: ["Fix the mistake", "Corrige el error"],
};
const HOW = {
  sort: ["Drag the card to its group, or tap the group.", "Arrastra la tarjeta a su grupo o toca el grupo."],
  match: ["Drag a card to its partner, or tap one and then the other.", "Arrastra una tarjeta a su pareja, o toca una y luego la otra."],
  build: ["Drag or tap the words in order. Tap a placed word to take it back.", "Arrastra o toca las palabras en orden. Toca una palabra colocada para quitarla."],
  mark: ["Tap the space after a word to add the mark. Tap again to remove it.", "Toca el espacio después de una palabra para poner el signo. Toca otra vez para quitarlo."],
  pick: ["Tap the answer that completes the sentence.", "Toca la respuesta que completa la oración."],
  whole: ["Tap the sentence that is written correctly.", "Toca la oración que está bien escrita."],
  find: ["One part is wrong. Tap the wrong word.", "Una parte está mal. Toca la palabra incorrecta."],
  type: ["Now write the correct words.", "Ahora escribe las palabras correctas."],
  choose: ["Which words fix the sentence?", "¿Qué palabras corrigen la oración?"],
};

const cache = new Map();
function parsed(act) {
  const key = `${act.lesson.id}:${act.type}:${act.id}`;
  if (!cache.has(key) || cache.get(key).raw !== act.raw) {
    const p =
      VISUAL[act.type] ? VISUAL[act.type].parse(act.raw)
      : act.type === "tap" ? parseTap(act.raw)
      : act.type === "build" ? parseBuild(act.raw)
      : act.type === "mark" ? parseMark(act.raw, act.set)
      : act.type === "pick" ? parsePick(act.raw)
      : act.type === "fix" ? parseFix(act.raw)
      : act.type === "sort" ? { cards: sortCards(act.lesson), bins: act.raw.b }
      : { rows: flipRows(act.lesson), labels: act.raw.l };
    cache.set(key, { raw: act.raw, p });
  }
  return cache.get(key).p;
}

export const freshState = (seed) => ({ seed, misses: 0, hints: 0, fb: null, over: false });

/** The fix activity starts with finding the mistake, except where the learner gets the most support. */
const fixMode = (p, st, o) =>
  o.early || o.level === "l1_2" ? "choose" : !st.found ? "find" : p.extra.length || st.misses > 1 ? "choose" : "type";

const why = (I, p) => I.T(p.why[0], p.why[1]);
const rule = (I, act) => I.T(act.lesson.rule[0], act.lesson.rule[1]);

// ── drawing ────────────────────────────────────────────────────────────────
function sortHTML(I, act, st) {
  const p = parsed(act);
  const cards = shuffled(p.cards, st.seed);
  const pos = st.pos || 0;
  const card = cards[pos];
  return html`${
    card
      ? html`<div class="gp-sort-card" data-drag="card">${hearHTML(I, card.t)}<strong lang="en">${card.t}</strong></div>`
      : html`<p class="gp-sort-card is-empty">${icon("check")} ${I.T("Every card is in its group.", "Todas las tarjetas están en su grupo.")}</p>`
  }
    <div class="gp-bins" style="--bins:${p.bins.length}">
      ${p.bins.map(
        (b, i) => html`<div class="gp-bin">
          <button type="button" class="gp-bin-btn" data-ga-bin="${i}" ${card && !(st.wrongBins || []).includes(i) ? "" : raw("disabled")}>
            ${I.T(b[0], b[1])}
          </button>
          <ul aria-label="${I.S("In this group", "En este grupo")}: ${I.S(b[0], b[1])}">
            ${cards.slice(0, pos).filter((c) => c.bin === i).map((c) => html`<li lang="en">${c.t}</li>`)}
          </ul>
        </div>`,
      )}
    </div>`;
}

function tapHTML(I, act, st) {
  const p = parsed(act);
  return html`<p class="gp-line gp-tapline" lang="en">
    ${p.words.map((w, i) => {
      if (w.still) return html`<span class="gp-pic" aria-hidden="true">${w.t}</span>`;
      const got = (st.got || []).includes(i);
      const miss = (st.off || []).includes(i);
      return html`<button type="button" class="gp-word ${got ? "is-right" : miss ? "is-miss" : ""}" data-ga-tap="${i}" ${got || miss || st.over ? raw("disabled") : ""}>${w.t}${got ? icon("check") : miss ? icon("close") : ""}</button>`;
    })}
  </p>
  ${p.need > 1 ? html`<p class="gp-note">${I.T(`Found ${(st.got || []).length} of ${p.need}`, `Encontraste ${(st.got || []).length} de ${p.need}`)}</p>` : ""}`;
}

function matchHTML(I, act, st) {
  const p = parsed(act);
  const last = p.labels.length - 1;
  const right = scrambled(p.rows.map((_, i) => i), `${st.seed}:r`);
  const done = st.pairs || [];
  const col = (label, order, side, text) => html`<div class="gp-match-col">
    <h3>${I.T(label[0], label[1])}</h3>
    <ul>
      ${order.map((i) => {
        const ok = done.includes(i);
        const on = side === "l" && st.left === i && !ok;
        return html`<li><button type="button" class="gp-card-btn ${ok ? "is-right" : on ? "is-on" : ""}" data-ga-${raw(side)}="${i}" ${side === "l" && !ok ? raw('data-drag="left"') : ""} ${side === "l" ? html`aria-pressed="${on}"` : ""} ${ok ? raw("disabled") : ""}>${ok ? html`<span class="gp-pair">${done.indexOf(i) + 1}</span>` : ""}${starsHTML(text(i))}</button></li>`;
      })}
    </ul>
  </div>`;
  return html`<div class="gp-match">
    ${col(p.labels[0], p.rows.map((_, i) => i), "l", (i) => p.rows[i][0])}
    ${col(p.labels[last], right, "r", (i) => p.rows[i][last])}
  </div>`;
}

const buildOrder = (p, st) => scrambled(p.words.map((_, i) => i), st.seed);
function buildHTML(I, act, st, o) {
  const p = parsed(act);
  const out = st.out || [];
  return html`<ol class="gp-built ${o.train ? "is-train" : ""} ${st.over ? "is-go" : ""}" aria-label="${I.S("Your sentence", "Tu oración")}">
      ${out.map((i, at) => html`<li><button type="button" class="gp-word is-on" data-ga-out="${at}" lang="en" aria-label="${I.S("Take back", "Quitar")}: ${p.words[i]}" ${st.over ? raw("disabled") : ""}>${p.words[i]}</button></li>`)}
      ${out.length ? "" : html`<li class="gp-built-empty">${I.T("Your sentence goes here.", "Tu oración va aquí.")}</li>`}
    </ol>
    ${
      st.over
        ? ""
        : html`<div class="gp-bank" role="group" aria-label="${I.S("Words to use", "Palabras para usar")}">
            ${buildOrder(p, st).map((i) => html`<button type="button" class="gp-word" data-ga-in="${i}" data-drag="word" lang="en" ${out.includes(i) ? raw("disabled") : ""}>${p.words[i]}</button>`)}
          </div>
          <p class="gp-go"><button type="button" class="btn btn-primary" data-ga-check ${out.length === p.words.length ? "" : raw("disabled")}>${I.T("Check my sentence", "Revisar mi oración")}</button></p>`
    }`;
}

const MARK_NAMES = {
  ",": ["comma", "coma"],
  ".": ["period", "punto"],
  "?": ["question mark", "signo de pregunta"],
  "!": ["exclamation mark", "signo de exclamación"],
  ";": ["semicolon", "punto y coma"],
  "—": ["dash", "raya"],
  "…": ["ellipsis", "puntos suspensivos"],
};
const markName = (I, m) => I.S(...(MARK_NAMES[m] || [m, m]));
function markHTML(I, act, st) {
  const p = parsed(act);
  const tool = st.tool || p.marks[0];
  const placed = st.placed || {};
  if (st.over) return html`<p class="gp-line is-answer">${en(markSentence(p))}</p>`;
  return html`${p.cue[0] ? html`<p class="gp-cue">${icon("bulb")} ${I.T("Show", "Muestra")}: ${I.T(p.cue[0], p.cue[1])}</p>` : ""}
    ${
      p.marks.length > 1
        ? html`<div class="gp-tools" role="group" aria-label="${I.S("Choose a mark", "Elige un signo")}">
            ${p.marks.map((m) => html`<button type="button" class="gp-tool ${m === tool ? "is-on" : ""}" data-ga-tool="${m}" aria-pressed="${m === tool}"><b aria-hidden="true">${m}</b> ${I.T(...MARK_NAMES[m])}</button>`)}
          </div>`
        : ""
    }
    <p class="gp-line gp-markline" lang="en">
      ${p.words.map(
        (w, i) =>
          html`<span class="gp-mw">${w.t}<button type="button" class="gp-gap ${placed[i] ? "is-on" : ""}" data-ga-gap="${i}" aria-label="${placed[i] ? I.S(`Remove the ${markName(I, placed[i])} after`, `Quitar: ${markName(I, placed[i])} después de`) : I.S(`Put a ${markName(I, tool)} after`, `Poner: ${markName(I, tool)} después de`)} ${w.t}">${placed[i] || ""}</button>${w.rest}</span> `,
      )}
    </p>
    <p class="gp-go"><button type="button" class="btn btn-primary" data-ga-check ${Object.values(placed).some(Boolean) ? "" : raw("disabled")}>${I.T("Check my punctuation", "Revisar mi puntuación")}</button></p>`;
}

function pickHTML(I, act, st, o) {
  const p = parsed(act);
  const keep = o.level === "l1_2" ? 2 : p.options.length;
  const order = shuffled(p.options.slice(0, keep).map((_, i) => i), st.seed);
  const off = st.off || [];
  return html`${
    p.whole
      ? ""
      : html`<p class="gp-line" lang="en">${closeDash(p.before)}<span class="gp-slot ${st.over ? "is-right" : ""}">${st.over ? p.options[0] : html`<span class="visually-hidden">${I.S("blank", "espacio en blanco")}</span>`}</span>${closeDash(p.after)}</p>`
  }
    <div class="gp-options ${p.whole ? "is-whole" : ""}" role="group" aria-label="${I.S("Answers", "Respuestas")}">
      ${order.map((i, n) => {
        const right = st.over && i === 0;
        const miss = off.includes(i);
        const text = p.whole ? pickSentence(p, i) : p.options[i];
        return html`<button type="button" class="gp-option ${right ? "is-right" : miss ? "is-miss" : ""}" data-ga-pick="${i}" ${st.over || miss ? raw("disabled") : ""}><span class="gp-letter" aria-hidden="true">${"ABCD"[n]}</span><span lang="en">${text}</span>${right ? icon("check") : miss ? icon("close") : ""}</button>`;
      })}
    </div>`;
}

const trimWords = (s) => s.trim().split(/\s+/).filter(Boolean);
function fixHTML(I, act, st, o) {
  const p = parsed(act);
  if (st.over)
    return html`<p class="gp-line is-answer" lang="en">${p.before}<mark>${p.right}</mark>${p.after}</p>`;
  const mode = fixMode(p, st, o);
  if (mode === "find") {
    const parts = [...trimWords(p.before).map((t) => [t, 0]), ...trimWords(p.wrong).map((t) => [t, 1]), ...trimWords(p.after).map((t) => [t, 0])];
    return html`<p class="gp-line gp-tapline" lang="en">
      ${parts.map(([t, bad], i) => (/[\p{L}\p{N}]/u.test(t) ? html`<button type="button" class="gp-word ${(st.off || []).includes(i) ? "is-miss" : ""}" data-ga-find="${i}" data-bad="${bad}" ${(st.off || []).includes(i) ? raw("disabled") : ""}>${t}</button>` : html`<span class="gp-pic" aria-hidden="true">${t}</span>`))}
    </p>`;
  }
  const line = html`<p class="gp-line" lang="en">${p.before}<span class="gp-wrong">${p.wrong}</span>${p.after}</p>`;
  if (mode === "type")
    return html`${line}
      <form class="gp-type" data-ga-form>
        <label for="gaFix">${I.T("Write the correction", "Escribe la corrección")}</label>
        <span><input id="gaFix" type="text" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="60" value="${st.typed || ""}" />
        <button type="submit" class="btn btn-primary" data-ga-check>${I.T("Check", "Revisar")}</button></span>
      </form>`;
  const opts = [p.right, p.wrong, ...p.extra];
  return html`${line}
    <div class="gp-options" role="group" aria-label="${I.S("Answers", "Respuestas")}">
      ${shuffled(opts.map((_, i) => i), st.seed).map((i, n) => {
        const miss = (st.offFix || []).includes(i);
        return html`<button type="button" class="gp-option ${miss ? "is-miss" : ""}" data-ga-fix="${i}" ${miss ? raw("disabled") : ""}><span class="gp-letter" aria-hidden="true">${"ABCD"[n]}</span><span lang="en">${opts[i]}</span>${miss ? icon("close") : ""}</button>`;
      })}
    </div>`;
}

const DRAW = { sort: sortHTML, tap: tapHTML, match: matchHTML, build: buildHTML, mark: markHTML, pick: pickHTML, fix: fixHTML };

function directions(I, act, st, o) {
  const p = parsed(act);
  if (VISUAL[act.type]) return VISUAL[act.type].how(p);
  if (act.type === "tap") return act.ask;
  if (act.type === "pick") return p.whole ? HOW.whole : HOW.pick;
  if (act.type === "fix") return HOW[fixMode(p, st, o)];
  return HOW[act.type];
}
function fullSentence(act) {
  const p = parsed(act);
  if (VISUAL[act.type]) return VISUAL[act.type].say(p);
  if (act.type === "pick") return pickSentence(p);
  if (act.type === "fix") return `${p.before}${p.right}${p.after}`;
  if (act.type === "build") return p.answers[0];
  if (act.type === "mark") return markSentence(p);
  if (act.type === "tap") return act.raw;
  return "";
}
/** Look → Clue → Show me. Only the last rung may carry the reason that decides the answer. */
function hintsFor(I, act) {
  const p = parsed(act);
  if (VISUAL[act.type]) return VISUAL[act.type].hints(I, p, rule(I, act));
  const model = act.lesson.show[0];
  const tiers = [rule(I, act), html`${I.T("Look at this example:", "Mira este ejemplo:")} ${en(plain(model))}`];
  if ((act.type === "pick" || act.type === "fix") && p.why[0]) tiers.push(why(I, p));
  if (act.type === "build") tiers.push(html`${I.T("Start with:", "Empieza con:")} ${en(p.words.slice(0, 2).join(" "))}`);
  if (act.type === "mark") tiers.push(I.T(`You need ${p.need} mark${p.need === 1 ? "" : "s"}.`, `Necesitas ${p.need} signo${p.need === 1 ? "" : "s"}.`));
  return tiers;
}

export function activityHTML(I, act, st, o) {
  const dir = directions(I, act, st, o);
  const p0 = parsed(act);
  const say = st.over ? fullSentence(act) : "";
  const canShow = st.fb?.status === "notyet" && st.misses > 1;
  return html`<div class="gp-act is-${act.type}" data-ga="${act.id}">
    <header class="gp-act-head">
      <h2 id="gpStageH" tabindex="-1">${I.T(...(VISUAL[act.type]?.title || TITLES[act.type]))}</h2>
      <p class="gp-dir">
        <span>${I.T(dir[0], dir[1])}</span>
        ${hearHTML(I, dir[0], { cls: "is-soft" })}
      </p>
    </header>
    ${(VISUAL[act.type] ? VISUAL[act.type].draw(I, p0, st, o) : DRAW[act.type](I, act, st, o))}
    ${say ? html`<p class="gp-after">${hearHTML(I, say)} <span>${I.T("Hear it, then say it yourself.", "Escúchala y luego dila tú.")}</span></p>` : ""}
    ${
      st.fb
        ? feedbackPanelHTML(I, {
            status: st.fb.status,
            why: st.fb.why(I),
            next: st.fb.next ? st.fb.next(I) : null,
            actions: st.over
              ? html`<button type="button" class="btn btn-primary" data-gp-next>${I.T("Next", "Siguiente")} ${icon("arrow-right")}</button>`
              : canShow
                ? html`<button type="button" class="btn" data-ga-show>${I.T("Show me the answer", "Muéstrame la respuesta")}</button>`
                : null,
          })
        : ""
    }
    ${st.over ? "" : hintLadderHTML(I, hintsFor(I, act), { used: st.hints, id: "gpHints" })}
  </div>`;
}

// ── answering ──────────────────────────────────────────────────────────────
const ruleWhy = (act) => (I) => rule(I, act);
const itemWhy = (act) => (I) => (parsed(act).why?.[0] ? why(I, parsed(act)) : rule(I, act));
const again = (I) => I.T("Try another answer.", "Prueba otra respuesta.");

function right(act, st, part = "") {
  st.over = true;
  st.fb = { status: "right", why: itemWhy(act) };
  return { verdict: "right", part, over: true };
}
function notYet(act, st, part = "", next = again) {
  st.misses += 1;
  st.fb = { status: "notyet", why: ruleWhy(act), next };
  return { verdict: "notyet", part };
}

/**
 * One click or submit inside an activity. Returns null when the target is not part of it, {} for a move that is not
 * an answer, or { verdict, part, over } for an answer. `part` names the sub-item (a card, a pair) for first tries.
 */
export function act(target, activity, st, o) {
  const b = target.closest("button, form");
  if (!b || !b.closest("[data-ga]")) return null;
  const d = b.dataset;
  const p = parsed(activity);
  if (VISUAL[activity.type]) {
    const res = visualAct(activity.type, d, p, st);
    if (!res) return null;
    if (res.verdict === "right" && res.over) return right(activity, st, res.part);
    if (res.verdict === "notyet") {
      notYet(activity, st, res.part, res.next);
      if (res.why) st.fb.why = res.why;
      return { verdict: "notyet", part: res.part };
    }
    if (res.verdict === "shown") {
      st.over = true;
      st.fb = { status: "shown", why: itemWhy(activity) };
    } else st.fb = null;
    return res;
  }
  if ("gaShow" in d) {
    st.over = true;
    st.fb = { status: "shown", why: itemWhy(activity) };
    if (activity.type === "sort") st.pos = p.cards.length;
    if (activity.type === "tap") st.got = p.words.flatMap((w, i) => (w.on ? [i] : []));
    if (activity.type === "match") st.pairs = p.rows.map((_, i) => i);
    if (activity.type === "build") st.out = buildAnswer(p);
    return { verdict: "shown", over: true };
  }
  if (st.over) return null;
  if ("gaBin" in d) {
    const card = shuffled(p.cards, st.seed)[st.pos || 0];
    const part = String(p.cards.indexOf(card));
    if (Number(d.gaBin) !== card.bin) {
      st.wrongBins = [...(st.wrongBins || []), Number(d.gaBin)];
      return notYet(activity, st, part, (I) => I.T("Read the card again and tap another group.", "Lee la tarjeta otra vez y toca otro grupo."));
    }
    st.pos = (st.pos || 0) + 1;
    st.wrongBins = [];
    if (st.pos === p.cards.length) return right(activity, st, part);
    st.fb = null;
    return { verdict: "right", part };
  }
  if ("gaTap" in d) {
    const i = Number(d.gaTap);
    if (!p.words[i].on) {
      st.off = [...(st.off || []), i];
      return notYet(activity, st, "", (I) => I.T("Tap another word.", "Toca otra palabra."));
    }
    st.got = [...(st.got || []), i];
    if (st.got.length === p.need) return right(activity, st);
    st.fb = null;
    return {};
  }
  if ("gaL" in d) {
    st.left = Number(d.gaL);
    return {};
  }
  if ("gaR" in d) {
    const i = Number(d.gaR);
    if (st.left == null) return { say: ["Tap a card on the left first.", "Primero toca una tarjeta a la izquierda."] };
    const part = String(st.left);
    if (st.left !== i) return notYet(activity, st, part, (I) => I.T("Tap a different partner.", "Toca otra pareja."));
    st.pairs = [...(st.pairs || []), i];
    st.left = null;
    if (st.pairs.length === p.rows.length) return right(activity, st, part);
    st.fb = null;
    return { verdict: "right", part };
  }
  if ("gaIn" in d) {
    st.out = [...(st.out || []), Number(d.gaIn)];
    st.fb = null;
    return {};
  }
  if ("gaOut" in d) {
    st.out = st.out.filter((_, at) => at !== Number(d.gaOut));
    st.fb = null;
    return {};
  }
  if ("gaTool" in d) {
    st.tool = d.gaTool;
    return {};
  }
  if ("gaGap" in d) {
    const tool = st.tool || p.marks[0];
    const i = d.gaGap;
    st.placed = { ...(st.placed || {}), [i]: st.placed?.[i] === tool ? "" : tool };
    st.fb = null;
    return {};
  }
  if ("gaPick" in d) {
    const i = Number(d.gaPick);
    if (i === 0) return right(activity, st);
    st.off = [...(st.off || []), i];
    return notYet(activity, st);
  }
  if ("gaFind" in d) {
    if (d.bad === "1") {
      st.found = true;
      st.misses = 0;
      st.fb = null;
      return { say: ["You found it. Now fix it.", "Lo encontraste. Ahora corrígelo."], part: "find", verdict: "right" };
    }
    st.off = [...(st.off || []), Number(d.gaFind)];
    return notYet(activity, st, "find", (I) => I.T("That part is fine. Tap another word.", "Esa parte está bien. Toca otra palabra."));
  }
  if ("gaFix" in d) {
    const i = Number(d.gaFix);
    if (i === 0) return right(activity, st);
    st.offFix = [...(st.offFix || []), i];
    return notYet(activity, st);
  }
  if ("gaCheck" in d || "gaForm" in d) {
    if (activity.type === "build") {
      if (buildIsRight(p, st.out.map((i) => p.words[i]))) return right(activity, st);
      return notYet(activity, st, "", (I) => I.T("Tap a word to take it back, then try a new order.", "Toca una palabra para quitarla y prueba otro orden."));
    }
    if (activity.type === "mark") {
      if (markIsRight(p, st.placed || {})) return right(activity, st);
      return notYet(activity, st, "", (I) => I.T("Read it aloud. Move or add a mark.", "Léela en voz alta. Mueve o añade un signo."));
    }
    if (activity.type === "fix" && fixMode(p, st, o) === "type") {
      st.typed = document.getElementById("gaFix")?.value || "";
      if (!st.typed.trim()) return { say: ["Write the correction first.", "Primero escribe la corrección."] };
      if (fixIsRight(p, st.typed)) return right(activity, st);
      return notYet(activity, st, "", (I) => I.T("Check the spelling and the ending.", "Revisa la ortografía y la terminación."));
    }
  }
  return null;
}
const buildAnswer = (p) => p.words.map((_, i) => i);
