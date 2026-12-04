import { BASE, announce, ensureStylesheet, html, storage } from "../util.js";
import { i18nFor } from "../i18n.js";
import { ACCESS_LAB_FLAGS } from "../lang/feature-flags.js";
import { printSheet } from "../print-sheet.js";
import { NEWCOMER_MISSIONS } from "../packs/newcomer-missions.js";

let packPromise;
let topicId = "school";
let mode = "browse";
let matchDeck = [];
let selected = [];
let matched = new Set();
let bingoCells = [];
let flashDeck = [];
let flashIndex = 0;
let flashRevealed = false;
let flashReturned = new Set();
let missionId = "";
let missionAnswerId = "";
let missionHintOpen = false;
const PROGRESS_KEY = "accessPracticeLab:v1:newcomerVocabulary";
const loadPack = () => (packPromise ||= fetch(`${BASE}/content/packs/survival-vocabulary.json`).then((r) => { if (!r.ok) throw new Error("Vocabulary pack could not load."); return r.json(); }));
const mix = (items) => {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
};
const words = (pack) => pack.topics.flatMap((t) => t.words.map((w) => ({ ...w, topic: t.id })));
const EXTENDED_PACKS = ["all-about-me", "new-arrival-school", "speaking-listening-cards", "sentence-building", "independent-menus", "scaffold-packs", "parents-carers", "learner-progress-tracker"];
const loadExtended = (id) => fetch(`${BASE}/content/packs/${encodeURIComponent(id)}.json`).then((r) => { if (!r.ok) throw new Error("This pack could not load."); return r.json(); });
const pairText = (p, es) => p?.[es ? "es" : "en"] || "";
const aboutMeValues = () => { try { return JSON.parse(storage.get("accessPracticeLab:v1:all-about-me") || "{}"); } catch { return {}; } };
function extendedPackHTML(pack, I) {
  const title = pairText(pack.title, I.spanish);
  const printable = (heading, rows) => html`<button class="btn" type="button" data-pack-print-extended="${heading}">${I.T("Print", "Imprimir")} · ${heading}</button><div class="lp-extended-print" data-print-content="${heading}"><h1>${heading}</h1>${rows}</div>`;
  if (pack.id === "all-about-me") { const saved = aboutMeValues(); return html`<p>${I.T("Your writing stays on this device. Enter only information you choose to save.", "Tu texto queda en este dispositivo. Escribe solo la información que quieras guardar.")}</p><div class="lp-extended-grid">${pack.printables.map((sheet) => html`<section class="panel"><h2>${pairText(sheet.title, I.spanish)}</h2>${sheet.prompts.map((p, i) => html`<label>${p}<input type="text" maxlength="80" data-about-me-field="${sheet.id}:${i}" value="${saved[`${sheet.id}:${i}`] || ""}"></label>`)}<button class="btn" data-about-me-save="${sheet.id}" type="button">${I.T("Save to this device", "Guardar en este dispositivo")}</button>${printable(pairText(sheet.title, I.spanish), sheet.prompts.map((p, i) => html`<p><strong>${p}</strong> ${saved[`${sheet.id}:${i}`] || "____________________________"}</p>`))}</section>`)}</div>`; }
  if (pack.id === "new-arrival-school") return html`<section class="panel"><h2>${I.T("School routines", "Rutinas escolares")}</h2><div class="lp-extended-grid">${pack.routines.map((routine) => html`<section><h3>${routine}</h3>${pack.phrases.filter((p) => p.routine === routine).map((p) => html`<p><span lang="en">${p.en}</span><br><span lang="es">${p.es}</span><button class="btn small" type="button" data-pack-say-en="${p.en}">${I.T("Hear phrase", "Escuchar frase")}</button></p>`)}</section>`)}</div><h2>${I.T("Welcome letter", "Carta de bienvenida")}</h2><p lang="en">${pack.welcome.en}</p><p lang="es">${pack.welcome.es}</p><h2>${I.T("School map labels", "Etiquetas para el mapa escolar")}</h2>${printable(title, pack.mapLabels.map((x) => html`<p>${x}: __________________</p>`))}</section>`;
  if (pack.cards) return html`<p>${I.T(`${pack.cards.length} speaking cards · 3 for each Key Language Use and band.`, `${pack.cards.length} tarjetas para hablar · 3 por uso clave del lenguaje y grado.`)}</p><label class="field">${I.T("Band", "Grado")}<select data-pack-band><option value="K-2">K-2</option><option value="3-5">3-5</option><option value="6-8">6-8</option></select></label><div class="lp-extended-grid">${pack.cards.map((c) => html`<article class="panel" data-pack-card-band="${c.band}"><p class="eyebrow">${c.klu} · ${c.band}</p><h2>${c.prompt}</h2><p>${c.sentenceFrame}</p></article>`)}</div><button class="btn" type="button" data-pack-print-extended="${title}">${I.T("Print speaking cards", "Imprimir tarjetas para hablar")}</button>`;
  if (pack.functions) return html`<div class="lp-extended-grid">${pack.functions.map((f) => html`<section class="panel"><h2>${f.function}</h2>${f.frames.map((frame) => html`<p class="frame-strip">${frame}</p>`)}</section>`)}</div>${printable(title, pack.functions.flatMap((f) => f.frames.map((x) => html`<p>${f.function}: ${x}</p>`)))}`;
  if (pack.menus) return html`<div class="lp-extended-grid">${pack.menus.map((m) => html`<section class="panel"><h2>${pairText(m.title, I.spanish)}</h2><ol>${m.choices.map((c) => html`<li>${c}</li>`)}</ol></section>`)}</div>${printable(title, pack.menus.map((m) => html`<section><h2>${pairText(m.title, I.spanish)}</h2><ol>${m.choices.map((c) => html`<li>${c}</li>`)}</ol></section>`))}`;
  if (pack.subjects) return html`<div class="lp-extended-grid">${pack.subjects.map((s) => html`<section class="panel"><h2>${s.subject}</h2>${s.bands.map((b) => html`<h3>${b.band}</h3><p><strong>${I.T("Word bank", "Banco de palabras")}:</strong> ${b.wordBank.join(", ")}</p><p>${b.frame}</p>`)}</section>`)}</div>`;
  if (pack.pages) return html`<div class="lp-extended-grid">${pack.pages.map((p) => html`<section class="panel"><h2 lang="en">${p.title.en}</h2><p lang="en">${p.body.en}</p><h3 lang="es">${p.title.es}</h3><p lang="es">${p.body.es}</p></section>`)}</div>${printable(title, pack.pages.map((p) => html`<section><h2>${p.title.en} / ${p.title.es}</h2><p lang="en">${p.body.en}</p><p lang="es">${p.body.es}</p></section>`))}`;
  if (pack.domains) return html`<p>${I.T("No levels or scores. Mark goals you have practiced.", "Sin niveles ni puntajes. Marca las metas que has practicado.")}</p>${pack.domains.map((d) => html`<section class="panel"><h2>${d.domain}</h2>${d.goals.map((g) => html`<label><input type="checkbox" data-progress-goal="${d.domain}:${g.en}"> ${pairText(g, I.spanish)}</label>`)}</section>`)}${printable(title, pack.domains.map((d) => html`<section><h2>${d.domain}</h2>${d.goals.map((g) => html`<p>□ ${g.en} / ${g.es}</p>`)}</section>`))}`;
  return html`<p>${I.T("Pack unavailable.", "Paquete no disponible.")}</p>`;
}

function printCards(list, title) {
  return html`<article class="lp-pack-print"><h1>${title}</h1>${Array.from({ length: Math.ceil(list.length / 6) }, (_, page) => html`<ol class="lp-pack-six">${list.slice(page * 6, page * 6 + 6).map((w) => html`<li><img src="${w.picture}" alt="" /><strong lang="en">${w.en}</strong><span lang="es">${w.es}</span></li>`)}</ol>`)}</article>`;
}
function printLabels(list, title) {
  return html`<article class="lp-pack-print"><h1>${title}</h1><div class="lp-pack-labels">${list.map((w) => html`<p><strong lang="en">${w.en}</strong><br /><span lang="es">${w.es}</span></p>`)}</div></article>`;
}
function printWall(list, title) {
  const letters = [...new Set(list.map((w) => w.en[0].toLocaleUpperCase()))].sort();
  return html`<article class="lp-pack-print"><h1>${title}</h1><div class="lp-pack-wall">${letters.map((letter) => html`<section><h2>${letter}</h2><ul>${list.filter((w) => w.en[0].toLocaleUpperCase() === letter).map((w) => html`<li><img src="${w.picture}" alt="" /><strong>${w.en}</strong> · <span lang="es">${w.es}</span></li>`)}</ul></section>`)}</div></article>`;
}
const makeBingoCells = (list) => { const cells = mix(list).slice(0, 24); cells.splice(12, 0, null); return cells; };
function printBingo(cells, title, I) {
  return html`<section class="panel lp-bingo-view"><h2>${title}</h2><p>${I.T("English / Spanish · FREE", "Inglés / español · LIBRE")}</p><div class="lp-pack-bingo">${cells.map((w) => html`<div>${w ? html`<img src="${w.picture}" alt="" /><strong>${w.en}</strong><span lang="es">${w.es}</span>` : html`<strong>${I.T("FREE", "LIBRE")}</strong>`}</div>`)}</div><button type="button" class="btn no-print" data-pack-print-bingo>${I.T("Print bingo card", "Imprimir tarjeta de bingo")}</button></section>`;
}
function matchGame(I) {
  return html`<section class="panel" aria-labelledby="packMatchTitle"><h2 id="packMatchTitle">${I.T("Picture match", "Une las imágenes")}</h2><p>${I.T("Match each picture to its English word. Untimed practice.", "Une cada imagen con su palabra en inglés. Práctica sin cronómetro.")}</p><div class="lp-pack-match">${matchDeck.map((card, i) => html`<button type="button" class="lp-pack-match-card${selected.includes(i) || matched.has(card.id) ? " is-open" : ""}" data-pack-match="${i}" aria-pressed="${selected.includes(i) || matched.has(card.id)}">${selected.includes(i) || matched.has(card.id) ? (card.picture ? html`<img src="${card.picture}" alt="" />` : html`<span>${card.en}</span>`) : I.T("Show card", "Mostrar tarjeta")}</button>`)}</div><p role="status" aria-live="polite">${I.T(`${matched.size} of ${matchDeck.length / 2} pairs matched.`, `${matched.size} de ${matchDeck.length / 2} parejas unidas.`)}</p></section>`;
}

function readProgress() {
  try {
    const saved = JSON.parse(storage.get(PROGRESS_KEY) || "{}");
    return {
      seenWordIds: Array.isArray(saved.seenWordIds) ? saved.seenWordIds : [],
      completedMissionIds: Array.isArray(saved.completedMissionIds) ? saved.completedMissionIds : [],
      reviewMissionIds: Array.isArray(saved.reviewMissionIds) ? saved.reviewMissionIds : [],
    };
  } catch {
    return { seenWordIds: [], completedMissionIds: [], reviewMissionIds: [] };
  }
}

function recordWord(wordId) {
  if (!wordId) return;
  const progress = readProgress();
  progress.seenWordIds = [...new Set([...progress.seenWordIds, wordId])].slice(-144);
  storage.set(PROGRESS_KEY, JSON.stringify(progress));
}

function recordMission(mission, correct) {
  const progress = readProgress();
  progress.seenWordIds = [...new Set([...progress.seenWordIds, mission.answerId])].slice(-144);
  if (correct) {
    progress.completedMissionIds = [...new Set([...progress.completedMissionIds, mission.id])].slice(-NEWCOMER_MISSIONS.length);
    progress.reviewMissionIds = progress.reviewMissionIds.filter((id) => id !== mission.id);
  } else {
    progress.reviewMissionIds = [...new Set([...progress.reviewMissionIds, mission.id])].slice(-NEWCOMER_MISSIONS.length);
  }
  storage.set(PROGRESS_KEY, JSON.stringify(progress));
}

function missionView(mission, wordMap, I, topicTitle = null) {
  const answer = wordMap.get(mission.answerId);
  const topic = mission.topicId;
  return html`<section class="nvc-mission panel" aria-labelledby="nvc-mission-title">
    <div class="nvc-mission-top"><div><p class="eyebrow">${I.T("WORD MISSION", "MISIÓN DE PALABRAS")} · ${NEWCOMER_MISSIONS.findIndex((item) => item.id === mission.id) + 1} / ${NEWCOMER_MISSIONS.length}</p><h2 id="nvc-mission-title">${I.T(mission.title.en, mission.title.es)}</h2></div><span class="nvc-topic-tag">${topicTitle ? I.T(topicTitle.en, topicTitle.es) : topic}</span></div>
    <p class="nvc-scene" lang="${I.spanish ? "es" : "en"}">${I.T(mission.scene.en, mission.scene.es)}</p>
    <div class="nvc-mission-actions"><button class="nvc-quiet-button" type="button" data-pack-say-en="${mission.scene.en}">${I.T("Listen to the situation", "Escucha la situación")}</button><button class="nvc-quiet-button" type="button" data-pack-mission-hint aria-expanded="${missionHintOpen}">${missionHintOpen ? I.T("Hide the hint", "Ocultar la pista") : I.T("Need a hint?", "¿Necesitas una pista?")}</button></div>
    ${missionHintOpen ? html`<p class="nvc-hint" lang="${I.spanish ? "es" : "en"}">${I.T(mission.hint.en, mission.hint.es)}</p>` : ""}
    <h3 class="nvc-prompt" lang="${I.spanish ? "es" : "en"}">${I.T(mission.prompt.en, mission.prompt.es)}</h3>
    <div class="nvc-answer-grid" role="group" aria-label="${I.T("Choose the word that fits the situation", "Elige la palabra que corresponde a la situación")}">${mission.choices.map((id) => {
      const word = wordMap.get(id);
      if (!word) return "";
      const chosen = missionAnswerId === id;
      const correct = missionAnswerId && id === mission.answerId;
      return html`<button type="button" class="nvc-answer${correct ? " is-correct" : chosen ? " is-picked" : ""}" data-pack-mission-answer="${id}" aria-pressed="${chosen}" ${missionAnswerId ? "disabled" : ""}><img src="${word.picture}" alt="" width="100" height="76" /><span lang="en">${word.en}</span><span class="nvc-answer-es" lang="es">${word.es}</span></button>`;
    })}</div>
    ${missionAnswerId ? html`<div class="nvc-feedback ${missionAnswerId === mission.answerId ? "is-correct" : "is-support"}" role="status" aria-live="polite"><p class="nvc-feedback-label">${missionAnswerId === mission.answerId ? I.T("Good match", "Buena elección") : I.T("Let’s look at the clue together", "Revisemos la pista juntos")}</p><p>${missionAnswerId === mission.answerId ? I.T("This word fits the situation. Now try it in a sentence.", "Esta palabra corresponde a la situación. Ahora úsala en una oración.") : I.T(`The clue is about “${answer?.en || "this word"}.” Look at the picture and try the word again when you are ready.`, `La pista se refiere a “${answer?.es || "esta palabra"}”. Mira la imagen y vuelve a intentarlo cuando estés listo/a.`)}</p><div class="nvc-frame"><span>${I.T("TRY IT IN A SENTENCE", "ÚSALA EN UNA ORACIÓN")}</span><p lang="${I.spanish ? "es" : "en"}">${I.T(mission.frame.en, mission.frame.es)}</p><button class="nvc-quiet-button" type="button" data-pack-say-en="${mission.frame.en}">${I.T("Hear the sentence", "Escucha la oración")}</button></div><div class="nvc-mission-actions">${missionAnswerId === mission.answerId ? html`<button class="btn btn-primary" type="button" data-pack-mission-next>${I.T("Next mission", "Siguiente misión")}</button>` : html`<button class="btn btn-primary" type="button" data-pack-mission-retry>${I.T("Try this word again", "Vuelve a intentar esta palabra")}</button><button class="nvc-quiet-button" type="button" data-pack-mission-next>${I.T("See the next mission", "Ver la siguiente misión")}</button>`}<button class="nvc-quiet-button" type="button" data-pack-mission-list>${I.T("Back to all missions", "Volver a todas las misiones")}</button></div></div>` : ""}
    <p class="nvc-privacy-note">${I.T("Your practice trail stays on this device. It saves only which words and missions you have practiced—no name, recording, or score.", "Tu recorrido de práctica queda en este dispositivo. Solo guarda las palabras y misiones que practicaste; no guarda nombre, grabación ni puntaje.")}</p>
  </section>`;
}

function flashcardView(I) {
  const word = flashDeck[flashIndex];
  if (!word) return html`<section class="nvc-done panel"><p class="eyebrow">${I.T("WORD CARDS", "TARJETAS DE PALABRAS")}</p><h2>${I.T("That’s the set", "Terminaste este grupo")}</h2><p>${I.T("You can try another topic or open the word bank.", "Puedes probar otro tema o abrir el banco de palabras.")}</p><button class="btn btn-primary" type="button" data-pack-back>${I.T("Return to the word bank", "Volver al banco de palabras")}</button></section>`;
  const model = NEWCOMER_MISSIONS.find((mission) => mission.answerId === word.id);
  return html`<section class="nvc-flashcard panel" aria-labelledby="nvc-flash-title"><div class="nvc-flash-meta"><span class="eyebrow">${I.T("PICTURE WORD CARDS", "TARJETAS ILUSTRADAS")}</span><span>${flashIndex + 1} / ${flashDeck.length}</span></div><div class="nvc-flash-picture"><img src="${word.picture}" alt="${I.T("Picture prompt. Say the English word, then reveal it.", "Imagen para practicar. Di la palabra en inglés y luego revélala.")}" width="240" height="180" /></div><p class="nvc-flash-direction" id="nvc-flash-title">${I.T("Look at the picture. Say the English word, quietly or aloud, before you reveal it.", "Mira la imagen. Di la palabra en inglés, en voz baja o alta, antes de revelarla.")}</p>${flashRevealed ? html`<div class="nvc-flash-answer"><h2 lang="en">${word.en}</h2><p lang="es">${word.es}</p><button class="nvc-quiet-button" type="button" data-pack-say-en="${word.en}">${I.T("Hear the English word", "Escucha la palabra en inglés")}</button>${model ? html`<div class="nvc-frame"><span>${I.T("TRY IT IN A SENTENCE", "ÚSALA EN UNA ORACIÓN")}</span><p lang="${I.spanish ? "es" : "en"}">${I.T(model.frame.en, model.frame.es)}</p><button class="nvc-quiet-button" type="button" data-pack-say-en="${model.frame.en}">${I.T("Hear the sentence", "Escucha la oración")}</button></div>` : ""}<div class="nvc-mission-actions"><button class="btn" type="button" data-pack-flash-again>${I.T("Show me this one again", "Muéstrame esta otra vez")}</button><button class="btn btn-primary" type="button" data-pack-flash-next>${I.T("Next card", "Siguiente tarjeta")}</button></div></div>` : html`<button class="btn btn-primary" type="button" data-pack-flash-reveal>${I.T("Show the word", "Revelar la palabra")}</button>`}<p class="nvc-privacy-note">${I.T("There is no timer or score. Move at your own pace.", "No hay cronómetro ni puntaje. Avanza a tu ritmo.")}</p></section>`;
}

function missionPathView(pack, progress, I) {
  const completed = new Set(progress.completedMissionIds);
  return html`<section class="nvc-path" aria-labelledby="nvc-path-title"><div class="nvc-section-heading"><div><p class="eyebrow">${I.T("PRACTICE IN CONTEXT", "PRÁCTICA EN CONTEXTO")}</p><h2 id="nvc-path-title">${I.T("Word missions", "Misiones de palabras")}</h2></div><p>${I.T("Choose one short school or community moment. No timer, and you can replay any mission.", "Elige una situación breve de la escuela o la comunidad. Sin cronómetro; puedes repetir cualquier misión.")}</p></div>${progress.reviewMissionIds.length ? html`<div class="nvc-review-callout"><div><strong>${I.T(`${progress.reviewMissionIds.length} mission${progress.reviewMissionIds.length === 1 ? "" : "s"} to revisit`, `${progress.reviewMissionIds.length} misión(es) para volver a practicar`)}</strong><span>${I.T("These words are ready for another look.", "Estas palabras están listas para repasarlas.")}</span></div><button class="btn" type="button" data-pack-start-review>${I.T("Practice one again", "Practica una otra vez")}</button></div>` : ""}<div class="nvc-path-grid">${NEWCOMER_MISSIONS.map((mission, index) => {
    const topic = pack.topics.find((item) => item.id === mission.topicId);
    const isDone = completed.has(mission.id);
    return html`<article class="nvc-path-card${isDone ? " is-complete" : ""}"><div class="nvc-path-meta"><span class="nvc-path-number">${String(index + 1).padStart(2, "0")}</span><span>${isDone ? I.T("Practiced", "Practicada") : I.T("Short mission", "Misión breve")}</span></div><span class="nvc-path-icon" aria-hidden="true">${topic?.words[0]?.emoji || "✦"}</span><p class="eyebrow">${topic ? I.T(topic.title.en, topic.title.es) : ""}</p><h3>${I.T(mission.title.en, mission.title.es)}</h3><p>${I.T(mission.scene.en, mission.scene.es)}</p><button class="btn${isDone ? "" : " btn-primary"}" type="button" data-pack-mission-start="${mission.id}">${isDone ? I.T("Practice it again", "Practícala otra vez") : I.T("Start this mission", "Inicia esta misión")}</button></article>`;
  })}</div></section>`;
}

function wordBankView(topic, packTopics, I) {
  return html`<section class="nvc-bank" aria-labelledby="nvc-bank-title"><div class="nvc-section-heading"><div><p class="eyebrow">${I.T("EXPLORE AND LISTEN", "EXPLORA Y ESCUCHA")}</p><h2 id="nvc-bank-title">${I.T("Picture word bank", "Banco de palabras ilustrado")}</h2></div><label class="nvc-topic-select"><span>${I.T("Choose a topic", "Elige un tema")}</span><select data-pack-topic>${packTopics.map((item) => html`<option value="${item.id}" ${item.id === topic.id ? "selected" : ""}>${I.T(item.title.en, item.title.es)}</option>`)}</select></label></div><p class="nvc-bank-copy">${I.T("Listen to each word, connect it to the picture, then use the word in a mission or sentence frame.", "Escucha cada palabra, relaciónala con la imagen y luego úsala en una misión u oración modelo.")}</p><div class="lp-pack-words nvc-word-grid" aria-label="${I.S("Vocabulary words", "Palabras de vocabulario")}">${topic.words.map((word) => {
    const mission = NEWCOMER_MISSIONS.find((item) => item.answerId === word.id);
    return html`<article class="panel nvc-word-card"><img src="${word.picture}" alt="" width="96" height="72" /><h3 lang="en">${word.en}</h3><p class="nvc-word-translation" lang="es">${word.es}</p><div class="row-actions"><button class="btn small" type="button" data-pack-say-en="${word.en}">${I.T("Hear English", "Escuchar en inglés")}</button><button class="btn small" type="button" data-pack-say-es="${word.es}">${I.T("Hear Spanish", "Escuchar en español")}</button></div>${mission ? html`<div class="nvc-word-frame"><span>${I.T("IN A REAL SENTENCE", "EN UNA ORACIÓN REAL")}</span><p lang="${I.spanish ? "es" : "en"}">${I.T(mission.frame.en, mission.frame.es)}</p></div>` : ""}</article>`;
  })}</div></section>`;
}

export async function render(ctx) {
  const I = i18nFor(ctx);
  if (!ACCESS_LAB_FLAGS.newcomerPacksEnabled) return { title: I.T("Vocabulary pack", "Paquete de vocabulario"), html: html`<section class="panel"><h1>${I.T("Not available", "No disponible")}</h1></section>` };
  if (!ctx.route.id) return { title: I.T("Newcomer resources", "Recursos para recién llegados"), html: html`<article class="lp-newcomer-pack"><h1 tabindex="-1">${I.T("Newcomer resources", "Recursos para recién llegados")}</h1><p class="lead">${I.T("Printable and on-device materials for school, language practice and family connection.", "Materiales imprimibles y locales para la escuela, practicar el idioma y conectar con la familia.")}</p><div class="lp-extended-grid">${[["survival-vocabulary", "Newcomer Vocabulary", "Vocabulario para estudiantes recién llegados"], ["all-about-me", "All about me", "Todo sobre mí"], ["new-arrival-school", "New arrival at school", "Nueva llegada a la escuela"], ["speaking-listening-cards", "Speaking and listening cards", "Tarjetas para hablar y escuchar"], ["sentence-building", "Sentence building", "Construcción de oraciones"], ["independent-menus", "Independent choice menus", "Menús de opciones independientes"], ["scaffold-packs", "Scaffold packs", "Paquetes de apoyos"], ["parents-carers", "Guide for families", "Guía para familias"], ["learner-progress-tracker", "My learning tracker", "Mi registro de aprendizaje"]].map(([id, en, es]) => html`<a class="panel" href="${BASE}/packs/${id}"><h2>${I.T(en, es)}</h2><span>${I.T("Open resource", "Abrir recurso")} →</span></a>`)}</div></article>` };
  const extendedId = EXTENDED_PACKS.includes(ctx.route.id) ? ctx.route.id : "";
  if (extendedId) {
    try {
      const pack = await loadExtended(extendedId);
      return { title: pairText(pack.title, I.spanish), html: html`<article class="lp-newcomer-pack"><p class="eyebrow">${I.T("Newcomer resources", "Recursos para recién llegados")}</p><h1 tabindex="-1">${pairText(pack.title, I.spanish)}</h1><p class="fine">${I.T("Original material. Spanish has not had human review.", "Material original. El español aún no ha tenido revisión humana.")}</p>${extendedPackHTML(pack, I)}</article>` };
    } catch (error) { return { title: I.T("Newcomer pack", "Paquete para recién llegados"), html: html`<section class="panel" role="alert"><h1>${error.message}</h1></section>` }; }
  }
  if (ctx.route.id === "survival-vocabulary") await ensureStylesheet("newcomer-vocabulary.css");
  try {
    const pack = await loadPack();
    const topic = pack.topics.find((t) => t.id === topicId) || pack.topics[0];
    const allWords = words(pack);
    const wordMap = new Map(allWords.map((word) => [word.id, word]));
    const progress = readProgress();
    const practicedWordCount = progress.seenWordIds.filter((id) => wordMap.has(id)).length;
    const completedMissionCount = progress.completedMissionIds.filter((id) => NEWCOMER_MISSIONS.some((mission) => mission.id === id)).length;
    const activeMission = NEWCOMER_MISSIONS.find((mission) => mission.id === missionId);
    return {
      title: I.T(pack.title.en, pack.title.es),
      html: html`<article class="lp-newcomer-pack nvc-page">
        <p class="eyebrow nvc-kicker">${I.T("ENGLISH FOR YOUR DAY", "INGLÉS PARA TU DÍA")}</p>
        <h1 tabindex="-1">${I.T(pack.title.en, pack.title.es)}</h1>
        <p class="lead">${I.T("Build a useful English word bank for school and community. Listen, try each word in context, and revisit it at your own pace.", "Construye un banco útil de palabras en inglés para la escuela y la comunidad. Escucha, usa cada palabra en contexto y vuelve a practicar a tu ritmo.")}</p>
        <p class="fine">${I.T("144 illustrated word cards · 12 topics · 12 short missions. Spanish text is a draft and has not had human review.", "144 tarjetas ilustradas · 12 temas · 12 misiones breves. El texto en español es un borrador y aún no ha tenido revisión humana.")}</p>
        <section class="nvc-progress-summary" aria-label="${I.T("Your practice trail on this device", "Tu recorrido de práctica en este dispositivo")}"><div class="nvc-progress-stat"><span>${I.T("WORDS PRACTICED", "PALABRAS PRACTICADAS")}</span><strong>${practicedWordCount}<small> / ${allWords.length}</small></strong><progress max="${allWords.length}" value="${practicedWordCount}" aria-label="${I.T("Words practiced", "Palabras practicadas")}"></progress></div><div class="nvc-progress-stat"><span>${I.T("MISSIONS COMPLETED", "MISIONES COMPLETADAS")}</span><strong>${completedMissionCount}<small> / ${NEWCOMER_MISSIONS.length}</small></strong><progress max="${NEWCOMER_MISSIONS.length}" value="${completedMissionCount}" aria-label="${I.T("Missions completed", "Misiones completadas")}"></progress></div><p class="nvc-privacy-note">${I.T("Saved only on this device. No name, recording, or score is collected.", "Se guarda solo en este dispositivo. No se recopilan nombres, grabaciones ni puntajes.")}</p></section>
        <div class="row-actions">
          <button class="btn btn-primary" type="button" data-pack-path>${I.T("Word missions", "Misiones de palabras")}</button>
          <button class="btn" type="button" data-pack-flash-start>${I.T("Picture word cards", "Tarjetas ilustradas")}</button>
          <button class="btn" type="button" data-pack-match-start>${I.T("Play picture match", "Jugar a unir imágenes")}</button>
          <button class="btn" type="button" data-pack-bingo>${I.T("Make a bingo card", "Crear una tarjeta de bingo")}</button>
        </div>
        ${mode !== "browse" ? html`<button class="nvc-quiet-button nvc-back" type="button" data-pack-back>${I.T("Return to the word bank", "Volver al banco de palabras")}</button>` : ""}
        ${mode === "path" ? missionPathView(pack, progress, I) : mode === "mission" && activeMission ? missionView(activeMission, wordMap, I, pack.topics.find((item) => item.id === activeMission.topicId)?.title) : mode === "flashcards" ? flashcardView(I) : mode === "match" ? matchGame(I) : mode === "bingo" ? printBingo(bingoCells, I.T("Vocabulary bingo", "Bingo de vocabulario"), I) : wordBankView(topic, pack.topics, I)}
        <details class="nvc-print-tools"><summary>${I.T("Print and offline-friendly classroom tools", "Imprimir y usar recursos en clase")}</summary><p>${I.T("Keep a small set of word cards nearby for review, partner talk, or a word wall.", "Ten a mano algunas tarjetas para repasar, conversar en pareja o crear un muro de palabras.")}</p><div class="row-actions"><button class="btn" type="button" data-pack-print="cards">${I.T("Print 6-up cards", "Imprimir tarjetas (6 por página)")}</button><button class="btn" type="button" data-pack-print="labels">${I.T("Print labels", "Imprimir etiquetas")}</button><button class="btn" type="button" data-pack-print="wall">${I.T("Print word wall", "Imprimir muro de palabras")}</button></div></details>
        <details class="nvc-teacher-quickstart"><summary>${I.T("ESOL teacher quick-start", "Guía rápida para docentes de ESOL")}</summary><div><p>${I.T("Choose one familiar topic before a lesson, a school tour, or a community conversation.", "Elige un tema familiar antes de una clase, un recorrido por la escuela o una conversación comunitaria.")}</p><ol><li>${I.T("Preview the picture and English word. Invite learners to connect it to a language they know.", "Muestra la imagen y la palabra en inglés. Invita a relacionarla con un idioma que conozcan.")}</li><li>${I.T("Offer wait time, pointing, rehearsal with a partner, or a sentence frame before asking for a longer response.", "Da tiempo para pensar y ofrece señalar, ensayar con un compañero o usar una oración modelo antes de pedir una respuesta más larga.")}</li><li>${I.T("Return to the same words in a new situation. The practice trail stays on the device and is not an assessment.", "Vuelve a practicar las mismas palabras en otra situación. El recorrido queda en el dispositivo y no es una evaluación.")}</li></ol></div></details>
        ${(await import("./visual-anchor-labs.js")).visualAnchorLabsHTML(ctx)}
      </article>`,
    };
  } catch (error) {
    return { title: I.T("Vocabulary pack", "Paquete de vocabulario"), html: html`<section class="panel" role="alert"><h1>${error.message}</h1></section>` };
  }
}

export async function onChange(e, ctx) {
  const select = e.target.closest?.("[data-pack-topic]");
  if (select) { topicId = select.value; mode = "browse"; missionId = ""; missionAnswerId = ""; ctx.rerender(); return; }
  const band = e.target.closest?.("[data-pack-band]");
  if (band) document.querySelectorAll("[data-pack-card-band]").forEach((card) => { card.hidden = card.dataset.packCardBand !== band.value; });
}

export async function onClick(e, ctx, I = i18nFor(ctx)) {
  const { onVisualAnchorClick } = await import("./visual-anchor-labs.js");
  if (onVisualAnchorClick(e, ctx)) return true;
  const saveMe = e.target.closest?.("[data-about-me-save]");
  if (saveMe) {
    const values = aboutMeValues();
    document.querySelectorAll("[data-about-me-field]").forEach((field) => { if (field.dataset.aboutMeField.startsWith(`${safeKey(saveMe.dataset.aboutMeSave)}:`)) values[field.dataset.aboutMeField] = field.value.slice(0, 80); });
    storage.set("accessPracticeLab:v1:all-about-me", JSON.stringify(values));
    announce(I.T("Saved in Passport on this device.", "Guardado en el Pasaporte de este dispositivo."));
    return true;
  }
  const extendedPrint = e.target.closest?.("[data-pack-print-extended]");
  if (extendedPrint) { const section = extendedPrint.closest("section, article")?.querySelector(`[data-print-content="${CSS.escape(extendedPrint.dataset.packPrintExtended)}"]`) || document.querySelector(".lp-extended-print"); if (section) await printSheet(section.outerHTML); return true; }
  if (e.target.closest?.("[data-pack-path]")) { mode = "path"; missionId = ""; missionAnswerId = ""; missionHintOpen = false; ctx.rerender(); return true; }
  if (e.target.closest?.("[data-pack-back]")) { mode = "browse"; missionId = ""; missionAnswerId = ""; missionHintOpen = false; ctx.rerender(); return true; }
  if (e.target.closest?.("[data-pack-flash-start]")) {
    const pack = await loadPack();
    const topic = pack.topics.find((item) => item.id === topicId) || pack.topics[0];
    flashDeck = mix(topic.words);
    flashIndex = 0; flashRevealed = false; flashReturned = new Set(); mode = "flashcards"; ctx.rerender(); return true;
  }
  const missionStart = e.target.closest?.("[data-pack-mission-start]");
  if (missionStart) { missionId = missionStart.dataset.packMissionStart; missionAnswerId = ""; missionHintOpen = false; mode = "mission"; ctx.rerender(); return true; }
  if (e.target.closest?.("[data-pack-start-review]")) {
    const nextReview = readProgress().reviewMissionIds[0];
    missionId = NEWCOMER_MISSIONS.some((item) => item.id === nextReview) ? nextReview : NEWCOMER_MISSIONS[0].id;
    missionAnswerId = ""; missionHintOpen = false; mode = "mission"; ctx.rerender(); return true;
  }
  if (e.target.closest?.("[data-pack-mission-hint]")) { missionHintOpen = !missionHintOpen; ctx.rerender(); return true; }
  if (e.target.closest?.("[data-pack-mission-retry]")) { missionAnswerId = ""; missionHintOpen = false; ctx.rerender(); return true; }
  if (e.target.closest?.("[data-pack-mission-list]")) { mode = "path"; missionId = ""; missionAnswerId = ""; missionHintOpen = false; ctx.rerender(); return true; }
  if (e.target.closest?.("[data-pack-mission-next]")) {
    const index = NEWCOMER_MISSIONS.findIndex((item) => item.id === missionId);
    missionId = NEWCOMER_MISSIONS[index + 1]?.id || "";
    missionAnswerId = ""; missionHintOpen = false; mode = missionId ? "mission" : "path"; ctx.rerender(); return true;
  }
  const missionAnswer = e.target.closest?.("[data-pack-mission-answer]");
  if (missionAnswer && !missionAnswerId) {
    const active = NEWCOMER_MISSIONS.find((item) => item.id === missionId);
    if (active) { missionAnswerId = missionAnswer.dataset.packMissionAnswer; recordMission(active, missionAnswerId === active.answerId); ctx.rerender(); }
    return true;
  }
  if (e.target.closest?.("[data-pack-flash-reveal]")) { flashRevealed = true; recordWord(flashDeck[flashIndex]?.id); ctx.rerender(); return true; }
  if (e.target.closest?.("[data-pack-flash-again]")) {
    const current = flashDeck[flashIndex];
    if (current && !flashReturned.has(current.id)) { flashDeck.push(current); flashReturned.add(current.id); }
    flashIndex += 1; flashRevealed = false; ctx.rerender(); return true;
  }
  if (e.target.closest?.("[data-pack-flash-next]")) { flashIndex += 1; flashRevealed = false; ctx.rerender(); return true; }
  const sayEn = e.target.closest?.("[data-pack-say-en]");
  if (sayEn) { import("../speech.js").then(({ speak }) => speak(sayEn.dataset.packSayEn, { lang: "en-US" })); return true; }
  const sayEs = e.target.closest?.("[data-pack-say-es]");
  if (sayEs) { import("../speech.js").then(({ speakSpanish }) => speakSpanish(sayEs.dataset.packSayEs)); return true; }
  if (e.target.closest?.("[data-pack-match-start]")) {
    const pack = await loadPack();
    const chosen = mix(pack.topics.find((t) => t.id === topicId)?.words || []).slice(0, 6);
    matchDeck = mix(chosen.flatMap((w) => [{ id: w.id, picture: w.picture }, { id: w.id, en: w.en }]));
    selected = []; matched = new Set(); mode = "match"; ctx.rerender(); return true;
  }
  const match = e.target.closest?.("[data-pack-match]");
  if (match) {
    const i = Number(match.dataset.packMatch);
    if (!selected.includes(i) && !matched.has(matchDeck[i].id)) selected.push(i);
    if (selected.length === 2) {
      const [a, b] = selected;
      if (matchDeck[a].id === matchDeck[b].id) { matched.add(matchDeck[a].id); recordWord(matchDeck[a].id); selected = []; }
      else setTimeout(() => { selected = []; ctx.rerender(); }, 700);
    }
    ctx.rerender(); return true;
  }
  if (e.target.closest?.("[data-pack-bingo]")) {
    const pack = await loadPack(); bingoCells = makeBingoCells(words(pack)); mode = "bingo"; ctx.rerender(); return true;
  }
  if (e.target.closest?.("[data-pack-print-bingo]")) {
    await printSheet(printBingo(bingoCells, I.T("Vocabulary bingo", "Bingo de vocabulario"), I));
    return true;
  }
  const print = e.target.closest?.("[data-pack-print]");
  if (print) {
    const pack = await loadPack();
    const all = words(pack);
    const sheet = print.dataset.packPrint === "cards" ? printCards(all, I.T(pack.title.en, pack.title.es)) : print.dataset.packPrint === "labels" ? printLabels(all, I.T("Labels · English and Spanish", "Etiquetas · inglés y español")) : printWall(all, I.T("Word wall · English and Spanish", "Muro de palabras · inglés y español"));
    await printSheet(sheet); return true;
  }
  return false;
}

const safeKey = (s) => String(s || "").replace(/[^a-z0-9-]/gi, "").slice(0, 48);
