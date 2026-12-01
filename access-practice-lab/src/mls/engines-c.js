// Math Literacy Studio: instructional engines C. Three student-facing activities built on the
// math-language engine (access-practice-lab/src/math-language/): trap-hunter, say-it, stronger-clearer.
// Contract: ENGINES[id] = { title, blurb, mount(el, { skill, band, level, seed, support, ctx }) -> { destroy() } }.
// Same rules as engines-a.js/engines-b.js: DOM built with h() (textContent, never innerHTML of
// data), state changes announced, feedback always carries a word and a mark, no timers, nothing
// stored or sent -- everything lives in the closure.
import { huntResult, trapChoices } from "../math-language/trap-hunter.js";
import { sayItLadderFor } from "../math-language/say-it.js";
import { strongerAndClearer } from "../math-language/stronger-clearer.js";
import { clear, feedback, h, hearButton, say, styles } from "./ui-kit.js";
import { ensureStylesheet } from "../util.js";

function loadStyles() {
  try {
    ensureStylesheet("mls-play-engines-a.css");
  } catch {}
  try {
    styles().catch(() => {});
  } catch {}
}

function guarded(id, impl) {
  return (el, opts = {}) => {
    loadStyles();
    try {
      return impl(el, opts);
    } catch (e) {
      console.error(`[mls ${id}]`, e);
      clear(el);
      el.setAttribute("data-mlea-error", String(e?.message || e));
      el.append(
        h(
          "p",
          { class: "ml-fb ml-fb-try", role: "status" },
          h("strong", {}, "Not yet. "),
          "This activity could not start. Choose Start over or another activity.",
        ),
      );
      return {
        destroy() {
          clear(el);
        },
      };
    }
  };
}

function makeEnv(el, opts, id) {
  const skill = opts.skill || {};
  const E = {
    skill,
    seed: Number(opts.seed) || 1,
    level: Math.max(1, Math.min(3, Number(opts.level) || 1)),
    ctx: opts.ctx || skill.contexts?.[0] || "store",
    alive: true,
  };
  clear(el);
  el.classList.add("ml-stage");
  E.root = h("div", { class: `mlea-root mlea-${id}`, "data-mlea": id });
  el.append(E.root);
  E.say = (msg) => say(E.root, msg);
  E.destroy = () => {
    E.alive = false;
    clear(el);
  };
  return E;
}

// ------------------------------------------------------------------------------------------------------------------ trap-hunter
function trapHunter(el, opts) {
  const E = makeEnv(el, opts, "trap-hunter");
  const { skill } = E;
  if (!skill.familyId) {
    E.root.append(
      h("div", { class: "mlea-card" }, h("p", {}, "Trap Hunter is not ready for this skill yet.")),
    );
    return { destroy: E.destroy };
  }
  let round = 0;
  let found = 0;
  const legend = h("p", { class: "mlea-bigsentence" });
  const host = h("div", {});
  const counter = h("p", { class: "mlea-progress" });
  const paint = () => {
    counter.textContent = `Traps named this visit: ${found}`;
  };
  async function newRound() {
    round += 1;
    const effectiveSeed = E.seed * 101 + round;
    const { situationFor } = await import("../math-language/situation.js");
    const { problem } = situationFor(skill.familyId, skill.params || {}, {
      seed: effectiveSeed,
      level: E.level,
      ctx: E.ctx,
    });
    opts.onProblem?.(effectiveSeed);
    const choices = trapChoices(problem, E.seed + round);
    clear(legend);
    legend.append(problem.stem.standard ? `${problem.stem.standard} ` : "", problem.ask.standard);
    clear(host);
    const fb = h("div", {});
    let locked = false;
    const btns = choices.map((c, i) =>
      h(
        "button",
        {
          type: "button",
          class: "mlea-opt",
          onclick: async () => {
            if (locked) return;
            const r = await huntResult(skill, problem, c.text, E.seed + round);
            if (!r.caught) {
              locked = true;
              btns.forEach((b, j) => {
                if (j !== i) b.disabled = true;
              });
              found += 1;
              paint();
              feedback(fb, "ok", "That's the real answer -- no trap here.");
              E.say("Correct, no trap.");
            } else {
              const named = r.trap ? r.trap.replace(/-/g, " ") : "a common wrong turn";
              const routeText = r.route?.routed
                ? ` This matches a known mix-up: ${r.route.belief || named}.`
                : "";
              feedback(
                fb,
                "try",
                `Caught! That answer is the trap: ${named}.${routeText} Try again.`,
              );
              E.say("Trap named.");
            }
          },
        },
        h(
          "span",
          { class: "mlea-letter", "aria-hidden": "true" },
          `${String.fromCharCode(65 + i)}.`,
        ),
        h("span", { class: "mlea-opt-body" }, c.text),
      ),
    );
    host.append(
      h("div", { class: "mlea-choices", role: "group", "aria-label": "Choose an answer" }, ...btns),
      fb,
      h(
        "div",
        { class: "mlea-row" },
        h("button", { type: "button", class: "btn", onclick: () => newRound() }, "Next problem"),
      ),
    );
  }
  E.root.append(
    h(
      "p",
      { class: "mlea-note" },
      "Pick the answer you think is correct. If it's a trap, this names the mix-up it represents -- untimed, no penalty, try again.",
    ),
    counter,
    legend,
    host,
  );
  newRound();
  return { destroy: E.destroy };
}

// ------------------------------------------------------------------------------------------------------------------ say-it
function sayIt(el, opts) {
  const E = makeEnv(el, opts, "say-it");
  const { skill } = E;
  if (!skill.familyId) {
    E.root.append(
      h("div", { class: "mlea-card" }, h("p", {}, "Say It is not ready for this skill yet.")),
    );
    return { destroy: E.destroy };
  }
  const ladder = sayItLadderFor(skill.id, skill.familyId, skill.params || {}, {
    seed: E.seed,
    level: E.level,
    ctx: E.ctx,
  });
  const said = new Set();
  const counter = h("p", { class: "mlea-progress" });
  const paint = () => {
    counter.textContent = `Steps said out loud: ${said.size} of ${ladder.steps.length}`;
  };
  E.root.append(
    h(
      "p",
      { class: "mlea-note" },
      "Climb three steps: name the numbers, say one sentence, then explain your full reasoning. Hear each prompt first if you like. Nothing is recorded or scored here.",
    ),
    counter,
    h(
      "ol",
      { class: "mlea-stems" },
      ...ladder.steps.map((step, i) => {
        const mark = h("span", { class: "mlea-mark" });
        return h(
          "li",
          { class: "mlea-claim" },
          h("p", { class: "mlea-bigsentence" }, `Step ${i + 1}. ${step.prompt}`),
          hearButton(step.prompt, "Hear the question"),
          h("p", { class: "fine" }, `Frame: ${step.frame}`),
          h(
            "button",
            {
              type: "button",
              class: "btn",
              onclick: () => {
                said.add(i);
                paint();
                mark.textContent = "✓ Said";
                E.say(`Step ${i + 1} marked said.`);
              },
            },
            "I said this out loud",
          ),
          mark,
        );
      }),
    ),
  );
  return { destroy: E.destroy };
}

// ---------------------------------------------------------------------------------------- stronger-clearer
function strongerClearer(el, opts) {
  const E = makeEnv(el, opts, "stronger-clearer");
  const { skill } = E;
  if (!skill.familyId) {
    E.root.append(
      h(
        "div",
        { class: "mlea-card" },
        h("p", {}, "This activity is not ready for this skill yet."),
      ),
    );
    return { destroy: E.destroy };
  }
  let problem = null;
  let before = "";
  const legend = h("p", { class: "mlea-bigsentence" });
  const body = h("div", {});
  async function newProblem() {
    const { situationFor } = await import("../math-language/situation.js");
    const r = situationFor(skill.familyId, skill.params || {}, {
      seed: E.seed,
      level: E.level,
      ctx: E.ctx,
    });
    problem = r.problem;
    before = "";
    clear(legend);
    legend.append(problem.stem.standard ? `${problem.stem.standard} ` : "", problem.ask.standard);
    paintDraft1();
  }
  function paintDraft1() {
    clear(body);
    const ta = h("textarea", {
      id: "sc-draft1",
      rows: 4,
      class: "mlea-ta",
      "aria-label": "Your explanation",
      oninput: () => (before = ta.value),
    });
    body.append(
      h("label", { for: "sc-draft1" }, "Explain your thinking."),
      ta,
      h(
        "div",
        { class: "mlea-row" },
        h(
          "button",
          {
            type: "button",
            class: "btn",
            onclick: () => {
              if (!before.trim()) return;
              paintDraft2();
              E.say("First draft saved.");
            },
          },
          "Save this draft",
        ),
      ),
    );
  }
  function paintDraft2() {
    clear(body);
    let after = "";
    const ta = h("textarea", {
      id: "sc-draft2",
      rows: 4,
      class: "mlea-ta",
      "aria-label": "Your stronger, clearer explanation",
      oninput: () => (after = ta.value),
    });
    const fb = h("div", {});
    body.append(
      h("p", { class: "fine" }, "Your first draft: ", h("em", {}, before)),
      h(
        "label",
        { for: "sc-draft2" },
        "Now make it stronger and clearer -- same math, better words.",
      ),
      ta,
      h(
        "div",
        { class: "mlea-row" },
        h(
          "button",
          {
            type: "button",
            class: "btn",
            onclick: () => {
              if (!after.trim()) return;
              const r = strongerAndClearer(problem, before, after, {});
              clear(fb);
              const mathLine = r.mathRegressed
                ? "Careful: this revision reads differently but the math answer changed and is no longer correct. Clearer writing does not mean a more correct answer -- check the math again."
                : r.mathChanged
                  ? "The stated math answer changed between drafts."
                  : "The stated math answer is the same in both drafts -- this revision only changed the writing.";
              const bits = [];
              if (r.languageDelta.gainedMoves.length)
                bits.push(`Added: ${r.languageDelta.gainedMoves.join(", ")}.`);
              if (r.languageDelta.errorsFixed.length)
                bits.push(
                  `Fixed ${r.languageDelta.errorsFixed.length} pattern(s) from the first draft.`,
                );
              if (!bits.length)
                bits.push(
                  "No new writing moves were added this time -- try adding because/so, or a specific number from the problem.",
                );
              feedback(fb, r.mathRegressed ? "try" : "ok", `${mathLine} ${bits.join(" ")}`);
              E.say("Drafts compared.");
            },
          },
          "Compare my drafts",
        ),
      ),
      fb,
    );
  }
  E.root.append(
    h(
      "p",
      { class: "mlea-note" },
      "Write an explanation, then revise it to be stronger and clearer. The math and the writing are checked separately -- better writing is not the same as a more correct answer.",
    ),
    legend,
    body,
  );
  newProblem();
  return { destroy: E.destroy };
}

export const ENGINES = {
  "trap-hunter": {
    title: "Trap Hunter",
    blurb:
      "Pick an answer. If it's a trap, find out exactly what mix-up it represents -- untimed, try again.",
    mount: guarded("trap-hunter", trapHunter),
  },
  "say-it": {
    title: "Say It",
    blurb:
      "A three-step speaking ladder for this problem: name the numbers, say the relationship, explain your full reasoning.",
    mount: guarded("say-it", sayIt),
  },
  "stronger-clearer": {
    title: "Stronger and Clearer",
    blurb:
      "Write an explanation, then revise it. See what got clearer -- math and writing checked separately.",
    mount: guarded("stronger-clearer", strongerClearer),
  },
};
