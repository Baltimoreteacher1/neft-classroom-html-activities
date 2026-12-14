// Markup for the ESOL Teacher Hub's Four Studios panel (access-teacher/esol-hub.js): the Four-Domain Quest banner,
// the 3D studio tiles and the "Teach it" fold. Pure string builders; esol-hub.js mounts and wires them.
import { bandLabel, esc, html, icon, raw } from "/access-practice-lab/src/util.js";
import { QUEST_STEPS, domainTeaching, motifScene } from "/access-teacher/esol-domains-data.js";

export function renderQuest(band, href) {
  if (!href) return "";
  return html`<section class="eh-quest" aria-labelledby="ehQuestTitle">
    <div class="eh-quest-copy">
      <p class="eh-quest-kicker">${icon("sparkle")} New for ${bandLabel(band)}</p>
      <h3 id="ehQuestTitle">Four-Domain Quest</h3>
      <p class="eh-quest-lead">
        Students work through one school situation in four stations: words they catch in Listening carry into
        Speaking, and evidence they pin in Reading feeds their Writing.
      </p>
      <div class="eh-quest-actions">
        <a class="eh-quest-start" href="${href}" id="ehQuestStart">Start the Quest ${icon("arrow-right")}</a>
        <a class="eh-quest-project" href="${href}" target="_blank" rel="noopener" data-eh-quest-project="">
          ${icon("external")} Project for class<span class="visually-hidden"> (opens in a new tab)</span>
        </a>
      </div>
    </div>
    <ol class="eh-quest-steps" aria-label="Quest order">
      ${QUEST_STEPS.map(
        (s, i) => html`<li class="eh-quest-step is-${s.slug}">
          <span class="eh-quest-block" aria-hidden="true">${icon(s.icon)}</span>
          <span class="eh-quest-label"><strong>${i + 1}. ${s.verb}</strong><span>${s.note}</span></span>
        </li>`,
      )}
    </ol>
  </section>`;
}

export function renderTeach(d, band, open = false) {
  const t = domainTeaching(d.id, band);
  if (!t) return "";
  return html`<details class="eh-teach" data-eh-teach="${d.id}" ${open ? "open" : ""}>
    <summary>
      <span class="eh-teach-ico" aria-hidden="true">${icon("bulb")}</span>
      <span><strong>Teach it</strong><span class="eh-teach-sub">Language uses, frames, move, pairing</span></span>
    </summary>
    <div class="eh-teach-body">
      <div class="eh-teach-block">
        <p class="eh-teach-label">Key Language Uses</p>
        <ul class="eh-klu" role="list">
          ${t.uses.map((u) => html`<li><strong>${u.name}</strong> <span>${u.gloss}</span></li>`)}
        </ul>
      </div>
      <div class="eh-teach-block">
        <p class="eh-teach-label">Sentence frames · ${bandLabel(band)}</p>
        <ol class="eh-frames" role="list">
          ${t.frames.map(
            (f) => html`<li>
              <span class="eh-frame-level">${f.level}</span>
              <span class="eh-frame-text">${raw(esc(f.frame).replaceAll("___", '<span class="eh-blank">___</span>'))}</span>
            </li>`,
          )}
        </ol>
        <p class="eh-teach-note">Levels name the support a student needs today, not a score.</p>
        <button type="button" class="eh-copy-btn" data-eh-copy="${d.id}">${icon("copy")} Copy frames</button>
      </div>
      <p class="eh-teach-move">${icon("teacher")}<span><strong>Teacher move:</strong> ${t.move}</span></p>
      <button type="button" class="eh-pair-btn is-${t.pair.toLowerCase()}" data-eh-pair="${t.pair}">
        <span class="eh-pair-dot" aria-hidden="true"></span>
        <span><strong>Pair with ${t.pair}:</strong> ${t.pairNote}</span>
        ${icon("arrow-right")}
      </button>
    </div>
  </details>`;
}

export function renderStudio(d, band, index, openTeach) {
  const more = [
    d.contextLabHref && { href: d.contextLabHref, icon: "worlds", label: "Context Lab", note: "Same skill, real scene" },
    d.studioHref && { href: d.studioHref, icon: "classroom", label: "Studio", note: "WIDA practice studio" },
    { href: "#activities", icon: "grid", label: "Activities & keys", note: "Printables and answer keys", filter: d.id },
  ].filter(Boolean);
  return html`<article class="eh-studio is-${d.slug}" id="ehStudio-${d.id}" aria-labelledby="ehStudioTitle-${d.id}">
    <div class="eh-studio-art" aria-hidden="true">
      ${motifScene(d.slug)}
      <span class="eh-studio-num">Studio ${index + 1}</span>
    </div>
    <div class="eh-studio-body">
      <div class="eh-studio-head">
        <span class="eh-studio-ico" aria-hidden="true">${icon(d.icon)}</span>
        <h3 id="ehStudioTitle-${d.id}">${d.id}</h3>
      </div>
      <p class="eh-studio-blurb">${d.blurb}</p>
      <a class="eh-studio-go" href="${d.practiceHref}">Practice ${d.id} ${icon("arrow-right")}</a>
      <ul class="eh-studio-more" role="list" aria-label="More for ${d.id}">
        ${more.map(
          (m) => html`<li>
            <a class="eh-more-link" href="${m.href}" ${m.filter ? raw(`data-eh-domain-filter="${esc(m.filter)}"`) : ""}>
              <span class="eh-more-ico" aria-hidden="true">${icon(m.icon)}</span>
              <span class="eh-more-text"
                ><strong>${m.label === "Studio" ? d.studioLabel : html`<span class="visually-hidden">${d.id} </span>${m.label}`}</strong
                ><span>${m.note}</span></span
              >
              ${icon("chevron-right", "eh-more-chev")}
            </a>
          </li>`,
        )}
      </ul>
      ${renderTeach(d, band, openTeach.has(d.id))}
    </div>
  </article>`;
}

export const motionStill = () =>
  document.documentElement.dataset.a11yMotion === "reduce" ||
  Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

