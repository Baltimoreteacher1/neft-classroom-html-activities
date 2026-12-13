// ESOL Teacher Vocabulary Program (/vocabulary-esol).
//
// WIDA-informed differentiation, the four key language uses, morphology and
// cognate work, a fifteen-minute small-group sequence, sentence frames with
// gradual release, and recommendations built only from the evidence this
// device already holds. Recommendations are instructional, never a prediction
// about a student, and WIDA level never lowers the grade-level demand.
import { crumbsHTML } from "../../components.js";
import { i18nFor } from "../../i18n.js";
import { BASE, announce, ensureStylesheet, esc, raw, toHtml } from "../../util.js";
import { WIDA_USES, dueEntries, frameFor } from "../model.js";
import { loadBank, loadTeacherPrograms } from "../data.js";
import { listEntries, listSets, saveSet } from "../store.js";
import { openVocabCard } from "../ui.js";

const TABS = [
  ["wida", "WIDA differentiation"],
  ["uses", "Key language uses"],
  ["words", "Word lab"],
  ["group", "15-minute group"],
  ["evidence", "Evidence & next step"],
];

const LEVELS = [
  ["enteringEmerging", "Entering / Emerging (1–2)", "Point, choose, name. One idea per sentence. Visuals and home language first."],
  ["developingExpanding", "Developing / Expanding (3–4)", "Short connected sentences. Add a reason with because. Word bank available."],
  ["bridgingReaching", "Bridging / Reaching (5–6)", "Organized paragraphs. Compare evidence, qualify a claim, use precise academic words."],
];

const state = {
  tab: "wida",
  level: "developingExpanding",
  use: "Explain",
  band: "All",
  subject: "All",
  chosen: "",
  message: "",
  groupTrack: "",
};

let rootEl = null;
let I = null;
let bank = [];
let programs = { FALSE_FRIENDS: [], INTERVENTION_TRACKS: [] };

const T = (en, es) => I?.S(en, es) || en;
const safe = (v) => esc(v == null ? "" : v);

function filtered() {
  return bank.filter((item) => {
    if (state.band !== "All" && !item.gradeBands.includes(state.band)) return false;
    if (state.subject !== "All" && item.subject !== state.subject) return false;
    return true;
  });
}

const chosenItem = () => bank.find((item) => item.id === state.chosen) || filtered()[0] || bank[0];

function shell(ctx) {
  return `${toHtml(crumbsHTML([
    [T("Lab", "Laboratorio"), `${BASE}/?grades=${ctx.band}`],
    [T("ESOL Teacher Vocabulary", "Vocabulario ESOL"), null],
  ]))}
  <div class="vx-page">
    <header class="vx-hero">
      <div>
        <p class="vx-kicker">🌍 ${T("ESOL teacher program", "Programa para maestros ESOL")}</p>
        <h1 tabindex="-1">${T("Same thinking, a clear way in", "El mismo pensamiento, un camino claro")}</h1>
        <p class="vx-lede">${T(
          "Keep grade-level cognitive demand and change only the linguistic access: visuals, frames, cognates, word parts, and talk structures at the right proficiency level.",
          "Mantén la exigencia cognitiva del grado y cambia solo el acceso lingüístico: visuales, oraciones modelo, cognados, partes de palabras y estructuras orales en el nivel adecuado.",
        )}</p>
        <div class="vx-hero-actions">
          <a class="vx-btn" href="${BASE}/reading-studio">📚 ${T("Reading Studio", "Estudio de lectura")}</a>
          <a class="vx-btn secondary" href="${BASE}/vocabulary-classroom">🍎 ${T("Classroom program", "Programa de aula")}</a>
          <a class="vx-btn quiet" href="${BASE}/wordbook">📖 ${T("Wordbook", "Diccionario")}</a>
        </div>
      </div>
      <img src="${BASE}/pictures/vocab-ecosystem/vocab_migration.jpg" alt="${T("Geese and monarch butterflies migrating over an autumn river valley", "Gansos y mariposas monarca migrando sobre un valle de otoño")}" width="900" height="675" loading="lazy" />
    </header>
    <p class="vx-card" style="border-left:5px solid #0f766e;max-width:none"><strong>${T("A note on proficiency", "Una nota sobre el dominio del idioma")}</strong> ${T(
      "A WIDA level describes how much English a student can use right now. It does not describe intelligence, and it never justifies giving a student easier thinking. Below, every level works on the same word and the same grade-level idea.",
      "El nivel WIDA describe cuánto inglés puede usar un estudiante ahora. No describe su inteligencia y nunca justifica darle un pensamiento más fácil. Abajo, cada nivel trabaja la misma palabra y la misma idea del grado.",
    )}</p>
    <nav class="vx-tabs" role="tablist" aria-label="${T("Program sections", "Secciones del programa")}">
      ${TABS.map(([key, label]) => `<button type="button" class="vx-tab" role="tab" aria-selected="${state.tab === key}" data-act="tab" data-tab="${key}">${label}</button>`).join("")}
    </nav>
    <p class="vx-note" role="status" id="vxMessage">${safe(state.message)}</p>
    <div id="vxMain"></div>
  </div>`;
}

function widaPanel() {
  const item = chosenItem();
  const levels = LEVELS.map(([key, title, note]) => {
    const frame = item ? frameFor(item, key) : "";
    const active = state.level === key;
    return `<article class="vx-card" style="${active ? "border-color:#0f766e;border-width:2px" : ""}">
      <h3>${safe(title)}</h3>
      <p class="vx-note">${safe(note)}</p>
      ${frame ? `<p class="vx-frame"><strong>${T("Frame", "Oración modelo")}:</strong> ${safe(frame)}</p>` : ""}
      ${
        key === "enteringEmerging"
          ? `<ul class="vx-note"><li>${T("Picture + word + home-language word", "Dibujo + palabra + palabra en su idioma")}</li><li>${T("Point and say; one-word or phrase answer", "Señalar y decir; respuesta de una palabra o frase")}</li><li>${T("Word bank of 4 choices", "Banco de 4 opciones")}</li></ul>`
          : key === "developingExpanding"
            ? `<ul class="vx-note"><li>${T("Two connected sentences with because", "Dos oraciones unidas con because")}</li><li>${T("Sentence frame with 2 blanks", "Oración modelo con 2 espacios")}</li><li>${T("Partner turn-and-talk, 90 seconds", "Conversación con un compañero, 90 segundos")}</li></ul>`
            : `<ul class="vx-note"><li>${T("Claim, evidence, reasoning paragraph", "Párrafo de afirmación, evidencia y razonamiento")}</li><li>${T("Compare two sources or examples", "Comparar dos fuentes o ejemplos")}</li><li>${T("Academic word choice and qualification", "Elección de palabras académicas y matices")}</li></ul>`
      }
      <button type="button" class="vx-btn secondary" data-act="level" data-level="${key}">${T("Use this level", "Usar este nivel")}</button>
    </article>`;
  });
  return `<section class="vx-section">
    <div class="vx-section-head"><h2>${T("One word, three ways in", "Una palabra, tres caminos")}</h2>
      <button type="button" class="vx-btn quiet" data-act="next-word">${T("Another word", "Otra palabra")}</button></div>
    <div class="vx-card">
      <p class="vx-kicker">${T("Target word", "Palabra objetivo")}</p>
      <h3>${safe(item.word)} <span class="vx-note">${safe([item.syllables, item.partOfSpeech, item.tier].join(" · "))}</span></h3>
      <p>${safe(item.simpleDefinition)}</p>
      <p><em>${safe(item.exampleSentence)}</em></p>
      ${item.spanishTranslation ? `<p class="vx-note">${T("Home-language bridge", "Puente al idioma de casa")}: <span lang="es">${safe(item.spanishTranslation)}</span>${item.isCognate ? " · " + T("cognate", "cognado") : ""}</p>` : ""}
      <button type="button" class="vx-btn" data-act="card" data-id="${safe(item.id)}">${T("Open the full card", "Abrir la ficha completa")}</button>
    </div>
    <div class="vx-grid">${levels.join("")}</div>
    <article class="vx-card">
      <h3>${T("Gradual release and scaffold fading", "Liberación gradual y retiro de apoyos")}</h3>
      <table class="vx-table"><thead><tr><th>${T("Stage", "Etapa")}</th><th>${T("Teacher", "Maestro")}</th><th>${T("Student", "Estudiante")}</th></tr></thead>
        <tbody>
          <tr><td>${T("I do", "Yo lo hago")}</td><td>${T("Model the word and frame aloud.", "Modela la palabra y la oración en voz alta.")}</td><td>${T("Listen and point.", "Escucha y señala.")}</td></tr>
          <tr><td>${T("We do", "Lo hacemos")}</td><td>${T("Build the sentence together; keep the frame visible.", "Construyan la oración juntos; mantén la oración visible.")}</td><td>${T("Add one word or phrase.", "Agrega una palabra o frase.")}</td></tr>
          <tr><td>${T("You do together", "Ustedes lo hacen")}</td><td>${T("Remove the word bank; keep the frame.", "Retira el banco de palabras; mantén la oración.")}</td><td>${T("Say the sentence with a partner.", "Di la oración con un compañero.")}</td></tr>
          <tr><td>${T("You do alone", "Lo haces solo")}</td><td>${T("Remove the frame; ask for a reason.", "Retira la oración; pide una razón.")}</td><td>${T("Write two sentences from memory.", "Escribe dos oraciones de memoria.")}</td></tr>
        </tbody></table>
    </article>
  </section>`;
}

function usesPanel() {
  const use = state.use;
  const words = filtered().filter((item) => item.widaUse === use);
  const descriptions = {
    Narrate: "Tell what happened, in order, with a clear beginning and end.",
    Inform: "Name, describe and classify with accurate details.",
    Explain: "Show how or why something works, with evidence.",
    Argue: "Take a position and support it with reasons and evidence.",
    Everyday: "Use the word in classroom and home routines.",
  };
  return `<section class="vx-section">
    <h2>${T("Key language uses", "Usos clave del lenguaje")}</h2>
    <div class="vx-chips">${WIDA_USES.map((u) => `<button type="button" class="vx-chip" aria-pressed="${use === u}" data-act="use" data-use="${u}">${u}</button>`).join("")}</div>
    <p class="vx-lede">${safe(descriptions[use] || "")}</p>
    <div class="vx-words">${words.map(wordCard).join("") || `<div class="vx-empty"><p>${T("No words in this use and filter yet.", "Aún no hay palabras en este uso y filtro.")}</p></div>`}</div>
  </section>`;
}

function wordCard(item) {
  return `<article class="vx-card">
    <div class="vx-word-top"><strong>${safe(item.word)}</strong><span class="vx-tier">${safe(item.tier)}</span></div>
    <p class="vx-def">${safe(item.simpleDefinition)}</p>
    <p class="vx-note">${safe(item.subject)} · ${safe(item.gradeBands.join(", "))} · ${safe(item.widaUse)}</p>
    ${item.isCognate ? `<p class="vx-note">🔗 ${T("Cognate", "Cognado")}: <span lang="es">${safe(item.spanishTranslation)}</span></p>` : ""}
    <div class="vx-hero-actions">
      <button type="button" class="vx-btn secondary" data-act="card" data-id="${safe(item.id)}">${T("Open card", "Abrir ficha")}</button>
      <button type="button" class="vx-btn quiet" data-act="save-word" data-id="${safe(item.id)}">＋ ${T("Word set", "Conjunto")}</button>
    </div>
  </article>`;
}

function wordsPanel() {
  const words = filtered().filter((item) => item.morphology);
  const cognates = filtered().filter((item) => item.isCognate);
  const families = new Map();
  for (const item of words) for (const family of item.morphology.wordFamily || []) families.set(family, (families.get(family) || 0) + 1);
  return `<section class="vx-section">
    <h2>${T("Morphology and word formation", "Morfología y formación de palabras")}</h2>
    <table class="vx-table"><thead><tr><th>${T("Word", "Palabra")}</th><th>${T("Parts", "Partes")}</th><th>${T("Family", "Familia")}</th><th>${T("Meaning clue", "Pista de significado")}</th></tr></thead>
      <tbody>${words
        .map((item) => {
          const m = item.morphology;
          return `<tr><td><button type="button" class="vx-term" data-act="card" data-id="${safe(item.id)}">${safe(item.word)}</button></td>
            <td>${safe([m.prefix, m.root, m.suffix].filter(Boolean).join(" + "))}</td>
            <td>${safe((m.wordFamily || []).join(", "))}</td>
            <td>${safe([m.prefixMeaning, m.rootMeaning, m.suffixMeaning].filter(Boolean).join("; "))}</td></tr>`;
        })
        .join("")}</tbody></table>
    <h2 style="margin-top:1.4rem">${T("Cognates and false friends", "Cognados y falsos amigos")}</h2>
    <p class="vx-lede">${T(
      "A true cognate is a fast bridge. A false friend is a trap worth naming before reading.",
      "Un cognado verdadero es un puente rápido. Un falso amigo es una trampa que conviene nombrar antes de leer.",
    )}</p>
    <table class="vx-table"><thead><tr><th>${T("English", "Inglés")}</th><th>${T("Looks like (Spanish)", "Parece (español)")}</th><th>${T("It actually means", "En realidad significa")}</th><th>${T("Say this instead", "Di esto")}</th><th>${T("Teaching move", "Movimiento de enseñanza")}</th></tr></thead>
      <tbody>${(programs.FALSE_FRIENDS || [])
        .map(
          (row) => `<tr><td>${safe(row.english)}</td><td lang="es">${safe(row.falseFriend)}</td><td>${safe(row.actualMeaning)}</td><td lang="es">${safe(row.correctSpanish)}</td><td>${safe(row.teachingTip)}</td></tr>`,
        )
        .join("")}</tbody></table>
    <div class="vx-words" style="margin-top:1rem">${cognates.slice(0, 8).map((item) => `<div class="vx-card"><strong>${safe(item.word)}</strong> → <span lang="es">${safe(item.spanishTranslation)}</span><p class="vx-note">${safe(item.cognateNote)}</p></div>`).join("")}</div>
    <h2 style="margin-top:1.4rem">${T("Context-clue routine", "Rutina de pistas de contexto")}</h2>
    <ol>
      <li>${T("Read the sentence before and after the word.", "Lee la oración antes y después de la palabra.")}</li>
      <li>${T("Name the part of speech and the word parts you know.", "Nombra el tipo de palabra y las partes que conoces.")}</li>
      <li>${T("Say a likely meaning, then check it against the whole paragraph.", "Di un significado probable y compruébalo con todo el párrafo.")}</li>
      <li>${T("Try the meaning in a new sentence. If it does not fit, choose again.", "Prueba el significado en una oración nueva. Si no encaja, elige otra vez.")}</li>
    </ol>
    <h3>${T("Word families in this bank", "Familias de palabras en este banco")}</h3>
    <p class="vx-note">${[...families.entries()].slice(0, 24).map(([w]) => safe(w)).join(" · ")}</p>
  </section>`;
}

function groupPanel() {
  const tracks = programs.INTERVENTION_TRACKS || [];
  const track = tracks.find((row) => row.id === state.groupTrack) || tracks[0];
  if (!track) return `<div class="vx-empty"><p>${T("The group sequences are loading.", "Las secuencias se están cargando.")}</p></div>`;
  return `<section class="vx-section">
    <h2>${T("Fifteen-minute small-group sequence", "Secuencia de quince minutos en grupo pequeño")}</h2>
    <div class="vx-chips">${tracks.map((row) => `<button type="button" class="vx-chip" aria-pressed="${track.id === row.id}" data-act="track" data-id="${row.id}">${safe(row.title)}</button>`).join("")}</div>
    <article class="vx-card">
      <h3>${safe(track.title)}</h3>
      <p class="vx-note">${safe(track.cadence)}</p>
      <p>${safe(track.focus)}</p>
      <ol>${(track.routine || []).map((step) => `<li>${safe(step)}</li>`).join("")}</ol>
      <p class="vx-note">${T("Words in this track", "Palabras en esta secuencia")}: ${(track.wordIds || []).map((id) => safe(bank.find((item) => item.id === id)?.word || id)).join(", ")}</p>
      <div class="vx-hero-actions">
        <button type="button" class="vx-btn secondary" data-act="track-set" data-id="${safe(track.id)}">${T("Save these words as a set", "Guardar estas palabras como conjunto")}</button>
      </div>
    </article>
    <article class="vx-card">
      <h3>${T("Four domains in one cycle", "Cuatro dominios en un ciclo")}</h3>
      <table class="vx-table"><thead><tr><th>${T("Domain", "Dominio")}</th><th>${T("Minutes", "Minutos")}</th><th>${T("Move", "Movimiento")}</th></tr></thead>
        <tbody>
          <tr><td>${T("Listening", "Escuchar")}</td><td>3</td><td>${T("Say the word twice; students point to the picture or hold up 1–4 fingers.", "Di la palabra dos veces; los estudiantes señalan el dibujo o muestran un número.")}</td></tr>
          <tr><td>${T("Speaking", "Hablar")}</td><td>4</td><td>${T("Choral echo, then partner sentence with the level frame.", "Eco coral y luego una oración con un compañero usando la oración modelo.")}</td></tr>
          <tr><td>${T("Reading", "Leer")}</td><td>4</td><td>${T("Read the short passage; tap two target words; state the clue.", "Lean el pasaje corto; toquen dos palabras; digan la pista.")}</td></tr>
          <tr><td>${T("Writing", "Escribir")}</td><td>4</td><td>${T("Write one sentence; revise it once with a stronger word.", "Escriban una oración; revísenla una vez con una palabra más precisa.")}</td></tr>
        </tbody></table>
    </article>
  </section>`;
}

function evidencePanel() {
  const entries = listEntries();
  const due = dueEntries(entries).length;
  const mastered = entries.filter((entry) => entry.mastery === "mastered").length;
  const recent = entries.slice(0, 5);
  const framesShown = filtered().slice(0, 3);
  const recommendations = [];
  if (!entries.length) recommendations.push("Start with two words from the current unit. Save them from a reading passage so the definition arrives in context.");
  if (due > 0) recommendations.push(`Run a three-minute retrieval warm-up on the ${due} word${due === 1 ? "" : "s"} due today. Ask for meaning first, then a sentence.`);
  if (entries.some((entry) => !entry.personalNote)) recommendations.push("Ask students to write one personal note or home-language word for each saved word; the note is the evidence of ownership.");
  if (entries.some((entry) => entry.mastery === "new")) recommendations.push("Model one sentence frame for the words still marked new, then remove the frame and ask for a second sentence.");
  if (!recommendations.length) recommendations.push("Keep the current cycle. Add one compare-and-contrast frame so students use two words in one sentence.");
  return `<section class="vx-section">
    <h2>${T("Evidence and next step", "Evidencia y siguiente paso")}</h2>
    <p class="vx-card" style="border-left:5px solid #b45309;max-width:none"><strong>${T("What this is", "Qué es esto")}</strong> ${T(
      "These numbers come only from words saved on this device. They are instructional evidence, not a validated assessment or a prediction about a student.",
      "Estos números vienen solo de las palabras guardadas en este dispositivo. Son evidencia instruccional, no una evaluación validada ni una predicción sobre un estudiante.",
    )}</p>
    <div class="vx-grid">
      <div class="vx-card"><h3>${entries.length}</h3><p>${T("saved words", "palabras guardadas")}</p></div>
      <div class="vx-card"><h3>${due}</h3><p>${T("due for review", "para repasar")}</p></div>
      <div class="vx-card"><h3>${mastered}</h3><p>${T("marked mastered", "marcadas como dominadas")}</p></div>
    </div>
    <article class="vx-card">
      <h3>${T("Recommended next moves", "Próximos movimientos recomendados")}</h3>
      <ul>${recommendations.map((row) => `<li>${safe(row)}</li>`).join("")}</ul>
    </article>
    <article class="vx-card">
      <h3>${T("Recent words", "Palabras recientes")}</h3>
      ${recent.length ? `<ul>${recent.map((entry) => `<li><strong>${safe(entry.word)}</strong> · ${safe(entry.mastery)} · ${safe(entry.subject)}</li>`).join("")}</ul>` : `<p class="vx-note">${T("No words saved on this device yet.", "Aún no hay palabras guardadas en este dispositivo.")}</p>`}
    </article>
    <article class="vx-card">
      <h3>${T("Differentiated quick check", "Comprobación diferenciada")}</h3>
      <p>${T("Use the same three words at every level. Change the support, not the thinking.", "Usa las mismas tres palabras en cada nivel. Cambia el apoyo, no el pensamiento.")}</p>
      ${framesShown.map((item) => `<div><strong>${safe(item.word)}</strong>
        <ul class="vx-note"><li>1–2: ${safe(frameFor(item, "enteringEmerging"))}</li><li>3–4: ${safe(frameFor(item, "developingExpanding"))}</li><li>5–6: ${safe(frameFor(item, "bridgingReaching"))}</li></ul></div>`).join("")}
      <a class="vx-btn" href="${BASE}/wordbook">${T("Open student practice", "Abrir práctica del estudiante")}</a>
    </article>
  </section>`;
}

function paint() {
  if (!rootEl) return;
  const main = rootEl.querySelector("#vxMain");
  if (!main) return;
  main.innerHTML =
    state.tab === "wida"
      ? widaPanel()
      : state.tab === "uses"
        ? usesPanel()
        : state.tab === "words"
          ? wordsPanel()
          : state.tab === "group"
            ? groupPanel()
            : evidencePanel();
  rootEl.querySelectorAll("[role='tab']").forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.tab === state.tab)));
  const msg = rootEl.querySelector("#vxMessage");
  if (msg) msg.textContent = state.message;
}

function setMessage(text) {
  state.message = text;
  announce(text);
  paint();
}

function onClick(event) {
  const el = event.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act;
  if (act === "tab") {
    state.tab = el.dataset.tab;
    paint();
    return;
  }
  if (act === "level") {
    state.level = el.dataset.level;
    announce(`${el.dataset.level} selected.`);
    paint();
    return;
  }
  if (act === "use") {
    state.use = el.dataset.use;
    paint();
    return;
  }
  if (act === "track") {
    state.groupTrack = el.dataset.id;
    paint();
    return;
  }
  if (act === "next-word") {
    const list = filtered();
    if (!list.length) return;
    const at = list.findIndex((item) => item.id === state.chosen);
    state.chosen = list[(at + 1) % list.length].id;
    paint();
    return;
  }
  if (act === "card") {
    const item = bank.find((row) => row.id === el.dataset.id);
    if (item) openVocabCard(item, { sourceLabel: "ESOL Teacher Vocabulary", opener: el, band: "6-8" });
    return;
  }
  if (act === "save-word") {
    const item = bank.find((row) => row.id === el.dataset.id);
    if (!item) return;
    const set = {
      title: `ESOL · ${item.subject} · ${item.widaUse}`,
      hub: "esol",
      gradeBand: item.gradeBands[item.gradeBands.length - 1],
      subject: item.subject,
      widaFocus: item.widaUse,
      wordIds: [item.id],
    };
    const existing = listSets().find((row) => row.title === set.title && row.hub === "esol");
    if (existing) {
      set.id = existing.id;
      set.wordIds = [...new Set([...existing.wordIds, item.id])].slice(0, 24);
      set.createdAtMs = existing.createdAtMs;
    } else set.title = `${set.title} (${item.gradeBands[0]})`;
    saveSet(set);
    setMessage(`Added ${item.word} to an ESOL set.`);
    return;
  }
  if (act === "track-set") {
    const track = (programs.INTERVENTION_TRACKS || []).find((row) => row.id === el.dataset.id);
    if (!track) return;
    saveSet({
      title: track.title,
      hub: "esol",
      gradeBand: "6-8",
      subject: "ELA",
      widaFocus: "Explain",
      wordIds: track.wordIds,
      customNotes: track.focus,
    });
    setMessage("Saved the track as an ESOL word set.");
  }
}

function onInput(event) {
  const field = event.target.dataset.field;
  if (!field) return;
  state[field] = event.target.value;
  if (["band", "subject"].includes(field)) paint();
}

export async function render(ctx) {
  I = i18nFor(ctx);
  void ensureStylesheet("vocab-ecosystem.css");
  bank = await loadBank();
  programs = await loadTeacherPrograms();
  state.tab = "wida";
  state.message = "";
  return {
    title: `ESOL Teacher Vocabulary · ${ctx.band}`,
    html: raw(shell(ctx)),
  };
}

export function mount(root) {
  rootEl = root;
  paint();
  root.addEventListener("click", onClick);
  root.addEventListener("input", onInput);
}

export function unmount() {
  rootEl = null;
}
