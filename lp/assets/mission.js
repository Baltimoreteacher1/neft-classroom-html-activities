// Language Mission runtime: one step per screen, with public device save or authorized Connect progress.
// The page is readable without this script (tools/lp/site/missions.mjs). Contracts: docs/language-page/language-missions.md.
// Guest practice uses device audio and never sends learner work.
import { $, $$, download, escapeHtml as esc, readJson, speech, store, uiLang } from "./lib.js";
import { gardenMap } from "./mission-map.js";
import * as M from "./mission-model.js";
import { teacherHtml, workText } from "./mission-report.js";

const C = readJson("mission-data");
const app = $("[data-mission-app]");
if (C && app) start();

async function start() {
  const KEY = `mission:${C.id}`;
  const query = new URL(location.href).searchParams;
  const classroomId = app.dataset.connectProgress && query.get("classroom");
  const scope = classroomId ? { classroomId, learnerId: query.get("learner") } : null;
  let connection;
  let unwatch = () => {};
  let accessCleared = false;
  let r = scope ? M.blank() : M.clean(store.get(KEY), C);
  const connector = new AbortController();
  const cloudBox = document.createElement("div");
  const cloudStatus = document.createElement("p");
  cloudStatus.setAttribute("role", "status");
  cloudStatus.tabIndex = -1;
  cloudBox.className = "ms-note ms-connect";
  cloudBox.append(cloudStatus);
  let cloudState = "loading";
  let voiceMount;
  let initialLoaded = false;
  let playing = false;
  let played = false; // this visit only: the button then reads "Play again". Listening is not a support.
  let transferOpen = (r.transfer.open || r.transfer.q.length > 0) && !r.transfer.done;
  let evShown = r.tries.read.length > 0; // evidence verdicts show for the selection last checked
  let tevShown = r.transfer.ev.length > 0;
  const live = document.createElement("p");
  live.className = "visually-hidden";
  live.setAttribute("role", "status");
  live.setAttribute("aria-live", "polite");

  const lang = () => (uiLang() === "es" ? "es" : "en");
  const fill = (s, v = {}) =>
    String(s).replace(/\{(\w+)\}/g, (_, k) => (k in v ? String(v[k]) : ""));
  const L = (o) => (o ? o[lang()] || o.en || "" : "");
  const mate = () => C.teammates[r.teammate];
  const vars = () => ({ name: mate()?.name || "", focus: L(mate()?.focus) });
  const U = (k, v = {}) => fill(L(C.ui[k]), { ...vars(), ...v });
  const TU = (k) => L(C.transfer.ui[k]);
  const announce = (text) => {
    live.textContent = "";
    setTimeout(() => (live.textContent = text), 30);
  };

  function save() {
    // "reached" never runs ahead of the answers: undoing earlier work locks the later steps again (and the result).
    const fa = M.furthestAllowed(r, C);
    r.reached = Math.min(Math.max(r.reached, Math.min(r.step, fa)), fa);
    if (r.step > r.reached) r.step = r.reached;
    if (scope) {
      connection?.capture();
      return;
    }
    store.set(KEY, r);
    // Same keys as practice sets, so the playlist, My practice and the 6-8 entry read the mission without changes.
    if (r.doneAt) {
      store.remove(`pos:${C.id}`);
      if (!store.get(`done:${C.id}`)) store.set(`done:${C.id}`, { at: r.doneAt });
    } else if (r.reached > 0) store.set(`pos:${C.id}`, r.reached);
    else store.remove(`pos:${C.id}`);
  }
  const update = (next) => {
    r = next;
    save();
  };

  /* ---------- small builders ---------- */
  const btn = (fk, label, { cls = "btn", pressed, attrs = "" } = {}) =>
    `<button type="button" class="${cls}" data-fk="${fk}"${pressed === undefined ? "" : ` aria-pressed="${pressed}"`} ${attrs}>${label}</button>`;
  const fb = (ok, text, extra = "") =>
    `<div class="ms-fb ${ok ? "is-ok" : "is-retry"}"><p><strong>${esc(ok ? U("correctMark") : U("notYet"))}</strong> ${esc(text)}</p>${extra}</div>`;
  const details = (key, summary, body) =>
    `<details class="ms-help" data-help="${key}"${r.helps[key] ? " open" : ""}><summary data-fk="help-${key}">${esc(summary)}</summary>${body}</details>`;
  const words = () =>
    `<dl class="ms-words">${C.vocabulary.map((w) => `<div><dt lang="en">${esc(w.term)}</dt><dd>${esc(w.def)}${lang() === "es" ? `<br><span lang="es">${esc(w.es)}</span>` : ""}</dd></div>`).join("")}</dl>`;
  const frameList = (arr) =>
    `<ul class="ms-frames" lang="en">${arr.map((f) => `<li>${esc(fill(f, vars()))}</li>`).join("")}</ul>`;
  const askedCard = () => {
    const q = mate()?.questions.find((x) => x.id === r.question);
    return q
      ? `<div class="ms-reply"><p><span class="ms-label">${esc(U("youAsked"))}</span> <span lang="en">“${esc(q.text)}”</span></p><p><span class="ms-label">${esc(U("replyLabel"))}</span> <span lang="en">“${esc(q.reply)}”</span></p></div>`
      : "";
  };

  /* ---------- steps ---------- */
  const STEP = {
    meet() {
      const mates = Object.entries(C.teammates);
      const switching = r.teammate && r.reached > 2;
      return `<div class="ms-intro"><div><p class="ms-sit">${esc(L(C.situation))}</p><p class="ms-goal"><strong>${esc(L(C.goal))}</strong></p></div>
<figure class="mission-map">${gardenMap({}, { id: "map-meet", title: U("mapTitle") })}</figure></div>
<fieldset class="ms-choices ms-mates"><legend>${esc(L(C.chooseTeammate))}</legend>
${mates
  .map(
    ([id, t]) =>
      `<button type="button" class="ms-mate" data-fk="mate-${id}" data-mate="${id}" aria-pressed="${r.teammate === id}"><strong>${esc(L(t.choice))}</strong><span lang="en">${esc(t.name)}: “${esc(t.need)}”</span>${lang() === "es" ? `<span lang="es" class="ms-gloss">${esc(t.needEs)}</span>` : ""}</button>`,
  )
  .join("")}</fieldset>
<p class="ms-why">${esc(switching ? U("switchWarn") : L(C.choiceEffect))}</p>`;
    },
    listen() {
      const lines = C.voicemail.lines;
      const pointed = new Set(C.listen.filter((q) => r.pointer[q.id]).map((q) => q.line));
      const audio = speech.supported
        ? `<div class="ms-audio">${btn("play", esc(playing ? U("stop") : U(played || playing ? "replay" : "play")), { cls: "btn secondary small", attrs: "data-play" })}<p class="ms-small">${esc(L(C.voicemail.setting))} ${esc(U("audioOptional"))}</p></div>`
        : `<p class="ms-note">${esc(U("noVoice"))}</p>`;
      const qs = C.listen
        .map((q, qi) => {
          const tries = r.tries[q.id];
          const last = q.choices[tries.at(-1)];
          const done = M.listenCorrect(r, C, q.id);
          return `<fieldset class="ms-choices ms-q"><legend><span lang="en">${qi + 1}. ${esc(q.prompt)}</span>${lang() === "es" ? `<span class="ms-gloss" lang="es">${esc(q.promptEs)}</span>` : ""}</legend>
${q.choices.map((c, i) => btn(`${q.id}-${i}`, `<span lang="en">${esc(c.text)}</span>`, { cls: "ms-choice", pressed: tries.at(-1) === i, attrs: `data-listen="${q.id}" data-i="${i}"${done && !c.correct ? ' aria-disabled="true"' : ""}` })).join("")}
${last ? fb(last.correct, L(last.feedback), !last.correct ? `<p class="ms-small">${esc(U("tryAgain"))}</p>${r.pointer[q.id] ? `<p><span class="ms-label">${esc(U("hintLabel"))}</span> ${esc(L(q.hint))}</p>` : ""}` : "") : ""}</fieldset>`;
        })
        .join("");
      return `<p>${esc(U("listenDo"))}</p>${scope ? '<div data-ms-instructional-audio></div>' : ""}${audio}<div class="ms-helps">${details("words", U("words"), words())}</div>
<section class="ms-transcript" aria-labelledby="ms-tr-h"><h3 id="ms-tr-h">${esc(U("transcript"))}</h3>
<ol lang="en">${lines.map((l, i) => `<li${pointed.has(i) ? ' class="is-pointed"' : ""}><span class="ms-speaker">${esc(C.voicemail.speaker)}:</span> ${esc(l)}</li>`).join("")}</ol></section>${qs}`;
    },
    ask() {
      const m = mate();
      const q = m.questions.find((x) => x.id === r.question);
      return `<p>${esc(U("askDo"))}</p>
<div class="ms-helps">${details("frames", U("frames"), frameList(C.frames.ask))}${details("words", U("words"), words())}</div>
<fieldset class="ms-choices"><legend class="visually-hidden">${esc(U("askDo"))}</legend>
${m.questions.map((x) => btn(`ask-${x.id}`, `<span lang="en">“${esc(x.text)}”</span>`, { cls: "ms-choice", pressed: r.question === x.id, attrs: `data-ask="${x.id}"` })).join("")}</fieldset>
${q ? `${askedCard()}<div class="ms-fb ${q.quality === "strong" ? "is-ok" : "is-retry"}"><p>${esc(L(q.why))}</p><p>${esc(q.quality === "strong" ? U("strongDone") : U("chooseAgain"))}</p></div>` : ""}`;
    },
    read() {
      const m = mate();
      const check = M.checkEvidence(r.evidence, m);
      // Per-line reasons only when at most one chosen line misses; selecting everything gets a count, not an answer key.
      const show = evShown;
      const perLine = show && check.wrong.length <= 1;
      const verdictOf = Object.fromEntries(check.verdicts.map((v) => [v.id, v]));
      const items = C.notice.lines
        .map((l) => {
          const on = r.evidence.includes(l.id);
          const v = verdictOf[l.id];
          const note =
            perLine && (on || (r.evidenceOk && v.verdict === "key"))
              ? `<span class="ms-verdict is-${v.verdict}">${esc(U(v.verdict))}: ${esc(lang() === "es" ? v.es : v.en)}</span>`
              : "";
          return `<li>${btn(`ev-${l.id}`, `<span lang="en">${esc(l.text)}</span>`, { cls: "ms-line", pressed: on, attrs: `data-ev="${l.id}"` })}${note}</li>`;
        })
        .join("");
      let result = "";
      if (show && r.tries.read.length) {
        if (r.evidenceOk) result = fb(true, U("evidenceOk"));
        else
          result = `<div class="ms-fb is-retry">${check.missing.length ? `<p><strong>${esc(U("missing"))}</strong> ${esc(L(m.evidenceHint))}</p>` : ""}${check.wrong.length === 1 ? `<p>${esc(U("removeNo"))}</p>` : check.wrong.length > 1 ? `<p>${esc(U("tooMany", { n: check.wrong.length }))}</p>` : ""}</div>`;
      }
      return `${askedCard()}<p>${esc(U("readDo"))}</p><div class="ms-helps">${details("words", U("words"), words())}</div>
<section class="ms-notice" aria-labelledby="ms-notice-h"><h3 id="ms-notice-h" lang="en">${esc(C.notice.title)}</h3><ul>${items}</ul></section>
<p class="btn-row">${btn("check-ev", esc(U("checkEvidence")), { attrs: "data-check-ev" })}</p>${result}`;
    },
    talk() {
      const m = mate();
      const ev = C.notice.lines.filter((l) => r.evidence.includes(l.id));
      const say = r.talk.mode === "say";
      return `<p>${esc(U("talkDo"))}</p>
<div class="ms-recap"><p class="ms-label">${esc(U("evidenceRecap"))}</p><ul lang="en">${ev.map((l) => `<li>${esc(l.text)}</li>`).join("")}</ul></div>
<div class="ms-helps">${details("frames", U("frames"), frameList(C.frames.talk))}${details("model", U("model"), `<p>${esc(L(C.talkModel))}</p>`)}</div>
<fieldset class="ms-seg"><legend class="visually-hidden">${esc(U("talkDo"))}</legend>${btn("mode-type", esc(U("modeType")), { cls: "ms-segbtn", pressed: !say, attrs: 'data-mode="type"' })}${btn("mode-say", esc(U("modeSay")), { cls: "ms-segbtn", pressed: say, attrs: 'data-mode="say"' })}</fieldset>
${say ? `<p class="ms-note">${esc(U("sayNote"))}</p><label class="check"><input type="checkbox" data-fk="said" data-said${r.talk.said ? " checked" : ""}> ${esc(U("saidIt"))}</label>` : `<label class="ms-field"><span>${esc(U("talkLabel"))}</span><textarea rows="4" lang="en" data-fk="talk" data-talk spellcheck="true">${esc(r.talk.text)}</textarea></label>`}
<fieldset class="ms-self"><legend>${esc(U("selfCheck"))}</legend>${C.talkChecks.map((c, i) => `<label class="check"><input type="checkbox" data-fk="chk-${i}" data-check="${i}"${r.talk.checks[i] ? " checked" : ""}> ${esc(fill(L(c), vars()))}</label>`).join("")}<p class="ms-small">${esc(U("selfNote"))}</p></fieldset>`;
    },
    decide() {
      const m = mate();
      if (!r.support) r = M.setSupport(r, M.defaultSupport(r, C), false); // shown, not logged as chosen
      const d = m.decisions.find((x) => x.id === r.decision);
      const ok = M.decisionOk(r, m);
      const level = r.support;
      const help =
        level === "some"
          ? frameList(C.frames.some)
          : level === "more"
            ? `<p class="ms-frame" lang="en">${esc(fill(C.frames.more, vars()))}</p><p class="ms-label">${esc(U("words"))}</p><ul class="ms-bank" lang="en">${C.frames.bank.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>`
            : "";
      return `<p>${esc(U("decideDo"))}</p>
<fieldset class="ms-choices"><legend>${esc(U("planLegend"))}</legend>${m.decisions.map((x) => btn(`dec-${x.id}`, `<span lang="en">${esc(x.text)}</span>`, { cls: "ms-choice", pressed: r.decision === x.id, attrs: `data-decide="${x.id}"` })).join("")}</fieldset>
${d ? `<div class="ms-fb ${d.verdict === "conflicts" ? "is-retry" : "is-ok"}"><p><strong>${esc(U(d.verdict))}</strong> ${esc(L(d.feedback))}</p></div>` : ""}
${
  ok
    ? `<section class="ms-write" aria-labelledby="ms-w-h"><h3 id="ms-w-h">${esc(U("writeDo"))}</h3>
<fieldset class="ms-seg"><legend>${esc(U("support"))}</legend>${["own", "some", "more"].map((s) => btn(`sup-${s}`, esc(U(`support${s[0].toUpperCase()}${s.slice(1)}`)), { cls: "ms-segbtn", pressed: level === s, attrs: `data-support="${s}"` })).join("")}<p class="ms-small">${esc(U("supportNote"))}</p></fieldset>
${help}
<label class="ms-field"><span>${esc(U("draftLabel"))}</span><textarea rows="4" lang="en" data-fk="draft" data-draft spellcheck="true">${esc(r.draft)}</textarea></label>
<p class="ms-small" data-draft-status></p>
<div class="ms-signals" data-signals aria-live="off"></div></section>`
    : ""
}`;
    },
    result() {
      const m = mate();
      const o = M.outcome(r, C);
      if (!o.gate) return `<p class="ms-note">${esc(U("needNext", { what: U("needDecide") }))}</p>`;
      const q = m.questions.find((x) => x.id === r.question);
      const d = m.decisions.find((x) => x.id === r.decision);
      const ev = C.notice.lines.filter((l) => r.evidence.includes(l.id));
      const other = Object.entries(C.teammates).find(([id]) => id !== r.teammate);
      const pl = scope ? null : store.get("playlist");
      const onPl = pl?.code && Array.isArray(pl.items) && pl.items.some((x) => x.id === C.id);
      const plNext = onPl
        ? pl.items.find((x) => x.id !== C.id && !store.get(`done:${x.id}`))
        : null;
      const did = (k, v, isEn) =>
        `<div><dt>${esc(U(k))}</dt><dd${isEn ? ' lang="en"' : ""}>${v}</dd></div>`;
      return `<p>${esc(U("resultLead"))}</p>
<div class="ms-result-top"><figure class="mission-map">${gardenMap({ ...o, who: m.name }, { id: "map-result", title: U("mapTitle") })}</figure>
<div class="ms-plan"><p class="ms-label">${esc(U("whatPlan"))}</p><ul><li>${esc(U("planGate", { gate: U(o.gate === "main" ? "gateMain" : "gateSide") }))}</li><li>${esc(U("planWhen", { when: lang() === "es" && o.whenEs ? o.whenEs : o.when }))}</li></ul>${o.pending ? `<p class="ms-note">${esc(U("pendingNote"))}</p>` : ""}</div></div>
<div class="ms-mine"><p class="ms-label">${esc(U("yourWords"))}</p><p lang="en">${esc(r.draft)}</p></div>
<details class="ms-work"><summary data-fk="work">${esc(U("seeWork"))}</summary><dl class="ms-did">
${did("didListen", "✓")}${did("didAsk", `“${esc(q?.text)}”`, true)}${did("didEvidence", `<ul>${ev.map((l) => `<li>${esc(l.text)}</li>`).join("")}</ul>`, true)}
${did("didTalk", esc(r.talk.mode === "say" ? U("didSaid") : U("didTyped")))}${did("didPlan", esc(d?.text), true)}</dl></details>
<p class="ms-note"><strong>${esc(U("skillTitle"))}:</strong> ${esc(L(C.skill))}. ${esc(U("practiceNote"))}</p>
<section class="ms-next" aria-labelledby="ms-next-h"><h3 id="ms-next-h">${esc(U("nextTitle"))}</h3>
${r.transfer.done ? `<p class="ms-fb is-ok">${esc(TU("doneLine"))}</p>` : transferOpen ? transfer() : `<p class="btn-row">${btn("open-transfer", esc(TU("open")), { attrs: "data-open-transfer" })}</p>`}
<p class="btn-row">${onPl ? `<a class="btn${r.transfer.done ? "" : " secondary"}" href="${esc(plNext ? plNext.u : `${C.links.playlist}#p=${pl.code}`)}">${esc(plNext ? `${U("playlistNext")}: ${plNext.t}` : U("playlistBack"))}</a>` : ""}
${btn("other", esc(U("helpOther", { name: other[1].name })), { cls: "btn secondary", attrs: `data-other="${other[0]}"` })}
<a class="btn ghost" href="${C.links.lesson}">${esc(U("lesson"))}</a><a class="btn ghost" href="${C.links.explore}">${esc(U("explore"))}</a>${scope ? "" : btn("download", esc(U("download")), { cls: "btn ghost", attrs: "data-download" })}</p></section>
<details class="ms-teacher"><summary data-fk="teacher">${esc(U("teacherTitle"))}</summary><p class="ms-small">${esc(U("teacherNote"))}</p><div lang="en">${teacherHtml(r, C, esc)}</div></details>
<p class="ms-small ms-family"><strong>${esc(U("familyTitle"))}:</strong> ${esc(U("familyText"))}</p>`;
    },
  };

  function transfer() {
    const T = C.transfer;
    const t = r.transfer;
    const lastQ = T.questions.find((q) => q.id === t.q.at(-1));
    const strong = M.transferStrong(r, C);
    const evOk = M.transferEvidenceOk(r, C);
    const sel = new Set(t.ev.at(-1) || []);
    const working = new Set(transferSel ?? [...sel]);
    let evFb = "";
    if (tevShown && t.ev.length) {
      const last = t.ev.at(-1);
      const missing = T.sign.some((l) => l.verdict === "key" && !last.includes(l.id));
      const wrong = T.sign.some((l) => l.verdict === "no" && last.includes(l.id));
      evFb = evOk
        ? fb(true, TU("evOk"))
        : `<div class="ms-fb is-retry"><p>${esc(missing ? TU("evMissing") : "")} ${esc(wrong ? TU("evWrong") : "")}</p></div>`;
    }
    return `<section class="ms-transfer" aria-labelledby="ms-t-h"><h3 id="ms-t-h" tabindex="-1">${esc(L(T.title))}</h3><p class="ms-small">${esc(L(T.intro))}</p>
<p lang="en">${esc(T.situation)}</p>${lang() === "es" ? `<p class="ms-gloss" lang="es">${esc(T.situationEs)}</p>` : ""}
<blockquote lang="en"><p class="ms-label">${esc(TU("message"))}</p>${esc(T.message)}</blockquote>
<fieldset class="ms-choices"><legend>${esc(TU("askDo"))}</legend>${T.questions.map((q) => btn(`tq-${q.id}`, `<span lang="en">“${esc(q.text)}”</span>`, { cls: "ms-choice", pressed: t.q.at(-1) === q.id, attrs: `data-tq="${q.id}"` })).join("")}</fieldset>
${lastQ ? `<div class="ms-fb ${lastQ.quality === "strong" ? "is-ok" : "is-retry"}"><p>${esc(L(lastQ.why))}</p></div>` : ""}
${
  strong
    ? `<p>${esc(TU("readDo"))}</p><section class="ms-notice" aria-label="${esc(TU("sign"))}"><ul>${T.sign.map((l) => `<li>${btn(`tev-${l.id}`, `<span lang="en">${esc(l.text)}</span>`, { cls: "ms-line", pressed: working.has(l.id), attrs: `data-tev="${l.id}"` })}</li>`).join("")}</ul></section>
<p class="btn-row">${btn("tcheck", esc(TU("check")), { attrs: "data-tcheck" })}</p>${evFb}`
    : ""
}
${
  strong && evOk
    ? `<p>${esc(TU("writeDo"))}</p>${t.help ? `<p class="ms-frame" lang="en"><span class="ms-label">${esc(TU("starter"))}:</span> ${esc(T.frame)}</p>` : `<p>${btn("thelp", esc(TU("showHelp")), { cls: "btn ghost small", attrs: "data-thelp" })}</p>`}
<label class="ms-field"><span>${esc(TU("textLabel"))}</span><textarea rows="3" lang="en" data-fk="ttext" data-ttext>${esc(t.text)}</textarea></label>
<p class="btn-row" data-tfinish-row${M.transferTextReady(r) ? "" : " hidden"}>${btn("tfinish", esc(TU("finish")), { attrs: "data-tfinish" })}</p>`
    : ""
}</section>`;
  }
  let transferSel = r.transfer.selection ?? null;

  /* ---------- frame: progress, step, nav ---------- */
  const NEED = {
    listen: "needListen",
    ask: "needAsk",
    read: "needRead",
    talk: "needTalk",
    decide: "needDecide",
  };
  function navHtml() {
    const id = M.STEPS[r.step];
    if (id === "result") return "";
    const done = M.stepComplete(r, C, r.step);
    const back =
      r.step > 0 ? btn("back", esc(U("back")), { cls: "btn ghost", attrs: "data-back" }) : "";
    const primary =
      id === "decide"
        ? btn("finish", esc(U("finish")), { attrs: `data-finish${done ? "" : " hidden"}` })
        : btn("next", esc(r.step === 0 ? U("continue") : U("next")), {
            attrs: `data-next${done ? "" : " hidden"}`,
          });
    const need = NEED[id]
      ? `<p class="ms-small" data-need${done ? " hidden" : ""}>${esc(U("needNext", { what: U(NEED[id]) }))}</p>`
      : "";
    return `<div class="ms-nav">${need}<div class="btn-row">${back}${primary}</div></div>`;
  }
  function render({ focus } = {}) {
    if (accessCleared) return;
    const keep = focus || document.activeElement?.dataset?.fk;
    const id = M.STEPS[r.step];
    const total = M.STEPS.length;
    const prog = C.steps
      .map((s, i) => {
        const state =
          i === r.step
            ? "current"
            : i < r.reached || (r.doneAt && i <= r.reached)
              ? "done"
              : i <= r.reached
                ? "open"
                : "locked";
        const label = `<span class="ms-pn" aria-hidden="true">${i + 1}</span><span class="ms-pl">${esc(L(s.label))}</span><span class="visually-hidden"> (${esc(U(state === "current" ? "current" : state === "locked" ? "locked" : "done"))})</span>`;
        return `<li class="is-${state}"${i === r.step ? ' aria-current="step"' : ""}>${state === "locked" || i === r.step ? `<span class="ms-pi">${label}</span>` : `<button type="button" class="ms-pi" data-fk="go-${i}" data-go="${i}">${label}</button>`}</li>`;
      })
      .join("");
    app.innerHTML = `<nav class="ms-progress" aria-label="${esc(U("progress"))}"><ol>${prog}</ol></nav>
${lang() === "es" ? `<p class="ms-esdraft" lang="es">${esc(U("esDraft"))}</p>` : ""}
<section class="ms-step ms-step--${id}" aria-labelledby="ms-h"><h2 id="ms-h" tabindex="-1"><span class="ms-count">${esc(U("stepOf", { n: r.step + 1, total }))}</span> ${esc(L(C.steps[r.step].label))}</h2>
${r.teammate && id !== "meet" && id !== "result" ? `<p class="ms-chosen">${esc(U("chosen"))} · ${esc(L(mate().focus))}</p>` : ""}
${STEP[id]()}${navHtml()}</section>`;
    app.append(live);
    if (scope) {
      app.prepend(cloudBox);
      paintCloud();
      const audioHost = $("[data-ms-instructional-audio]", app);
      if (audioHost && connection?.identity && voiceMount) {
        voiceMount(audioHost, {
          ...connection.identity,
          teacherVoiceAvailable: connection.teacherVoiceAvailable,
          segmentId: "listening-directions",
          contentVersion: "1",
          locale: lang(),
          transcript: U("listenDo"),
        });
      }
    }
    if (id === "decide") paintSignals();
    for (const de of $$("details[data-help]", app))
      de.addEventListener("toggle", () => {
        if (de.open && !r.helps[de.dataset.help])
          update({ ...r, helps: { ...r.helps, [de.dataset.help]: true } });
      });
    const target =
      keep === "heading" ? $("#ms-h", app) : keep ? $(`[data-fk="${keep}"]`, app) : null;
    target?.focus({ preventScroll: keep !== "heading" });
    if (keep === "heading") $("#ms-h", app).scrollIntoView({ block: "start" });
  }
  const refreshNav = () => {
    const done = M.stepComplete(r, C, r.step);
    for (const b of $$("[data-next],[data-finish]", app)) b.hidden = !done;
    const need = $("[data-need]", app);
    if (need) need.hidden = done;
  };
  function paintSignals() {
    const box = $("[data-signals]", app);
    if (!box) return;
    const s = M.draftSignals(r.draft, mate().evidenceWords);
    const row = (ok, yes, no) =>
      `<li class="${ok ? "is-ok" : "is-todo"}"><span aria-hidden="true">${ok ? "✓" : "○"}</span> ${esc(ok ? yes : no)}</li>`;
    box.innerHTML = s.words
      ? `<p class="ms-label">${esc(U("wordsSeen"))}</p><ul>${row(s.recommends, U("hasRec"), U("noRec"))}${row(s.evidence.length > 0, U("hasEvidence", { words: s.evidence.join(", ") }), U("noEvidence"))}${row(s.reason, U("hasReason"), U("noReason"))}</ul>${M.draftReady(r, mate()) ? "" : `<p class="ms-small">${esc(U("needMore"))}</p>`}<p class="ms-small">${esc(U("wordsNote"))}</p>`
      : "";
  }
  function go(i) {
    speech.stop();
    playing = false;
    r = { ...r, step: Math.max(0, Math.min(i, r.reached)) };
    save();
    render({ focus: "heading" });
    announce(
      `${U("stepOf", { n: r.step + 1, total: M.STEPS.length })}: ${L(C.steps[r.step].label)}`,
    );
  }

  /* ---------- events ---------- */
  app.addEventListener("click", (e) => {
    const el = e.target.closest("button");
    if (!el || !app.contains(el)) return;
    const d = el.dataset;
    if (el.getAttribute("aria-disabled") === "true") return;
    // The second click of a double click (detail 2+) never moves another step; keyboard activation has detail 0.
    if ((d.go || d.next !== undefined || d.back !== undefined || d.finish !== undefined) && e.detail > 1) return;
    if (d.go) return go(Number(d.go));
    if (d.back !== undefined) return go(r.step - 1);
    if (d.next !== undefined && M.stepComplete(r, C, r.step)) {
      r = { ...r, reached: Math.max(r.reached, r.step + 1) };
      return go(r.step + 1);
    }
    if (d.mate) {
      update(M.chooseTeammate(r, d.mate, C));
      render();
      return announce(U("chosen"));
    }
    if (d.play !== undefined) {
      if (playing) {
        speech.stop();
        playing = false;
        return render();
      }
      playing = true;
      played = true;
      render();
      speech.speakChunks(C.voicemail.lines, { lang: "en-US" }).finally(() => {
        playing = false;
        if (M.STEPS[r.step] === "listen") render();
      });
      return;
    }
    if (d.listen) {
      const { r: next, result } = M.answerListen(r, C, d.listen, Number(d.i));
      if (!result) return;
      update(next);
      render();
      return announce(`${result.correct ? U("correctMark") : U("notYet")} ${L(result.feedback)}`);
    }
    if (d.ask) {
      const { r: next, result } = M.askQuestion(r, C, d.ask);
      update(next);
      render();
      return announce(`${U("replyLabel")}: ${result.reply} ${L(result.why)}`);
    }
    if (d.ev) {
      const sel = new Set(r.evidence);
      sel.has(d.ev) ? sel.delete(d.ev) : sel.add(d.ev);
      evShown = false;
      update({ ...r, evidence: [...sel], evidenceOk: false });
      return render();
    }
    if (d.checkEv !== undefined) {
      const { r: next, result } = M.submitEvidence(r, C, r.evidence);
      evShown = true;
      update(next);
      render();
      return announce(
        result.ok
          ? U("evidenceOk")
          : `${result.missing.length ? `${U("missing")} ${L(mate().evidenceHint)}` : ""} ${result.wrong.length ? U("removeNo") : ""}`,
      );
    }
    if (d.mode) {
      update({ ...r, talk: { ...r.talk, mode: d.mode } });
      return render();
    }
    if (d.decide) {
      const { r: next, result } = M.chooseDecision(r, C, d.decide);
      update(next);
      render();
      return announce(`${U(result.verdict)} ${L(result.feedback)}`);
    }
    if (d.support) {
      update(M.setSupport(r, d.support));
      return render();
    }
    if (d.finish !== undefined) {
      update(M.finish(r, C));
      if (r.doneAt) go(M.STEPS.length - 1);
      return;
    }
    if (d.other) {
      r = M.chooseTeammate({ ...r, step: 0 }, d.other, C);
      transferOpen = false;
      update({ ...r, step: 0 });
      return go(0);
    }
    if (d.openTransfer !== undefined) {
      transferOpen = true;
      if (scope) update({ ...r, transfer: { ...r.transfer, open: true } });
      render();
      return $("#ms-t-h", app)?.focus();
    }
    if (d.tq) {
      const { r: next, result } = M.transferAsk(r, C, d.tq);
      update(next);
      render();
      return announce(L(result.why));
    }
    if (d.tev) {
      const s = new Set(transferSel ?? r.transfer.ev.at(-1) ?? []);
      s.has(d.tev) ? s.delete(d.tev) : s.add(d.tev);
      transferSel = [...s];
      if (scope) update({ ...r, transfer: { ...r.transfer, selection: transferSel } });
      tevShown = false;
      return render();
    }
    if (d.tcheck !== undefined) {
      const { r: next, result } = M.transferEvidence(
        r,
        C,
        transferSel ?? r.transfer.ev.at(-1) ?? [],
      );
      transferSel = null;
      tevShown = true;
      update(scope ? { ...next, transfer: { ...next.transfer, selection: null } } : next);
      render();
      return announce(
        result.ok ? TU("evOk") : result.missing.length ? TU("evMissing") : TU("evWrong"),
      );
    }
    if (d.thelp !== undefined) {
      update({ ...r, transfer: { ...r.transfer, help: true } });
      return render({ focus: "ttext" });
    }
    if (d.tfinish !== undefined && M.transferTextReady(r)) {
      update({ ...r, transfer: { ...r.transfer, done: true } });
      transferOpen = false;
      render({ focus: "heading" });
      return announce(TU("doneLine"));
    }
    if (d.download !== undefined && !scope)
      download(`community-garden-mission.txt`, workText(r, C), "text/plain");
  });

  // Typing saves as it goes; nothing re-renders, so the caret and focus stay where they are.
  let timer;
  const status = () => {
    if (scope) return;
    const el = $("[data-draft-status]", app);
    if (el) el.textContent = U("saved");
  };
  app.addEventListener("input", (e) => {
    const t = e.target;
    if (t.matches("[data-talk]")) r = { ...r, talk: { ...r.talk, text: t.value } };
    else if (t.matches("[data-draft]")) r = { ...r, draft: t.value };
    else if (t.matches("[data-ttext]")) r = { ...r, transfer: { ...r.transfer, text: t.value } };
    else return;
    r.updatedAt = Date.now();
    refreshNav();
    const row = $("[data-tfinish-row]", app);
    if (row) row.hidden = !M.transferTextReady(r);
    if (scope) save();
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!scope) save();
      status();
      if (t.matches("[data-draft]")) paintSignals();
    }, 300);
  });
  app.addEventListener("change", (e) => {
    const t = e.target;
    if (t.matches("[data-said]")) r = { ...r, talk: { ...r.talk, said: t.checked } };
    else if (t.matches("[data-check]")) {
      const checks = [...r.talk.checks];
      checks[Number(t.dataset.check)] = t.checked;
      r = { ...r, talk: { ...r.talk, checks } };
    } else return;
    save();
    refreshNav();
  });
  const copy = (en, es) => (lang() === "es" ? es : en);
  const retryLink = () => location.reload();
  const link = (label, href) => {
    const a = document.createElement("a");
    a.className = "btn ghost";
    a.href = href;
    a.textContent = label;
    return a;
  };
  function cloudAction(label, listener) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn secondary small";
    button.textContent = label;
    button.addEventListener("click", listener);
    const actions = cloudBox.querySelector(".btn-row") || document.createElement("div");
    actions.className = "btn-row";
    actions.append(button);
    cloudBox.append(actions);
  }
  function paintCloud() {
    const messages = {
      loading: copy("Opening your classroom work…", "Abriendo tu trabajo de clase…"),
      ready: copy("Classroom practice. Your work will save here.", "Práctica de clase. Tu trabajo se guardará aquí."),
      saving: copy("Saving…", "Guardando…"),
      saved: copy("Saved.", "Guardado."),
      offline: copy("Offline. Your work will sync when you reconnect.", "Sin conexión. Tu trabajo se sincronizará al volver a conectarte."),
      memory: copy("Offline. Keep this tab open to sync your work.", "Sin conexión. Mantén esta pestaña abierta para sincronizar tu trabajo."),
      error: copy("Unable to sync. You can try again.", "No se pudo sincronizar. Puedes volver a intentarlo."),
      conflict: copy("There’s a newer save online. Choose which version to keep.", "Hay una versión más reciente en línea. Elige qué versión guardar."),
      access: copy("Sign in to open classroom work.", "Inicia sesión para abrir tu trabajo de clase."),
      unavailable: copy("Classroom work is unavailable right now.", "El trabajo de clase no está disponible en este momento."),
    };
    if (cloudStatus.textContent !== messages[cloudState]) cloudStatus.textContent = messages[cloudState];
    // Preserve focused controls during ordinary status updates and repeated edits on conflict.
    if (cloudBox.dataset.status === cloudState && cloudBox.lang === lang()) return;
    cloudBox.dataset.status = cloudState;
    cloudBox.lang = lang();
    cloudBox.querySelector(".btn-row")?.remove();
    if (cloudState === "conflict") {
      cloudAction(copy("Keep online version", "Guardar la versión en línea"), () =>
        void connection.resolveConflict("online").then(() => $("#ms-h", app)?.focus()));
      cloudAction(copy("Keep this version", "Guardar esta versión"), () =>
        void connection.resolveConflict("device").then(() => $("#ms-h", app)?.focus()));
    }
    if (cloudState === "error") cloudAction(copy("Try again", "Intentar de nuevo"), () => void connection.flush());
    if (["access", "unavailable"].includes(cloudState)) {
      if (cloudState === "unavailable") cloudAction(copy("Try again", "Intentar de nuevo"), retryLink);
      const actions = cloudBox.querySelector(".btn-row") || document.createElement("div");
      actions.className = "btn-row";
      actions.append(
        link(copy("Go to Connect", "Ir a Conectar"), "/connect/"),
        link(copy("Practice as a guest", "Practicar como invitado"), location.pathname),
      );
      cloudBox.append(actions);
    }
    if (cloudState === "ready" && connection && !connection.hasWork && store.get(KEY)?.teammate) {
      cloudAction(copy("Copy practice saved on this device", "Copiar la práctica guardada en este dispositivo"), () => {
        const saved = store.get(KEY);
        if (!saved?.teammate) return;
        if (!window.confirm(copy("Copy the guest practice on this device to this learner’s classroom work?",
          "¿Copiar la práctica de invitado de este dispositivo al trabajo de clase de esta cuenta?"))) return;
        restore(saved);
        save();
      });
    }
  }

  function restore(state) {
    r = M.clean(state, C);
    transferSel = r.transfer.selection ?? null;
    transferOpen = (r.transfer.open || r.transfer.q.length > 0) && !r.transfer.done;
    evShown = r.tries.read.length > 0;
    tevShown = r.transfer.ev.length > 0;
    if (initialLoaded) render();
  }

  function clearClassroom(reason = "access", discard = true) {
    accessCleared = true;
    connector.abort();
    clearTimeout(timer);
    connection?.stop({ discard });
    unwatch();
    r = M.blank();
    transferSel = null;
    speech.stop();
    cloudState = reason;
    app.replaceChildren(cloudBox);
    paintCloud();
    if (discard) cloudStatus.focus();
  }
  // Public draft persistence is unchanged. Connected work is captured eagerly and private DOM is removed
  // before the browser can retain this page in its back/forward cache.
  addEventListener("pagehide", () => {
    if (scope) {
      void connection?.flush({ departing: true });
      clearClassroom("access", false);
    } else save();
  });
  addEventListener("pageshow", ({ persisted }) => { if (scope && persisted) location.reload(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void connection?.flush();
  });
  document.addEventListener("lp:lang", () => { if (accessCleared || !initialLoaded) paintCloud(); else render(); });

  $("[data-mission-static]")?.setAttribute("hidden", "");
  app.hidden = false;
  if (scope) {
    app.append(cloudBox);
    paintCloud();
    try {
      const { startConnectedProgress, watchConnectSession } = await import(app.dataset.connectProgress);
      if (accessCleared) return;
      unwatch = watchConnectSession(() => clearClassroom());
      connection = await startConnectedProgress(scope, {
        activityId: C.id,
        schemaVersion: M.VERSION,
        serializeState: () => M.clean(r, C),
        restoreState: restore,
      }, {
        signal: connector.signal,
        onStatus: (name) => { cloudState = name; paintCloud(); },
        onAccessLost: () => clearClassroom(),
      });
      if (accessCleared) {
        connection.stop({ discard: true });
        return;
      }
      // Download the teacher narration controls only for an authorized connection.
      void import(app.dataset.connectVoice).then(({ mountInstructionalAudio }) => {
        voiceMount = mountInstructionalAudio;
        if (!accessCleared && M.STEPS[r.step] === "listen") render();
      }).catch(() => {});
      cloudBox.dataset.status = "";
    } catch (err) {
      if (!accessCleared) clearClassroom(err.message === "access" ? "access" : "unavailable", false);
      return;
    }
  }
  initialLoaded = true;
  render(scope && r.step > 0 ? { focus: "heading" } : {});
  if (r.step > 0 && !r.doneAt) {
    const msg = U("resumed", { n: r.step + 1, label: L(C.steps[r.step].label) });
    app.insertAdjacentHTML("afterbegin", `<p class="ms-note ms-resumed">${esc(msg)}</p>`);
    announce(msg);
  }
}
