import { familyAnswerVisual } from "./family-visuals.js";
import { PRACTICE_REVIEW_KEY } from "./entry.js";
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
import { openAgentStudio } from "./agent.js";
import { LESSON_IDS, playLesson } from "./canvas.js";
import { playDemo } from "./demo-player.js";
import { DEMO_IDS } from "./demos.js";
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
  STARTS,
  UNKNOWN,
} from "./knowledge.js";
import { celebrate, mountSuggest, printConversation, thinkingTurn, toast, turnTools } from "./chat.js";
import { practiceAnswer, practiceFor } from "./find.js";
import { openHub } from "./hub.js";
import { iconSvg } from "./icons.js";
import { newBadges, toggleSaved } from "./journey.js";
import { makeTalk } from "./mic.js";
import { openLetter } from "./letterview.js";
import { openMeeting } from "./meeting.js";
import { acceptDrops } from "./upload.js";
import { openPhrasebook } from "./phrasebook.js";
import { openReadAlong } from "./readalong.js";
import { openReport } from "./report.js";
import { openHomework } from "./homework.js";
import { openTalk } from "./talk.js";
import { openWeek } from "./week.js";
import { openSchool } from "./school.js";
import { playScenario, SCENARIO_IDS, scenarioMenu } from "./studio.js";
import { openActivity, openTogether } from "./together.js";
import { answerTag, biNode, el, put, S, spoken, t } from "./ui.js";
import {
  actionLabel,
  loadPrefs,
  savePrefs,
  settingsView,
  siteLang,
  sourceList,
  TARGET_LABELS,
} from "./settings.js";
import { canSpeak, capabilities, speak, stopSpeaking } from "./voice.js";

const BANKS = { lessons: LESSON_IDS, scenarios: SCENARIO_IDS, intents: INTENT_IDS, demos: DEMO_IDS };
const ico = (name) => el("span.luma-ico", { svg: iconSvg(name), "aria-hidden": "true" });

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
    pendingAnswer: null,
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
  const sendBtn = el("button.luma-btn.luma-primary.luma-send", { type: "submit" }, ico("send"), el("span"));
  const micBtn = el("button.luma-btn.luma-mic", { type: "button", "aria-pressed": "false" }, ico("mic"), el("span"));
  const suggestBox = el("div.luma-suggest", { role: "group" });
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
    suggestBox,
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
  const motionOn = () => prefs.motion === "auto" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const shown = (x) =>
    prefs.mode === "both" && state.lang !== "en" && x[state.lang] && x[state.lang] !== x.en
      ? `${x[state.lang]}\n\n${x.en}`
      : spoken(x, state.lang, prefs.mode);
  const tools = (x) =>
    turnTools({
      lang: state.lang,
      text: () => shown(x),
      listen: capabilities().speak
        ? () => {
            const lang = prefs.mode === "english" || !canSpeak(state.lang) ? "en" : state.lang;
            avatar.set("speaking");
            speak(lang === "en" ? x.en : spoken(x, lang, prefs.mode), { lang, rate: prefs.rate, onWord: () => avatar.word() }).then(() => settle("speaking"));
          }
        : null,
    });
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

  /* ---------- actions as buttons ---------- */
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
            actionLabel(a, L(), state.lang),
          ),
        ),
    );
    if (state.parked)
      chips.prepend(
        el("button.luma-chip-btn.is-resume", { type: "button", on: { click: resumeStage } }, t("resume", state.lang)),
      );
  }

  function run(a) {
    cancelPendingAnswer();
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
  const STAGE_TYPES = new Set([
    "canvas",
    "studio",
    "together",
    "school",
    "letter",
    "meeting",
    "phrasebook",
    "read",
    "report",
    "week",
    "homework",
    "talk",
    "demo",
    "agent",
  ]);
  function ctx() {
    return {
      lang: state.lang,
      mode: prefs.mode,
      stage,
      prefs,
      save: () => savePrefs(prefs),
      avatar,
      say,
      speakEn,
      micOk: () => capabilities().listen && state.micOk,
      go: leaveTo,
      onDone: (id) => {
        const fresh = newBadges(prefs.done, id);
        prefs.done = [...prefs.done.filter((d) => d !== id), id];
        savePrefs(prefs);
        if (fresh[0]) {
          toast(root, `${state.lang === "es" ? "Nueva insignia" : "New badge"}: ${pick(fresh[0].title, L())}`, "trophy");
          celebrate(root, motionOn());
        }
      },
      canSpeakEn: capabilities().speak,
      onExit: closeModule,
      onOpen: (id) => openModule({ type: "studio", scenario: id }, state.hubFrom),
      open: (a) => openModule(a, state.hubFrom),
    };
  }
  /** Show the conversation over an open lesson or tool; "Back to my activity" returns to it as it was. */
  function parkStage() {
    if (stage.hidden) return;
    stage.hidden = true;
    log.hidden = false;
    root.classList.remove("has-stage");
    state.parked = true;
  }
  function resumeStage() {
    cancelPendingAnswer();
    state.parked = false;
    stage.hidden = false;
    log.hidden = true;
    root.classList.add("has-stage");
    put(chips);
  }
  function openModule(a, from = null) {
    cancelPendingAnswer();
    state.hubFrom = from;
    state.parked = false;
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
    else if (a.type === "together")
      state.module = (a.activity ? openActivity(ctx(), a.activity) : openTogether(ctx()), null);
    else if (a.type === "school") state.module = (openSchool(ctx()), null);
    else if (a.type === "phrasebook") state.module = openPhrasebook(ctx());
    else if (a.type === "letter") state.module = openLetter(ctx());
    else if (a.type === "meeting") state.module = openMeeting(ctx());
    else if (a.type === "read") state.module = openReadAlong(ctx(), { story: a.story });
    else if (a.type === "report") state.module = openReport(ctx());
    else if (a.type === "week") state.module = openWeek(ctx());
    else if (a.type === "homework") state.module = openHomework(ctx());
    else if (a.type === "talk") state.module = openTalk(ctx());
    else if (a.type === "demo") state.module = playDemo(a.demo, { ...ctx(), autoRead: Boolean(prefs.voice), focus: !state.quietOpen });
    else if (a.type === "agent") state.module = openAgentStudio(ctx(), { tab: a.tab });
  }
  function closeModule() {
    state.module?.stop?.();
    state.module = null;
    state.parked = false;
    sessionStorage.removeItem("luma:view");
    const back = state.hubFrom;
    state.hubFrom = null;
    if (back) return openHubView({ ...back, quiet: true });
    stage.hidden = true;
    put(stage);
    log.hidden = false;
    root.classList.remove("has-stage");
    showStarts();
    input.focus();
  }

  acceptDrops(root, (file) => (openModule({ type: "letter" }), state.module?.load?.(file)));
  /** Explore Luma: everything at a glance, the library and progress (hub.js). */
  function openHubView(view = {}) {
    openModule({ type: "hub" });
    state.module = null;
    sessionStorage.removeItem("luma:view");
    suggestBox.hidden = true;
    openHub(
      {
        ...ctx(),
        canSpeakEn: capabilities().speak,
        open: (a, from) => {
          if (a.type !== "ask") return openModule(a, from);
          closeModule();
          answerIntent(intent(a.intent));
        },
        toggleSave: (id) => {
          prefs.saved = toggleSaved(prefs.saved, id);
          savePrefs(prefs);
        },
      },
      view,
    );
  }

  /* ---------- answering ---------- */
  function answerIntent(it, { simpler = false } = {}) {
    if (!it) return;
    cancelPendingAnswer();
    if (it.id === "learn-english") {
      addTurn(
        "luma",
        biNode(it.answer, state.lang, prefs.mode),
        el("span.luma-tag", { text: answerTag(it.answer, state.lang) }),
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
      familyAnswerVisual(it.id, text, state.lang, prefs.mode),
      el(
        "div.luma-meta",
        {},
        el("span.luma-tag", { text: answerTag(text, state.lang) }),
        sourceList(it.sources, state.lang),
        tools(text),
      ),
    );
    setChips(state.last.actions);
    say(text, it.actions?.some((a) => a.type === "show") ? "explaining" : "speaking");
  }

  function answerPractice(row) {
    const text = practiceAnswer(row);
    state.last = {
      intent: null,
      actions: [
        { type: "go", route: row.route },
        { type: "ask", intent: "five-minutes" },
      ],
    };
    addTurn(
      "luma",
      biNode(text, state.lang, prefs.mode),
      el("div.luma-meta", {}, el("span.luma-tag", { text: answerTag(text, state.lang) }), tools(text)),
    );
    setChips(state.last.actions);
    say(text, "speaking");
  }

  function cancelPendingAnswer() {
    const pending = state.pendingAnswer;
    if (!pending) return;
    state.pendingAnswer = null;
    clearTimeout(pending.timer);
    pending.controller.abort();
    pending.dots.remove();
    if (avatar.state === "thinking") avatar.set(navigator.onLine ? "idle" : "offline");
  }

  async function ask(raw) {
    const question = String(raw || "")
      .trim()
      .slice(0, 400);
    if (!question) return;
    cancelPendingAnswer();
    parkStage();
    youSaid(question);
    input.value = "";
    suggestBox.hidden = true;
    // Screen first: a crisis or private question must never be swallowed by a shortcut below.
    const { text, removed } = redact(question);
    if (removed.length) addTurn("luma", el("p.luma-muted", { text: t("removed", state.lang) }));
    const guarded = guardReply(text);
    if (guarded) {
      addTurn(
        "luma",
        biNode(guarded, state.lang, prefs.mode),
        el("span.luma-tag", { text: answerTag(guarded, state.lang) }),
      );
      setChips(
        guarded.kind === "injection"
          ? STARTS.map((s) => ({ type: "ask", intent: s.id }))
          : guarded.kind === "record"
            ? [{ type: "report" }, { type: "school" }, { type: "ask", intent: "conference" }]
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
    // A grade and a skill name one practice page; that beats the general reading or site-tour topic.
    const practice = practiceFor(text, prefs.grade, known?.id);
    if (practice) return answerPractice(practice);
    if (known) return answerIntent(known);
    if (!navigator.onLine) return dontKnow(t("offline", state.lang));
    avatar.set("thinking");
    const dots = log.appendChild(thinkingTurn(state.lang));
    const controller = new AbortController();
    const pending = {
      controller,
      dots,
      timer: setTimeout(() => controller.abort(), 15000),
    };
    state.pendingAnswer = pending;
    try {
      const res = await fetch("/api/language-guide", {
        method: "POST",
        signal: controller.signal,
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
      if (state.pendingAnswer !== pending || root.hidden) return;
      if (!res.ok || !data.ok || !data.answer) return dontKnow(t("aiDown", state.lang));
      const answer = String(data.answer).slice(0, 1200);
      state.history.push({ q: text, a: answer });
      state.last = { intent: null, actions: STARTS.map((s) => ({ type: "ask", intent: s.id })) };
      addTurn(
        "luma",
        el("p.luma-bi-answer", { text: answer, lang: state.lang }),
        el(
          "div.luma-meta",
          {},
          el("span.luma-tag.is-ai", {
            // "reviewed" is the server's word for one of Luma's own safety replies (never a model).
            text: data.source === "reviewed" ? answerTag(null, state.lang) : t("aiAnswer", state.lang),
          }),
          tools({ en: answer, es: answer }),
        ),
      );
      setChips(state.last.actions);
      say({ en: answer, es: answer }, "speaking");
    } catch {
      if (state.pendingAnswer !== pending || root.hidden) return;
      dontKnow(t("aiDown", state.lang));
    } finally {
      clearTimeout(pending.timer);
      dots.remove();
      if (state.pendingAnswer === pending) state.pendingAnswer = null;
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
    chips.prepend(
      el(
        "button.luma-chip-btn.is-studio",
        { type: "button", on: { click: () => openModule({ type: "agent" }) } },
        ico("star"),
        state.lang === "es" ? "Estudio de Inglés" : "English Studio",
      ),
    );
    chips.append(
      el("button.luma-chip-btn.is-hub", { type: "button", on: { click: () => openHubView() } }, ico("explore"), t("explore", state.lang)),
    );
  }

  /* ---------- microphone (push-to-talk, mic.js) ---------- */
  const talk = makeTalk({
    state,
    chips,
    input,
    micBtn,
    root,
    status,
    avatar,
    ask: (q) => ask(q),
    showStarts,
    note: (key) => addTurn("luma", el("p.luma-muted", { text: t(key, state.lang) })),
  });

  /* ---------- header buttons + settings ---------- */
  const iconBtn = (key, on, cls = "") =>
    el(`button.luma-icon-btn${cls}`, { type: "button", "data-k": key, on: { click: on } }, ico(key));
  const btnHub = iconBtn("explore", () => openHubView());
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
  if (!root.classList.contains("is-page")) headBtns.append(btnHub, btnSet, btnFull, btnMin, btnClose);
  else headBtns.append(btnHub, btnSet);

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
      onPrint: printConversation,
    });
  }
  function forget() {
    try {
      localStorage.removeItem(PREFS_KEY);
      localStorage.removeItem(PRACTICE_REVIEW_KEY);
      sessionStorage.removeItem("luma:view");
      sessionStorage.removeItem("luma:open");
    } catch {}
    Object.assign(prefs, sanitizePrefs({}), { done: [] });
    state.history = [];
    state.micOk = false;
    state.hubFrom = null;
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
    sendBtn.lastChild.textContent = t("send", lang);
    micBtn.lastChild.textContent = state.mic ? t("stop", lang) : t("talk", lang);
    micBtn.hidden = !capabilities().listen;
    for (const [b, key] of [
      [btnHub, "explore"],
      [btnMin, "minimize"],
      [btnFull, "expand"],
      [btnSet, "settings"],
      [btnClose, "close"],
    ]) {
      b.setAttribute("aria-label", t(key, lang));
      b.title = t(key, lang);
    }
    btnSet.setAttribute("aria-expanded", String(!settings.hidden));
    const draft = lang !== "en" && LANGUAGES[lang]?.review === "draft" ? t("draft", lang) : "";
    put(
      root.querySelector(".luma-foot"),
      el("span.luma-foot-ai", { text: t("aiNotice", lang) }),
      draft ? el("span.luma-foot-draft", { text: draft }) : null,
    );
    // Printouts leave the footer behind, so the stage and the conversation carry the draft line too.
    for (const area of [stage, log]) {
      if (draft) area.setAttribute("data-es-draft", draft);
      else area.removeAttribute("data-es-draft");
    }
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
      cancelPendingAnswer();
      stopSpeaking();
      state.mic?.stop();
      state.module?.stop?.();
      document.dispatchEvent(new CustomEvent("luma:minimized"));
    }
  }
  function close() {
    cancelPendingAnswer();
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

  mountSuggest(suggestBox, input, {
    lang: L,
    onPick: (it) => {
      youSaid(pick(it.label, L()));
      answerIntent(it);
    },
  });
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
    cancelPendingAnswer();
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
      if (start === "hub") openHubView();
      else if (start === "together" || start === "school") openModule({ type: start });
      else if (start && INTENT_IDS.has(start)) answerIntent(intent(start));
      else if (q) ask(q);
      else if (view && STAGE_TYPES.has(view.type) && validateAction(view, BANKS) && !state.module) {
        state.quietOpen = Boolean(resumed); // a resumed view does not take focus from the page
        openModule(validateAction(view, BANKS));
        state.quietOpen = false;
      }
      // Reopened after a "Go there": the page's own content keeps focus; the family can Tab or click into Luma.
      if (!resumed) (stage.hidden ? input : stage.querySelector("button") || input).focus();
    },
    ask,
    close,
    /** Tuck the panel down to its launcher (the families page does this on phones when a guide opens there). */
    minimize: () => minimize(true),
    hide() {
      cancelPendingAnswer();
      stopSpeaking();
      state.mic?.stop();
      state.module?.stop?.();
      clearSpotlight();
      root.hidden = true;
    },
    avatar,
  };
}
