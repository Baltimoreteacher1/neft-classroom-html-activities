// Interactive bilingual tools for /access-guide/families/:
//   1. WIDA ACCESS Score Explorer (1.0 - 6.0) with asset-based Can-Do descriptors & Maryland 4.5 marker
//   2. Everyday Home Routine Builder (4 real family moments, EN + ES, read-aloud)
//   3. Interactive Teacher Question Picker with 1-click bilingual copy & print
// Progressive enhancement: the static bilingual text on the page stays complete without JS.
import { canSpeak, capabilities, speak, stopSpeaking } from "./luma/voice.js";

const LEVELS = [
  {
    min: 1.0,
    max: 1.9,
    n: 1,
    name: { en: "Level 1 · Entering", es: "Nivel 1 · Inicial" },
    canDo: {
      en: "Understands key words with pictures, gestures, and home-language connections. Shares ideas with single words and short phrases.",
      es: "Entiende palabras clave con dibujos, gestos y conexiones con su idioma. Comparte ideas con palabras sueltas y frases cortas.",
    },
    next: {
      en: "Growing into short, everyday sentences using picture clues and sentence starters.",
      es: "Avanzando hacia oraciones cortas de cada día usando dibujos e inicios de oración.",
    },
    home: {
      en: "Name objects together in your home language AND English while cooking or walking.",
      es: "Nombren objetos juntos en su idioma Y en inglés mientras cocinan o caminan.",
    },
    href: "/practice/early-primary/",
  },
  {
    min: 2.0,
    max: 2.9,
    n: 2,
    name: { en: "Level 2 · Emerging", es: "Nivel 2 · Emergente" },
    canDo: {
      en: "Uses short phrases and simple sentences about familiar school topics with visual or partner support.",
      es: "Usa frases cortas y oraciones sencillas sobre temas escolares conocidos con apoyo visual o de un compañero.",
    },
    next: {
      en: "Connecting two ideas with words like 'because', 'first', and 'next'.",
      es: "Conectar dos ideas con palabras como «porque», «primero» y «después».",
    },
    home: {
      en: "Ask: “What happened first? What happened next?” in any language.",
      es: "Pregunten: «¿Qué pasó primero? ¿Qué pasó después?» en cualquier idioma.",
    },
    href: "/practice/grades-2-3/",
  },
  {
    min: 3.0,
    max: 3.9,
    n: 3,
    name: { en: "Level 3 · Developing", es: "Nivel 3 · En desarrollo" },
    canDo: {
      en: "Uses connected sentences about math, science, and reading. Understands main ideas and explains thinking clearly.",
      es: "Usa oraciones conectadas sobre matemáticas, ciencias y lectura. Entiende ideas principales y explica su pensamiento.",
    },
    next: {
      en: "Adding specific details, examples, and academic words to make explanations even stronger.",
      es: "Agregar detalles específicos, ejemplos y palabras escolares para explicar con más claridad.",
    },
    home: {
      en: "Ask: “Why do you think that? Can you give me one example?”",
      es: "Pregunten: «¿Por qué piensas eso? ¿Me puedes dar un ejemplo?»",
    },
    href: "/practice/grades-4-5/",
  },
  {
    min: 4.0,
    max: 4.9,
    n: 4,
    name: { en: "Level 4 · Expanding", es: "Nivel 4 · En expansión" },
    canDo: {
      en: "Uses detailed, organized academic English across school subjects. Ready to compare ideas, argue with evidence, and revise writing.",
      es: "Usa inglés académico detallado y organizado en sus materias. Puede comparar ideas, argumentar con evidencia y revisar su escritura.",
    },
    next: {
      en: "Polishing precision and complex sentences. At 4.5+ Overall in Maryland, students can exit EL services.",
      es: "Afinar la precisión y oraciones complejas. Con 4.5 o más en Maryland, el estudiante puede salir de servicios de inglés.",
    },
    home: {
      en: "Have your child teach YOU one concept from school today in 2 minutes.",
      es: "Pidan a su hijo o hija que les enseñe un tema de la escuela en 2 minutos.",
    },
    href: "/practice/grades-6-8/",
  },
  {
    min: 5.0,
    max: 5.9,
    n: 5,
    name: { en: "Level 5 · Bridging", es: "Nivel 5 · Consolidando" },
    canDo: {
      en: "Communicates across complex grade-level texts and discussions with strong academic vocabulary and nuance.",
      es: "Se comunica en textos y conversaciones complejas de su grado con vocabulario académico sólido.",
    },
    next: {
      en: "Sustaining strong academic writing and reading across all subjects while keeping bilingualism strong!",
      es: "¡Mantener fuerte la lectura y escritura académica en todas las materias y seguir valorando su bilingüismo!",
    },
    home: {
      en: "Discuss news, books, or real-world choices together in both languages — bilingualism is a superpower.",
      es: "Conversen sobre noticias, libros o decisiones reales en ambos idiomas: ser bilingüe es una gran fortaleza.",
    },
    href: "/access-practice-lab/future-language/",
  },
  {
    min: 6.0,
    max: 6.0,
    n: 6,
    name: { en: "Level 6 · Reaching", es: "Nivel 6 · Alcanzando" },
    canDo: {
      en: "Uses English across all school subjects at full grade-level expectations without English learner support.",
      es: "Usa el inglés en todas las materias al nivel completo de su grado sin necesitar apoyo adicional de idioma.",
    },
    next: {
      en: "Keep reading deeply, writing creatively, and nurturing your home language!",
      es: "¡Sigan leyendo en profundidad, escribiendo con creatividad y cuidando su idioma en casa!",
    },
    home: {
      en: "Celebrate your child's bilingual journey and explore advanced stories or debates together.",
      es: "Celebren el camino bilingüe de su hijo o hija y exploren lecturas o debates juntos.",
    },
    href: "/access-practice-lab/future-language/",
  },
];

const ROUTINES = [
  {
    id: "dinner",
    label: { en: "Dinner table", es: "En la cena" },
    question: {
      en: "“What is one interesting thing you learned today, and why did it matter?”",
      es: "«¿Qué fue algo interesante que aprendiste hoy y por qué fue importante?»",
    },
    frame: {
      en: "Try starting with: “Today I learned ___ because ___.”",
      es: "Pueden empezar con: «Hoy aprendí ___ porque ___.»",
    },
    tip: {
      en: "Works 100% in your home language! Explaining ideas in Spanish or any home language builds the exact thinking skills ACCESS measures.",
      es: "¡Funciona 100% en su idioma! Explicar ideas en español o en cualquier idioma del hogar fortalece el pensamiento que mide ACCESS.",
    },
  },
  {
    id: "ride",
    label: { en: "Walk or car ride", es: "Caminando o en auto" },
    question: {
      en: "“Let’s pick one thing we see outside — how would you describe it to someone who can’t see it?”",
      es: "«Elijamos algo que vemos afuera: ¿cómo se lo describirías a alguien que no puede verlo?»",
    },
    frame: {
      en: "Try adding details: color, size, shape, and what it is doing.",
      es: "Intenten agregar detalles: color, tamaño, forma y qué está haciendo.",
    },
    tip: {
      en: "Great for Speaking & Listening: builds descriptive vocabulary with zero pressure or screens.",
      es: "Excelente para Hablar y Escuchar: desarrolla vocabulario descriptivo sin presión ni pantallas.",
    },
  },
  {
    id: "bedtime",
    label: { en: "15-min reading", es: "15 min de lectura" },
    question: {
      en: "“Pause halfway: What do you think will happen next, and what clue made you guess that?”",
      es: "«Pausa a la mitad: ¿qué crees que pasará después y qué pista te hizo pensarlo?»",
    },
    frame: {
      en: "Try: “I predict ___ because in the story ___.”",
      es: "Prueben: «Yo predigo que ___ porque en el cuento ___.»",
    },
    tip: {
      en: "Reading in your home language counts just as much! Predicting with clues is a core Reading skill.",
      es: "¡Leer en su idioma cuenta igual! Predecir usando pistas es una destreza clave de Lectura.",
    },
  },
  {
    id: "homework",
    label: { en: "Homework check-in", es: "Al revisar tarea" },
    question: {
      en: "“Can you teach me the first step of this problem like I’m your student?”",
      es: "«¿Me puedes enseñar el primer paso de este problema como si yo fuera tu estudiante?»",
    },
    frame: {
      en: "Try: “First we look at ___, then we ___.”",
      es: "Prueben: «Primero miramos ___, y luego ___.»",
    },
    tip: {
      en: "You never need to know the answer yourself — being a curious listener helps your child organize their own language.",
      es: "No necesita saber la respuesta: escuchar con curiosidad ayuda a su hijo o hija a organizar sus propias ideas.",
    },
  },
];

const TEACHER_QS = [
  {
    id: "when",
    en: "When is my child’s WIDA ACCESS test this year?",
    es: "¿Cuándo es la prueba WIDA ACCESS de mi hijo o hija este año?",
  },
  {
    id: "strong",
    en: "What are my child’s strongest language skills right now?",
    es: "¿Cuáles son las destrezas de idioma más fuertes de mi hijo o hija ahora?",
  },
  {
    id: "grow",
    en: "Which single skill (Listening, Reading, Speaking, or Writing) should we focus on at home?",
    es: "¿En qué destreza (Escuchar, Leer, Hablar o Escribir) debemos enfocarnos en casa?",
  },
  {
    id: "support",
    en: "What classroom supports or sentence starters help my child most during lessons?",
    es: "¿Qué apoyos o inicios de oración ayudan más a mi hijo o hija en clase?",
  },
  {
    id: "exit",
    en: "How close is my child to Maryland’s 4.5 exit milestone, and what does the next step look like?",
    es: "¿Qué tan cerca está mi hijo o hija de la meta de 4.5 en Maryland y cuál es el siguiente paso?",
  },
];

function uiLang() {
  const r = document.documentElement;
  return r.getAttribute("data-ui-lang") === "es" || /^es\b/.test(r.lang) ? "es" : "en";
}

function levelFor(score) {
  return LEVELS.find((lv) => score >= lv.min && score <= lv.max) || LEVELS[2];
}

function mountScoreExplorer(host) {
  let score = 3.2;
  const render = () => {
    const l = uiLang();
    const lv = levelFor(score);
    const isMdExit = score >= 4.5;
    host.innerHTML = `
      <div class="fam-tool-card fam-score-explorer">
        <div class="fam-tool-head">
          <span class="fam-tool-kicker">${l === "es" ? "Explorador interactivo de puntajes (1.0 – 6.0)" : "Interactive Score Explorer (1.0 – 6.0)"}</span>
          <span class="fam-score-readout" aria-live="polite"><strong>${score.toFixed(1)}</strong> · ${lv.name[l]}</span>
        </div>
        <div class="fam-score-bar-wrap" aria-hidden="true">
          <progress class="fam-score-progress" max="5" value="${(score - 1).toFixed(1)}"></progress>
          <span class="fam-score-md">${l === "es" ? "4.5 Meta MD" : "4.5 MD Exit"}</span>
        </div>
        <label class="fam-slider-label" for="fam-score-range">
          ${l === "es" ? "Mueva el control o elija un nivel:" : "Move the slider or tap a level:"}
        </label>
        <input id="fam-score-range" class="fam-score-range" type="range" min="1.0" max="6.0" step="0.1" value="${score.toFixed(1)}">
        <div class="fam-level-pills" role="group" aria-label="${l === "es" ? "Niveles rápidos" : "Quick level picks"}">
          ${[1.5, 2.5, 3.5, 4.5, 5.5]
            .map(
              (v) =>
                `<button type="button" class="fam-pill" data-set-score="${v}" aria-pressed="${Math.abs(score - v) < 0.35}">${v.toFixed(1)}</button>`,
            )
            .join("")}
        </div>
        <div class="fam-score-grid">
          <div class="fam-score-box">
            <h4>${l === "es" ? "Lo que su hijo o hija YA puede hacer" : "What your child can ALREADY do"}</h4>
            <p>${lv.canDo[l]}</p>
          </div>
          <div class="fam-score-box">
            <h4>${l === "es" ? "Lo que crece después" : "What grows next"}</h4>
            <p>${lv.next[l]}</p>
          </div>
          <div class="fam-score-box fam-score-box--home">
            <h4>${l === "es" ? "Una idea tranquila para casa" : "One calm idea for home"}</h4>
            <p>${lv.home[l]}</p>
          </div>
        </div>
        <div class="fam-score-foot">
          ${isMdExit ? `<span class="fam-md-badge">${l === "es" ? "En o sobre 4.5: elegible para salir de servicios en Maryland" : "At or above 4.5: meets Maryland's EL exit benchmark"}</span>` : ""}
          <a class="luma-btn luma-primary" href="${lv.href}">${l === "es" ? "Practicar actividades para este nivel →" : "Practice activities for this level →"}</a>
        </div>
      </div>
    `;
    const range = host.querySelector("#fam-score-range");
    range.addEventListener("input", () => {
      score = Number(range.value);
      render();
      host.querySelector("#fam-score-range")?.focus();
    });
    for (const b of host.querySelectorAll("[data-set-score]")) {
      b.addEventListener("click", () => {
        score = Number(b.dataset.setScore);
        render();
      });
    }
  };
  render();
  document.addEventListener("lp:lang", render);
}

function mountRoutineBuilder(host) {
  let active = ROUTINES[0].id;
  const render = () => {
    const l = uiLang();
    const r = ROUTINES.find((x) => x.id === active) || ROUTINES[0];
    const voiced = capabilities().speak && canSpeak(l);
    host.innerHTML = `
      <div class="fam-tool-card fam-routine-card">
        <div class="fam-tool-head">
          <span class="fam-tool-kicker">${l === "es" ? "Generador de conversación en casa (2 minutos)" : "2-Minute Everyday Conversation Builder"}</span>
        </div>
        <div class="fam-level-pills" role="group" aria-label="${l === "es" ? "Elija un momento del día" : "Choose a moment of the day"}">
          ${ROUTINES.map(
            (x) =>
              `<button type="button" class="fam-pill" data-routine="${x.id}" aria-pressed="${x.id === active}">${x.label[l]}</button>`,
          ).join("")}
        </div>
        <div class="fam-routine-body">
          <p class="fam-routine-q">${r.question[l]}</p>
          <p class="fam-routine-frame">${r.frame[l]}</p>
          <p class="fam-routine-tip">${r.tip[l]}</p>
          <div class="fam-routine-actions">
            ${voiced ? `<button type="button" class="luma-btn" data-routine-say>${l === "es" ? "Escuchar esta pregunta" : "Hear this question aloud"}</button>` : ""}
            <a class="luma-btn luma-primary" href="/access-guide/families/language-at-home/">${l === "es" ? "Más ideas para el hogar →" : "More home language ideas →"}</a>
          </div>
        </div>
      </div>
    `;
    for (const b of host.querySelectorAll("[data-routine]")) {
      b.addEventListener("click", () => {
        stopSpeaking();
        active = b.dataset.routine;
        render();
      });
    }
    host.querySelector("[data-routine-say]")?.addEventListener("click", () => {
      speak(`${r.question[l]} ${r.frame[l]}`, l);
    });
  };
  render();
  document.addEventListener("lp:lang", render);
}

function mountQuestionPicker(host) {
  const picked = new Set(["when", "grow"]);
  const render = () => {
    const l = uiLang();
    host.innerHTML = `
      <div class="fam-tool-card fam-q-picker">
        <div class="fam-tool-head">
          <span class="fam-tool-kicker">${l === "es" ? "Elija sus preguntas para el maestro (inglés y español)" : "Build your bilingual teacher question list"}</span>
          <span class="fam-q-count">${picked.size} ${l === "es" ? "elegidas" : "selected"}</span>
        </div>
        <ul class="fam-q-list" role="list">
          ${TEACHER_QS.map(
            (q) => `<li>
              <label class="fam-q-item">
                <input type="checkbox" data-qid="${q.id}" ${picked.has(q.id) ? "checked" : ""}>
                <span><strong>${q[l]}</strong><small>${q[l === "es" ? "en" : "es"]}</small></span>
              </label>
            </li>`,
          ).join("")}
        </ul>
        <div class="fam-routine-actions">
          <button type="button" class="luma-btn luma-primary" data-copy-qs ${picked.size === 0 ? "disabled" : ""}>
            ${l === "es" ? "Copiar mis preguntas (EN + ES)" : "Copy my questions (EN + ES)"}
          </button>
          <button type="button" class="luma-btn" data-print-qs>${l === "es" ? "Imprimir página" : "Print page"}</button>
          <span class="fam-copy-status" aria-live="polite"></span>
        </div>
      </div>
    `;
    for (const cb of host.querySelectorAll("[data-qid]")) {
      cb.addEventListener("change", () => {
        if (cb.checked) picked.add(cb.dataset.qid);
        else picked.delete(cb.dataset.qid);
        render();
      });
    }
    host.querySelector("[data-copy-qs]")?.addEventListener("click", async () => {
      const lines = TEACHER_QS.filter((q) => picked.has(q.id)).map((q, i) => `${i + 1}. ${q.en}\n   ${q.es}`);
      const text = `Questions for my child's teacher / Preguntas para el maestro:\n\n${lines.join("\n\n")}`;
      const st = host.querySelector(".fam-copy-status");
      try {
        await navigator.clipboard.writeText(text);
        if (st) st.textContent = l === "es" ? "¡Copiadas! Ya puede pegarlas en un mensaje." : "Copied! Ready to paste into a message or email.";
      } catch {
        if (st) st.textContent = l === "es" ? "Use Imprimir página para guardar su lista." : "Use Print page to save your list.";
      }
    });
    host.querySelector("[data-print-qs]")?.addEventListener("click", () => window.print());
  };
  render();
  document.addEventListener("lp:lang", render);
}

export function bootFamilyTools() {
  const scoreHost = document.querySelector("[data-family-score-explorer]");
  if (scoreHost) mountScoreExplorer(scoreHost);
  const routineHost = document.querySelector("[data-family-routine-builder]");
  if (routineHost) mountRoutineBuilder(routineHost);
  const qHost = document.querySelector("[data-family-question-picker]");
  if (qHost) mountQuestionPicker(qHost);
}
