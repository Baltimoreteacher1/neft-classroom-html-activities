// The mission runner. It owns one mission at a time, the support ladder, the
// evidence it writes, and nothing else.

import { MISSIONS, MISSIONS_BY_ID, VOCAB, missionAvailable, resolveStep } from "./content.js";
import { addJournal, addPhone, recordEvidence, setProgress } from "./store.js";

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const normalize = (text) =>
  String(text)
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9$'. ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const wordCount = (text) => (text.trim() ? text.trim().split(/\s+/).length : 0);

const DETECT = {
  choice: /brand|bulk|bag|flour|plan [abc]|i (will|'ll) (buy|take|recommend)/i,
  reason: /because|since|so that|which is cheaper/i,
  next: /next|tomorrow|week|again|will order|plan to/i,
  what: /festival/i,
  when: /saturday|10|a\.m\.|morning|time/i,
  where: /market|square|boardwalk|pier|café|cafe/i,
  why: /because|so that|enjoy|music|food|art|friend/i,
  order: /first|then|after|last|next|1890|1955|1962/i,
  sources: /log|newspaper|record|source/i,
  today: /today|now|festival|still/i,
  number: /\d/,
  counter: /but|however|although|some people|others|even though/i,
  food: /rice|bean|butter|plate|price|dollar|\$/i,
};

export function createSession({ state, view, onSave }) {
  let mission = null;
  let stepIndex = 0;
  let tier = 0;
  let misses = 0;
  let supportUsed = 0;
  let stepStart = 0;
  let solved = false;
  let micBusy = false;

  const band = () => state.profile.band;
  const rate = () => state.settings.rate;

  function save() {
    onSave?.();
  }

  function setSpeakerLine(npcId, line) {
    view.setSpeaker(npcId, line);
  }

  function missionIntro(m) {
    const npc = m.npc;
    return npc;
  }

  function announceObjective() {
    if (!mission) {
      view.setObjective("Choose a mission to begin.");
      return;
    }
    const stepLabel = stepIndex + 1;
    view.setObjective(`${mission.title} · step ${stepLabel} of ${mission.steps.length}`);
  }

  function open(missionId) {
    const m = MISSIONS_BY_ID[missionId];
    if (!m) return;
    mission = m;
    const existing = state.progress[m.id];
    stepIndex = existing?.status === "active" ? Math.min(existing.step || 0, m.steps.length - 1) : 0;
    misses = 0;
    supportUsed = 0;
    if (existing?.status !== "done") setProgress(state, m.id, { status: "active", step: stepIndex });
    state.flags.lastMission = m.id;
    view.setSpeaker(m.npc, m.hook);
    view.showPanel();
    save();
    renderStep();
  }

  function currentStep() {
    if (!mission) return null;
    return resolveStep(mission.steps[stepIndex], band());
  }

  function wordsFor(step) {
    return (step.words || []).map((key) => ({ key, ...VOCAB[key] })).filter((w) => w.word);
  }

  function renderStep() {
    if (!mission) return;
    const step = currentStep();
    if (!step) return finish();
    solved = false;
    tier = 0;
    misses = 0;
    supportUsed = 0;
    stepStart = Date.now();
    view.closeLens?.();
    announceObjective();

    const total = mission.steps.length;
    const kindLabel = {
      listen: "Listen",
      read: "Read",
      choose: "Choose",
      speak: "Speak",
      write: "Write",
      math: "Work it out",
      sequence: "Put in order",
      multi: "Choose all",
    }[step.type] || "Step";

    view.setStage(
      `<div class="step-head">
         <p class="kicker">${escapeHtml(kindLabel)} · step ${stepIndex + 1} of ${total} · ${escapeHtml(mission.language)}</p>
         <h2 id="stage-title">${escapeHtml(mission.title)}</h2>
       </div>
       ${step.text ? `<blockquote class="reading">${escapeHtml(step.text)}</blockquote>` : ""}
       <p class="prompt">${escapeHtml(step.prompt || "")}</p>
       <div class="stage-extra" id="stage-extra"></div>
       <div class="feedback" id="feedback" role="status" aria-live="polite"></div>
       <div class="support" id="support" hidden></div>`,
      step,
    );

    view.setTools([
      step.say ? { id: "hear", label: "Hear it again", icon: "speaker" } : null,
      { id: "help", label: "Need help?", icon: "help" },
      { id: "lens", label: "Word help", icon: "book", count: wordsFor(step).length },
    ].filter(Boolean));

    buildReply(step);

    // Entering and Emerging profiles start with support already visible: a word
    // bank at level 2, words plus the frame at level 1. That support is recorded
    // as used evidence, not hidden from the teacher.
    const preTeach = state.profile.level <= 1 ? 2 : state.profile.level === 2 ? 1 : 0;
    for (let i = 0; i < preTeach; i += 1) showSupport(true);

    if (step.say) {
      if (state.settings.voice) view.speak(step.say, { rate: rate() });
      renderHearSummary(step);
    }
  }

  function renderHearSummary(step) {
    const extra = document.getElementById("stage-extra");
    if (!extra) return;
    if (step.type === "listen") {
      extra.innerHTML = `<p class="listen-hint">The message plays once. Use <strong>Hear it again</strong> as often as you need.</p>`;
    }
  }

  function buildReply(step) {
    let html = "";
    switch (step.type) {
      case "listen":
      case "read":
        html = optionsHtml(step);
        break;
      case "multi": {
        const options = step.options || [];
        html = `<fieldset class="choices multi"><legend class="sr-only">Choose all that apply</legend>${options
          .map(
            (option, i) =>
              `<label class="choice"><input type="checkbox" name="multi" value="${i}" /><span>${escapeHtml(option)}</span></label>`,
          )
          .join("")}</fieldset>
          <div class="reply-actions"><button class="btn primary" id="check">Check my answer</button></div>`;
        break;
      }
      case "choose":
        html = `<div class="choices">${(step.options || [])
          .map(
            (option, i) =>
              `<button class="choice" data-choose="${i}"><span>${escapeHtml(option.text)}</span></button>`,
          )
          .join("")}</div>`;
        break;
      case "speak":
        html = speakHtml(step);
        break;
      case "math":
        html = `<div class="math-row">
            <label for="math-answer">${escapeHtml(step.prompt2 || "Your answer")}</label>
            <div class="math-input"><span aria-hidden="true">${escapeHtml(step.unit || "$")}</span><input id="math-answer" inputmode="decimal" autocomplete="off" /></div>
          </div>
          <div class="reply-actions"><button class="btn primary" id="check">Check</button></div>`;
        break;
      case "write":
        html = writeHtml(step);
        break;
      case "sequence": {
        html = `<ol class="sequence" id="sequence">${(step.items || [])
          .map(
            (item, i) =>
              `<li><span class="seq-text">${escapeHtml(item)}</span>
                 <span class="seq-buttons"><button class="btn ghost small" data-move="up" data-index="${i}" aria-label="Move ${escapeHtml(item)} up">↑</button>
                 <button class="btn ghost small" data-move="down" data-index="${i}" aria-label="Move ${escapeHtml(item)} down">↓</button></span></li>`,
          )
          .join("")}</ol>
          <div class="reply-actions"><button class="btn primary" id="check">Check the order</button></div>`;
        break;
      }
      default:
        html = `<p class="muted">This step has no input yet.</p>`;
    }
    const reply = view.setReply(html);
    bindReply(step, reply);
  }

  function optionsHtml(step) {
    return `<div class="choices">${(step.options || [])
      .map((option, i) => `<button class="choice" data-option="${i}">${escapeHtml(option)}</button>`)
      .join("")}</div>`;
  }

  function speakHtml(step) {
    return `<div class="speak-box">
      <label class="sr-only" for="say">Your sentence</label>
      <textarea id="say" rows="3" placeholder="Type your sentence…" autocomplete="off"></textarea>
      <div class="reply-actions">
        <button class="btn primary" id="check">Say it</button>
        ${view.canListen() ? `<button class="btn" id="mic" title="Speak your answer">🎙 Use my voice</button>` : ""}
      </div>
      <p class="muted small" id="mic-status" role="status"></p>
    </div>`;
  }

  function writeHtml(step) {
    const min = step.minWords || 12;
    return `<div class="write-box">
      <label class="sr-only" for="draft">Your writing</label>
      <textarea id="draft" rows="6" placeholder="Write here…" autocomplete="off"></textarea>
      <div class="write-meta"><span id="wc">0 words</span><span>Target: ${min}+ words</span></div>
      <div class="reply-actions"><button class="btn primary" id="check">Check my writing</button></div>
    </div>`;
  }

  function bindReply(step, reply) {
    if (!reply) return;
    reply.querySelectorAll("[data-option]").forEach((button) => {
      button.addEventListener("click", () => {
        if (solved) return;
        const index = Number(button.dataset.option);
        submitChoice(step, index, button);
      });
    });
    reply.querySelectorAll("[data-choose]").forEach((button) => {
      button.addEventListener("click", () => {
        if (solved) return;
        const index = Number(button.dataset.choose);
        submitChoose(step, index, button);
      });
    });
    reply.querySelector("#check")?.addEventListener("click", () => {
      if (solved) return;
      if (step.type === "multi") submitMulti(step);
      else if (step.type === "math") submitMath(step);
      else if (step.type === "sequence") submitSequence(step);
      else if (step.type === "speak") submitSpeak(step, "typed");
      else if (step.type === "write") submitWrite(step);
    });
    reply.querySelector("#mic")?.addEventListener("click", () => startMic(step));
    const textarea = reply.querySelector("#say") || reply.querySelector("#draft");
    if (textarea) {
      textarea.focus({ preventScroll: true });
      textarea.addEventListener("keydown", (event) => {
        if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
          event.preventDefault();
          step.type === "speak" ? submitSpeak(step, "typed") : submitWrite(step);
        }
      });
      const counter = reply.querySelector("#wc");
      if (counter) {
        textarea.addEventListener("input", () => {
          counter.textContent = `${wordCount(textarea.value)} words`;
        });
      }
    }
    reply.querySelectorAll("[data-move]").forEach((button) => {
      button.addEventListener("click", () => {
        const list = reply.querySelector("#sequence");
        const index = Number(button.dataset.index);
        const swap = button.dataset.move === "up" ? index - 1 : index + 1;
        if (!list || swap < 0 || swap >= list.children.length) return;
        const node = list.children[index];
        if (button.dataset.move === "up") list.insertBefore(node, list.children[swap]);
        else list.insertBefore(list.children[swap], node);
        [...list.querySelectorAll("[data-move]")].forEach((b) => {
          b.disabled = false;
        });
        const items = [...list.children];
        const first = items[0]?.querySelector('[data-move="up"]');
        const last = items[items.length - 1]?.querySelector('[data-move="down"]');
        if (first) first.disabled = true;
        if (last) last.disabled = true;
        view.speak(list.children[index].textContent.trim(), { rate: rate() });
      });
    });
  }

  function markSupport(used) {
    if (used > supportUsed) supportUsed = used;
  }

  function showSupport(quiet = false) {
    tier = Math.min(3, tier + 1);
    markSupport(tier);
    const step = currentStep();
    const box = document.getElementById("support");
    if (!box) return;
    box.hidden = false;
    const model = step.model || step.supports?.model;
    const frame = step.frame || step.supports?.frame;
    const lens = wordsFor(step);
    if (tier === 1) {
      box.innerHTML = `<p class="support-title">A clue</p><p>${escapeHtml(step.supports?.clue || "Read the prompt again and name the most important word.")}</p>`;
    } else if (tier === 2) {
      box.innerHTML = `<p class="support-title">Words that help</p><p>The Language Lens below shows ${lens.length} word${
        lens.length === 1 ? "" : "s"
      } with a plain meaning. Tap one to hear it.</p>`;
      view.openLens(lens);
    } else {
      box.innerHTML = `<p class="support-title">A frame and a model</p>
        ${frame ? `<p class="frame">${escapeHtml(frame)}</p>` : ""}
        ${model ? `<p class="model">“${escapeHtml(model)}”</p><button class="btn ghost small" id="hear-model">Hear the model</button>` : ""}
        <p class="muted small">Use the idea, not the exact words.</p>`;
      box.querySelector("#hear-model")?.addEventListener("click", () => view.speak(model, { rate: rate() }));
      view.openLens(lens);
      if (state.settings.voice && model) view.speak(model, { rate: rate() });
    }
    if (!quiet) view.focusSupport();
  }

  function handleTool(id) {
    const step = currentStep();
    if (!step) return;
    if (id === "hear" && step.say) {
      markSupport(1);
      view.speak(step.say, { rate: rate() });
    }
    if (id === "help") showSupport(false);
    if (id === "lens") {
      markSupport(2);
      view.openLens(wordsFor(step));
    }
  }

  function fail(feedbackHtml, extra = {}) {
    misses += 1;
    view.feedback(feedbackHtml, "warn");
    if (misses >= 2 && tier < 2) showSupport();
    recordEvidence(state, {
      missionId: mission.id,
      missionTitle: mission.title,
      stepId: currentStep().id,
      domain: currentStep().domain,
      fn: mission.use,
      outcome: "incomplete",
      support: Math.max(tier, supportUsed),
      text: extra.text || "",
    });
    save();
  }

  function pass(feedbackHtml, extra = {}) {
    solved = true;
    const step = currentStep();
    const independent = Math.max(tier, supportUsed) === 0;
    view.feedback(feedbackHtml, "good");
    recordEvidence(state, {
      missionId: mission.id,
      missionTitle: mission.title,
      stepId: step.id,
      domain: step.domain,
      fn: mission.use,
      outcome: "success",
      support: Math.max(tier, supportUsed),
      text: extra.text || "",
      transfer: Boolean(step.transfer),
      confidence: extra.confidence || "observed",
    });
    if (extra.text && step.domain !== "reading") {
      addJournal(state, extra.text, `${mission.title} · ${mission.use}`, mission.id);
    }
    if (independent) state.coins += 1;
    setProgress(state, mission.id, { step: Math.min(stepIndex + 1, mission.steps.length - 1) });
    save();
    view.afterPass({
      words: wordsFor(step),
      onNext: () => nextStep(),
      isLast: stepIndex >= mission.steps.length - 1,
    });
  }

  function nextStep() {
    if (!mission) return;
    if (stepIndex >= mission.steps.length - 1) return finish();
    stepIndex += 1;
    setProgress(state, mission.id, { step: stepIndex });
    renderStep();
    save();
  }

  function submitChoice(step, index, button) {
    const correct = Number(step.answer) === index;
    if (correct) {
      button.classList.add("correct");
      button.setAttribute("aria-pressed", "true");
      pass(
        `<strong>${escapeHtml(step.feedback?.right || "Correct.")}</strong>`,
        { text: step.options?.[index] ?? "" },
      );
    } else {
      button.classList.add("wrong");
      button.disabled = false;
      fail(`<strong>${escapeHtml(step.feedback?.wrong || "Not yet. Read the prompt again.")}</strong>`);
    }
  }

  function submitChoose(step, index, button) {
    const option = step.options[index];
    if (option.ok) {
      button.classList.add("correct");
      pass(`<strong>${escapeHtml(step.feedback?.right || "Good.")}</strong>`, { text: option.text });
    } else {
      button.classList.add("wrong");
      fail(
        `<strong>${escapeHtml(option.why || step.feedback?.wrong || "Not the best choice yet.")}</strong>`,
        { text: option.text },
      );
    }
  }

  function submitMulti(step) {
    const checked = [...document.querySelectorAll('input[name="multi"]:checked')].map((i) => Number(i.value));
    const answer = step.answer || [];
    const missing = answer.filter((i) => !checked.includes(i));
    const extra = checked.filter((i) => !answer.includes(i));
    if (!missing.length && !extra.length) {
      const text = checked.map((i) => step.options[i]).join(", ");
      pass(`<strong>${escapeHtml(step.feedback?.right || "Correct.")}</strong>`, { text });
      return;
    }
    const message = missing.length
      ? step.feedback?.missing || "You left something out."
      : step.feedback?.extra || "One of your choices does not belong.";
    fail(`<strong>${escapeHtml(message)}</strong>`);
  }

  function submitMath(step) {
    const input = document.getElementById("math-answer");
    const value = Number.parseFloat(String(input?.value || "").replace(/[^0-9.]/g, ""));
    const answer = Number(step.answer);
    if (Number.isFinite(value) && Math.abs(value - answer) < 0.011) {
      pass(`<strong>${escapeHtml(step.feedback?.right || "Correct.")}</strong>`, { text: `$${value.toFixed(2)}` });
    } else {
      fail(`<strong>${escapeHtml(step.feedback?.wrong || "Check your work and try again.")}</strong>`);
    }
  }

  function submitSequence(step) {
    const list = document.getElementById("sequence");
    if (!list) return;
    const order = [...list.children].map((li) => li.querySelector(".seq-text").textContent.trim());
    const correct = step.items || [];
    const ok = order.every((text, i) => text === correct[i]);
    if (ok) pass(`<strong>${escapeHtml(step.feedback?.right || "In order.")}</strong>`, { text: order.join(" → ") });
    else fail(`<strong>${escapeHtml(step.feedback?.wrong || "The order is not right yet.")}</strong>`);
  }

  function matchGroups(text, groups) {
    const normalized = normalize(text);
    return groups.filter((group) => !group.words.some((word) => normalized.includes(normalize(word))));
  }

  async function startMic(step) {
    if (micBusy) return;
    micBusy = true;
    const status = document.getElementById("mic-status");
    if (status) status.textContent = "Listening… say your sentence, then pause.";
    const result = await view.listen();
    micBusy = false;
    if (!status) return;
    if (result.error) {
      status.textContent =
        result.error === "unsupported"
          ? "This browser has no speech input. Type your sentence instead."
          : "I did not catch that. You can try again or type your sentence.";
      return;
    }
    const field = document.getElementById("say");
    if (field) field.value = result.text;
    status.textContent = `I heard: “${result.text}”`;
    submitSpeak(step, "speech", result.confidence);
  }

  function submitSpeak(step, source = "typed", confidence = 1) {
    const field = document.getElementById("say");
    const text = (field?.value || "").trim();
    if (!text) {
      view.feedback("Write or say one sentence first.", "warn");
      return;
    }
    const missing = matchGroups(text, step.groups || []);
    if (!missing.length) {
      pass(`<strong>${escapeHtml(step.feedback?.right || "That works.")}</strong>`, {
        text,
        confidence: source === "speech" && confidence < 0.7 ? "uncertain" : "observed",
      });
      return;
    }
    const first = missing[0];
    const message = step.feedback?.partial?.[first.label] || `Add this: ${first.label}.`;
    fail(`<strong>${escapeHtml(message)}</strong>`, { text });
  }

  function submitWrite(step) {
    const field = document.getElementById("draft");
    const text = (field?.value || "").trim();
    const min = Number(step.minWords) || 12;
    if (wordCount(text) < Math.ceil(min * 0.6)) {
      view.feedback(`Write a little more. Aim for ${min} words so your idea is complete.`, "warn");
      return;
    }
    const results = (step.rubric || []).map((item) => {
      const detector = DETECT[item.id];
      const found = detector ? detector.test(text) : true;
      return { ...item, found };
    });
    const must = (step.must || []).every((word) => normalize(text).includes(normalize(word)));
    const foundAll = results.every((item) => item.found) && must;
    const checklist = `<ul class="rubric">${results
      .map(
        (item) =>
          `<li class="${item.found ? "ok" : "todo"}">${item.found ? "✓" : "○"} ${escapeHtml(item.label)}${
            item.found ? "" : ` <span class="muted small">${escapeHtml(item.hint || "")}</span>`
          }</li>`,
      )
      .join("")}</ul>`;
    if (foundAll && wordCount(text) >= min * 0.6) {
      pass(`<strong>${escapeHtml(step.feedback?.right || "This answers the task.")}</strong>${checklist}`, {
        text,
      });
      return;
    }
    const hasMust = must;
    if (!hasMust) {
      view.feedback(
        `<strong>One key word is missing.</strong> Use “because” to attach your reason.${checklist}`,
        "warn",
      );
    } else {
      view.feedback(`<strong>Your draft is close. Add the missing part.</strong>${checklist}`, "warn");
    }
    misses += 1;
    if (misses >= 2 && tier < 2) showSupport();
    recordEvidence(state, {
      missionId: mission.id,
      missionTitle: mission.title,
      stepId: currentStep().id,
      domain: "writing",
      fn: mission.use,
      outcome: "incomplete",
      support: Math.max(tier, supportUsed),
      text,
    });
    save();
  }

  function finish() {
    if (!mission) return;
    const wasDone = state.progress[mission.id]?.status === "done";
    const stepTotal = mission.steps.length;
    const independentSteps = state.evidence.filter(
      (ev) => ev.missionId === mission.id && ev.outcome === "success" && ev.support === 0,
    ).length;
    setProgress(state, mission.id, { status: "done", step: stepTotal, doneAt: Date.now() });
    if (!wasDone) {
      state.coins += 5;
      state.relations[mission.npc] = (state.relations[mission.npc] || 0) + 1;
      addPhone(
        state,
        mission.npc,
        mission.campaign === "Festival of Cultures"
          ? "The festival team loved your work. One more thing when you have a minute?"
          : "Thank you. That solved my problem. Come back any time.",
      );
      if (mission.id === "missing-8") state.flags.cakeBaked = true;
      if (mission.id === "kai-poster") state.flags.posterUp = true;
    }
    save();
    const next = mission.next ? MISSIONS_BY_ID[mission.next] || null : null;
    view.complete({
      mission,
      independent: independentSteps,
      steps: stepTotal,
      next,
      hasNext: Boolean(next && missionAvailable(next, state)),
      onNext: () => next && open(next.id),
      onAgain: () => open(mission.id),
    });
  }

  return {
    open,
    handleTool,
    getMission: () => mission,
    getStepIndex: () => stepIndex,
    stop() {
      mission = null;
    },
    close() {
      if (mission) {
        view.hidePanel();
      }
    },
  };
}
