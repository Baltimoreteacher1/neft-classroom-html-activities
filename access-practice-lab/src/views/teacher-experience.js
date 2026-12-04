// A classroom-ready set of routines built from one existing practice activity.
import { findActivity } from "../content.js";
import { BASE, ensureStylesheet, html, storage } from "../util.js";
import { i18nFor } from "../i18n.js";
import { activityHref } from "./room.js";

const formats = [
  ["lesson", "Ready-to-teach lesson", "A short teaching sequence with supports and an exit ticket."],
  ["game", "Evidence Quest", "A cooperative, teacher-led game with three challenges."],
  ["talk", "Talk & build", "Partner roles, conversation prompts, and a shared response."],
  ["sheet", "Response studio", "A printable student page for independent practice and reflection."],
];
const strings = (x) => (Array.isArray(x) ? x.flatMap(strings) : typeof x === "string" ? [x] : []);
const pick = (x, fallback) => strings(x).find(Boolean) || fallback;
const href = (id, band, domain, mode) => `${BASE}/teacher-experience/${encodeURIComponent(id)}?${new URLSearchParams({ grades: band, domain, ...(mode ? { mode } : {}) })}`;

export async function render(ctx) {
  await ensureStylesheet("teacher-experience.css");
  const q = new URLSearchParams(location.search);
  const found = await findActivity(ctx.route.id, { band: q.get("grades") || ctx.band, domain: q.get("domain") || undefined });
  if (!found?.activity) return { title: "Teacher experience", html: html`<section class="panel"><h1>Activity not found</h1><p>Return to the library and choose an activity.</p><a class="btn" href="${BASE}/library">Open the library</a></section>` };
  const { activity: a, band, domain, level } = found;
  const mode = formats.some(([key]) => key === q.get("mode")) ? q.get("mode") : "";
  const prompt = pick(a.prompt, pick(a.directions, "What do you notice? Explain your thinking."));
  const goal = pick(a.skill, `Practice ${domain.toLowerCase()} and explain your thinking`);
  const passage = strings(a.passage || a.text || a.script);
  const vocab = (Array.isArray(a.vocabulary) ? a.vocabulary : []).filter(Array.isArray).slice(0, 5);
  const frame = pick(a.frames, "I think ___ because ___.");
  const source = activityHref(domain, level, a.id) + `?grades=${encodeURIComponent(band)}`;
  const selected = formats.find(([key]) => key === mode);
  const material = html`<section class="tx-source"><h2>Start with the original activity</h2><p>${a.directions || "Use the original activity as your shared source."}</p>${passage.length ? html`<div class="tx-passage">${passage.map((paragraph) => html`<p>${paragraph}</p>`)}</div>` : html`<p>Open the original activity to see or hear its source material.</p>`}<p><strong>Focus question:</strong> ${prompt}</p><a class="btn" href="${source}">Open original activity ↗</a></section>`;
  const lesson = html`<div class="tx-columns"><section class="tx-card"><h2>Teaching sequence</h2><ol class="tx-steps"><li><strong>Invite · 3 min</strong><p>Introduce the goal: ${goal}. Ask students what they notice and invite a quick response in words, drawing, or conversation.</p></li><li><strong>Model · 4 min</strong><p>Use the source together. Think aloud about the focus question: “${prompt}” Point to the words, image, or sound that informs your thinking.</p></li><li><strong>Practice · 6 min</strong><p>Students complete the original activity, then compare responses with a partner. Ask: “What in the activity helped you decide?”</p></li><li><strong>Transfer · 4 min</strong><p>Students explain their response in a new way: say it, sketch it, or write it for someone who missed the lesson.</p></li><li><strong>Exit · 2 min</strong><p>What is one idea you can explain now? What helped you understand it?</p></li></ol></section><aside class="tx-card"><h2>Make it accessible</h2><p><strong>More support:</strong> ${pick(a.teacher?.lower, "Read or play the source again, pause, and point to key details. Let students rehearse with a partner.")}</p><p><strong>Build independence:</strong> ${pick(a.teacher?.onLevel, "Ask students to name the evidence behind their response.")}</p><p><strong>Extend:</strong> ${pick(a.teacher?.challenge, "Ask students to apply the idea in a new situation and explain the connection.")}</p><p><strong>Language frame:</strong> ${frame}</p>${vocab.length ? html`<h3>Preview words</h3><ul>${vocab.map(([word, definition]) => html`<li><strong>${word}</strong>${definition ? ` — ${definition}` : ""}</li>`)}</ul>` : ""}</aside></div>`;
  const game = html`<section class="tx-card"><p class="tx-kicker">Cooperative game · 10–15 minutes</p><h2>Evidence Quest</h2><p>Work as one class team. Complete each challenge together. The teacher awards a star when the group can explain its thinking; revise and try again as often as needed.</p><div class="tx-challenges"><article><span>01</span><h3>Notice</h3><p>Explore the original activity. Name or show one detail that seems important to this question:</p><blockquote>${prompt}</blockquote></article><article><span>02</span><h3>Make a claim</h3><p>Agree on a response. Have one teammate share it and another point to or describe the detail that supports it.</p><p><em>${frame}</em></p></article><article><span>03</span><h3>Remix</h3><p>Show the same idea in a different way: act it out, draw and label it, or explain it to a new learner. Tell how your version connects to the source.</p></article></div><div class="tx-score" aria-live="polite"><strong>Class stars: <span data-tx-score>0</span> / 3</strong><button class="btn" type="button" data-tx-add>Add a star</button><button class="btn" type="button" data-tx-reset>Reset</button></div><p class="tx-note">Teacher decides when a challenge is complete. No speed or individual scores.</p></section>`;
  const talk = html`<section class="tx-card"><p class="tx-kicker">Partners · 10 minutes</p><h2>Talk & build</h2><ol class="tx-steps"><li><strong>Think quietly.</strong><p>Explore the original activity and consider: ${prompt}</p></li><li><strong>Partner A shares.</strong><p>Give your response and point to or describe a detail that helped you. Try: “${frame}”</p></li><li><strong>Partner B builds.</strong><p>Ask “What makes you say that?” Then add a detail or offer another idea. Switch roles.</p></li><li><strong>Create together.</strong><p>Make a two-sentence explanation, a labeled sketch, or a 30-second spoken explanation. Include the idea and the detail that supports it.</p></li><li><strong>Reflect.</strong><p>What did your partner help you notice?</p></li></ol><p class="tx-note">Invite students to rehearse in any language, use gestures or drawings, and choose whether to speak or write.</p></section>`;
  const sheet = html`<section class="tx-card tx-sheet"><p class="tx-kicker">Student response page</p><h2>${a.title}</h2><p><strong>Goal:</strong> ${goal}</p><p>Think, draw, talk, or write to show what you understand.</p>${passage.length ? html`<h3>Read or listen</h3><div class="tx-passage">${passage.map((paragraph) => html`<p>${paragraph}</p>`)}</div>` : html`<p>Use this page with the original activity so you can see or hear its source.</p>`}<h3>1. Notice</h3><p>What is one detail you notice?</p><div class="tx-lines"></div><h3>2. Respond</h3><p>${prompt}</p>${Array.isArray(a.options) && a.options.length ? html`<ul>${a.options.map((option) => html`<li>${typeof option === "string" ? option : option.text || ""}</li>`)}</ul>` : ""}<div class="tx-lines"></div><h3>3. Explain</h3><p>What helped you decide? ${frame}</p><div class="tx-lines"></div><h3>4. Reflect</h3><p>What would you like to learn or practice next?</p><div class="tx-lines"></div></section>`;
  return { title: `${a.title} · Teach + create`, html: html`<div class="tx-page"><header class="tx-hero"><a href="${source}">← Back to activity</a><p class="tx-kicker">The Language Page · Teacher studio</p><h1 tabindex="-1">Make more of this moment.</h1><p>Turn <strong>${a.title}</strong> into a lesson, a class game, a conversation, or a response page.</p><div class="tx-tags"><span>${domain}</span><span>${band}</span><span>${a.time || "Flexible timing"}</span></div></header><div class="tx-build"><div><strong>Build an editable activity</strong><p>Make a game, worksheet, interactive activity, or other resource from the original content. Available formats depend on the activity.</p></div><button class="btn btn-primary" type="button" data-tx-create="${a.id}">Open Create studio</button></div><nav class="tx-picker" aria-label="Choose an experience">${formats.map(([key, title, description], i) => html`<a class="tx-option ${mode === key ? "is-active" : ""}" href="${href(a.id, band, domain, key)}" aria-current="${mode === key ? "page" : "false"}"><span class="tx-number">0${i + 1}</span><strong>${title}</strong><span>${description}</span><b>${mode === key ? "Selected" : "Create →"}</b></a>`)}</nav>${mode ? html`<div class="tx-output"><div class="tx-output-head"><div><p class="tx-kicker">Created from ${a.title}</p><h2>${selected[1]}</h2></div><button type="button" class="btn" data-tx-print>Print or save as PDF</button></div>${mode === "sheet" ? sheet : html`${material}${mode === "lesson" ? lesson : mode === "game" ? game : talk}`}</div>` : html`<section class="tx-intro"><h2>Choose what you want to create</h2><p>Your selection opens immediately, using the original activity’s prompt and teaching supports. Print a copy or use it on screen.</p></section>`}</div>` };
}

export async function onClick(e, ctx) {
  const create = e.target.closest("[data-tx-create]");
  if (create) {
    await ensureStylesheet("src/create/create.css");
    const [{ openCreate }, { openInStudio }] = await Promise.all([import("../create/panel.js"), import("../create/handoff.js")]);
    const I = i18nFor(ctx);
    openCreate({ S: I.S, lang: I.mode, io: { get: (k) => storage.get(k), set: (k, v) => storage.set(k, v) }, fetchJson: async (url) => { const res = await fetch(url, { credentials: "same-origin" }); if (!res.ok) throw new Error(`fetch ${res.status}`); return res.json(); }, source: { family: "lab-activity", ref: create.dataset.txCreate }, trigger: create, openStudio: (activity) => openInStudio(activity) });
    return true;
  }
  if (e.target.closest("[data-tx-print]")) { window.print(); return true; }
  const score = document.querySelector("[data-tx-score]");
  if (score && e.target.closest("[data-tx-add]")) { score.textContent = String(Math.min(3, Number(score.textContent) + 1)); return true; }
  if (score && e.target.closest("[data-tx-reset]")) { score.textContent = "0"; return true; }
  return false;
}
