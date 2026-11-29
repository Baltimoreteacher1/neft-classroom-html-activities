// The investigation flow: hook, prediction, one manipulable model, a chance to explain or revise, then a fresh,
// independently answerable item. One module serves the classroom Try stage and the Family Practice page (`variant`).
//
//   mountInvestigation(host, def, {
//     variant: "class" | "family",   lang: () => "en" | "es",   store: run store (resume),   mode, setting (from a link),
//     listen: boolean,               record(event): class evidence (omitted for family: nothing is recorded),
//     nextStepFor(snapshot) → { reason, primary, alternate },  onAction(action),  onExit({ reason }),  onPreference(kind, name)
//   })
//
// The run state holds moves and closed choices only. Typed answers are checked and forgotten; they are never stored,
// recorded or exported.
import { speak } from "../speech.js";
import { U, u } from "./copy.js";
import {
  copy,
  correctOption,
  ctxFor,
  fixtureOf,
  misconceptionFor,
  predictOf,
  sceneOf,
  shuffled,
  stateAfter,
} from "./content.js";
import { grade as gradeAnswer, say } from "./engine.js";
import * as V from "./flow-views.js";
import { gradeBand } from "./registry.js";
import { MODELS } from "./models.js";

const CLASS_STEPS = ["intro", "predict", "explore", "explain", "transfer", "finish"];
const FAMILY_STEPS = ["intro", "predict", "explore", "ask", "transfer", "finish"];
const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `a-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** The stylesheet travels with the module, so any page that mounts an investigation gets it exactly once. */
function ensureStyles() {
  if (typeof document === "undefined" || document.querySelector("link[data-inv-css]")) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("./investigations.css", import.meta.url).href;
  link.dataset.invCss = "1";
  document.head.append(link);
}

export function mountInvestigation(host, def, opts = {}) {
  ensureStyles();
  const variant = opts.variant === "family" ? "family" : "class";
  const steps = variant === "family" ? FAMILY_STEPS : CLASS_STEPS;
  const model = MODELS[def.model];
  const band = gradeBand(def.grade);
  const lang = () => (opts.lang?.() === "es" ? "es" : "en");
  const store = opts.store ?? { get: () => null, set() {}, clear() {} };
  const key = `${def.grade}:${def.skill}`;

  const fresh = (over = {}) => ({
    v: 1,
    defId: def.id,
    variant,
    attemptId: newId(),
    step: "intro",
    setting: def.settings.some((s) => s.id === opts.setting) ? opts.setting : def.settings[0].id,
    mode: ["together", "own"].includes(opts.mode) ? opts.mode : "own",
    predict: null,
    moves: [],
    reason: null,
    transfer: {
      tries: 0,
      hints: 0,
      contrast: false,
      answered: false,
      correct: false,
      independent: false,
    },
    strategy: null,
    chips: [],
    ...over,
  });
  const restore = () => {
    const saved = store.get();
    if (
      !saved ||
      saved.defId !== def.id ||
      saved.variant !== variant ||
      !steps.includes(saved.step)
    )
      return null;
    const run = { ...fresh(), ...saved };
    if (!def.settings.some((s) => s.id === run.setting)) run.setting = def.settings[0].id;
    run.transfer = { ...fresh().transfer, ...(saved.transfer ?? {}) };
    return run;
  };
  let run = restore() ?? fresh();
  let feedback = "";
  let opened = run.step !== "intro";

  const scene = () => sceneOf(def, { variant, settingId: run.setting });
  const text = (t) => copy(def, scene(), lang(), t);
  const persist = () => store.set(run);
  const emit = (patch) =>
    opts.record?.({ attemptId: run.attemptId, def: def.id, key, setting: run.setting, patch });
  const fixture = () => fixtureOf(def, variant);
  const predictSpec = () => predictOf(def, variant);
  const right = () => correctOption(def, scene(), predictSpec());

  const stateNow = () => {
    try {
      return stateAfter(def, scene(), run.moves);
    } catch {
      run.moves = [];
      return model.init(scene().params);
    }
  };
  const viewOf = (state, predicting = false) => ({
    ...model.view(state, ctxFor(scene(), lang(), predicting)),
    actions: model.actions(state),
  });

  function nextSnapshot() {
    return {
      predict: run.predict && { pick: run.predict.id, correct: run.predict.correct },
      reason: run.reason,
      transfer: run.transfer,
    };
  }

  function context() {
    const s = stateNow();
    const sc = scene();
    const f = fixture();
    const ns =
      run.step === "finish" && variant === "class"
        ? opts.nextStepFor?.(nextSnapshot(), { def, setting: run.setting })
        : null;
    return {
      def,
      run,
      step: run.step,
      variant,
      band,
      lang: lang(),
      listen: Boolean(opts.listen),
      title: say(variant === "family" ? def.family.title : def.title, lang()),
      setting: sc.setting,
      text,
      view: viewOf(s),
      viewQuiet: viewOf(stateAfter(def, sc, []), true),
      predictSpec: predictSpec(),
      reasonOptions: shuffled(def.explain?.options ?? [], run.attemptId),
      fixture: f,
      pictureView: f.picture
        ? { ...MODELS[f.picture.model].view(f.picture.state, ctxFor(sc, lang())) }
        : null,
      hintText: variant === "family" ? f.hint : def.hint,
      feedback,
      predictRight: run.predict?.correct === true,
      nextStep: ns,
    };
  }

  function render({ focus = "heading", keep = null } = {}) {
    const c = context();
    const body = {
      intro: V.intro,
      predict: V.predict,
      explore: V.explore,
      explain: V.explain,
      ask: V.ask,
      transfer: V.transfer,
      finish: variant === "family" ? V.finishFamily : V.finishClass,
    }[run.step](c);
    host.innerHTML = V.shell(c, body);
    if (keep) host.querySelector(keep)?.focus();
    else if (focus === "heading") host.querySelector("#inv-title")?.focus({ preventScroll: false });
    setStatus(status);
  }
  let status = "";
  function setStatus(message) {
    status = message;
    const el = host.querySelector("[data-status]");
    if (el) el.textContent = message;
  }
  const go = (to) => {
    run.step = to;
    feedback = "";
    status = "";
    persist();
    render();
  };

  function refreshModel(focusId) {
    const live = run.step === "explore";
    const c = context();
    host.querySelector("[data-model]").outerHTML = V.modelHtml(c, {
      view: c.view,
      actions: live,
      live,
    });
    if (focusId) host.querySelector(`[data-act="move"][data-id="${focusId}"]`)?.focus();
  }

  function begin() {
    if (opened) return;
    opened = true;
    opts.record?.({
      attemptId: run.attemptId,
      def: def.id,
      key,
      setting: run.setting,
      patch: { status: "started" },
      open: true,
    });
  }

  const actions = {
    setting(el) {
      run.setting = el.dataset.id;
      persist();
      render({ keep: `[data-act="setting"][data-id="${run.setting}"]` });
    },
    mode(el) {
      run.mode = el.dataset.id;
      persist();
      render({ keep: `[data-act="mode"][data-id="${run.mode}"]` });
    },
    go(el) {
      if (el.getAttribute("aria-disabled") === "true") return setStatus(u("pickFirst", lang()));
      if (run.step === "intro") begin();
      go(el.dataset.to);
      if (run.step === "finish") {
        emit({ status: "finished" });
      }
    },
    predict(el) {
      run.predict = { id: el.dataset.id, correct: null };
      persist();
      render({ keep: `[data-act="predict"][data-id="${el.dataset.id}"]` });
    },
    lock() {
      if (!run.predict?.id) return setStatus(u("pickFirst", lang()));
      run.predict.correct = run.predict.id === right()?.id;
      emit({ predict: { pick: run.predict.id, correct: run.predict.correct } });
      go("explore");
    },
    move(el) {
      const out = model.act(stateNow(), el.dataset.id, scene().params);
      if (out.refused)
        return setStatus(u("moveRefused", lang(), { why: say(out.refused, lang()) }));
      if (run.moves.length < 200) run.moves.push(el.dataset.id);
      setStatus("");
      persist();
      refreshModel(el.dataset.id);
    },
    test() {
      run.moves = [...predictSpec().after];
      persist();
      const pick = run.predict ? predictSpec().options.find((o) => o.id === run.predict.id) : null;
      const fact = right();
      refreshModel();
      if (!pick) return;
      setStatus(
        u(pick.id === fact?.id ? "predictMatch" : "predictMiss", lang(), {
          pick: text(pick.label),
          fact: text(fact.label),
        }),
      );
    },
    reset() {
      run.moves = [];
      persist();
      refreshModel();
      setStatus("");
    },
    reason(el) {
      const opt = def.explain.options.find((o) => o.id === el.dataset.id);
      const first = run.reason?.first ?? opt.id;
      run.reason = {
        first,
        final: opt.id,
        correct: Boolean(opt.correct),
        revised: first !== opt.id,
      };
      emit({ reason: run.reason });
      persist();
      feedback = "";
      render({ keep: `[data-act="reason"][data-id="${opt.id}"]` });
    },
    hint() {
      run.transfer.hints += 1;
      run.transfer.independent = false;
      persist();
      render({ keep: '[data-act="contrast"], #inv-answer' });
    },
    contrast() {
      if (!run.transfer.hints) return setStatus(u("contrastNeedsHint", lang()));
      run.transfer.contrast = true;
      run.transfer.answered = true;
      run.transfer.independent = false;
      emit({ transfer: run.transfer });
      persist();
      render({ keep: '[data-act="go"]' });
    },
    strategy(el) {
      run.strategy = run.strategy === Number(el.dataset.id) ? null : Number(el.dataset.id);
      persist();
      render({ keep: `[data-act="strategy"][data-id="${el.dataset.id}"]` });
    },
    "next-action"(el) {
      const ns = context().nextStep;
      const choice = ns?.[el.dataset.which];
      if (!choice) return;
      if (choice.type === "resume") return restart({ step: "predict" });
      if (choice.type === "setting") return actions["chip-setting"]();
      opts.onAction?.(choice);
    },
    "chip-setting"() {
      const other = def.settings.find((s) => s.id !== run.setting) ?? def.settings[0];
      opts.onPreference?.("setting", def.id);
      restart({ setting: other.id, step: "predict" });
    },
    "chip-numbers"() {
      opts.onPreference?.("topic", key);
      run.moves = [];
      go("explore");
    },
    again() {
      restart({});
    },
    restart() {
      restart({});
    },
    skip() {
      if (opened && run.step !== "finish") emit({ status: "skipped" });
      store.clear();
      opts.onExit?.({ reason: "skip" });
    },
    exit() {
      store.clear();
      opts.onExit?.({ reason: "finish" });
    },
    listen() {
      const c = context();
      const parts = {
        intro: variant === "family" ? c.text(def.family.scenario) : c.text(c.setting.hook),
        predict: c.text(c.predictSpec.prompt),
        explore: c.view.text,
        explain: c.text(def.explain?.prompt ?? c.view.text),
        ask: c.text(def.family?.caregiver ?? ""),
        transfer: c.text(c.fixture.prompt),
        finish: "",
      };
      speak(parts[run.step] ?? "", lang());
    },
    async copy() {
      const area = host.querySelector("[data-recap-text]");
      try {
        if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
        await navigator.clipboard.writeText(area.value);
        setStatus(u("copied", lang()));
      } catch {
        area.focus();
        area.select();
        setStatus(u("copyFail", lang()));
      }
    },
    print() {
      document.body.classList.add("inv-printing");
      const done = () => {
        document.body.classList.remove("inv-printing");
        window.removeEventListener("afterprint", done);
      };
      window.addEventListener("afterprint", done);
      window.print();
    },
  };

  function restart(over) {
    run = fresh(over);
    opened = run.step !== "intro";
    if (opened) begin();
    feedback = "";
    store.clear();
    persist();
    render();
  }

  host.addEventListener("click", (event) => {
    const el = event.target.closest("[data-act]");
    if (!el || !host.contains(el) || el.disabled) return;
    actions[el.dataset.act]?.(el);
  });

  host.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = host.querySelector("#inv-answer");
    const raw = input?.value.trim() ?? "";
    const t = run.transfer;
    if (!raw) return setStatus(u("empty", lang()));
    t.tries += 1;
    const f = fixture();
    const ok = gradeAnswer(raw, f);
    if (ok) {
      t.answered = true;
      t.correct = true;
      t.independent = t.tries === 1 && t.hints === 0 && !t.contrast;
      feedback = `${u("correct", lang())} ${u(t.independent ? "correctSolo" : "correctHelp", lang())}`;
      emit({ transfer: t });
    } else {
      const m = misconceptionFor(def, f, raw, false);
      feedback = `${u("notYet", lang())} ${m ? say(m.feedback, lang()) : u("notYetGeneric", lang())}`;
    }
    persist();
    render({ keep: ok ? '[data-act="go"]' : "#inv-answer" });
    setStatus(feedback);
  });

  render();
  return {
    run: () => run,
    rerender: () => render({ focus: null }),
    destroy: () => {
      host.innerHTML = "";
    },
  };
}
