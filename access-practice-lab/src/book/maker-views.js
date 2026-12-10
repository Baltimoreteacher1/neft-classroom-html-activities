// The Book Maker's screens as markup (used by src/book/maker.js, which binds every event): the idea shelf, the cover
// and cast, the page dots with Add a page, the author's pages and the celebration.
import { BASE } from "../util.js";
import { bkIcon } from "./icons.js";
import { AUTHOR, PICKER, ideasFor } from "./maker-ideas.js";
import { coverPageFor, wordCount } from "./maker-layout.js";
import { bookHostHTML } from "./maker-stage.js";
import { artInfo, esc, pageHTML } from "./render.js";

const PREVIEW_BOOK = { format: "landscape", dir: "ltr" };

/** "The author's pages". ctx: { I, L, group, speakBtn(text), artTile(key, on, kind) }. */
export function authorHTML(S, { I, L, group, speakBtn, artTile }) {
  const starters = AUTHOR.about[group].map(L);
  return `<header class="mk-top"><div class="mk-coach" data-mk-coach></div><div><p class="mk-kicker">${esc(S.title)}</p><h1 tabindex="-1">${esc(I.S("The author's pages", "Las páginas del autor"))} ${speakBtn(I.S("Every real book tells who it is for and who wrote it. That's you!", "Todo libro de verdad dice para quién es y quién lo escribió. ¡Eres tú!"))}</h1><p class="mk-lead">${esc(I.S("Every real book tells who it is for and who wrote it. That's you!", "Todo libro de verdad dice para quién es y quién lo escribió. ¡Eres tú!"))}</p></div>${bookHostHTML()}</header>
      <div class="mk-author">
        <section class="mk-box"><h2>${esc(I.S("Who is this book for?", "¿Para quién es este libro?"))}</h2>
          <label class="sr-only" for="mkDed">${esc(I.S("Dedication", "Dedicatoria"))}</label><input id="mkDed" class="mk-say-input" data-mk-ded maxlength="80" autocomplete="off" data-nsr-ignore value="${esc(S.dedication || "")}" placeholder="${esc(I.S("For my family", "Para mi familia"))}" />
          <div class="mk-chips">${AUTHOR.dedications.map((d) => `<button type="button" class="mk-chip" data-mk-dedpick="${esc(L(d))}">${esc(L(d))}</button>`).join("")}</div>
        </section>
        <section class="mk-box"><h2>${esc(I.S("About the Author", "Sobre el autor"))}</h2>
          <p class="mk-goal">${esc(I.S("Tell readers about you. Only write what you want to share.", "Cuéntales a los lectores sobre ti. Escribe solo lo que quieras compartir."))}</p>
          <label class="sr-only" for="mkAbout">${esc(I.S("About the author", "Sobre el autor"))}</label><textarea id="mkAbout" data-mk-about rows="4" maxlength="600" data-nsr-ignore>${esc(S.about || "")}</textarea>
          <div class="mk-tools"><button type="button" class="btn small" data-mk-dictate-about>${bkIcon("mic")} <span>${esc(I.S("Say it", "Dilo"))}</span></button></div>
          <div class="mk-chips">${starters.map((s) => `<button type="button" class="mk-chip is-starter" data-mk-about-insert="${esc(s)}">${esc(s.trim())}…</button>`).join("")}</div>
          <p class="mk-label">${esc(I.S("Pick a picture for you:", "Elige una imagen para ti:"))}</p>
          <div class="mk-tiles is-who">${PICKER.who.map((k) => artTile(k, S.authorPic === k, "author-pic")).join("")}</div>
        </section>
      </div>
      <nav class="mk-nav"><button type="button" class="btn" data-mk-go="page:${S.pages.length - 1}">← ${esc(I.S("Back to my pages", "Volver a mis páginas"))}</button><button type="button" class="btn btn-primary btn-big" data-mk-go="done">${esc(I.S("Finish my book!", "¡Terminar mi libro!"))} ★</button></nav>`;
}

/** The celebration. ctx: { I, lang, words, empty, total }. */
export function doneHTML(S, { I, lang, words, empty, total }) {
  return `<div class="mk-done"><div class="mk-done-cover">${pageHTML(PREVIEW_BOOK, coverPageFor(S, lang), { mode: "read", lang, label: I.S("Your cover", "Tu portada") })}</div>
      <div class="mk-done-text">${bookHostHTML()}<div class="mk-coach" data-mk-coach></div><h1 tabindex="-1">${esc(I.S(`You are an author${S.author ? `, ${S.author}` : ""}!`, `¡Eres autor${S.author ? `, ${S.author}` : ""}!`))}</h1>
      <p class="mk-lead">${esc(I.S(`“${S.title}” has ${total} pages and ${words} of your own words.`, `“${S.title}” tiene ${total} páginas y ${words} palabras tuyas.`))}</p>
      ${empty ? `<p class="mk-tip">${bkIcon("lightbulb")} <span>${esc(I.S(`${empty} page${empty > 1 ? "s are" : " is"} still empty. You can go back and finish ${empty > 1 ? "them" : "it"} any time.`, `${empty > 1 ? `${empty} páginas siguen vacías` : "1 página sigue vacía"}. Puedes volver y terminar${empty > 1 ? "las" : "la"} cuando quieras.`))}</span></p>` : ""}
      <div class="mk-done-actions">
        <a class="btn btn-primary btn-big" href="${BASE}/book-studio/read/${S.bookId}">${bkIcon("book")} ${esc(I.S("Read my book", "Leer mi libro"))}</a>
        <button type="button" class="btn btn-big" data-mk-go="page:0">${bkIcon("draw")} ${esc(I.S("Change a page", "Cambiar una página"))}</button>
        <button type="button" class="btn" data-mk-go="design">${bkIcon("wand")} ${esc(I.S("Add more with design tools", "Agregar más con herramientas de diseño"))}</button>
        <a class="btn" href="${BASE}/book-studio/make">${bkIcon("plus")} ${esc(I.S("Make another book", "Hacer otro libro"))}</a>
        <a class="btn ghost" href="${BASE}/book-studio">${esc(I.S("My books", "Mis libros"))}</a>
      </div>
      <p class="fine">${esc(I.S("Your book is saved in this browser. In the reader you can share it, print it or download it.", "Tu libro se guarda en este navegador. En el lector puedes compartirlo, imprimirlo o descargarlo."))}</p></div></div>`;
}

/** The idea shelf. ctx: { I, L, lang, group, band, speakBtn, bandLabel }. */
export function ideaHTML({ I, L, lang, group, band, speakBtn, bandLabel }) {
  const bandLabelText = bandLabel;
    const list = ideasFor(band);
    const heading =
      group === "little"
        ? I.S("What book will you make?", "¿Qué libro vas a hacer?")
        : I.S("What will your book be?", "¿Cómo será tu libro?");
    const sub =
      group === "upper"
        ? I.S(
            "You are the author. Pick a starting idea; every page, picture, character and word after that is your call.",
            "Tú eres el autor. Elige una idea para empezar; cada página, imagen, personaje y palabra después es tu decisión.",
          )
        : I.S(
            "You are the author! Tap a book to start. You choose the pictures, the characters and the words.",
            "¡Tú eres el autor! Toca un libro para empezar. Tú eliges las imágenes, los personajes y las palabras.",
          );
    return `<header class="mk-top"><div class="mk-coach" data-mk-coach></div><div><p class="mk-kicker">${esc(I.S("Book Maker", "Creador de libros"))} · ${esc(bandLabelText)}</p><h1 tabindex="-1">${esc(heading)} ${speakBtn(`${heading} ${sub}`)}</h1><p class="mk-lead">${esc(sub)}</p></div></header>
      <ul class="mk-ideas">${list
        .map((it) => {
          const cover = coverPageFor(
            { title: L(it.title), cover: it.cover, coverId: "pcover" },
            lang,
          );
          return `<li><button type="button" class="mk-idea${it.id === "own" ? " is-own" : ""}" data-mk-idea="${it.id}"><span class="mk-idea-cover" aria-hidden="true">${pageHTML(PREVIEW_BOOK, cover, { mode: "thumb", lang })}</span><strong>${esc(L(it.title))}</strong><span>${esc(L(it.blurb))}</span><span class="mk-idea-meta">${esc(I.S(`${it.pages.length} pages to start · add more`, `${it.pages.length} páginas para empezar · agrega más`))}</span></button></li>`;
        })
        .join("")}</ul>
      <p class="mk-alt"><a href="${BASE}/book-studio/new">${esc(I.S("I want to design my book myself (full editor)", "Quiero diseñar mi libro yo mismo (editor completo)"))}</a> · <a href="${BASE}/book-studio">${esc(I.S("My books", "Mis libros"))}</a></p>`;
}

/** The cover and cast. ctx: { I, L, it, cover() (the live cover page), speakBtn, artTile, group }. */
export function coverHTML(S, { I, L, it, cover, speakBtn, artTile, group }) {
    const heroLabel =
      group === "little"
        ? I.S(
            "Give your main character a name (you can use yours!)",
            "Ponle nombre a tu personaje principal (¡puede ser el tuyo!)",
          )
        : I.S("Your main character's name", "El nombre de tu personaje principal");
    return `<header class="mk-top"><div class="mk-coach" data-mk-coach></div><div><p class="mk-kicker">${esc(L(it.title))}</p><h1 tabindex="-1">${esc(I.S("Design your cover", "Diseña tu portada"))} ${speakBtn(I.S("Design your cover. Give your book a title, name your main character and choose who goes on the front.", "Diseña tu portada. Ponle título a tu libro, nombra a tu personaje principal y elige quién va al frente."))}</h1></div></header>
      <div class="mk-work">
        <div class="mk-stage is-cover"><div class="mk-preview" data-mk-preview>${cover()}</div></div>
        <div class="mk-panel"><div class="mk-box">
          <label class="mk-field"><span class="mk-label">${esc(I.S("Title of your book", "Título de tu libro"))}</span><input data-mk-title maxlength="80" value="${esc(S.title)}" autocomplete="off" data-nsr-ignore /></label>
          ${it.titles.length > 1 ? `<p class="mk-chips-label">${esc(I.S("Need an idea? Tap one, then make it yours:", "¿Necesitas una idea? Toca una y hazla tuya:"))}</p><div class="mk-chips">${it.titles.map((t) => `<button type="button" class="mk-chip" data-mk-titlepick="${esc(L(t))}">${esc(L(t))}</button>`).join("")}</div>` : ""}
          <label class="mk-field"><span class="mk-label">${esc(I.S("Author (your first name)", "Autor (tu nombre)"))}</span><input data-mk-author maxlength="40" value="${esc(S.author)}" autocomplete="off" data-nsr-ignore /></label>
          <p class="mk-label">${esc(I.S("Who is your main character?", "¿Quién es tu personaje principal?"))}</p>
          <div class="mk-tiles is-who">${PICKER.who.map((k) => artTile(k, S.cover.who[0] === k, "cover-who")).join("")}</div>
          <label class="mk-field"><span class="mk-label">${esc(heroLabel)}</span><input data-mk-hero maxlength="24" value="${esc(S.hero || "")}" autocomplete="off" data-nsr-ignore placeholder="${esc(artInfo(S.cover.who[0]) ? L(artInfo(S.cover.who[0])) : "")}" /></label>
          <p class="mk-label">${esc(I.S("Where is the cover?", "¿Dónde es la portada?"))}</p>
          <div class="mk-tiles is-bg">${PICKER.bg.map((k) => artTile(k, S.cover.bg === k, "cover-bg")).join("")}</div>
        </div></div>
      </div>
      <nav class="mk-nav">${S.bookId ? "<span></span>" : `<button type="button" class="btn" data-mk-go="idea">← ${esc(I.S("Other ideas", "Otras ideas"))}</button>`}<button type="button" class="btn btn-primary btn-big" data-mk-go="start">${esc(S.bookId ? I.S("Back to my pages", "Volver a mis páginas") : I.S("Start my book", "Empezar mi libro"))} →</button></nav>`;}

/** Page dots (cover, each page, the student's own pages dashed) and Add a page. */
export const pageDotsHTML = (S, cur, I, MAX_PAGES) =>
    `<div class="mk-dots-row"><ol class="mk-dots" aria-label="${esc(I.S("Pages", "Páginas"))}"><li><button type="button" data-mk-go="name" aria-label="${esc(I.S("Cover", "Portada"))}">${bkIcon("book")}</button></li>${S.pages
      .map((p, j) => {
        const done = wordCount(p.text) > 0 || p.narration;
        return `<li><button type="button" data-mk-go="page:${j}" class="${done ? "is-done" : ""}${p.custom ? " is-custom" : ""}"${j === cur ? ' aria-current="step"' : ""} aria-label="${esc(I.S(`Page ${j + 1}${done ? ", started" : ""}${p.custom ? ", your own page" : ""}`, `Página ${j + 1}${done ? ", empezada" : ""}${p.custom ? ", tu propia página" : ""}`))}">${j + 1}</button></li>`;
      })
      .join(
        "",
      )}</ol>${S.pages.length < MAX_PAGES ? `<button type="button" class="btn small mk-add-page" data-mk-add-page>${bkIcon("plus")} ${esc(I.S("Add a page", "Agregar página"))}</button>` : ""}</div>`;

