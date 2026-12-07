// Story Explorer view (/book-studio/explore, /book-studio/explore/<id>): renders the explorer books in
// ./books.js with the checks in ./model.js. Every picture motion has a text caption (aria-live) and every drag has
// Move up / Move down buttons. Reduced motion: no movement, the actor is outlined and the caption says the same thing.
// Progress (finished activities, last page) stays on this device. Docs: BOOK-STUDIO.md, "Story Explorer".
import { artSrc } from "../render.js";
import { speak, stop as stopSpeech } from "../../speech.js";
import { BASE, esc, storage } from "../../util.js";
import { EXPLORE_BOOKS, PROPS, exploreBookById } from "./books.js";
import {
  checkEvidence,
  checkFrame,
  checkLinks,
  checkOrder,
  checkShadow,
  hintFor,
  moveItem,
  shadowFor,
  shuffleIds,
} from "./model.js";

const KEY = "bookStudio:explore:v1";
const loadAll = () => {
  try {
    return JSON.parse(storage.get(KEY) || "{}") || {};
  } catch {
    return {};
  }
};
const saveBook = (id, patch) => {
  try {
    const all = loadAll();
    all[id] = { ...(all[id] || {}), ...patch };
    storage.set(KEY, JSON.stringify(all));
  } catch {
    /* storage blocked: progress simply is not kept */
  }
};

const BAND_ORDER = {
  "k-2": ["k-2", "3-5", "6-8"],
  "3-5": ["3-5", "6-8", "k-2"],
  "6-8": ["6-8", "3-5", "k-2"],
};
const bandOf = (band) =>
  ["k", "1", "2", "2-3", "k-2"].includes(band)
    ? "k-2"
    : ["3-5", "4", "5"].includes(band)
      ? "3-5"
      : ["6-8", "6", "7", "8"].includes(band)
        ? "6-8"
        : "3-5";

/** Language helpers: L = support text in the learner's language; book text stays English with Spanish under it. */
function langKit(I) {
  const mode = I.mode === "es" ? "es" : I.mode === "bi" ? "bi" : "en";
  const L = (o) => (mode === "es" ? o.es : mode === "bi" ? `${o.en} / ${o.es}` : o.en);
  const LH = (o) =>
    mode === "bi"
      ? `${esc(o.en)} <span lang="es" class="bkx-es-inline">${esc(o.es)}</span>`
      : mode === "es"
        ? `<span lang="es">${esc(o.es)}</span>`
        : esc(o.en);
  return { mode, L, LH };
}

const actorImg = (a) =>
  a.art
    ? `<img src="${artSrc(a.art)}" alt="" draggable="false" />`
    : `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${PROPS[a.prop]?.svg || ""}</svg>`;

/** The scene: background, actors and (optionally) hotspot buttons for the page's spot interactions. */
function sceneHTML(book, page, { spots = [], thumb = false, k } = {}) {
  const ids = page.scene?.actors || [];
  const actors = ids
    .map((id) => {
      const a = book.actors[id];
      return `<span class="bkx-actor" data-actor="${esc(id)}" style="left:${a.x}%;top:${a.y}%;width:${a.w}%;height:${a.h}%">${actorImg(a)}</span>`;
    })
    .join("");
  const buttons = spots
    .map((s) => {
      const a = book.actors[s.actor];
      return `<button type="button" class="bkx-spot" data-spot="${esc(s.key)}" style="left:${a.x}%;top:${a.y}%;width:${a.w}%;height:${a.h}%" aria-pressed="${s.found ? "true" : "false"}"><span class="sr-only">${esc(s.label)}</span></button>`;
    })
    .join("");
  const desc = k
    ? `${k.L({ en: "In the picture:", es: "En el dibujo:" })} ${ids.map((id) => k.L(book.actors[id].label)).join(", ")}.`
    : "";
  return `<div class="bkx-stage${thumb ? " is-thumb" : ""}" ${thumb ? 'aria-hidden="true"' : ""}>
    ${page.scene?.bg ? `<img class="bkx-bg" src="${artSrc(page.scene.bg)}" alt="" draggable="false" />` : ""}
    ${actors}${buttons}
  </div>${desc ? `<p class="sr-only">${esc(desc)}</p>` : ""}`;
}

/** Page text with vocabulary words as buttons (first match of each word only). */
function textHTML(page, k) {
  let out = esc(page.text.en);
  for (const it of page.interactions || []) {
    if (it.kind !== "vocab") continue;
    const re = new RegExp(`\\b(${it.word})\\b`, "i");
    out = out.replace(
      re,
      (m) => `<button type="button" class="bkx-word" data-vocab="${esc(it.id)}">${m}</button>`,
    );
  }
  return `<p class="bkx-text" lang="en">${out}</p>${k.mode !== "en" ? `<p class="bkx-text-es" lang="es">${esc(page.text.es)}</p>` : ""}`;
}

export function renderExploreShelf(box, ctx, I) {
  const k = langKit(I);
  const done = loadAll();
  const order = BAND_ORDER[bandOf(ctx.band)];
  const books = [...EXPLORE_BOOKS].sort((a, b) => order.indexOf(a.band) - order.indexOf(b.band));
  box.removeAttribute("aria-busy");
  box.innerHTML = `<section class="bkx-shelf">
    <header class="bk-section-head"><p class="eyebrow">${esc(I.S("Book Studio", "Book Studio"))}</p>
      <h1 tabindex="-1">${esc(I.S("Explore a story", "Explorar un cuento"))}</h1>
      <p class="lead">${esc(I.S("Read a short book. At key moments, tap a word to see it in the picture, explore the scene and show what you understood.", "Lee un libro corto. En los momentos clave, toca una palabra para verla en el dibujo, explora la escena y muestra lo que entendiste."))}</p></header>
    <ul class="bkx-books">${books
      .map((b) => {
        const n = (done[b.id]?.done || []).length;
        return `<li><a class="bkx-book-card" href="${BASE}/book-studio/explore/${b.id}">
          ${sceneHTML(b, b.pages[0], { thumb: true })}
          <span class="bkx-band">${esc(k.L(b.grades))}</span>
          <strong>${esc(b.title.en)}</strong>${k.mode !== "en" ? `<span lang="es" class="bkx-es-inline">${esc(b.title.es)}</span>` : ""}
          <span>${esc(k.L(b.blurb))}</span>
          ${n ? `<span class="bkx-done-note">${esc(I.S(`${n} of ${b.activities.length} activities finished`, `${n} de ${b.activities.length} actividades terminadas`))}</span>` : ""}
        </a></li>`;
      })
      .join("")}</ul>
    <p class="fine">${esc(I.S("These books use texts from the Read-aloud library and Decodable Mini-Books, with Book Studio pictures. Your progress stays on this device.", "Estos libros usan textos de la Biblioteca de lectura y los Mini libros decodificables, con dibujos de Book Studio. Tu progreso se queda en este dispositivo."))}</p>
    <p><a class="btn" href="${BASE}/book-studio">${esc(I.S("Back to Book Studio", "Volver a Book Studio"))}</a></p>
  </section>`;
  box.querySelector("h1")?.focus();
}

export function openExplore(box, ctx, I, id) {
  const book = exploreBookById(id);
  if (!book) {
    box.removeAttribute("aria-busy");
    box.innerHTML = `<section class="panel"><h1>${esc(I.S("Book not found", "Libro no encontrado"))}</h1><p><a class="btn" href="${BASE}/book-studio/explore">${esc(I.S("See the explorer books", "Ver los libros para explorar"))}</a></p></section>`;
    return;
  }
  const k = langKit(I);
  const saved = loadAll()[book.id] || {};
  const st = {
    page: Math.min(Number(saved.page) || 0, book.pages.length),
    done: new Set(saved.done || []),
    found: {},
    seq: {},
    links: {},
    misses: {},
    pickedCause: null,
    qi: {},
    light: {},
    evidence: {},
  };
  const last = book.pages.length; // index of "After reading"
  box.removeAttribute("aria-busy");

  const say = (msg) => {
    const live = box.querySelector("[data-bkx-say]");
    if (live) {
      live.textContent = "";
      requestAnimationFrame(() => (live.textContent = msg));
    }
  };
  const act = (actorId, motion) => {
    const el = box.querySelector(`.bkx-stage:not(.is-thumb) [data-actor="${actorId}"]`);
    if (!el) return;
    el.classList.remove("is-acting", ...[...el.classList].filter((c) => c.startsWith("bkx-m-")));
    void el.offsetWidth;
    el.classList.add("is-acting", `bkx-m-${motion}`);
  };
  const finish = (actId) => {
    st.done.add(actId);
    saveBook(book.id, { done: [...st.done] });
  };

  const pageInteractions = (page) => page.interactions || [];
  const spotsFor = (page) =>
    pageInteractions(page)
      .filter((it) => ["explore", "setting", "action"].includes(it.kind))
      .flatMap((it) =>
        it.kind === "action"
          ? [{ key: `${it.id}|0`, actor: it.actor, label: k.L(it.label), found: false }]
          : it.spots.map((s, i) => ({
              key: `${it.id}|${i}`,
              actor: s.actor,
              label: `${k.L(book.actors[s.actor].label)}`,
              found: !!st.found[`${it.id}|${i}`],
            })),
      );

  const pagePanel = (page) =>
    pageInteractions(page)
      .map((it) => {
        if (it.kind === "action")
          return `<p class="bkx-tip">${esc(k.L({ en: "Tap in the picture:", es: "Toca en el dibujo:" }))} <button type="button" class="btn small" data-spot="${esc(it.id)}|0">${esc(k.L(it.label))}</button></p>`;
        if (it.kind === "explore") {
          const n = it.spots.filter((_, i) => st.found[`${it.id}|${i}`]).length;
          return `<p class="bkx-tip">${esc(k.L(it.prompt))} <span class="bkx-count">${esc(I.S(`Found ${n} of ${it.spots.length}`, `Encontraste ${n} de ${it.spots.length}`))}</span></p>`;
        }
        if (it.kind === "setting") {
          const words = it.spots
            .filter((_, i) => st.found[`${it.id}|${i}`])
            .map((s) => k.L(s.word));
          return `<div class="bkx-setting"><p class="bkx-tip">${esc(k.L(it.prompt))}</p>
            <p><strong>${esc(I.S("Describing words", "Palabras para describir"))}:</strong> <span data-setting-words>${words.length ? esc(words.join(" · ")) : esc(I.S("tap the picture to collect them", "toca el dibujo para reunirlas"))}</span></p>
            ${it.frame && words.length ? frameBox(it, I.S("Describe the setting", "Describe el ambiente")) : ""}</div>`;
        }
        if (it.kind === "vocab")
          return `<p class="bkx-tip">${esc(k.L({ en: "Tap the highlighted word to see it in the picture.", es: "Toca la palabra marcada para verla en el dibujo." }))}</p>`;
        return "";
      })
      .join("");

  const frameBox = (it, label) => `<div class="bkx-frame" data-frame="${esc(it.id)}">
      <label for="bkx-f-${esc(it.id)}">${esc(label)}: <span class="bkx-frame-text">${esc(k.L(it.frame))}</span></label>
      <textarea id="bkx-f-${esc(it.id)}" rows="2" data-nsr-ignore>${esc(st[`frame:${it.id}`] || "")}</textarea>
      <button type="button" class="btn small" data-check-frame="${esc(it.id)}">${esc(I.S("Check my sentence", "Revisar mi oración"))}</button>
      <p class="bkx-feedback" data-frame-fb="${esc(it.id)}" role="status"></p></div>`;

  // ── After-reading activities ─────────────────────────────────────────
  const orderHTML = (it) => {
    const ids = it.items.map((x) => x.id);
    st.seq[it.id] ||= shuffleIds(ids, (st.misses[`seed:${it.id}`] || 0) + it.id.length * 7 + 3);
    const byId = Object.fromEntries(it.items.map((x) => [x.id, x]));
    const solved = st.done.has(it.id);
    return `<ol class="bkx-order" data-order="${esc(it.id)}">${st.seq[it.id]
      .map((xid, i, arr) => {
        const x = byId[xid];
        const page = book.pages.find((p) => p.id === x.page);
        return `<li draggable="true" data-item="${esc(xid)}"><span class="bkx-order-n" aria-hidden="true">${i + 1}</span>
          ${page ? sceneHTML(book, page, { thumb: true }) : ""}
          <span class="bkx-order-text">${esc(x.text.en)}${k.mode !== "en" ? `<span lang="es" class="bkx-es-inline">${esc(x.text.es)}</span>` : ""}</span>
          <span class="bkx-order-move"><button type="button" class="btn small" data-move="${esc(xid)}" data-delta="-1" ${i === 0 ? "disabled" : ""} aria-label="${esc(I.S(`Move up: ${x.text.en}`, `Subir: ${x.text.es}`))}">▲</button>
          <button type="button" class="btn small" data-move="${esc(xid)}" data-delta="1" ${i === arr.length - 1 ? "disabled" : ""} aria-label="${esc(I.S(`Move down: ${x.text.en}`, `Bajar: ${x.text.es}`))}">▼</button></span></li>`;
      })
      .join("")}</ol>
      <p class="row-actions"><button type="button" class="btn btn-primary" data-check-order="${esc(it.id)}">${esc(I.S("Check the order", "Revisar el orden"))}</button>
      ${solved ? `<button type="button" class="btn" data-reshuffle="${esc(it.id)}">${esc(I.S("Mix them up and try again", "Mezclar y volver a intentar"))}</button>` : ""}</p>`;
  };

  const causeHTML = (it) => {
    const effects = shuffleIds(
      it.pairs.map((p) => p.id),
      it.id.length * 13 + 5,
    );
    const links = st.links[it.id] || {};
    const pairBy = Object.fromEntries(it.pairs.map((p) => [p.id, p]));
    return `<div class="bkx-cause" data-cause="${esc(it.id)}">
      <div><h4>${esc(I.S("Causes", "Causas"))}</h4><ul>${it.pairs
        .map(
          (p) =>
            `<li><button type="button" class="bkx-chip" data-pick-cause="${esc(p.id)}" aria-pressed="${st.pickedCause === `${it.id}|${p.id}`}">${esc(k.L(p.cause))}</button></li>`,
        )
        .join("")}</ul></div>
      <div><h4>${esc(I.S("Effects", "Efectos"))}</h4><ul>${effects
        .map(
          (eid) =>
            `<li><button type="button" class="bkx-chip" data-pick-effect="${esc(eid)}">${esc(k.L(pairBy[eid].effect))}</button></li>`,
        )
        .join("")}</ul></div></div>
      <p class="fine">${esc(I.S("Tap a cause, then tap its effect.", "Toca una causa y luego su efecto."))}</p>
      <ul class="bkx-links">${Object.entries(links)
        .map(
          ([c, e]) =>
            `<li>${esc(k.L(pairBy[c].cause))} <span aria-hidden="true">→</span><span class="sr-only">${esc(I.S("leads to", "lleva a"))}</span> ${esc(k.L(pairBy[e].effect))} <button type="button" class="btn small" data-unlink="${esc(c)}">${esc(I.S("Unlink", "Quitar"))}</button></li>`,
        )
        .join("")}</ul>
      <p class="row-actions"><button type="button" class="btn btn-primary" data-check-links="${esc(it.id)}">${esc(I.S("Check my links", "Revisar mis uniones"))}</button></p>`;
  };

  const motivationHTML = (it) => {
    const picked = st.evidence[it.id];
    const ok = picked && checkEvidence(it, picked);
    return `<p class="bkx-ask">${esc(k.L(it.question))}</p>
      <ul class="bkx-evidence">${book.pages
        .map(
          (p) =>
            `<li><button type="button" class="bkx-chip" data-evidence="${esc(p.id)}" aria-pressed="${picked === p.id}">${esc(p.text.en)}</button></li>`,
        )
        .join("")}</ul>
      ${ok && it.frame ? frameBox(it, I.S("Explain in your own words", "Explica con tus propias palabras")) : ""}`;
  };

  const shadowSVG = (lx) => {
    const s = shadowFor(lx);
    const lampX = 10 + lx * 0.8;
    const tipX = 10 + s.tip * 0.8;
    const cupX = 50;
    return `<svg class="bkx-shadow-svg" viewBox="0 0 100 70" aria-hidden="true" focusable="false">
      <rect x="0" y="52" width="100" height="18" class="bkx-sh-table"/>
      <polygon points="${cupX - 3},52 ${cupX + 3},52 ${Math.max(cupX + 3, tipX)},52.0 ${Math.min(cupX - 3, tipX)},52" class="bkx-sh-shadow"/>
      <ellipse cx="${(cupX + tipX) / 2}" cy="54" rx="${Math.max(3, Math.abs(tipX - cupX) / 2 + 3)}" ry="2.2" class="bkx-sh-shadow"/>
      <line x1="${lampX}" y1="8" x2="${tipX}" y2="52" class="bkx-sh-ray"/>
      <rect x="${cupX - 4}" y="38" width="8" height="14" rx="1.5" class="bkx-sh-cup"/>
      <circle cx="${lampX}" cy="8" r="5" class="bkx-sh-lamp"/>
    </svg>`;
  };
  const sideWord = (side) =>
    ({
      left: I.S("left", "izquierda"),
      right: I.S("right", "derecha"),
      under: I.S("under the cup", "debajo de la taza"),
    })[side];
  const shadowText = (lx) => {
    const s = shadowFor(lx);
    const lampSide =
      lx < 45
        ? I.S("on the left", "a la izquierda")
        : lx > 55
          ? I.S("on the right", "a la derecha")
          : I.S("above the cup", "encima de la taza");
    return s.side === "under"
      ? I.S(
          `The light is ${lampSide}. The shadow is short and under the cup.`,
          `La luz está ${lampSide}. La sombra es corta y queda debajo de la taza.`,
        )
      : I.S(
          `The light is ${lampSide}. The shadow falls to the ${sideWord(s.side)}, ${s.length} units long.`,
          `La luz está ${lampSide}. La sombra cae a la ${sideWord(s.side)} y mide ${s.length} unidades.`,
        );
  };
  const conceptHTML = (it) => {
    const lx = st.light[it.id] ?? 25;
    const qi = st.qi[it.id] || 0;
    const q = it.questions[qi];
    return `<p class="bkx-tip">${esc(k.L(it.prompt))}</p>
      <div class="bkx-shadow" data-shadow="${esc(it.id)}">${shadowSVG(lx)}</div>
      <label class="bkx-slider">${esc(I.S("Light position", "Posición de la luz"))}
        <input type="range" min="0" max="100" step="1" value="${lx}" data-light="${esc(it.id)}" aria-valuetext="${esc(shadowText(lx))}" /></label>
      <p class="bkx-shadow-read" data-shadow-read="${esc(it.id)}">${esc(shadowText(lx))}</p>
      ${
        q
          ? `<fieldset class="bkx-q"><legend>${esc(I.S(`Question ${qi + 1} of ${it.questions.length}`, `Pregunta ${qi + 1} de ${it.questions.length}`))}: ${esc(k.L(q.ask))}</legend>
          ${["left", "right", "under"].map((side) => `<button type="button" class="bkx-chip" data-shadow-answer="${side}">${esc(side === "under" ? I.S("Under the cup", "Debajo de la taza") : I.S(`To the ${side}`, `A la ${sideWord(side)}`))}</button>`).join("")}</fieldset>`
          : it.frame
            ? frameBox(it, I.S("Explain what you found", "Explica lo que descubriste"))
            : ""
      }`;
  };

  const ACT = {
    sequence: orderHTML,
    process: orderHTML,
    cause: causeHTML,
    motivation: motivationHTML,
    concept: conceptHTML,
  };
  const actTitle = {
    sequence: I.S("Story order", "Orden del cuento"),
    process: I.S("Steps in order", "Pasos en orden"),
    cause: I.S("Cause and effect", "Causa y efecto"),
    motivation: I.S("Why does the character act?", "¿Por qué actúa el personaje?"),
    concept: I.S("Try the idea", "Prueba la idea"),
  };
  const activityHTML = (
    it,
  ) => `<section class="bkx-activity${st.done.has(it.id) ? " is-done" : ""}" data-activity="${esc(it.id)}" aria-labelledby="bkx-h-${esc(it.id)}">
      <h3 id="bkx-h-${esc(it.id)}">${esc(actTitle[it.kind])}${st.done.has(it.id) ? ` <span class="bkx-badge">${esc(I.S("Finished", "Terminado"))}</span>` : ""}</h3>
      ${it.prompt && it.kind !== "concept" ? `<p class="bkx-tip">${esc(k.L(it.prompt))}</p>` : ""}
      <div data-act-body>${ACT[it.kind](it)}</div>
      <p class="bkx-feedback" data-act-fb="${esc(it.id)}" role="status" aria-live="polite"></p></section>`;

  const draw = (focusSel) => {
    stopSpeech();
    const onPage = st.page < last;
    const page = book.pages[st.page];
    saveBook(book.id, { page: st.page });
    box.innerHTML = `<article class="bkx-reader" aria-labelledby="bkxTitle">
      <header class="bkx-head"><a class="linklike" href="${BASE}/book-studio/explore">← ${esc(I.S("All explorer books", "Todos los libros"))}</a>
        <h1 id="bkxTitle" tabindex="-1">${esc(book.title.en)}${k.mode !== "en" ? ` <span lang="es" class="bkx-es-inline">${esc(book.title.es)}</span>` : ""}</h1>
        <p class="bkx-band">${esc(k.L(book.grades))} · ${esc(onPage ? I.S(`Page ${st.page + 1} of ${last}`, `Página ${st.page + 1} de ${last}`) : I.S("After reading", "Después de leer"))}</p></header>
      ${
        onPage
          ? `<div class="bkx-page">${sceneHTML(book, page, { spots: spotsFor(page), k })}
          <p class="bkx-say" data-bkx-say aria-live="polite"></p>
          ${textHTML(page, k)}
          <p class="row-actions"><button type="button" class="btn small" data-read>${esc(I.S("Read to me", "Léeme"))}</button></p>
          ${pagePanel(page)}</div>`
          : `<div class="bkx-after"><p class="lead">${esc(I.S("Show what you understood.", "Muestra lo que entendiste."))}</p>${book.activities.map(activityHTML).join("")}</div>`
      }
      <nav class="bkx-nav" aria-label="${esc(I.S("Pages", "Páginas"))}">
        <button type="button" class="btn" data-go="-1" ${st.page === 0 ? "disabled" : ""}>← ${esc(I.S("Back", "Atrás"))}</button>
        <button type="button" class="btn btn-primary" data-go="1" ${st.page === last ? "disabled" : ""}>${esc(st.page === last - 1 ? I.S("After reading", "Después de leer") : I.S("Next page", "Página siguiente"))} →</button>
      </nav></article>`;
    (focusSel ? box.querySelector(focusSel) : null)?.focus();
  };

  const feedback = (actId, msg, tone = "info") => {
    const el = box.querySelector(`[data-act-fb="${actId}"]`);
    if (el) {
      el.textContent = msg;
      el.dataset.tone = tone;
    }
  };
  const missFeedback = (it, lead) => {
    st.misses[it.id] = (st.misses[it.id] || 0) + 1;
    const hint = hintFor(it, st.misses[it.id]);
    feedback(it.id, `${lead}${hint ? ` ${I.S("Hint", "Pista")}: ${k.L(hint)}` : ""}`, "miss");
  };
  const allInteractions = () => [...book.pages.flatMap(pageInteractions), ...book.activities];
  const findIt = (id) => allInteractions().find((x) => x.id === id);
  const redrawKeep = (sel) => draw(sel);

  box.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || !box.contains(b)) return;
    const d = b.dataset;
    if (d.go) {
      st.page = Math.max(0, Math.min(last, st.page + Number(d.go)));
      return draw("#bkxTitle");
    }
    if (d.read != null) {
      const page = book.pages[st.page];
      return speak([page.text.en], { lang: "en-US" }).catch(() => {});
    }
    if (d.vocab) {
      const it = findIt(d.vocab);
      act(it.actor, it.motion);
      return say(k.L(it.say));
    }
    if (d.spot) {
      const [iid, idx] = d.spot.split("|");
      const it = findIt(iid);
      if (it.kind === "action") {
        act(it.actor, it.motion);
        return say(k.L(it.say));
      }
      const spot = it.spots[Number(idx)];
      st.found[d.spot] = true;
      redrawKeep(`[data-spot="${d.spot}"]`);
      act(spot.actor, "glow");
      const n = it.spots.filter((_, i) => st.found[`${iid}|${i}`]).length;
      return say(
        `${k.L(spot.say)} ${n === it.spots.length ? I.S("You found them all.", "Las encontraste todas.") : ""}`.trim(),
      );
    }
    if (d.move) {
      const actId = b.closest("[data-order]").dataset.order;
      st.seq[actId] = moveItem(st.seq[actId], d.move, Number(d.delta));
      redrawKeep(`[data-move="${d.move}"][data-delta="${d.delta}"]:not([disabled])`);
      if (!box.contains(document.activeElement) || document.activeElement === document.body)
        box.querySelector(`[data-move="${d.move}"]:not([disabled])`)?.focus();
      return;
    }
    if (d.checkOrder) {
      const it = findIt(d.checkOrder);
      const r = checkOrder(
        it.items.map((x) => x.id),
        st.seq[it.id],
      );
      if (r.solved) {
        finish(it.id);
        draw(`[data-check-order="${it.id}"]`);
        return feedback(
          it.id,
          I.S("Yes! Every step is in order.", "¡Sí! Todos los pasos están en orden."),
          "ok",
        );
      }
      return missFeedback(
        it,
        I.S(
          `${r.inPlace} of ${r.total} are in the right place. Move some and check again.`,
          `${r.inPlace} de ${r.total} están en su lugar. Mueve algunos y revisa otra vez.`,
        ),
      );
    }
    if (d.reshuffle) {
      st.misses[`seed:${d.reshuffle}`] = (st.misses[`seed:${d.reshuffle}`] || 0) + 11;
      st.misses[d.reshuffle] = 0;
      delete st.seq[d.reshuffle];
      return draw(`[data-order="${d.reshuffle}"] button:not([disabled])`);
    }
    if (d.pickCause) {
      const actId = b.closest("[data-cause]").dataset.cause;
      st.pickedCause = `${actId}|${d.pickCause}`;
      return redrawKeep(`[data-pick-cause="${d.pickCause}"]`);
    }
    if (d.pickEffect) {
      const actId = b.closest("[data-cause]").dataset.cause;
      if (!st.pickedCause?.startsWith(`${actId}|`))
        return feedback(actId, I.S("First tap a cause.", "Primero toca una causa."));
      const cause = st.pickedCause.split("|")[1];
      const links = (st.links[actId] ||= {});
      for (const [c, e2] of Object.entries(links)) if (e2 === d.pickEffect) delete links[c];
      links[cause] = d.pickEffect;
      st.pickedCause = null;
      redrawKeep(`[data-check-links="${actId}"]`);
      return feedback(
        actId,
        I.S(
          "Linked. Pick another cause, or check your links.",
          "Unido. Elige otra causa o revisa tus uniones.",
        ),
      );
    }
    if (d.unlink) {
      const actId = b.closest("[data-activity]").dataset.activity;
      delete st.links[actId]?.[d.unlink];
      return redrawKeep(`[data-check-links="${actId}"]`);
    }
    if (d.checkLinks) {
      const it = findIt(d.checkLinks);
      const r = checkLinks(it.pairs, st.links[it.id]);
      if (r.linked < r.total)
        return feedback(
          it.id,
          I.S(
            `Link every cause first (${r.linked} of ${r.total}).`,
            `Primero une cada causa (${r.linked} de ${r.total}).`,
          ),
        );
      if (r.solved) {
        finish(it.id);
        draw(`[data-check-links="${it.id}"]`);
        return feedback(
          it.id,
          I.S("Yes! Each cause leads to its effect.", "¡Sí! Cada causa lleva a su efecto."),
          "ok",
        );
      }
      return missFeedback(
        it,
        I.S(
          `${r.right} of ${r.total} links are right. Change one and check again.`,
          `${r.right} de ${r.total} uniones están bien. Cambia una y revisa otra vez.`,
        ),
      );
    }
    if (d.evidence) {
      const actId = b.closest("[data-activity]").dataset.activity;
      const it = findIt(actId);
      st.evidence[actId] = d.evidence;
      if (checkEvidence(it, d.evidence)) {
        if (!it.frame) finish(actId);
        draw(it.frame ? `#bkx-f-${actId}` : `[data-evidence="${d.evidence}"]`);
        return feedback(
          actId,
          I.S(
            "Yes. That sentence helps show why. Now explain it in your words.",
            "Sí. Esa oración ayuda a mostrar por qué. Ahora explícalo con tus palabras.",
          ),
          "ok",
        );
      }
      redrawKeep(`[data-evidence="${d.evidence}"]`);
      return missFeedback(
        it,
        I.S(
          "That sentence is in the story, but it does not show why.",
          "Esa oración está en el cuento, pero no muestra por qué.",
        ),
      );
    }
    if (d.shadowAnswer) {
      const actId = b.closest("[data-activity]").dataset.activity;
      const it = findIt(actId);
      const q = it.questions[st.qi[actId] || 0];
      if (checkShadow(q.light, d.shadowAnswer)) {
        st.qi[actId] = (st.qi[actId] || 0) + 1;
        st.misses[actId] = 0;
        draw(
          st.qi[actId] < it.questions.length
            ? `[data-activity="${actId}"] [data-shadow-answer]`
            : `#bkx-f-${actId}`,
        );
        return feedback(
          actId,
          I.S("Right. Try the next one.", "Correcto. Prueba la siguiente."),
          "ok",
        );
      }
      return missFeedback(it, I.S("Not that side.", "No es ese lado."));
    }
    if (d.checkFrame) {
      const it = findIt(d.checkFrame);
      const text = box.querySelector(`#bkx-f-${it.id}`)?.value || "";
      st[`frame:${it.id}`] = text;
      const r = checkFrame(text, {
        min: it.kind === "setting" ? 6 : 8,
        reason: it.kind !== "setting",
        textWords: it.textWords || [],
      });
      const msg = {
        empty: I.S(
          "Write your sentence first. Use the frame to start.",
          "Primero escribe tu oración. Usa el marco para empezar.",
        ),
        short: I.S("Add more. Say what happened and why.", "Agrega más. Di qué pasó y por qué."),
        "no-reason": I.S(
          "Add a reason with because or so.",
          "Agrega una razón con porque o así que.",
        ),
        "no-text-word": I.S(
          "Use a word from the text to show your evidence.",
          "Usa una palabra del texto para mostrar tu evidencia.",
        ),
        ok: I.S(
          "Your sentence gives a reason and uses the text. Read it aloud to a partner.",
          "Tu oración da una razón y usa el texto. Léela en voz alta a un compañero.",
        ),
      }[r.code];
      const fb = box.querySelector(`[data-frame-fb="${it.id}"]`);
      if (fb) fb.textContent = msg;
      if (r.code === "ok" && KINDS_AFTER.has(it.kind)) {
        finish(it.id);
        feedback(it.id, I.S("Finished.", "Terminado."), "ok");
      }
    }
  });
  box.addEventListener("input", (e) => {
    const f = e.target.closest("[data-frame] textarea");
    if (f) st[`frame:${f.closest("[data-frame]").dataset.frame}`] = f.value;
    const r = e.target.closest("[data-light]");
    if (!r) return;
    const id = r.dataset.light;
    st.light[id] = Number(r.value);
    box.querySelector(`[data-shadow="${id}"]`).innerHTML = shadowSVG(st.light[id]);
    const txt = shadowText(st.light[id]);
    box.querySelector(`[data-shadow-read="${id}"]`).textContent = txt;
    r.setAttribute("aria-valuetext", txt);
  });
  // Drag to reorder (mouse); the ▲ ▼ buttons are the keyboard and touch path.
  let dragId = null;
  box.addEventListener("dragstart", (e) => {
    const li = e.target.closest?.("[data-item]");
    if (!li) return;
    dragId = li.dataset.item;
    e.dataTransfer?.setData("text/plain", dragId);
  });
  box.addEventListener("dragover", (e) => {
    if (dragId && e.target.closest?.("[data-item]")) e.preventDefault();
  });
  box.addEventListener("drop", (e) => {
    const li = e.target.closest?.("[data-item]");
    const ol = li?.closest("[data-order]");
    if (!li || !ol || !dragId) return;
    e.preventDefault();
    const actId = ol.dataset.order;
    const order = st.seq[actId].filter((x) => x !== dragId);
    order.splice(
      order.indexOf(li.dataset.item) +
        (st.seq[actId].indexOf(dragId) < st.seq[actId].indexOf(li.dataset.item) ? 1 : 0),
      0,
      dragId,
    );
    st.seq[actId] = order;
    dragId = null;
    draw();
  });
  draw("#bkxTitle");
  return () => stopSpeech();
}

const KINDS_AFTER = new Set(["motivation", "concept"]);
