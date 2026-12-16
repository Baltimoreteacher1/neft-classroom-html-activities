// /styleguide/: the Language Atlas design system as the front layer uses it. Tokens are read from the one
// stylesheet (/lp/assets/site.css); swatches paint through the CSSOM (CSP forbids inline style attributes).
import { art, DOMAIN_CLASS, emblem, sectionHead } from "./atlas.mjs";
import { icon } from "./icons.mjs";
import { DOMAINS, html, raw } from "./util.mjs";

export const styleguideHero = () => ({
  eyebrow: "Design system",
  title: ["Language", { t: "Atlas", em: true }],
  size: "lg",
  lede: html`Tokens, motifs and states used by every front-layer page. One stylesheet: <code>/lp/assets/site.css</code>. The shared block comes from <code>engine/design/atlas.css</code>. No purple, violet or lavender anywhere.`,
  mini: true,
});

const sw = (token, note = "") =>
  html`<div class="at-swatch"><div class="swatch" data-swatch="var(${token})"></div><p><code>${token}</code>${note ? html`<br><span class="muted">${note}</span>` : ""}</p></div>`;

const ROLES = [
  ["fill", "white text on it"],
  ["ink", "text on paper"],
  ["soft", "tint field"],
  ["bright", "art and large shapes"],
  ["deep", "art shadows, dark bands"],
];
const PREFIX = { listening: "listen", reading: "read", speaking: "speak", writing: "write" };
const MOTIF = {
  listening: "concentric sound arcs, ear",
  reading: "open page, lines of text",
  speaking: "speech bubbles with tails",
  writing: "pencil stroke, underline, nib",
};

export function styleguide() {
  return html`<div class="wrap at-main at-styleguide">
<section class="at-section" aria-labelledby="sg-domains">
${sectionHead({ id: "sg-domains", eyebrow: "Color carries meaning", title: "Four domains, four color stories" })}
<p>The logo's four squares become the four language skills. A domain is never shown by colour alone: every use has its symbol, its word and its colour. A container sets one story with a class such as <code>d-reading</code>, and everything inside reads <code>--room</code>, <code>--room-ink</code>, <code>--room-soft</code>, <code>--room-bright</code> and <code>--room-deep</code>.</p>
<div class="at-sg-domains">${DOMAINS.map(
    (d) => html`<div class="at-sg-domain ${DOMAIN_CLASS[d.slug]}">
  <p class="atlas-domain-tag">${emblem(d.slug)} ${d.label}</p>
  <p class="muted">${MOTIF[d.slug]}</p>
  <div class="at-swatch-row">${ROLES.map(([r, note]) => sw(`--${PREFIX[d.slug]}-${r}`, note))}</div></div>`,
  )}</div></section>
<section class="at-section" aria-labelledby="sg-colors">
${sectionHead({ id: "sg-colors", eyebrow: "Surfaces", title: "Harbor and paper" })}
<div class="at-swatch-row">${[
    ["--harbor-950", "header, footer"],
    ["--harbor-900", "colour-blocked bands"],
    ["--harbor-800", "brand navy, primary button"],
    ["--harbor-700", ""],
    ["--harbor-300", ""],
    ["--paper", "page"],
    ["--paper-deep", ""],
    ["--paper-warm", ""],
    ["--paper-sky", ""],
    ["--paper-blush", ""],
    ["--on-dark", "text on a dark band"],
    ["--on-dark-muted", "secondary text on a dark band"],
  ].map(([t, n]) => sw(t, n))}</div>
<p class="muted">Text on a dark band uses only the <code>--on-dark*</code> tokens (7.6:1 or better on <code>--harbor-900</code>). Success <code>#1b7a4b</code> and error <code>#b42318</code> are reserved for answer feedback and form errors.</p></section>
<section class="at-section" aria-labelledby="sg-shape">
${sectionHead({ id: "sg-shape", eyebrow: "Shape and depth", title: "One scale for corners, shadows and edges" })}
<ul>
<li>Corners: <code>--radius-xs</code> 4px, <code>--radius-sm</code> 8px, <code>--radius-md</code> 12px (the default <code>--radius</code>), <code>--radius-lg</code> 16px, <code>--radius-xl</code> 20px, <code>--radius-pill</code>. No other values.</li>
<li>Depth: <code>--shadow</code> for a resting card, <code>--shadow-lift</code> under the pointer, <code>--paper-step</code> for a sheet. <code>--shadow</code> and <code>--shadow-lift</code> turn off in every theme; the contrast theme also removes <code>--paper-step</code>.</li>
<li>Edges: <code>--line</code> and <code>--line-strong</code> divide content. Inputs, selects and pill links use <code>--border-control</code> (3.6:1 on white), so a field's edge can be seen.</li>
<li>Focus: <code>--focus-ring</code>, a 3px ring 2px outside the element.</li>
</ul>
<p class="muted">Token reference: <code>docs/language-page/design/tokens.md</code>.</p></section>
<section class="at-section" aria-labelledby="sg-type">
${sectionHead({ id: "sg-type", eyebrow: "Type", title: ["Three voices, one", { t: "page", em: true }] })}
<p class="atlas-display">Display, Plus Jakarta Sans 700</p>
<p class="atlas-display-lg">Headlines carry one <em>serif voice</em> word</p>
<p class="atlas-display-md">Section heading in the medium step</p>
<p class="at-sg-read">Reading prose is Source Serif 4. Passages, transcripts and the voice word use it, so the part students read is set differently from the part that tells them where to click.</p>
<p>Interface text is Inter at 18px (20px in student view). Codes use <code>JetBrains Mono</code>. All fonts are self-hosted; the Display panel's Reading-friendly option swaps every family for Lexend.</p></section>
<section class="at-section" aria-labelledby="sg-motifs">
${sectionHead({ id: "sg-motifs", eyebrow: "Motifs", title: "Bands, edges, folds and paper" })}
<div class="at-sg-motifs">
<div class="atlas-band atlas-grain at-sg-band"><p class="atlas-eyebrow">Band</p><p class="atlas-display-md">A Harbor band with <em>grain</em></p><p>Colour-blocked sections, white text, and a paper-cut edge into the page.</p></div>
<div class="atlas-edge atlas-edge--from-band at-sg-edge" aria-hidden="true"></div>
<div class="at-sg-pair">
<div class="atlas-sheet atlas-sheet--stripe d-reading"><p><strong>Sheet</strong> with a domain stripe</p><p class="muted">A border and a hard 3px offset shadow instead of a blur.</p></div>
<div class="panel atlas-fold d-writing"><p><strong>Fold</strong></p><p class="muted">The folded corner marks a page you read.</p></div>
</div>
<p class="atlas-rule"><span class="atlas-quad" aria-hidden="true"><i></i><i></i><i></i><i></i></span></p>
</div></section>
<section class="at-section" aria-labelledby="sg-states">
${sectionHead({ id: "sg-states", eyebrow: "States", title: "Empty, loading, error and complete" })}
<ul class="at-sg-states">${[
    ["state-empty", "Empty", "Nothing here yet, and what to do next."],
    ["state-loading", "Loading", "Short and calm; never a spinner alone."],
    ["state-error", "Error", "Say what happened and how to recover."],
    ["state-complete", "Complete", "Celebratory but calm."],
  ].map(
    ([n, h, p]) =>
      html`<li>${art(n)}<p><strong>${h}</strong><br><span class="muted">${p}</span></p></li>`,
  )}</ul></section>
<section class="at-section" aria-labelledby="sg-choices">
${sectionHead({ id: "sg-choices", eyebrow: "Practice", title: "Answer choices and feedback" })}
<div class="at-sg-choices d-reading">
<ul class="choices">
<li><button type="button" class="choice" aria-pressed="false"><span class="letter" aria-hidden="true">A</span><span>Resting</span></button></li>
<li><button type="button" class="choice" aria-pressed="true"><span class="letter" aria-hidden="true">B</span><span>Selected</span></button></li>
<li><button type="button" class="choice right" aria-pressed="true"><span class="letter" aria-hidden="true">C</span><span>Correct</span></button></li>
<li><button type="button" class="choice wrong" aria-pressed="true" disabled><span class="letter" aria-hidden="true">D</span><span>Not quite, try again</span></button></li>
</ul>
<div class="feedback right"><strong>Yes.</strong> The reason it is right.</div>
<div class="feedback wrong"><strong>Not quite.</strong> A hint that points back to the text. <span>Try again.</span></div>
</div></section>
<section class="at-section"><h2 class="atlas-display-md">Buttons</h2><div class="btn-row"><button class="btn" type="button">Primary</button><button class="btn secondary" type="button">Secondary</button><button class="btn ghost" type="button">Ghost</button><button class="btn small" type="button">Small</button><button class="btn" type="button" disabled>Disabled</button></div></section>
<section class="at-section"><h2 class="atlas-display-md">Cards and chips</h2><div class="grid cols-3"><article class="card"><span class="card-icon">${raw(icon("book"))}</span><h3><a class="card-link" href="#">A card</a></h3><p>The whole card is one link target.</p><div class="meta"><span class="chip">Chip</span><span class="chip teal">Teal</span><span class="chip amber">Amber</span></div></article></div></section>
<section class="at-section"><h2 class="atlas-display-md">Tabs</h2><div class="tabs" data-tabs><div role="tablist" aria-label="Demo tabs"><button type="button" role="tab" id="sg-t1" aria-controls="sg-p1" aria-selected="true">First</button><button type="button" role="tab" id="sg-t2" aria-controls="sg-p2" aria-selected="false" tabindex="-1">Second</button></div><div role="tabpanel" id="sg-p1" aria-labelledby="sg-t1"><p>First panel.</p></div><div role="tabpanel" id="sg-p2" aria-labelledby="sg-t2" hidden><p>Second panel.</p></div></div></section>
<section class="at-section"><h2 class="atlas-display-md">Accordion</h2><details class="accordion"><summary><span>Show more</span></summary><div class="body"><p>Hidden content.</p></div></details></section>
<section class="at-section"><h2 class="atlas-display-md">Modal and toast</h2><div class="btn-row"><button type="button" class="btn secondary" data-a11y-open>Open the Display panel</button><button type="button" class="btn secondary" data-demo-toast>Show a toast</button></div></section>
<section class="at-section"><h2 class="atlas-display-md">Form fields</h2><div class="grid cols-2"><div class="field"><label for="sg-in">Text field</label><input type="text" id="sg-in" value="Hello"><span class="hint">A hint under the field.</span></div><div class="field"><label for="sg-sel">Select</label><select id="sg-sel"><option>One</option><option>Two</option></select></div></div><label class="check"><input type="checkbox" checked> <span>Checkbox</span></label></section>
<section class="at-section"><h2 class="atlas-display-md">Audio player</h2><div class="btn-row"><button type="button" class="btn" data-say="This is the read-aloud audio player.">${raw(icon("play"))} Play</button></div></section>
<section class="at-section"><h2 class="atlas-display-md">Progress</h2><p class="progress-label">3 of 6</p><div class="progress" role="progressbar" aria-valuenow="50" aria-valuemin="0" aria-valuemax="100" aria-label="Progress"><span data-progress-demo></span></div></section>
<section class="at-section"><h2 class="atlas-display-md">Empty, loading and alert states</h2><div class="grid cols-3"><div class="empty"><h3>No saved sets yet</h3><p>Finish a practice set and it appears here.</p></div><p class="empty empty--loading">Opening your playlist…</p><div class="empty empty--alert"><h3>This link is incomplete</h3><p>Ask for the link again, or <a href="/practice/">browse practice</a>.</p></div></div></section>
<section class="at-section"><h2 class="atlas-display-md">Filter bar</h2><div class="filter-bar"><div class="field"><label for="sg-f">Grades</label><select id="sg-f"><option>All</option></select></div></div></section>
<section class="at-section"><h2 class="atlas-display-md">Notes</h2><p class="note">A teal note.</p><p class="note amber">An amber note. <span class="approx">approximate</span></p></section>
<section class="at-section"><h2 class="atlas-display-md">Print header</h2><p>Every printable page starts with a print header (name and date lines) that only appears on paper. Bands print white with black text; art and edges are hidden.</p></section>
<section class="at-section"><h2 class="atlas-display-md">Motion and access</h2><p>Motion is one short rise, 420ms, and only for orientation or feedback. <code>prefers-reduced-motion</code> turns it off; <code>forced-colors</code> draws borders in system colours; every target is 44px or more; focus is a 3px ring that shows on light and dark bands.</p></section>
</div>`;
}
