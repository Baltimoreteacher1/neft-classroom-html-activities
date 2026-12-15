// Practice engine for every set page. The page is complete without this script (all items listed, printable);
// this adds: student mode (one item per screen, progress, calm feedback), teacher view (answer key and notes),
// project view, listening audio (device voice), local-only speaking recorder, writing helpers.
import { analyzeWriting, LENS_TEXT, nextStep } from "./language-lens.js";
import { mountCoach } from "./coach-stage.js";
import { mountStage } from "./listen-stage.js";
import { mountMyLevel } from "./my-level.js";
import { $, $$, download, escapeHtml, readJson, speech, store, toast, tr, uiLang } from "./lib.js";

const root = document.documentElement;
const app = $("[data-practice]");
const data = readJson("set-data");
const taskInfo = (id) => data?.tasks?.find((t) => t.id === id) || { klu: "Inform", checklist: [] };
const lt = (k) => LENS_TEXT[k][uiLang() === "es" ? "es" : "en"];
// One strategy per kind of mistake (tools/lp/site/listen-cast.mjs strategyFor names the code for each wrong choice).
// Literal tr() keys, so gate G-12 checks every one has English and Spanish.
const STRATEGY = {
  notsaid: () => tr("strat.notsaid", "Find the words. If the passage or the speakers never say it, it is not the answer, even if it sounds true."),
  reverse: () => tr("strat.reverse", "Your choice says the opposite. Look again for small words that flip meaning: not, more, less, before, after, warmer, cooler."),
  wrongpart: () => tr("strat.wrongpart", "That detail is real, but it is about a different person, place or part. Find the part the question names, then check again."),
  precise: () => tr("strat.precise", "Two ideas are close. Read the question word by word and find the exact detail it asks for."),
  order: () => tr("strat.order", "Track the order. Listen or look for time words: first, next, then, after that, finally."),
  narrow: () => tr("strat.narrow", "A main idea covers the whole thing. Check: does your choice fit every part, not just one detail?"),
  overgen: () => tr("strat.overgen", "Your choice says more than the text. Does it really say all, always or every? Choose the answer that stays with what was said."),
  proof: () => tr("strat.proof", "That is true, but it does not prove this point. Ask: does this detail show why the claim is right?"),
  answer: () => tr("strat.answer", "That was said, but it answers a different question. Read the question again: who, what, where, when, why or how many?"),
  math: () => tr("strat.math", "Check the numbers. Find each number again, then match the math to the question: how many more means subtract, each means divide."),
  figurative: () => tr("strat.figurative", "These words have a special meaning here. Read the whole sentence around them and picture what it describes."),
  purpose: () => tr("strat.purpose", "Ask why: why did the writer or speaker include this? What does it help them do?"),
  story: () => tr("strat.story", "Think about the whole story: the problem, what changed and what the character learned."),
  science: () => tr("strat.science", "Think like a scientist: what changed, what stayed the same and what the result showed."),
  cause: () => tr("strat.cause", "A cause happens first and makes the effect happen. Look for because and so."),
  general: () => tr("strat.general", "Go back to the passage or the recording and find the words that match the question."),
};
if (app && data) init();

function init() {
  const kind = app.dataset.practice;
  const steps = $$(".items > li", app);
  mountMyLevel(app, { kind, id: data.id });
  let mode = "student";
  let index = 0;
  const firstTry = new Map(); // item id -> correct on first try
  const answered = new Set();
  // The end-of-set language report: what helped, on this device only.
  const report = { hints: 0, tips: new Map(), proofFound: 0, proofShown: 0, proofTotal: 0 };
  // Anonymous activity counts (shared/signals/client.js): started, moved on, asked for help, finished, left.
  // Optional: if the module cannot load (offline, blocked), practice works exactly the same.
  const signalId = `lp:${data.id}`;
  const quiet = { step() {}, hint() {}, complete() {}, end() {} };
  let signals = null;
  let visit = quiet;
  import("/shared/signals/client.js")
    .then((m) => {
      signals = m;
      visit = m.trackActivity(signalId);
    })
    .catch(() => {});

  /* ---------- stepper + live Rive/SVG Coach companion (student mode) ---------- */
  const stepper = document.createElement("div");
  stepper.className = "stepper no-print";
  stepper.innerHTML = `<div class="lp-coach-slot" data-lp-coach></div><div class="lp-step-meta"><p class="progress-label" aria-live="polite"></p><ol class="lp-pips" aria-hidden="true">${steps.map((_, i) => `<li data-pip="${i}"></li>`).join("")}</ol></div><div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${steps.length}" aria-label="Progress"><span></span></div>`;
  const nav = document.createElement("div");
  nav.className = "btn-row step-nav no-print";
  nav.innerHTML = `<button type="button" class="btn secondary small" data-prev>${tr("practice.back", "Back")}</button><button type="button" class="btn small" data-next>${tr("practice.next", "Next")}</button>`;
  const list = $(".items", app);
  list.before(stepper);
  list.after(nav);
  const coach = mountCoach($("[data-lp-coach]", stepper), {
    domain: kind,
    progress: Math.round((1 / Math.max(1, steps.length)) * 20),
    mood: "ready",
  });
  const coachSay = (en, es) => coach.setMessage(uiLang() === "es" ? es : en);
  coachSay(
    "Take your time. Every try builds stronger academic English.",
    "Tómate tu tiempo. Cada intento fortalece tu inglés escolar.",
  );
  const done = document.createElement("div");
  done.className = "q-card done-card";
  done.hidden = true;
  nav.after(done);

  function render() {
    const student = mode === "student";
    stepper.hidden = !student;
    nav.hidden = !student;
    for (const [i, el] of steps.entries()) el.classList.toggle("step-hidden", student && i !== index);
    for (const el of $$("[data-teacher]", app)) el.hidden = student;
    for (const el of $$(".teacher-note", app)) el.hidden = student;
    if (!student) {
      done.hidden = true;
      return;
    }
    const n = Math.min(index + 1, steps.length);
    const pct = Math.round((answered.size / Math.max(1, steps.length)) * 100);
    $(".progress-label", stepper).textContent = `${n} / ${steps.length}`;
    $(".progress > span", stepper).style.width = `${pct}%`;
    $(".progress", stepper).setAttribute("aria-valuenow", String(answered.size));
    coach.setProgress(Math.max(10, pct));
    for (const [i, pip] of $$(".lp-pips li", stepper).entries()) {
      const itemId = steps[i]?.dataset?.item;
      pip.classList.toggle("is-current", i === index);
      pip.classList.toggle("is-right", Boolean(itemId && firstTry.get(itemId) === true));
      pip.classList.toggle("is-tried", Boolean(itemId && answered.has(itemId) && firstTry.get(itemId) !== true));
    }
    $("[data-prev]", nav).disabled = index === 0;
    $("[data-next]", nav).textContent = index === steps.length - 1 ? tr("practice.check", "Check") : tr("practice.next", "Next");
  }
  function go(i) {
    endProving();
    for (const sen of $$(".sentence.is-proof", app)) sen.classList.remove("is-proof");
    stage?.showProof([]);
    if (i >= steps.length) return finish();
    index = Math.max(0, i);
    if (index > 0 && signals) visit.step(signals.bucketOf(index, steps.length));
    store.set(`pos:${data.id}`, index);
    done.hidden = true;
    list.hidden = false;
    coach.setMood("ready");
    coachSay(
      `Question ${index + 1} of ${steps.length} — read carefully and check your clues.`,
      `Pregunta ${index + 1} de ${steps.length}: lee con calma y revisa las pistas.`,
    );
    render();
    const target = steps[index];
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: false });
  }
  function finish() {
    visit.complete();
    const total = data.items?.length || steps.length;
    const right = [...firstTry.values()].filter(Boolean).length;
    const revised = Math.max(0, answered.size - right);
    list.hidden = true;
    stepper.hidden = true;
    nav.hidden = true;
    done.hidden = false;
    const art = `<div class="lp-done-coach" data-done-coach></div>`;
    const growthLine =
      revised > 0
        ? uiLang() === "es"
          ? `Revisaste y mejoraste ${revised} ${revised === 1 ? "pregunta" : "preguntas"} — ¡eso es aprender de verdad!`
          : `You revised and stuck with ${revised} ${revised === 1 ? "question" : "questions"} — that is real language growth!`
        : uiLang() === "es"
          ? "Completaste toda la práctica con calma y precisión."
          : "You finished the whole set with calm focus and precision.";
    done.innerHTML =
      art +
      (data.items
        ? `<h2>${escapeHtml(tr("practice.done", "You finished this set."))}</h2><p class="stat">${right} / ${total}</p><p class="lp-done-growth">${escapeHtml(growthLine)}</p><p>${escapeHtml(tr("practice.firstTry", "Right on the first try. Every question you tried again counts as practice too."))}</p>${languageReport()}`
        : `<h2>${escapeHtml(tr("practice.done", "You finished this set."))}</h2><p class="lp-done-growth">${escapeHtml(growthLine)}</p><p>${escapeHtml(tr("practice.checkNext", "Look back at your checklist. Which part will you practice next time?"))}</p>`);
    // CSP allows no inline style attributes: meter widths are set through the CSSOM.
    for (const m of $$(".lr-meter [data-pct]", done)) m.style.width = `${m.dataset.pct}%`;
    const doneCoach = mountCoach($("[data-done-coach]", done), { domain: kind, progress: 100, mood: "celebrate" });
    doneCoach.setMessage(uiLang() === "es" ? "¡Excelente trabajo!" : "Awesome work!");
    store.remove(`pos:${data.id}`);
    const again = document.createElement("button");
    again.type = "button";
    again.className = "btn secondary";
    again.textContent = tr("practice.restart", "Practice again");
    again.addEventListener("click", restart);
    done.append(again);
    store.set(`done:${data.id}`, data.items ? { at: Date.now(), right, total } : { at: Date.now() });
    window.dispatchEvent(new CustomEvent("lp:set-done", { detail: { id: data.id } }));
    // Tell it back: reading and listening sets only. The language step comes before the word games.
    const retell = document.getElementById("tell-it-back");
    if (retell) {
      const go = document.createElement("a");
      go.className = "btn";
      go.href = "#tell-it-back";
      go.textContent = tr("retell.cta", "Tell it back in your own words");
      go.addEventListener("click", (e) => {
        e.preventDefault();
        retell.scrollIntoView({ behavior: "smooth", block: "start" });
        $("[data-retell-text]", retell)?.focus({ preventScroll: true });
      });
      done.insertBefore(go, again);
    }
    // Bonus: the Word Lab under the set (three short word games from this set's own words).
    const lab = document.getElementById("word-lab");
    if (lab) {
      const go = document.createElement("a");
      go.className = "btn secondary";
      go.href = "#word-lab";
      go.textContent = tr("wl.cta", "Bonus: play the Word Lab");
      go.addEventListener("click", (e) => {
        e.preventDefault();
        lab.scrollIntoView({ behavior: "smooth", block: "start" });
        lab.querySelector("[role=tab]")?.focus({ preventScroll: true });
      });
      done.append(go);
    }
    // On a teacher's playlist: offer the next unfinished set, or the way back once all are done.
    const pl = store.get("playlist");
    if (pl?.code && Array.isArray(pl.items) && pl.items.some((x) => x.id === data.id)) {
      const next = pl.items.find((x) => x.id !== data.id && !store.get(`done:${x.id}`));
      const link = document.createElement("a");
      link.className = "btn secondary";
      link.href = next ? next.u : `/practice/playlist/#p=${pl.code}`;
      link.textContent = next
        ? `${tr("playlist.nextIn", "Next in your playlist")}: ${next.t}`
        : tr("playlist.backTo", "Back to your playlist");
      const row = document.createElement("p");
      row.className = "btn-row no-print";
      row.append(link);
      if (next) {
        const back = document.createElement("a");
        back.className = "btn ghost";
        back.href = `/practice/playlist/#p=${pl.code}`;
        back.textContent = tr("playlist.backTo", "Back to your playlist");
        row.append(back);
      }
      done.append(row);
    }
    done.setAttribute("tabindex", "-1");
    done.focus();
  }
  /** What went well and what to practice next, from this visit only (nothing is sent). */
  function languageReport() {
    const bandName = {
      "1-2": tr("report.b12", "Levels 1–2 questions"),
      "3-4": tr("report.b34", "Levels 3–4 questions"),
      5: tr("report.b5", "Level 5 questions"),
    };
    const bands = ["1-2", "3-4", "5"]
      .map((b) => {
        const its = data.items.filter((it) => String(it.pl) === b);
        return { b, n: its.length, right: its.filter((it) => firstTry.get(it.id) === true).length };
      })
      .filter((x) => x.n);
    const rows = bands
      .map(
        (x) =>
          `<li><span class="lr-name">${escapeHtml(bandName[x.b])}</span><span class="lr-meter" aria-hidden="true"><span data-pct="${Math.round((x.right / x.n) * 100)}"></span></span><span class="lr-num">${x.right} / ${x.n} ${escapeHtml(tr("report.firstTry", "on the first try"))}</span></li>`,
      )
      .join("");
    const facts = [];
    if (kind === "reading" && report.proofTotal)
      facts.push(`${escapeHtml(tr("report.proofFound", "Sentences you found as proof"))}: <strong>${report.proofFound} / ${report.proofTotal}</strong>`);
    if (stage) facts.push(`${escapeHtml(tr("report.replays", "Lines you replayed"))}: <strong>${stage.stats.replays}</strong>`);
    if (report.hints) facts.push(`${escapeHtml(tr("report.hints", "Strategies you opened"))}: <strong>${report.hints}</strong>`);
    const weakest = bands.filter((x) => x.right < x.n).sort((a, b) => a.right / a.n - b.right / b.n)[0];
    const topTip = [...report.tips.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const next = weakest
      ? `${escapeHtml(tr("report.nextBand", "Next time, spend extra time on these:"))} <strong>${escapeHtml(bandName[weakest.b])}</strong>.${topTip ? ` ${escapeHtml(tr("report.nextTip", "A strategy to practice:"))} ${escapeHtml((STRATEGY[topTip] || STRATEGY.general)())}` : ""}`
      : escapeHtml(tr("report.allRight", "Every question right on the first try. Try a set from the next grade band, or answer out loud in full sentences."));
    return `<section class="lang-report" aria-labelledby="lr-${data.id}"><h3 id="lr-${data.id}">${escapeHtml(tr("report.title", "Your language report"))}</h3><ul class="lr-bands">${rows}</ul>${facts.length ? `<ul class="lr-facts">${facts.map((f) => `<li>${f}</li>`).join("")}</ul>` : ""}<p class="lr-next">${next}</p><p class="no-print"><button type="button" class="btn small secondary" data-print>${escapeHtml(tr("report.print", "Print my report"))}</button></p></section>`;
  }
  function restart() {
    report.hints = report.proofFound = report.proofShown = report.proofTotal = 0;
    report.tips.clear();
    for (const sen of $$(".is-proof", app)) sen.classList.remove("is-proof");
    visit = signals ? signals.trackActivity(signalId) : quiet;
    firstTry.clear();
    answered.clear();
    for (const c of $$(".choice", app)) {
      c.setAttribute("aria-pressed", "false");
      c.classList.remove("right", "wrong");
      c.disabled = false;
    }
    for (const f of $$(".feedback", app)) {
      f.hidden = true;
      f.textContent = "";
    }
    go(0);
  }
  $("[data-prev]", nav).addEventListener("click", () => go(index - 1));
  $("[data-next]", nav).addEventListener("click", () => go(index + 1));

  /* ---------- modes, print, project ---------- */
  for (const b of $$("[data-mode]")) {
    b.addEventListener("click", () => {
      mode = b.dataset.mode;
      for (const x of $$("[data-mode]")) x.setAttribute("aria-pressed", String(x === b));
      root.classList.toggle("student-mode", mode === "student");
      list.hidden = false;
      render();
    });
  }
  const projectBtn = $("[data-project]");
  projectBtn?.addEventListener("click", async () => {
    const on = !root.classList.contains("project-mode");
    root.classList.toggle("project-mode", on);
    projectBtn.querySelector("[data-i18n]").textContent = on ? tr("practice.exitProject", "Exit project view") : tr("practice.project", "Project this");
    try {
      if (on && !document.fullscreenElement) await document.documentElement.requestFullscreen();
      if (!on && document.fullscreenElement) await document.exitFullscreen();
    } catch {}
  });
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && root.classList.contains("project-mode")) projectBtn?.click();
  });
  // Exit project view is reachable even though the chrome is hidden: keep the mode bar visible.
  $(".mode-bar")?.classList.add("keep-in-project");

  /* ---------- Prove it: point to the words that give the answer (items' `evidence`) ---------- */
  const passage = $(".passage", app);
  const hlBtn = $("[data-highlighter]", app);
  let proving = null; // { item, card, fb, misses }
  function sentenceMode() {
    const hl = hlBtn?.getAttribute("aria-pressed") === "true";
    passage?.classList.toggle("proving", !!proving);
    passage?.classList.toggle("highlighting", hl && !proving);
    for (const sen of $$(".sentence", passage || app)) {
      if (proving || hl) {
        sen.tabIndex = 0;
        sen.setAttribute("role", "button");
        if (hl && !proving) sen.setAttribute("aria-pressed", String(sen.classList.contains("hl")));
        else sen.removeAttribute("aria-pressed");
      } else {
        sen.removeAttribute("tabindex");
        sen.removeAttribute("role");
        sen.removeAttribute("aria-pressed");
      }
    }
  }
  function proofSetup() {
    if (!passage || !hlBtn) return;
    const saved = new Set(store.get(`hl:${data.id}`, []) || []);
    for (const sen of $$(".sentence", passage)) if (saved.has(sen.dataset.ref)) sen.classList.add("hl");
    hlBtn.hidden = false;
    hlBtn.addEventListener("click", () => {
      hlBtn.setAttribute("aria-pressed", String(hlBtn.getAttribute("aria-pressed") !== "true"));
      sentenceMode();
    });
    passage.addEventListener("click", (e) => {
      const sen = e.target.closest(".sentence");
      if (!sen) return;
      if (proving) return tryProof(sen);
      if (hlBtn.getAttribute("aria-pressed") !== "true") return;
      sen.classList.toggle("hl");
      sen.setAttribute("aria-pressed", String(sen.classList.contains("hl")));
      store.set(
        `hl:${data.id}`,
        $$(".sentence.hl", passage).map((x) => x.dataset.ref),
      );
    });
    passage.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target.matches?.('.sentence[role="button"]')) {
        e.preventDefault();
        e.target.click();
      }
    });
  }
  const inView = (el) => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= innerHeight;
  };
  function endProving() {
    if (!proving) return;
    proving = null;
    sentenceMode();
  }
  function showEvidence(item) {
    for (const sen of $$(".sentence", passage || app)) sen.classList.toggle("is-proof", item.evidence.includes(sen.dataset.ref));
  }
  function tryProof(sen) {
    const { item, card, fb } = proving;
    const msg = $(".prove-msg", fb);
    if (item.evidence.includes(sen.dataset.ref)) {
      report.proofFound++;
      showEvidence(item);
      msg.textContent = tr("stage.proofYes", "Yes! Those words prove the answer.");
      coach.setMood("right");
      coachSay("You found the proof. That is how strong readers answer.", "Encontraste la prueba. Así responden los buenos lectores.");
      endProving();
      $(".prove-actions", fb)?.remove();
      if (!inView(card)) setTimeout(() => card.scrollIntoView({ behavior: "smooth", block: "nearest" }), 700);
      return;
    }
    proving.misses++;
    sen.classList.add("is-miss");
    setTimeout(() => sen.classList.remove("is-miss"), 900);
    if (proving.misses < 2) {
      msg.textContent = tr("stage.proofAgain", "Look again. Find a sentence with words that match the answer.");
      return;
    }
    report.proofShown++;
    showEvidence(item);
    msg.textContent = tr("stage.proofHere", "Here is the proof. Read the highlighted words.");
    endProving();
    $(".prove-actions", fb)?.remove();
  }
  function offerProof(item, card, fb) {
    report.proofTotal++;
    const box = document.createElement("div");
    box.className = "prove no-print";
    if (kind === "listening") {
      box.innerHTML = `<p><strong>${escapeHtml(tr("stage.proveIt", "Prove it."))}</strong> ${escapeHtml(tr("stage.proveListen", "Hear the line where the answer was said."))}</p><div class="btn-row"><button type="button" class="btn small secondary" data-proof-hear>${escapeHtml(tr("stage.hearProof", "Hear the proof"))}</button><button type="button" class="btn small ghost" data-proof-read>${escapeHtml(tr("stage.readProof", "Read the proof"))}</button></div>`;
      fb.append(box);
      $("[data-proof-hear]", box).addEventListener("click", () => {
        report.proofShown++;
        stage?.showProof(item.evidence);
        stage?.playLines(item.evidence);
      });
      $("[data-proof-read]", box).addEventListener("click", () => {
        stage?.showProof(item.evidence);
        stage?.openTranscript();
        $(`.t-line[data-line="${item.evidence[0]}"]`, app)?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }
    box.innerHTML = `<p><strong>${escapeHtml(tr("stage.proveIt", "Prove it."))}</strong> ${escapeHtml(tr("stage.proveRead", "Tap the sentence in the passage that shows this answer."))}</p><div class="btn-row prove-actions"><button type="button" class="btn small secondary" data-prove-go>${escapeHtml(tr("stage.findIt", "Find it in the passage"))}</button><button type="button" class="btn small ghost" data-prove-show>${escapeHtml(tr("stage.showMe", "Show me"))}</button></div><p class="prove-msg" aria-live="polite"></p>`;
    fb.append(box);
    proving = { item, card, fb, misses: 0 };
    sentenceMode();
    $("[data-prove-go]", box).addEventListener("click", () => {
      if (!proving) proving = { item, card, fb, misses: 0 };
      sentenceMode();
      const first = $(".sentence", passage);
      if (!inView(passage)) passage.scrollIntoView({ behavior: "smooth", block: "start" });
      first?.focus({ preventScroll: true });
    });
    $("[data-prove-show]", box).addEventListener("click", () => {
      report.proofShown++;
      showEvidence(item);
      $(".prove-msg", box).textContent = tr("stage.proofHere", "Here is the proof. Read the highlighted words.");
      endProving();
      box.querySelector(".prove-actions")?.remove();
      $(".sentence.is-proof", passage)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  /* ---------- multiple choice ---------- */
  if (data.items) {
    const byId = new Map(data.items.map((it) => [it.id, it]));
    proofSetup();
    app.addEventListener("click", (e) => {
      const btn = e.target.closest(".choice");
      if (!btn) return;
      const card = btn.closest("[data-item]");
      const item = byId.get(card.dataset.item);
      const choice = item.choices[Number(btn.dataset.choice)];
      const fb = $(".feedback", card);
      btn.setAttribute("aria-pressed", "true");
      if (!firstTry.has(item.id)) firstTry.set(item.id, choice.correct);
      answered.add(item.id);
      if (choice.correct) {
        btn.classList.add("right");
        for (const other of $$(".choice", card)) if (other !== btn) other.disabled = true;
        fb.className = "feedback right";
        fb.innerHTML = `<strong>${escapeHtml(tr("practice.yes", "Yes."))}</strong> ${escapeHtml(choice.why)}`;
        if (item.evidence?.length) offerProof(item, card, fb);
        coach.setMood("right");
        coachSay("Nice work! You used the evidence to find it.", "¡Buen trabajo! Usaste la evidencia para encontrarla.");
      } else {
        btn.classList.add("wrong");
        btn.disabled = true;
        fb.className = "feedback wrong";
        const tip = (STRATEGY[choice.tip] || STRATEGY.general)();
        const replay =
          kind === "listening"
            ? `<button type="button" class="btn small ghost" data-replay-hint>${escapeHtml(tr("stage.replaySlow", "Play it again slowly"))}</button>`
            : "";
        fb.innerHTML = `<strong>${escapeHtml(tr("practice.notQuite", "Not quite."))}</strong> ${escapeHtml(choice.why)} <span>${escapeHtml(tr("practice.tryAgain", "Try again"))}.</span><details class="lp-strategy-hint"><summary>${escapeHtml(tr("stage.strategyQ", "Need a strategy?"))}</summary><p>${escapeHtml(tip)}</p>${replay}</details>`;
        report.tips.set(choice.tip || "general", (report.tips.get(choice.tip || "general") || 0) + 1);
        fb.querySelector("[data-replay-hint]")?.addEventListener("click", () => {
          $("[data-speed=\"0.75\"]", app)?.click();
          stage?.playLines(data.script.map((_, i) => i));
        });
        coach.setMood("retry");
        coachSay("Not yet — read the clue and try another choice!", "Todavía no: lee la pista e intenta otra opción.");
        fb.querySelector(".lp-strategy-hint")?.addEventListener("toggle", (ev) => {
          if (ev.target.open) {
            report.hints++;
            visit.hint();
            coach.setMood("hint");
          }
        });
      }
      fb.hidden = false;
      render();
    });
    // Keyboard: in student view, 1-4 or A-D chooses an answer on the question on screen.
    document.addEventListener("keydown", (e) => {
      if (mode !== "student" || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
      const k = e.key.toLowerCase();
      const n = "1234".indexOf(k) >= 0 ? "1234".indexOf(k) : "abcd".indexOf(k);
      if (n < 0) return;
      const btn = $$(".choice", steps[index])[n];
      if (btn && !btn.disabled) {
        e.preventDefault();
        btn.click();
        btn.focus();
      }
    });
  }

  /* ---------- reading: listen to the passage, Spanish help ---------- */
  const readBtn = $("[data-read-passage]", app);
  if (readBtn) {
    let reading = false;
    const label = readBtn.querySelector("[data-i18n]");
    const stop = () => {
      reading = false;
      speech.stop();
      coach.setTalking(false);
      coach.setMood("ready");
      for (const s of $$(".passage .sentence", app)) s.classList.remove("speaking-now");
      label.textContent = tr("practice.listenPassage", "Listen to the passage");
    };
    if (!speech.supported) readBtn.hidden = true;
    readBtn.addEventListener("click", () => {
      if (reading) return stop();
      reading = true;
      coach.setMood("listening");
      coach.setTalking(true);
      coachSay("Listening to the passage — follow the highlighted sentence.", "Escuchando el texto: sigue la oración resaltada.");
      label.textContent = tr("practice.stop", "Stop");
      const parts = $$(".passage h2, .passage .sentence", app).map((el) => ({ el, text: el.textContent }));
      speech.speakChunks(parts, {
        onChunk: (c) => {
          for (const s of $$(".passage .speaking-now", app)) s.classList.remove("speaking-now");
          c.el.classList.add("speaking-now");
        },
        onDone: stop,
      });
    });
  }
  const esBtn = $("[data-spanish-help]", app);
  if (esBtn) {
    const apply = (on) => {
      app.classList.toggle("show-es", on);
      esBtn.setAttribute("aria-pressed", String(on));
    };
    apply(!!store.get("spanishHelp"));
    esBtn.addEventListener("click", () => {
      const on = esBtn.getAttribute("aria-pressed") !== "true";
      store.set("spanishHelp", on);
      if (on) visit.hint();
      apply(on);
    });
  }

  /* ---------- listening: the Listening Stage (listen-stage.js) ---------- */
  let room = null; // the Listening Room (worlds/room.js), once it loads
  const stage =
    kind === "listening"
      ? mountStage(app, data, {
          onStart: () => {
            coach.setMood("listening");
            coach.setTalking(true);
            coachSay("Listen closely — you can replay any line.", "Escucha con atención: puedes repetir cualquier línea.");
          },
          onStop: () => {
            coach.setTalking(false);
            coach.setMood("ready");
            room?.stop();
          },
          onLine: (i) => room?.line(i),
        })
      : null;
  // Listening Room: who is talking, as a small 3D room and as a list of the lines heard from each person.
  const castList = stage && $(".listen-stage .cast", app);
  if (castList)
    import("./worlds/room.js")
      .then((m) => {
        room = m.mountRoom(castList, data, {
          setting: $(".listen-stage > .muted", app)?.textContent || "",
          title: $(".listen-stage h2", app)?.textContent || "",
          play: (idx) => stage.playLines(idx),
          lang: () => (uiLang() === "es" ? "es" : "en"),
        });
      })
      .catch(() => {});
  // Read a question aloud. Listening sets use the stage voice (same speed as the recording); reading sets use the
  // device voice, so a new reader can hear the question and every choice before choosing.
  app.addEventListener("click", (e) => {
    const b = e.target.closest("[data-hear-q]");
    if (!b) return;
    const card = b.closest("[data-item]");
    const it = data.items?.find((x) => x.id === card?.dataset.item);
    if (!it) return;
    const said = `${it.stem} ${it.choiceText.map((c, i) => `${"ABCD"[i]}. ${c}.`).join(" ")}`;
    if (stage) stage.say(said);
    else speech.speak(said);
  });

  /* ---------- speaking ---------- */
  for (const box of $$("[data-recorder]", app)) recorder(box);
  for (const pic of $$(".sp-task-pic", app)) enlarge(pic);

  /* ---------- writing ---------- */
  for (const task of $$(".task[data-min]", app)) writing(task);

  /* ---------- self-check boxes persist ---------- */
  for (const cb of $$("[data-check]", app)) {
    const key = `check:${cb.dataset.check}`;
    cb.checked = !!store.get(key);
    cb.addEventListener("change", () => store.set(key, cb.checked));
  }

  root.classList.add("student-mode");
  // Pick up where the student left off on this device (cleared when the set is finished).
  const saved = Number(store.get(`pos:${data.id}`, 0)) || 0;
  if (saved > 0 && saved < steps.length) {
    index = saved;
    toast(`${tr("practice.resumed", "Picked up where you left off")}: ${saved + 1} / ${steps.length}`);
  }
  render();
}

/* ---------- enlarge a task picture: a corner button that appears only when the picture is drawn small ---------- */
function enlarge(pic) {
  const art = $("svg.scene-svg, img.sc-pic", pic);
  if (!art || typeof HTMLDialogElement !== "function") return;
  const label = tr("speak.enlarge", "Enlarge picture");
  const hint = tr("speak.panHint", "Swipe to see all of the picture.");
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "sp-zoom no-print";
  btn.hidden = true;
  btn.title = label;
  btn.setAttribute("aria-label", label);
  btn.innerHTML = ico("search");
  pic.append(btn);
  const natural = () => art.viewBox?.baseVal?.width || Number(art.getAttribute("width")) || 0;
  const sync = () => {
    const w = art.getBoundingClientRect().width;
    btn.hidden = !(w > 0 && natural() > 0 && w < natural() * 0.85);
    art.classList.toggle("is-zoomable", !btn.hidden);
  };
  if (typeof ResizeObserver === "function") new ResizeObserver(sync).observe(art);
  sync();
  function open() {
    const dlg = document.createElement("dialog");
    dlg.className = "sp-zoom-dialog";
    dlg.setAttribute("aria-label", art.getAttribute("aria-label") || art.getAttribute("alt") || label);
    dlg.innerHTML = `<button type="button" class="btn small sp-zoom-close" data-close>${escapeHtml(tr("speak.closeZoom", "Close"))}</button><div class="sp-zoom-body" tabindex="0" role="group" aria-label="${escapeHtml(hint)}"></div><p class="muted sp-zoom-hint" hidden>${escapeHtml(hint)}</p>`;
    const body = $(".sp-zoom-body", dlg);
    body.append(art.cloneNode(true));
    document.body.append(dlg);
    dlg.addEventListener("close", () => {
      dlg.remove();
      btn.focus();
    });
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.closest("[data-close]")) dlg.close();
    });
    dlg.showModal();
    $(".sp-zoom-hint", dlg).hidden = body.scrollWidth <= body.clientWidth + 1;
  }
  btn.addEventListener("click", open);
  art.addEventListener("click", () => {
    if (!btn.hidden) open();
  });
}

/* ---------- speaking recorder: think time -> record -> play back. Audio never leaves the page. ---------- */
/** The site's own sprite icon, decorative: every button that uses one also has a text label. */
function ico(name) {
  return `<svg aria-hidden="true" focusable="false" width="20" height="20"><use href="/lp/assets/icons.svg#i-${name}"></use></svg>`;
}
function recorder(box) {
  const think = Number(box.dataset.think) || 20;
  const respond = Number(box.dataset.respond) || 45;
  const card = box.closest(".task");
  const prompt = $(".q-stem", card)?.textContent || "";
  const canRecord = typeof MediaRecorder === "function" && navigator.mediaDevices?.getUserMedia;
  let timer = null;
  let rec = null;
  const takes = []; // this visit only: object URLs, never uploaded or stored
  let tryNo = 0;
  addEventListener("pagehide", () => {
    for (const t of takes) URL.revokeObjectURL(t.url);
  });
  const checks = taskInfo(card.dataset.task).checklist;
  box.innerHTML = `<div class="btn-row rec-actions"><button type="button" class="btn secondary" data-hear>${ico("speaker")}<span>${escapeHtml(tr("read.listen", "Listen"))}</span></button><button type="button" class="btn rec-start" data-begin>${ico("mic")}<span>${escapeHtml(tr("practice.start", "Start"))}</span></button></div><div class="rec-stage" aria-live="polite"></div>`;
  const stage = $(".rec-stage", box);
  $("[data-hear]", box).addEventListener("click", () => speech.speak(prompt));
  $("[data-begin]", box).addEventListener("click", startThink);

  function clear() {
    clearInterval(timer);
    timer = null;
  }
  function startThink() {
    clear();
    let left = think;
    stage.innerHTML = `<div class="rec-timer"><div class="ring" data-ring aria-hidden="true"><span class="countdown" data-left>${left}</span></div><div><p class="label">${escapeHtml(tr("practice.think", "Think time"))}</p><p class="muted">${escapeHtml(tr("stage.thinkTip", "Plan it in your head: your answer, one reason, one detail."))}</p><button type="button" class="btn small secondary" data-ready>${escapeHtml(tr("practice.skipThink", "I'm ready"))}</button></div></div>`;
    $("[data-ready]", stage).addEventListener("click", startRecording);
    const ring = $("[data-ring]", stage);
    ring.style.setProperty("--p", "100");
    timer = setInterval(() => {
      left -= 1;
      const el = $("[data-left]", stage);
      if (el) el.textContent = String(left);
      ring.style.setProperty("--p", String(Math.max(0, (left / think) * 100)));
      if (left <= 0) startRecording();
    }, 1000);
  }
  async function startRecording() {
    clear();
    if (!canRecord) {
      stage.innerHTML = `<div class="rec-note" role="status"><p class="rec-note-title">${escapeHtml(tr("rec.noRecorder", "This device cannot record."))}</p><p>${escapeHtml(tr("rec.noRecorderNext", "Say your answer out loud to a partner. Then open the sample answers and compare."))}</p></div>`;
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      stage.innerHTML = `<div class="rec-note" role="status"><p class="rec-note-title">${escapeHtml(tr("rec.micOff", "The microphone is off."))}</p><p>${escapeHtml(tr("rec.micOffNext", "Click the lock icon next to the web address and allow the microphone. Then try again. You can also say your answer out loud, then open the sample answers."))}</p><button type="button" class="btn small" data-retry>${ico("mic")}<span>${escapeHtml(tr("practice.tryAgain", "Try again"))}</span></button></div>`;
      $("[data-retry]", stage).addEventListener("click", startThink);
      return;
    }
    const chunks = [];
    rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      for (const t of stream.getTracks()) t.stop();
      const type = rec.mimeType || "audio/webm";
      takes.push({ url: URL.createObjectURL(new Blob(chunks, { type })), ext: type.includes("mp4") ? "m4a" : "webm" });
      // Keep the three most recent tries; older recordings are let go.
      while (takes.length > 3) URL.revokeObjectURL(takes.shift().url);
      showTakes();
    };
    rec.start();
    let elapsed = 0;
    stage.innerHTML = `<div class="rec-timer is-rec"><div class="ring" data-ring aria-hidden="true"><span class="countdown" data-elapsed>0</span></div><div><p><span class="rec-dot" aria-hidden="true"></span> ${escapeHtml(tr("stage.recordingNow", "Recording"))} · <span data-elapsed-text>0</span> / ${respond}s</p><div class="mic-level" aria-hidden="true"><span data-level></span></div><p class="muted" data-mic-hint>${escapeHtml(tr("stage.micHint", "Speak up: the bar moves when the microphone hears you."))}</p><button type="button" class="btn small" data-stop>${ico("stop")}<span>${escapeHtml(tr("practice.stop", "Stop"))}</span></button></div></div>`;
    $("[data-stop]", stage).addEventListener("click", stop);
    $("[data-stop]", stage).focus();
    const ring = $("[data-ring]", stage);
    ring.style.setProperty("--p", "0");
    meter(stream, $("[data-level]", stage));
    timer = setInterval(() => {
      elapsed += 1;
      const el = $("[data-elapsed]", stage);
      if (el) el.textContent = String(elapsed);
      const tx = $("[data-elapsed-text]", stage);
      if (tx) tx.textContent = String(elapsed);
      ring.style.setProperty("--p", String(Math.min(100, (elapsed / respond) * 100)));
      // A gentle limit: recording stops a little after the suggested time so nobody is cut off mid-sentence.
      if (elapsed >= respond + 15) stop();
    }, 1000);
  }
  function stop() {
    clear();
    stopMeter?.();
    if (rec && rec.state !== "inactive") rec.stop();
  }
  // A live level bar while recording (Web Audio analyser on the same stream; nothing leaves the page).
  let stopMeter = null;
  function meter(stream, bar) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx || !bar) return;
      const ctx = new Ctx();
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.fftSize);
      let raf = 0;
      const tick = () => {
        an.getByteTimeDomainData(buf);
        let peak = 0;
        for (const v of buf) peak = Math.max(peak, Math.abs(v - 128));
        bar.style.width = `${Math.min(100, Math.round((peak / 64) * 100))}%`;
        raf = requestAnimationFrame(tick);
      };
      tick();
      stopMeter = () => {
        cancelAnimationFrame(raf);
        ctx.close().catch(() => {});
        stopMeter = null;
      };
    } catch {}
  }
  /** Every try side by side, newest first, with the task's own checklist to listen for. */
  function showTakes() {
    tryNo++;
    const first = tryNo - takes.length + 1;
    const latest = takes[takes.length - 1];
    const rows = takes
      .map(
        (t, i) =>
          `<li class="take${i === takes.length - 1 ? " is-latest" : ""}"><p class="label">${escapeHtml(tr("practice.try", "Try"))} ${first + i}</p><audio controls src="${t.url}"></audio></li>`,
      )
      .reverse()
      .join("");
    // The page's own "Check yourself" list is the thing to listen for; only add one if the task has none.
    const own = $$("input[data-check]", card);
    const listenFor = escapeHtml(
      tr("practice.listenFor", "Listen to your answer. Did you…"),
    );
    let list = "";
    if (own.length) list = `<p class="muted">${listenFor} ↓</p>`;
    else if (checks.length)
      list = `<fieldset class="take-check"><legend>${listenFor}</legend>${checks
        .map(
          (c, j) =>
            `<label class="check"><input type="checkbox" data-take-check="${j}"><span>${escapeHtml(c)}</span></label>`,
        )
        .join("")}</fieldset>`;
    const compare =
      takes.length > 1
        ? `<p class="note take-compare">${escapeHtml(tr("practice.compareTries", "Play your first try and your newest try. What sounds better now? One more word, a detail, a because?"))}</p>`
        : "";
    stage.innerHTML = `<ol class="takes">${rows}</ol>${compare}${list}<p class="take-progress" aria-live="polite"></p><div class="btn-row"><button type="button" class="btn small" data-again>${ico("mic")}<span>${escapeHtml(tr("practice.tryAgain", "Try again"))}</span></button><a class="btn small secondary" href="${latest.url}" download="my-answer-${card.dataset.task}-try${tryNo}.${latest.ext}">${escapeHtml(tr("practice.download", "Download my recording"))}</a></div><p class="muted">${escapeHtml(tr("practice.recordingPrivate", "Your recording stays on this device. It is never uploaded."))}</p>`;
    const progress = $(".take-progress", stage);
    const boxes = own.length ? own : $$("[data-take-check]", stage);
    const count = () => {
      const n = boxes.filter((b) => b.checked).length;
      const more =
        n < boxes.length
          ? tr("practice.addOneMore", "Try again and add one more.")
          : tr("practice.allChecked", "You did them all!");
      progress.textContent = n ? `${n} / ${boxes.length} ${tr("practice.checkedOff", "checked off.")} ${more}` : "";
    };
    for (const b of boxes) b.onchange = count;
    count();
    $("[data-again]", stage).addEventListener("click", startThink);
    // Optional: type what you said and the Language Lens shows which connecting words and sentences you used.
    if (!$(".say-type", card)) {
      const say = document.createElement("details");
      say.className = "accordion say-type no-print";
      say.innerHTML = `<summary><span>${escapeHtml(tr("stage.typeSaid", "Type what you said (optional)"))}</span></summary><div class="body"><label class="label" for="say-${card.dataset.task}">${escapeHtml(tr("stage.typeSaidLabel", "Write your answer the way you said it."))}</label><textarea id="say-${card.dataset.task}" rows="4" data-say-text></textarea></div>`;
      box.after(say);
      const area = $("[data-say-text]", say);
      area.value = store.get(`said:${card.dataset.task}`, "") || "";
      area.addEventListener("input", () => store.set(`said:${card.dataset.task}`, area.value));
      area.after(lens(card, area));
    }
  }
}

/* ---------- Language Lens: live, on-device feedback on writing (language-lens.js) ---------- */
function lens(task, area) {
  const info = taskInfo(task.dataset.task);
  const box = document.createElement("section");
  box.className = "lens no-print";
  box.setAttribute("aria-label", lt("title"));
  const live = document.createElement("p");
  live.className = "lens-next";
  live.setAttribute("aria-live", "polite");
  let timer;
  function draw() {
    const glossary = info.words?.length ? info.words : [];
    const r = analyzeWriting(area.value, { klu: info.klu, glossary });
    const groups = r.discourse.groups
      .map(
        (g) =>
          `<li class="${g.found.length ? "is-on" : ""}"><span class="lens-dot" aria-hidden="true"></span><span>${escapeHtml(lt(`g_${g.id}`))}</span><span class="lens-found" lang="en">${escapeHtml(g.found.length ? g.found.join(", ") : lt("none"))}</span></li>`,
      )
      .join("");
    const words = glossary
      .map((w) => `<li class="${r.word.used.includes(w) ? "is-on" : ""}" lang="en">${escapeHtml(w)}</li>`)
      .join("");
    box.innerHTML = `<h2 class="lens-title">${escapeHtml(lt("title"))} <span class="chip">${escapeHtml(info.klu)}</span></h2><p class="muted">${escapeHtml(lt("intro"))}</p>
<div class="lens-grid"><div><h3>${escapeHtml(lt("discourse"))}</h3><ul class="lens-groups">${groups}</ul></div>
<div><h3>${escapeHtml(lt("sentence"))}</h3><p>${escapeHtml(lt("sents").replace("{n}", r.sentences).replace("{avg}", r.sentence.avg))}</p><p>${escapeHtml(lt("joined").replace("{n}", r.sentence.joined))}</p></div>
${words ? `<div><h3>${escapeHtml(lt("word"))}</h3><ul class="lens-words">${words}</ul></div>` : ""}</div>
<h3>${escapeHtml(lt("nextTitle"))}</h3>`;
    live.textContent = nextStep(r, { klu: info.klu, l: uiLang() === "es" ? "es" : "en" });
    box.append(live);
  }
  area.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(draw, 300);
  });
  document.addEventListener("lp:lang", draw);
  draw();
  // Idea Architect (worlds/architect.js): the same draft as a structure the student can see, turn and tour. Loaded
  // only here, once the lens is on the page; practice works the same if it cannot load.
  import("./worlds/architect.js")
    .then((m) =>
      m.mountArchitect(box, area, {
        klu: info.klu,
        glossary: info.words?.length ? info.words : [],
        lang: () => (uiLang() === "es" ? "es" : "en"),
        speak: (t) => speech.speak(t, { lang: "en-US" }),
      }),
    )
    .catch(() => {});
  return box;
}


/* ---------- writing helpers: frames, word count, drafts on this device ---------- */
function writing(task) {
  const id = task.dataset.task;
  const area = $("[data-text]", task);
  const count = $("[data-count]", task);
  const min = Number(task.dataset.min);
  const max = Number(task.dataset.max);
  const orgFields = $$("[data-org]", task);
  const saved = store.get(`writing:${id}`, {}) || {};
  if (saved.text) area.value = saved.text;
  for (const f of orgFields) f.value = saved.org?.[f.dataset.org] || "";
  const save = () =>
    store.set(`writing:${id}`, { text: area.value, org: Object.fromEntries(orgFields.map((f) => [f.dataset.org, f.value])) });
  const update = () => {
    const n = area.value.trim() ? area.value.trim().split(/\s+/).length : 0;
    const status =
      n < min
        ? tr("practice.keepGoing", "Keep going.")
        : n > max
          ? tr("practice.tooLong", "That is more than the goal. Check that every sentence helps.")
          : tr("practice.inRange", "Right in the goal range.");
    count.textContent = `${n} ${tr("practice.words", "words")} (goal: ${min}–${max}). ${status}`;
  };
  area.addEventListener("input", () => {
    update();
    save();
  });
  for (const f of orgFields) f.addEventListener("input", save);
  // From plan to draft: each plan note becomes a sentence, in order, so the student revises instead of facing a blank
  // box. Nothing is invented: only the student's own words go in.
  const org = $(".organizer", task);
  if (org && orgFields.length) {
    const build = document.createElement("button");
    build.type = "button";
    build.className = "btn small secondary no-print";
    build.textContent = tr("stage.buildDraft", "Turn my plan into a first draft");
    const msg = document.createElement("p");
    msg.className = "muted no-print";
    msg.setAttribute("aria-live", "polite");
    build.addEventListener("click", () => {
      const notes = orgFields.map((f) => f.value.trim()).filter(Boolean);
      if (!notes.length) {
        msg.textContent = tr("stage.planFirst", "Write a few words in the plan first.");
        orgFields[0].focus();
        return;
      }
      const sentence = (t) => {
        const s = t.charAt(0).toUpperCase() + t.slice(1);
        return /[.!?]$/.test(s) ? s : `${s}.`;
      };
      const draft = notes.map(sentence).join(" ");
      area.value = area.value.trim() ? `${area.value.trim()}\n\n${draft}` : draft;
      update();
      save();
      area.focus();
      msg.textContent = tr("stage.draftMade", "Your plan is now a first draft. Join the ideas with connecting words like because, for example and however.");
    });
    org.append(build, msg);
  }
  for (const b of $$("[data-frame]", task)) {
    b.addEventListener("click", () => {
      const frame = b.dataset.frame;
      const start = area.selectionStart ?? area.value.length;
      const before = area.value.slice(0, start);
      const sep = before && !/\s$/.test(before) ? " " : "";
      area.value = `${before}${sep}${frame} ${area.value.slice(start)}`;
      const blank = area.value.indexOf("___", start);
      area.focus();
      if (blank >= 0) area.setSelectionRange(blank, blank + 3);
      update();
      save();
      toast(tr("practice.starterAdded", "Starter added. Replace ___ with your words."));
    });
  }
  // Academic connector chips: 1-tap WIDA discourse builders inserted directly at the cursor.
  const connWrap = document.createElement("div");
  connWrap.className = "lp-connectors no-print";
  const connectors = ["First,", "Next,", "Because", "For example,", "In addition,", "However,", "Finally,"];
  connWrap.innerHTML = `<span class="lp-connectors-label">${escapeHtml(uiLang() === "es" ? "Conectores académicos (toca para agregar):" : "Power connectors (tap to add):")}</span>${connectors.map((c) => `<button type="button" class="lp-conn-chip" data-conn="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("")}`;
  for (const cb of $$("[data-conn]", connWrap)) {
    cb.addEventListener("click", () => {
      const word = cb.dataset.conn;
      const start = area.selectionStart ?? area.value.length;
      const before = area.value.slice(0, start);
      const sep = before && !/\s$/.test(before) ? " " : "";
      area.value = `${before}${sep}${word} ${area.value.slice(start)}`;
      area.focus();
      update();
      save();
    });
  }
  area.before(connWrap);

  // Keep a copy: a plain-text file with the prompt, the plan and the writing. Made on the device; nothing is sent.
  const dl = document.createElement("button");
  dl.type = "button";
  dl.className = "btn small secondary no-print";
  dl.textContent = tr("practice.downloadWriting", "Download my writing");
  dl.addEventListener("click", () => {
    const prompt = $(".q-stem", task)?.textContent.trim() || "";
    const plan = orgFields
      .map((f) => `${task.querySelector(`label[for="${f.id}"]`)?.textContent.trim() || "Plan"}: ${f.value.trim()}`)
      .join("\n");
    const text = `${prompt}\n\n${plan}\n\n${area.value.trim()}\n`;
    download(`my-writing-${id}.txt`, text, "text/plain");
  });
  count.after(dl);
  dl.after(lens(task, area));
  document.addEventListener("lp:lang", update);
  update();
}
