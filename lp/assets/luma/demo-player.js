// The step player for Luma's guided demonstrations (demos.js). One component, two hosts: Luma's panel stage
// (panel.js, action { type: "demo" }) and the families page (luma.js mounts it under the "Guided tours" buttons).
//
// Every step: a picture (aria-hidden; the same meaning is in the text), a short title and text, an optional thing
// to tap, and links. Progress dots, Back / Next, and the arrow keys move between steps; focus moves to the new
// step's title. Luma's avatar shows the step's own state (explaining, pointing at the thing to tap, encouraging);
// it shows "speaking" only while "Read aloud" is really speaking, with the mouth on real word boundaries
// (voice.js). Nothing plays sound unasked. Reduced motion: no movement at all, same content.
import { mountAvatar } from "./avatar.js";
import { LANGUAGES, ROUTE_ALLOW } from "./contract.js";
import { demoArt } from "./demo-art.js";
import {
  BAND_KEYS,
  BAND_NAMES,
  DOMAIN_DETAILS,
  DOMAIN_KEYS,
  DOMAIN_NAMES,
  demoById,
  estimateComposites,
  LEVELS,
  MOMENT_KEYS,
  MOMENT_NAMES,
  pickActivities,
  REPORT_PARTS,
  ROUTINES,
  SAMPLE_LEVELS,
  validateDemo,
} from "./demos.js";
import { el, put } from "./ui.js";
import { canSpeak, capabilities, speak, stopSpeaking } from "./voice.js";

const W = {
  back: { en: "Back", es: "Atrás" },
  next: { en: "Next", es: "Siguiente" },
  done: { en: "Done", es: "Listo" },
  close: { en: "Close", es: "Cerrar" },
  read: { en: "Read aloud", es: "Leer en voz alta" },
  stopRead: { en: "Stop reading", es: "Parar la lectura" },
  noVoice: {
    en: "This device has no voice for this language.",
    es: "Este aparato no tiene una voz para este idioma.",
  },
  steps: { en: "Steps", es: "Pasos" },
  stepOf: { en: "Step {n} of {t}", es: "Paso {n} de {t}" },
  decides: { en: "ACCESS helps decide this", es: "ACCESS ayuda a decidir esto" },
  notDecides: { en: "ACCESS does not decide this", es: "ACCESS no decide esto" },
  tapCard: { en: "Tap to see", es: "Toquen para ver" },
  helps: { en: "How it helps", es: "Cómo ayuda" },
  feeds: { en: "Makes stronger:", es: "Fortalece:" },
  tryHome: { en: "Try at home", es: "Prueben en casa" },
  pickSkill: { en: "Pick a skill above.", es: "Elijan una destreza arriba." },
  pickStop: { en: "Pick a stop above.", es: "Elijan una parada arriba." },
  pickMoment: { en: "Pick a moment above.", es: "Elijan un momento arriba." },
  pickPart: { en: "Pick a part above.", es: "Elijan una parte arriba." },
  tryTonight: { en: "Try tonight", es: "Prueben esta noche" },
  homeLang: { en: "Works in your home language too.", es: "Funciona también en su idioma." },
  grade: { en: "Child's grade", es: "Grado de su hijo o hija" },
  skill: { en: "What to practice", es: "Qué practicar" },
  pickBoth: { en: "Choose a grade and a skill.", es: "Elijan un grado y una destreza." },
  found: { en: "Activities on this site:", es: "Actividades en este sitio:" },
  sample: {
    en: "Made-up example, not a real student",
    es: "Ejemplo inventado, no es un estudiante real",
  },
  estimate: { en: "estimate", es: "estimado" },
  levelsAlt: { en: "Example levels", es: "Niveles de ejemplo" },
  lang: { en: "Language", es: "Idioma" },
  levels: { en: "Levels", es: "Niveles" },
  parts: { en: "Parts of the report", es: "Partes del reporte" },
  draft: {
    en: "Spanish is a draft awaiting review.",
    es: "El español es un borrador pendiente de revisión.",
  },
};
const pick = (t, l) => (t && (t[l] || t.en)) || "";
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
const reducedMotion = (prefs) =>
  (prefs && prefs.motion && prefs.motion !== "auto") ||
  Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

/**
 * Play demo `id` inside ctx.stage.
 * ctx: { lang, mode?, stage, avatar?, prefs?, go?(route), onExit(), onDone?(id), autoRead?, header? (extra nodes) }
 * Returns { stop(), get step(), speakText() } or null for an unknown or invalid demo.
 */
export function playDemo(id, ctx) {
  const demo = demoById(id);
  if (!demo || validateDemo(demo).length) return null;
  let lang = ctx.mode === "english" ? "en" : ctx.lang === "es" ? "es" : "en";
  let i = 0;
  let reading = false;
  let readToken = 0;
  const choice = {}; // widget selections per step id (kept while moving back and forth)
  const avatar = ctx.avatar || null;

  const title = el("h3.luma-demo-title");
  const dots = el("ol.luma-demo-dots");
  const live = el("p.luma-demo-progress", { "aria-live": "polite" });
  const art = el("div.luma-demo-art");
  const stepTitle = el("h4.luma-demo-step-title", { tabindex: "-1" });
  const say = el("p.luma-demo-say");
  const widget = el("div.luma-demo-widget");
  const links = el("div.luma-demo-links");
  const backBtn = el("button.luma-btn.luma-demo-back", {
    type: "button",
    on: { click: () => go(i - 1) },
  });
  const readBtn = el("button.luma-btn.luma-demo-read", {
    type: "button",
    "aria-pressed": "false",
    on: { click: toggleRead },
  });
  const nextBtn = el("button.luma-btn.luma-primary.luma-demo-next", {
    type: "button",
    on: { click: () => (i < demo.steps.length - 1 ? go(i + 1) : finish()) },
  });
  const closeBtn = el("button.luma-btn.luma-demo-close", {
    type: "button",
    on: { click: () => exit() },
  });
  const root = el(
    "section.luma-demo",
    {
      "data-demo": demo.id,
      "data-motion": reducedMotion(ctx.prefs) ? "reduced" : "full",
      "aria-labelledby": `luma-demo-title-${demo.id}`,
      on: { keydown },
    },
    el("header.luma-demo-head", {}, ...(ctx.header || []), title, closeBtn),
    el("nav.luma-demo-steps", {}, dots, live),
    el(
      "div.luma-demo-body",
      {},
      el("figure.luma-demo-figure", {}, art),
      el("div.luma-demo-text", {}, stepTitle, say, widget, links),
    ),
    el("div.luma-demo-nav", {}, backBtn, readBtn, nextBtn),
  );
  title.id = `luma-demo-title-${demo.id}`;
  put(ctx.stage, root);

  function keydown(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (e.key === "ArrowRight" && i < demo.steps.length - 1) (e.preventDefault(), go(i + 1));
    else if (e.key === "ArrowLeft" && i > 0) (e.preventDefault(), go(i - 1));
    else if (e.key === "Escape" && ctx.onExit) (e.preventDefault(), exit());
  }

  function go(n) {
    if (n < 0 || n >= demo.steps.length) return;
    stopReading();
    i = n;
    render(true);
  }
  function finish() {
    stopReading();
    ctx.onDone?.(`demo-${demo.id}`);
    avatar?.set("celebrating");
    exit();
  }
  function exit() {
    stopReading();
    ctx.onExit?.();
  }

  /* ---------- read aloud: real speech only; the avatar speaks only while it plays ---------- */
  function stopReading() {
    if (!reading) return;
    reading = false;
    readToken++;
    stopSpeaking();
    readBtn.setAttribute("aria-pressed", "false");
    readBtn.textContent = pick(W.read, lang);
    avatar?.set(demo.steps[i].mood);
  }
  function toggleRead() {
    if (reading) return stopReading();
    readStep();
  }
  function readStep() {
    if (!capabilities().speak || !canSpeak(lang)) return;
    const step = demo.steps[i];
    const token = ++readToken;
    reading = true;
    readBtn.setAttribute("aria-pressed", "true");
    readBtn.textContent = pick(W.stopRead, lang);
    const text = `${pick(step.title, lang)}. ${pick(step.say, lang)}`;
    speak(text, {
      lang,
      rate: ctx.prefs?.rate || 0.9,
      onStart: () => token === readToken && avatar?.set("speaking"),
      onWord: () => token === readToken && avatar?.word(),
    }).then(() => {
      if (token !== readToken) return;
      reading = false;
      readBtn.setAttribute("aria-pressed", "false");
      readBtn.textContent = pick(W.read, lang);
      avatar?.set(step.mood);
    });
  }

  /* ---------- widgets ---------- */
  const pressGroup = (label, items, current, onPick) => {
    const g = el("div.luma-demo-choices", { role: "group", "aria-label": label });
    for (const it of items)
      g.append(
        el(
          "button.luma-btn.luma-demo-choice",
          {
            type: "button",
            "data-value": it.value,
            "aria-pressed": String(it.value === current),
            on: { click: (e) => onPick(it.value, e.currentTarget) },
          },
          it.label,
        ),
      );
    return g;
  };
  const lookAt = (node) => {
    if (!avatar || !node?.getBoundingClientRect) return;
    const r = node.getBoundingClientRect();
    avatar.look(r.left + r.width / 2, r.top + r.height / 2);
  };
  const detail = () => el("div.luma-demo-detail", { "aria-live": "polite" });
  const redrawArt = (spec) => (art.innerHTML = demoArt(spec, lang));

  function drawWidget(step) {
    const w = step.widget;
    const sel = choice[step.id];
    const repick = (v, node) => {
      choice[step.id] = v;
      drawWidget(step);
      lookAt(widget.querySelector(`[data-value="${CSS.escape(String(v))}"]`) || node);
      widget.querySelector(`[data-value="${CSS.escape(String(v))}"]`)?.focus();
    };
    if (w.kind === "reveal") {
      const open = choice[step.id] || {};
      const list = el("ul.luma-demo-cards", { role: "list" });
      w.cards.forEach((c, k) => {
        const shown = Boolean(open[k]);
        const ans = el("p.luma-demo-card-answer", { hidden: !shown });
        ans.append(
          el(
            `strong.luma-demo-verdict.${c.decides ? "is-yes" : "is-no"}`,
            {},
            `${c.decides ? "✓" : "✕"} ${pick(c.decides ? W.decides : W.notDecides, lang)}`,
          ),
          el("span", { text: ` ${pick(c.a, lang)}` }),
        );
        const btn = el(
          "button.luma-demo-card",
          {
            type: "button",
            "aria-expanded": String(shown),
            "data-value": String(k),
            on: {
              click: (e) => {
                choice[step.id] = { ...open, [k]: !shown };
                drawWidget(step);
                const again = widget.querySelector(`[data-value="${k}"]`);
                again?.focus();
                lookAt(again || e.currentTarget);
              },
            },
          },
          el("span.luma-demo-card-q", { text: pick(c.q, lang) }),
          el("span.luma-demo-card-hint", {
            "aria-hidden": "true",
            text: shown ? "−" : `+ ${pick(W.tapCard, lang)}`,
          }),
        );
        list.append(el("li", {}, btn, ans));
      });
      put(widget, list);
      return;
    }
    if (w.kind === "domains") {
      redrawArt({ name: "domains", active: sel || null });
      const d = detail();
      if (sel) {
        const info = DOMAIN_DETAILS[sel];
        d.append(
          el("p", {}, el("strong", { text: `${pick(W.helps, lang)}: ` }), pick(info.helps, lang)),
          el("p", {
            text: `${pick(W.feeds, lang)} ${info.feeds.map((f) => pick(DOMAIN_NAMES[f], lang)).join(", ")}`,
          }),
          el(
            "p.luma-demo-try",
            {},
            el("strong", { text: `${pick(W.tryHome, lang)}: ` }),
            pick(info.example, lang),
          ),
        );
      } else d.append(el("p.luma-muted", { text: pick(W.pickSkill, lang) }));
      put(
        widget,
        pressGroup(
          pick(W.skill, lang),
          DOMAIN_KEYS.map((k) => ({ value: k, label: pick(DOMAIN_NAMES[k], lang) })),
          sel,
          repick,
        ),
        d,
      );
      return;
    }
    if (w.kind === "journey") {
      redrawArt({ name: "journey", active: Number(sel) || null });
      const d = detail();
      const lv = LEVELS.find((x) => x.n === Number(sel));
      if (lv)
        d.append(
          el(
            "p",
            {},
            el("strong", { lang: "en", text: `${lv.n} · ${lv.name}` }),
            el("br"),
            pick(lv.plain, lang),
          ),
        );
      else d.append(el("p.luma-muted", { text: pick(W.pickStop, lang) }));
      put(
        widget,
        pressGroup(
          pick(W.levels, lang),
          LEVELS.map((x) => ({
            value: String(x.n),
            label: el("span", { lang: "en", text: `${x.n} ${x.name}` }),
          })),
          sel,
          repick,
        ),
        d,
      );
      return;
    }
    if (w.kind === "moments") {
      redrawArt({ name: "moments", domain: w.domain, active: sel || null });
      const d = detail();
      if (sel)
        d.append(
          el(
            "div.luma-demo-tonight",
            {},
            el("p.luma-demo-tonight-label", {
              text: `${pick(W.tryTonight, lang)} · ${pick(MOMENT_NAMES[sel], lang)}`,
            }),
            el("p.luma-demo-tonight-text", { text: pick(ROUTINES[w.domain][sel], lang) }),
            el("p.luma-muted", { text: pick(W.homeLang, lang) }),
          ),
        );
      else d.append(el("p.luma-muted", { text: pick(W.pickMoment, lang) }));
      put(
        widget,
        pressGroup(
          pick(W.tryTonight, lang),
          MOMENT_KEYS.map((k) => ({ value: k, label: pick(MOMENT_NAMES[k], lang) })),
          sel,
          repick,
        ),
        d,
      );
      return;
    }
    if (w.kind === "picker") {
      const cur = choice[step.id] || {};
      const set = (key) => (v) => {
        choice[step.id] = { ...cur, [key]: v };
        drawWidget(step);
        const btn = widget.querySelector(`[data-group="${key}"] [data-value="${v}"]`);
        btn?.focus();
        lookAt(btn);
      };
      const bands = pressGroup(
        pick(W.grade, lang),
        BAND_KEYS.map((k) => ({ value: k, label: pick(BAND_NAMES[k], lang) })),
        cur.band,
        set("band"),
      );
      bands.dataset.group = "band";
      const skills = pressGroup(
        pick(W.skill, lang),
        DOMAIN_KEYS.map((k) => ({ value: k, label: pick(DOMAIN_NAMES[k], lang) })),
        cur.domain,
        set("domain"),
      );
      skills.dataset.group = "domain";
      const d = detail();
      const found = cur.band && cur.domain ? pickActivities(cur.band, cur.domain) : [];
      if (found.length)
        d.append(
          el("p", { text: pick(W.found, lang) }),
          el(
            "ul.luma-demo-found",
            { role: "list" },
            ...found.map((a) =>
              el(
                "li",
                {},
                linkTo(a.route, pick(a.label, lang)),
                a.note ? el("span.luma-muted", { text: pick(a.note, lang) }) : null,
              ),
            ),
          ),
        );
      else d.append(el("p.luma-muted", { text: pick(W.pickBoth, lang) }));
      put(
        widget,
        el("p.luma-demo-label", { text: pick(W.grade, lang) }),
        bands,
        el("p.luma-demo-label", { text: pick(W.skill, lang) }),
        skills,
        d,
      );
      return;
    }
    if (w.kind === "report") {
      redrawArt(reportSpec(sel));
      const d = detail();
      const part = REPORT_PARTS.find((p) => p.id === sel);
      if (part)
        d.append(
          el("p", {}, el("strong", { text: `${pick(part.label, lang)}: ` }), pick(part.text, lang)),
        );
      else d.append(el("p.luma-muted", { text: pick(W.pickPart, lang) }));
      put(
        widget,
        pressGroup(
          pick(W.parts, lang),
          REPORT_PARTS.map((p) => ({ value: p.id, label: pick(p.label, lang) })),
          sel,
          repick,
        ),
        d,
      );
    }
  }
  const reportSpec = (active = null) => ({
    name: "report",
    active,
    levels: SAMPLE_LEVELS,
    composites: estimateComposites(SAMPLE_LEVELS),
  });

  /** A link to a page; in Luma's panel an allowlisted route goes through Luma, so Luma reopens on that page. */
  function linkTo(route, text) {
    const a = el("a.luma-btn.luma-demo-link", { href: route }, text);
    if (ctx.go && ROUTE_ALLOW.includes(route))
      a.addEventListener("click", (e) => {
        e.preventDefault();
        stopReading();
        ctx.go(route);
      });
    return a;
  }

  /** Text that says what a chart or the sample report shows, for everyone (the drawing is aria-hidden). */
  function caption(spec) {
    if (spec.name === "bars") {
      const v = spec.values || {};
      return el("figcaption.luma-demo-caption", {
        text: `${pick(W.sample, lang)}: ${DOMAIN_KEYS.map((d) => `${pick(DOMAIN_NAMES[d], lang)} ${v[d]}`).join(" · ")}`,
      });
    }
    if (spec.name === "report") {
      const c = estimateComposites(SAMPLE_LEVELS);
      return el("figcaption.luma-demo-caption", {
        text: `${pick(W.sample, lang)}: ${DOMAIN_KEYS.map((d) => `${pick(DOMAIN_NAMES[d], lang)} ${SAMPLE_LEVELS[d].toFixed(1)}`).join(" · ")} · Overall ${c.overall.toFixed(1)} (${pick(W.estimate, lang)})`,
      });
    }
    return null;
  }

  function render(moveFocus) {
    const step = demo.steps[i];
    const total = demo.steps.length;
    root.dataset.step = step.id;
    root.dataset.mood = step.mood;
    root.lang = lang;
    title.textContent = pick(demo.title, lang);
    closeBtn.textContent = pick(W.close, lang);
    dots.setAttribute("aria-label", pick(W.steps, lang));
    put(
      dots,
      ...demo.steps.map((s, k) =>
        el(
          "li",
          {},
          el("button.luma-demo-dot", {
            type: "button",
            "aria-label": `${fill(pick(W.stepOf, lang), { n: k + 1, t: total })}: ${pick(s.title, lang)}`,
            "aria-current": k === i ? "step" : null,
            "data-done": k < i ? "" : null,
            on: { click: () => go(k) },
          }),
        ),
      ),
    );
    live.textContent = fill(pick(W.stepOf, lang), { n: i + 1, t: total });
    const spec = step.widget?.kind === "report" ? reportSpec(choice[step.id]) : step.art;
    art.innerHTML = demoArt(spec, lang);
    const fig = art.parentElement;
    fig.querySelector(".luma-demo-caption")?.remove();
    const cap = caption(spec);
    if (cap) fig.append(cap);
    stepTitle.textContent = pick(step.title, lang);
    say.textContent = pick(step.say, lang);
    if (step.widget) drawWidget(step);
    else put(widget);
    put(links, ...(step.links || []).map((l) => linkTo(l.route, pick(l.label, lang))));
    backBtn.textContent = pick(W.back, lang);
    backBtn.disabled = i === 0;
    nextBtn.textContent = pick(i < total - 1 ? W.next : W.done, lang);
    const voiced = capabilities().speak && canSpeak(lang);
    readBtn.textContent = pick(W.read, lang);
    readBtn.disabled = !voiced;
    readBtn.title = voiced ? "" : pick(W.noVoice, lang);
    // Luma shows what this step does: explains, points at the thing to tap, or encourages.
    avatar?.set(step.mood);
    if (step.mood === "pointing") lookAt(widget);
    if (moveFocus) stepTitle.focus({ preventScroll: false });
    if (ctx.autoRead && voiced) readStep();
  }

  render(Boolean(ctx.focus));
  return {
    get step() {
      return demo.steps[i].id;
    },
    root,
    setLang(l) {
      stopReading();
      lang = l === "es" ? "es" : "en";
      render(false);
    },
    speakText: () => pick(demo.steps[i].say, lang),
    stop() {
      stopReading();
    },
  };
}

/**
 * The families page host: the player in `host` with its own small Luma and an English / Español switch.
 * Returns the player, or null. opts: { lang, opener (focus returns here on close), motion }.
 */
export function mountDemo(host, id, { lang = "en", opener = null, motion = "auto" } = {}) {
  const face = el("div.luma-demo-avatar", { "aria-hidden": "true" });
  const avatar = mountAvatar(face, { size: 64, title: "", motion });
  face.querySelector("svg")?.setAttribute("aria-hidden", "true");
  let current = lang === "es" ? "es" : "en";
  const switcher = el("div.luma-demo-lang", {
    role: "group",
    "aria-label": `${W.lang.en} · ${W.lang.es}`,
  });
  const langBtn = (l, text) =>
    el(
      "button.luma-btn.luma-demo-lang-btn",
      {
        type: "button",
        lang: l,
        "data-lang": l,
        "aria-pressed": String(current === l),
        on: {
          click: () => {
            current = l;
            for (const b of switcher.querySelectorAll("button"))
              b.setAttribute("aria-pressed", String(b.dataset.lang === l));
            player?.setLang(l);
            note.hidden = l !== "es";
          },
        },
      },
      text,
    );
  switcher.append(langBtn("en", LANGUAGES.en.native), langBtn("es", LANGUAGES.es.native));
  const note = el("p.luma-demo-draft", { lang: "es", text: W.draft.es, hidden: current !== "es" });
  host.hidden = false;
  const player = playDemo(id, {
    lang: current,
    stage: host,
    avatar,
    prefs: { motion },
    header: [face, switcher],
    onExit: () => {
      player?.stop();
      avatar.destroy();
      put(host);
      host.hidden = true;
      opener?.focus();
    },
  });
  if (!player) {
    avatar.destroy();
    return null;
  }
  player.root.append(note);
  player.root.querySelector(".luma-demo-step-title")?.focus();
  return player;
}
