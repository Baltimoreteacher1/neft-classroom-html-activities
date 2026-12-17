// Quick Builder (/quick-builder): a teacher pastes a word list, checks every meaning, and gets four games to share.
// Everything stays in this browser. Sharing is a file or a link that carries the set itself; nothing is uploaded.
import { pilotCode, engageFlags } from "../engage/flags.js";
import { applyTokens } from "../engage/tokens.js";
import { crumbsHTML } from "../components.js";
import { i18nFor } from "../i18n.js";
import { announce, BASE, ensureStylesheet, html, icon, toHtml } from "../util.js";
import { gameArt } from "./art.js";
import { encodeSet, fileName, fileText, readFile } from "./codec.js";
import { GAMES, gameFit } from "./content.js";
import { GAME_NAMES, WHY_OUT } from "./names.js";
import { parseWordList } from "./parse.js";
import { offPage } from "./play.js";
import { LIMITS, publishSet, reviewDraft, rowNotes } from "./set.js";
import { deleteDraft, keepSet, loadDrafts, newDraft, saveDraft } from "./store.js";

let B = null; // { draft, offers: Map(word -> site definition) }

const ISSUE = {
  w: { empty: ["Type the word.", "Escribe la palabra."], letters: ["Use letters, spaces and hyphens only.", "Usa solo letras, espacios y guiones."], long: ["This word is too long.", "Esta palabra es demasiado larga."], twice: ["This word is on the list twice.", "Esta palabra está dos veces en la lista."], unsafe: ["This word cannot be shared with students.", "Esta palabra no se puede compartir con estudiantes."] },
  d: { empty: ["Write a definition.", "Escribe una definición."], long: [`Keep it under ${LIMITS.def} characters.`, `Usa menos de ${LIMITS.def} caracteres.`], twice: ["Another word has the same definition.", "Otra palabra tiene la misma definición."], same: ["This only repeats the word. Say what it means.", "Esto solo repite la palabra. Di qué significa."], unsafe: ["This text has a link, contact detail or word that cannot be shared.", "Este texto tiene un enlace, un dato de contacto o una palabra que no se puede compartir."] },
  x: { long: [`Keep it under ${LIMITS.example} characters.`, `Usa menos de ${LIMITS.example} caracteres.`], unsafe: ["This text has a link, contact detail or word that cannot be shared.", "Este texto tiene un enlace, un dato de contacto o una palabra que no se puede compartir."] },
};
const NOTE = {
  d: ["The games hide the word inside this definition.", "Los juegos ocultan la palabra dentro de esta definición."],
  x: ["The sentence does not use the word, so only Word Tiles can use it.", "La oración no usa la palabra; solo Fichas de palabras puede usarla."],
};
const pair = (I, p) => I.T(p[0], p[1]);

export async function render(ctx) {
  const I = i18nFor(ctx);
  await ensureStylesheet("quick-builder.css");
  applyTokens();
  const title = I.S("Quick Builder", "Creador rápido");
  if (!(await engageFlags()).quick_builder) return offPage(I, title);
  const drafts = loadDrafts();
  B ||= { draft: newDraft(), offers: new Map() };
  return {
    title,
    html: html`${crumbsHTML([[I.S("Home", "Inicio"), `${BASE}/`], [title, null]])}
      <section class="qb" aria-labelledby="qbT" data-nsr-ignore>
        <header class="qb-top"><h1 id="qbT" tabindex="-1">${title}</h1><p>${I.T("Paste your words. Check the meanings. Share four games.", "Pega tus palabras. Revisa los significados. Comparte cuatro juegos.")}</p></header>
        <section class="qb-paste" aria-labelledby="qbPasteT">
          <h2 id="qbPasteT">${I.T("Your word list", "Tu lista de palabras")}</h2>
          <label for="qbText">${I.T("One word on each line. Add a meaning after a dash and an example after a bar ( | ) if you have them.", "Una palabra por línea. Si los tienes, agrega el significado después de un guion y un ejemplo después de una barra ( | ).")}</label>
          <textarea id="qbText" rows="6" spellcheck="true" maxlength="20000" placeholder="${"habitat - the place where an animal lives | A pond is a good habitat for a frog.\nerosion"}"></textarea>
          <div class="qb-opts">
            <label>${I.T("Grades", "Grados")} <select id="qbBand">${[["2-3", "2–3"], ["3-5", "3–5"], ["6-8", "6–8"]].map(([v, t]) => html`<option value="${v}" ${v === B.draft.band ? "selected" : ""}>${t}</option>`)}</select></label>
            <label>${I.T("Language of the words", "Idioma de las palabras")} <select id="qbLang"><option value="en" ${B.draft.lang === "en" ? "selected" : ""}>English</option><option value="es" ${B.draft.lang === "es" ? "selected" : ""}>Español</option></select></label>
            <button type="button" class="btn btn-primary" data-qb-add>${I.T("Add these words", "Agregar estas palabras")}${icon("arrow-right")}</button>
          </div>
          <p class="qb-note" data-qb-parse role="status"></p>
        </section>
        <div data-qb-work></div>
        <aside class="qb-saved" aria-labelledby="qbSavedT">
          <h2 id="qbSavedT">${I.T("Saved on this device", "Guardados en este dispositivo")}</h2>
          <p class="fine">${I.T("Sets stay in this browser only. Download a file to keep a copy or move it to another computer.", "Los conjuntos se quedan solo en este navegador. Descarga un archivo para guardar una copia o llevarla a otra computadora.")}</p>
          <div data-qb-list>${savedHTML(I, drafts)}</div>
          <p class="row-actions"><label class="btn qs-file"><input type="file" accept=".json,application/json" data-qb-import />${icon("library")}<span>${I.T("Open a set file", "Abrir un archivo")}</span></label>
          <button type="button" class="btn ghost" data-qb-new>${I.T("Start a new set", "Empezar un conjunto nuevo")}</button></p>
        </aside>
      </section>`,
  };
}

const savedHTML = (I, drafts) =>
  drafts.length
    ? html`<ul>${drafts.map((d) => html`<li><button type="button" class="qb-open" data-qb-open="${d.key}" ${d.key === B?.draft.key ? "aria-current=true" : ""}><strong>${d.title || I.S("Untitled set", "Conjunto sin título")}</strong><span>${I.T(`${d.words.length} words`, `${d.words.length} palabras`)}</span></button><button type="button" class="btn small ghost" data-qb-del="${d.key}" aria-label="${I.S("Delete", "Eliminar")}: ${d.title || I.S("Untitled set", "Conjunto sin título")}">${I.T("Delete", "Eliminar")}</button></li>`)}</ul>`
    : html`<p>${I.T("Nothing saved yet.", "Todavía no hay nada guardado.")}</p>`;

const fieldIssue = (I, row, issue, notes, f, i) => {
  const code = issue[f];
  if (code) return html`<span class="qb-bad" id="qb-${f}-${i}">${icon("help")}${pair(I, ISSUE[f][code])}</span>`;
  return notes[f] ? html`<span class="qb-tip" id="qb-${f}-${i}">${pair(I, NOTE[f])}</span>` : "";
};

function rowHTML(I, row, i, issue) {
  const notes = rowNotes(row);
  const offer = issue.d === "empty" ? B.offers.get(row.w.toLowerCase()) : "";
  const state = issue.w || issue.d || issue.x ? "fix" : issue.confirm ? "ask" : "ok";
  const told = (f) => (issue[f] || notes[f] ? `qb-${f}-${i}` : "");
  return html`<li class="qb-row is-${state}" data-row="${i}">
    <div class="qb-cell qb-word"><label for="qbW${i}">${I.T(`Word ${i + 1}`, `Palabra ${i + 1}`)}</label><input id="qbW${i}" data-f="w" value="${row.w}" maxlength="60" autocomplete="off" lang="${B.draft.lang}" aria-invalid="${String(Boolean(issue.w))}" data-desc="${told("w")}" /><div data-slot="w${i}">${fieldIssue(I, row, issue, notes, "w", i)}</div></div>
    <div class="qb-cell"><label for="qbD${i}">${I.T("Definition", "Definición")}</label><textarea id="qbD${i}" data-f="d" rows="2" maxlength="400" lang="${B.draft.lang}" aria-invalid="${String(Boolean(issue.d))}" data-desc="${told("d")}">${row.d}</textarea><div data-slot="d${i}">${fieldIssue(I, row, issue, notes, "d", i)}</div>
      <div data-slot="o${i}">${offer ? html`<div class="qb-offer"><p><strong>${I.T("From this site's glossary:", "Del glosario de este sitio:")}</strong> <span lang="${B.draft.lang}">${offer}</span></p><button type="button" class="btn small" data-qb-use="${i}" aria-label="${I.S(`Use this definition for ${row.w}`, `Usar esta definición para ${row.w}`)}">${I.T("Use this definition", "Usar esta definición")}</button></div>` : ""}</div></div>
    <div class="qb-cell"><label for="qbX${i}">${I.T("Example sentence (optional)", "Oración de ejemplo (opcional)")}</label><textarea id="qbX${i}" data-f="x" rows="2" maxlength="400" lang="${B.draft.lang}" aria-invalid="${String(Boolean(issue.x))}" data-desc="${told("x")}">${row.x}</textarea><div data-slot="x${i}">${fieldIssue(I, row, issue, notes, "x", i)}</div></div>
    <div class="qb-cell qb-do" data-slot="do${i}">
      ${state === "ok" ? html`<span class="qb-ok">${icon("check")}${I.T("Checked", "Revisada")}</span>` : state === "ask" ? html`<button type="button" class="btn small btn-primary" data-qb-ok="${i}" aria-label="${I.S(`The definition of ${row.w} is right`, `La definición de ${row.w} es correcta`)}">${icon("check")}${I.T("It is right", "Es correcta")}</button>` : html`<span class="qb-todo">${I.T("Needs you", "Falta algo")}</span>`}
      <button type="button" class="btn small ghost" data-qb-cut="${i}" aria-label="${I.S(`Remove ${row.w || `word ${i + 1}`}`, `Quitar ${row.w || `palabra ${i + 1}`}`)}">${I.T("Remove", "Quitar")}</button>
    </div>
  </li>`;
}

/** The words that still need the teacher, in one sentence. */
function statusText(I, r) {
  if (r.count === "few") return I.T(`Add at least ${LIMITS.min} words to make the games.`, `Agrega al menos ${LIMITS.min} palabras para crear los juegos.`);
  if (r.count === "many") return I.T(`A set holds ${LIMITS.max} words. Remove ${B.draft.words.length - LIMITS.max}.`, `Un conjunto tiene hasta ${LIMITS.max} palabras. Quita ${B.draft.words.length - LIMITS.max}.`);
  const fix = r.rows.filter((x) => x.w || x.d || x.x).length;
  const ask = r.rows.filter((x) => x.confirm && !x.w && !x.x).length;
  if (fix) return fix === 1 ? I.T("1 word still needs you.", "Falta completar 1 palabra.") : I.T(`${fix} words still need you.`, `Falta completar ${fix} palabras.`);
  if (ask) return ask === 1 ? I.T("Read 1 definition and say it is right.", "Lee 1 definición y confirma que es correcta.") : I.T(`Read ${ask} definitions and say they are right.`, `Lee ${ask} definiciones y confirma que son correctas.`);
  if (r.title) return I.T("Change the name of the set. It cannot be shared as it is.", "Cambia el nombre del conjunto. Así no se puede compartir.");
  return I.T("Every definition is checked. Your games are ready.", "Todas las definiciones están revisadas. Tus juegos están listos.");
}

function gamesHTML(I, ready) {
  const fits = GAMES.map((g) => gameFit(g, B.draft));
  return html`<ul class="qb-games">${fits.map((f) => {
    const n = f.used.length;
    return html`<li class="qb-game is-${GAME_NAMES[f.game].color}${f.ready ? "" : " is-off"}">${gameArt(f.game, B.draft)}<div><h3>${pair(I, GAME_NAMES[f.game].name)}</h3>
      <p>${f.ready ? I.T(`${n} of ${B.draft.words.length} words`, `${n} de ${B.draft.words.length} palabras`) : I.T("No word fits this game yet", "Ninguna palabra sirve todavía para este juego")}</p>
      ${f.out.length ? html`<details><summary>${f.out.length === 1 ? I.T("1 word left out", "1 palabra fuera") : I.T(`${f.out.length} words left out`, `${f.out.length} palabras fuera`)}</summary><ul>${f.out.map((o) => html`<li><strong lang="${B.draft.lang}">${o.w}</strong> ${pair(I, WHY_OUT[o.why])}</li>`)}</ul></details>` : ""}</div></li>`;
  })}</ul>${ready ? "" : html`<p class="fine">${I.T("You can try the games after every definition is checked.", "Puedes probar los juegos cuando todas las definiciones estén revisadas.")}</p>`}`;
}

function workHTML(I) {
  const d = B.draft;
  if (!d.words.length) return "";
  const r = reviewDraft(d);
  const ask = r.rows.filter((x) => x.confirm && !x.w && !x.x).length;
  const done = r.rows.filter((x) => !Object.keys(x).length).length;
  return html`<section class="qb-check" aria-labelledby="qbCheckT">
      <div class="qb-check-top"><h2 id="qbCheckT" tabindex="-1">${I.T("Check the words", "Revisa las palabras")}</h2>
        <label class="qb-name">${I.T("Name of the set", "Nombre del conjunto")} <input id="qbTitle" value="${d.title}" maxlength="${LIMITS.title}" autocomplete="off" placeholder="${I.S("Week 14 science words", "Palabras de ciencias, semana 14")}" /></label></div>
      <div class="qb-status" data-slot="status"><span class="qb-meter" aria-hidden="true"><i style="width:${(done / d.words.length) * 100}%"></i></span><p data-qb-status>${statusText(I, r)}</p>${ask > 1 ? html`<button type="button" class="btn small" data-qb-all>${icon("check")}${I.T(`I read all ${ask}. They are right.`, `Leí las ${ask}. Son correctas.`)}</button>` : ""}</div>
      <ol class="qb-rows">${d.words.map((row, i) => rowHTML(I, row, i, r.rows[i]))}</ol>
      <button type="button" class="btn" data-qb-more>${I.T("Add one word", "Agregar una palabra")}</button>
    </section>
    <section class="qb-out" aria-labelledby="qbOutT">
      <h2 id="qbOutT">${I.T("Your games", "Tus juegos")}</h2>
      <div data-slot="games">${gamesHTML(I, r.ready)}</div>
      <div class="qb-share" data-slot="share">
        <button type="button" class="btn btn-primary btn-big" data-qb-link aria-disabled="${String(!r.ready)}">${I.T("Copy the student link", "Copiar el enlace para estudiantes")}</button>
        <button type="button" class="btn btn-big" data-qb-file aria-disabled="${String(!r.ready)}">${icon("download")}${I.T("Download the file", "Descargar el archivo")}</button>
        <button type="button" class="btn btn-big" data-qb-try aria-disabled="${String(!r.ready)}">${icon("play")}${I.T("Try the games", "Probar los juegos")}</button>
      </div>
      <p class="qb-linkout" data-qb-out role="status"></p>
      <p class="fine">${I.T("The link holds the whole set, so it is long. Post it in your class page or send the file. Students need no account.", "El enlace lleva todo el conjunto, por eso es largo. Publícalo en la página de tu clase o envía el archivo. Los estudiantes no necesitan cuenta.")}</p>
    </section>`;
}

/** Definitions this site already has, offered and never filled in. English or Spanish side, by the set's language. */
async function findOffers(redraw) {
  const missing = B.draft.words.filter((r) => r.w && !r.d && !B.offers.has(r.w.toLowerCase()));
  if (!missing.length) return;
  const es = B.draft.lang === "es";
  try {
    const { terms } = await (await fetch(`${BASE}/content/glossary.json`)).json();
    const by = new Map(terms.map((t) => [String(es ? t.es : t.term).toLowerCase(), es ? t.esDef : t.def]));
    for (const r of missing) B.offers.set(r.w.toLowerCase(), by.get(r.w.toLowerCase()) || "");
    if (missing.some((r) => B.offers.get(r.w.toLowerCase()))) redraw();
  } catch {
    /* offline: the teacher writes the definition */
  }
}

export function mount(root, ctx) {
  const I = i18nFor(ctx);
  const work = root.querySelector("[data-qb-work]");
  if (!work || !B) return;
  const list = root.querySelector("[data-qb-list]");
  const save = () => {
    if (!B.draft.words.length) return;
    if (saveDraft(B.draft) === false) announce(I.S("This device is full. Delete a saved set or download this one.", "Este dispositivo está lleno. Elimina un conjunto guardado o descarga este."), { tone: "warn" });
    list.innerHTML = toHtml(savedHTML(I, loadDrafts()));
  };
  const draw = (focus) => {
    work.innerHTML = toHtml(workHTML(I));
    for (const el of work.querySelectorAll("[data-desc]")) if (el.dataset.desc) el.setAttribute("aria-describedby", el.dataset.desc);
    if (focus) (work.querySelector(focus) || work.querySelector("#qbCheckT"))?.focus();
  };
  const changed = (focus) => {
    save();
    draw(focus);
  };
  // While the teacher types, only the messages and buttons around the fields change. The fields themselves stay, so
  // focus, the cursor and a click that is already on its way are never lost.
  const patch = () => {
    const next = document.createElement("div");
    next.innerHTML = toHtml(workHTML(I));
    for (const el of next.querySelectorAll("[data-slot]")) {
      const now = work.querySelector(`[data-slot="${el.dataset.slot}"]`);
      if (now && now.innerHTML !== el.innerHTML) now.innerHTML = el.innerHTML;
    }
    for (const el of next.querySelectorAll("[data-row]")) work.querySelector(`[data-row="${el.dataset.row}"]`).className = el.className;
    for (const el of next.querySelectorAll("[data-desc]")) {
      const now = work.querySelector(`#${el.id}`);
      now.setAttribute("aria-invalid", el.getAttribute("aria-invalid"));
      if (el.dataset.desc) now.setAttribute("aria-describedby", el.dataset.desc);
      else now.removeAttribute("aria-describedby");
    }
  };
  const load = (draft) => {
    B = { draft, offers: new Map() };
    root.querySelector("#qbBand").value = draft.band;
    root.querySelector("#qbLang").value = draft.lang;
  };
  draw();
  void findOffers(patch);

  async function act(b, d) {
    const data = b.dataset;
    if (data.qbAdd !== undefined) {
      const box = root.querySelector("#qbText");
      const out = root.querySelector("[data-qb-parse]");
      const { rows, repeated, cut } = parseWordList(box.value);
      if (!rows.length) {
        out.textContent = I.S("Paste or type some words first.", "Primero pega o escribe algunas palabras.");
        box.focus();
        return;
      }
      const have = new Set(d.words.map((r) => r.w.toLowerCase()));
      const fresh = rows.filter((r) => !have.has(r.w.toLowerCase()));
      const again = [...repeated, ...rows.filter((r) => have.has(r.w.toLowerCase())).map((r) => r.w)];
      // A pasted meaning is the teacher's, but it still waits for the teacher's OK: a paste can split in the wrong place.
      d.words.push(...fresh.map((r) => ({ ...r, ok: false })));
      box.value = "";
      out.textContent = [
        I.S(fresh.length === 1 ? "1 word added." : `${fresh.length} words added.`, fresh.length === 1 ? "Se agregó 1 palabra." : `Se agregaron ${fresh.length} palabras.`),
        again.length ? I.S(`Already on the list: ${again.join(", ")}.`, `Ya estaban en la lista: ${again.join(", ")}.`) : "",
        cut ? I.S(`${cut} lines were left out because the list is too long.`, `Quedaron fuera ${cut} líneas porque la lista es muy larga.`) : "",
      ].filter(Boolean).join(" ");
      changed("#qbCheckT");
      void findOffers(patch);
    } else if (data.qbOk !== undefined) {
      const i = Number(data.qbOk);
      d.words[i].ok = true;
      const next = reviewDraft(d).rows.findIndex((x, n) => n > i && x.confirm);
      changed(next >= 0 ? `[data-qb-ok="${next}"]` : "[data-qb-link]");
      announce(toPlain(statusText({ ...I, T: I.S }, reviewDraft(d))), { toast: false });
    } else if (data.qbAll !== undefined) {
      const { rows } = reviewDraft(d);
      d.words.forEach((r, i) => {
        if (rows[i].confirm) r.ok = true;
      });
      changed("#qbOutT");
      announce(toPlain(statusText({ ...I, T: I.S }, reviewDraft(d))), { toast: false });
      work.querySelector("[data-qb-link]")?.focus();
    } else if (data.qbUse !== undefined) {
      const i = Number(data.qbUse);
      Object.assign(d.words[i], { d: B.offers.get(d.words[i].w.toLowerCase()) || "", ok: true });
      changed(`#qbD${i}`);
    } else if (data.qbCut !== undefined) {
      const i = Number(data.qbCut);
      d.words.splice(i, 1);
      if (d.words.length) changed(`[data-qb-cut="${Math.min(i, d.words.length - 1)}"]`);
      else {
        deleteDraft(d.key);
        list.innerHTML = toHtml(savedHTML(I, loadDrafts()));
        draw();
        root.querySelector("#qbText").focus();
      }
    } else if (data.qbMore !== undefined) {
      d.words.push({ w: "", d: "", x: "", ok: false });
      changed(`#qbW${d.words.length - 1}`);
    } else if (data.qbOpen !== undefined) {
      const draft = loadDrafts().find((x) => x.key === data.qbOpen);
      if (!draft) return;
      load(draft);
      list.innerHTML = toHtml(savedHTML(I, loadDrafts()));
      draw("#qbCheckT");
      void findOffers(patch);
    } else if (data.qbDel !== undefined) {
      if (!b.dataset.sure) {
        b.dataset.sure = "1";
        b.textContent = I.S("Delete for good?", "¿Eliminar para siempre?");
        b.removeAttribute("aria-label");
        announce(b.textContent, { toast: false });
        return;
      }
      deleteDraft(data.qbDel);
      if (data.qbDel === d.key) load(newDraft());
      list.innerHTML = toHtml(savedHTML(I, loadDrafts()));
      draw();
      root.querySelector("#qbSavedT").tabIndex = -1;
      root.querySelector("#qbSavedT").focus();
      announce(I.S("Set deleted.", "Conjunto eliminado."));
    } else if (data.qbNew !== undefined) {
      load(newDraft({ band: d.band, lang: d.lang }));
      list.innerHTML = toHtml(savedHTML(I, loadDrafts()));
      draw();
      root.querySelector("#qbText").focus();
    } else if (data.qbLink !== undefined || data.qbFile !== undefined || data.qbTry !== undefined) {
      const review = reviewDraft(d);
      const set = publishSet(d, I.S("Word set", "Conjunto de palabras"));
      if (!set) {
        // Never a dead button: say what is missing and go there.
        const i = review.rows.findIndex((x) => Object.keys(x).length);
        announce(toPlain(statusText({ ...I, T: I.S }, review)), { tone: "warn" });
        const f = ["w", "d", "x"].find((k) => review.rows[i]?.[k]);
        work.querySelector(i < 0 ? "#qbTitle" : f ? `#qb${f.toUpperCase()}${i}` : `[data-qb-ok="${i}"]`)?.focus();
        return;
      }
      if (data.qbTry !== undefined) {
        keepSet(set);
        ctx.navigate(`${BASE}/quick-set/${set.id}`);
        return;
      }
      const out = work.querySelector("[data-qb-out]");
      if (data.qbFile !== undefined) {
        const url = URL.createObjectURL(new Blob([fileText(set)], { type: "application/json" }));
        Object.assign(document.createElement("a"), { href: url, download: fileName(set) }).click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        out.textContent = I.S("File downloaded. Students open it on the word set page.", "Archivo descargado. Los estudiantes lo abren en la página del conjunto de palabras.");
        return;
      }
      const url = `${location.origin}${BASE}/quick-set${pilotCode() ? "?pilot=pilot-builder" : ""}#s=${await encodeSet(set)}`;
      let copied = true;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        copied = false;
      }
      out.replaceChildren(
        Object.assign(document.createElement("span"), { textContent: copied ? I.S("Link copied. ", "Enlace copiado. ") : I.S("Copy this link: ", "Copia este enlace: ") }),
        Object.assign(document.createElement("a"), { href: url, target: "_blank", rel: "noopener", textContent: copied ? I.S("Open it as a student", "Abrirlo como estudiante") : url }),
      );
    }
  }
  root.querySelector(".qb").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b && [...Object.keys(b.dataset)].some((k) => k.startsWith("qb"))) void act(b, B.draft);
  });
  root.querySelector(".qb").addEventListener("change", async (e) => {
    const t = e.target;
    const d = B.draft;
    if (t.id === "qbBand") d.band = t.value;
    else if (t.id === "qbLang") {
      d.lang = t.value;
      B.offers = new Map();
      void findOffers(patch);
    } else if (t.matches("[data-qb-import]")) {
      const set = await readFile(t.files?.[0]);
      t.value = "";
      if (!set) {
        announce(I.S("That is not a word set file this page can open.", "Esta página no puede abrir ese archivo."), { tone: "warn" });
        return;
      }
      // A file is somebody's text: every definition waits for this teacher's OK.
      load(newDraft({ title: set.title, band: set.band, lang: set.lang, words: set.words.map((r) => ({ ...r, ok: false })) }));
      changed("#qbCheckT");
      announce(I.S("Set opened. Read each definition before you share it.", "Conjunto abierto. Lee cada definición antes de compartirlo."));
      return;
    } else if (!t.dataset.f && t.id !== "qbTitle") return;
    if (d.words.length) {
      save();
      patch();
      void findOffers(patch);
    }
  });
  root.querySelector(".qb").addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "qbTitle") B.draft.title = t.value.replace(/\s+/g, " ").trimStart();
    if (!t.dataset.f) return;
    const row = B.draft.words[Number(t.closest("[data-row]").dataset.row)];
    row[t.dataset.f] = t.value.replace(/\s+/g, " ").trim();
    work.querySelector("[data-qb-out]").replaceChildren(); // a link made before this change is an older set
    // Writing a definition here is the teacher's own check of it. A new word needs its meaning read again.
    if (t.dataset.f === "d") row.ok = Boolean(row.d);
    if (t.dataset.f === "w") row.ok = false;
    patch();
  });
}
const toPlain = (v) => (typeof v === "string" ? v : toHtml(v).replace(/<[^>]+>/g, " "));

export function unmount() {
  B = null;
}
