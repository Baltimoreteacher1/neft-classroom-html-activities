// Luma Personal English Studio: a complete Rive-powered guided English-language learning
// and real-life assistance agent on The Language Page.
//
// Five integrated, on-device modes driven by luma-studio.riv + luma.riv:
//   1. Daily Path       — adaptive goal + comfort-level 3-step guided session
//   2. Sentence Builder — WIDA + Writing Revolution interactive word-block architect
//   3. Speak & Shadow   — slow/natural TTS + real microphone word-by-word pronunciation check
//   4. Visual Words     — custom inline SVG scenes + English/Spanish cognate bridge + micro-check
//   5. Real-Life Helper — instant Show-Screen cards, speak-aloud, and practice handoff
import { mountRiveAsset } from "/assets/rive/rive-stage.js";
import { pick } from "./contract.js";
import { makeTalk } from "./mic.js";
import { el, put } from "./ui.js";
import { capabilities, speak, stopSpeaking } from "./voice.js";

const STORE_KEY = "luma:agent:v1";

const T = {
  title: { en: "Luma Personal English Studio", es: "Estudio Personal de Inglés de Luma" },
  sub: {
    en: "Your guided English coach: visuals, speaking, sentence building, and real-life help.",
    es: "Tu guía personal de inglés: visuales, conversación, oraciones y ayuda diaria.",
  },
  back: { en: "Back", es: "Volver" },
  tabs: {
    path: { en: "Daily Path", es: "Plan Diario" },
    build: { en: "Sentence Lab", es: "Oraciones" },
    speak: { en: "Speak & Shadow", es: "Hablar" },
    words: { en: "Visual Words", es: "Vocabulario" },
    assist: { en: "Real-Life Help", es: "Ayuda Real" },
  },
  domains: {
    listening: { en: "Listening", es: "Escuchar" },
    speaking: { en: "Speaking", es: "Hablar" },
    reading: { en: "Reading", es: "Leer" },
    writing: { en: "Writing", es: "Escribir" },
  },
  goalLabel: { en: "Today's focus", es: "Meta de hoy" },
  levelLabel: { en: "Comfort level", es: "Nivel cómodo" },
  goals: [
    { id: "school", en: "School & Family Talk", es: "Escuela y familia", domain: "speaking" },
    { id: "writing", en: "Academic Sentences", es: "Oraciones escolares", domain: "writing" },
    { id: "words", en: "Vocabulary & Reading", es: "Vocabulario y lectura", domain: "reading" },
    { id: "listen", en: "Listening & Pronunciation", es: "Escuchar y pronunciar", domain: "listening" },
  ],
  levels: [
    { id: "start", en: "Starting Out (1–2)", es: "Empezando (1–2)" },
    { id: "grow", en: "Growing (3–4)", es: "Creciendo (3–4)" },
    { id: "expand", en: "Expanding (5–6)", es: "Avanzando (5–6)" },
  ],
};

const SENTENCE_MISSIONS = [
  {
    id: "explain-math",
    klu: { en: "WIDA · Explain", es: "WIDA · Explicar" },
    prompt: {
      en: "Explain why your answer makes sense using 'because'.",
      es: "Explica por qué tu respuesta tiene sentido usando «because».",
    },
    blocks: [
      { role: "Starter", text: "My answer makes sense", es: "Mi respuesta tiene sentido" },
      { role: "Connector", text: "because", es: "porque" },
      { role: "Evidence", text: "both sides stay equal", es: "ambos lados quedan iguales" },
      { role: "Result", text: "when we divide by the same number.", es: "cuando dividimos entre el mismo número." },
    ],
  },
  {
    id: "argue-school",
    klu: { en: "WIDA · Argue", es: "WIDA · Argumentar" },
    prompt: {
      en: "Make a polite request to a teacher with a clear reason.",
      es: "Haz una petición amable a un maestro con una razón clara.",
    },
    blocks: [
      { role: "Starter", text: "Could we schedule a short meeting", es: "¿Podríamos programar una reunión corta" },
      { role: "Connector", text: "so that", es: "para que" },
      { role: "Idea", text: "we can review my child's reading goals", es: "podamos revisar las metas de lectura de mi hijo" },
      { role: "Closing", text: "with an interpreter?", es: "con un intérprete?" },
    ],
  },
  {
    id: "inform-science",
    klu: { en: "WIDA · Inform", es: "WIDA · Informar" },
    prompt: {
      en: "Compare two ideas using 'but' to show contrast.",
      es: "Compara dos ideas usando «but» para mostrar contraste.",
    },
    blocks: [
      { role: "Idea", text: "An extreme number pulls the mean upward,", es: "Un número extremo jala la media hacia arriba," },
      { role: "Connector", text: "but", es: "pero" },
      { role: "Contrast", text: "the median stays near the center", es: "la mediana se queda cerca del centro" },
      { role: "Detail", text: "of the data set.", es: "del conjunto de datos." },
    ],
  },
];

const SHADOW_PHRASES = [
  {
    id: "p1",
    tag: { en: "School Office", es: "Oficina escolar" },
    en: "Hello, I need a Spanish interpreter for our parent conference.",
    es: "Hola, necesito un intérprete de español para nuestra conferencia de padres.",
    tip: { en: "Pause slightly after 'Hello' and stress 'in-TER-pre-ter'.", es: "Haz una pausa breve después de «Hello» y enfatiza «in-TER-pre-ter»." },
  },
  {
    id: "p2",
    tag: { en: "Classroom", es: "Salón de clases" },
    en: "Could you explain that step again more slowly, please?",
    es: "¿Podría explicar ese paso otra vez más despacio, por favor?",
    tip: { en: "Keep 'Could you' smooth and raise your voice gently at the end.", es: "Une «Could you» suavemente y sube un poco la entonación al final." },
  },
  {
    id: "p3",
    tag: { en: "Academic Talk", es: "Lenguaje escolar" },
    en: "I agree with your idea because the evidence supports it.",
    es: "Estoy de acuerdo con tu idea porque la evidencia la respalda.",
    tip: { en: "Pronounce every syllable of 'ev-i-dence' clearly.", es: "Pronuncia claramente cada sílaba de «ev-i-dence»." },
  },
];

const VISUAL_WORDS = [
  {
    word: "evidence",
    es: "evidencia",
    cognate: true,
    def: { en: "Facts, numbers, or details that prove an idea.", es: "Hechos, números o detalles que prueban una idea." },
    example: "She used two facts from the text as evidence.",
    svg: `<svg viewBox="0 0 120 72" width="120" height="72" aria-hidden="true"><rect x="6" y="6" width="108" height="60" rx="10" fill="#ddf5f3" stroke="#1fa6a2" stroke-width="2"/><circle cx="48" cy="36" r="16" fill="#ffffff" stroke="#17324d" stroke-width="3"/><line x1="60" y1="48" x2="74" y2="60" stroke="#17324d" stroke-width="4" stroke-linecap="round"/><path d="M41 36 L46 41 L56 30" fill="none" stroke="#059669" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  {
    word: "compare",
    es: "comparar",
    cognate: true,
    def: { en: "Look at two things to see what is alike and different.", es: "Observar dos cosas para ver en qué se parecen y se diferencian." },
    example: "Let's compare the two prices per ounce.",
    svg: `<svg viewBox="0 0 120 72" width="120" height="72" aria-hidden="true"><rect x="6" y="6" width="108" height="60" rx="10" fill="#fff6dc" stroke="#f2c15b" stroke-width="2"/><circle cx="48" cy="36" r="18" fill="#1fa6a2" fill-opacity=".45" stroke="#17324d" stroke-width="2"/><circle cx="72" cy="36" r="18" fill="#f2765a" fill-opacity=".45" stroke="#17324d" stroke-width="2"/></svg>`,
  },
  {
    word: "explain",
    es: "explicar",
    cognate: true,
    def: { en: "Tell how or why something works in clear steps.", es: "Decir cómo o por qué funciona algo en pasos claros." },
    example: "Can you explain how you solved the problem?",
    svg: `<svg viewBox="0 0 120 72" width="120" height="72" aria-hidden="true"><rect x="6" y="6" width="108" height="60" rx="10" fill="#fde6df" stroke="#f2765a" stroke-width="2"/><rect x="22" y="18" width="54" height="30" rx="8" fill="#ffffff" stroke="#17324d" stroke-width="2"/><path d="M34 48 L30 58 L44 48" fill="#ffffff" stroke="#17324d" stroke-width="2"/><line x1="32" y1="29" x2="64" y2="29" stroke="#1fa6a2" stroke-width="3" stroke-linecap="round"/><line x1="32" y1="38" x2="54" y2="38" stroke="#17324d" stroke-width="3" stroke-linecap="round"/></svg>`,
  },
  {
    word: "schedule",
    es: "horario / programar",
    cognate: false,
    def: { en: "A plan of times for classes, meetings, or daily tasks.", es: "Un plan de horarios para clases, reuniones o tareas diarias." },
    example: "We checked the school schedule for Friday.",
    svg: `<svg viewBox="0 0 120 72" width="120" height="72" aria-hidden="true"><rect x="6" y="6" width="108" height="60" rx="10" fill="#e2e8f0" stroke="#17324d" stroke-width="2"/><rect x="28" y="16" width="64" height="42" rx="6" fill="#ffffff" stroke="#17324d" stroke-width="2"/><rect x="28" y="16" width="64" height="12" rx="4" fill="#17324d"/><circle cx="44" cy="40" r="4" fill="#1fa6a2"/><circle cx="60" cy="40" r="4" fill="#f2765a"/><circle cx="76" cy="40" r="4" fill="#f2c15b"/></svg>`,
  },
];

const REAL_LIFE_CARDS = [
  {
    id: "absent",
    title: { en: "Reporting an Absence", es: "Avisar una ausencia" },
    en: "My child is not feeling well today and will miss school. Please excuse the absence.",
    es: "Mi hijo o hija no se siente bien hoy y faltará a la escuela. Por favor, justifique la ausencia.",
  },
  {
    id: "conference",
    title: { en: "Requesting an Interpreter", es: "Pedir un intérprete" },
    en: "I would like a Spanish interpreter for our parent-teacher conference, please.",
    es: "Me gustaría tener un intérprete de español para nuestra reunión de padres y maestros, por favor.",
  },
  {
    id: "homework",
    title: { en: "Asking About Homework", es: "Preguntar sobre la tarea" },
    en: "We worked on this assignment together at home, and we had a question about step two.",
    es: "Trabajamos juntos en esta tarea en casa y tuvimos una duda sobre el paso dos.",
  },
  {
    id: "clinic",
    title: { en: "At the Clinic / Pharmacy", es: "En la clínica o farmacia" },
    en: "Could you please write down how often to take this medicine?",
    es: "¿Podría anotar con qué frecuencia se debe tomar esta medicina, por favor?",
  },
];

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    return {
      goal: raw.goal || "school",
      level: raw.level || "grow",
      completed: Array.isArray(raw.completed) ? raw.completed : [],
      masteredWords: Array.isArray(raw.masteredWords) ? raw.masteredWords : [],
      builtCount: Number(raw.builtCount) || 0,
      spokenCount: Number(raw.spokenCount) || 0,
    };
  } catch {
    return { goal: "school", level: "grow", completed: [], masteredWords: [], builtCount: 0, spokenCount: 0 };
  }
}

function saveState(st) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(st));
  } catch {}
}

function scoreSpoken(target, heard) {
  const clean = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s']/g, "")
      .split(/\s+/)
      .filter(Boolean);
  const tWords = clean(target);
  const hSet = new Set(clean(heard));
  const results = tWords.map((w) => ({ word: w, hit: hSet.has(w) }));
  const hits = results.filter((r) => r.hit).length;
  return { results, pct: tWords.length ? Math.round((hits / tWords.length) * 100) : 0 };
}

export function openAgentStudio(ctx, initial = {}) {
  const l = ctx.mode === "english" ? "en" : ctx.lang;
  const st = loadState();
  let activeTab = initial.tab || "path";
  let missionIdx = 0;
  let chosen = [];
  let phraseIdx = 0;
  let customPhrase = null;
  let micCtl = null;
  let listening = false;
  let riveCtl = null;

  const computeMastery = () =>
    Math.min(
      100,
      15 + st.completed.length * 15 + st.masteredWords.length * 12 + st.builtCount * 15 + st.spokenCount * 15,
    );

  // Rive stage header (luma-studio.riv + accessible HTML/SVG fallback)
  const riveFallback = el("div.luma-agent-rive-fb", {
    role: "img",
    "aria-label": pick(T.title, l),
  });
  const riveStage = el("div.luma-agent-rive", {}, riveFallback);
  const domainStrip = el("div.luma-agent-domains", { role: "status", "aria-live": "polite" });
  const body = el("div.luma-agent-body");
  const tabBar = el("div.luma-agent-tabs", { role: "tablist", "aria-label": pick(T.title, l) });

  function updateRive({ domain, mood, sentenceProgress, speaking } = {}) {
    const m = computeMastery();
    if (domain) riveCtl?.set("domain", domain);
    if (mood) riveCtl?.set("mood", mood);
    if (typeof sentenceProgress === "number") riveCtl?.set("sentenceProgress", sentenceProgress);
    if (typeof speaking === "boolean") riveCtl?.set("speaking", speaking);
    riveCtl?.set("mastery", m);
    const activeDomain = domain || (activeTab === "build" ? "writing" : activeTab === "speak" ? "speaking" : activeTab === "words" ? "reading" : "listening");
    put(
      domainStrip,
      ...["listening", "speaking", "reading", "writing"].map((d) =>
        el(
          `span.luma-agent-pill${d === activeDomain ? ".is-on" : ""}`,
          { text: pick(T.domains[d], l) },
        ),
      ),
      el("span.luma-agent-mastery", {
        text: `${l === "es" ? "Dominio" : "Mastery"}: ${m}%`,
      }),
    );
    riveFallback.textContent = `${pick(T.domains[activeDomain], l)} · ${m}%`;
  }

  async function speakText(text, rate = 1) {
    stopSpeaking();
    updateRive({ speaking: true, mood: "speaking" });
    ctx.avatar?.set("speaking");
    if (capabilities().speak) {
      await speak(text, { lang: "en", rate, onWord: () => ctx.avatar?.word() });
    }
    updateRive({ speaking: false, mood: "ready" });
    ctx.avatar?.set("idle");
  }

  function renderTabs() {
    put(
      tabBar,
      ...Object.keys(T.tabs).map((id) =>
        el(
          `button.luma-agent-tab${id === activeTab ? ".is-active" : ""}`,
          {
            type: "button",
            role: "tab",
            "aria-selected": String(id === activeTab),
            on: {
              click: () => {
                activeTab = id;
                render();
              },
            },
          },
          pick(T.tabs[id], l),
        ),
      ),
    );
  }

  function renderPath() {
    const goalObj = T.goals.find((g) => g.id === st.goal) || T.goals[0];
    updateRive({ domain: goalObj.domain, mood: "guiding", sentenceProgress: 0 });
    const steps = [
      {
        id: "step-words",
        title: { en: "1. See & Hear Key Words", es: "1. Mira y escucha palabras clave" },
        desc: { en: "Explore 1 visual word & cognate bridge.", es: "Explora 1 palabra visual y su cognado." },
        go: "words",
      },
      {
        id: "step-build",
        title: { en: "2. Build a Strong Sentence", es: "2. Construye una oración sólida" },
        desc: { en: "Snap WIDA word-blocks into a clear idea.", es: "Une bloques de palabras en una idea clara." },
        go: "build",
      },
      {
        id: "step-speak",
        title: { en: "3. Speak & Shadow Aloud", es: "3. Habla y repite en voz alta" },
        desc: { en: "Listen slowly, then try saying it with Luma.", es: "Escucha despacio y repítelo con Luma." },
        go: "speak",
      },
    ];
    put(
      body,
      el(
        "div.luma-agent-card",
        {},
        el("h4", { text: pick(T.goalLabel, l) }),
        el(
          "div.luma-agent-chiprow",
          {},
          ...T.goals.map((g) =>
            el(
              `button.luma-agent-choice${st.goal === g.id ? ".is-picked" : ""}`,
              {
                type: "button",
                on: {
                  click: () => {
                    st.goal = g.id;
                    saveState(st);
                    render();
                  },
                },
              },
              pick(g, l),
            ),
          ),
        ),
        el("h4", { text: pick(T.levelLabel, l) }),
        el(
          "div.luma-agent-chiprow",
          {},
          ...T.levels.map((lv) =>
            el(
              `button.luma-agent-choice${st.level === lv.id ? ".is-picked" : ""}`,
              {
                type: "button",
                on: {
                  click: () => {
                    st.level = lv.id;
                    saveState(st);
                    render();
                  },
                },
              },
              pick(lv, l),
            ),
          ),
        ),
      ),
      el(
        "div.luma-agent-steps",
        {},
        ...steps.map((s) => {
          const done = st.completed.includes(s.id);
          return el(
            `div.luma-agent-step${done ? ".is-done" : ""}`,
            {},
            el("div", {}, el("strong", { text: pick(s.title, l) }), el("p", { text: pick(s.desc, l) })),
            el(
              "button.luma-btn.luma-primary",
              {
                type: "button",
                on: {
                  click: () => {
                    activeTab = s.go;
                    render();
                  },
                },
              },
              done ? (l === "es" ? "Repasar" : "Review") : l === "es" ? "Empezar →" : "Start →",
            ),
          );
        }),
      ),
    );
  }

  function renderBuild() {
    const m = SENTENCE_MISSIONS[missionIdx % SENTENCE_MISSIONS.length];
    const progress = chosen.length / m.blocks.length;
    const assembled = chosen.map((i) => m.blocks[i].text).join(" ");
    const complete = chosen.length === m.blocks.length;
    updateRive({ domain: "writing", mood: complete ? "celebrating" : "building", sentenceProgress: progress });

    const remaining = m.blocks
      .map((b, i) => ({ b, i }))
      .filter(({ i }) => !chosen.includes(i));

    const feedback = el("p.luma-agent-fb", {
      role: "status",
      "aria-live": "polite",
      text: complete
        ? l === "es"
          ? "¡Excelente oración! Escúchala o pasa a la siguiente misión."
          : "Strong, complete sentence! Listen to it or try the next mission."
        : l === "es"
          ? "Toca los bloques en orden para construir tu oración en inglés."
          : "Tap the blocks in order to assemble your English sentence.",
    });

    put(
      body,
      el(
        "div.luma-agent-card",
        {},
        el("span.luma-agent-badge", { text: pick(m.klu, l) }),
        el("p.luma-agent-prompt", { text: pick(m.prompt, l) }),
        el(
          "div.luma-agent-tray",
          {},
          ...(chosen.length
            ? chosen.map((idx, pos) =>
                el(
                  "button.luma-agent-block.is-placed",
                  {
                    type: "button",
                    title: l === "es" ? "Quitar" : "Remove",
                    on: {
                      click: () => {
                        chosen.splice(pos, 1);
                        renderBuild();
                      },
                    },
                  },
                  el("small", { text: m.blocks[idx].role }),
                  el("span", { text: m.blocks[idx].text }),
                ),
              )
            : [el("span.luma-agent-placeholder", { text: l === "es" ? "Tu oración aparecerá aquí…" : "Your sentence appears here…" })]),
        ),
        el(
          "div.luma-agent-bank",
          {},
          ...remaining.map(({ b, i }) =>
            el(
              "button.luma-agent-block",
              {
                type: "button",
                on: {
                  click: () => {
                    chosen.push(i);
                    if (chosen.length === m.blocks.length) {
                      st.builtCount += 1;
                      if (!st.completed.includes("step-build")) st.completed.push("step-build");
                      saveState(st);
                      ctx.avatar?.set("celebrating");
                    }
                    renderBuild();
                  },
                },
              },
              el("small", { text: b.role }),
              el("span", { text: b.text }),
              l === "es" ? el("em", { text: b.es }) : null,
            ),
          ),
        ),
        feedback,
        el(
          "div.luma-agent-actions",
          {},
          el(
            "button.luma-btn.luma-primary",
            {
              type: "button",
              disabled: !assembled,
              on: { click: () => speakText(assembled, 0.95) },
            },
            l === "es" ? "🔊 Escuchar oración" : "🔊 Listen to sentence",
          ),
          el(
            "button.luma-btn",
            {
              type: "button",
              on: {
                click: () => {
                  chosen = [];
                  missionIdx = (missionIdx + 1) % SENTENCE_MISSIONS.length;
                  renderBuild();
                },
              },
            },
            l === "es" ? "Siguiente misión →" : "Next mission →",
          ),
        ),
      ),
    );
  }

  function renderSpeak() {
    const p = customPhrase || SHADOW_PHRASES[phraseIdx % SHADOW_PHRASES.length];
    updateRive({ domain: "speaking", mood: listening ? "listening" : "ready", speaking: listening });

    const scoreBox = el("div.luma-agent-score", { "aria-live": "polite" });

    function showComparison(transcript) {
      const { results, pct } = scoreSpoken(p.en, transcript);
      const ok = pct >= 70;
      if (ok) {
        st.spokenCount += 1;
        if (!st.completed.includes("step-speak")) st.completed.push("step-speak");
        saveState(st);
      }
      updateRive({ domain: "speaking", mood: ok ? "celebrating" : "hint", speaking: false });
      ctx.avatar?.set(ok ? "celebrating" : "encouraging");
      put(
        scoreBox,
        el("p", {
          text: `${l === "es" ? "Escuchado" : "Heard"}: “${transcript}” (${pct}%)`,
        }),
        el(
          "div.luma-agent-wordchips",
          {},
          ...results.map((r) =>
            el(`span.luma-agent-wchip${r.hit ? ".is-hit" : ".is-miss"}`, { text: r.word }),
          ),
        ),
      );
    }

    const micSupported = capabilities().listen;
    const micBtn = el(
      "button.luma-btn.luma-primary",
      {
        type: "button",
        disabled: !micSupported,
        on: {
          click: () => {
            if (listening) {
              micCtl?.stop?.();
              listening = false;
              updateRive({ speaking: false, mood: "ready" });
              return;
            }
            listening = true;
            updateRive({ domain: "speaking", mood: "listening", speaking: true });
            ctx.avatar?.set("listening");
            micCtl = makeTalk({
              lang: "en-US",
              onResult: (text) => {
                listening = false;
                showComparison(text);
              },
              onEnd: () => {
                listening = false;
                updateRive({ speaking: false });
              },
              onError: () => {
                listening = false;
                updateRive({ speaking: false, mood: "hint" });
              },
            });
            micCtl.start?.();
          },
        },
      },
      micSupported
        ? l === "es"
          ? "🎙️ Hablar ahora"
          : "🎙️ Speak now"
        : l === "es"
          ? "Micrófono no disponible aquí"
          : "Mic unavailable in this browser",
    );

    put(
      body,
      el(
        "div.luma-agent-card",
        {},
        el("span.luma-agent-badge", { text: pick(p.tag || { en: "Practice Phrase", es: "Frase de práctica" }, l) }),
        el("p.luma-agent-big", { text: p.en }),
        el("p.luma-agent-es", { lang: "es", text: p.es }),
        p.tip ? el("p.luma-agent-tip", { text: pick(p.tip, l) }) : null,
        el(
          "div.luma-agent-actions",
          {},
          el(
            "button.luma-btn",
            { type: "button", on: { click: () => speakText(p.en, 0.72) } },
            l === "es" ? "🐢 Escuchar despacio" : "🐢 Listen slowly",
          ),
          el(
            "button.luma-btn",
            { type: "button", on: { click: () => speakText(p.en, 1.0) } },
            l === "es" ? "🔊 Velocidad normal" : "🔊 Normal speed",
          ),
          micBtn,
          el(
            "button.luma-btn",
            {
              type: "button",
              on: {
                click: () => {
                  customPhrase = null;
                  phraseIdx = (phraseIdx + 1) % SHADOW_PHRASES.length;
                  renderSpeak();
                },
              },
            },
            l === "es" ? "Otra frase →" : "Next phrase →",
          ),
        ),
        scoreBox,
      ),
    );
  }

  function renderWords() {
    updateRive({ domain: "reading", mood: "guiding" });
    put(
      body,
      el(
        "div.luma-agent-wgrid",
        {},
        ...VISUAL_WORDS.map((w) => {
          const mastered = st.masteredWords.includes(w.word);
          return el(
            `article.luma-agent-wcard${mastered ? ".is-mastered" : ""}`,
            {},
            el("div.luma-agent-wsvg", { svg: w.svg }),
            el(
              "div.luma-agent-whead",
              {},
              el("strong", { text: w.word }),
              el("span.luma-agent-wes", { lang: "es", text: w.es }),
              w.cognate
                ? el("span.luma-agent-cog", { text: l === "es" ? "Cognado" : "Cognate" })
                : null,
            ),
            el("p.luma-agent-wdef", { text: pick(w.def, l) }),
            el("p.luma-agent-wex", { text: `“${w.example}”` }),
            el(
              "div.luma-agent-actions",
              {},
              el(
                "button.luma-btn",
                { type: "button", on: { click: () => speakText(`${w.word}. ${w.example}`, 0.9) } },
                l === "es" ? "🔊 Escuchar" : "🔊 Hear it",
              ),
              el(
                "button.luma-btn.luma-primary",
                {
                  type: "button",
                  on: {
                    click: () => {
                      if (!st.masteredWords.includes(w.word)) st.masteredWords.push(w.word);
                      if (!st.completed.includes("step-words")) st.completed.push("step-words");
                      saveState(st);
                      updateRive({ domain: "reading", mood: "celebrating" });
                      renderWords();
                    },
                  },
                },
                mastered ? (l === "es" ? "✓ Dominada" : "✓ Mastered") : l === "es" ? "Marcar aprendida" : "Got it!",
              ),
            ),
          );
        }),
      ),
    );
  }

  function renderAssist() {
    updateRive({ domain: "listening", mood: "ready" });
    put(
      body,
      el(
        "div.luma-agent-alist",
        {},
        ...REAL_LIFE_CARDS.map((c) =>
          el(
            "article.luma-agent-acard",
            {},
            el("h4", { text: pick(c.title, l) }),
            el("p.luma-agent-big", { text: c.en }),
            el("p.luma-agent-es", { lang: "es", text: c.es }),
            el(
              "div.luma-agent-actions",
              {},
              el(
                "button.luma-btn.luma-primary",
                { type: "button", on: { click: () => speakText(c.en, 0.92) } },
                l === "es" ? "🔊 Decirlo en inglés" : "🔊 Speak it for me",
              ),
              el(
                "button.luma-btn",
                {
                  type: "button",
                  on: {
                    click: () => {
                      customPhrase = { id: c.id, tag: c.title, en: c.en, es: c.es };
                      activeTab = "speak";
                      render();
                    },
                  },
                },
                l === "es" ? "🎙️ Practicar decirlo" : "🎙️ Practice saying it",
              ),
            ),
          ),
        ),
      ),
    );
  }

  function render() {
    renderTabs();
    if (activeTab === "path") renderPath();
    else if (activeTab === "build") renderBuild();
    else if (activeTab === "speak") renderSpeak();
    else if (activeTab === "words") renderWords();
    else renderAssist();
  }

  const head = el(
    "div.luma-agent-head",
    {},
    el(
      "div",
      {},
      el("h3.luma-agent-title", { text: pick(T.title, l) }),
      el("p.luma-agent-sub", { text: pick(T.sub, l) }),
    ),
    el("button.luma-btn", { type: "button", on: { click: () => ctx.onExit?.() } }, pick(T.back, l)),
  );

  put(ctx.stage, el("div.luma-agent", {}, head, riveStage, domainStrip, tabBar, body));

  riveCtl = mountRiveAsset(riveStage, "luma-studio", {
    fallback: riveFallback,
    values: {
      domain: "listening",
      mood: "ready",
      mastery: computeMastery(),
      sentenceProgress: 0,
      speaking: false,
    },
  });

  render();
  ctx.say?.({
    en: "Welcome to your Personal English Studio. Pick a path, build sentences, or practice speaking with me.",
    es: "Bienvenido a tu Estudio Personal de Inglés. Elige un plan, arma oraciones o practica hablar conmigo.",
  }, "greeting");

  return {
    busy: false,
    stop() {
      stopSpeaking();
      micCtl?.stop?.();
      riveCtl?.dispose?.();
    },
  };
}
