// Luma's panel: one guide with several capabilities (answers, Show Me, Canvas, English, School, Together).
// Loaded on demand by luma.js when a family opens Luma. Non-modal: the page stays usable so Luma can point at it.
//
// Answer order for anything typed or spoken: private details are removed -> sensitive topics go to a person ->
// a reviewed answer (knowledge.js) -> the AI helper (/api/language-guide, page "luma"), only when online and only
// for questions Luma has no reviewed answer for -> an honest "I'm not sure". Actions always come from reviewed
// intents, never from model text.
import {
  clearSpotlight,
  go,
  presentTargets,
  spotlight,
  spotlightActive,
  validateAction,
} from "./actions.js";
import { mountAvatar } from "./avatar.js";
import { LESSON_IDS, lessonById, playLesson } from "./canvas.js";
import {
  LANGUAGES,
  normLang,
  PREF_DEFAULTS,
  PREFS_KEY,
  pick,
  redact,
  sanitizePrefs,
} from "./contract.js";
import {
  guardReply,
  INTENT_IDS,
  intent,
  match,
  SOURCES,
  STARTS,
  UNKNOWN,
} from "./knowledge.js";
import { openSchool } from "./school.js";
import { playScenario, SCENARIO_IDS, scenarioById, scenarioMenu } from "./studio.js";
import { openTogether } from "./together.js";
import { biNode, el, put, S, spoken, t } from "./ui.js";
import { loadPrefs, ROUTE_LABELS, savePrefs, settingsView, siteLang, TARGET_LABELS } from "./settings.js";
import { canSpeak, capabilities, listen, speak, stopSpeaking } from "./voice.js";

const BANKS = { lessons: LESSON_IDS, scenarios: SCENARIO_IDS, intents: INTENT_IDS };

/** Labels for routes Luma offers (every key is in ROUTE_ALLOW; tests check). */
let panel = null;

/** Open (or focus) the panel. opts: { start: intent id, ask: question text, full: bool, opener: element } */
// First sentence, without a regex lookbehind (Safari before iOS 16.4 cannot parse one, which would stop this module).
const firstSentence = (text) => text.match(/^[\s\S]*?[.!?](?=\s|$)/)?.[0] || text;

/** Hide the panel for now (a single-page app left its family view): audio, mic and lessons stop; not "closed". */
export function hideLuma() {
  panel?.hide();
}

export function openLuma(opts = {}) {
  if (!panel) panel = createPanel(opts);
  panel.show(opts);
  return panel;
}

function createPanel({ full = false, host = null } = {}) {
  const prefs = loadPrefs();
  const state = {
    lang: normLang(prefs.lang || siteLang()),
    last: null,
    history: [],
    module: null,
    opener: null,
    mic: null,
    micOk: false,
  };
  const L = () => (prefs.mode === "english" ? "en" : state.lang);

  /* ---------- skeleton ---------- */
  const avatarHost = el("div.luma-panel-avatar");
  const caption = el("p.luma-caption", { "aria-live": "polite", id: "luma-caption" });
  const status = el("p.luma-status", { role: "status" });
  const log = el("div.luma-log", { role: "log", "aria-label": "Conversation", tabindex: "0" });
  const stage = el("div.luma-stage", { hidden: true });
  const chips = el("div.luma-chips", { role: "group" });
  const input = el("input.luma-input", {
    type: "text",
    autocomplete: "off",
    maxlength: "400",
    id: "luma-q",
  });
  const sendBtn = el("button.luma-btn.luma-primary", { type: "submit" });
  const micBtn = el("button.luma-btn.luma-mic", { type: "button", "aria-pressed": "false" });
  const form = el(
    "form.luma-composer",
    { role: "search" },
    el("label.luma-sr", { for: "luma-q" }),
    input,
    micBtn,
    sendBtn,
  );
  const settings = el("div.luma-settings", { hidden: true });
  const headBtns = el("div.luma-head-btns");
  const title = el("h2.luma-title", { id: "luma-title" });
  const root = el(
    "section.luma-panel",
    {
      role: "dialog",
      "aria-modal": "false",
      "aria-labelledby": "luma-title",
      hidden: true,
      "data-luma-panel": "",
    },
    el("header.luma-head", {}, avatarHost, el("div.luma-head-text", {}, title, caption), headBtns),
    status,
    settings,
    el("div.luma-body", {}, log, stage),
    chips,
    form,
    el("p.luma-foot"),
  );
  if (full) root.classList.add("is-full", "is-page");
  (host || document.body).append(root);
  const avatar = mountAvatar(avatarHost, {
    size: full ? 132 : 76,
    title: "Luma",
    motion: prefs.motion,
  });

  /* ---------- speaking ---------- */
  async function say(bi, mood = "speaking") {
    const text = typeof bi === "string" ? { en: bi } : bi;
    caption.textContent = spoken(text, state.lang, prefs.mode);
    caption.lang = prefs.mode === "english" ? "en" : state.lang;
    state.lastSaid = text;
    avatar.set(mood);
    if (!prefs.voice || !capabilities().speak) return settle(mood);
    const lang = prefs.mode === "english" || !canSpeak(state.lang) ? "en" : state.lang;
    const words = lang === "en" ? text.en : spoken(text, lang, prefs.mode);
    avatar.set(mood === "encouraging" || mood === "celebrating" ? mood : "speaking");
    await speak(words, { lang, rate: prefs.rate, onWord: () => avatar.word() });
    settle(mood);
  }
  function settle(mood) {
    setTimeout(
      () => {
        if (avatar.state === mood || avatar.state === "speaking")
          avatar.set(navigator.onLine ? "idle" : "offline");
      },
      mood === "celebrating" ? 1400 : 600,
    );
  }
  const speakEn = (text) =>
    capabilities().speak
      ? speak(text, { lang: "en", rate: prefs.rate, onWord: () => avatar.word() })
      : Promise.resolve(false);

  /* ---------- the log (this visit only; never stored) ---------- */
  function addTurn(who, node, meta) {
    const item = el(`div.luma-turn.is-${who}`, {}, node);
    if (meta) item.append(meta);
    log.append(item);
    // .luma-body is what scrolls: bring the start of the newest turn into view, so a long reply (or the crisis
    // lines) is read from its first line.
    const body = log.parentElement;
    if (body) body.scrollTop += item.getBoundingClientRect().top - body.getBoundingClientRect().top - 8;
    return item;
  }
  const youSaid = (text) => addTurn("you", el("p", { text }));

  function sourceList(keys = []) {
    const items = keys.map((k) => SOURCES[k]).filter(Boolean);
    if (!items.length) return null;
    return el(
      "details.luma-sources",
      {},
      el("summary", { text: t("sources", state.lang) }),
      el(
        "ul",
        {},
        ...items.map((s) =>
          el(
            "li",
            {},
            el(
              "a",
              {
                href: s.url,
                ...(s.kind === "public" ? { target: "_blank", rel: "noopener" } : {}),
              },
              s.title,
            ),
          ),
        ),
      ),
    );
  }

  /* ---------- actions as buttons ---------- */
  function actionLabel(a) {
    const l = L();
    if (a.type === "go") return pick(ROUTE_LABELS[a.route], l) || a.route;
    if (a.type === "show") return `${t("showMe", state.lang)}: ${pick(TARGET_LABELS[a.target], l)}`;
    if (a.type === "canvas")
      return `${l === "es" ? "Lección visual" : "Visual lesson"}: ${pick(lessonById(a.lesson)?.title, l)}`;
    if (a.type === "studio")
      return `${l === "es" ? "Practicar" : "Practice"}: ${pick(scenarioById(a.scenario)?.place, l)}`;
    if (a.type === "together")
      return l === "es" ? "Una actividad para hoy" : "An activity for today";
    if (a.type === "school") return l === "es" ? "Escribir a la escuela" : "Write to the school";
    if (a.type === "ask") return pick(intent(a.intent)?.label, l);
    return "";
  }
  function usable(a) {
    const v = validateAction(a, BANKS);
    if (!v) return null;
    if (v.type === "show" && !presentTargets().includes(v.target)) return null;
    if (v.type === "go" && v.route === location.pathname) return null;
    return v;
  }
  function setChips(actions = []) {
    put(chips, 
      ...actions
        .map(usable)
        .filter(Boolean)
        .slice(0, 5)
        .map((a) =>
          el(
            "button.luma-chip-btn",
            { type: "button", on: { click: () => run(a) } },
            actionLabel(a),
          ),
        ),
    );
  }

  function run(a) {
    const v = usable(a);
    if (!v) return;
    if (v.type === "go") return leaveTo(v.route);
    if (v.type === "show") {
      avatar.set("pointing");
      const label = pick(TARGET_LABELS[v.target], L());
      say(TARGET_LABELS[v.target], "pointing");
      if (window.matchMedia("(max-width: 640px)").matches) minimize(true);
      spotlight(v.target, {
        label,
        reduced: prefs.motion !== "auto" || matchMedia("(prefers-reduced-motion: reduce)").matches,
        onPlace: (x, y) => avatar.look(x, y),
        returnFocus: root.classList.contains("is-min") ? null : document.activeElement,
      });
      return;
    }
    if (v.type === "ask") return answerIntent(intent(v.intent));
    openModule(v);
  }

  function leaveTo(route) {
    if (state.module?.busy) {
      put(chips, 
        el("p.luma-confirm", { text: t("leaveConfirm", state.lang) }),
        el(
          "button.luma-btn.luma-primary",
          {
            type: "button",
            on: {
              click: () => {
                sessionStorage.setItem("luma:open", "1");
                go(route);
              },
            },
          },
          t("go", state.lang),
        ),
        el(
          "button.luma-btn",
          { type: "button", on: { click: () => setChips(state.last?.actions) } },
          t("stay", state.lang),
        ),
      );
      return;
    }
    sessionStorage.setItem("luma:open", "1");
    go(route);
  }

  /* ---------- modules on the stage ---------- */
  const STAGE_TYPES = new Set(["canvas", "studio", "together", "school"]);
  function ctx() {
    return {
      lang: state.lang,
      mode: prefs.mode,
      stage,
      prefs,
      avatar,
      say,
      speakEn,
      micOk: () => capabilities().listen && state.micOk,
      go: leaveTo,
      onDone: (id) => {
        prefs.done = [...prefs.done.filter((d) => d !== id), id];
        savePrefs(prefs);
      },
      onExit: closeModule,
      onOpen: (id) => openModule({ type: "studio", scenario: id }),
    };
  }
  function openModule(a) {
    clearSpotlight();
    state.module?.stop?.();
    stage.hidden = false;
    log.hidden = true;
    root.classList.add("has-stage");
    put(chips);
    sessionStorage.setItem("luma:view", JSON.stringify(a));
    if (a.type === "canvas") state.module = playLesson(a.lesson, ctx());
    else if (a.type === "studio")
      state.module = a.scenario ? playScenario(a.scenario, ctx()) : (scenarioMenu(ctx()), null);
    else if (a.type === "together") state.module = (openTogether(ctx()), null);
    else if (a.type === "school") state.module = (openSchool(ctx()), null);
  }
  function closeModule() {
    state.module?.stop?.();
    state.module = null;
    sessionStorage.removeItem("luma:view");
    stage.hidden = true;
    put(stage);
    log.hidden = false;
    root.classList.remove("has-stage");
    showStarts();
    input.focus();
  }

  /* ---------- answering ---------- */
  function answerIntent(it, { simpler = false } = {}) {
    if (!it) return;
    if (it.id === "learn-english") {
      addTurn(
        "luma",
        biNode(it.answer, state.lang, prefs.mode),
        el("span.luma-tag", { text: t("reviewed", state.lang) }),
      );
      say(it.answer, "explaining");
      return openModule({ type: "studio" });
    }
    const text = simpler
      ? {
          en: firstSentence(it.answer.en),
          es: firstSentence(it.answer.es || ""),
        }
      : it.answer;
    state.last = {
      intent: it,
      actions: [
        ...(it.actions || []),
        ...(it.follow || []).map((id) => ({ type: "ask", intent: id })),
      ],
    };
    addTurn(
      "luma",
      biNode(text, state.lang, prefs.mode),
      el(
        "div.luma-meta",
        {},
        el("span.luma-tag", { text: t("reviewed", state.lang) }),
        sourceList(it.sources),
      ),
    );
    setChips(state.last.actions);
    say(text, it.actions?.some((a) => a.type === "show") ? "explaining" : "speaking");
  }

  async function ask(raw) {
    const question = String(raw || "")
      .trim()
      .slice(0, 400);
    if (!question) return;
    youSaid(question);
    input.value = "";
    // Screen first: a crisis or private question must never be swallowed by a shortcut below.
    const { text, removed } = redact(question);
    if (removed.length) addTurn("luma", el("p.luma-muted", { text: t("removed", state.lang) }));
    const guarded = guardReply(text);
    if (guarded) {
      addTurn(
        "luma",
        biNode(guarded, state.lang, prefs.mode),
        el("span.luma-tag", { text: t("reviewed", state.lang) }),
      );
      setChips(
        guarded.kind === "injection"
          ? STARTS.map((s) => ({ type: "ask", intent: s.id }))
          : guarded.kind === "record"
            ? [{ type: "school" }, { type: "ask", intent: "conference" }]
            : [{ type: "ask", intent: "interpreter" }, { type: "school" }],
      );
      return say(guarded, guarded.kind === "injection" ? "idle" : "uncertain");
    }
    // Shortcuts only when that is the whole message ("repeat", "simpler please", "show me").
    const cmd = question.toLowerCase().replace(/[\s.!?¡¿,]+$/g, "").replace(/^[¡¿\s]+/, "");
    if (/^(repeat|repite|repetir|otra vez)( please| por favor)?$/.test(cmd) && state.lastSaid)
      return say(state.lastSaid);
    if (
      /^(simpler|more simply|más sencillo|mas sencillo|make it easier|más fácil|mas facil)( please| por favor)?$/.test(
        cmd,
      ) &&
      state.last?.intent
    )
      return answerIntent(state.last.intent, { simpler: true });
    if (
      /^(show me|muéstreme|muestreme|enséñeme|enseneme|ensename)( please| por favor)?$/.test(cmd) &&
      state.last?.actions?.length
    ) {
      const first = state.last.actions.map(usable).find((a) => a && a.type !== "ask");
      if (first) return run(first);
    }
    const known = match(text);
    if (known) return answerIntent(known);
    if (!navigator.onLine) return dontKnow(t("offline", state.lang));
    avatar.set("thinking");
    status.textContent = state.lang === "es" ? "Luma está pensando…" : "Luma is thinking…";
    try {
      const res = await fetch("/api/language-guide", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          question: text,
          page: "luma",
          lang: state.lang,
          grades: gradePick(),
          history: state.history.slice(-3),
        }),
      });
      const data = await res.json().catch(() => ({}));
      status.textContent = "";
      if (!res.ok || !data.ok || !data.answer) return dontKnow(t("aiDown", state.lang));
      const answer = String(data.answer).slice(0, 1200);
      state.history.push({ q: text, a: answer });
      state.last = { intent: null, actions: STARTS.map((s) => ({ type: "ask", intent: s.id })) };
      addTurn(
        "luma",
        el("p", { text: answer, lang: state.lang }),
        el("span.luma-tag.is-ai", {
          text: data.source === "reviewed" ? t("reviewed", state.lang) : t("aiAnswer", state.lang),
        }),
      );
      setChips(state.last.actions);
      say({ en: answer, es: answer }, "speaking");
    } catch {
      status.textContent = "";
      dontKnow(t("aiDown", state.lang));
    }
  }
  function dontKnow(note) {
    if (note) addTurn("luma", el("p.luma-muted", { text: note }));
    addTurn("luma", biNode(UNKNOWN, state.lang, prefs.mode));
    setChips([
      ...STARTS.map((s) => ({ type: "ask", intent: s.id })),
      { type: "go", route: "/search/" },
    ]);
    say(UNKNOWN, "uncertain");
  }
  const gradePick = () =>
    ({ "K-1": "K", "2-3": "2-3", "4-5": "4-5", "6-8": "6-8" })[prefs.grade] || "";

  function showStarts() {
    setChips(STARTS.map((s) => ({ type: "ask", intent: s.id })));
  }

  /* ---------- microphone (push-to-talk) ---------- */
  async function talk() {
    if (state.mic) return state.mic.stop();
    if (!capabilities().listen)
      return addTurn("luma", el("p.luma-muted", { text: t("micNet", state.lang) }));
    if (!state.micOk) {
      put(chips, 
        el("p.luma-confirm", { text: t("micFirst", state.lang) }),
        el(
          "button.luma-btn.luma-primary",
          {
            type: "button",
            on: {
              click: () => {
                state.micOk = true;
                showStarts();
                talk();
              },
            },
          },
          t("yes", state.lang),
        ),
        el(
          "button.luma-btn",
          {
            type: "button",
            on: {
              click: () => {
                showStarts();
                input.focus();
              },
            },
          },
          t("noType", state.lang),
        ),
      );
      chips.querySelector("button")?.focus();
      return;
    }
    stopSpeaking();
    avatar.set("listening");
    micBtn.setAttribute("aria-pressed", "true");
    micBtn.textContent = t("stop", state.lang);
    root.classList.add("is-listening");
    status.textContent = t("listening", state.lang);
    state.mic = listen({
      lang: state.lang,
      onText: (interim, fin) => {
        input.value = `${fin}${interim}`;
      },
    });
    try {
      const heard = await state.mic;
      if (heard) ask(heard);
      else status.textContent = t("micNone", state.lang);
    } catch (err) {
      status.textContent = "";
      const key =
        err.code === "denied"
          ? "micDenied"
          : err.code === "no-speech"
            ? "micNone"
            : err.code === "aborted"
              ? null
              : "micNet";
      if (key) addTurn("luma", el("p.luma-muted", { text: t(key, state.lang) }));
      if (err.code === "denied") state.micOk = false;
      avatar.set("idle");
    } finally {
      state.mic = null;
      root.classList.remove("is-listening");
      micBtn.setAttribute("aria-pressed", "false");
      micBtn.textContent = t("talk", state.lang);
      if (status.textContent === t("listening", state.lang))
        status.textContent = t("micOff", state.lang);
    }
  }

  /* ---------- header buttons + settings ---------- */
  const iconBtn = (key, on, cls = "") =>
    el(`button.luma-icon-btn${cls}`, { type: "button", "data-k": key, on: { click: on } });
  const btnMin = iconBtn("minimize", () => minimize(true), ".is-min");
  const btnFull = iconBtn("expand", () => {
    root.classList.toggle("is-full");
    btnFull.setAttribute("aria-pressed", String(root.classList.contains("is-full")));
  });
  const btnSet = iconBtn("settings", () => {
    settings.hidden = !settings.hidden;
    btnSet.setAttribute("aria-expanded", String(!settings.hidden));
    if (!settings.hidden) settings.querySelector("select,button")?.focus();
  });
  const btnClose = iconBtn("close", () => close());
  if (!root.classList.contains("is-page")) headBtns.append(btnSet, btnFull, btnMin, btnClose);
  else headBtns.append(btnSet);

  function renderSettings() {
    settingsView(settings, {
      lang: state.lang,
      prefs,
      speak: capabilities().speak,
      onLang: (v) => {
        prefs.lang = normLang(v);
        state.lang = prefs.lang;
        savePrefs(prefs);
        refresh();
      },
      onMode: (v) => {
        prefs.mode = v;
        savePrefs(prefs);
        refresh();
      },
      onMotion: (v) => {
        prefs.motion = v;
        avatar.motion(v);
        savePrefs(prefs);
      },
      onVoice: (on) => {
        prefs.voice = on;
        if (!on) stopSpeaking();
        savePrefs(prefs);
      },
      onRate: (d) => {
        prefs.rate = Math.min(1.2, Math.max(0.6, Math.round((prefs.rate + d) * 10) / 10));
        savePrefs(prefs);
        say({ en: "This speed.", es: "Esta velocidad." });
      },
      onForget: forget,
    });
  }
  function forget() {
    try {
      localStorage.removeItem(PREFS_KEY);
      sessionStorage.removeItem("luma:view");
      sessionStorage.removeItem("luma:open");
    } catch {}
    Object.assign(prefs, sanitizePrefs({}), { done: [] });
    state.history = [];
    state.micOk = false;
    put(log);
    closeModule();
    addTurn("luma", el("p", { text: t("cleared", state.lang) }));
    refresh();
  }

  function refresh() {
    const lang = state.lang;
    root.lang = lang;
    root.dir = LANGUAGES[lang]?.dir || "ltr";
    title.textContent = t("title", lang);
    input.placeholder = t("type", lang);
    input.lang = lang;
    form.querySelector("label").textContent = t("typeLabel", lang);
    sendBtn.textContent = t("send", lang);
    micBtn.textContent = state.mic ? t("stop", lang) : t("talk", lang);
    micBtn.hidden = !capabilities().listen;
    for (const [b, key] of [
      [btnMin, "minimize"],
      [btnFull, "expand"],
      [btnSet, "settings"],
      [btnClose, "close"],
    ]) {
      b.setAttribute("aria-label", t(key, lang));
      b.title = t(key, lang);
    }
    btnSet.setAttribute("aria-expanded", String(!settings.hidden));
    put(
      root.querySelector(".luma-foot"),
        el("strong.luma-crisis", { text: t("crisis", lang) }),
        el("span", { text: ` ${t("aiNote", lang)}` }),
        lang !== "en" && LANGUAGES[lang]?.review === "draft"
          ? el("span", { text: ` ${t("draft", lang)}` })
          : null,
      );
    renderSettings();
    if (!state.module && !log.children.length) welcome();
    else if (!state.module)
      setChips(state.last?.actions || STARTS.map((s) => ({ type: "ask", intent: s.id })));
  }

  function welcome() {
    put(log);
    addTurn("luma", biNode(S.welcome, state.lang, prefs.mode));
    showStarts();
    caption.textContent = spoken(S.welcome, state.lang, prefs.mode);
    avatar.set("greeting");
    setTimeout(() => avatar.state === "greeting" && avatar.set("idle"), 2200);
    if (!navigator.onLine) addTurn("luma", el("p.luma-muted", { text: t("offline", state.lang) }));
  }

  /* ---------- open / minimize / close ---------- */
  function minimize(on) {
    root.classList.toggle("is-min", on);
    clearSpotlight();
    if (on) {
      stopSpeaking();
      state.mic?.stop();
      state.module?.stop?.();
      document.dispatchEvent(new CustomEvent("luma:minimized"));
    }
  }
  function close() {
    stopSpeaking();
    state.mic?.stop();
    state.module?.stop?.();
    clearSpotlight();
    root.hidden = true;
    sessionStorage.removeItem("luma:open");
    prefs.dismissed = true;
    savePrefs(prefs);
    document.dispatchEvent(new CustomEvent("luma:closed"));
    state.opener?.focus?.();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    ask(input.value);
  });
  micBtn.addEventListener("click", talk);
  root.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && spotlightActive()) return clearSpotlight();
    if (e.key === "Escape" && !root.classList.contains("is-page")) {
      if (!settings.hidden) {
        settings.hidden = true;
        return btnSet.focus();
      }
      close();
    }
  });
  addEventListener("online", () => {
    avatar.set("idle");
    status.textContent = "";
  });
  addEventListener("offline", () => {
    avatar.set("offline");
    status.textContent = t("offline", state.lang);
  });
  document.addEventListener("lp:lang", (e) => {
    if (prefs.lang) return; // the family chose a Luma language; keep it
    state.lang = normLang(e.detail?.lang);
    refresh();
  });
  addEventListener("pagehide", () => {
    stopSpeaking();
    state.mic?.stop();
    state.module?.stop?.();
  });

  refresh();

  return {
    root,
    show({ start, ask: q, opener, resumed } = {}) {
      root.hidden = false;
      minimize(false);
      if (opener) state.opener = opener;
      if (prefs.dismissed) {
        prefs.dismissed = false;
        savePrefs(prefs);
      }
      // Resume a lesson, role-play or coach the family had open before a page change (this tab only).
      let view = null;
      try {
        view = JSON.parse(sessionStorage.getItem("luma:view") || "null");
      } catch {}
      if (start === "together" || start === "school") openModule({ type: start });
      else if (start && INTENT_IDS.has(start)) answerIntent(intent(start));
      else if (q) ask(q);
      else if (view && STAGE_TYPES.has(view.type) && validateAction(view, BANKS) && !state.module)
        openModule(validateAction(view, BANKS));
      // Reopened after a "Go there": the page's own content keeps focus; the family can Tab or click into Luma.
      if (!resumed) (stage.hidden ? input : stage.querySelector("button") || input).focus();
    },
    ask,
    close,
    hide() {
      stopSpeaking();
      state.mic?.stop();
      state.module?.stop?.();
      clearSpotlight();
      root.hidden = true;
    },
    avatar,
  };
}
