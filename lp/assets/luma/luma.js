// Luma entry point, loaded on the family pages. Small on purpose: it draws the launcher (and, on the Families
// page, the welcome with the four starting choices) and loads the full panel only when Luma opens.
// The welcome and launcher wait for the visitor to open the panel.
import { mountAvatar } from "./avatar.js";
import { iconSvg } from "./icons.js";
import { PREFS_KEY, pick, sanitizePrefs } from "./contract.js";
import { STARTS } from "./knowledge.js";
import { el, S, t, put } from "./ui.js";
import { canSpeak, capabilities, speak, stopSpeaking } from "./voice.js";

const prefs = (() => {
  try {
    return sanitizePrefs(JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"));
  } catch {
    return sanitizePrefs({});
  }
})();
const lang = () => {
  if (prefs.lang) return prefs.lang;
  const root = document.documentElement;
  return root.getAttribute("data-ui-lang") === "es" || /^es\b/.test(root.lang) ? "es" : "en";
};

let launcher = null;
let loading = null;
let panelRef = null;
async function open(opts = {}) {
  loading ||= import("./panel.js");
  const { openLuma } = await loading;
  const p = openLuma({ opener: launcher, ...opts });
  panelRef = p;
  if (launcher) launcher.hidden = true;
  return p;
}

function makeLauncher() {
  launcher = el(
    "button.luma-launcher",
    {
      type: "button",
      "aria-haspopup": "dialog",
      on: { click: () => open({ opener: launcher }) },
    },
    el("span.luma-launcher-face", { "aria-hidden": "true" }),
    el("span.luma-launcher-text"),
  );
  document.body.append(launcher);
  mountAvatar(launcher.querySelector(".luma-launcher-face"), {
    size: 44,
    title: "",
    motion: "reduced",
  });
  launcher.querySelector("svg")?.setAttribute("aria-hidden", "true");
  const label = () => {
    const visibleLabel = t("open", lang());
    launcher.querySelector(".luma-launcher-text").textContent = visibleLabel;
    launcher.setAttribute("aria-label", visibleLabel);
  };
  label();
  document.addEventListener("lp:lang", label);
  document.addEventListener("luma:closed", () => {
    launcher.hidden = false;
    launcher.focus();
  });
  document.addEventListener("luma:minimized", () => {
    launcher.hidden = false;
  });
}

const QUICK_PLANS = {
  "k-2": {
    Listening: {
      href: "/practice/early-primary/",
      lab: "/access-practice-lab/early?grades=K",
      title: { en: "Listen & Point Picture Words (5 min)", es: "Escuchar y señalar palabras con dibujos (5 min)" },
      talk: { en: "Ask at home: “What sound did you hear first? Can you show me with your hands?”", es: "Pregunten en casa: «¿Qué sonido escuchaste primero? ¿Me lo puedes mostrar con tus manos?»" },
    },
    Reading: {
      href: "/practice/grades-2-3/reading/",
      lab: "/access-practice-lab/early/story?grades=K",
      title: { en: "Picture Story & Read-Along (5 min)", es: "Cuento con dibujos y lectura juntos (5 min)" },
      talk: { en: "Ask at home: “Who is in the picture, and what do you think happens next?”", es: "Pregunten en casa: «¿Quién está en el dibujo y qué crees que pasará después?»" },
    },
    Speaking: {
      href: "/practice/grades-2-3/speaking/",
      lab: "/access-practice-lab/early/discover?grades=2-3",
      title: { en: "Say Your Idea Out Loud (5 min)", es: "Decir tu idea en voz alta (5 min)" },
      talk: { en: "Ask at home: “Tell me two things you saw today, in our language or in English.”", es: "Pregunten en casa: «Cuéntame dos cosas que viste hoy, en nuestro idioma o en inglés.»" },
    },
    Writing: {
      href: "/practice/grades-2-3/writing/",
      lab: "/access-practice-lab/early/picture-writing?grades=2-3",
      title: { en: "Picture-to-Sentence Builder (5 min)", es: "Del dibujo a la oración (5 min)" },
      talk: { en: "Ask at home: “Say your sentence out loud first, then write one word at a time.”", es: "Pregunten en casa: «Di tu oración en voz alta primero, y luego escríbela palabra por palabra.»" },
    },
  },
  "3-5": {
    Listening: {
      href: "/practice/grades-4-5/listening/",
      lab: "/access-practice-lab/domain-lab/Listening?grades=3-5",
      title: { en: "Classroom Scene Listening Lab (5 min)", es: "Laboratorio de escucha en contexto (5 min)" },
      talk: { en: "Ask at home: “What clue did you hear that helped you choose?”", es: "Pregunten en casa: «¿Qué pista escuchaste que te ayudó a elegir?»" },
    },
    Reading: {
      href: "/practice/grades-4-5/reading/",
      lab: "/access-practice-lab/domain-lab/Reading?grades=3-5",
      title: { en: "Short Text + Graphic Builder (5 min)", es: "Texto corto y organizador visual (5 min)" },
      talk: { en: "Ask at home: “Point to one sentence in the text that proves your answer.”", es: "Pregunten en casa: «Señala una oración del texto que pruebe tu respuesta.»" },
    },
    Speaking: {
      href: "/practice/grades-4-5/speaking/",
      lab: "/access-practice-lab/domain-lab/Speaking?grades=3-5",
      title: { en: "Partner Talk & Voice Recorder (5 min)", es: "Conversación con compañero y grabadora (5 min)" },
      talk: { en: "Ask at home: “Explain why — try starting with ‘First…’ and ‘Because…’”", es: "Pregunten en casa: «Explica por qué; intenta empezar con ‘Primero…’ y ‘Porque…’»" },
    },
    Writing: {
      href: "/practice/grades-4-5/writing/",
      lab: "/access-practice-lab/domain-lab/Writing?grades=3-5",
      title: { en: "Plan & Write with Starters (5 min)", es: "Planear y escribir con inicios (5 min)" },
      talk: { en: "Ask at home: “Read your sentence aloud — does every word help explain your idea?”", es: "Pregunten en casa: «Lee tu oración en voz alta: ¿cada palabra ayuda a explicar tu idea?»" },
    },
  },
  "6-8": {
    Listening: {
      href: "/practice/grades-6-8/listening/",
      lab: "/access-practice-lab/domain-lab/Listening?grades=6-8",
      title: { en: "Academic Talk Listening Set (5 min)", es: "Práctica de escucha académica (5 min)" },
      talk: { en: "Ask at home: “What was the main claim, and what example supported it?”", es: "Pregunten en casa: «¿Cuál fue la idea principal y qué ejemplo la apoyó?»" },
    },
    Reading: {
      href: "/practice/grades-6-8/reading/",
      lab: "/access-practice-lab/domain-lab/Reading?grades=6-8",
      title: { en: "Evidence & Vocabulary Reading Set (5 min)", es: "Lectura con evidencia y vocabulario (5 min)" },
      talk: { en: "Ask at home: “How would you explain this topic to a younger sibling?”", es: "Pregunten en casa: «¿Cómo le explicarías este tema a un hermano menor?»" },
    },
    Speaking: {
      href: "/practice/grades-6-8/speaking/",
      lab: "/access-practice-lab/domain-lab/Speaking?grades=6-8",
      title: { en: "Explain & Rehearse Studio (5 min)", es: "Estudio para explicar y ensayar (5 min)" },
      talk: { en: "Ask at home: “Try saying your answer twice — the second time is always smoother!”", es: "Pregunten en casa: «Intenta decir tu respuesta dos veces; ¡la segunda siempre sale mejor!»" },
    },
    Writing: {
      href: "/practice/grades-6-8/writing/",
      lab: "/access-practice-lab/domain-lab/Writing?grades=6-8",
      title: { en: "Academic Writing + Language Lens (5 min)", es: "Escritura académica con guía (5 min)" },
      talk: { en: "Ask at home: “Which connector word links your reason to your evidence?”", es: "Pregunten en casa: «¿Qué conector une tu razón con tu evidencia?»" },
    },
  },
};

/** The welcome on the Families page: a large live Luma, voice greeting, Tonight's 5-Min Plan, choices and a question box. */
function mountHome(host) {
  const figure = el("div.luma-home-figure");
  const hearBtn = el("button.luma-btn.luma-home-hear", { type: "button", "aria-pressed": "false" });
  const stageCol = el("div.luma-home-stage", {}, figure, hearBtn);
  const words = el("div.luma-home-words");
  const choices = el("div.luma-home-choices", { role: "group" });
  const planBox = el("div.luma-home-plan");
  const q = el("input.luma-input", {
    type: "text",
    id: "luma-home-q",
    maxlength: "400",
    autocomplete: "off",
  });
  const qLabel = el("label.luma-sr", { for: "luma-home-q" });
  const go = el("button.luma-btn.luma-primary", { type: "submit" });
  const form = el(
    "form.luma-home-ask",
    {
      role: "search",
      on: {
        submit: (e) => {
          e.preventDefault();
          if (q.value.trim()) open({ ask: q.value.trim(), opener: go }).then(() => (q.value = ""));
        },
      },
    },
    qLabel,
    q,
    go,
  );
  put(host, stageCol, el("div.luma-home-main", {}, words, choices, planBox, form));
  host.classList.add("luma-home");
  const avatar = mountAvatar(figure, { size: 176, title: "Luma", motion: prefs.motion });
  let selBand = "3-5";
  let selSkill = "Reading";
  let speakingHome = false;

  const stopHomeSpeech = () => {
    if (!speakingHome) return;
    speakingHome = false;
    stopSpeaking();
    hearBtn.setAttribute("aria-pressed", "false");
    avatar.set("idle");
    updateHearLabel();
  };
  const updateHearLabel = () => {
    const l = lang();
    const ok = capabilities().speak && canSpeak(l);
    hearBtn.hidden = !ok;
    hearBtn.textContent = speakingHome
      ? l === "es"
        ? "Parar voz"
        : "Stop voice"
      : l === "es"
        ? "Escuchar a Luma"
        : "Hear Luma";
  };
  hearBtn.addEventListener("click", () => {
    if (speakingHome) return stopHomeSpeech();
    const l = lang();
    const line =
      l === "es"
        ? "Hola, soy Luma, su guía para familias. Elijan el grado de su hijo o hija para ver una actividad tranquila de cinco minutos para esta noche."
        : "Hi, I'm Luma, your family guide. Pick your child's grade to get a calm, five-minute language activity for tonight.";
    speakingHome = true;
    hearBtn.setAttribute("aria-pressed", "true");
    updateHearLabel();
    avatar.set("speaking");
    speak(line, l, {
      onWord: () => avatar.word(),
      onEnd: () => {
        speakingHome = false;
        hearBtn.setAttribute("aria-pressed", "false");
        avatar.set("encouraging");
        setTimeout(() => {
          if (!speakingHome) avatar.set("idle");
        }, 1600);
        updateHearLabel();
      },
    });
  });

  const drawPlan = () => {
    const l = lang();
    const plan = QUICK_PLANS[selBand][selSkill];
    const bands = [
      ["k-2", l === "es" ? "K–2" : "K–2"],
      ["3-5", l === "es" ? "Grados 3–5" : "Grades 3–5"],
      ["6-8", l === "es" ? "Grados 6–8" : "Grades 6–8"],
    ];
    const skills = [
      ["Listening", l === "es" ? "Escuchar" : "Listening"],
      ["Reading", l === "es" ? "Leer" : "Reading"],
      ["Speaking", l === "es" ? "Hablar" : "Speaking"],
      ["Writing", l === "es" ? "Escribir" : "Writing"],
    ];
    put(
      planBox,
      el("div.luma-plan-head", {},
        el("span.luma-plan-kicker", {
          text: l === "es" ? "Plan rápido de 5 minutos para esta noche" : "Tonight's 5-minute family plan",
        }),
        el("span.luma-plan-pill", {
          text: l === "es" ? "Gratis · Privado" : "Free · Private",
        }),
      ),
      el(
        "div.luma-plan-picks",
        {},
        el(
          "div.luma-plan-row",
          { role: "group", "aria-label": l === "es" ? "Grado" : "Grade band" },
          ...bands.map(([id, label]) =>
            el("button.luma-plan-chip", {
              type: "button",
              "aria-pressed": String(selBand === id),
              text: label,
              on: {
                click: () => {
                  selBand = id;
                  avatar.set("encouraging");
                  drawPlan();
                },
              },
            }),
          ),
        ),
        el(
          "div.luma-plan-row",
          { role: "group", "aria-label": l === "es" ? "Destreza" : "Skill" },
          ...skills.map(([id, label]) =>
            el("button.luma-plan-chip", {
              type: "button",
              "aria-pressed": String(selSkill === id),
              text: label,
              on: {
                click: () => {
                  selSkill = id;
                  avatar.set("celebrating");
                  setTimeout(() => {
                    if (!speakingHome) avatar.set("idle");
                  }, 1400);
                  drawPlan();
                },
              },
            }),
          ),
        ),
      ),
      el(
        "div.luma-plan-result",
        {},
        el("p.luma-plan-title", { text: pick(plan.title, l) }),
        el("p.luma-plan-talk", { text: pick(plan.talk, l) }),
        el(
          "div.luma-plan-actions",
          {},
          el("a.luma-btn.luma-primary", {
            href: plan.href,
            text: l === "es" ? "Empezar esta actividad →" : "Start this 5-min activity →",
          }),
          el("a.luma-btn", {
            href: plan.lab,
            text: l === "es" ? "Abrir en el Laboratorio" : "Open in Practice Lab",
          }),
        ),
      ),
    );
  };

  const draw = () => {
    const l = lang();
    put(
      words,
      el("p.luma-home-badge", {
        text: l === "es" ? "Guía interactiva bilingüe · No necesita cuenta" : "Interactive bilingual guide · No account needed",
      }),
      el("h2.luma-home-title", {
        id: "luma-home-title",
        text: l === "es" ? "Conozca a Luma, su guía para familias" : "Meet Luma, your family guide",
      }),
      el("p", { lang: l, text: pick(S.welcome, l) }),
    );
    host.setAttribute("aria-labelledby", "luma-home-title");
    put(
      choices,
      ...STARTS.map((s) =>
        el(
          "button.luma-home-choice",
          {
            type: "button",
            "data-start": s.id,
            on: { click: (e) => open({ start: s.id, opener: e.currentTarget }) },
          },
          el("span.luma-home-icon", { "data-icon": s.icon, "aria-hidden": "true", svg: iconSvg(s.icon) }),
          pick(s.label, l),
        ),
      ),
      el(
        "button.luma-home-choice",
        {
          type: "button",
          "data-start": "hub",
          on: { click: (e) => open({ start: "hub", opener: e.currentTarget }) },
        },
        el("span.luma-home-icon", { "data-icon": "explore", "aria-hidden": "true", svg: iconSvg("explore") }),
        l === "es" ? "Ver todo lo que Luma puede hacer" : "See everything Luma can do",
      ),
    );
    q.placeholder = t("type", l);
    qLabel.textContent = t("typeLabel", l);
    go.textContent = t("send", l);
    updateHearLabel();
    drawPlan();
  };
  draw();
  document.addEventListener("lp:lang", draw);
  // Gentle eye tracking toward pointer on desktop (never runs under reduced motion).
  host.addEventListener("pointermove", (e) => {
    if (speakingHome || prefs.motion === "still") return;
    avatar.look(e.clientX, e.clientY);
  });
  host.addEventListener("pointerleave", () => {
    if (!speakingHome) avatar.look(null);
  });
  // A friendly wave the first time only; after that Luma simply waits.
  if (!prefs.seenIntro) {
    avatar.set("greeting");
    setTimeout(() => {
      if (!speakingHome) avatar.set("idle");
    }, 2400);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs, seenIntro: true }));
    } catch {}
  }
  for (const b of choices.querySelectorAll("button")) {
    b.addEventListener("pointerenter", () => {
      if (!speakingHome) avatar.set("pointing");
    });
    b.addEventListener("focus", () => {
      if (!speakingHome) avatar.set("pointing");
      const r = b.getBoundingClientRect();
      avatar.look(r.left + r.width / 2, r.top + r.height / 2);
    });
    b.addEventListener("pointerleave", () => {
      if (!speakingHome) avatar.set("idle");
    });
  }
}

/** The families page's "Step-by-step guides": each button plays its demo right there (demo-player.js, on demand). */
function mountDemos(section) {
  const stage = section.querySelector("[data-luma-demo-stage]");
  if (!stage) return;
  for (const b of section.querySelectorAll("button[data-luma-demo]")) {
    b.hidden = false;
    b.addEventListener("click", async () => {
      const { mountDemo } = await import("./demo-player.js");
      // Tuck Luma's floating panel away while the inline guide is open so it never covers the stage.
      if (panelRef && !panelRef.root.hidden) panelRef.minimize();
      for (const o of section.querySelectorAll("button[data-luma-demo]")) o.setAttribute("aria-pressed", String(o === b));
      const player = mountDemo(stage, b.dataset.lumaDemo, { lang: lang(), opener: b, motion: prefs.motion });
      if (player) stage.scrollIntoView({ block: "nearest" });
    });
  }
  section.querySelector("[data-luma-demo-nojs]")?.setAttribute("hidden", "");
}

function boot() {
  if (document.querySelector("[data-family-score-explorer], [data-family-routine-builder], [data-family-question-picker]")) {
    import("../family-tools.js").then((m) => m.bootFamilyTools()).catch(() => {});
  }
  for (const s of document.querySelectorAll("[data-luma-demos]")) mountDemos(s);
  const full = document.querySelector("[data-luma-full]");
  if (full) {
    const params = new URLSearchParams(location.search);
    if (params.has("practice")) {
      import("./practice-loop.js").then((m) => {
        m.mountPracticeLoop(full, params);
        document.querySelector(".luma-page > h1")?.setAttribute("hidden", "");
        document.querySelector("[data-luma-practice-link]")?.setAttribute("hidden", "");
      }).catch(() => open({ full: true, host: full }));
      return;
    }
    open({ full: true, host: full });
    return;
  }
  makeLauncher();
  const home = document.querySelector("[data-luma-home]");
  if (home) {
    mountHome(home);
    // The welcome already offers everything the launcher does: tuck the launcher away while it is on screen.
    new IntersectionObserver(([e]) => launcher.classList.toggle("is-tucked", e.isIntersecting), { threshold: 0.25 }).observe(home);
  }
  // Luma opened the page the family is on (a "Go there" from the panel): keep the conversation going here.
  let reopen = false;
  try {
    reopen = sessionStorage.getItem("luma:open") === "1";
    sessionStorage.removeItem("luma:open"); // one page change only; a plain link later does not reopen Luma
  } catch {}
  if (reopen) open({ resumed: true });
}

/* ---------- single-page apps: the ACCESS Practice Lab's family start view ---------- */
let shown = false;
/** Show the opt-in launcher while a family view is on screen.
 *  Safe to call on every render. */
function ensureLauncher() {
  if (!document.querySelector('link[href*="/lp/assets/luma/luma.css"]')) {
    const css = new URL("./luma.css", import.meta.url);
    css.search = new URL(import.meta.url).search;
    document.head.append(el("link", { rel: "stylesheet", href: css.href }));
  }
  if (!launcher) makeLauncher();
  else if (!launcher.isConnected) document.body.append(launcher);
}
export function showLuma() {
  ensureLauncher();
  if (shown) return;
  shown = true;
  launcher.hidden = false;
}
/** Open Luma on a topic from another part of the page (the homepage flow charts, lp/assets/pathfinder.js).
 *  opts: { start: an intent id from knowledge.js, or "together" / "school" / "hub"; opener: the button }. */
export function askLuma(opts = {}) {
  ensureLauncher();
  shown = true;
  return open(opts);
}
/** The view is going away (a student activity may come next): remove Luma without counting it as closed. */
export async function hideLuma() {
  shown = false;
  launcher?.remove();
  if (loading) (await loading).hideLuma();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
