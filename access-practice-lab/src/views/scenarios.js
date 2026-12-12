// Real-Life Scenarios (/scenarios): branching conversation simulations with illustrated characters. The learner chooses
// what to say, hears how it lands, can try a different choice, then practices saying the lines they chose (Web Speech
// to hear a model, MediaRecorder to record, speech-to-text to see their words, or typing). Feedback is about the
// language target (politeness, clarity, question forms, requests, apologies, polite disagreement), never pronunciation.
import { recorderHTML, setComponentsI18n } from "../components.js";
import { SCENES } from "../content/scenarios.js";
import { i18nFor } from "../i18n.js";
import {
  GROUPS,
  PLACE_GROUP,
  QUALITY,
  TAGS,
  checkLine,
  choiceOf,
  currentNode,
  nodeOf,
  summarize,
  transcript,
} from "../lang/scenarios.js";
import {
  LP_PALETTE,
  analyzeSpeakingResponse,
  createAudioIntelController,
  createInkStoryRunner,
} from "../platform/oss-engines.js";
import { canRecord, isRecording } from "../recorder.js";
import { canDictate, startDictation } from "../stt.js";
import { characterStatusHTML, stateForReply } from "../ui/character-state.js";
import { announce, ensureStylesheet, html, icon, raw } from "../util.js";
import { LEARNER_LOOKS, characterSVG, placeThumbSVG, sceneSVG } from "./scenario-art.js";
import { heroArt } from "./studio-art.js";
import {
  LEVELS,
  bandFor,
  levelOf,
  levelPickerHTML,
  loadState,
  recordEvidence,
  saveState,
  speakBtn,
  studioCrumbs,
  studioHero,
  studioHref,
} from "./studio-kit.js";

export const SC_KEY = "accessPracticeLab:v1:scenarios";
const DEFAULT = { level: "B", look: 0, cur: null, done: {} };
const state = () => loadState(SC_KEY, DEFAULT);
const forBand = (band) => SCENES.filter((s) => s.b === band || s.b === "both");
const href = (id, band) => studioHref("scenarios", id, band);
const QUALITY_ICON = { 2: "check", 1: "bulb", 0: "alert" };
const KIND_USE = { disagree: "Argue", explain: "Explain", describe: "Inform" };

let ui = { es: false, say: {}, dict: null };
let current = "";

// ============================================================================
// INTERACTIVE BRANCHING STORIES (InkJS 2.4.0 — Lazy-Loaded on Open)
// ============================================================================

export const INK_STORAGE_KEY = "lp.ink.story.v1";

export const INK_STORIES = Object.freeze([
  {
    id: "g35-soil-mystery",
    band: "3-5",
    title: "The Science Fair Soil Mystery",
    titleEs: "El misterio de la tierra para la feria de ciencias",
    summary:
      "Investigate why two bean plants in the science lab grew differently by testing soil moisture, drainage, and building an evidence-based claim.",
    summaryEs:
      "Investiga por qué dos plantas de frijol crecieron diferente probando la humedad y el drenaje de la tierra.",
    targetVocab: ["moisture", "absorb", "drainage", "evidence", "compare"],
    reflectionPrompt:
      "Explain which soil helped the bean plant grow better and why. Try using 'because', 'but', or 'so' and at least one science word.",
    reflectionPromptEs:
      "Explica qué tierra ayudó más a la planta de frijol y por qué. Usa 'because', 'but' o 'so' y al menos una palabra de ciencias.",
    ink: `-> start

=== start ===
Two bean seedlings sit on the sunny table before the science fair. Tray A has dark compost soil, and Tray B has pale sandy soil. #speaker:Narrator #vocab:moisture\\|water held inside soil or air #es:Dos plántulas de frijol están en la mesa soleada: la bandeja A tiene tierra oscura con abono y la bandeja B tiene tierra arenosa.
"Look at the leaves," Maya says. "Both trays got the same half-cup of water yesterday, so why is Tray B already drooping?" #speaker:Maya (Lab Partner) #vocab:compare\\|notice how two things are alike or different #es:«Mira las hojas», dice Maya. «Ambas bandejas recibieron la misma cantidad de agua ayer, así que ¿por qué la bandeja B ya está caída?»
* [Check the moisture in both trays with your fingers.] -> inspect_moisture
* [Measure how much water drained into the catch saucers.] -> compare_drainage

=== inspect_moisture ===
You press a clean wooden stick into each tray. Tray A feels cool and damp, while Tray B feels dry and crumbly. #speaker:Narrator #vocab:absorb\\|soak up and hold liquid #es:Presionas un palito de madera en cada bandeja: la bandeja A está húmeda y fresca, pero la bandeja B está seca.
"Aha! The dark compost can absorb and hold moisture around the roots," Maya notes in her lab notebook. #speaker:Maya (Lab Partner) #checkpoint:Observation Check — Describe what you noticed in Tray A versus Tray B. #es:«¡Ajá! La tierra oscura puede absorber y retener la humedad alrededor de las raíces», anota Maya.
* [Test how fast water drains through both soils next.] -> compare_drainage
* [Share your claim with Mr. Delgado now.] -> evidence_claim

=== compare_drainage ===
You pour 50 milliliters of water slowly into each sample cup. Water rushes straight through the sandy soil, whereas the compost soil drips slowly. #speaker:Narrator #vocab:drainage\\|how water moves through and out of soil #es:Viertes 50 mililitros de agua en cada vaso: el agua pasa rápido por la arena, pero gotea despacio en el abono.
"Fast drainage leaves the sandy roots thirsty," Mr. Delgado explains. "Good scientists compare both moisture and drainage before making a claim." #speaker:Mr. Delgado (Science Teacher) #checkpoint:Evidence Check — Connect drainage speed to what happened to the leaves. #es:«El drenaje rápido deja las raíces con sed», explica el Sr. Delgado.
* [Build your final evidence claim for the science fair board.] -> evidence_claim

=== evidence_claim ===
Mr. Delgado hands you an index card for the display board. "Which explanation uses clear evidence from our test?" #speaker:Mr. Delgado (Science Teacher) #vocab:evidence\\|facts or observations that support an idea #es:El Sr. Delgado te entrega una tarjeta para la presentación: «¿Qué explicación usa evidencia clara de nuestra prueba?»
* ["Tray A stayed healthier because compost soil absorbs moisture, whereas sandy soil lets water drain too quickly."] -> conclusion_strong
* ["Tray A is better because I like dark soil more than sand."] -> conclusion_revise

=== conclusion_strong ===
"Strong scientific reasoning!" Mr. Delgado says. "You used evidence from both trays and linked cause and effect clearly." #speaker:Mr. Delgado (Science Teacher) #checkpoint:Final Reflection — Write or speak your own summary for the science fair judges. #es:«¡Excelente razonamiento científico! Usaste evidencia de ambas bandejas y conectaste causa y efecto.»
-> END

=== conclusion_revise ===
Maya smiles. "We can make that stronger! Instead of an opinion, let's name the moisture and drainage we measured so judges see our evidence." #speaker:Maya (Lab Partner) #checkpoint:Revision Check — Rewrite the claim using a measured observation from the test. #es:Maya sonríe: «Podemos hacerlo más fuerte nombrando la humedad y el drenaje que medimos como evidencia.»
-> END
`,
  },
  {
    id: "g68-harbor-water",
    band: "6-8",
    title: "Baltimore Harbor Water Quality Investigation",
    titleEs: "Investigación de la calidad del agua en el puerto de Baltimore",
    summary:
      "Join a student watershed team along the Inner Harbor to analyze storm runoff, turbidity readings, and natural filtration solutions.",
    summaryEs:
      "Únete a un equipo estudiantil de cuencas en el puerto para analizar la escorrentía, la turbidez y soluciones de filtración natural.",
    targetVocab: ["watershed", "runoff", "turbidity", "filtration", "evidence"],
    reflectionPrompt:
      "Propose one action to improve harbor water quality and justify it with data from the investigation. Use connectors such as 'because', 'however', or 'therefore'.",
    reflectionPromptEs:
      "Propón una acción para mejorar la calidad del agua del puerto y justifícala con datos usando conectores como 'because', 'however' o 'therefore'.",
    ink: `-> start

=== start ===
Morning fog lifts over the Baltimore Inner Harbor as your field team unpacks water-testing kits beside Pier 5. Yesterday's rainstorm washed leaves and grit down nearby streets. #speaker:Narrator #vocab:watershed\\|an area of land where all rainfall drains into the same river or harbor #es:La neblina matutina se levanta sobre el puerto de Baltimore mientras tu equipo prepara los kits después de la tormenta de ayer.
"Welcome to the watershed monitoring station," Dr. Okafor says. "After heavy rain, urban runoff enters the harbor fast. Where should our team gather evidence first?" #speaker:Dr. Okafor (Watershed Scientist) #vocab:runoff\\|rainwater that flows across pavement and soil into storm drains #es:«Bienvenidos a la estación de monitoreo», dice la Dra. Okafor. «Después de la lluvia fuerte, la escorrentía urbana entra rápido al puerto.»
* [Measure water clarity with the turbidity tube at the pier.] -> test_turbidity
* [Walk upstream to map where pavement sends storm runoff.] -> map_runoff

=== test_turbidity ===
You lower a clear turbidity tube into the sample bucket. The black-and-white disk disappears at 22 centimeters, showing cloudy water packed with suspended sediment. #speaker:Narrator #vocab:turbidity\\|how cloudy water is because of tiny floating particles #es:Bajas el tubo de turbidez en el balde de muestra: el disco desaparece a los 22 centímetros, lo que muestra agua turbia.
"High turbidity blocks sunlight that underwater bay grasses need," Devon observes. "However, our clarity reading was 48 centimeters on a dry Tuesday." #speaker:Devon (Field Partner) #checkpoint:Data Analysis — Compare the dry-day reading (48 cm) to the post-storm reading (22 cm). #es:«La alta turbidez bloquea la luz solar que necesitan las plantas acuáticas», observa Devon.
* [Trace the storm drains upstream to see what carried the sediment.] -> map_runoff
* [Synthesize your findings for the harbor stewardship report.] -> synthesize_findings

=== map_runoff ===
Two blocks uphill, rain raced across a wide asphalt parking lot straight into a grate, whereas a nearby rain garden trapped water in deep mulch and native roots. #speaker:Narrator #vocab:filtration\\|the process of removing particles as water passes through soil, roots, or filters #es:Dos cuadras arriba, la lluvia corrió rápido sobre el estacionamiento de asfalto, mientras que un jardín de lluvia cercano filtró el agua.
"Notice the contrast," Dr. Okafor points out. "Pavement speeds up runoff, but native plant roots slow water down and provide natural filtration." #speaker:Dr. Okafor (Watershed Scientist) #checkpoint:Cause & Effect — Explain how the rain garden changes runoff before it reaches the harbor. #es:«El pavimento acelera la escorrentía, pero las raíces nativas frenan el agua y ofrecen filtración natural.»
* [Synthesize your findings for the harbor stewardship report.] -> synthesize_findings

=== synthesize_findings ===
Back at Pier 5, Dr. Okafor asks your team to draft a concise recommendation for the city watershed council. #speaker:Dr. Okafor (Watershed Scientist) #vocab:evidence\\|measured observations and data used to justify a claim #es:De vuelta en el muelle 5, la Dra. Okafor pide redactar una recomendación breve para el consejo de cuencas.
* ["Adding rain gardens reduces runoff and lowers turbidity; therefore, more sunlight can reach bay grasses."] -> conclusion_strong
* ["The harbor looked cloudy today, so we should stop testing after storms."] -> conclusion_revise

=== conclusion_strong ===
"Clear, evidence-based advocacy," Dr. Okafor says. "You connected storm runoff, turbidity data, and natural filtration into a realistic solution." #speaker:Dr. Okafor (Watershed Scientist) #checkpoint:Final Reflection — Draft your spoken or written recommendation for the watershed council. #es:«Una propuesta clara y basada en evidencia», dice la Dra. Okafor. «Conectaste la escorrentía, la turbidez y la filtración.»
-> END

=== conclusion_revise ===
Devon shakes his head thoughtfully. "Stopping tests hides the data, but it does not reduce runoff. Let's revise our claim to pair our turbidity evidence with a filtration solution." #speaker:Devon (Field Partner) #checkpoint:Revision Check — Propose an action backed by your turbidity and runoff observations. #es:Devon dice: «Dejar de medir oculta los datos, pero no reduce la escorrentía. Revisemos la propuesta usando la evidencia.»
-> END
`,
  },
]);

const inkAudio = createAudioIntelController({ rate: 1 });

const inkUi = {
  open: false,
  storyId: "g35-soil-mystery",
  focusMode: false,
  showEs: false,
  speed: 1,
  loading: false,
  error: "",
  runner: null,
  runnerStoryId: "",
  history: [],
  choices: [],
  ended: false,
  resumed: false,
  activeVocab: null,
  speakingIdx: -1,
  reflectText: "",
  reflectResult: null,
  reflectDict: null,
};

function loadInkSavedMap() {
  try {
    return JSON.parse(localStorage.getItem(INK_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveInkProgress(storyId, stateJson, history, choices, ended) {
  try {
    const all = loadInkSavedMap();
    all[storyId] = {
      stateJson,
      history: history.slice(-18),
      choices,
      ended,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(INK_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors in restricted browsing modes.
  }
}

function clearInkProgress(storyId) {
  try {
    const all = loadInkSavedMap();
    delete all[storyId];
    localStorage.setItem(INK_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage errors.
  }
}

function getInkStory(storyId) {
  return INK_STORIES.find((s) => s.id === storyId) || INK_STORIES[0];
}

function escInk(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderInkReaderBody() {
  const host = document.querySelector("[data-ink-body]");
  if (!host) return;
  const story = getInkStory(inkUi.storyId);

  if (inkUi.loading) {
    host.innerHTML = `<p role="status" style="color:${LP_PALETTE.slate};padding:12px 0;">Loading interactive story engine…</p>`;
    return;
  }
  if (inkUi.error) {
    host.innerHTML = `<p role="alert" style="color:${LP_PALETTE.coral};font-weight:600;">${escInk(inkUi.error)}</p>`;
    return;
  }

  const latestParagraphs = inkUi.history.slice(-6);
  const allVocab = [];
  const seenVocab = new Set();
  for (const p of inkUi.history) {
    for (const v of p.tags?.vocab || []) {
      const k = v.term.toLowerCase();
      if (!seenVocab.has(k)) {
        seenVocab.add(k);
        allVocab.push(v);
      }
    }
  }
  const latestCheckpoint = [...inkUi.history].reverse().find((p) => p.tags?.checkpoint)?.tags.checkpoint || "";

  const currentPlainText = latestParagraphs.map((p) => p.text).join(" ");
  const spokenSentences = inkAudio.splitSentences(currentPlainText);

  const focusWrapStyle = inkUi.focusMode
    ? `background:${LP_PALETTE.white};border:2px solid ${LP_PALETTE.navy};border-radius:14px;padding:22px 24px;max-width:740px;margin:0 auto;font-size:1.12rem;line-height:1.75;box-shadow:0 6px 20px rgba(23,50,77,0.1);`
    : `background:${LP_PALETTE.paper};border:1px solid ${LP_PALETTE.border};border-radius:12px;padding:16px;font-size:1rem;line-height:1.55;`;

  const paragraphsHtml = latestParagraphs
    .map((p, idx) => {
      const spk = p.tags?.speaker
        ? `<div style="font-size:0.82rem;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:${LP_PALETTE.tealDark};margin-bottom:3px;">${escInk(p.tags.speaker)}</div>`
        : "";
      const esLine =
        inkUi.showEs && p.tags?.es
          ? `<p lang="es" style="margin:6px 0 0;font-size:0.9rem;color:${LP_PALETTE.slate};font-style:italic;">${escInk(p.tags.es)}</p>`
          : "";
      const isLast = idx === latestParagraphs.length - 1;
      const borderCol = isLast ? LP_PALETTE.teal : LP_PALETTE.border;
      return `<article style="background:${LP_PALETTE.white};border-left:4px solid ${borderCol};border-radius:8px;padding:12px 14px;margin-bottom:10px;">
        ${spk}
        <p style="margin:0;color:${LP_PALETTE.ink};">${escInk(p.text)}</p>
        ${esLine}
      </article>`;
    })
    .join("");

  const activeSentenceHtml =
    inkUi.speakingIdx >= 0 && spokenSentences[inkUi.speakingIdx]
      ? `<div role="status" aria-live="polite" style="background:#FFF8E6;border:1px solid ${LP_PALETTE.amber};border-radius:8px;padding:8px 12px;margin-bottom:10px;font-size:0.92rem;color:${LP_PALETTE.navy};">
          <strong>Reading sentence ${inkUi.speakingIdx + 1} of ${spokenSentences.length}:</strong>
          <mark style="background:#F7DF9C;color:${LP_PALETTE.navy};padding:1px 4px;border-radius:4px;">${escInk(spokenSentences[inkUi.speakingIdx])}</mark>
        </div>`
      : "";

  const vocabHtml = allVocab.length
    ? `<div style="margin:12px 0;padding:10px 12px;background:${LP_PALETTE.white};border:1px solid ${LP_PALETTE.border};border-radius:10px;">
        <div style="font-size:0.84rem;font-weight:700;color:${LP_PALETTE.navy};margin-bottom:6px;">Key Vocabulary (tap a word for its meaning)</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${allVocab
            .map((v) => {
              const active = inkUi.activeVocab?.term === v.term;
              return `<button type="button" data-ink-vocab="${escInk(v.term)}" aria-pressed="${String(active)}" style="background:${active ? LP_PALETTE.navy : LP_PALETTE.paper};color:${active ? LP_PALETTE.white : LP_PALETTE.navy};border:1px solid ${LP_PALETTE.navy};border-radius:999px;padding:4px 10px;font-size:0.85rem;font-weight:600;cursor:pointer;">${escInk(v.term)}</button>`;
            })
            .join("")}
        </div>
        ${
          inkUi.activeVocab
            ? `<p role="status" style="margin:8px 0 0;font-size:0.92rem;color:${LP_PALETTE.ink};"><strong>${escInk(inkUi.activeVocab.term)}:</strong> ${escInk(inkUi.activeVocab.def)}</p>`
            : ""
        }
      </div>`
    : "";

  const checkpointHtml = latestCheckpoint
    ? `<div style="margin:10px 0;padding:10px 12px;background:#EBF7F6;border-left:4px solid ${LP_PALETTE.tealDark};border-radius:8px;color:${LP_PALETTE.navy};font-size:0.92rem;">
        <strong>Checkpoint:</strong> ${escInk(latestCheckpoint)}
      </div>`
    : "";

  const choicesHtml = inkUi.ended
    ? `<div role="status" style="padding:12px 14px;background:#EBF7F6;border:1px solid ${LP_PALETTE.teal};border-radius:10px;margin:12px 0;color:${LP_PALETTE.navy};">
        <strong>Story complete!</strong> You can restart to explore another branch or complete the Speaking &amp; Writing Reflection below.
      </div>`
    : `<div role="group" aria-label="Story choices" style="display:grid;gap:8px;margin:12px 0;">
        ${inkUi.choices
          .map(
            (c) => `<button type="button" data-ink-choose="${c.index}" style="text-align:left;background:${LP_PALETTE.white};color:${LP_PALETTE.navy};border:2px solid ${LP_PALETTE.navy};border-radius:10px;padding:10px 14px;font-weight:600;cursor:pointer;font-size:0.95rem;">→ ${escInk(c.text)}</button>`,
          )
          .join("")}
      </div>`;

  const res = inkUi.reflectResult;
  const reflectionFeedbackHtml = res
    ? `<div role="status" aria-live="polite" style="margin-top:10px;padding:12px 14px;background:${LP_PALETTE.white};border:1px solid ${LP_PALETTE.border};border-left:4px solid ${LP_PALETTE.tealDark};border-radius:10px;">
        <p style="margin:0 0 6px;font-size:0.88rem;color:${LP_PALETTE.slate};"><strong>Words:</strong> ${res.wordCount} · <strong>Sentences:</strong> ${res.sentenceCount} · <strong>Connectors used:</strong> ${res.usedConnectors.length ? escInk(res.usedConnectors.join(", ")) : "none yet"}</p>
        ${
          res.strengths.length
            ? `<div style="margin-bottom:6px;"><strong style="color:${LP_PALETTE.tealDark};">Strengths:</strong><ul style="margin:4px 0 0 18px;padding:0;">${res.strengths.map((s) => `<li>${escInk(s)}</li>`).join("")}</ul></div>`
            : ""
        }
        ${
          res.nextSteps.length
            ? `<div style="margin-bottom:8px;"><strong style="color:${LP_PALETTE.navy};">Next steps:</strong><ul style="margin:4px 0 0 18px;padding:0;">${res.nextSteps.map((s) => `<li>${escInk(s)}</li>`).join("")}</ul></div>`
            : ""
        }
        <p style="margin:0;padding:8px 10px;background:${LP_PALETTE.paper};border-radius:8px;font-size:0.84rem;color:${LP_PALETTE.slate};"><strong>Fairness note:</strong> ${escInk(res.fairnessNote)}</p>
      </div>`
    : "";

  host.innerHTML = `
    <div style="${focusWrapStyle}">
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:12px;">
        <div>
          <strong style="color:${LP_PALETTE.navy};font-size:1.05rem;">${escInk(story.title)}</strong>
          <span style="display:inline-block;margin-left:8px;padding:2px 8px;border-radius:999px;background:${LP_PALETTE.navy};color:${LP_PALETTE.white};font-size:0.78rem;font-weight:700;">Grades ${escInk(story.band.replace("-", "–"))}</span>
          ${inkUi.resumed ? `<span style="display:inline-block;margin-left:6px;padding:2px 8px;border-radius:999px;background:#EBF7F6;color:${LP_PALETTE.tealDark};font-size:0.78rem;font-weight:700;">Resumed saved progress</span>` : ""}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          <button type="button" data-ink-focus aria-pressed="${String(inkUi.focusMode)}" style="background:${inkUi.focusMode ? LP_PALETTE.navy : LP_PALETTE.white};color:${inkUi.focusMode ? LP_PALETTE.white : LP_PALETTE.navy};border:1px solid ${LP_PALETTE.navy};border-radius:8px;padding:5px 10px;font-size:0.84rem;font-weight:600;cursor:pointer;">${inkUi.focusMode ? "Exit Focus Mode" : "Reading Focus Mode"}</button>
          <button type="button" data-ink-es aria-pressed="${String(inkUi.showEs)}" style="background:${inkUi.showEs ? LP_PALETTE.tealDark : LP_PALETTE.white};color:${inkUi.showEs ? LP_PALETTE.white : LP_PALETTE.navy};border:1px solid ${LP_PALETTE.border};border-radius:8px;padding:5px 10px;font-size:0.84rem;font-weight:600;cursor:pointer;">${inkUi.showEs ? "Hide Spanish" : "Spanish gloss"}</button>
          <button type="button" data-ink-reset style="background:${LP_PALETTE.white};color:${LP_PALETTE.coral};border:1px solid ${LP_PALETTE.border};border-radius:8px;padding:5px 10px;font-size:0.84rem;font-weight:600;cursor:pointer;">Restart story</button>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;padding:8px 10px;background:${LP_PALETTE.white};border:1px solid ${LP_PALETTE.border};border-radius:10px;">
        <button type="button" data-ink-play style="background:${LP_PALETTE.tealDark};color:${LP_PALETTE.white};border:0;border-radius:8px;padding:6px 12px;font-size:0.85rem;font-weight:700;cursor:pointer;">▶ Read aloud</button>
        <button type="button" data-ink-stop style="background:${LP_PALETTE.white};color:${LP_PALETTE.navy};border:1px solid ${LP_PALETTE.border};border-radius:8px;padding:6px 10px;font-size:0.85rem;font-weight:600;cursor:pointer;">Stop</button>
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.85rem;color:${LP_PALETTE.navy};font-weight:600;margin-left:auto;">
          <span>Speed</span>
          <select data-ink-speed aria-label="Read-aloud speed" style="padding:4px 8px;border-radius:6px;border:1px solid ${LP_PALETTE.border};background:${LP_PALETTE.white};color:${LP_PALETTE.ink};font-size:0.85rem;">
            <option value="0.8" ${inkUi.speed === 0.8 ? "selected" : ""}>0.8x</option>
            <option value="1" ${inkUi.speed === 1 ? "selected" : ""}>1.0x</option>
            <option value="1.15" ${inkUi.speed === 1.15 ? "selected" : ""}>1.15x</option>
          </select>
        </label>
      </div>

      ${activeSentenceHtml}
      <div class="ink-passage">${paragraphsHtml}</div>
      ${checkpointHtml}
      ${vocabHtml}
      ${choicesHtml}

      <div style="margin-top:16px;padding:14px;background:${LP_PALETTE.white};border:1px solid ${LP_PALETTE.border};border-radius:10px;">
        <h3 style="margin:0 0 6px;font-size:0.98rem;color:${LP_PALETTE.navy};">Speaking &amp; Writing Reflection Check</h3>
        <p style="margin:0 0 8px;font-size:0.9rem;color:${LP_PALETTE.ink};">${escInk(story.reflectionPrompt)}</p>
        <p style="margin:0 0 8px;font-size:0.82rem;color:${LP_PALETTE.slate};">Target words: ${story.targetVocab.map((w) => `<strong>${escInk(w)}</strong>`).join(", ")}</p>
        <label style="display:block;margin-bottom:8px;">
          <span style="display:block;font-size:0.84rem;font-weight:600;color:${LP_PALETTE.navy};margin-bottom:4px;">Your response (speak or type)</span>
          <textarea data-ink-reflect-input rows="3" style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid ${LP_PALETTE.border};border-radius:8px;font-family:inherit;font-size:0.95rem;color:${LP_PALETTE.ink};">${escInk(inkUi.reflectText)}</textarea>
        </label>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <button type="button" data-ink-reflect-check style="background:${LP_PALETTE.navy};color:${LP_PALETTE.white};border:0;border-radius:8px;padding:7px 14px;font-size:0.88rem;font-weight:700;cursor:pointer;">Check my reflection</button>
          ${
            canDictate()
              ? `<button type="button" data-ink-reflect-dict aria-pressed="${String(Boolean(inkUi.reflectDict))}" style="background:${LP_PALETTE.white};color:${LP_PALETTE.navy};border:1px solid ${LP_PALETTE.navy};border-radius:8px;padding:7px 12px;font-size:0.88rem;font-weight:600;cursor:pointer;">${inkUi.reflectDict ? "Stop dictation" : "Speak my reflection"}</button>`
              : ""
          }
        </div>
        ${reflectionFeedbackHtml}
      </div>
    </div>
  `;
}

async function openInkStory(storyId, { forceReset = false } = {}) {
  inkAudio.stop();
  inkUi.speakingIdx = -1;
  inkUi.storyId = storyId;
  inkUi.open = true;
  inkUi.loading = true;
  inkUi.error = "";
  inkUi.activeVocab = null;
  inkUi.reflectResult = null;
  renderInkReaderBody();

  try {
    const story = getInkStory(storyId);
    if (forceReset) clearInkProgress(storyId);
    const saved = forceReset ? null : loadInkSavedMap()[storyId];
    const runner = await createInkStoryRunner(story.ink, {
      savedState: saved?.stateJson || null,
    });
    inkUi.runner = runner;
    inkUi.runnerStoryId = storyId;
    if (saved && Array.isArray(saved.history) && saved.history.length) {
      inkUi.history = saved.history;
      inkUi.choices = Array.isArray(saved.choices) ? saved.choices : [];
      inkUi.ended = Boolean(saved.ended);
      inkUi.resumed = true;
    } else {
      const out = runner.step();
      inkUi.history = out.paragraphs;
      inkUi.choices = out.choices;
      inkUi.ended = out.ended;
      inkUi.resumed = false;
      saveInkProgress(storyId, out.stateJson, inkUi.history, inkUi.choices, inkUi.ended);
    }
    inkUi.loading = false;
  } catch (err) {
    inkUi.loading = false;
    inkUi.error = `Could not start the interactive story engine: ${err?.message || "unknown error"}`;
  }
  renderInkReaderBody();
}

function inkSectionHTML(I, band) {
  const defaultStory = INK_STORIES.find((s) => s.band === band) || INK_STORIES[0];
  if (!inkUi.open && !inkUi.runnerStoryId) inkUi.storyId = defaultStory.id;
  return html`<section class="panel" data-ink-section aria-labelledby="sc-ink-h" style="border-left:4px solid ${LP_PALETTE.tealDark};">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
      <div>
        <h2 id="sc-ink-h" style="margin:0 0 4px;">${I.T("Interactive Branching Stories (InkJS)", "Historias interactivas con opciones (InkJS)")}</h2>
        <p class="fine" style="margin:0;">
          ${I.T(
            "Grade-banded reading and dialogue investigations with vocabulary chips, sentence-level read-aloud, reading focus mode, save/resume, and a reflection check.",
            "Lecturas y diálogos por grado con vocabulario interactivo, lectura en voz alta por oración, modo enfoque, guardado automático y revisión de reflexión.",
          )}
        </p>
      </div>
      <button type="button" class="btn ${inkUi.open ? "" : "btn-primary"}" data-ink-toggle aria-expanded="${String(inkUi.open)}">
        ${inkUi.open ? I.T("Hide Story Reader", "Ocultar lector") : I.T("Open Interactive Stories", "Abrir historias interactivas")}
      </button>
    </div>
    ${
      inkUi.open
        ? html`<div role="tablist" aria-label="${I.S("Choose a branching story", "Elige una historia")}" style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0;">
            ${INK_STORIES.map(
              (s) => html`<button type="button" role="tab" aria-selected="${String(inkUi.storyId === s.id)}" class="btn small ${inkUi.storyId === s.id ? "btn-primary" : ""}" data-ink-tab="${s.id}">
                Grades ${s.band.replace("-", "–")}: ${I.T(s.title, s.titleEs)}
              </button>`,
            )}
          </div>
          <div data-ink-body></div>`
        : ""
    }
  </section>`;
}

function hubHTML(ctx, I, st) {
  const band = bandFor(ctx.band);
  const scenes = forBand(band);
  const level = levelOf(st);
  const doneCount = scenes.filter((s) => st.done[s.id]).length;
  return html`${studioCrumbs(I, band, "scenarios", I.S("Real-Life Scenarios", "Escenas de la vida real"))}
    ${studioHero({
      I,
      ico: "conversation",
      cls: "d-speaking",
      kicker: I.T(
        `Grades ${band.replace("-", "–")} · speaking and listening`,
        `Grados ${band.replace("-", "–")} · hablar y escuchar`,
      ),
      title: I.T("Real-Life Scenarios", "Escenas de la vida real"),
      lead: I.T(
        `${scenes.length} short conversations: the school office, the doctor, the bus, the store and more. Choose what to say, hear how it lands, try again, then practice saying it. No clock and no score.`,
        `${scenes.length} conversaciones cortas: la oficina de la escuela, el doctor, el autobús, la tienda y más. Elige qué decir, escucha cómo cae, inténtalo otra vez y luego practica decirlo. Sin reloj y sin puntaje.`,
      ),
      art: raw(heroArt("scenarios")),
    })}
    ${levelPickerHTML(I, level)}
    <section class="panel" aria-labelledby="sc-me-h">
      <h2 id="sc-me-h">${I.T("Choose your character", "Elige tu personaje")}</h2>
      <div
        class="scn-looks"
        role="radiogroup"
        aria-label="${I.S("Your character", "Tu personaje")}"
      >
        ${LEARNER_LOOKS.map((l, i) => html`<button type="button" class="scn-look ${i === st.look ? "is-on" : ""}" data-sc-look="${i}" role="radio" aria-checked="${String(i === st.look)}" aria-label="${I.S(`Character ${i + 1}`, `Personaje ${i + 1}`)}"><svg viewBox="-40 -100 80 130" width="54" height="86" aria-hidden="true" focusable="false">${raw(characterSVG(l, "happy", 0, 20, 1))}</svg></button>`)}
      </div>
      <p class="fine">
        ${I.T(`${doneCount} of ${scenes.length} scenes finished on this device.`, `${doneCount} de ${scenes.length} escenas terminadas en este dispositivo.`)}
      </p>
    </section>
    ${inkSectionHTML(I, band)}
    ${GROUPS.map(([g, en, es]) => {
      const list = scenes.filter((s) => PLACE_GROUP[s.place] === g);
      return list.length
        ? html`<section class="task-group" aria-labelledby="sc-g-${g}">
            <h2 id="sc-g-${g}">${I.T(en, es)}</h2>
            <div class="task-grid">
              ${list.map((s) => html`<a class="card task-card scn-card" href="${href(s.id, band)}">${raw(placeThumbSVG(s))}<strong class="task-title">${I.T(s.title, s.titleEs)}</strong><span class="task-desc">${I.T(s.goal, s.goalEs)}</span><span class="scn-tags">${s.focus.map((t) => html`<span class="wl-chip">${I.T(TAGS[t][0], TAGS[t][1])}</span>`)}</span>${st.done[s.id] ? html`<span class="task-time">${icon("check")} ${I.T(`Finished · ${st.done[s.id].runs} ${st.done[s.id].runs === 1 ? "time" : "times"}`, `Terminada · ${st.done[s.id].runs} ${st.done[s.id].runs === 1 ? "vez" : "veces"}`)}</span>` : ""}</a>`)}
            </div>
          </section>`
        : "";
    })}
    <p class="disclaimer">
      ${I.T("Practice on this device. The lab checks your words, never your accent. Nothing here is a WIDA or ACCESS score.", "Práctica en este dispositivo. El laboratorio revisa tus palabras, nunca tu acento. Nada aquí es un puntaje de WIDA ni de ACCESS.")}
    </p>`;
}

const bubble = (I, who, node, level, side) =>
  html`<div class="scn-bubble is-${side}" role="group" aria-label="${who}">
    <p class="scn-name">${who}</p>
    <p class="scn-say">${node.say}</p>
    ${ui.es || level === "A" ? html`<p class="scn-say-es" lang="es">${node.sayEs}</p>` : ""}
    <div class="wl-actions">
      ${speakBtn(I, node.say)}${level === "A" ? "" : html`<button type="button" class="btn small" data-sc-es aria-pressed="${String(ui.es)}">${icon("language")} ${ui.es ? I.T("Hide Spanish", "Ocultar español") : I.T("Spanish help", "Ayuda en español")}</button>`}
    </div>
  </div>`;

function playHTML(ctx, I, st, scene) {
  const band = bandFor(ctx.band);
  const level = levelOf(st);
  const cur =
    st.cur && st.cur.id === scene.id ? st.cur : { id: scene.id, path: [], ack: true, retries: 0 };
  const nodeId = currentNode(scene, cur.path, cur.ack !== false);
  const node = nodeOf(scene, nodeId);
  const looks = LEARNER_LOOKS[st.look] || LEARNER_LOOKS[0];
  const speaker = node.who === "npc2" && scene.npc2 ? scene.npc2 : scene.npc;
  const title = I.T(scene.title, scene.titleEs);
  // The partner reacts to the last reply in words as well as in the picture (character-state foundation).
  const lastPick = cur.path.length ? choiceOf(nodeOf(scene, cur.path.at(-1).n), cur.path.at(-1).c) : null;
  const partnerState = node.end ? "conclude" : cur.ack === false && lastPick ? stateForReply(lastPick.q) : cur.path.length ? "listen" : "greet";
  const art = raw(
    sceneSVG(scene, {
      mood: node.mood || "neutral",
      who: node.who || "npc",
      learner: looks,
      label: I.S(
        `${scene.title}: ${speaker.name} the ${speaker.role}`,
        `${scene.titleEs}: ${speaker.name}, ${speaker.roleEs}`,
      ),
    }),
  );
  const head = html`${studioCrumbs(I, band, "scenarios", I.S("Real-Life Scenarios", "Escenas de la vida real"), I.S(scene.title, scene.titleEs))}
    <article class="scn-play d-speaking">
      <header class="act-head">
        <h1 tabindex="-1">${title}</h1>
        <p class="lead"><b>${I.T("Your goal:", "Tu meta:")}</b> ${I.T(scene.goal, scene.goalEs)}</p>
        <p class="scn-tags">
          ${scene.focus.map((t) => html`<span class="wl-chip">${I.T(TAGS[t][0], TAGS[t][1])}</span>`)}
        </p>
      </header>
      <div class="scn-stage">${art}</div>
      ${characterStatusHTML(I, speaker.name, partnerState)}
    </article>`;
  if (node.end) return html`${head}${summaryHTML(ctx, I, st, scene, cur, node)}</article>`;
  const pending = cur.ack === false && cur.path.length;
  const chosen = pending ? choiceOf(nodeOf(scene, cur.path.at(-1).n), cur.path.at(-1).c) : null;
  const shown = pending ? nodeOf(scene, cur.path.at(-1).n) : node;
  const turnNo = cur.path.length + (pending ? 0 : 1);
  return html`${head}
    ${bubble(I, `${speaker.name} · ${I.T(speaker.role, speaker.roleEs)}`, shown, level, "npc")}
    <section class="panel scn-choices" aria-labelledby="sc-ch-h"><h2 id="sc-ch-h">${I.T(`Your turn ${turnNo}: what do you say?`, `Tu turno ${turnNo}: ¿qué dices?`)}</h2>
      <div class="wl-choices" role="group" aria-label="${I.S("Choose what to say", "Elige qué decir")}">
        ${shown.choices.map((c) => html`<button type="button" class="wl-choice scn-choice ${chosen ? (c.id === chosen.id ? `is-picked q${c.q}` : "is-dim") : ""}" data-sc-choose="${c.id}" ${chosen ? "disabled" : ""} aria-pressed="${String(chosen?.id === c.id)}"><span>“${c.say}”</span>${ui.es || level === "A" ? html`<small lang="es">${c.sayEs}</small>` : ""}${level === "A" && !chosen ? html`<small class="wl-chip">${I.T(TAGS[c.tag][0], TAGS[c.tag][1])}</small>` : ""}</button>`)}
      </div>
      ${
        chosen
          ? html`<div class="wl-feedback ${chosen.q === 2 ? "is-right" : "is-try"}" role="status">
                <p>
                  <b
                    >${icon(QUALITY_ICON[chosen.q])}
                    ${I.T(QUALITY[chosen.q][0], QUALITY[chosen.q][1])}</b
                  >
                  <span class="wl-chip">${I.T(TAGS[chosen.tag][0], TAGS[chosen.tag][1])}</span>
                </p>
                <p>${I.T(chosen.why, chosen.whyEs)}</p>
              </div>
              <div class="wl-actions">
                <button type="button" class="btn btn-primary" data-sc-continue>
                  ${I.T("Continue", "Continuar")} ${icon("arrow-right")}
                </button>
                ${chosen.q < 2 ? html`<button type="button" class="btn" data-sc-undo>${icon("retry")} ${I.T("Try a different choice", "Probar otra opción")}</button>` : ""}
              </div>`
          : ""
      }
    </section>${levelPickerHTML(I, level, "data-sk-level", true)}</article>`;
}

function sayHTML(ctx, I, st, scene, turns) {
  return html`<section class="panel scn-say-it" aria-labelledby="sc-say-h">
    <h2 id="sc-say-h">${icon("speaking")} ${I.T("Say it", "Dilo")}</h2>
    <p>
      ${I.T("Practice the lines you chose. Hear the model, then say it out loud and record it, or speak and see your words, or type it. The check looks at your words only, never your accent or speed.", "Practica las frases que elegiste. Escucha el modelo, luego dilo en voz alta y grábalo, o habla y mira tus palabras, o escríbelo. La revisión mira solo tus palabras, nunca tu acento ni tu velocidad.")}
    </p>
    <ol class="scn-say-list">
      ${turns.map((t, i) => {
        const key = `scn:${scene.id}:${i}`;
        const s = ui.say[i] || {};
        const res = s.res;
        return html`<li class="scn-say-item">
          <p class="scn-line">“${t.ch.say}”</p>
          <div class="wl-actions">
            ${speakBtn(I, t.ch.say)}${canDictate() ? html`<button type="button" class="btn small" data-sc-dict="${i}" aria-pressed="${String(ui.dict?.i === i)}">${icon("record")} ${ui.dict?.i === i ? I.T("Stop and show my words", "Detener y mostrar mis palabras") : I.T("Speak and see my words", "Hablar y ver mis palabras")}</button>` : ""}
          </div>
          ${canRecord() ? recorderHTML(key, { recording: isRecording(key), i18n: I }) : html`<p class="fine">${I.T("This browser cannot record. Say the line aloud to a partner, then type it below.", "Este navegador no puede grabar. Di la frase en voz alta a un compañero y luego escríbela abajo.")}</p>`}
          <label class="wl-q"
            ><span>${I.T("Type or check your words", "Escribe o revisa tus palabras")}</span
            ><textarea rows="2" data-sc-text="${i}">${s.text || ""}</textarea>
          </label>
          <button type="button" class="btn small" data-sc-check="${i}">
            ${I.T("Check my words", "Revisar mis palabras")}
          </button>
          ${res ? (res.empty ? html`<p class="fine" role="status">${I.T("Type or say something first.", "Primero escribe o di algo.")}</p>` : html`<div class="wl-feedback ${res.ok ? "is-right" : "is-try"}" role="status">${icon(res.ok ? "check" : "bulb")} ${res.ok ? I.T(`Your words show: ${TAGS[t.ch.tag][0].toLowerCase()}.`, `Tus palabras muestran: ${TAGS[t.ch.tag][1].toLowerCase()}.`) : I.T(`Not yet: ${TAGS[t.ch.tag][0].toLowerCase()}. ${res.hint}`, `Todavía no: ${TAGS[t.ch.tag][1].toLowerCase()}. ${TAGS[t.ch.tag][2]}`)}</div>`) : ""}
        </li>`;
      })}
    </ol>
  </section>`;
}

function summaryHTML(ctx, I, st, scene, cur, end) {
  const band = bandFor(ctx.band);
  const { turns } = transcript(scene, cur.path);
  const sum = summarize(scene, cur.path);
  const better = turns.filter((t) => t.ch.q < 2 && t.strong);
  return html`<section class="panel scn-summary" aria-labelledby="sc-sum-h">
      ${bubble(I, `${scene.npc.name}`, end, levelOf(st), "npc")}
      <h2 id="sc-sum-h">
        ${icon("check")} ${I.T("Conversation finished", "Conversación terminada")}
      </h2>
      <p>${I.T(end.wrap, end.wrapEs)}</p>
      <h3>${I.T("The language you used", "El lenguaje que usaste")}</h3>
      <ul class="scn-used">
        ${Object.entries(sum.tags).map(([tag, k]) => html`<li class="${k.strong ? "is-right" : "is-try"}">${icon(k.strong ? "check" : "bulb")} <b>${I.T(TAGS[tag][0], TAGS[tag][1])}</b>: ${k.strong ? I.T("clear and polite", "claro y cortés") : I.T("understood; see a stronger line below", "se entendió; mira una frase más fuerte abajo")}</li>`)}
      </ul>
      <h3>${I.T("What was said", "Lo que se dijo")}</h3>
      <ol class="scn-transcript">
        ${turns.map((t) => html`<li><span class="scn-who">${scene.npc.name}:</span> ${t.npcSaid}<br /><span class="scn-who">${I.T("You", "Tú")}:</span> “${t.ch.say}” <small>${I.T(QUALITY[t.ch.q][0], QUALITY[t.ch.q][1])}</small></li>`)}
      </ol>
      ${
        better.length
          ? html`<h3>${I.T("Next time you could say", "La próxima vez podrías decir")}</h3>
              <ul class="scn-better">
                ${better.map((t) => html`<li>“${t.ch.say}” ${icon("arrow-right")} <b>“${t.strong.say}”</b><small>${I.T(t.strong.why, t.strong.whyEs)}</small></li>`)}
              </ul>`
          : html`<p>
              ${I.T("Every line you chose was clear and polite.", "Todas las frases que elegiste fueron claras y corteses.")}
            </p>`
      }
      <div class="wl-actions no-print">
        <button type="button" class="btn btn-primary" data-sc-replay>
          ${icon("retry")} ${I.T("Replay with different choices", "Repetir con otras opciones")}</button
        ><a class="btn" href="${href("", band)}">${I.T("All scenes", "Todas las escenas")}</a
        ><button type="button" class="btn" data-print>
          ${icon("print")} ${I.T("Print the summary", "Imprimir el resumen")}
        </button><button type="button" class="btn" data-sc-book>
          ${icon("bookmark")} ${I.T("Make it a comic book", "Convertirlo en cómic")}
        </button>
      </div>
    </section>
    <div class="no-print">${sayHTML(ctx, I, st, scene, turns)}</div>`;
}

export async function render(ctx) {
  const I = i18nFor(ctx);
  setComponentsI18n(I);
  await ensureStylesheet("living.css");
  const id = ctx.route.id || "";
  if (current !== id) ui = { es: false, say: {}, dict: null };
  current = id;
  const st = state();
  const scene = id
    ? forBand(bandFor(ctx.band)).find((s) => s.id === id) || SCENES.find((s) => s.id === id)
    : null;
  if (!id || !scene)
    return {
      title: I.S("Real-Life Scenarios", "Escenas de la vida real"),
      html: hubHTML(ctx, I, st),
    };
  return {
    title: `${I.S(scene.title, scene.titleEs)} · ${I.S("Real-Life Scenarios", "Escenas de la vida real")}`,
    html: playHTML(ctx, I, st, scene),
  };
}

function finish(ctx, st, scene) {
  const cur = st.cur;
  const sum = summarize(scene, cur.path);
  const rec = (st.done[scene.id] ||= { runs: 0 });
  const first = rec.runs === 0;
  rec.runs += 1;
  rec.strong = sum.strong;
  rec.turns = sum.turns;
  cur.fin = true;
  const main = scene.focus[0];
  recordEvidence({
    src: "scenario",
    task: scene.id,
    band: bandFor(ctx.band),
    domain: "Speaking",
    use: KIND_USE[main] || "Inform",
    level: levelOf(st),
    opened: ui.es ? { l1: true } : {},
    kind: first ? "first" : "retry",
    m: {
      turns: sum.turns,
      strong: sum.strong,
      ok: sum.ok,
      weak: sum.weak,
      targets: sum.targetsShown,
      retries: cur.retries || 0,
    },
  });
}

export function onClick(e, ctx) {
  const I = i18nFor(ctx);
  const st = state();
  const t = e.target;
  const lvl = t.closest("[data-sk-level]");
  if (lvl && LEVELS.includes(lvl.dataset.skLevel)) {
    st.level = lvl.dataset.skLevel;
    saveState(SC_KEY, st);
    return (ctx.rerender(), true);
  }
  const look = t.closest("[data-sc-look]");
  if (look) {
    st.look = Number(look.dataset.scLook);
    saveState(SC_KEY, st);
    return (ctx.rerender(), true);
  }
  if (handleInkClick(t, ctx)) return true;
  const scene = SCENES.find((s) => s.id === current);
  if (!scene) return false;
  if (t.closest("[data-sc-es]")) return ((ui.es = !ui.es), ctx.rerender(), true);
  const cur =
    st.cur && st.cur.id === scene.id
      ? st.cur
      : (st.cur = { id: scene.id, path: [], ack: true, retries: 0 });
  const toBook = t.closest("[data-sc-book]");
  if (toBook) {
    // The conversation the learner actually had becomes a narrated comic (src/book/handoff.js).
    const { turns } = transcript(scene, cur.path);
    if (!turns.length) return true;
    toBook.disabled = true;
    const me = I.S("Me", "Yo");
    const pages = [];
    for (const turn of turns) pages.push({ bubbles: [{ who: scene.npc.name, text: turn.npcSaid }, { who: me, text: turn.ch.say }] });
    import("../book/handoff.js")
      .then(({ openInBookStudio }) => openInBookStudio({ source: { kind: "scenario", id: scene.id, label: scene.title }, title: I.S(scene.title, scene.titleEs || scene.title), templateId: "conversation-book", band: ctx.band, pages }, (url) => ctx.navigate(url)))
      .catch(() => {
        toBook.disabled = false;
        announce(I.S("Could not open Book Studio.", "No se pudo abrir Book Studio."));
      });
    return true;
  }
  const choose = t.closest("[data-sc-choose]");
  if (choose && cur.ack !== false) {
    const nodeId = currentNode(scene, cur.path, true);
    cur.path.push({ n: nodeId, c: choose.dataset.scChoose });
    cur.ack = false;
    saveState(SC_KEY, st);
    const c = choiceOf(nodeOf(scene, nodeId), choose.dataset.scChoose);
    announce(I.S(QUALITY[c.q][0], QUALITY[c.q][1]));
    return (ctx.rerender(), true);
  }
  if (t.closest("[data-sc-continue]")) {
    cur.ack = true;
    if (nodeOf(scene, currentNode(scene, cur.path, true))?.end && !cur.fin) finish(ctx, st, scene);
    saveState(SC_KEY, st);
    return (ctx.rerender(), true);
  }
  if (t.closest("[data-sc-undo]")) {
    cur.path.pop();
    cur.ack = true;
    cur.retries = (cur.retries || 0) + 1;
    saveState(SC_KEY, st);
    return (ctx.rerender(), true);
  }
  if (t.closest("[data-sc-replay]")) {
    st.cur = { id: scene.id, path: [], ack: true, retries: 0 };
    ui.say = {};
    saveState(SC_KEY, st);
    return (ctx.rerender(), true);
  }
  const chk = t.closest("[data-sc-check]");
  if (chk) {
    const i = Number(chk.dataset.scCheck);
    const turn = transcript(scene, cur.path).turns[i];
    ui.say[i] = { ...(ui.say[i] || {}), res: checkLine(turn.ch.tag, ui.say[i]?.text || "") };
    return (ctx.rerender(), true);
  }
  const dict = t.closest("[data-sc-dict]");
  if (dict) return (dictate(ctx, Number(dict.dataset.scDict)), true);
  return false;
}

async function dictate(ctx, i) {
  if (ui.dict) {
    const { i: was, session } = ui.dict;
    ui.dict = null;
    const text = await session.stop();
    ui.say[was] = { ...(ui.say[was] || {}), text: text || ui.say[was]?.text || "" };
    return ctx.rerender();
  }
  const session = await startDictation({
    lang: "en-US",
    onText: ({ text }) => {
      const box = document.querySelector(`[data-sc-text="${i}"]`);
      if (box) box.value = text;
    },
    onError: () => (ui.dict = null),
  });
  if (session) {
    ui.dict = { i, session };
    ctx.rerender();
  }
}

function handleInkClick(t, ctx) {
  if (t.closest("[data-ink-toggle]")) {
    inkUi.open = !inkUi.open;
    if (!inkUi.open) {
      inkAudio.stop();
      inkUi.speakingIdx = -1;
    }
    ctx.rerender();
    if (inkUi.open) {
      queueMicrotask(() => openInkStory(inkUi.storyId));
    }
    return true;
  }
  const tab = t.closest("[data-ink-tab]");
  if (tab) {
    inkUi.storyId = tab.dataset.inkTab;
    inkUi.open = true;
    ctx.rerender();
    queueMicrotask(() => openInkStory(inkUi.storyId));
    return true;
  }
  const inkChoose = t.closest("[data-ink-choose]");
  if (inkChoose && inkUi.runner) {
    inkAudio.stop();
    inkUi.speakingIdx = -1;
    const idx = Number(inkChoose.dataset.inkChoose);
    const out = inkUi.runner.choose(idx);
    inkUi.history = [...inkUi.history, ...out.paragraphs];
    inkUi.choices = out.choices;
    inkUi.ended = out.ended;
    inkUi.resumed = false;
    saveInkProgress(inkUi.storyId, out.stateJson, inkUi.history, inkUi.choices, inkUi.ended);
    renderInkReaderBody();
    return true;
  }
  if (t.closest("[data-ink-reset]")) {
    openInkStory(inkUi.storyId, { forceReset: true });
    return true;
  }
  if (t.closest("[data-ink-focus]")) {
    inkUi.focusMode = !inkUi.focusMode;
    renderInkReaderBody();
    return true;
  }
  if (t.closest("[data-ink-es]")) {
    inkUi.showEs = !inkUi.showEs;
    renderInkReaderBody();
    return true;
  }
  const vocabBtn = t.closest("[data-ink-vocab]");
  if (vocabBtn) {
    const term = vocabBtn.dataset.inkVocab;
    if (inkUi.activeVocab?.term === term) {
      inkUi.activeVocab = null;
    } else {
      for (const p of inkUi.history) {
        const hit = (p.tags?.vocab || []).find((v) => v.term === term);
        if (hit) {
          inkUi.activeVocab = hit;
          break;
        }
      }
    }
    renderInkReaderBody();
    return true;
  }
  if (t.closest("[data-ink-play]")) {
    const latestText = inkUi.history
      .slice(-6)
      .map((p) => p.text)
      .join(" ");
    inkAudio.setRate(inkUi.speed);
    inkAudio.speakSentences(latestText, {
      lang: "en-US",
      onSentence: (idx) => {
        inkUi.speakingIdx = idx;
        renderInkReaderBody();
      },
      onEnd: () => {
        inkUi.speakingIdx = -1;
        renderInkReaderBody();
      },
    });
    return true;
  }
  if (t.closest("[data-ink-stop]")) {
    inkAudio.stop();
    inkUi.speakingIdx = -1;
    renderInkReaderBody();
    return true;
  }
  if (t.closest("[data-ink-reflect-check]")) {
    const story = getInkStory(inkUi.storyId);
    inkUi.reflectResult = analyzeSpeakingResponse(inkUi.reflectText, {
      targetVocab: story.targetVocab,
    });
    renderInkReaderBody();
    return true;
  }
  if (t.closest("[data-ink-reflect-dict]")) {
    dictateInkReflection();
    return true;
  }
  return false;
}

async function dictateInkReflection() {
  if (inkUi.reflectDict) {
    const session = inkUi.reflectDict;
    inkUi.reflectDict = null;
    const text = await session.stop();
    if (text) inkUi.reflectText = text;
    renderInkReaderBody();
    return;
  }
  const session = await startDictation({
    lang: "en-US",
    onText: ({ text }) => {
      inkUi.reflectText = text;
      const box = document.querySelector("[data-ink-reflect-input]");
      if (box) box.value = text;
    },
    onError: () => {
      inkUi.reflectDict = null;
      renderInkReaderBody();
    },
  });
  if (session) {
    inkUi.reflectDict = session;
    renderInkReaderBody();
  }
}

export function mount() {
  if (inkUi.open && document.querySelector("[data-ink-body]")) {
    if (inkUi.runner && inkUi.runnerStoryId === inkUi.storyId) {
      renderInkReaderBody();
    } else {
      openInkStory(inkUi.storyId);
    }
  }
}

export function onInput(e) {
  const inkBox = e.target.closest?.("[data-ink-reflect-input]");
  if (inkBox) {
    inkUi.reflectText = inkBox.value;
    return;
  }
  const box = e.target.closest?.("[data-sc-text]");
  if (box)
    ui.say[Number(box.dataset.scText)] = {
      ...(ui.say[Number(box.dataset.scText)] || {}),
      text: box.value,
      res: null,
    };
}
export function onChange(e) {
  const spd = e.target.closest?.("[data-ink-speed]");
  if (spd) {
    inkUi.speed = Number(spd.value) || 1;
    inkAudio.setRate(inkUi.speed);
    return;
  }
  onInput(e);
}
export function unmount() {
  inkAudio.stop();
  inkUi.speakingIdx = -1;
  inkUi.reflectDict?.stop?.();
  inkUi.reflectDict = null;
  ui.dict?.session?.stop();
  ui = { es: false, say: {}, dict: null };
}
