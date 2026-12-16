// The grammar activities (the two picture-led ones are in visual.js). Each is a pure render plus one act() that changes
// its small state object, so the lesson player and the mixed review run the same code. Tap or keyboard does everything;
// dragging (drag.js) is a second way to make the same move.
import { feedbackPanelHTML, hintLadderHTML } from "../activity-kit.js";
import { html, icon, raw } from "../util.js";
import { en, hearHTML } from "./bits.js";
import {
  buildIsRight,
  closeDash,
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
  SORT_SHOWN,
  sortCards,
} from "./model.js";
import { VISUAL, visualAct } from "./visual.js";

const TITLES = {
  build: ["Put the words in order", "Pon las palabras en orden"],
  mark: ["Add the marks", "Añade los signos"],
  pick: ["Choose the right words", "Elige las palabras correctas"],
  fix: ["Fix the mistake", "Corrige el error"],
};
const HOW = {
  tap: ["Read the sentence. Then tap.", "Lee la oración. Luego toca."],
  sort: ["Tap the answer for each card. You can also drag the card.", "Toca la respuesta para cada tarjeta. También puedes arrastrarla."],
  build: ["Tap the first word, then the next. The word with a capital letter often goes first.", "Toca la primera palabra y luego la siguiente. La palabra con mayúscula suele ir primero."],
  mark: ["Tap the space after a word to add the mark. Tap again to remove it.", "Toca el espacio después de una palabra para poner el signo. Toca otra vez para quitarlo."],
  pick: ["Tap the answer that completes the sentence.", "Toca la respuesta que completa la oración."],
  whole: ["Tap the sentence that is written correctly.", "Toca la oración que está bien escrita."],
  find: ["One part is wrong. Tap the wrong word.", "Una parte está mal. Toca la palabra incorrecta."],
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
      : { cards: sortCards(act.lesson), bins: act.raw.b };
    cache.set(key, { raw: act.raw, p });
  }
  return cache.get(key).p;
}

export const freshState = (seed) => ({ seed, misses: 0, hints: 0, fb: null, over: false });

/** The fix activity starts with finding the mistake, except where the learner gets the most support. */
const fixMode = (st, o) => (o.early || o.level === "l1_2" || st.found ? "choose" : "find");

const why = (I, p) => I.T(p.why[0], p.why[1]);
const rule = (I, act) => I.T(act.lesson.rule[0], act.lesson.rule[1]);

// ── drawing ────────────────────────────────────────────────────────────────
function sortHTML(I, act, st) {
  const p = parsed(act);
  const cards = shuffled(p.cards, st.seed);
  const pos = st.pos ?? SORT_SHOWN;
  const card = cards[pos];
  return html`${
    card
      ? html`<div class="gp-sort-card" data-drag="card">${hearHTML(I, card.t)}<strong lang="en">${card.t}</strong></div>`
      : html`<p class="gp-sort-card is-empty">${icon("check")} ${I.T("You put every card in the right group.", "Pusiste cada tarjeta en el grupo correcto.")}</p>`
  }
    <div class="gp-bins" style="--bins:${p.bins.length}">
      ${p.bins.map(
        (b, i) => html`<div class="gp-bin">
          <button type="button" class="gp-bin-btn" data-ga-bin="${i}" ${card && !(st.wrongBins || []).includes(i) ? "" : raw("disabled")}>
            ${I.T(b[0], b[1])}
          </button>
          <ul aria-label="${I.S("In this group", "En este grupo")}: ${I.S(b[0], b[1])}">
            ${cards.slice(0, pos).filter((c) => c.bin === i).map((c) => html`<li>${c === cards[0] ? html`<b>${I.T("Example", "Ejemplo")}:</b> ` : ""}${en(c.t)}</li>`)}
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

const buildOrder = (p, st) => scrambled(p.words.map((_, i) => i), st.seed);
function buildHTML(I, act, st, o) {
  const p = parsed(act);
  const out = st.out || [];
  return html`<ol class="gp-built ${st.over ? "is-go" : ""}" aria-label="${I.S("Your sentence", "Tu oración")}">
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
    <p class="gp-go"><button type="button" class="btn btn-primary" data-ga-check ${Object.values(placed).some(Boolean) ? "" : raw("disabled")}>${I.T("Check my marks", "Revisar mis signos")}</button></p>`;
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
  const mode = fixMode(st, o);
  if (mode === "find") {
    const parts = [...trimWords(p.before).map((t) => [t, 0]), ...trimWords(p.wrong).map((t) => [t, 1]), ...trimWords(p.after).map((t) => [t, 0])];
    return html`<p class="gp-line gp-tapline" lang="en">
      ${parts.map(([t, bad], i) => (/[\p{L}\p{N}]/u.test(t) ? html`<button type="button" class="gp-word ${(st.off || []).includes(i) ? "is-miss" : ""}" data-ga-find="${i}" data-bad="${bad}" ${(st.off || []).includes(i) ? raw("disabled") : ""}>${t}</button>` : html`<span class="gp-pic" aria-hidden="true">${t}</span>`))}
    </p>`;
  }
  const line = html`<p class="gp-line" lang="en">${p.before}<span class="gp-wrong">${p.wrong}</span>${p.after}</p>`;
  const opts = [p.right, ...p.extra];
  return html`${line}
    <div class="gp-options" role="group" aria-label="${I.S("Answers", "Respuestas")}">
      ${shuffled(opts.map((_, i) => i), st.seed).map((i, n) => {
        const miss = (st.offFix || []).includes(i);
        return html`<button type="button" class="gp-option ${miss ? "is-miss" : ""}" data-ga-fix="${i}" ${miss ? raw("disabled") : ""}><span class="gp-letter" aria-hidden="true">${"ABCD"[n]}</span><span lang="en">${opts[i]}</span>${miss ? icon("close") : ""}</button>`;
      })}
    </div>`;
}

const DRAW = { sort: sortHTML, tap: tapHTML, build: buildHTML, mark: markHTML, pick: pickHTML, fix: fixHTML };

function directions(I, act, st, o) {
  const p = parsed(act);
  if (VISUAL[act.type]) return VISUAL[act.type].how(p);
  if (act.type === "tap") return HOW.tap;
  if (act.type === "pick") return p.whole ? HOW.whole : HOW.pick;
  if (act.type === "fix") return HOW[fixMode(st, o)];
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
  if (act.type === "mark") tiers.push(I.T(`Put in ${p.need} mark${p.need === 1 ? "" : "s"}.`, `Pon ${p.need} signo${p.need === 1 ? "" : "s"}.`));
  return tiers;
}

const titleOf = (act) => (act.type === "tap" ? act.ask : act.type === "sort" ? act.raw.q : (VISUAL[act.type]?.title ?? TITLES[act.type]));

/** An answered item, folded to its sentence. The example uses the same look, so it reads as a finished one. */
function answeredHTML(I, act, st) {
  const p = parsed(act);
  const text = fullSentence(act);
  const mark = (t) => html`<mark>${closeDash(t)}</mark>`;
  const line =
    act.type === "tap" ? html`${p.words.map((w) => html`${w.on ? mark(w.t) : w.t} `)}`
    : act.type === "pick" && !p.whole ? html`${closeDash(p.before)}${mark(p.options[0])}${closeDash(p.after)}`
    : act.type === "fix" ? html`${p.before}${mark(p.right)}${p.after}`
    : act.type === "mark" ? html`${p.words.map((w) => html`${w.t}${w.mark ? mark(w.mark) : ""}${w.rest} `)}`
    : closeDash(text);
  const reason = p.why?.[0] ? why(I, p) : "";
  return html`<li class="${st ? "is-done" : "is-example"}">
    <span class="gp-done-mark">${st ? icon(st.fb?.status === "shown" ? "bulb" : "check") : html`<b>${I.T("Example", "Ejemplo")}</b>`}</span>
    <div><p lang="en">${hearHTML(I, text)} <span>${line}</span></p>${reason ? html`<p class="gp-because">${reason}</p>` : ""}</div>
  </li>`;
}

/** Which item of a round is open: the first one not finished, or the last when all are. */
export const openItem = (round, stateOf) => round.items.find((a) => !stateOf(a.id).over) || round.items.at(-1);

/** One screen: the question, the example, the finished items, the open item. `stateOf(id)` gives an item's state. */
export function roundHTML(I, round, stateOf, o) {
  const act = openItem(round, stateOf);
  const st = stateOf(act.id);
  const done = round.items.filter((a) => a !== act && stateOf(a.id).over);
  const dir = directions(I, act, st, o);
  const say = st.over ? fullSentence(act) : "";
  const canShow = st.fb?.status === "notyet" && st.misses > 1;
  const n = round.items.length;
  return html`<div class="gp-act is-${act.type}" data-ga="${act.id}">
    <header class="gp-act-head">
      <h2 id="gpStageH" tabindex="-1">${I.T(...titleOf(act))}</h2>
      <p class="gp-dir">
        <span>${I.T(dir[0], dir[1])}</span>
        ${hearHTML(I, `${titleOf(act)[0]} ${dir[0]}`, { cls: "is-soft" })}
      </p>
    </header>
    ${
      round.example || done.length
        ? html`<ul class="gp-answered">${round.example ? answeredHTML(I, round.example, null) : ""}${done.map((a) => answeredHTML(I, a, stateOf(a.id)))}</ul>`
        : ""
    }
    <div class="gp-open">
      ${n > 1 ? html`<p class="gp-count">${I.T(`${round.items.indexOf(act) + 1} of ${n}`, `${round.items.indexOf(act) + 1} de ${n}`)}</p>` : ""}
      ${VISUAL[act.type] ? VISUAL[act.type].draw(I, parsed(act), st, o) : DRAW[act.type](I, act, st, o)}
      ${say ? html`<p class="gp-after">${hearHTML(I, say)} <span>${I.T("Listen. Then say it out loud.", "Escucha. Luego dila en voz alta.")}</span></p>` : ""}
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
    </div>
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
    if (activity.type === "build") st.out = buildAnswer(p);
    return { verdict: "shown", over: true };
  }
  if (st.over) return null;
  if ("gaBin" in d) {
    const pos = st.pos ?? SORT_SHOWN;
    const card = shuffled(p.cards, st.seed)[pos];
    const part = String(p.cards.indexOf(card));
    if (Number(d.gaBin) !== card.bin) {
      st.wrongBins = [...(st.wrongBins || []), Number(d.gaBin)];
      return notYet(activity, st, part, (I) => I.T("Read the card again and tap another group.", "Lee la tarjeta otra vez y toca otro grupo."));
    }
    st.pos = pos + 1;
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
  if ("gaCheck" in d) {
    if (activity.type === "build") {
      if (buildIsRight(p, st.out.map((i) => p.words[i]))) return right(activity, st);
      return notYet(activity, st, "", (I) => I.T("Tap a word to take it back, then try a new order.", "Toca una palabra para quitarla y prueba otro orden."));
    }
    if (activity.type === "mark") {
      if (markIsRight(p, st.placed || {})) return right(activity, st);
      return notYet(activity, st, "", (I) => I.T("Read it out loud. Then move or add a mark.", "Léela en voz alta. Luego mueve o añade un signo."));
    }
  }
  return null;
}
const buildAnswer = (p) => p.words.map((_, i) => i);
