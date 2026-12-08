// Practice engine for every set page. The page is complete without this script (all items listed, printable);
// this adds: student mode (one item per screen, progress, calm feedback), teacher view (answer key and notes),
// project view, listening audio (device voice), local-only speaking recorder, writing helpers.
import { analyzeWriting, LENS_TEXT, nextStep } from "./language-lens.js";
import { mountCoach } from "./coach-stage.js";
import { $, $$, download, escapeHtml, readJson, speech, store, toast, tr, uiLang } from "./lib.js";

const root = document.documentElement;
const app = $("[data-practice]");
const data = readJson("set-data");
const taskInfo = (id) => data?.tasks?.find((t) => t.id === id) || { klu: "Inform", checklist: [] };
const lt = (k) => LENS_TEXT[k][uiLang() === "es" ? "es" : "en"];
if (app && data) init();

function init() {
  const kind = app.dataset.practice;
  const steps = $$(".items > li", app);
  let mode = "student";
  let index = 0;
  const firstTry = new Map(); // item id -> correct on first try
  const answered = new Set();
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
        ? `<h2>${escapeHtml(tr("practice.done", "You finished this set."))}</h2><p class="stat">${right} / ${total}</p><p class="lp-done-growth">${escapeHtml(growthLine)}</p><p>${escapeHtml(tr("practice.firstTry", "Right on the first try. Every question you tried again counts as practice too."))}</p>`
        : `<h2>${escapeHtml(tr("practice.done", "You finished this set."))}</h2><p class="lp-done-growth">${escapeHtml(growthLine)}</p><p>${escapeHtml(tr("practice.checkNext", "Look back at your checklist. Which part will you practice next time?"))}</p>`);
    const doneCoach = mountCoach($("[data-done-coach]", done), { domain: kind, progress: 100, mood: "celebrate" });
    doneCoach.setMessage(uiLang() === "es" ? "¡Excelente trabajo!" : "Awesome work!");
    store.remove(`pos:${data.id}`);
    const again = document.createElement("button");
    again.type = "button";
    again.className = "btn";
    again.textContent = tr("practice.restart", "Practice again");
    again.addEventListener("click", restart);
    done.append(again);
    store.set(`done:${data.id}`, data.items ? { at: Date.now(), right, total } : { at: Date.now() });
    window.dispatchEvent(new CustomEvent("lp:set-done", { detail: { id: data.id } }));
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
  function restart() {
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

  /* ---------- multiple choice ---------- */
  if (data.items) {
    const byId = new Map(data.items.map((it) => [it.id, it]));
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
        coach.setMood("right");
        coachSay("Nice work! You used the evidence to find it.", "¡Buen trabajo! Usaste la evidencia para encontrarla.");
      } else {
        btn.classList.add("wrong");
        btn.disabled = true;
        fb.className = "feedback wrong";
        const tip =
          kind === "listening"
            ? uiLang() === "es"
              ? "Pista: vuelve a escuchar a 0.8× y busca quién habla o qué pasó primero."
              : "Strategy hint: Replay at 0.8× speed and listen for key clue words."
            : uiLang() === "es"
              ? "Pista: vuelve al texto y busca la oración que tiene la palabra clave de la pregunta."
              : "Strategy hint: Look back at the text for the sentence with the key word from the question.";
        fb.innerHTML = `<strong>${escapeHtml(tr("practice.notQuite", "Not quite."))}</strong> ${escapeHtml(choice.why)} <span>${escapeHtml(tr("practice.tryAgain", "Try again"))}.</span><details class="lp-strategy-hint"><summary>${escapeHtml(uiLang() === "es" ? "Ver pista de estrategia" : "Need a strategy hint?")}</summary><p>${escapeHtml(tip)}</p></details>`;
        coach.setMood("retry");
        coachSay("Not yet — read the clue and try another choice!", "Todavía no: lee la pista e intenta otra opción.");
        fb.querySelector(".lp-strategy-hint")?.addEventListener("toggle", (ev) => {
          if (ev.target.open) {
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

  /* ---------- listening ---------- */
  if (kind === "listening") {
    const playBtn = $("[data-play]", app);
    const speed = $("[data-speed]", app);
    const lines = $$(".transcript .line", app);
    const transcript = $("[data-transcript]", app);
    let playing = false;
    if (!speech.supported) {
      $("[data-no-speech]", app).hidden = false;
      playBtn.disabled = true;
      transcript.open = true;
    }
    const label = (key, en) => {
      playBtn.querySelector("[data-i18n]").textContent = tr(key, en);
    };
    playBtn?.addEventListener("click", () => {
      if (playing) {
        speech.stop();
        return;
      }
      playing = true;
      coach.setMood("listening");
      coach.setTalking(true);
      coachSay("Listen closely — you can replay as many times as you want.", "Escucha con atención: puedes volver a escucharlo cuantas veces quieras.");
      label("practice.stop", "Stop");
      const chunks = data.script.map((l, i) => ({ text: `${l.speaker}. ${l.text}`, el: lines[i] }));
      speech.speakChunks(chunks, {
        rate: Number(speed.value),
        onChunk: (c) => {
          for (const l of lines) l.classList.remove("speaking-now");
          c.el?.classList.add("speaking-now");
        },
        onDone: () => {
          playing = false;
          coach.setTalking(false);
          coach.setMood("ready");
          for (const l of lines) l.classList.remove("speaking-now");
          label("practice.replay", "Play again");
        },
      });
    });
    transcript?.addEventListener("toggle", () => {
      $("summary [data-i18n]", transcript).textContent = transcript.open ? tr("practice.hideTranscript", "Hide the words") : tr("practice.transcript", "Show the words");
    });
  }

  /* ---------- speaking ---------- */
  for (const box of $$("[data-recorder]", app)) recorder(box);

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

/* ---------- speaking recorder: think time -> record -> play back. Audio never leaves the page. ---------- */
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
  box.innerHTML = `<div class="btn-row"><button type="button" class="btn secondary small" data-hear>${escapeHtml(tr("read.listen", "Listen"))}</button><button type="button" class="btn small" data-begin>${escapeHtml(tr("practice.start", "Start"))}</button></div><div class="rec-stage" aria-live="polite"></div>`;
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
    stage.innerHTML = `<p class="label">${escapeHtml(tr("practice.think", "Think time"))}</p><p class="countdown" data-left>${left}</p><button type="button" class="btn small secondary" data-ready>${escapeHtml(tr("practice.skipThink", "I'm ready"))}</button>`;
    $("[data-ready]", stage).addEventListener("click", startRecording);
    timer = setInterval(() => {
      left -= 1;
      const el = $("[data-left]", stage);
      if (el) el.textContent = String(left);
      if (left <= 0) startRecording();
    }, 1000);
  }
  async function startRecording() {
    clear();
    if (!canRecord) {
      stage.innerHTML = `<p>Recording is not available on this device. Say your answer out loud to a partner or to yourself, then open the sample answers.</p>`;
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      stage.innerHTML = `<p>The microphone is turned off for this site. You can still say your answer out loud, then compare it with the sample answers.</p>`;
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
    stage.innerHTML = `<p><span class="rec-dot" aria-hidden="true"></span> Recording… <span class="countdown" data-elapsed>0</span> / ${respond}s</p><button type="button" class="btn small" data-stop>${escapeHtml(tr("practice.stop", "Stop"))}</button>`;
    $("[data-stop]", stage).addEventListener("click", stop);
    $("[data-stop]", stage).focus();
    timer = setInterval(() => {
      elapsed += 1;
      const el = $("[data-elapsed]", stage);
      if (el) el.textContent = String(elapsed);
      // A gentle limit: recording stops a little after the suggested time so nobody is cut off mid-sentence.
      if (elapsed >= respond + 15) stop();
    }, 1000);
  }
  function stop() {
    clear();
    if (rec && rec.state !== "inactive") rec.stop();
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
    stage.innerHTML = `<ol class="takes">${rows}</ol>${compare}${list}<p class="take-progress" aria-live="polite"></p><div class="btn-row"><button type="button" class="btn small" data-again>${escapeHtml(tr("practice.tryAgain", "Try again"))}</button><a class="btn small secondary" href="${latest.url}" download="my-answer-${card.dataset.task}-try${tryNo}.${latest.ext}">${escapeHtml(tr("practice.download", "Download my recording"))}</a></div><p class="muted">${escapeHtml(tr("practice.recordingPrivate", "Your recording stays on this device. It is never uploaded."))}</p>`;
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
