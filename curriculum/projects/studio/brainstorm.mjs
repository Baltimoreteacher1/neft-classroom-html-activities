/**
 * Plan-stage brainstorm for the App Pricing Engine (unit-6-b). Replaces the old fixed "choose your
 * context" list: students write their own app ideas and star the one to build. The starred idea
 * becomes `state.choice` (the mission context) and `app.concept` (the App Studio idea), so the rest
 * of the Studio, the report and the certificate all carry the student's own words.
 * Pure markup and helpers; studio.js wires the events.
 */
import { MAX_IDEAS } from "./app-lab.mjs";
import { cleanRules } from "./rule-engine.mjs";

export const OPEN_CHOICE_PROJECTS = new Set(["unit-6-b"]);
export const SPARKS = [
  "An app that helps me with ___",
  "An app for people who love ___",
  "An app that fixes the problem of ___",
  "An app that makes ___ more fun",
  "An app to track my ___",
];
const PROMPTS = [
  ["📱", "What do you use every day? What bugs you about it?"],
  ["🎯", "What do you or your friends collect, track or plan?"],
  ["🧩", "What problem at school, at home or in a game could an app fix?"],
  ["🌍", "What would make your team, family or neighborhood easier?"],
];

/** The student's app data, created on first use. */
export function appOf(state) {
  state.workbench ||= {};
  state.workbench.rules ||= cleanRules(null);
  return state.workbench.rules.app;
}

export function brainstormHTML(state, esc) {
  const app = appOf(state);
  const ideas = [...app.ideas];
  while (ideas.length < 3) ideas.push("");
  const chosen = state.choice && ideas.includes(state.choice) ? state.choice : "";
  const rows = ideas
    .map((text, i) => {
      const on = !!text && text === state.choice;
      return `<li class="bs-idea${on ? " is-chosen" : ""}"><label for="bs-idea-${i}">Idea ${i + 1}</label><input id="bs-idea-${i}" type="text" maxlength="60" autocomplete="off" data-bs-idea="${i}" value="${esc(text)}" placeholder="An app that…"><button type="button" class="${on ? "" : "secondary"}" data-bs-pick="${i}" aria-pressed="${on}"${text ? "" : " disabled"}>${on ? "⭐ Building this one" : "⭐ Build this one"}</button></li>`;
    })
    .join("");
  return `<section class="card accent bs"><p class="eyebrow">Brainstorm</p><h3>What app would YOU want to exist?</h3><p>You decide what your app does. Silly, useful, big or small: every idea counts. Write at least three, then star the one you want to build.</p><ul class="bs-prompts">${PROMPTS.map(([e, q]) => `<li><span aria-hidden="true">${e}</span> ${esc(q)}</li>`).join("")}</ul><p class="muted">Stuck? Tap a sentence starter, then fill in the blank.</p><div class="bs-sparks" role="group" aria-label="Sentence starters">${SPARKS.map((s, i) => `<button type="button" class="secondary small" data-bs-spark="${i}">${esc(s)}</button>`).join("")}</div><ol class="bs-ideas">${rows}</ol>${ideas.length < MAX_IDEAS ? '<button type="button" class="secondary small" data-bs-add="1">＋ Another idea</button>' : ""}<p class="bs-chosen" role="status">${chosen ? `Your app idea: <strong>${esc(chosen)}</strong>. Next, Build it!` : "Star one idea to build."}</p></section>`;
}

/**
 * Plain-language brief for the open-idea mission. The registry text in projects.mjs also feeds a
 * generated directory page, so the Studio overrides it here instead of editing the shared source.
 */
const SIMPLE_BRIEF = {
  "unit-6-b": {
    role: "Invent an app and decide what it costs.",
    question: "Can you show how your app's price adds up, so a friend can check it?",
    product: "Your app, its price card, and a bill you can explain.",
    evidence: [
      "Which prices did you add together? Say which parts have x and which are plain numbers.",
      "Show one bundle deal. How do you get the same total two different ways?",
      "Say what x means in your app and what the plain number means.",
    ],
    twist: "Something changes: more users, a price drop or a sale. How does the bill change?",
  },
};
export const simplifyBrief = (project) => (project && SIMPLE_BRIEF[project.id] ? { ...project, ...SIMPLE_BRIEF[project.id] } : project);
