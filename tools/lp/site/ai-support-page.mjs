// Supporting your student with AI (/access-guide/families/ai-help/).
// A calm, subject-neutral family guide: the rule, a prompt builder, three quick checks, and optional extras.
// Content: tools/lp/data/ai-support.json ({en, es} everywhere). Behavior: lp/assets/ai-support.js (CSP script-src 'self',
// no inline JS or CSS). The page makes no request: the prompt is built on the device and the family pastes it into the
// AI tool they choose. Language switching reuses the Family Resources bilingual view (family-resources.js).
import { langBar } from "./family-resources.mjs";
import { icon } from "./icons.mjs";
import { hashFile, html, raw } from "./util.mjs";

const bi = (o) =>
  html`<span class="fr-bi"><span class="fr-en" lang="en">${o.en}</span><span class="fr-es" lang="es">${o.es}</span></span>`;
const ico = (name) => raw(icon(name, { cls: "ai-ico" }));

export const aiSupportHero = () => ({
  size: "lg",
  eyebrow: { t: "Family Resources · Any subject, any grade", k: "fr.ai.eyebrow" },
  title: [
    { t: "Supporting your student", k: "fr.ai.h1a" },
    { t: "with AI", em: true, k: "fr.ai.h1b" },
  ],
  lede: {
    t: "Simple steps for using AI to help with homework in any subject, without it doing the thinking. English, Spanish, or both. Free, private, no account.",
    k: "fr.ai.lede",
  },
  mini: true,
});

const stepHead = (n, id, title, text) => html`<header class="ai-step-head">
  <span class="ai-n" aria-hidden="true">${n}</span>
  <div><h2 id="${id}">${bi(title)}</h2>${text ? html`<p>${bi(text)}</p>` : ""}</div>
</header>`;

const option = (o, label = o.label) =>
  html`<option value="${o.value}" data-en="${label.en}" data-es="${label.es}">${label.en}</option>`;

const select = (id, label, items) => html`<div class="ai-field">
  <label for="${id}">${bi(label)}</label>
  <select id="${id}" data-ai-field="${id.replace("ai-", "")}">${items.map((o) => option(o))}</select>
</div>`;

const intro = (d) => html`<section class="ai-step" aria-labelledby="ai-s1">
  ${stepHead(1, "ai-s1", d.title, d.text)}
  <ol class="ai-routine">
    ${d.routine.map(
      (r, i) => html`<li class="ai-routine-card">
        <span class="ai-routine-ico">${ico(r.icon)}</span>
        <strong>${bi(r.title)}</strong>
        <span class="ai-say">${bi(r.say)}</span>
        <span class="ai-routine-n" aria-hidden="true">${i + 1}</span>
      </li>`,
    )}
  </ol>
  <div class="ai-fit">
    <div class="ai-fit-col ai-fit-yes">
      <h3>${bi(d.goodTitle)}</h3>
      <ul>${d.good.map((g) => html`<li>${bi(g)}</li>`)}</ul>
    </div>
    <div class="ai-fit-col ai-fit-no">
      <h3>${bi(d.notTitle)}</h3>
      <ul>${d.not.map((g) => html`<li>${bi(g)}</li>`)}</ul>
    </div>
  </div>
</section>`;

const builder = (b) => html`<section class="ai-step ai-builder" aria-labelledby="ai-s2">
  ${stepHead(2, "ai-s2", b.title, b.text)}
  <div class="ai-grid">
    ${select("ai-grade", b.gradeLabel, b.grades)}
    ${select("ai-subject", b.subjectLabel, b.subjects)}
    <div class="ai-field ai-field--wide">
      <label for="ai-topic">${bi(b.topicLabel)}</label>
      <input id="ai-topic" type="text" maxlength="120" autocomplete="off" data-ai-field="topic" data-en="${b.topicPlaceholder.en}" data-es="${b.topicPlaceholder.es}" placeholder="${b.topicPlaceholder.en}" aria-describedby="ai-topic-hint">
      <p class="ai-hint" id="ai-topic-hint">${bi(b.topicHint)}</p>
    </div>
    ${select("ai-need", b.needLabel, b.needs)}
    ${select("ai-reply", b.replyLabel, b.replies)}
  </div>
  <div class="ai-out">
    <p class="ai-out-label" id="ai-out-label">${bi(b.outputLabel)}</p>
    <pre class="ai-prompt" tabindex="0" aria-labelledby="ai-out-label" data-ai-output></pre>
    <p class="ai-privacy">${ico("guide")}<span>${bi(b.privacy)}</span></p>
  </div>
  <div class="ai-actions no-print">
    <a class="btn btn-primary ai-open" href="${b.gemini.href}" target="_blank" rel="noopener" data-ai-open>
      <span>${bi(b.copyOpen)}</span><span aria-hidden="true">↗</span>
    </a>
    <button type="button" class="btn secondary" data-ai-copy>${raw(icon("copy", { cls: "ai-ico" }))}<span>${bi(b.copyOnly)}</span></button>
  </div>
  <p class="ai-after no-print">${bi(b.after)}</p>
  <p class="ai-others no-print"><span>${bi(b.others)}</span>
    ${b.tools.map((t) => html`<a href="${t.href}" target="_blank" rel="noopener" data-ai-open>${t.name}</a>`)}
  </p>
</section>`;

const checks = (c) => html`<section class="ai-step" aria-labelledby="ai-s3">
  ${stepHead(3, "ai-s3", c.title)}
  <ul class="ai-checks">
    ${c.items.map(
      (i) => html`<li class="ai-check-card">
        <span class="ai-check-ico">${ico(i.icon)}</span>
        <strong>${bi(i.title)}</strong>
        <span>${bi(i.text)}</span>
      </li>`,
    )}
  </ul>
</section>`;

const scripts = (s) => html`<details class="ai-more">
  <summary>${bi(s.title)}</summary>
  <div class="ai-more-body">
    <ul class="ai-rescue">
      ${s.rescue.map(
        (r) =>
          html`<li><strong>${bi(r.when)}</strong><span class="ai-say">${bi(r.say)}</span></li>`,
      )}
    </ul>
    <h3>${bi(s.quickTitle)}</h3>
    <dl class="ai-quick">
      ${s.quick.map((q) => html`<div><dt>${bi(q.label)}</dt><dd>${bi(q.say)}</dd></div>`)}
    </dl>
  </div>
</details>`;

const agreement = (a) => html`<details class="ai-more">
  <summary>${bi(a.title)}</summary>
  <div class="ai-more-body">
    <p>${bi(a.text)}</p>
    <ul class="ai-agree">
      ${a.items.map(
        (it, i) =>
          html`<li><label class="ai-agree-item"><input type="checkbox" data-ai-agree="${i}"><span>${bi(it)}</span></label></li>`,
      )}
    </ul>
    <div class="ai-actions no-print">
      <button type="button" class="btn secondary" data-ai-agree-copy>${bi(a.copy)}</button>
      <button type="button" class="btn secondary" data-ai-agree-print>${bi(a.print)}</button>
    </div>
  </div>
</details>`;

const goodToKnow = (g) => html`<details class="ai-more">
  <summary>${bi(g.title)}</summary>
  <div class="ai-more-body">
    <ul class="ai-know">${g.items.map((i) => html`<li>${bi(i)}</li>`)}</ul>
    <h3>${bi(g.moreTitle)}</h3>
    <ul class="ai-links">
      ${g.more.map(
        (m) =>
          html`<li><a href="${m.href}" target="_blank" rel="noopener">${m.name}<span class="visually-hidden"> (${bi(g.opensNew)})</span></a> <span>${bi(m.text)}</span></li>`,
      )}
    </ul>
  </div>
</details>`;

/** Print-only sheet filled by ai-support.js from the checked items, so "Print agreement" prints one clean page. */
const printSheet = () =>
  html`<section class="ai-print-sheet" data-ai-print-sheet aria-hidden="true"><h2 data-ai-print-title></h2><ul data-ai-print-list></ul><p data-ai-print-close></p></section>`;

/** The page's client data: every phrase and template the script needs, from the same file the page renders. */
export const aiSupportClientData = (d) => ({
  grades: d.builder.grades,
  subjects: d.builder.subjects,
  needs: d.builder.needs,
  replies: d.builder.replies,
  topicLine: d.builder.topicLine,
  template: d.builder.template,
  agreement: {
    heading: d.agreement.heading,
    closing: d.agreement.closing,
    items: d.agreement.items,
  },
});

// Page styles load only on this page (like the other page-only stylesheets), so site.css, which every page waits for, stays small.
const cssHash = () => hashFile(new URL("../../../lp/assets/ai-support.css", import.meta.url));

export const aiSupportPage = (
  d,
) => html`<link rel="stylesheet" href="/lp/assets/ai-support.css?v=${cssHash()}">
<div class="wrap at-main fr-root ai-root" data-fr-page="ai" data-fr-view="en" data-fr-active-grade="k-1">
  <div class="ai-lang no-print">${langBar("ai")}</div>
  ${intro(d.intro)}
  ${builder(d.builder)}
  ${checks(d.checks)}
  <div class="ai-extras no-print">
    ${scripts(d.scripts)}
    ${agreement(d.agreement)}
    ${goodToKnow(d.goodToKnow)}
  </div>
  ${printSheet()}
</div>`;
