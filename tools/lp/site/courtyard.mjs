import { courtyard } from "./courtyard-art.mjs";
import { onPageDisclaimer } from "./practice.mjs";
import { hashFile, html, raw } from "./util.mjs";

const path = "/practice/our-place/";
const asset = (file) =>
  `/lp/assets/${file}?v=${hashFile(new URL("../../../lp/assets/" + file, import.meta.url))}`;
const pins = {
  heat: [
    "Surface temperatures",
    "At noon the sunny bricks measured 98°F. Under the tree, the ground measured 81°F.",
  ],
  path: [
    "Walking route",
    "A cart needs the whole middle path. Either seating area leaves it open.",
  ],
  water: [
    "After rain",
    "Water collects under the tree until noon. The bricks by the library drain quickly.",
  ],
};
const plans = {
  sail: [
    "Shade the bricks",
    "Spend all 6 tokens on a fabric shade sail. Readers stay near the library. No tokens remain for a book box.",
  ],
  move: [
    "Move the benches",
    "Spend 2 tokens to move seats under the tree. The 4 left can buy a book box, but readers walk farther.",
  ],
};
const voices = [
  [
    "Jo · student",
    "I read on the brick side at lunch. By noon the bench feels hot through my jeans. Could we keep a seat close to the library?",
  ],
  [
    "Sam · custodian",
    "I sweep the courtyard each morning. After it rains, a puddle stays under the tree until lunch. I need the middle path clear for my cart.",
  ],
  ["Sam asks", "A shade sail costs our whole budget. Where can we read when the benches get wet?"],
  ["Sam asks", "If we move the benches under the tree, where will readers sit after a storm?"],
];
function speaker(i) {
  const [name, line] = voices[i];
  return html`<div class="cy-voice"><strong>${name}</strong><p>${line}</p><audio controls preload="none" aria-label="Listen to ${name}" src="${asset("courtyard-" + i + ".mp3")}">Read the words above.</audio></div>`;
}
const options = (group, items) =>
  Object.entries(items).map(
    ([key, [name, text]]) =>
      html`<label class="cy-choice"><input type="${group === "pin" ? "checkbox" : "radio"}" name="${group}" value="${key}"><span><strong>${name}</strong> ${text}</span></label>`,
  );
const map = (plan, id) => raw(courtyard(plan, Object.keys(pins), id));
const family = html`<p>Think of a place where people sit outside. What helps them stay cool and dry? Tell each other in any language.</p><p lang="es">Piensen en un lugar donde la gente se sienta al aire libre. ¿Qué les ayuda a mantenerse frescos y secos? Conversen en el idioma que prefieran.</p><small>Spanish draft · Awaiting human review</small>`;
const support = html`<details><summary>Words and a model</summary><p>Shade blocks sunlight. A tradeoff is what you give up to get something else. Drain means water flows away.</p><p>Try “Although ___, I recommend ___ because ___.”</p><p>Another school’s example: “Although the porch is small, I would move the games there because the roof keeps them dry.”</p></details>`;
export function courtyardPage() {
  return {
    path,
    title: "Our Place, Our Voice",
    description:
      "Make a case for a cooler school courtyard. Listen, compare evidence and revise a plan for the school council.",
    navKey: "practice",
    noSignals: true,
    crumbs: [
      { label: "Practice", href: "/practice/" },
      { label: "Our Place, Our Voice", href: path },
    ],
    scripts: [asset("courtyard.js")],
    styles: [asset("courtyard.css")],
    body: html`<div class="wrap cy" lang="en">
<header class="cy-head"><div><p class="cy-tag">School council · 12 minutes</p><h1>Our Place, Our Voice</h1></div>
<div class="cy-row"><button type="button" data-teach hidden>Teacher preview</button><button type="button" data-save hidden>Save on device</button></div></header>
<p role="status" id="cy-status"></p>
<div id="cy-work">
<div class="cy-grid">
<div class="cy-board">
<figure><div id="cy-map" tabindex="-1">${map("", "start")}</div><figcaption id="cy-caption" aria-live="polite">At noon the benches sit in full sun. A path separates them from a shady tree.</figcaption></figure>
<details id="cy-why" hidden><summary>Show why</summary><div></div></details>
</div>
<div class="cy-desk">
<p class="cy-tag" id="cy-progress"></p>
<section><h2>Where could we read on hot days?</h2><p>The courtyard belongs to everyone. By lunch, the benches are too hot. We have six tokens to spend.</p><p>Look across the path. What might make the cooler spot hard to use?</p>
<details><summary>How to take part</summary><p>First, listen or read. Next, pin two facts. Then try a plan. You can point, speak, write or ask a partner to write for you. Do not use real names. Your work stays in this tab unless you save it on this device.</p></details></section>
<section><h2>Who uses this space?</h2><p>Listen to both neighbors or read their words. These people are made up. Whose need will you put first?</p>
${speaker(0)}${speaker(1)}
${options("need", { reader: ["Readers", "Stay near the library."], cart: ["Custodian", "Keep the path clear."] })}</section>
<section><h2>Pin two facts</h2><p>Check the map as you choose. To swap a fact, uncheck one first.</p>${options("pin", pins)}</section>
<section><h2>Try a first plan</h2><p>Choose either plan to see it on the map. Switch as often as you like.</p>${options("first", plans)}<a class="cy-look" href="#cy-map">Check my map</a>
<label>Tell a partner what you gain and give up. Say it aloud or jot a note in any language.<textarea name="draft" rows="2" maxlength="180" dir="auto"></textarea></label>${support}
<details><summary>Practice with a partner</summary><p>Point to a pin. Ask “How does that fact support your idea?” Then trade jobs. Ask “What does the plan leave out?”</p></details></section>
<section><h2>Keep it or change it?</h2><div id="cy-q">${speaker(2)}${speaker(3)}</div>
<p>Check the rain note against your plan. Water collects under the tree until noon. The bricks drain quickly.</p>
${options("final", plans)}<a class="cy-look" href="#cy-map">Check my map</a>
<details><summary>Ask someone at home · Optional</summary>${family}</details>
<label>Why keep or change your plan? Use a pinned fact and answer Sam in English.<textarea name="reason" required rows="4" maxlength="280" dir="auto"></textarea></label>
${support}</section>
<section><h2>Your decision card</h2><div id="cy-card"></div>
<details><summary>A question for home</summary>${family}</details>
<details><summary>Try another challenge</summary><p>The library closes for a week. Where would you put a reading spot for younger children? Ask a partner to challenge your choice.</p></details>
<a href="/practice/">Finish and return to practice</a></section>
<p id="cy-error" role="alert"></p>
<div class="cy-row" id="cy-nav" hidden><button data-back>Back</button><button class="cy-primary" data-next>Meet the neighbors</button></div>
</div></div>
<div class="cy-row cy-foot" hidden><small>Saved work is visible to others on this device.</small><button data-clear>Erase saved copy</button></div>
</div>
<article id="cy-teacher"><h2>Teacher preview</h2><p>Students weigh two needs, cite observations and defend or revise a claim. Use the <a href="${path}">student route</a> in pairs. Read both roles aloud for younger learners and let them point or dictate.</p>
<p>Pause before Sam’s question. Ask partners to predict what rain changes. Listen for “although” to signal a tradeoff and “because” to connect evidence to a choice.</p>
<h3>Evidence guide</h3><p>Both plans keep the route open. Shade over the bricks protects access near the library, but uses all six tokens. Moving seats saves four tokens and uses existing shade. Ask where readers go while the puddle dries. Ground readings do not predict an exact temperature under a new sail.</p>
<p>If a student lists numbers, ask what the difference means for readers. If they link evidence to a claim, ask them to address a competing need. This task describes today’s reasoning only.</p>
<h3>Family question</h3>${family}
<div class="cy-row" hidden><button data-paper>Print student sheet</button><button data-guide>Print guide</button></div></article>
<article id="cy-paper" hidden><h2>Courtyard council</h2><p>How can we make outdoor reading cooler at lunch? Circle two facts and sketch your first plan.</p>${map("", "paper")}
${speaker(0)}${speaker(1)}${Object.values(pins).map(([, v]) => html`<p>○ ${v}</p>`)}
${Object.values(plans).map(([, v]) => html`<p>□ ${v}</p>`)}
<p>Tell a partner what you give up. Sam asks where readers can sit after rain. Will you change your plan?</p>
<p>My final plan and whose needs I considered __________________________________</p><p>My two facts support this plan because _______________________________________</p></article>
${Object.keys(plans).map((k) => html`<template id="cy-${k}">${map(k, k)}</template>`)}
${onPageDisclaimer()}</div>`,
  };
}
