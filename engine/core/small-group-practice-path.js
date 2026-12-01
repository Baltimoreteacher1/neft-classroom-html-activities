// Practice path — everything a student does after "Learn it" in a small-group
// studio: Practice together → On my own → Check → Challenge.
//
// Reads `launch.practice`, which the generators copy from the authored
// data/small-group-practice/<lesson>.json (contract:
// docs/specs/small-group-practice-v1.md). It speaks the same visual language as
// the Build section (Problem box → figure → numbered steps → Answer box) so the
// lesson reads as one continuous page of mathematics.
//
// It replaces practice stamped from topic templates (`parallelPractice`), which
// in a median lesson opened with "Add all values", and the panels stacked
// around it — strategy pickers, a readiness pulse, a level ladder, a consensus
// protocol, a coach — that put six or more buttons on every problem.

import { missCoach } from "./copy-dictionary.js";
import { mathHtml } from "./small-group-build-figure-kit.js";
import {
  figure,
  isAccepted,
  label,
  line,
  revealButton,
  workedStep,
} from "./small-group-build-section.js";
import { makePulse } from "./small-group-engagement.js";
import { diagnoseAnswer, hintLadder, supportLevel } from "./small-group-feedback.js";
import { manipulativeFor } from "./small-group-manipulatives.js";
import { canBuildRatioTable, ratioTableBuilder } from "./small-group-ratio-builder.js";
import { taskStepper } from "./small-group-task-stepper.js";
import {
  biHtml,
  celebrate,
  el,
  esc,
  esLane,
  framesRow,
  sectionHeading,
  speak,
} from "./small-group-ui.js";

/** Plain text of a field in the student's language lane, for read-aloud. */
const spoken = (en, es) => (es && esLane() ? es : en).replace(/\{(\d+)\/(\d+)\}/g, "$1/$2");

function readButton(text, lang) {
  const read = el("button", "btn ghost sgp-read", "🔊 Read it to me");
  read.type = "button";
  read.setAttribute("aria-pressed", "false");
  read.addEventListener("click", () => speak(text, read, lang));
  return read;
}

function problemBox(it) {
  const box = el("div", "sgb-problem sgp-problem");
  const head = el("div", "sgp-problem-head");
  head.innerHTML = label("Problem");
  head.appendChild(
    readButton(spoken(it.problem, it.problemEs), esLane() && it.problemEs ? "es-US" : "en-US"),
  );
  box.append(head, el("p", null, line(it.problem, it.problemEs)));
  return box;
}

function cardTitle(text, lesson) {
  const h = el("h3", "sgb-title", esc(text));
  if (lesson) h.appendChild(el("span", "sgp-lesson", `Lesson ${esc(lesson)}`));
  return h;
}

/** The worked solution, folded until the student asks for it (or the check closes). */
function solution(it) {
  if (!Array.isArray(it.steps) || !it.steps.length) return null;
  const wrap = el("div", "sgp-solution");
  wrap.hidden = true;
  wrap.innerHTML = label("The steps");
  const list = el("ol", "sgb-steps");
  it.steps.forEach((s, i) => list.appendChild(workedStep(s, i)));
  wrap.appendChild(list);
  if (!it.choices)
    wrap.appendChild(
      el("div", "sgb-answer", `${label("Answer")}<p>${line(it.answer, it.answerEs)}</p>`),
    );
  return wrap;
}

/** Tally + telemetry hook shared by every graded problem. */
function scorer({ tally, events, standard }) {
  return {
    add() {
      tally.total++;
    },
    attempt(it, correct, response, choiceIndex = null) {
      events.onAttempt?.({
        correct,
        response,
        choiceIndex,
        item: { stem: it.problem, _standard: standard },
      });
    },
    hint() {
      events.onHint?.();
    },
    solved() {
      tally.solved++;
      events.onSolved?.();
      tally.update();
    },
  };
}

/**
 * One problem with an answer box (or choices), Check, Hint and the worked steps.
 * mode "own"     — hint any time; "Show the steps" after a miss.
 * mode "check"   — first try is recorded; hint after a miss; steps once answered.
 * mode "stretch" — like own, never counted toward progress.
 */
/**
 * Rotating leads for a correct answer, carried over from the practice renderer
 * this path replaced. The reason is in that file's own words: a student working
 * a long set read the identical sentence every time, and "praise that never
 * varies stops reading as a response to what the student did and starts reading
 * as machinery". This path had regressed to one fixed "Correct." for every
 * right answer in the session.
 *
 * The voice rule is unchanged: name the METHOD working, never rate the child.
 * Rotation is a plain counter rather than Math.random, so successive corrects
 * walk the list in order — no two in a row repeat, and the sequence is
 * deterministic for tests and for a replayed session.
 */
export const CORRECT_LEADS = [
  ["Your reasoning landed.", "\u00A1Tu razonamiento dio en el blanco!"],
  ["That's your method working.", "As\u00ED funciona tu m\u00E9todo."],
  ["Clean thinking \u2014 it held up.", "Pensamiento claro: se sostuvo."],
  ["You checked it, and it checks out.", "Lo comprobaste, y cuadra."],
  ["Right \u2014 and you could explain why.", "Correcto, y podr\u00EDas explicar por qu\u00E9."],
  ["Solid step. Keep that strategy.", "Paso s\u00F3lido. Conserva esa estrategia."],
];
let correctLeadCursor = 0;
/** Exported as a test seam: a deterministic rotation can only be proved by walking it. */
export const correctLead = () => {
  const [en, es] = CORRECT_LEADS[correctLeadCursor % CORRECT_LEADS.length];
  correctLeadCursor += 1;
  return `\u2705 <b>${biHtml(en, es)}</b>`;
};
/** Test seam: a deterministic sequence is only deterministic from a known start. */
export const resetCorrectLeads = () => {
  correctLeadCursor = 0;
};

/**
 * Table check — the show-me rhythm for a teacher-led table, also carried over
 * from the replaced renderer. Every third live solve in a section, the
 * just-finished card grows a group prompt: notebooks up, first steps visible.
 *
 * It rides INSIDE the solved card (never between cards) so pagination and
 * Save/Resume indexes are untouched, and it is dismissible honor-system — the
 * software cannot see a notebook, and pretending otherwise trains dismissal.
 *
 * `.sg-tablecheck`, `-icon`, `-done` and `-ok` were still in the shipped
 * stylesheet (small-group-ui.js) with nothing left to create the element, which
 * is how this showed up as a loss rather than a decision.
 */
export function tableCheck(problemNumber) {
  const block = el("div", "sg-tablecheck");
  block.setAttribute("role", "status");
  block.innerHTML = `<span class="sg-tablecheck-icon" aria-hidden="true">\u{1F4D3}</span><div>${biHtml(
    `<b>Table check.</b> Everyone hold up your notebook \u2014 show your first step for #${problemNumber}.`,
    `<b>Chequeo de mesa.</b> Todos levanten su cuaderno y muestren su primer paso del n.\u00BA ${problemNumber}.`,
  )}</div>`;
  const done = el("button", "sg-tablecheck-done", "We showed our work \u2713");
  done.type = "button";
  done.onclick = () => {
    block.classList.add("sg-tablecheck-ok");
    done.disabled = true;
    done.textContent = "Nice \u2014 keep going";
  };
  block.appendChild(done);
  return block;
}

function practiceCard(it, { n, key, store, score, mode, onAnswered, model, tick }) {
  const card = el("article", "sgb-ex sgp-card");
  card.dataset.mode = mode;
  card.appendChild(cardTitle(mode === "stretch" ? "Challenge" : `Problem ${n}`, it.lesson));
  card.appendChild(problemBox(it));
  // Ratio lessons hand the table over once the group has worked two together:
  // from here the student builds it (small-group-ratio-builder.js).
  if ((it.model || model) === "ratioTable" && canBuildRatioTable(it.figure))
    card.appendChild(ratioTableBuilder(it.figure, { key: `${key}-rt`, store }));
  else if (it.figure) card.appendChild(el("div", "sgb-figure sgp-figure", figure(it.figure)));
  // Prove It is the independent check: no manipulative there, by design.
  const manip = mode === "check" ? null : manipulativeFor(it.figure, { key: `${key}-mp`, store });
  if (manip) card.appendChild(manip);

  const feedback = el("p", "sgb-feedback");
  feedback.setAttribute("aria-live", "polite");
  const steps = solution(it);
  const ladder = hintLadder(it).filter((stage) => steps || !stage.steps);
  let hintsUsed = 0;
  let stepsShown = false;
  const hintText = el("p", "sgb-hint");
  hintText.hidden = true;
  hintText.setAttribute("aria-live", "polite");
  const tools = el("div", "sgp-tools");
  const hintBtn = /** @type {HTMLButtonElement} */ (el("button", "btn ghost sgp-hint-btn", ""));
  hintBtn.type = "button";
  const stepsBtn = el("button", "btn ghost sgp-steps-btn", "Show the steps");
  stepsBtn.type = "button";
  stepsBtn.hidden = true;
  const openSteps = () => {
    if (!steps) return;
    steps.hidden = false;
    stepsShown = true;
    stepsBtn.hidden = true;
    hintBtn.hidden = true;
  };
  const hintLabel = () => {
    const next = ladder[hintsUsed];
    hintBtn.hidden = !next;
    hintBtn.textContent = next?.steps
      ? "📋 Show the steps"
      : hintsUsed
        ? `💡 Another hint (${hintsUsed + 1} of ${ladder.filter((s) => !s.steps).length})`
        : "💡 Hint";
  };
  const showHint = () => {
    const stage = ladder[hintsUsed];
    if (!stage) return;
    hintsUsed++;
    if (stage.steps) openSteps();
    else {
      hintText.hidden = false;
      hintText.innerHTML = `💡 <b>Hint ${hintsUsed}.</b> ${line(stage.en, stage.es)}`;
    }
    hintLabel();
    score.hint();
  };
  hintBtn.addEventListener("click", showHint);
  hintLabel();
  stepsBtn.addEventListener("click", openSteps);
  if (mode === "check") hintBtn.hidden = true;
  tools.append(hintBtn);
  if (steps) tools.append(stepsBtn);

  let explain = null;
  if (it.explain) {
    explain = el("div", "sgb-explain");
    explain.hidden = true;
    const eid = `sgp-${key}-why`;
    explain.innerHTML = `<label class="sgb-input-label" for="${eid}">✍️ ${line(it.explain, it.explainEs)}</label>`;
    const area = el("textarea", "sgb-why-box");
    area.id = eid;
    area.rows = 3;
    area.value = store?.get(`${key}-why`) || "";
    area.addEventListener("input", () => store?.set(`${key}-why`, area.value));
    const model = el(
      "p",
      "sgb-model",
      `${label("A strong answer")}${line(it.modelExplanation, it.modelExplanationEs)}`,
    );
    model.hidden = true;
    explain.append(
      area,
      revealButton("Compare with a strong answer", () => (model.hidden = false)),
      model,
    );
  }

  // Explain → Revise: after a miss the student says what they will change, then
  // tries again. Assessment cards (mode "check") only diagnose; they never coach.
  const revise = el("div", "sgp-revise");
  revise.hidden = true;
  if (mode !== "check") {
    const rid = `sgp-${key}-fix`;
    revise.innerHTML = `<label class="sgb-input-label" for="${rid}">✍️ What will you change on your next try?</label>`;
    const fix = /** @type {HTMLTextAreaElement} */ (el("textarea", "sgb-why-box sgp-fix-box"));
    fix.id = rid;
    fix.rows = 2;
    fix.value = store?.get(`${key}-fix`) || "";
    fix.addEventListener("input", () => store?.set(`${key}-fix`, fix.value));
    const frames = el("div", "sgp-fix-frames");
    for (const f of ["I will check ___.", "I will use ___ instead of ___."]) {
      const chip = el("button", "btn ghost sgp-fix-frame", f);
      chip.type = "button";
      chip.addEventListener("click", () => {
        fix.value = fix.value ? `${fix.value} ${f}` : f;
        store?.set(`${key}-fix`, fix.value);
        fix.focus();
      });
      frames.appendChild(chip);
    }
    revise.append(fix, frames);
  }

  const counted = mode !== "stretch";
  if (counted) score.add();
  let misses = 0;
  let done = false;
  const finish = (correct, restoring) => {
    if (done) return;
    done = true;
    store?.set(`${key}-done`, correct ? "right" : "shown");
    card.classList.add(correct ? "is-right" : "is-shown");
    // Independent success and success after help are different evidence.
    const sup = correct ? supportLevel({ misses, hints: hintsUsed, stepsShown }) : "shown";
    if (!restoring) store?.set(`${key}-sup`, sup);
    card.dataset.sup = restoring ? store?.get(`${key}-sup`) || sup : sup;
    revise.hidden = true;
    // Answered (or closed by the solution): the controls are finished too.
    /** @type {HTMLButtonElement | HTMLInputElement} */ for (const c of card.querySelectorAll(
      ".sgp-choice, .sgb-input, .sgb-submit, .sgp-sym-btn",
    ))
      c.disabled = true;
    if (correct && counted) score.solved();
    if (mode === "check" && steps) {
      hintBtn.hidden = true;
      stepsBtn.hidden = false;
      stepsBtn.textContent = "See the solution";
    }
    if (correct && explain) explain.hidden = false;
    // Show-me rhythm on every third LIVE solve. A restored solve bypasses this
    // on purpose — no ritual for last session's work.
    if (!restoring && tick?.() && !card.querySelector(".sg-tablecheck"))
      card.appendChild(tableCheck(n));
    // Tell the evidence summary a card settled (it re-reads the store).
    document.dispatchEvent(new window.Event("sg:evidence"));
    onAnswered?.(correct);
  };

  const grade = (correct, response, choiceIndex, restoring) => {
    if (!restoring) score.attempt(it, correct, response, choiceIndex);
    if (mode === "check" && !restoring && store?.get(`${key}-first`) === undefined)
      store?.set(`${key}-first`, correct);
    if (correct) {
      feedback.className = "sgb-feedback is-right";
      const lead = it.choices ? correctLead() : `${correctLead()} ${mathHtml(it.answer)} is right.`;
      const helped = misses || hintsUsed || stepsShown;
      feedback.innerHTML =
        helped && mode !== "stretch"
          ? `${lead} You got there with help — the next problem shows what you can do on your own.`
          : lead;
      finish(true, restoring);
      return;
    }
    misses++;
    feedback.className = "sgb-feedback is-wrong";
    // Diagnose: name the likely move without giving the answer away.
    const dx = it.choices ? null : diagnoseAnswer(it, response);
    if (dx && !restoring && !store?.get(`${key}-dx`)) store?.set(`${key}-dx`, dx.code);
    if (mode === "check" && misses >= 2) {
      feedback.textContent = "Not yet. Look at the solution, then try the next one.";
      finish(false, restoring);
      return;
    }
    feedback.textContent =
      dx && esLane() && dx.es
        ? dx.es
        : dx?.en ||
          (misses >= 2 ? "Not yet. Use a hint, then try again." : missCoach("answer", "en"));
    if (misses >= 2 && !hintsUsed && mode !== "check") showHint();
    if (mode !== "check") {
      revise.hidden = false;
      // The worked steps stay reachable after any miss (spec: "Show the steps" after a miss);
      // opening them records the card as "shown", not independent.
      if (steps && !stepsShown) stepsBtn.hidden = false;
    } else if (!hintsUsed) {
      hintLabel();
      hintBtn.hidden = !ladder.length;
    }
  };

  const answerArea = it.choices
    ? choiceControl(it, key, store, grade)
    : boxControl(it, key, store, grade);
  card.append(answerArea, feedback, revise, tools, hintText);
  if (steps) card.appendChild(steps);
  if (explain) card.appendChild(explain);
  const lens = teacherLens(it);
  if (lens) card.appendChild(lens);
  // A check closed by "See the solution" has no correct answer to replay.
  if (store?.get(`${key}-done`) === "shown")
    queueMicrotask(() => {
      feedback.className = "sgb-feedback is-wrong";
      feedback.textContent = "You looked at the solution for this one.";
      finish(false, true);
    });
  return card;
}

/**
 * Per-item teacher lens — what to ASK about THIS problem while six students
 * wait. Hidden from students and revealed by `body.sg-is-teacher` (`.sg-lens`
 * in small-group-ui.js), and already named in `TEACHER_ONLY`
 * (small-group-present.js) so Present Mode blacks it out on the screen turned
 * toward the table.
 *
 * It came over from the practice renderer this path replaced
 * (`small-group-practice.js`, deleted 2026-10-20 once only its own tests imported it). The
 * lens is a teacher capability, not one of the student-facing panels this path
 * was written to remove — its header names those: "strategy pickers, a
 * readiness pulse, a level ladder, a consensus protocol, a coach". Losing it
 * left `.sg-lens` rendering on ZERO studios, and the test that would have said
 * so ("a studio renders at least one teacher lens") was deleted to get CI green
 * rather than as a decision about the lens, so nothing reported the gap.
 *
 * Built ONLY from per-distractor `choiceWhy`, which the student already sees on
 * a wrong pick, so it discloses nothing new — and deliberately NOT from `hint`.
 * Measured across data/small-group-practice/*.json: 1,764 items, of which
 * 1,428 carry a hint and 74 carry `choiceWhy`. A lens that fell back to the
 * hint would reprint the student's own hint button in a teacher-coloured box on
 * four cards in five. An item with no distractor to probe gets NO lens, which
 * is the honest answer and the reason most cards still show none.
 */
export function teacherLens(it) {
  if (!it || !Array.isArray(it.choices) || !Array.isArray(it.choiceWhy)) return null;
  const probes = [];
  it.choices.forEach((choice, i) => {
    if (i === it.correct) return;
    const why = String(it.choiceWhy[i] || "").trim();
    if (why) probes.push({ choice, choiceEs: it.choicesEs?.[i], why, whyEs: it.choiceWhyEs?.[i] });
  });
  if (!probes.length) return null;
  // Two probes carry the discussion; a row per distractor turns the card into a
  // study guide. Longest lines first — they hold the richest questions.
  probes.sort((x, y) => y.why.length - x.why.length);
  probes.length = Math.min(probes.length, 2);
  const lens = el("div", "sg-lens");
  lens.innerHTML =
    '<div class="sg-lens-tag">\u{1F469}\u200D\u{1F3EB} Teacher lens \u00B7 ask before telling</div>' +
    probes
      .map(
        (p) =>
          // The quoted choice goes through the same bilingual math formatter the
          // student's own button uses. `esc()` printed the authored tokens raw,
          // so the teacher read `If they pick "{5/12}"` on 4-2 and
          // `Change 2{3/4} to {11/4}` on 6-10 while the student saw real
          // fractions — and the Spanish choice was dropped on all 74
          // lens-bearing items, every one of which carries `choicesEs`.
          `<div class="sg-lens-row"><b>If they pick \u201C${line(p.choice, p.choiceEs)}\u201D</b>` +
          `<span>${line(p.why, p.whyEs)}</span></div>`,
      )
      .join("");
  return lens;
}

function boxControl(it, key, store, grade) {
  const row = el("div", "sgb-try-row");
  const id = `sgp-${key}`;
  const lab = /** @type {HTMLLabelElement} */ (el("label", "sgb-input-label", "My answer"));
  lab.htmlFor = id;
  const input = /** @type {HTMLInputElement} */ (el("input", "sgb-input"));
  input.id = id;
  input.type = "text";
  input.autocomplete = "off";
  input.setAttribute("inputmode", /^[−-]?[\d.,\s/]+$/.test(it.answer) ? "decimal" : "text");
  const check = /** @type {HTMLButtonElement} */ (el("button", "btn sgb-submit", "Check"));
  check.type = "button";
  const symBar = el("div", "sgp-sym-bar");
  symBar.setAttribute("role", "group");
  symBar.setAttribute("aria-label", "Quick math symbols");
  for (const [sym, name] of [
    ["/", "Fraction slash /"],
    ["÷", "Division ÷"],
    ["×", "Multiplication ×"],
    ["−", "Negative / minus −"],
    ["%", "Percent %"],
    [":", "Ratio colon :"],
  ]) {
    const symBtn = /** @type {HTMLButtonElement} */ (el("button", "sgp-sym-btn", sym));
    symBtn.type = "button";
    symBtn.title = `Insert ${name}`;
    symBtn.setAttribute("aria-label", `Insert ${name}`);
    symBtn.addEventListener("click", () => {
      if (input.disabled) return;
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      input.value = input.value.slice(0, start) + sym + input.value.slice(end);
      input.focus();
      try {
        input.setSelectionRange(start + sym.length, start + sym.length);
      } catch {
        /* ignore selection range errors on unsupported inputs */
      }
    });
    symBar.appendChild(symBtn);
  }
  const run = (restoring) => {
    const value = input.value.trim();
    if (!value) return;
    if (!restoring) store?.set(key, value);
    grade(isAccepted(value, it.accept), value, null, restoring);
  };
  check.addEventListener("click", () => run(false));
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") run(false);
  });
  row.append(lab, input, check, symBar);
  const saved = store?.get(key);
  if (saved) {
    input.value = saved;
    queueMicrotask(() => run(true));
  }
  return row;
}

function choiceControl(it, key, store, grade) {
  const group = el("div", "sgp-choices");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Choose one answer");
  const why = el("p", "sgp-why");
  why.hidden = true;
  const buttons = it.choices.map((c, i) => {
    const b = el(
      "button",
      "sgp-choice",
      `<span class="sgp-letter">${"ABCD"[i]}</span><span>${line(c, it.choicesEs?.[i])}</span>`,
    );
    b.type = "button";
    b.addEventListener("click", () => pick(i, false));
    group.appendChild(b);
    return b;
  });
  let locked = false;
  function pick(i, restoring) {
    if (locked) return;
    const correct = i === it.correct;
    buttons[i].classList.add(correct ? "is-right" : "is-wrong");
    buttons[i].disabled = true;
    if (!correct && it.choiceWhy?.[i]) {
      why.hidden = false;
      why.innerHTML = line(it.choiceWhy[i], it.choiceWhyEs?.[i]);
    } else why.hidden = true;
    if (correct) {
      locked = true;
      buttons.forEach((b) => {
        b.disabled = true;
      });
    }
    if (!restoring) store?.set(key, (store?.get(key) || []).concat(i));
    grade(correct, it.choices[i], i, restoring);
  }
  const wrap = el("div", "sgp-choice-wrap");
  wrap.append(group, why);
  const saved = store?.get(key);
  if (Array.isArray(saved)) queueMicrotask(() => saved.forEach((i) => pick(i, true)));
  return wrap;
}

/** A Together problem: each step asks for one thing; typed steps check themselves. */
function togetherCard(t, { n, key, store, score, onDone }) {
  const card = el("article", "sgb-ex sgb-together sgp-together");
  card.appendChild(cardTitle(`Problem ${n}`));
  card.appendChild(problemBox(t));
  const work = el("div", `sgb-work${t.figure ? " has-figure" : ""}`);
  if (t.figure) work.appendChild(el("div", "sgb-figure", figure(t.figure)));
  const list = el("ol", "sgb-steps");
  const answer = el("div", "sgb-answer", `${label("Answer")}<p>${line(t.answer, t.answerEs)}</p>`);
  answer.hidden = true;
  score.add();
  let finished = 0;
  const stepDone = () => {
    if (++finished < t.steps.length) return;
    answer.hidden = false;
    card.classList.add("is-right");
    score.solved();
    onDone?.();
  };
  t.steps.forEach((s, i) =>
    list.appendChild(togetherStep(s, i, `${key}-s${i}`, store, score, t, stepDone)),
  );
  work.appendChild(list);
  card.append(work, answer);
  return card;
}

function togetherStep(s, i, key, store, score, t, onDone) {
  const li = el("li", "sgb-step sgb-ask");
  li.appendChild(el("span", "sgb-num", String(i + 1)));
  const body = el("div", "sgb-step-body");
  body.appendChild(el("p", "sgb-do", line(s.ask, s.askEs)));
  const shown = el("div", "sgb-math sgb-reveal", line(s.answer, s.answerEs));
  shown.hidden = true;
  let done = false;
  const complete = () => {
    if (done) return;
    done = true;
    shown.hidden = false;
    li.classList.add("is-done");
    store?.set(key, true);
    onDone();
  };
  if (!s.accept) {
    shown.hidden = false;
    li.classList.add("is-done");
    body.appendChild(shown);
    li.appendChild(body);
    queueMicrotask(complete);
    return li;
  }
  const row = el("div", "sgp-step-row");
  const input = el("input", "sgb-input sgp-step-input");
  input.type = "text";
  input.autocomplete = "off";
  input.setAttribute("aria-label", `Step ${i + 1} answer`);
  const check = el("button", "sgb-check", "Check");
  check.type = "button";
  const fb = el("span", "sgp-step-fb");
  fb.setAttribute("aria-live", "polite");
  let misses = 0;
  const run = () => {
    const value = input.value.trim();
    if (!value) return;
    const ok = isAccepted(value, s.accept);
    score.attempt({ problem: `${t.problem} — ${s.ask}` }, ok, value);
    if (ok) {
      fb.textContent = "✓";
      fb.className = "sgp-step-fb is-right";
      row.remove();
      complete();
      return;
    }
    misses++;
    fb.className = "sgp-step-fb is-wrong";
    fb.textContent = misses >= 2 ? "Not yet — tap Show me." : missCoach("answer", "en");
    if (misses >= 2 && !row.querySelector(".sgp-showme")) {
      const show = revealButton("Show me", () => {
        row.remove();
        complete();
      });
      show.classList.add("sgp-showme");
      row.appendChild(show);
    }
  };
  check.addEventListener("click", run);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") run();
  });
  row.append(input, check, fb);
  body.append(row, shown);
  li.appendChild(body);
  if (store?.get(key))
    queueMicrotask(() => {
      body.querySelector(".sgp-step-row")?.remove();
      body.querySelector(".sgb-check")?.remove();
      complete();
    });
  return li;
}

function talkCard(talk, { store }) {
  const card = el("article", "sgb-ex sgp-talk");
  card.appendChild(cardTitle("Talk about it"));
  const prompt = el("div", "sgb-problem sgp-problem");
  const head = el("div", "sgp-problem-head");
  head.innerHTML = label("Discuss with your group");
  head.appendChild(
    readButton(spoken(talk.prompt, talk.promptEs), esLane() && talk.promptEs ? "es-US" : "en-US"),
  );
  prompt.append(head, el("p", null, line(talk.prompt, talk.promptEs)));
  card.appendChild(prompt);
  const framesLab = el(
    "p",
    "sgp-frames-lab",
    "Start your sentence like this (tap a frame to use it):",
  );
  framesLab.id = "sgp-talk-frames-lab";
  card.appendChild(framesLab);
  const frames = framesRow(talk.frames, talk.framesEs, 2);
  if (frames) {
    frames.id = "sgp-talk-frames";
    card.appendChild(frames);
  }
  const id = "sgp-talk-note";
  const lab = /** @type {HTMLLabelElement} */ (
    el("label", "sgb-input-label", "Write your best sentence (optional)")
  );
  lab.htmlFor = id;
  const area = /** @type {HTMLTextAreaElement} */ (el("textarea", "sgb-why-box"));
  area.id = id;
  // The frames are the scaffold for THIS box, so they are announced with it.
  // Sitting next to it is enough for a sighted student and nothing at all for a
  // screen-reader user, who otherwise hears the label and none of the frames.
  if (frames) {
    area.setAttribute("aria-describedby", `${framesLab.id} ${frames.id}`);
    frames.querySelectorAll(".sg-frame").forEach((chip) => {
      chip.setAttribute("role", "button");
      chip.setAttribute("tabindex", "0");
      chip.setAttribute("title", "Tap to start your sentence with this frame");
      const useFrame = () => {
        const raw = (chip.textContent || "")
          .split("·")[0]
          .trim()
          .replace(/…|\.{3}/g, " ");
        if (!area.value.trim()) {
          area.value = raw;
        } else if (!area.value.includes(raw)) {
          area.value = `${area.value.trim()} ${raw}`;
        }
        store?.set("talkNote", area.value);
        area.focus();
      };
      chip.addEventListener("click", useFrame);
      chip.addEventListener("keydown", (e) => {
        if (
          /** @type {KeyboardEvent} */ (e).key === "Enter" ||
          /** @type {KeyboardEvent} */ (e).key === " "
        ) {
          e.preventDefault();
          useFrame();
        }
      });
    });
  }
  area.rows = 2;
  area.value = store?.get("talkNote") || "";
  area.addEventListener("input", () => store?.set("talkNote", area.value));
  const rehearseRow = el("div", "sgp-talk-actions");
  const rehearseBtn = /** @type {HTMLButtonElement} */ (
    el("button", "btn ghost sgp-read sgp-talk-rehearse", "🔊 Rehearse my sentence aloud")
  );
  rehearseBtn.type = "button";
  rehearseBtn.setAttribute("aria-pressed", "false");
  rehearseBtn.addEventListener("click", () => {
    const draft = area.value.trim() || spoken(talk.prompt, talk.promptEs);
    speak(draft, rehearseBtn, esLane() ? "es-US" : "en-US");
  });
  rehearseRow.appendChild(rehearseBtn);
  card.append(lab, area, rehearseRow);
  return card;
}

function intro(text) {
  return el("p", "sgb-today sgp-intro", text);
}

const normStem = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Build tolerant accept variants for a typed guided-fill answer (e.g. "6x + 5", "6x+5", "5 + 6x"). */
function acceptVariants(raw) {
  const s = String(raw ?? "").trim();
  if (!s) return [];
  const out = new Set([s]);
  const compact = s.replace(/\s+/g, "");
  if (compact !== s) out.add(compact);
  const sum = s.match(/^([^+−-]+?)\s*\+\s*([^+−-]+)$/);
  if (sum) {
    const rev = `${sum[2].trim()} + ${sum[1].trim()}`;
    out.add(rev);
    out.add(rev.replace(/\s+/g, ""));
  }
  return [...out];
}

/**
 * Extra problems from this lesson's own practice bank (approaching / onLevel /
 * extending) plus guided-fill reps from parallelPractice. The studio's authored
 * set stays first; these give both Group 1 and Group 2 deep, lesson-aligned
 * independent practice without repeating any stem already on the path.
 */
function extraFromLessonBank(config) {
  const bank = config.practice || {};
  const group2 = String(config.lessonId || "").includes("group2");
  const pool = group2
    ? [...(bank.extending || []), ...(bank.onLevel || []), ...(bank.approaching || [])]
    : [...(bank.approaching || []), ...(bank.onLevel || []), ...(bank.extending || [])];
  const used = new Set();
  const launch = config.launch?.practice || {};
  for (const list of [launch.together, launch.onMyOwn, launch.check]) {
    for (const it of list || []) if (it?.problem) used.add(normStem(it.problem));
  }
  if (launch.stretch?.problem) used.add(normStem(launch.stretch.problem));
  const out = [];
  for (const it of pool) {
    if (it?.type !== "multiple-choice" || !it.stem || !Array.isArray(it.choices)) continue;
    if (typeof it.correctIndex !== "number") continue;
    const key = normStem(it.stem);
    if (!key || used.has(key)) continue;
    used.add(key);
    out.push({
      problem: it.stem,
      problemEs: it.stemEs || "",
      choices: it.choices,
      choicesEs: it.choicesEs,
      correct: it.correctIndex,
      choiceWhy: it.choiceFeedback || [],
      choiceWhyEs: it.choiceFeedbackEs,
      hint: Array.isArray(it.hints) ? it.hints[0] || "" : "",
      hintEs: Array.isArray(it.hintsEs) ? it.hintsEs[0] || "" : "",
      steps: it.explanation
        ? [{ do: "Look back at the choices.", why: it.explanation, whyEs: it.explanationEs || "" }]
        : [],
    });
    if (out.length >= 10) break;
  }

  // Add up to 6 guided-fill reps from parallelPractice so every Group 1 and
  // Group 2 studio offers substantial independent practice.
  let ppAdded = 0;
  for (const it of config.parallelPractice || []) {
    if (!it?.stem || it.answer == null) continue;
    const accept = acceptVariants(it.answer);
    if (!accept.length) continue;
    const key = normStem(it.stem);
    if (!key || used.has(key)) continue;
    used.add(key);
    const steps = Array.isArray(it.steps)
      ? it.steps
          .filter((s) => s?.prompt)
          .map((s) => ({
            do: String(s.prompt).replace(/___/g, String(s.answer ?? "")),
            doEs: s.promptEs ? String(s.promptEs).replace(/___/g, String(s.answer ?? "")) : "",
          }))
      : [];
    out.push({
      problem: it.stem,
      problemEs: it.stemEs || "",
      answer: String(it.answer),
      accept,
      hint: Array.isArray(it.hints) ? it.hints[0] || "" : "",
      hintEs: Array.isArray(it.hintsEs) ? it.hintsEs[0] || "" : "",
      steps,
    });
    if (++ppAdded >= 6) break;
  }
  return out;
}

/** Step 3 — two problems solved together, step by step. */
export function createTogetherSection(config, ctx, extraTasks = []) {
  const p = config.launch?.practice;
  if (!p?.together?.length) return null;
  const section = el("section", "sg-sec sgb sgp");
  section.id = "sg-together";
  section.appendChild(sectionHeading(3, "Solve together", "Think, discuss, compare"));
  section.appendChild(
    intro("The worked lines are already filled in. Type only the steps that ask for a number."),
  );
  const score = scorer(ctx);
  let left = p.together.length;
  const cards = p.together.map((t, i) =>
    togetherCard(t, {
      n: i + 1,
      key: `pt-${i}`,
      store: ctx.store,
      score,
      onDone: () => {
        if (--left === 0) ctx.onDone?.();
      },
    }),
  );
  section.appendChild(
    taskStepper([...cards, ...extraTasks], { store: ctx.store, key: "pt", noun: "Task" }),
  );
  return section;
}

/** Step 4 — problems on your own (answer box, hint, the steps after a miss), then the talk prompt. */
export function createOnMyOwnSection(config, ctx) {
  const p = config.launch?.practice;
  if (!p?.onMyOwn?.length) return null;
  const section = el("section", "sg-sec sgb sgp");
  section.id = "sg-own";
  section.appendChild(sectionHeading(4, "Your turn", "Try it yourself"));
  section.appendChild(
    intro(
      "Solve each problem in your notebook. Then type your answer and check it. Stuck? Use the hint.",
    ),
  );
  const score = scorer(ctx);
  let left = p.onMyOwn.length;
  // One counter for the whole section, so the show-me lands on every third
  // solve at the table rather than every third card. The exit check gets none:
  // it is the assessment, and a group show-me there would answer it.
  let solvedLive = 0;
  const tick = () => ++solvedLive % 3 === 0;
  const cards = [];
  p.onMyOwn.forEach((it, i) =>
    cards.push(
      practiceCard(it, {
        n: i + 1,
        key: `po-${i}`,
        store: ctx.store,
        score,
        mode: "own",
        model: p.model,
        tick,
        onAnswered: () => {
          if (--left === 0) ctx.onDone?.();
        },
      }),
    ),
  );
  extraFromLessonBank(config).forEach((it, i) =>
    cards.push(
      practiceCard(it, {
        n: p.onMyOwn.length + i + 1,
        key: `px-${i}`,
        store: ctx.store,
        score,
        mode: "own",
        onAnswered: () => {},
      }),
    ),
  );
  section.appendChild(taskStepper(cards, { store: ctx.store, key: "po", noun: "Problem" }));
  // The talk prompt comes last: it often names a mistake from these problems.
  if (p.talk) section.appendChild(talkCard(p.talk, ctx));
  return section;
}

/**
 * Step 5 — the exit check. First try counts; then one tap for "how sure are you
 * now?" and Finish, which hands control back to the renderer's completion.
 */
export function createExitCheckSection(config, state, ctx) {
  const p = config.launch?.practice;
  if (!p?.check?.length) return null;
  const { store } = ctx;
  const section = el("section", "sg-sec sgb sgp");
  section.id = "sg-check";
  section.appendChild(sectionHeading(5, "Prove it", "Show what you know on your own"));
  section.appendChild(
    intro(
      "Try these on your own. Your first answer shows your teacher what you know — no hints until you try.",
    ),
  );
  const score = scorer(ctx);
  const finishCard = el("article", "sgb-ex sgp-finish");
  finishCard.hidden = true;
  let left = p.check.length;
  const cards = p.check.map((it, i) =>
    practiceCard(it, {
      n: i + 1,
      key: `pc-${i}`,
      store,
      score,
      mode: "check",
      model: p.model,
      onAnswered: () => {
        if (--left > 0) return;
        const firsts = p.check.map((_, j) => store?.get(`pc-${j}-first`));
        const right = firsts.filter((v) => v === true).length;
        store?.set("checkBandScore", right);
        store?.set(
          "checkBand",
          right === p.check.length ? "meeting" : right ? "approaching" : "beginning",
        );
        finishCard.hidden = false;
      },
    }),
  );
  section.appendChild(taskStepper(cards, { store, key: "pc", noun: "Problem" }));
  finishCard.appendChild(cardTitle("How sure are you now?"));
  finishCard.appendChild(
    makePulse(state, "after", (v) => store?.set("pulseAfter", v), store?.get("pulseAfter")),
  );
  const row = el("div", "row sgb-done-row");
  const finish = /** @type {HTMLButtonElement} */ (el("button", "btn", "Finish ✓"));
  finish.type = "button";
  const done = () => {
    finish.disabled = true;
    finish.textContent = "Finished ✓";
    ctx.onComplete?.();
  };
  finish.addEventListener("click", () => {
    store?.set("finished", true);
    celebrate("🎉");
    done();
  });
  row.appendChild(finish);
  finishCard.appendChild(row);
  section.appendChild(finishCard);
  if (store?.get("finished")) queueMicrotask(done);
  return section;
}

/** The optional Challenge problem, offered after Apply. Never counted. */
export function createChallengeCard(config, ctx) {
  const it = config.launch?.practice?.stretch;
  if (!it) return null;
  const section = el("section", "sg-sec sgb sgp");
  section.id = "sg-challenge";
  section.appendChild(
    el(
      "p",
      "sgb-today sgp-intro",
      `${label("Ready for more?")}One harder problem. It is optional.`,
    ),
  );
  section.appendChild(
    practiceCard(it, {
      n: 1,
      key: "ps",
      store: ctx.store,
      score: scorer(ctx),
      mode: "stretch",
      model: config.launch.practice.model,
    }),
  );
  return section;
}

export const PRACTICE_CSS = `
.sgp .sgp-intro{font-size:18px}
.sgp-problem-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.sgp-read{min-height:36px;padding:4px 12px;font-size:15px}
.sgp-lesson{margin-left:10px;padding:2px 10px;border-radius:999px;background:var(--sg-soft);color:var(--sg-deep);font-size:14px;font-weight:700;vertical-align:middle}
.sgp-figure{margin:0 0 14px}
.sgp-card.is-right,.sgp-together.is-right{border-color:var(--sg-good)}
.sgp-tools{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0 0}
.sgp-tools .btn[hidden]{display:none}
.sgp-solution{margin:14px 0 0;padding:14px 16px;background:var(--sg-soft);border-radius:var(--sg-radius-sm)}
.sgp-step-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:4px 0 0}
.sgp-step-input{width:150px;min-height:44px;font-size:18px}
.sgp-step-fb{font-weight:700}
.sgp-step-fb.is-right{color:var(--sg-good-ink)}
.sgp-step-fb.is-wrong{color:var(--sg-bad-ink)}
.sgb-step.is-done .sgb-num{background:var(--sg-good)}
.sgp-choices{display:grid;gap:10px;margin:0 0 6px}
@media (min-width:700px){.sgp-choices{grid-template-columns:1fr 1fr}}
.sgp-choice{display:flex;align-items:center;gap:12px;min-height:52px;padding:10px 14px;text-align:left;font-size:18px;font-weight:600;background:#fff;color:var(--sg-ink,#14213d);border:2px solid var(--sg-line);border-radius:var(--sg-radius-sm);cursor:pointer}
.sgp-choice:hover:not(:disabled){border-color:var(--sg)}
.sgp-choice.is-right{border-color:var(--sg-good);background:var(--sg-good-bg)}
.sgp-choice.is-wrong{border-color:var(--sg-bad-ink);opacity:1}
.sgp-choice:disabled{cursor:default}
.sgp-letter{display:grid;place-items:center;flex:0 0 30px;height:30px;border-radius:50%;background:var(--sg-soft);color:var(--sg-deep);font-weight:700}
.sgp-why{margin:6px 0 0;padding:10px 14px;background:var(--sg-warn-bg);border-radius:var(--sg-radius-sm);color:var(--sg-warn-ink)}
.sgp-frames-lab{margin:12px 0 6px;font-weight:700}
.sgp-talk .sg-frames{margin:0 0 12px}
.sgp-talk .sg-frame[role="button"]{cursor:pointer;transition:background .15s ease,border-color .15s ease}
.sgp-talk .sg-frame[role="button"]:hover{border-color:var(--sg);background:#fff}
.sgp-talk-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.sgp-sym-bar{display:inline-flex;flex-wrap:wrap;gap:5px;align-items:center}
.sgp-sym-btn{min-width:34px;min-height:34px;padding:2px 8px;border:1px solid var(--sg-line);border-radius:6px;background:var(--sg-soft);color:var(--sg-ink);font-family:var(--sg-mono);font-size:15px;font-weight:700;cursor:pointer}
.sgp-sym-btn:hover:not(:disabled){border-color:var(--sg);background:#fff}
.sgp-sym-btn:disabled{opacity:.45;cursor:default}
.sg-pathway-bridge{margin:10px 0 4px;padding:8px 12px;border-radius:8px;background:var(--sg-soft);font-size:14px}
.sg-pathway-bridge a{color:var(--sg-ink);font-weight:700;text-decoration:underline}
.sg-pathway-bridge a[aria-current="page"]{text-decoration:none;color:var(--sg-good)}
.sg-done-stats,.sg-done-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.sgp-finish .sg-pulse{margin:0 0 12px}
@media print{.sgp-tools,.sgp-read,.sgp-sym-bar,.sgp-talk-actions,.sg-pathway-bridge,.sg-done-actions,.sgp-step-row .sgb-check,.sgp-step-row .sgp-showme,.sgp-finish{display:none!important}.sgp-solution,.sgp-why,.sgb-model{display:none!important}}
`;
