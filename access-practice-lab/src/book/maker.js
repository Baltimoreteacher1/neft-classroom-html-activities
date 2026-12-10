// Book Maker (/book-studio/make[/<id>]): the guided way for a student to make a real book, one friendly step at a time.
//   1. Pick an idea (ideas written for the student's grade group: maker-ideas.js)
//   2. Name it and choose the cover hero
//   3. One page at a time: what to write about, sentence starters, picture words, an author's tip, a word meter,
//      "Say it" (speech to text), "Listen" (read aloud), "Record my voice", and a picture built by tapping a place,
//      characters and a thing. The page preview updates as the student works.
//   4. Celebrate, then read the book, keep designing it in the full editor, or make another.
// Every change is saved as an ordinary Book Studio book (maker-layout.js), so the reader, sharing, print and the full
// editor all work on it. The Language Coach (Rive, with an SVG fallback) cheers the student on.
import { announce, BASE } from "../util.js";
import * as db from "./db.js";
import { bkIcon } from "./icons.js";
import { GROUPS, PICKER, groupForBand, ideaById, ideasFor } from "./maker-ideas.js";
import { bookFromMaker, coverPageFor, storyPage, wordCount } from "./maker-layout.js";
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
  let dictation = null;
  let recording = false;
  let audio = null;
  let alive = true;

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
      v: 1,
      group,
      band: ctx.band,
      step: "idea",
      ideaId: "",
      title: "",
      author: "",
      cover: null,
      coverId: newId("p"),
      pages: [],
      at: 0,
    };
  }
  const idea = () =>
    ideaById(S.band || ctx.band, S.ideaId) || ideasFor(ctx.band).find((i) => i.id === S.ideaId);

  // ── saving ──
  async function saveNow() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    if (!S.bookId) return;
    const book = bookFromMaker(S, base, lang);
    if (S.finished && book.status === "draft") book.status = "completed";
    try {
      base = await db.saveBook(book);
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

  // ── speech ──
  async function sayAloud(text) {
    const t = String(text || "").trim();
    if (!t) return;
    try {
      const { speak, canSpeak } = await import("../speech.js");
      if (!canSpeak())
        return announce(
          I.S("This browser cannot read aloud.", "Este navegador no puede leer en voz alta."),
        );
      coach?.setTalking(true);
      await speak(t, { lang: lang === "es" ? "es-US" : "en-US" });
    } catch {}
    coach?.setTalking(false);
  }
  async function stopSound() {
    try {
      (await import("../speech.js")).stop();
    } catch {}
    audio?.pause();
    audio = null;
  }

  // ── the coach ──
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
  const progress = () => {
    if (!S.pages.length) return 8;
    const done = S.pages.filter(
      (p) => wordCount(p.text) >= Math.min(3, G.minWords) || p.narration,
    ).length;
    return Math.round(10 + (90 * done) / S.pages.length);
  };

  // ── shared bits ──
  const speakBtn = (text, label) =>
    `<button type="button" class="mk-say" data-mk-say="${esc(text)}" aria-label="${esc(label || I.S("Listen", "Escuchar"))}" title="${esc(I.S("Listen", "Escuchar"))}">${bkIcon("speaker")}</button>`;
  const artTile = (key, on, kind) => {
    const info = artInfo(key);
    const name = info ? L(info) : key;
    return `<button type="button" class="mk-tile is-${kind}" data-mk-art="${kind}" data-key="${esc(key)}" aria-pressed="${on}"><img src="${artSrc(key)}" alt="" loading="lazy" draggable="false" /><span>${esc(name)}</span></button>`;
  };
  const shell = (inner) => {
    box.removeAttribute("aria-busy");
    box.innerHTML = `<section class="mk is-${group}" data-mk>${inner}</section>`;
    box.querySelector("h1")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  };

  // ── step 1: pick an idea ──
  function renderIdea() {
    const list = ideasFor(ctx.band);
    const heading =
      group === "little"
        ? I.S("What book will you make?", "¿Qué libro vas a hacer?")
        : I.S("Pick your book idea", "Elige la idea de tu libro");
    const sub =
      group === "upper"
        ? I.S(
            "Each idea gives you a plan for every page. You write it, you choose the pictures, and you can change anything.",
            "Cada idea te da un plan para cada página. Tú lo escribes, eliges las imágenes y puedes cambiar todo.",
          )
        : I.S(
            "Tap a book. We will help you on every page.",
            "Toca un libro. Te ayudamos en cada página.",
          );
    shell(`<header class="mk-top"><div class="mk-coach" data-mk-coach></div><div><p class="mk-kicker">${esc(I.S("Book Maker", "Creador de libros"))} · ${esc(group === "little" ? I.S("Grades K–2", "Grados K–2") : group === "middle" ? I.S("Grades 3–5", "Grados 3–5") : I.S("Grades 6–8", "Grados 6–8"))}</p><h1 tabindex="-1">${esc(heading)} ${speakBtn(`${heading} ${sub}`)}</h1><p class="mk-lead">${esc(sub)}</p></div></header>
      <ul class="mk-ideas">${list
        .map((it) => {
          const cover = coverPageFor(
            { title: L(it.title), cover: it.cover, coverId: "pcover" },
            lang,
          );
          return `<li><button type="button" class="mk-idea${it.id === "own" ? " is-own" : ""}" data-mk-idea="${it.id}"><span class="mk-idea-cover" aria-hidden="true">${pageHTML(PREVIEW_BOOK, cover, { mode: "thumb", lang })}</span><strong>${esc(L(it.title))}</strong><span>${esc(L(it.blurb))}</span><span class="mk-idea-meta">${esc(I.S(`${it.pages.length} pages`, `${it.pages.length} páginas`))}</span></button></li>`;
        })
        .join("")}</ul>
      <p class="mk-alt"><a href="${BASE}/book-studio/new">${esc(I.S("I want to design my book myself (full editor)", "Quiero diseñar mi libro yo mismo (editor completo)"))}</a> · <a href="${BASE}/book-studio">${esc(I.S("My books", "Mis libros"))}</a></p>`);
    mountCoachInto(
      box.querySelector("[data-mk-coach]"),
      "ready",
      group === "little"
        ? I.S("Hi, author! Pick a book to make.", "¡Hola, autor! Elige un libro.")
        : I.S("Every great book starts with one idea.", "Todo gran libro empieza con una idea."),
    );
  }

  // ── step 2: name it ──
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
    shell(`<header class="mk-top"><div class="mk-coach" data-mk-coach></div><div><p class="mk-kicker">${esc(L(it.title))}</p><h1 tabindex="-1">${esc(I.S("Make your cover", "Haz tu portada"))} ${speakBtn(I.S("Make your cover. Give your book a title and choose who goes on the front.", "Haz tu portada. Ponle un título a tu libro y elige quién va al frente."))}</h1></div></header>
      <div class="mk-work">
        <div class="mk-preview" data-mk-preview>${cover()}</div>
        <div class="mk-panel">
          <label class="mk-field"><span class="mk-label">${esc(I.S("Title of your book", "Título de tu libro"))}</span><input data-mk-title maxlength="80" value="${esc(S.title)}" autocomplete="off" data-nsr-ignore /></label>
          ${it.titles.length > 1 ? `<p class="mk-chips-label">${esc(I.S("Or tap a title:", "O toca un título:"))}</p><div class="mk-chips">${it.titles.map((t) => `<button type="button" class="mk-chip" data-mk-titlepick="${esc(L(t))}">${esc(L(t))}</button>`).join("")}</div>` : ""}
          <label class="mk-field"><span class="mk-label">${esc(I.S("Your first name (for the cover)", "Tu nombre (para la portada)"))}</span><input data-mk-author maxlength="40" value="${esc(S.author)}" autocomplete="off" data-nsr-ignore /></label>
          <p class="mk-label">${esc(I.S("Who is on the cover?", "¿Quién va en la portada?"))}</p>
          <div class="mk-tiles is-who">${PICKER.who.map((k) => artTile(k, S.cover.who[0] === k, "cover-who")).join("")}</div>
          <p class="mk-label">${esc(I.S("Where?", "¿Dónde?"))}</p>
          <div class="mk-tiles is-bg">${PICKER.bg.map((k) => artTile(k, S.cover.bg === k, "cover-bg")).join("")}</div>
        </div>
      </div>
      <nav class="mk-nav">${S.bookId ? "<span></span>" : `<button type="button" class="btn" data-mk-go="idea">← ${esc(I.S("Other ideas", "Otras ideas"))}</button>`}<button type="button" class="btn btn-primary btn-big" data-mk-go="start">${esc(S.bookId ? I.S("Back to my pages", "Volver a mis páginas") : I.S("Start my book", "Empezar mi libro"))} →</button></nav>`);
    mountCoachInto(
      box.querySelector("[data-mk-coach]"),
      "hint",
      I.S("A great title makes readers curious.", "Un buen título despierta la curiosidad."),
    );
    const refresh = () => {
      box.querySelector("[data-mk-preview]").innerHTML = cover();
      saveSoon();
    };
    box.querySelector("[data-mk-title]").addEventListener("input", (e) => {
      S.title = e.target.value;
      refresh();
    });
    box.querySelector("[data-mk-author]").addEventListener("input", (e) => {
      S.author = e.target.value;
      refresh();
    });
    box._mkRefreshCover = refresh;
  }

  // ── step 3: one page ──
  function renderPage(i) {
    const it = idea();
    const spec = it.pages[i];
    const p = S.pages[i];
    const n = S.pages.length;
    const ask = L(spec.ask);
    const pictureFirst = group === "little";
    const starters = spec.starters.map(L);
    const words = spec.words.map(L);
    const pictureHTML = `<section class="mk-box mk-pics" aria-labelledby="mkPicH"><h2 id="mkPicH">${esc(group === "little" ? I.S("Make the picture", "Haz el dibujo") : I.S("Picture", "Imagen"))}</h2>
      <div class="mk-tabs" role="group" aria-label="${esc(I.S("Picture parts", "Partes de la imagen"))}">
        <button type="button" class="mk-tab" data-mk-tab="bg" aria-pressed="true">${esc(I.S("Place", "Lugar"))}</button>
        <button type="button" class="mk-tab" data-mk-tab="who" aria-pressed="false">${esc(I.S("Who", "Quién"))}</button>
        <button type="button" class="mk-tab" data-mk-tab="thing" aria-pressed="false">${esc(I.S("Thing", "Cosa"))}</button>
      </div>
      <div class="mk-tiles is-bg" data-mk-pane="bg">${PICKER.bg.map((k) => artTile(k, p.bg === k, "bg")).join("")}</div>
      <div class="mk-tiles is-who" data-mk-pane="who" hidden><p class="mk-hint">${esc(I.S("Pick up to 2.", "Elige hasta 2."))}</p>${PICKER.who.map((k) => artTile(k, p.who.includes(k), "who")).join("")}</div>
      <div class="mk-tiles is-thing" data-mk-pane="thing" hidden><button type="button" class="mk-tile is-none" data-mk-art="thing" data-key="" aria-pressed="${!p.thing}"><span>${esc(I.S("Nothing", "Nada"))}</span></button>${PICKER.thing.map((k) => artTile(k, p.thing === k, "thing")).join("")}</div>
    </section>`;
    const writeHTML = `<section class="mk-box mk-write" aria-labelledby="mkWriteH">
      <h2 id="mkWriteH" class="mk-ask">${esc(ask)} ${speakBtn(ask)}</h2>
      <p class="mk-goal">${esc(L(G.goal))}</p>
      <div class="mk-text-wrap"><label class="sr-only" for="mkText">${esc(I.S("Your words for this page", "Tus palabras para esta página"))}</label><textarea id="mkText" data-mk-text rows="${group === "upper" ? 7 : group === "middle" ? 5 : 3}" maxlength="1200" spellcheck="true" data-nsr-ignore placeholder="${esc(starters[0] ? `${starters[0]}…` : "")}">${esc(p.text)}</textarea></div>
      <div class="mk-meter" data-mk-meter></div>
      <div class="mk-tools">
        <button type="button" class="btn small" data-mk-dictate>${bkIcon("mic")} <span>${esc(I.S("Say it", "Dilo"))}</span></button>
        <button type="button" class="btn small" data-mk-listen>${bkIcon("speaker")} ${esc(I.S("Listen to my page", "Escuchar mi página"))}</button>
        <span data-mk-voice></span>
      </div>
      ${
        starters.length
          ? `<details class="mk-help"${G.starterOpen ? " open" : ""}><summary>${esc(I.S("Sentence starters", "Inicios de oración"))}</summary><div class="mk-chips">${starters.map((s) => `<button type="button" class="mk-chip is-starter" data-mk-insert="${esc(s)}">${esc(s.trim())}…</button>`).join("")}</div></details>`
          : ""
      }
      ${words.length ? `<div class="mk-words"><p class="mk-chips-label">${esc(I.S("Word bank: tap a word to add it", "Banco de palabras: toca una palabra para agregarla"))}</p><div class="mk-chips">${words.map((w) => `<button type="button" class="mk-chip is-word" data-mk-insert="${esc(w)}">${esc(w)}</button>`).join("")}</div></div>` : ""}
      ${spec.tip ? `<p class="mk-tip">${bkIcon("lightbulb")} <span><strong>${esc(I.S("Author's move:", "Truco de autor:"))}</strong> ${esc(L(spec.tip))}</span></p>` : ""}
    </section>`;
    shell(`<header class="mk-top is-page"><div class="mk-coach" data-mk-coach></div><div class="mk-top-text"><p class="mk-kicker">${esc(S.title || L(it.title))}</p><h1 tabindex="-1">${esc(I.S(`Page ${i + 1} of ${n}`, `Página ${i + 1} de ${n}`))}</h1></div><p class="mk-saved" data-mk-saved role="status">${esc(I.S("Saved", "Guardado"))}</p></header>
      ${dotsHTML(i)}
      <div class="mk-work">
        <div class="mk-preview" data-mk-preview>${previewHTML(i)}</div>
        <div class="mk-panel">${pictureFirst ? pictureHTML + writeHTML : writeHTML + pictureHTML}</div>
      </div>
      <nav class="mk-nav"><button type="button" class="btn" data-mk-go="${i === 0 ? "name" : `page:${i - 1}`}">← ${esc(i === 0 ? I.S("Cover", "Portada") : I.S("Back", "Atrás"))}</button><button type="button" class="btn btn-primary btn-big" data-mk-go="${i === n - 1 ? "done" : `page:${i + 1}`}">${esc(i === n - 1 ? I.S("Finish my book", "Terminar mi libro") : I.S("Next page", "Página siguiente"))} →</button></nav>`);
    S.step = `page:${i}`;
    writeMaker(S);
    mountCoachInto(box.querySelector("[data-mk-coach]"), "ready", ask);
    meter(i);
    voiceControls(i);
    const ta = box.querySelector("[data-mk-text]");
    ta.addEventListener("input", () => {
      p.text = ta.value;
      meter(i);
      schedulePreview(i);
      saveSoon();
    });
    if (!dictationSupported()) box.querySelector("[data-mk-dictate]").hidden = true;
  }

  const dotsHTML = (cur) =>
    `<ol class="mk-dots" aria-label="${esc(I.S("Pages", "Páginas"))}"><li><button type="button" data-mk-go="name" aria-label="${esc(I.S("Cover", "Portada"))}">${bkIcon("book")}</button></li>${S.pages
      .map((p, j) => {
        const done = wordCount(p.text) > 0 || p.narration;
        return `<li><button type="button" data-mk-go="page:${j}" class="${done ? "is-done" : ""}"${j === cur ? ' aria-current="step"' : ""} aria-label="${esc(I.S(`Page ${j + 1}${done ? ", started" : ""}`, `Página ${j + 1}${done ? ", empezada" : ""}`))}">${j + 1}</button></li>`;
      })
      .join("")}</ol>`;

  const previewHTML = (i) =>
    pageHTML(PREVIEW_BOOK, storyPage(S.pages[i], group, lang), {
      mode: "read",
      lang,
      label: I.S(`Page ${i + 1} preview`, `Vista previa de la página ${i + 1}`),
    });
  function schedulePreview(i) {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
      const host = box.querySelector("[data-mk-preview]");
      if (host) host.innerHTML = previewHTML(i);
    }, 120);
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
    if (coach && n >= G.goodWords && !host.dataset.cheered) {
      host.dataset.cheered = "1";
      coach.setMood("right");
      coach.setMessage(msg);
    }
    coach?.setProgress(progress());
  }

  function voiceControls(i) {
    const host = box.querySelector("[data-mk-voice]");
    if (!host) return;
    const p = S.pages[i];
    const canRec = typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
    if (!canRec) return void (host.innerHTML = "");
    host.innerHTML = recording
      ? `<button type="button" class="btn small is-rec" data-mk-rec="stop">${bkIcon("stop")} ${esc(I.S("Stop recording", "Detener grabación"))}</button>`
      : `<button type="button" class="btn small" data-mk-rec="start">${bkIcon("mic")} ${esc(p.narration ? I.S("Record again", "Grabar otra vez") : I.S("Record my voice", "Grabar mi voz"))}</button>${p.narration ? `<button type="button" class="btn small" data-mk-rec="play">${bkIcon("play")} ${esc(I.S("Play my voice", "Escuchar mi voz"))}</button>` : ""}`;
  }

  async function startRecording(i) {
    const rec = await import("../recorder.js");
    try {
      recording = true;
      voiceControls(i);
      coach?.setMood("listening");
      await rec.start(`maker-${S.bookId}-${i}`, {
        maxSeconds: 120,
        onStop: async (list) => {
          recording = false;
          coach?.setMood("ready");
          const take = list[list.length - 1];
          if (take?.blob?.size && S.bookId) {
            S.pages[i].narration = await db.putMedia(S.bookId, take.blob, { kind: "audio" });
            await saveNow();
            announce(
              I.S("Your voice is saved on this page.", "Tu voz quedó guardada en esta página."),
            );
          }
          if (alive) {
            voiceControls(i);
            box.querySelector('[data-mk-rec="play"]')?.focus();
          }
        },
      });
      box.querySelector('[data-mk-rec="stop"]')?.focus();
    } catch {
      recording = false;
      voiceControls(i);
      announce(
        I.S(
          "The microphone is blocked. Ask your teacher to allow it.",
          "El micrófono está bloqueado. Pide a tu docente que lo permita.",
        ),
        { tone: "error" },
      );
    }
  }

  const dictationSupported = () =>
    !!(globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition);
  async function toggleDictation(i, btn) {
    if (dictation) {
      dictation.stop();
      dictation = null;
      btn.classList.remove("is-rec");
      btn.querySelector("span").textContent = I.S("Say it", "Dilo");
      coach?.setMood("ready");
      return;
    }
    const ta = box.querySelector("[data-mk-text]");
    const before = ta.value && !/\s$/.test(ta.value) ? `${ta.value} ` : ta.value;
    const { startDictation } = await import("../stt.js");
    dictation = await startDictation({
      lang: lang === "es" ? "es-US" : "en-US",
      onText: (r) => {
        ta.value = (before + (r.text || "")).slice(0, 1200);
        S.pages[i].text = ta.value;
        meter(i);
        schedulePreview(i);
        saveSoon();
      },
      onError: () => {
        dictation = null;
        btn.classList.remove("is-rec");
        btn.querySelector("span").textContent = I.S("Say it", "Dilo");
        announce(
          I.S(
            "Speech to text did not start. You can type instead.",
            "No se pudo usar la voz. Puedes escribir.",
          ),
        );
      },
    });
    if (dictation) {
      btn.classList.add("is-rec");
      btn.querySelector("span").textContent = I.S("Stop", "Parar");
      coach?.setMood("listening");
      coach?.setMessage(I.S("I'm listening. Say your sentence.", "Te escucho. Di tu oración."));
    }
  }

  // ── step 4: done ──
  function renderDone() {
    S.finished = true;
    S.step = "done";
    saveNow();
    const n = S.pages.filter((p) => wordCount(p.text) > 0 || p.narration).length;
    const words = S.pages.reduce((a, p) => a + wordCount(p.text), 0);
    const empty = S.pages.length - n;
    shell(`<div class="mk-done"><div class="mk-done-cover">${pageHTML(PREVIEW_BOOK, coverPageFor(S, lang), { mode: "read", lang, label: I.S("Your cover", "Tu portada") })}</div>
      <div class="mk-done-text"><div class="mk-coach" data-mk-coach></div><h1 tabindex="-1">${esc(I.S("You made a book!", "¡Hiciste un libro!"))}</h1>
      <p class="mk-lead">${esc(I.S(`“${S.title}” has ${S.pages.length + 1} pages and ${words} of your words.`, `“${S.title}” tiene ${S.pages.length + 1} páginas y ${words} palabras tuyas.`))}</p>
      ${empty ? `<p class="mk-tip">${bkIcon("lightbulb")} <span>${esc(I.S(`${empty} page${empty > 1 ? "s are" : " is"} still empty. You can go back and finish ${empty > 1 ? "them" : "it"} any time.`, `${empty > 1 ? `${empty} páginas siguen vacías` : "1 página sigue vacía"}. Puedes volver y terminar${empty > 1 ? "las" : "la"} cuando quieras.`))}</span></p>` : ""}
      <div class="mk-done-actions">
        <a class="btn btn-primary btn-big" href="${BASE}/book-studio/read/${S.bookId}">${bkIcon("book")} ${esc(I.S("Read my book", "Leer mi libro"))}</a>
        <button type="button" class="btn btn-big" data-mk-go="page:0">${bkIcon("draw")} ${esc(I.S("Change a page", "Cambiar una página"))}</button>
        <button type="button" class="btn" data-mk-go="design">${bkIcon("wand")} ${esc(I.S("Add more with design tools", "Agregar más con herramientas de diseño"))}</button>
        <a class="btn" href="${BASE}/book-studio/make">${bkIcon("plus")} ${esc(I.S("Make another book", "Hacer otro libro"))}</a>
        <a class="btn ghost" href="${BASE}/book-studio">${esc(I.S("My books", "Mis libros"))}</a>
      </div>
      <p class="fine">${esc(I.S("Your book is saved in this browser. In the reader you can share it, print it or download it.", "Tu libro se guarda en este navegador. En el lector puedes compartirlo, imprimirlo o descargarlo."))}</p></div></div>`);
    mountCoachInto(
      box.querySelector("[data-mk-coach]"),
      "celebrate",
      I.S("Amazing work, author!", "¡Trabajo increíble, autor!"),
    );
    setTimeout(() => coach?.setProgress(100), 400);
  }

  // ── navigation ──
  async function goStep(step) {
    await stopSound();
    if (dictation) {
      dictation.stop();
      dictation = null;
    }
    if (step === "idea") {
      S.step = "idea";
      return renderIdea();
    }
    if (step === "name") return renderName();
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

  async function createBook() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    const it = idea();
    S.pages = it.pages.map((spec) => ({
      id: newId("p"),
      bg: spec.scene.bg,
      who: [...spec.scene.who],
      thing: spec.scene.thing,
      text: "",
      narration: "",
    }));
    S.at = Date.now();
    const book = bookFromMaker(S, null, lang);
    book.gradeCluster = clusterForBand(ctx.band);
    book.purpose = it.id;
    base = await db.saveBook(book);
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
    if (say) return sayAloud(say.dataset.mkSay);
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
    const tab = t.closest("[data-mk-tab]");
    if (tab) {
      for (const b of box.querySelectorAll("[data-mk-tab]"))
        b.setAttribute("aria-pressed", String(b === tab));
      for (const pane of box.querySelectorAll("[data-mk-pane]"))
        pane.hidden = pane.dataset.mkPane !== tab.dataset.mkTab;
      return;
    }
    const art = t.closest("[data-mk-art]");
    if (art) return pickArt(art);
    const ins = t.closest("[data-mk-insert]");
    if (ins) return insertText(ins.dataset.mkInsert, ins.classList.contains("is-starter"));
    const i = Number(/^page:(\d+)$/.exec(S.step || "")?.[1] ?? -1);
    if (t.closest("[data-mk-listen]") && i >= 0) {
      const p = S.pages[i];
      if (p.narration) {
        const url = await db.mediaUrl(p.narration);
        if (url) {
          await stopSound();
          audio = new Audio(url);
          return audio.play().catch(() => {});
        }
      }
      return sayAloud(
        p.text || I.S("This page has no words yet.", "Esta página todavía no tiene palabras."),
      );
    }
    const recBtn = t.closest("[data-mk-rec]");
    if (recBtn && i >= 0) {
      const act = recBtn.dataset.mkRec;
      if (act === "start") return startRecording(i);
      if (act === "stop") return (await import("../recorder.js")).stop();
      if (act === "play") {
        const url = await db.mediaUrl(S.pages[i].narration);
        await stopSound();
        if (url) {
          audio = new Audio(url);
          audio.play().catch(() => {});
        }
      }
      return;
    }
    const dict = t.closest("[data-mk-dictate]");
    if (dict && i >= 0) return toggleDictation(i, dict);
  };

  function pickArt(btn) {
    const kind = btn.dataset.mkArt;
    const key = btn.dataset.key;
    if (kind === "cover-who" || kind === "cover-bg") {
      if (kind === "cover-who") S.cover.who = [key];
      else S.cover.bg = key;
      for (const b of box.querySelectorAll(`[data-mk-art="${kind}"]`))
        b.setAttribute("aria-pressed", String(b === btn));
      return box._mkRefreshCover?.();
    }
    const i = Number(/^page:(\d+)$/.exec(S.step || "")?.[1] ?? -1);
    if (i < 0) return;
    const p = S.pages[i];
    if (kind === "bg") p.bg = key;
    else if (kind === "thing") p.thing = key;
    else if (kind === "who") {
      if (p.who.includes(key)) p.who = p.who.filter((k) => k !== key);
      else p.who = [...p.who, key].slice(-2);
    }
    for (const b of box.querySelectorAll(`[data-mk-art="${kind}"]`)) {
      const k = b.dataset.key;
      b.setAttribute(
        "aria-pressed",
        String(kind === "who" ? p.who.includes(k) : kind === "bg" ? p.bg === k : p.thing === k),
      );
    }
    const info = artInfo(key);
    if (info && group === "little") sayAloud(L(info));
    schedulePreview(i);
    saveSoon();
  }

  function insertText(snippet, isStarter) {
    const ta = box.querySelector("[data-mk-text]");
    if (!ta) return;
    const v = ta.value;
    const at = ta.selectionStart ?? v.length;
    let piece = snippet;
    if (isStarter) {
      // A starter begins a new sentence: put it after the text, on its own.
      const pre = v.trimEnd();
      piece = `${pre && !/[.!?…"”]$/.test(pre) ? ". " : pre ? " " : ""}${snippet.trimStart()}`;
      ta.value = pre + piece;
      ta.setSelectionRange(ta.value.length, ta.value.length);
    } else {
      const before = v.slice(0, at);
      const after = v.slice(at);
      const lead = before && !/\s$/.test(before) ? " " : "";
      const trail = /^\s/.test(after) ? "" : " ";
      ta.value = before + lead + piece + trail + after;
      const pos = (before + lead + piece + trail).length;
      ta.setSelectionRange(pos, pos);
    }
    ta.focus();
    ta.dispatchEvent(new Event("input", { bubbles: true }));
  }

  box.addEventListener("click", onClick);

  // ── first screen ──
  if (!bookId) renderIdea();
  else if (S.step === "done") renderDone();
  else if (S.step === "name") renderName();
  else goStep(/^page:\d+$/.test(S.step || "") ? S.step : "page:0");

  return async () => {
    alive = false;
    box.removeEventListener("click", onClick);
    clearTimeout(previewTimer);
    if (saveTimer) await saveNow();
    dictation?.stop();
    if (recording) (await import("../recorder.js")).stop();
    await stopSound();
    coach?.dispose();
  };
}
