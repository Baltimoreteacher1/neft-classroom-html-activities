// The lesson player. One player runs everywhere a lesson runs: a student's page, the teacher's preview, the projector
// and the downloaded file. It takes only a student copy (schema.compile), so it has no answers or notes to leak.
import { both, btn, el, hush } from "./dom.js";
import { codeFor, evaluate, next, resumeRun, runKey, startRun } from "./engine.js";
import { inkLayer } from "./ink.js";
import * as M from "./scenes-model.js";
import { planText } from "./remix.js";
import { remix } from "./scenes-remix.js";
import * as T from "./scenes-words.js";
import { speaker } from "./strings.js";

const RENDER = {
  read: T.read, predict: M.predict, model: M.model, claim: M.claim, groups: M.groups, sort: T.sort,
  sequence: T.sequence, explain: T.explain, activity: T.activity, remix,
  apply: (x) => (x.scene.open ? T.openApply(x) : M.apply(x)),
};

/**
 * @param {HTMLElement} root
 * @param {object} lesson a student copy
 * @param {{mode?: "student"|"preview"|"project", lang?: string, storage?: {get, set, remove}|null,
 *   host?: {speak?: (text: string) => Promise<void>, onChange?: (run: object) => void}, at?: string}} options
 */
export function play(root, lesson, { mode = "student", lang = "en", storage = null, host = {}, at = "" } = {}) {
  let say = speaker(lang);
  const keeps = mode === "student" && storage;
  const restored = resumeRun(lesson, keeps ? storage.get(runKey(lesson)) : null);
  let run = restored.run;
  if (at && lesson.scenes.some((s) => s.id === at)) run.at = at;
  let saved = true;
  let override = "";
  let warned = "";
  let notice = restored.changed && run.path.length ? "updated" : "";
  host = { ...host, mode };

  const save = () => {
    if (keeps) saved = storage.set(runKey(lesson), run) !== false;
    host.onChange?.(run);
  };
  function go(id) {
    hush();
    if (run.at !== id && run.at !== "end") run.path = [...run.path.filter((x) => x !== run.at), run.at];
    run.at = id;
    override = "";
    warned = "";
    save();
    render(true);
  }

  function sceneView(scene) {
    const answer = run.answers[scene.id];
    const commit = (response, { silent = false, draft = false } = {}) => {
      const r = evaluate(lesson, scene, response);
      const old = run.answers[scene.id];
      const { read, result, ...brief } = r;
      run.answers[scene.id] = {
        response: structuredClone(response),
        eval: brief,
        signal: r.signal,
        done: r.done,
        open: ["predict", "read", "explain", "activity", "remix"].includes(scene.kind) || scene.open === true || (scene.kind === "sort" && !scene.marks),
        tries: (old?.tries || 0) + (silent || (old?.done && r.done) ? 0 : 1),
        hint: old?.hint === true,
        // The first sentence is kept beside the latest one: the end page shows a student their own change of mind.
        firstText: old?.firstText || (scene.kind === "claim" && r.read?.ok ? response.text : ""),
      };
      if (!draft || !silent) warned = "";
      save();
      return r;
    };
    const flag = () => {
      const a = run.answers[scene.id] || { tries: 0, done: false, signal: "notyet" };
      run.answers[scene.id] = { ...a, hint: true };
      save();
    };
    const view = RENDER[scene.kind]({ scene, lesson, saved: answer, say, lang, host, commit, flag });

    const help = el("div", { class: "lx-help", hidden: true });
    const words = [...scene.support.words, ...(scene.support.words.length ? [] : lesson.words.map((w) => w.term))];
    const frames = [...(scene.frames || []), ...scene.support.frames];
    const insert = (t) => {
      const box = view.box;
      if (!box) return;
      box.value = `${box.value}${box.value && !/\s$/.test(box.value) ? " " : ""}${t}`;
      box.dispatchEvent(new Event("input"));
      box.focus();
    };
    const item = (t, node) => (view.box ? el("button", { type: "button", class: "lx-chip", lang: "en", on: { click: () => insert(t) } }, node) : el("span", { class: "lx-chip lx-chip-still", lang: "en" }, node));
    if (words.length) help.append(el("p", { class: "lx-label", text: say("words") }), el("div", { class: "lx-chips" }, words.map((w) => {
      const entry = lesson.words.find((x) => x.term === w);
      return item(w, entry?.es && lang === "es" ? `${w} (${entry.es})` : w);
    })));
    if (frames.length) help.append(el("p", { class: "lx-label", text: say("frames") }), el("div", { class: "lx-framelist" }, frames.map((f) => item(f.en, f.en))));
    const helpBtn = words.length || frames.length ? btn(say("support"), () => {
      help.hidden = !help.hidden;
      helpBtn.setAttribute("aria-expanded", String(!help.hidden));
      helpBtn.textContent = say(help.hidden ? "support" : "supportOff");
    }, { class: "lx-btn lx-quiet", "aria-expanded": "false" }) : null;
    const hint = el("div", { class: "lx-hint", role: "status" });
    const hintBtn = scene.hint?.en ? btn(say("hint"), () => { flag(); hint.replaceChildren(both(scene.hint, lang)); }, { class: "lx-btn lx-quiet" }) : null;

    const parts = [view.node];
    if (mode === "project" && ["model", "claim", "groups", "apply", "explain"].includes(scene.kind)) {
      view.node.hidden = true;
      const show = btn(say("reveal"), () => { view.node.hidden = false; show.remove(); }, { class: "lx-btn lx-primary" });
      parts.unshift(show);
    }
    return [el("h2", { class: "lx-title", tabindex: "-1", "data-lx-focus": "" }, both(scene.title, lang, "span")), both(scene.prompt, lang, "p", { class: "lx-prompt" }), ...parts, el("div", { class: "lx-tools" }, helpBtn, hintBtn), help, hint];
  }

  function endView() {
    const bits = [];
    const a = (kind) => lesson.scenes.filter((s) => s.kind === kind).map((s) => [s, run.answers[s.id]]).find(([, x]) => x);
    const row = (k, t) => bits.push(el("div", { class: "lx-trace-row" }, el("dt", { text: say(k) }), el("dd", { lang: "en", text: t })));
    const p = a("predict");
    const choice = p?.[0].choices.find((c) => c.id === p[1].response.choice);
    if (choice) row("youThought", choice.text.en);
    const m = a("model");
    if (m?.[1].eval.kept?.length) row("youFound", m[1].eval.kept.map((k) => k.join(" : ")).join(",  "));
    const c = a("claim");
    if (c?.[1].firstText) row("youSaid", c[1].firstText);
    if (c?.[1].response.text && c[1].response.text !== c[1].firstText) row("nowSay", c[1].response.text);
    const e = a("explain");
    if (e?.[1].response.first) row("first", e[1].response.first);
    if (e?.[1].response.second) row("second", e[1].response.second);
    const x = a("remix");
    if (x?.[1].response?.first) {
      row("rxEndFirst", planText(x[0].remix, x[1].response.first.plan));
      if (x[1].response.second) row("rxEndNow", planText(x[0].remix, x[1].response.second.plan));
    }
    const code = codeFor(lesson, run);
    const copied = el("span", { role: "status" });
    const ask = el("div", { class: "lx-row", hidden: true }, el("p", { text: say("clearAsk") }), btn(say("clearYes"), () => { storage?.remove(runKey(lesson)); run = startRun(lesson); notice = ""; host.onChange?.(run); render(true); }), btn(say("clearNo"), () => { ask.hidden = true; }));
    return [el("h2", { class: "lx-title", tabindex: "-1", "data-lx-focus": "", text: say("endTitle") }), bits.length ? el("dl", { class: "lx-trace" }, bits) : el("p", { text: say("endNone") }),
      el("section", { class: "lx-code" }, el("h3", { text: say("code") }), el("p", { class: "lx-codetext", text: code }), el("p", { class: "lx-muted", text: say("codeNote") }), el("div", { class: "lx-row" }, btn(say("copy"), async () => { try { await navigator.clipboard.writeText(code); copied.textContent = say("copied"); } catch { copied.textContent = code; } }), copied, btn(say("print"), () => window.print(), { class: "lx-btn lx-quiet" }), btn(say("again"), () => { ask.hidden = false; }, { class: "lx-btn lx-quiet" })), ask)];
  }

  function render(focus) {
    const scene = lesson.scenes.find((s) => s.id === run.at);
    const ended = run.at === "end" || !scene;
    const seen = run.path.filter((x) => x !== run.at);
    const bead = (s) => {
      const on = s.id === run.at;
      const was = seen.includes(s.id) || Boolean(run.answers[s.id]?.done);
      if (s.side && !on && !was) return null; // a branch appears on the path only once the student takes it
      return el("li", {}, el("button", { type: "button", class: "lx-bead", "aria-current": on ? "step" : null, "data-was": was ? "" : null, "aria-label": say("sceneOf", { n: lesson.scenes.indexOf(s) + 1, title: s.title.en }), disabled: !on && !was && mode === "student", on: { click: () => go(s.id) } }));
    };
    const msg = el("p", { class: "lx-note lx-barmsg", role: "status" });
    const forward = () => {
      const a = run.answers[scene.id];
      if (mode === "student" && !a?.done && !a?.tries && warned !== scene.id) {
        warned = scene.id;
        msg.textContent = say("tryFirst");
        return;
      }
      go(next(lesson, scene.id, a?.signal || "notyet", { override, tries: a?.tries }));
    };
    const pick = mode !== "student" && !ended ? el("label", { class: "lx-override" }, el("span", { text: say("skip") }), el("select", { on: { change: (e) => { override = e.target.value; } } }, el("option", { value: "", text: say("auto") }), lesson.scenes.filter((s) => s.id !== run.at).map((s) => el("option", { value: s.id, text: s.title.en })), el("option", { value: "end", text: say("finish") }))) : null;
    const back = seen.length ? btn(say("back"), () => { const prev = seen.at(-1); run.path = seen.slice(0, -1); run.at = prev; warned = ""; save(); render(true); }, { class: "lx-btn lx-quiet" }) : null;
    root.replaceChildren(
      el("div", { class: `lx lx-${mode}`, "data-scene": scene?.kind || "end" },
        el("header", { class: "lx-top" }, el("p", { class: "lx-name", lang: "en", text: lesson.title.en }), el("nav", { "aria-label": say("progress") }, el("ol", { class: "lx-beads" }, lesson.scenes.map(bead)))),
        notice ? el("p", { class: "lx-notice", role: "status", text: say(notice) }) : null,
        !run.path.length && !ended && lesson.goal.en ? el("p", { class: "lx-goal" }, el("strong", { text: `${say("goal")}: ` }), el("span", { lang: "en", text: lesson.goal.en })) : null,
        el("div", { class: "lx-stage" }, ended ? endView() : sceneView(scene)),
        el("footer", { class: "lx-bar" }, back, msg, pick, mode === "project" && !ended ? inkLayer(root, say) : null, ended ? null : btn(say("next"), forward, { class: "lx-btn lx-go" })),
        mode === "student" ? el("p", { class: "lx-muted lx-saved", text: say(saved && keeps ? "savedHere" : "notSaved") }) : null),
    );
    notice = "";
    if (focus) {
      root.querySelector("[data-lx-focus]")?.focus({ preventScroll: true });
      root.querySelector(".lx").scrollIntoView({ block: "start" });
    }
  }
  render(false);
  return {
    get run() { return run; },
    go,
    setLang(l) { lang = l; say = speaker(l); render(false); },
    stop() { hush(); root.replaceChildren(); },
  };
}
