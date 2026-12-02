// "What does this mean?" popups for the statistics in the Studio. Click the button next to a result, and a
// dialog opens with one very simple picture, one plain sentence, what to do with it, and what it cannot tell
// you. Wording is for a teacher with no statistics training; the technical name is folded away at the bottom.
// Pictures are fixed illustrations of the idea (see explainer-visuals.js), never the teacher's own data.
import { h } from "./dom.js";
import { VISUALS } from "./explainer-visuals.js";

export const EXPLAINERS = Object.freeze({
  "middle-half": {
    title: "The middle of the class",
    say: "Half of your students scored inside the box. The bar is the middle student.",
    shows:
      "How high the class sits, and how spread out it is. A wide box means one lesson fits fewer students.",
    todo: "Plan for the box first. Then look at the dots far outside it: those students may need something different.",
    cannot: "It describes the group. It does not say what any one student needs.",
    tech: "Median and interquartile range (middle 50 percent).",
  },
  "paired-difference": {
    title: "Up or down for each student",
    say: "For every student we ask one thing: did the second score go up or down?",
    shows:
      "Whether most students moved the same way. Six of eight going up is a pattern. Four of eight is not.",
    todo: "If most went up, the class is moving. Look at the few who went down and check their work in class.",
    cannot:
      "It does not say why scores moved, and a few students going down can be a bad test day.",
    tech: "Exact sign test on matched pairs; ties are left out.",
  },
  "growth-speed": {
    title: "Faster or slower than usual",
    say: "The shaded band is how much a typical student in your class changed. Bars far outside it grew a lot more or a lot less.",
    shows: "Which students stand out from your own class, not from a state or national target.",
    todo: "Start with the students who grew slower. Ask what changed for them this year: attendance, a move, a new teacher, a hard unit.",
    cannot: "A slow year can be one off test day. Use it to ask a question, not to label a child.",
    tech: "Robust z-scores (median and median absolute deviation) on year-to-year change.",
  },
  "group-gap": {
    title: "Did this group grow more?",
    say: "We compare the average growth of the students you ticked with everyone else.",
    shows:
      "How big the gap is. Then we shuffle who is in the group thousands of times to see how often a gap this big appears by pure luck.",
    todo: "If the gap is rarely luck, it is worth keeping what the group did. If it often happens by luck, do not read much into it.",
    cannot: "It cannot prove the support caused the growth. Students were not chosen at random.",
    tech: "Permutation test on the difference in mean change, with Cliff's delta as the effect size.",
  },
  "look-alike": {
    title: "Groups that look alike",
    say: "Students close together have a similar mix of listening, speaking, reading and writing.",
    shows: "A starting idea for who could be taught together this week.",
    todo: "Check each group against classroom work, then change it. Groups are for a few weeks, not for the year.",
    cannot:
      "A group is a pattern in scores. It is never a label for a child or a reason to keep students apart.",
    tech: "K-means clustering on the four domain levels, with a silhouette check.",
  },
  "move-together": {
    title: "Skills that move together",
    say: "On the left, students who are higher in one skill are usually higher in the other. On the right there is no clear link.",
    shows: "Which skills can be taught together, and which need their own time.",
    todo: "When two skills move together, add a task in the second when you plan the first.",
    cannot: "A link is not a cause. A small class can show a link by accident.",
    tech: "Spearman rank correlation with a bootstrap interval.",
  },
  "unusual-skill": {
    title: "One skill far from the others",
    say: "Most of this student's skills sit together. One sits well below them.",
    shows: "A skill that may deserve a second look.",
    todo: "Have a short check-in on that skill. If it holds up in class work, plan support there.",
    cannot: "It can be real or one off test day. A score is not a diagnosis.",
    tech: "Robust outlier flag on the gap between a skill and the student's own median.",
  },
  "next-year-range": {
    title: "Where might next year's score land?",
    say: "The open circle is our best guess. The band is where about 8 in 10 students like this one ended up.",
    shows: "A range for planning, built from how your own students' scores moved in past years.",
    todo: "Use the low end of the band to spot students who may need support early. Use the range as a conversation starter.",
    cannot:
      "It is not a promise and it is never used to decide services, placement or reclassification.",
    tech: "Least-squares projection with leave-one-out split-conformal prediction intervals, compared with a no-change baseline.",
  },
  "margin-of-error": {
    title: "A score has a margin of error",
    say: "Every test score is a little fuzzy. The whiskers show how far the true score could reasonably be.",
    shows:
      "When two scores overlap, the difference may just be noise. When they do not overlap, it is a real difference.",
    todo: "Treat overlapping scores as the same for now. Act on gaps that clearly stand apart.",
    cannot:
      "It covers the test's own fuzziness only. It does not cover a bad day, or what the student can do in class.",
    tech: "Standard error of measurement (SEM) bands; difference tested with the square root of the two SEMs squared.",
  },
  "forecast-checked": {
    title: "Do the forecasts come true?",
    say: "We test a forecast on students it has never seen. If it says 80 percent, about 8 in 10 should come true.",
    shows: "Whether the Studio is allowed to show a forecast at all.",
    todo: "Trust a forecast only when it shows as validated. If it does not pass, the Studio shows nothing.",
    cannot:
      "The sample class uses made-up students, so this proves the method works, not that it predicts real children.",
    tech: "Calibration curve and expected calibration error on a held-out, time-ordered test set.",
  },
  "beats-guess": {
    title: "Does the model beat a simple guess?",
    say: "The simplest guess is that nothing changes. A model only counts if it misses by clearly less than that guess.",
    shows: "Whether the extra work of a model is worth it.",
    todo: "If the model does not beat the guess, use the guess: it is easier to explain.",
    cannot: "A smaller average miss still leaves some students far off.",
    tech: "Mean absolute error against the persistence baseline on held-out data.",
  },
  "chance-of-target": {
    title: "The chance of reaching a target",
    say: "The shaded part is the share of likely outcomes that reach your target.",
    shows: "How realistic a goal is for this student, with the uncertainty included.",
    todo: "A goal with a chance near half is a fair stretch. A very low chance suggests a smaller step first.",
    cannot:
      "It is a planning number from a validated model. It is not a score a student is owed or can be denied.",
    tech: "Probability from the predictive distribution of a validated model, shown only when calibration passes.",
  },
  "real-change": {
    title: "Is this change bigger than the margin of error?",
    say: "We compare how far a score moved with how fuzzy each score is.",
    shows: "Whether the change is likely real or could be test-to-test noise.",
    todo: "If the change is larger than the margin, celebrate it and note what worked. If not, wait for more evidence.",
    cannot: "It does not say why the score moved.",
    tech: "Reliable change comparison using reported measurement errors; never calculated when they are missing.",
  },
});

let openCount = 0;

/** Open the popup for one explainer. `opener` gets focus back when it closes. */
export function openExplainer(id, opener = null, detail = "") {
  const ex = EXPLAINERS[id];
  const draw = VISUALS[id];
  if (!ex || !draw) return null;
  const titleId = `piExTitle${++openCount}`;
  const dlg = h(
    "dialog",
    { class: "pi-ex-dialog", "aria-labelledby": titleId, "data-explainer": id },
    h(
      "div",
      { class: "pi-ex-card" },
      h("h2", { id: titleId, class: "pi-ex-title", tabindex: "-1" }, ex.title),
      h("p", { class: "pi-ex-say" }, ex.say),
      h("div", { class: "pi-ex-visual" }, draw()),
      h("p", { class: "fine pi-ex-note" }, "The picture uses made-up numbers to show the idea."),
      detail
        ? h("p", { class: "pi-ex-detail" }, h("strong", {}, "In your results: "), detail)
        : null,
      h(
        "dl",
        { class: "pi-ex-list" },
        h("dt", {}, "What it shows"),
        h("dd", {}, ex.shows),
        h("dt", {}, "What to do"),
        h("dd", {}, ex.todo),
        h("dt", {}, "What it cannot tell you"),
        h("dd", {}, ex.cannot),
      ),
      h(
        "details",
        { class: "pi-ex-tech" },
        h("summary", {}, "Technical name"),
        h("p", {}, ex.tech),
      ),
      h(
        "button",
        { type: "button", class: "btn pi-ex-close", "data-explainer-close": "" },
        "Close",
      ),
    ),
  );
  const close = () =>
    typeof dlg.close === "function" && dlg.open ? dlg.close() : dlg.removeAttribute("open");
  dlg.querySelector("[data-explainer-close]").addEventListener("click", close);
  dlg.addEventListener("click", (e) => e.target === dlg && close());
  dlg.addEventListener("close", () => {
    dlg.remove();
    opener?.focus?.();
  });
  document.body.append(dlg);
  if (typeof dlg.showModal === "function") dlg.showModal();
  else dlg.setAttribute("open", "");
  dlg.querySelector(".pi-ex-title").focus();
  return dlg;
}

/** A button that opens the popup. Keyboard and screen-reader friendly; 44px target. */
export const explainButton = (id, { label = "What does this mean?", detail = "" } = {}) =>
  h(
    "button",
    {
      type: "button",
      class: "btn small pi-ex-btn",
      "data-explain": id,
      "aria-haspopup": "dialog",
      on: {
        click: (e) =>
          openExplainer(id, e.currentTarget, typeof detail === "function" ? detail() : detail),
      },
    },
    label,
  );
