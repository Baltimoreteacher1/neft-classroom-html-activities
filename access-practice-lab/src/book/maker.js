// Book Maker (/book-studio/make[/<id>]): the student's own book studio, one step at a time.
//   1. Pick an idea (written for the student's grade group: maker-ideas.js)
//   2. Make the cover: title, the author's name, the main character and what they are called, the place
//   3. One page at a time, on a big stage: write (read-aloud prompt, starters, word bank with the hero's name, author's
//      tip, word meter, Say it, Listen with each word lit as it is read, Record my voice with a live Rive microphone),
//      direct the picture (place, characters, thing, mood; drag to place, resize, flip), and make the characters talk
//      and feel (maker-scene.js). Students can add pages of their own.
//   4. The author's pages: who the book is for and About the Author, in the student's own words
//   5. Celebrate (the Rive book bounces, the coach cheers), then read, keep designing or make another
// Every change is saved as an ordinary Book Studio book (maker-layout.js). Rive (maker-stage.js and the lp-coach)
// draws state the maker computed; every canvas has an SVG/HTML fallback that says the same thing.
import { announce, BASE } from "../util.js";
import * as db from "./db.js";
import { bkIcon } from "./icons.js";
import {
  EXTRA_PAGE,
  GROUPS,
  PICKER,
  groupForBand,
  ideaById,
  ideasFor,
} from "./maker-ideas.js";
import {
  bookFromMaker,
  coverPageFor,
  isSideLayout,
  pictureItems,
  storyPage,
  wordCount,
} from "./maker-layout.js";
import {
  applyItemControl,
  applyPick,
  syncPictureTiles,
  bindStageDrag,
  itemsBarHTML,
  pictureTabHTML,
  surpriseScene,
  talkTabHTML,
} from "./maker-scene.js";
import { bookHostHTML, mountBook } from "./maker-stage.js";
import { createVoice, insertInto } from "./maker-voice.js";
import { authorHTML, coverHTML, doneHTML, ideaHTML, pageDotsHTML } from "./maker-views.js";
import { graduate, readMaker, writeMaker } from "./maker-store.js";
import { newId, pick } from "./model.js";
import { clusterForBand } from "./programs.js";
import { artInfo, artSrc, esc, pageHTML } from "./render.js";

const STYLE_ID = "book-maker-css";
function ensureStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const link = document.createElement("link");
  link.id = STYLE_ID;
  link.rel = "stylesheet";
  link.href = `${BASE}/book-maker.css`;
  document.head.append(link);
}

const PREVIEW_BOOK = { format: "landscape", dir: "ltr" };
const MAX_PAGES = 12;

/** Mounts the maker. Returns a destroy function. */
export async function mountMaker(box, ctx, I, { bookId = "", go }) {
  ensureStyles();
  const lang = I.mode === "es" ? "es" : "en";
  const L = (pair) => pick(pair, lang);
  const group = groupForBand(ctx.band);
  const G = GROUPS[group];
  let S = null;
  let base = null;
  let saveTimer = 0;
  let previewTimer = 0;
  let coach = null;
  let book = null;
  let alive = true;
  let picked = "";
  let lastPage = -1;
  let unbindDrag = null;
  let tab = group === "little" ? "picture" : "write";

  if (bookId) {
    S = readMaker(bookId);
    base = await db.getBook(bookId);
    if (!base) {
      box.removeAttribute("aria-busy");
      box.innerHTML = `<section class="panel empty-state"><h1>${esc(I.S("We could not find that book on this device", "No encontramos ese libro en este dispositivo"))}</h1><p><a class="btn btn-primary" href="${BASE}/book-studio">${esc(I.S("Go to my books", "Ir a mis libros"))}</a></p></section>`;
      return () => {};
    }
    // The full editor opened this book (book-studio.js openEditor graduates it): the maker must not overwrite that work.
    if (!S || S.graduated) {
      go(`/edit/${bookId}`);
      return () => {};
    }
  } else {
    S = {
      v: 2,
      group,
      band: ctx.band,
      step: "idea",
      ideaId: "",
      title: "",
      author: "",
      hero: "",
      cover: null,
      coverId: newId("p"),
      pages: [],
      at: 0,
    };
  }
  const idea = () =>
    ideaById(S.band || ctx.band, S.ideaId) || ideasFor(ctx.band).find((i) => i.id === S.ideaId);
  /** The plan for page i: the idea's page, or the "your idea" page for pages the student added. */
  const specFor = (i) => {
    if (S.pages[i]?.custom) return EXTRA_PAGE[group];
    const n = S.pages.slice(0, i).filter((p) => !p.custom).length;
    return idea().pages[Math.min(n, idea().pages.length - 1)];
  };
  const pageIndex = () => Number(/^page:(\d+)$/.exec(S.step || "")?.[1] ?? -1);
  const doneCount = () => S.pages.filter((p) => wordCount(p.text) > 0 || p.narration).length;
  const heroWord = () => String(S.hero || "").trim();
  /** The student's own name for their main character (the one on the cover). */
  const nameOf = (key) => (heroWord() && key === S.cover?.who?.[0] ? heroWord() : "");

  // ── saving ──
  async function saveNow() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    if (!S.bookId) return;
    const out = bookFromMaker(S, base, lang);
    if (S.finished && out.status === "draft") out.status = "completed";
    try {
      base = await db.saveBook(out);
      S.rev = base.rev;
      writeMaker(S);
      setSaved(true);
    } catch (error) {
      console.error("[book-maker] save", error);
      setSaved(false);
    }
  }
  const saveSoon = () => {
    setSaved(null);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 500);
  };
  function setSaved(ok) {
    const n = box.querySelector("[data-mk-saved]");
    if (!n) return;
    n.textContent =
      ok === null
        ? I.S("Saving…", "Guardando…")
        : ok
          ? I.S("Saved", "Guardado")
          : I.S(
              "Not saved: storage is full or blocked",
              "No se guardó: el almacenamiento está lleno o bloqueado",
            );
    n.classList.toggle("is-bad", ok === false);
  }

  // ── Rive: coach and book ──
  function mountCoachInto(host, mood, msg) {
    coach?.dispose();
    coach = null;
    if (!host) return;
    host.innerHTML = `<p class="lp-coach-msg">${esc(msg)}</p>`;
    import("/lp/assets/coach-stage.js")
      .then(({ mountCoach }) => {
        if (!alive || !host.isConnected) return;
        coach = mountCoach(host, {
          domain: "writing",
          mood,
          progress: progress(),
          title: I.S("Book coach", "Guía del libro"),
        });
        coach.setMessage(msg);
      })
      .catch(() => {});
  }
  const cheer = (mood, msg) => {
    coach?.setMood(mood);
    if (msg) coach?.setMessage(msg);
  };
  const progress = () =>
    S.pages.length ? Math.round(10 + (90 * doneCount()) / S.pages.length) : 8;
  const bookValues = (i) => ({
    pagesTotal: Math.min(6, Math.max(4, S.pages.length)),
    pagesDone: Math.min(6, doneCount()),
    current: Math.min(5, Math.max(0, i)),
    ink: i >= 0 ? Math.min(1, wordCount(S.pages[i]?.text) / G.goodWords) : 1,
  });
  function mountBookInto(host, i) {
    book?.dispose();
    book = mountBook(host, bookValues(i));
  }

  const voice = createVoice({
    box,
    I,
    lang,
    coach: () => coach,
    cheer: (mood, msg) => cheer(mood, msg),
    page: (i) => S.pages[i],
    bookId: () => S.bookId,
    saveNow: () => saveNow(),
    onVoiceSaved: (i) => meter(i),
    current: () => pageIndex(),
    alive: () => alive,
  });

  // ── shared bits ──
  const speakBtn = (text, label) =>
    `<button type="button" class="mk-say" data-mk-say="${esc(text)}" aria-label="${esc(label || I.S("Listen", "Escuchar"))}" title="${esc(I.S("Listen", "Escuchar"))}">${bkIcon("speaker")}</button>`;
  const artTile = (key, on, kind) => {
    const info = artInfo(key);
    return `<button type="button" class="mk-tile is-${kind}" data-mk-art="${kind}" data-key="${esc(key)}" aria-pressed="${on}"><img src="${artSrc(key)}" alt="" loading="lazy" draggable="false" /><span>${esc(info ? L(info) : key)}</span></button>`;
  };
  const bandLabel = () =>
    group === "little"
      ? I.S("Grades K–2", "Grados K–2")
      : group === "middle"
        ? I.S("Grades 3–5", "Grados 3–5")
        : I.S("Grades 6–8", "Grados 6–8");
  function shell(inner) {
    unbindDrag?.();
    unbindDrag = null;
    box.removeAttribute("aria-busy");
    box.innerHTML = `<section class="mk is-${group}" data-mk>${inner}</section>`;
    box.querySelector("h1")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  // ── step 1: pick an idea ──
  function renderIdea() {
    shell(ideaHTML({ I, L, lang, group, band: ctx.band, speakBtn, bandLabel: bandLabel() }));
    mountCoachInto(
      box.querySelector("[data-mk-coach]"),
      "ready",
      group === "little"
        ? I.S("Hi, author! Pick a book to make.", "¡Hola, autor! Elige un libro.")
        : I.S(
            "Every great book starts with one idea. Yours?",
            "Todo gran libro empieza con una idea. ¿La tuya?",
          ),
    );
  }

  // ── step 2: the cover and the cast ──
  function renderName() {
    const it = idea();
    if (!S.cover) S.cover = { ...it.cover, who: [...it.cover.who] };
    if (!S.title) S.title = L(it.titles[0]);
    if (S.bookId) {
      S.step = "name";
      writeMaker(S);
    }
    const cover = () =>
      pageHTML(PREVIEW_BOOK, coverPageFor(S, lang), {
        mode: "read",
        lang,
        label: I.S("Your cover", "Tu portada"),
      });
    shell(coverHTML(S, { I, L, it, cover, speakBtn, artTile, group }));
    mountCoachInto(
      box.querySelector("[data-mk-coach]"),
      "hint",
      I.S(
        "Your cover, your choice. Make readers curious!",
        "Tu portada, tu decisión. ¡Despierta la curiosidad!",
      ),
    );
    const refresh = () => {
      box.querySelector("[data-mk-preview]").innerHTML = cover();
      saveSoon();
    };
    const bind = (sel, key) =>
      box.querySelector(sel).addEventListener("input", (e) => {
        S[key] = e.target.value;
        refresh();
      });
    bind("[data-mk-title]", "title");
    bind("[data-mk-author]", "author");
    bind("[data-mk-hero]", "hero");
    box._mkRefreshCover = refresh;
  }

  // ── step 3: one page on the stage ──
  function renderPage(i) {
    const spec = specFor(i);
    const p = S.pages[i];
    const n = S.pages.length;
    const ask = L(spec.ask);
    const starters = spec.starters.map(L);
    const words = [...(heroWord() ? [heroWord()] : []), ...spec.words.map(L)];
    const flipFrom = lastPage;
    lastPage = i;
    picked = "";
    const tabs = [
      ["write", I.S("Write", "Escribir")],
      ["picture", I.S("Picture", "Imagen")],
      ["talk", I.S("Talk & feel", "Hablar y sentir")],
    ];
    shell(`<header class="mk-top is-page"><div class="mk-coach" data-mk-coach></div><div class="mk-top-text"><p class="mk-kicker">${esc(S.title || L(idea().title))}${S.author ? ` · ${esc(I.S("by", "por"))} ${esc(S.author)}` : ""}</p><h1 tabindex="-1">${esc(I.S(`Page ${i + 1} of ${n}`, `Página ${i + 1} de ${n}`))}</h1><p class="mk-saved" data-mk-saved role="status">${esc(I.S("Saved", "Guardado"))}</p></div>${bookHostHTML()}</header>
      ${dotsHTML(i)}
      <div class="mk-work is-page">
        <div class="mk-stage${flipFrom >= 0 && flipFrom !== i ? (flipFrom < i ? " is-turn-next" : " is-turn-back") : ""}">
          <div class="mk-preview" data-mk-preview>${previewHTML(i)}</div>
          <div class="mk-stage-tools">
            <button type="button" class="btn small" data-mk-listen>${bkIcon("speaker")} ${esc(I.S("Listen to my page", "Escuchar mi página"))}</button>
            <span data-mk-voice></span>
            <button type="button" class="btn small" data-mk-surprise>${bkIcon("wand")} ${esc(I.S("Surprise me", "Sorpréndeme"))}</button>
          </div>
          <div class="mk-items-wrap" data-mk-items>${itemsBarHTML(p, group, picked, I, L, nameOf)}</div>
        </div>
        <div class="mk-panel">
          <div class="mk-tabs is-main" role="tablist" aria-label="${esc(I.S("Work on this page", "Trabaja en esta página"))}">${tabs.map(([id, label]) => `<button type="button" role="tab" class="mk-tab" id="mkTab-${id}" data-mk-tab="${id}" aria-selected="${tab === id}" aria-controls="mkPanel-${id}">${esc(label)}</button>`).join("")}</div>
          <section class="mk-box mk-write" role="tabpanel" id="mkPanel-write" aria-labelledby="mkTab-write"${tab === "write" ? "" : " hidden"}>
            <h2 class="mk-ask">${esc(ask)} ${speakBtn(ask)}</h2>
            <p class="mk-goal">${esc(L(G.goal))}</p>
            <label class="sr-only" for="mkText">${esc(I.S("Your words for this page", "Tus palabras para esta página"))}</label><textarea id="mkText" data-mk-text rows="${group === "upper" ? 7 : group === "middle" ? 5 : 3}" maxlength="1200" spellcheck="true" data-nsr-ignore placeholder="${esc(starters[0] ? `${starters[0]}…` : "")}">${esc(p.text)}</textarea>
            <div class="mk-meter" data-mk-meter></div>
            <div class="mk-tools"><button type="button" class="btn small" data-mk-dictate>${bkIcon("mic")} <span>${esc(I.S("Say it", "Dilo"))}</span></button></div>
            ${starters.length ? `<details class="mk-help"${G.starterOpen ? " open" : ""}><summary>${esc(I.S("Sentence starters", "Inicios de oración"))}</summary><div class="mk-chips">${starters.map((s) => `<button type="button" class="mk-chip is-starter" data-mk-insert="${esc(s)}">${esc(s.trim())}…</button>`).join("")}</div></details>` : ""}
            ${words.length ? `<div class="mk-words"><p class="mk-chips-label">${esc(I.S("Word bank: tap a word to add it", "Banco de palabras: toca una palabra para agregarla"))}</p><div class="mk-chips">${words.map((w, k) => `<button type="button" class="mk-chip is-word${k === 0 && heroWord() ? " is-hero" : ""}" data-mk-insert="${esc(w)}">${esc(w)}</button>`).join("")}</div></div>` : ""}
            ${spec.tip ? `<p class="mk-tip">${bkIcon("lightbulb")} <span><strong>${esc(I.S("Author's move:", "Truco de autor:"))}</strong> ${esc(L(spec.tip))}</span></p>` : ""}
          </section>
          <section class="mk-box mk-pics" role="tabpanel" id="mkPanel-picture" aria-labelledby="mkTab-picture"${tab === "picture" ? "" : " hidden"}><h2 class="sr-only">${esc(I.S("Picture", "Imagen"))}</h2>${pictureTabHTML(p, I, L)}</section>
          <section class="mk-box mk-talk" role="tabpanel" id="mkPanel-talk" aria-labelledby="mkTab-talk"${tab === "talk" ? "" : " hidden"} data-mk-talk>${talkTabHTML(p, I, L, group, nameOf)}</section>
        </div>
      </div>
      <nav class="mk-nav"><button type="button" class="btn" data-mk-go="${i === 0 ? "name" : `page:${i - 1}`}">← ${esc(i === 0 ? I.S("Cover", "Portada") : I.S("Back", "Atrás"))}</button>${p.custom ? `<button type="button" class="btn ghost" data-mk-remove-page>${esc(I.S("Remove this page", "Quitar esta página"))}</button>` : ""}<button type="button" class="btn btn-primary btn-big" data-mk-go="${i === n - 1 ? "author" : `page:${i + 1}`}">${esc(i === n - 1 ? I.S("Finish with the author's pages", "Terminar con las páginas del autor") : I.S("Turn the page", "Pasar la página"))} →</button></nav>`);
    S.step = `page:${i}`;
    writeMaker(S);
    const hero = heroWord();
    mountCoachInto(
      box.querySelector("[data-mk-coach]"),
      "ready",
      hero && i > 0 ? I.S(`What happens with ${hero} now?`, `¿Qué pasa ahora con ${hero}?`) : ask,
    );
    mountBookInto(box.querySelector("[data-mk-book]"), i);
    if (flipFrom >= 0 && flipFrom !== i) book?.fire("flip");
    meter(i);
    voice.voiceControls(i);
    bindStage(i);
    const ta = box.querySelector("[data-mk-text]");
    ta.addEventListener("input", () => {
      p.text = ta.value;
      meter(i);
      schedulePreview(i);
      saveSoon();
    });
    box.querySelector("[data-mk-say-text]")?.addEventListener("input", onSayInput);
    if (!voice.dictationSupported()) box.querySelector("[data-mk-dictate]").hidden = true;
  }

  function onSayInput(e) {
    const i = pageIndex();
    if (i < 0) return;
    const p = S.pages[i];
    p.say = { kind: p.say?.kind || "speech", text: e.target.value };
    schedulePreview(i);
    saveSoon();
  }

  const dotsHTML = (cur) => pageDotsHTML(S, cur, I, MAX_PAGES);

  const previewHTML = (i) =>
    pageHTML(PREVIEW_BOOK, storyPage(S.pages[i], group, lang), {
      mode: "read",
      lang,
      label: I.S(
        `Page ${i + 1}: drag the characters to move them`,
        `Página ${i + 1}: arrastra los personajes para moverlos`,
      ),
    });
  function refreshStage(i, { items = true, talk = false, popSlot = "" } = {}) {
    const host = box.querySelector("[data-mk-preview]");
    if (host) host.innerHTML = previewHTML(i);
    markPicked(i, popSlot);
    if (items) {
      const bar = box.querySelector("[data-mk-items]");
      if (bar) bar.innerHTML = itemsBarHTML(S.pages[i], group, picked, I, L, nameOf);
    }
    if (talk) {
      const t = box.querySelector("[data-mk-talk]");
      if (t) {
        t.innerHTML = talkTabHTML(S.pages[i], I, L, group, nameOf);
        t.querySelector("[data-mk-say-text]")?.addEventListener("input", onSayInput);
      }
    }
  }
  function schedulePreview(i) {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => refreshStage(i, { items: false }), 120);
  }
  const slotsOf = (i) =>
    pictureItems(S.pages[i], group, isSideLayout(S.pages[i], group)).map((it) => it.slot);
  function markPicked(i, popSlot) {
    const arts = [...box.querySelectorAll("[data-mk-preview] .bk-cam > .bk-el.bk-t-art")];
    const slots = slotsOf(i);
    arts.forEach((el, k) => {
      el.classList.toggle("is-picked", slots[k] === picked);
      if (popSlot && slots[k] === popSlot) el.classList.add("is-new");
    });
  }
  function bindStage(i) {
    unbindDrag?.();
    const stage = box.querySelector("[data-mk-preview]");
    if (!stage) return;
    unbindDrag = bindStageDrag(stage, {
      slots: () => slotsOf(i),
      onDrop: (slot, x, y) => {
        const p = S.pages[i];
        p.pos ||= {};
        p.pos[slot] = { ...(p.pos[slot] || {}), x, y };
        picked = slot;
        refreshStage(i);
        saveSoon();
      },
      onTap: (slot) => {
        picked = picked === slot ? "" : slot;
        refreshStage(i);
      },
    });
  }

  function meter(i) {
    const host = box.querySelector("[data-mk-meter]");
    if (!host) return;
    const n = wordCount(S.pages[i].text);
    const pct = Math.min(100, Math.round((n / G.goodWords) * 100));
    const msg =
      n === 0
        ? I.S("Your words go here.", "Aquí van tus palabras.")
        : n < G.minWords
          ? I.S("Good start! Keep going.", "¡Buen comienzo! Sigue.")
          : n < G.goodWords
            ? I.S("Nice! Can you add one more detail?", "¡Bien! ¿Puedes agregar un detalle más?")
            : I.S("Wow, a strong page!", "¡Guau, una página muy completa!");
    host.innerHTML = `<span class="mk-meter-bar" aria-hidden="true"><span style="width:${pct}%"></span></span><span class="mk-meter-text">${esc(I.S(`${n} words`, `${n} palabras`))} · ${esc(msg)}</span>`;
    host.classList.toggle("is-good", n >= G.minWords);
    if (n >= G.goodWords && !host.dataset.cheered) {
      host.dataset.cheered = "1";
      cheer("right", msg);
    }
    coach?.setProgress(progress());
    const v = bookValues(i);
    book?.set("ink", v.ink);
    book?.set("pagesDone", v.pagesDone);
    const dot = box.querySelector(`.mk-dots [data-mk-go="page:${i}"]`);
    dot?.classList.toggle("is-done", n > 0 || !!S.pages[i].narration);
  }

  // ── step 4: the author's pages ──
  function renderAuthor() {
    S.step = "author";
    if (!S.dedId) S.dedId = newId("p");
    if (!S.aboutId) S.aboutId = newId("p");
    if (!S.authorPic) S.authorPic = S.cover?.who?.[0] || PICKER.who[0];
    writeMaker(S);
    shell(authorHTML(S, { I, L, group, speakBtn, artTile }));
    mountCoachInto(
      box.querySelector("[data-mk-coach]"),
      "hint",
      I.S("Real authors do this too!", "¡Los autores de verdad también hacen esto!"),
    );
    mountBookInto(box.querySelector("[data-mk-book]"), S.pages.length - 1);
    const bind = (sel, key) =>
      box.querySelector(sel).addEventListener("input", (e) => {
        S[key] = e.target.value;
        saveSoon();
      });
    bind("[data-mk-ded]", "dedication");
    bind("[data-mk-about]", "about");
    if (!voice.dictationSupported()) box.querySelector("[data-mk-dictate-about]").hidden = true;
  }

  // ── step 5: done ──
  function renderDone() {
    S.finished = true;
    S.step = "done";
    saveNow();
    const words = S.pages.reduce((a, p) => a + wordCount(p.text), 0);
    const empty = S.pages.length - doneCount();
    const total = S.pages.length + 1 + (S.dedication?.trim() ? 1 : 0) + (S.about?.trim() ? 1 : 0);
    shell(doneHTML(S, { I, lang, words, empty, total }));
    mountCoachInto(
      box.querySelector("[data-mk-coach]"),
      "celebrate",
      I.S("Amazing work, author!", "¡Trabajo increíble, autor!"),
    );
    mountBookInto(box.querySelector("[data-mk-book]"), Math.max(0, S.pages.length - 1));
    book?.set("pagesDone", Math.min(6, doneCount()));
    book?.fire("finish");
    setTimeout(() => coach?.setProgress(100), 400);
  }

  // ── navigation ──
  async function goStep(step) {
    await voice.stopAll();
    if (step === "idea") {
      S.step = "idea";
      return renderIdea();
    }
    if (step === "name") return renderName();
    if (step === "author") return renderAuthor();
    if (step === "design") {
      S.graduated = true;
      await saveNow();
      graduate(S.bookId);
      return go(`/edit/${S.bookId}`);
    }
    if (step === "start") {
      if (!S.title.trim()) S.title = L(idea().titles[0]);
      if (!S.bookId) return createBook();
      await saveNow();
      return renderPage(0);
    }
    if (step === "done") return renderDone();
    const m = /^page:(\d+)$/.exec(step);
    if (m) return renderPage(Math.min(S.pages.length - 1, Number(m[1])));
  }

  const newPage = (spec, custom = false) => ({
    id: newId("p"),
    bg: spec.scene.bg,
    who: [...spec.scene.who],
    thing: spec.scene.thing,
    text: "",
    narration: "",
    pos: {},
    feel: {},
    mood: "",
    say: null,
    ...(custom ? { custom: true } : {}),
  });
  async function createBook() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    const it = idea();
    S.pages = it.pages.map((spec) => {
      const p = newPage(spec);
      // The main character the student chose for the cover leads the story pages that start with the idea's hero.
      if (S.cover?.who?.[0] && p.who[0] === it.cover.who[0]) p.who[0] = S.cover.who[0];
      return p;
    });
    S.at = Date.now();
    const out = bookFromMaker(S, null, lang);
    out.gradeCluster = clusterForBand(ctx.band);
    out.purpose = it.id;
    base = await db.saveBook(out);
    await db.saveVersion(base, I.S("New book", "Libro nuevo")).catch(() => {});
    S.bookId = base.id;
    S.rev = base.rev;
    S.step = "page:0";
    writeMaker(S);
    db.setLast(base.id);
    go(`/make/${base.id}`);
  }

  // ── events ──
  const onClick = async (e) => {
    const t = e.target;
    const say = t.closest("[data-mk-say]");
    if (say) return voice.sayAloud(say.dataset.mkSay);
    const ideaBtn = t.closest("[data-mk-idea]");
    if (ideaBtn) {
      S.ideaId = ideaBtn.dataset.mkIdea;
      S.cover = null;
      S.title = "";
      return renderName();
    }
    const stepBtn = t.closest("[data-mk-go]");
    if (stepBtn) return goStep(stepBtn.dataset.mkGo);
    const tp = t.closest("[data-mk-titlepick]");
    if (tp) {
      S.title = tp.dataset.mkTitlepick;
      box.querySelector("[data-mk-title]").value = S.title;
      return box._mkRefreshCover?.();
    }
    const dp = t.closest("[data-mk-dedpick]");
    if (dp) {
      S.dedication = dp.dataset.mkDedpick;
      box.querySelector("[data-mk-ded]").value = S.dedication;
      return saveSoon();
    }
    const ai = t.closest("[data-mk-about-insert]");
    if (ai) return insertInto(box.querySelector("[data-mk-about]"), ai.dataset.mkAboutInsert, true);
    const da = t.closest("[data-mk-dictate-about]");
    if (da) return voice.toggleDictation(da, box.querySelector("[data-mk-about]"));
    const mainTab = t.closest("[data-mk-tab]");
    if (mainTab) {
      tab = mainTab.dataset.mkTab;
      for (const b of box.querySelectorAll("[data-mk-tab]"))
        b.setAttribute("aria-selected", String(b === mainTab));
      for (const id of ["write", "picture", "talk"])
        box.querySelector(`#mkPanel-${id}`).hidden = id !== tab;
      return;
    }
    const sub = t.closest("[data-mk-sub]");
    if (sub) {
      for (const b of box.querySelectorAll("[data-mk-sub]"))
        b.setAttribute("aria-pressed", String(b === sub));
      for (const pane of box.querySelectorAll("[data-mk-pane]"))
        pane.hidden = pane.dataset.mkPane !== sub.dataset.mkSub;
      return;
    }
    const art = t.closest("[data-mk-art]");
    if (art) return pickArt(art);
    const ins = t.closest("[data-mk-insert]");
    if (ins)
      return insertInto(
        box.querySelector("[data-mk-text]"),
        ins.dataset.mkInsert,
        ins.classList.contains("is-starter"),
      );
    const i = pageIndex();
    if (i < 0) return;
    const p = S.pages[i];
    if (t.closest("[data-mk-listen]")) return voice.listenToPage(i);
    if (t.closest("[data-mk-surprise]")) {
      surpriseScene(p);
      picked = "";
      refreshStage(i, { talk: true, popSlot: "who0" });
      syncPictureTiles(box, p);
      book?.fire("added");
      cheer(
        "right",
        I.S(
          "Ta-da! Keep it, change it, or try again.",
          "¡Tarán! Quédate con esto, cámbialo o prueba otra vez.",
        ),
      );
      return saveSoon();
    }
    if (t.closest("[data-mk-add-page]")) {
      if (S.pages.length >= MAX_PAGES) return;
      const np = newPage(EXTRA_PAGE[group], true);
      np.bg = p.bg;
      np.who = [...p.who];
      S.pages.splice(i + 1, 0, np);
      await saveNow();
      announce(I.S("New page added. It is all yours.", "Página nueva agregada. Es toda tuya."));
      return renderPage(i + 1);
    }
    if (t.closest("[data-mk-remove-page]")) {
      S.pages.splice(i, 1);
      await saveNow();
      return renderPage(Math.max(0, i - 1));
    }
    const pk = t.closest("[data-mk-pick]");
    if (pk) {
      picked = picked === pk.dataset.mkPick ? "" : pk.dataset.mkPick;
      refreshStage(i);
      return box.querySelector(`[data-mk-pick="${picked}"]`)?.focus();
    }
    const ctl = t.closest("[data-mk-item]");
    if (ctl && picked) {
      const act = ctl.dataset.mkItem;
      if (applyItemControl(p, group, picked, act)) {
        if (act === "remove") picked = "";
        refreshStage(i, { talk: act === "remove" });
        if (act === "remove") syncPictureTiles(box, p);
        saveSoon();
        box
          .querySelector(
            act === "remove"
              ? "[data-mk-items] .mk-item, [data-mk-items] .mk-hint"
              : `[data-mk-item="${act}"]`,
          )
          ?.focus();
      }
      return;
    }
    const mood = t.closest("[data-mk-mood]");
    if (mood) {
      p.mood = mood.dataset.mkMood;
      for (const b of box.querySelectorAll("[data-mk-mood]"))
        b.setAttribute("aria-pressed", String(b === mood));
      refreshStage(i);
      if (p.mood) book?.fire("added");
      return saveSoon();
    }
    const feel = t.closest("[data-mk-feel]");
    if (feel) {
      p.feel ||= {};
      if (feel.dataset.mkFeel) p.feel[feel.dataset.slot] = feel.dataset.mkFeel;
      else delete p.feel[feel.dataset.slot];
      for (const b of box.querySelectorAll(`[data-mk-feel][data-slot="${feel.dataset.slot}"]`))
        b.setAttribute("aria-pressed", String(b === feel));
      refreshStage(i, { popSlot: feel.dataset.slot });
      book?.fire("added");
      return saveSoon();
    }
    const sk = t.closest("[data-mk-saykind]");
    if (sk) {
      p.say = { text: p.say?.text || "", kind: sk.dataset.mkSaykind };
      for (const b of box.querySelectorAll("[data-mk-saykind]"))
        b.setAttribute("aria-pressed", String(b === sk));
      refreshStage(i);
      return saveSoon();
    }
    const recBtn = t.closest("[data-mk-rec]");
    if (recBtn) return voice.onRecButton(recBtn.dataset.mkRec, i);
    const dict = t.closest("[data-mk-dictate]");
    if (dict) return voice.toggleDictation(dict, box.querySelector("[data-mk-text]"));
  };

  function pickArt(btn) {
    const kind = btn.dataset.mkArt;
    const key = btn.dataset.key;
    const info = artInfo(key);
    if (kind === "cover-who" || kind === "cover-bg" || kind === "author-pic") {
      if (kind === "cover-who") {
        S.cover.who = [key];
        const hero = box.querySelector("[data-mk-hero]");
        if (hero) hero.placeholder = info ? L(info) : "";
      } else if (kind === "cover-bg") S.cover.bg = key;
      else S.authorPic = key;
      for (const b of box.querySelectorAll(`[data-mk-art="${kind}"]`))
        b.setAttribute("aria-pressed", String(b === btn));
      if (kind === "author-pic") {
        book?.fire("added");
        return saveSoon();
      }
      return box._mkRefreshCover?.();
    }
    const i = pageIndex();
    if (i < 0) return;
    const p = S.pages[i];
    const pop = applyPick(p, group, kind, key);
    syncPictureTiles(box, p);
    refreshStage(i, { talk: kind === "who", popSlot: pop });
    if (key) {
      book?.fire("added");
      if (info)
        cheer(
          "right",
          group === "little"
            ? L(info)
            : I.S(
                `${nameOf(key) || L(info)}: nice choice! Drag it where you want it.`,
                `${nameOf(key) || L(info)}: ¡buena elección! Arrástralo adonde quieras.`,
              ),
        );
      if (info && group === "little") voice.sayAloud(L(info));
    }
    saveSoon();
  }

  box.addEventListener("click", onClick);

  // ── first screen ──
  if (!bookId) renderIdea();
  else if (S.step === "done") renderDone();
  else if (S.step === "author") renderAuthor();
  else if (S.step === "name") renderName();
  else goStep(/^page:\d+$/.test(S.step || "") ? S.step : "page:0");

  return async () => {
    alive = false;
    box.removeEventListener("click", onClick);
    unbindDrag?.();
    clearTimeout(previewTimer);
    if (saveTimer) await saveNow();
    await voice.stopAll();
    voice.dispose();
    coach?.dispose();
    book?.dispose();
  };
}

