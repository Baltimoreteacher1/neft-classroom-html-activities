// An original short-story loop: try vocabulary, read in context, keep useful words, then revisit them.
// Interaction reference: the public Unedo App Store listing (id6503170902); all stories, illustrations and code here are original.
import { discoveryStories } from "../content/daily-discovery.js";
import { i18nFor } from "../i18n.js";
import { canSpeak, speak, stop } from "../speech.js";
import { BASE, ensureStylesheet, html, raw, safeJson, storage, toHtml } from "../util.js";

const CONFIG = Object.freeze({ key: "accessPracticeLab:v1:dailyDiscovery:", version: 1 });
const wordKey = (story, word) => `${story.id}:${word.id}`;
const storyHref = (story, band) => `${BASE}/daily-discovery/${story.id}?grades=${encodeURIComponent(band)}`;
const storyWords = (stories) => stories.flatMap((story) => story.words.map((word) => ({ ...word, key: wordKey(story, word), story })));
const plainStory = (story) => story.text.replace(/\[\[|\]\]/g, "");

function readState(band, stories) {
  const old = safeJson(storage.get(CONFIG.key + band), {}) || {};
  const validWords = new Set(storyWords(stories).map((word) => word.key));
  const list = (value, allowed) => Array.isArray(value) ? [...new Set(value.filter((id) => allowed.has(id)))] : [];
  const storyIds = new Set(stories.map((story) => story.id));
  return {
    saved: list(old.saved, validWords),
    opened: list(old.opened, storyIds),
    finished: list(old.finished, storyIds),
    matched: Object.fromEntries(stories.map((story) => [story.id, list(old.matched?.[story.id], new Set(story.words.map((word) => word.id)))])),
    review: Object.fromEntries([...validWords].filter((key) => ["remember", "again"].includes(old.review?.[key])).map((key) => [key, old.review[key]])),
  };
}

function selectedStory(ctx, stories) {
  const date = new Date();
  const dayNumber = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return stories.find((story) => story.id === ctx.route.id) || stories[((dayNumber % stories.length) + stories.length) % stories.length];
}

function sceneHTML(scene) {
  const art = {
    garden: '<path d="M45 240V100L155 30l110 70v140Z" fill="#dceee7" stroke="#247b83" stroke-width="5"/><path d="M45 100h220M155 30v210m-55-175v175m110-175v175" fill="none" stroke="#247b83" stroke-width="4"/><path d="m85 285 158-41 111 46-157 48Z" fill="#17324d"/><path d="M85 285v25l112 52v-24m0 0 157-48v26l-157 46" fill="#247b83"/><path d="M160 281v-68m0 35q-40-3-35-38 35 0 35 38m0-19q34 0 32-35-32 3-32 35m86 38v-73m0 35q-38-3-34-36 34 0 34 36m0-21q34-1 31-35-31 2-31 35" fill="#1fa6a2" stroke="#17324d" stroke-width="3"/>',
    harbor: '<path d="M0 220q130-28 260 0t260 0v180H0Z" fill="#1fa6a2"/><path d="M85 230 100 80h55l18 150Z" fill="#f3f7fb"/><path d="M95 80V43h65v37Z" fill="#f2c15b"/><path d="M85 43 127 15l43 28Z" fill="#17324d"/><path d="M98 148h61l4 29H95Z" fill="#247b83"/><path d="m283 257 160 0-26 34H312Z" fill="#17324d"/><path d="M361 121v136" stroke="#f3f7fb" stroke-width="4"/><path d="m370 132 0 108 71 0Z" fill="#f3f7fb"/><path d="m352 164 0 76h-50Z" fill="#f2c15b"/><path d="m0 347 179-78 239 131H0Z" fill="#dceee7"/><path d="M33 263h45m130 14h49m160 50h50M125 358h40m310-93h35" stroke="#b6e1d8" stroke-width="3"/>',
    school: '<path d="M62 267V118l166-64 166 64v149Z" fill="#f3f7fb"/><path d="M48 118 228 42l180 76Z" fill="#247b83"/><path d="M93 143h50v60H93Zm82 0h50v60h-50Zm82 0h50v60h-50Zm82 0h28v60h-28Z" fill="#b6e1d8"/><path d="M178 267v-43h93v43" fill="#17324d"/><path d="m101 312 99-35 100 35-100 35Z" fill="#f2c15b"/><path d="M101 312v21l99 38v-24m0 0 100-35v21l-100 38" fill="#c5a047"/><path d="M201 280v63" stroke="#bd8930" stroke-width="4"/><path d="M373 333V224m0 55q-60-11-52-66 48 0 52 66m0-20q56-7 48-61-48 1-48 61" fill="#1fa6a2" stroke="#247b83" stroke-width="4"/>',
  };
  return html`<svg viewBox="0 0 520 400" width="520" height="400" aria-hidden="true" focusable="false"><rect width="520" height="400" rx="24" fill="#e7efe6"/><circle cx="425" cy="70" r="37" fill="#f2c15b"/><path d="M0 282Q120 234 260 273t260-8V400H0Z" fill="#b6e1d8"/>${raw(art[scene] || art.school)}</svg>`;
}

function puzzleHTML(I, story, state, ui) {
  const matched = state.matched[story.id];
  return html`<div class="dd-puzzle-heading"><div><span class="dd-small">${I.T("Before the story", "Antes de la historia")}</span><h2 id="ddPuzzleTitle">${I.T("Three words to open a story", "Tres palabras para abrir una historia")}</h2></div><span class="dd-pairs">${I.T(`${matched.length} of 3 pairs`, `${matched.length} de 3 parejas`)}</span></div>
    <p>${I.T("Choose a word, then choose its meaning. Take a guess; you can try again.", "Elija una palabra y después su significado. Pruebe una idea; puede volver a intentarlo.")}</p>
    <div class="dd-match-grid"><div class="dd-match-column" role="group" aria-label="${I.S("Words", "Palabras")}">${story.words.map((word) => html`<button type="button" class="dd-match-word ${matched.includes(word.id) ? "is-matched" : ""}" data-dd-word="${word.id}" aria-pressed="${ui.selected === word.id}" ${matched.includes(word.id) ? raw("disabled") : ""} lang="en">${word.term}${matched.includes(word.id) ? html`<span aria-hidden="true">✓</span>` : ""}</button>`)}</div>
    <div class="dd-match-column" role="group" aria-label="${I.S("Meanings", "Significados")}">${[2, 0, 1].map((index) => story.words[index]).map((word) => html`<button type="button" class="dd-match-meaning ${matched.includes(word.id) ? "is-matched" : ""}" data-dd-meaning="${word.id}" ${matched.includes(word.id) ? raw("disabled") : ""} lang="en">${I.TARGET(word.definition, word.esDefinition)}${matched.includes(word.id) ? html`<span aria-hidden="true">✓</span>` : ""}</button>`)}</div></div>
    <div class="dd-puzzle-actions"><button type="button" class="btn btn-primary" data-dd-open>${matched.length === 3 ? I.T("Read the story", "Leer la historia") : I.T("Read the story now", "Leer la historia ahora")}</button><button type="button" class="dd-text-button" data-dd-hint>${I.T("Help me make a match", "Ayúdeme a encontrar una pareja")}</button></div><p class="dd-small">${I.T("The story is always available. You can return to the word puzzle later.", "La historia siempre está disponible. Puede volver al juego de palabras después.")}</p>`;
}

function inlineStory(story) {
  return story.text.split(/(\[\[[^\]]+\]\])/g).map((part) => {
    const match = /^\[\[([^\]]+)\]\]$/.exec(part);
    if (!match) return part;
    const word = story.words.find((item) => item.term === match[1]);
    return word ? html`<button type="button" class="dd-inline-word" data-dd-inspect="${wordKey(story, word)}" aria-label="${word.term}: definition / definición">${word.term}</button>` : match[1];
  });
}

function definitionHTML(I, word, state) {
  if (!word) return html`<div class="dd-word-empty"><span aria-hidden="true">Aa</span><h3>${I.T("A word worth a closer look", "Una palabra para mirar de cerca")}</h3><p>${I.T("Tap an underlined word in the story for its meaning and an example. Keep the words you want to revisit.", "Toque una palabra subrayada para ver su significado y un ejemplo. Guarde las palabras que quiera repasar.")}</p></div>`;
  const saved = state.saved.includes(word.key);
  return html`<span class="dd-small">${I.T("From", "De")} ${I.TARGET(word.story.title, word.story.esTitle)}</span><h3 id="ddWordTitle" tabindex="-1" lang="en">${word.term}</h3><p lang="en">${I.TARGET(word.definition, word.esDefinition)}</p><blockquote lang="en">${I.TARGET(word.example, word.esExample)}</blockquote><div class="dd-word-actions"><button type="button" class="dd-text-button" data-dd-say="${word.term}">${I.T("Hear the word", "Escuchar la palabra")}</button><button type="button" class="dd-text-button" data-dd-back>${I.T("Back to reading", "Volver a leer")}</button><button type="button" class="btn" data-dd-save="${word.key}" aria-pressed="${saved}">${saved ? I.T("Word saved", "Palabra guardada") : I.T("Save this word", "Guardar esta palabra")}</button></div>`;
}

function pocketHTML(I, state, allWords, ui) {
  const saved = state.saved.map((key) => allWords.find((word) => word.key === key)).filter(Boolean);
  const card = saved[ui.reviewIndex % Math.max(1, saved.length)];
  return html`<section class="dd-pocket" aria-labelledby="ddPocketTitle"><div class="dd-pocket-heading"><div><span class="dd-small">${I.T("From your stories", "De sus historias")}</span><h2 id="ddPocketTitle" tabindex="-1">${I.T("Your word pocket", "Su bolsillo de palabras")}</h2><p>${I.T("Keep useful words here. Your choices stay on this device.", "Guarde aquí palabras útiles. Sus elecciones quedan en este dispositivo.")}</p></div><button type="button" class="btn" data-dd-export ${saved.length ? "" : raw("disabled")}>${I.T("Download my words", "Descargar mis palabras")}</button></div>
    ${card ? html`<div class="dd-review"><div><p class="dd-small">${I.T(`Word ${ui.reviewIndex % saved.length + 1} of ${saved.length}`, `Palabra ${ui.reviewIndex % saved.length + 1} de ${saved.length}`)}</p><h3 lang="en">${card.term}</h3><p>${I.T("Think of its meaning, then turn the card over.", "Piense en su significado y después dé la vuelta a la tarjeta.")}</p><button type="button" class="btn" data-dd-flip aria-expanded="${ui.flipped}">${ui.flipped ? I.T("Hide the meaning", "Ocultar el significado") : I.T("Show the meaning", "Mostrar el significado")}</button></div>
      <div class="dd-review-answer">${ui.flipped ? html`<p lang="en">${I.TARGET(card.definition, card.esDefinition)}</p><p lang="en">${I.TARGET(card.example, card.esExample)}</p><div class="dd-word-actions"><button type="button" class="btn btn-primary" data-dd-review="remember" data-dd-key="${card.key}">${I.T("I remembered", "Lo recordé")}</button><button type="button" class="btn" data-dd-review="again" data-dd-key="${card.key}">${I.T("Revisit this word", "Repasar esta palabra")}</button></div>` : html`<span class="dd-review-pattern" aria-hidden="true">? · Aa · ?</span>`}</div></div>
      <p class="dd-review-note">${I.T("These are your own reminders, not a vocabulary score.", "Estos son sus propios recordatorios, no una puntuación de vocabulario.")}</p><div class="dd-saved-words">${saved.map((word) => html`<div><button type="button" class="dd-text-button" data-dd-pocket-word="${word.key}" lang="en">${word.term}</button>${state.review[word.key] ? html`<span class="dd-small">${state.review[word.key] === "again" ? I.T("Marked to revisit", "Marcada para repasar") : I.T("Marked remembered", "Marcada como recordada")}</span>` : ""}<button type="button" class="dd-remove" data-dd-remove="${word.key}" aria-label="${I.S(`Remove ${word.term}`, `Quitar ${word.term}`)}">${I.T("Remove", "Quitar")}</button></div>`)}</div>` : html`<p class="dd-empty-pocket">${I.T("Save an underlined word in the story to start your pocket.", "Guarde una palabra subrayada de la historia para empezar su bolsillo.")}</p>`}</section>`;
}

export async function render(ctx) {
  await ensureStylesheet("daily-discovery.css");
  const I = i18nFor(ctx), stories = discoveryStories(ctx.band), story = selectedStory(ctx, stories), state = readState(ctx.band, stories);
  if (!ctx.route.grades) return { title: I.S("Daily Discovery", "Descubrimiento del día"), html: html`<div class="dd-root"><section class="dd-grade-choice"><p class="dd-small">${I.T("Daily Discovery", "Descubrimiento del día")}</p><h1>${I.T("Choose your grade. Find your next story.", "Elija su grado. Encuentre su próxima historia.")}</h1><p>${I.T("Each grade has its own short stories and word puzzles. Younger readers can listen with an adult.", "Cada grado tiene sus propias historias cortas y juegos de palabras. Los primeros lectores pueden escuchar con una persona adulta.")}</p><div class="dd-grade-links">${[["K", "Kindergarten", "Kínder"], ["1", "Grade 1", "Grado 1"], ["2-3", "Grades 2–3", "Grados 2–3"], ["3-5", "Grades 4–5", "Grados 4–5"], ["6-8", "Grades 6–8", "Grados 6–8"]].map(([band, en, es]) => html`<a class="btn btn-primary" href="${BASE}/daily-discovery${ctx.route.id ? `/${encodeURIComponent(ctx.route.id)}` : ""}?grades=${band}">${I.T(en, es)}</a>`)}</div></section></div>` };
  const open = state.opened.includes(story.id) || state.matched[story.id].length === 3;
  return { title: I.S("Daily Discovery", "Descubrimiento del día"), html: html`<div class="dd-root" data-daily-discovery><header class="dd-heading"><div><p class="dd-small">${I.T("Daily Discovery", "Descubrimiento del día")}</p><h1>${I.T("A few words. A new way into a story.", "Unas palabras. Otra forma de entrar en una historia.")}</h1><p>${I.T("A different pick rotates from this story collection each day. Every story stays open in the archive.", "Cada día rota una selección de esta colección. Todas las historias siguen disponibles en el archivo.")}</p></div><a href="#ddPocketTitle" class="dd-pocket-link">${I.T("My word pocket", "Mi bolsillo de palabras")}</a></header>
    <section class="dd-story-intro"><div class="dd-story-art">${sceneHTML(story.scene)}</div><div><p class="dd-story-label">${I.T(ctx.route.id ? "From the story collection" : "Today's story pick", ctx.route.id ? "De la colección de historias" : "La selección de hoy")}</p><h2>${I.TARGET(story.title, story.esTitle)}</h2><p>${I.T("An original fictional story for your grade. Listen, read, and collect words you want to use.", "Una historia original de ficción para su grado. Escuche, lea y guarde palabras que quiera usar.")}</p><p class="dd-small">${I.T("Change your grade in the menu for different stories. Early readers can listen with an adult.", "Cambie de grado en el menú para ver otras historias. Los primeros lectores pueden escuchar con una persona adulta.")}</p></div></section>
    <section class="dd-puzzle" data-dd-puzzle aria-labelledby="ddPuzzleTitle">${puzzleHTML(I, story, state, { selected: "" })}</section>
    <p class="dd-status" data-dd-status role="status" aria-live="polite"></p>
    <section class="dd-reading" data-dd-reading ${open ? "" : raw("hidden")} aria-labelledby="ddStoryTitle"><article class="dd-story"><div class="dd-reading-title"><h2 id="ddStoryTitle" tabindex="-1">${I.TARGET(story.title, story.esTitle)}</h2><div class="dd-word-actions"><button type="button" class="dd-text-button" data-dd-say="${plainStory(story)}">${I.T("Listen to the story", "Escuchar la historia")}</button><button type="button" class="dd-text-button" data-dd-stop>${I.T("Stop audio", "Detener audio")}</button></div></div><p class="dd-story-text" lang="en">${inlineStory(story)}</p><details class="dd-story-support"><summary>${I.T("Spanish story support", "Apoyo de la historia en español")}</summary><p lang="es">${story.esText}</p></details><div class="dd-talk-prompt"><h3>${I.T("Tell someone what you think", "Cuéntele a alguien lo que piensa")}</h3><p lang="en">${I.TARGET(story.question, story.esQuestion)}</p><p class="dd-small">${I.T("You can start with: I think… because the story says…", "Puede empezar con: Pienso que… porque la historia dice…")}</p></div><button type="button" class="btn btn-primary" data-dd-finish>${state.finished.includes(story.id) ? I.T("Reading finished on this device", "Lectura terminada en este dispositivo") : I.T("I finished reading", "Terminé de leer")}</button></article><aside class="dd-definition" data-dd-definition aria-label="${I.S("Word meaning", "Significado de la palabra")}">${definitionHTML(I, null, state)}</aside></section>
    <div data-dd-pocket>${pocketHTML(I, state, storyWords(stories), { reviewIndex: 0, flipped: false })}</div>
    <section class="dd-archive" aria-labelledby="ddArchiveTitle"><h2 id="ddArchiveTitle">${I.T("The story shelf", "El estante de historias")}</h2><p>${I.T("No waiting or locked stories. Pick any story, any time.", "Sin esperas ni historias bloqueadas. Elija cualquier historia cuando quiera.")}</p><nav aria-label="${I.S("Story collection", "Colección de historias")}">${stories.map((item) => html`<a href="${storyHref(item, ctx.band)}" ${item.id === story.id ? raw('aria-current="page"') : ""}><span>${I.TARGET(item.title, item.esTitle)}</span><small>${state.finished.includes(item.id) ? I.T("Reading finished", "Lectura terminada") : I.T("Read this story", "Leer esta historia")}</small></a>`)}</nav></section>
    <p class="dd-storage" data-dd-storage>${I.T("Words and reading progress save on this device. Practice only, with no scores or streaks.", "Las palabras y el progreso de lectura se guardan en este dispositivo. Solo práctica, sin puntuaciones ni rachas.")}</p></div>` };
}

export function mount(root, ctx) {
  const host = root.querySelector("[data-daily-discovery]"); if (!host) return;
  const I = i18nFor(ctx), stories = discoveryStories(ctx.band), story = selectedStory(ctx, stories), allWords = storyWords(stories), state = readState(ctx.band, stories);
  const ui = { selected: "", inspected: "", reviewIndex: 0, flipped: false };
  const message = (en, es) => { host.querySelector("[data-dd-status]").textContent = I.S(en, es); };
  const save = () => { if (!storage.set(CONFIG.key + ctx.band, JSON.stringify(state))) host.querySelector("[data-dd-storage]").textContent = I.S("Storage is unavailable. Download your words before leaving this page.", "No hay almacenamiento disponible. Descargue sus palabras antes de salir de esta página."); };
  const drawPuzzle = () => { host.querySelector("[data-dd-puzzle]").innerHTML = toHtml(puzzleHTML(I, story, state, ui)); };
  const drawPocket = () => { host.querySelector("[data-dd-pocket]").innerHTML = toHtml(pocketHTML(I, state, allWords, ui)); };
  const drawDefinition = (focus = false) => { host.querySelector("[data-dd-definition]").innerHTML = toHtml(definitionHTML(I, allWords.find((word) => word.key === ui.inspected), state)); if (focus) host.querySelector("#ddWordTitle")?.focus({ preventScroll: false }); };
  host.addEventListener("click", (event) => {
    const button = event.target.closest("button"); if (!button) return;
    if (button.hasAttribute("data-dd-word")) { ui.selected = button.dataset.ddWord; drawPuzzle(); host.querySelector(`[data-dd-word="${ui.selected}"]`)?.focus({ preventScroll: true }); message("Now choose the meaning that fits this word.", "Ahora elija el significado que corresponde a esta palabra."); }
    else if (button.hasAttribute("data-dd-meaning")) {
      if (!ui.selected) { message("Choose a word first, then its meaning.", "Elija primero una palabra y después su significado."); return; }
      if (ui.selected !== button.dataset.ddMeaning) { message("That pair does not fit yet. Try another meaning, or ask for help.", "Esa pareja todavía no coincide. Pruebe otro significado o pida ayuda."); return; }
      state.matched[story.id].push(ui.selected); ui.selected = ""; save(); drawPuzzle();
      message(state.matched[story.id].length === 3 ? "Three pairs matched. Your story is ready whenever you are.": "A matching pair. Choose another word.", state.matched[story.id].length === 3 ? "Tres parejas encontradas. Su historia está lista cuando quiera." : "Una pareja encontrada. Elija otra palabra.");
      (host.querySelector("[data-dd-word]:not(:disabled)") || host.querySelector("[data-dd-open]"))?.focus({ preventScroll: true });
    } else if (button.hasAttribute("data-dd-hint")) {
      const word = story.words.find((item) => item.id === ui.selected) || story.words.find((item) => !state.matched[story.id].includes(item.id));
      if (!word) { message("All three pairs are ready. Open the story.", "Las tres parejas están listas. Abra la historia."); return; }
      message(`${word.term} means ${word.definition}.`, `${word.term}: ${word.esDefinition}.`);
    } else if (button.hasAttribute("data-dd-open")) {
      if (!state.opened.includes(story.id)) state.opened.push(story.id); save(); host.querySelector("[data-dd-reading]").hidden = false; host.querySelector("#ddStoryTitle").focus();
    } else if (button.hasAttribute("data-dd-inspect") || button.hasAttribute("data-dd-pocket-word")) {
      ui.inspected = button.dataset.ddInspect || button.dataset.ddPocketWord;
      if (host.querySelector("[data-dd-reading]").hidden) { host.querySelector("[data-dd-reading]").hidden = false; if (!state.opened.includes(story.id)) state.opened.push(story.id); save(); }
      drawDefinition(true);
    } else if (button.hasAttribute("data-dd-back")) {
      (host.querySelector(`[data-dd-inspect="${ui.inspected}"]`) || host.querySelector(`[data-dd-pocket-word="${ui.inspected}"]`) || host.querySelector("#ddStoryTitle"))?.focus();
    } else if (button.hasAttribute("data-dd-save")) {
      const key = button.dataset.ddSave; if (!allWords.some((word) => word.key === key)) return;
      if (!state.saved.includes(key)) state.saved.push(key); save(); drawDefinition(); drawPocket();
      host.querySelector("[data-dd-save]")?.focus({ preventScroll: true }); message("Word saved in your pocket.", "Palabra guardada en su bolsillo.");
    } else if (button.hasAttribute("data-dd-remove")) {
      state.saved = state.saved.filter((key) => key !== button.dataset.ddRemove); delete state.review[button.dataset.ddRemove]; ui.reviewIndex = 0; ui.flipped = false; save(); drawPocket(); drawDefinition();
      (host.querySelector("[data-dd-flip], [data-dd-export]:not(:disabled)") || host.querySelector("#ddPocketTitle"))?.focus({ preventScroll: true }); message("Word removed from this device.", "Palabra quitada de este dispositivo.");
    } else if (button.hasAttribute("data-dd-flip")) { ui.flipped = !ui.flipped; drawPocket(); host.querySelector("[data-dd-flip]")?.focus({ preventScroll: true }); }
    else if (button.hasAttribute("data-dd-review")) {
      if (!state.saved.includes(button.dataset.ddKey)) return;
      state.review[button.dataset.ddKey] = button.dataset.ddReview === "remember" ? "remember" : "again"; ui.reviewIndex += 1; ui.flipped = false; save(); drawPocket(); host.querySelector("[data-dd-flip]")?.focus({ preventScroll: true }); message("Your reminder is saved. Here is the next word.", "Su recordatorio está guardado. Aquí está la siguiente palabra.");
    } else if (button.hasAttribute("data-dd-say")) { if (canSpeak()) speak(button.dataset.ddSay, { lang: "en-US", rate: 0.85 }); else message("Audio is unavailable. All of the story and word text is visible to read.", "No hay audio. Puede leer todo el texto de la historia y las palabras."); }
    else if (button.hasAttribute("data-dd-stop")) stop();
    else if (button.hasAttribute("data-dd-finish")) { if (!state.finished.includes(story.id)) state.finished.push(story.id); save(); button.textContent = I.S("Reading finished on this device", "Lectura terminada en este dispositivo"); message("Reading saved. You can return to any story on the shelf.", "Lectura guardada. Puede volver a cualquier historia del estante."); }
    else if (button.hasAttribute("data-dd-export")) {
      const rows = [I.S("My discovery words", "Mis palabras de descubrimiento"), ""];
      for (const key of state.saved) { const word = allWords.find((item) => item.key === key); if (word) rows.push(word.term, word.definition, word.esDefinition, word.example, word.esExample, ""); }
      const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/plain;charset=utf-8" })); const link = document.createElement("a"); link.href = url; link.download = "my-discovery-words.txt"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); message("Your word file is ready to keep.", "Su archivo de palabras está listo para guardar.");
    }
  });
}
export function unmount() { stop(); }
