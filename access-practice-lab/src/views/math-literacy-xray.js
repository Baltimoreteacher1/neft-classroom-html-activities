// Math Literacy Studio: T1 Language X-ray (teacher tool, Grade 6 first).
//
// For one skill + seed, shows a teacher what Layers 0/1 and F1/F4/F5 actually see and say about a
// problem -- the Situation, the authored traps and which ones route to an Error Detective case,
// and home-language bridge status. It renders nothing new: every field comes straight from
// access-practice-lab/src/math-language/x-ray.js's xRayFor(), so the page can never claim more
// than the engine itself does. Tier notes are printed verbatim and first, not buried.
import { loadSkill } from "../mls/content.js";
import { html, icon } from "../util.js";

const seedParam = () => {
  const n = Number(new URLSearchParams(location.search).get("seed"));
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 1;
};

function tierBox(tierNotes) {
  return html`<section class="panel ml-xray-tier">
    <h2>${icon("info")} What this page can honestly claim</h2>
    <ul class="ml-xray-tiers">
      ${Object.entries(tierNotes).map(([k, v]) => html`<li><strong>${k}:</strong> ${v}</li>`)}
    </ul>
  </section>`;
}

function situationBox(x) {
  const s = x.situation;
  return html`<section class="panel">
    <h2>Situation (Layer 0) <span class="fine">source: ${x.situationSource}</span></h2>
    <dl class="ml-xray-dl">
      <dt>Happening</dt>
      <dd>${s.happening || "—"}</dd>
      <dt>Known</dt>
      <dd>${s.known?.length ? s.known.map((k) => `${k.label}: ${k.value}`).join("; ") : "—"}</dd>
      <dt>Unknown</dt>
      <dd>${s.unknown || "—"}</dd>
      <dt>Relationship</dt>
      <dd>${s.relationship || "—"}</dd>
      <dt>Model</dt>
      <dd>${s.model || "—"}</dd>
    </dl>
  </section>`;
}

function trapsBox(x) {
  return html`<section class="panel">
    <h2>
      Traps (F1/F5)
      <span class="fine"
        >${x.trapsRoutedCount} of ${x.trapsTotalCount} route to an authored case</span
      >
    </h2>
    <table class="ml-xray-table">
      <thead>
        <tr>
          <th>Trap</th>
          <th>Routes to</th>
        </tr>
      </thead>
      <tbody>
        ${x.traps.map(
          (t) =>
            html`<tr>
              <td>${t.text} <span class="fine">(${t.misconception})</span></td>
              <td>
                ${t.route.routed ? `Error Detective: ${t.route.belief}` : html`<span class="fine">${t.route.reason}</span>`}
              </td>
            </tr>`,
        )}
      </tbody>
    </table>
  </section>`;
}

function bridgeBox(x) {
  return html`<section class="panel">
    <h2>
      Home-language bridge (F4)
      <span class="fine"
        >${x.bridgeReviewedCount} of ${x.bridgeTotalCount} reviewed and renderable</span
      >
    </h2>
    <p class="fine">
      ${
        x.bridgeReviewedCount
          ? `${x.bridgeReviewedCount} card(s) have a reviewed Spanish cognate and are shown to students.`
          : "None of this skill's vocabulary has a bilingual-speaker-reviewed bridge card yet, so none render to students. This is the honest, intended state until a real review happens -- not a bug."
      }
    </p>
  </section>`;
}

export async function render(ctx, I, sub, h) {
  const skill = sub ? await loadSkill(sub) : null;
  if (!skill) {
    return h.wrap(
      "Language X-ray",
      html`${h.crumbs(I, ["Language X-ray", null])}
        <section class="panel">
          <h1>Language X-ray</h1>
          <p>
            Pick a skill to inspect, e.g. <code>?skill=g6.ratios</code> is not used here -- open
            <a href="${h.mh("x-ray/g6.ratios")}">g6.ratios</a> to see a working example.
          </p>
        </section>`,
    );
  }
  if (!skill.familyId) {
    return h.wrap(
      "Language X-ray",
      html`${h.crumbs(I, ["Language X-ray", null])}
        <section class="panel">
          <h1>Language X-ray · ${skill.title}</h1>
          <p>This skill has no generator family wired up, so Layer 0/1 have nothing to show yet.</p>
          ${h.backLink()}
        </section>`,
    );
  }
  const { xRayFor } = await import("../math-language/x-ray.js");
  const seed = seedParam();
  const x = await xRayFor(skill, skill.params || {}, {
    seed,
    level: 2,
    ctx: skill.contexts?.[0] || "store",
  });
  return h.wrap(
    "Language X-ray",
    html`${h.crumbs(I, [skill.title, h.mh(`skill/${skill.id}`)], ["Language X-ray", null])}
      <header class="panel">
        <p class="eyebrow">Teacher tool · Grade ${skill.grade}</p>
        <h1 tabindex="-1">Language X-ray · ${skill.title}</h1>
        <p class="lead">
          What the math-language engine sees for one problem (seed ${seed}): the situation it
          parsed, every trap it can name and where each one routes, and the home-language bridge
          status. Nothing here is a score or a prediction about a real student.
        </p>
      </header>
      ${tierBox(x.tierNotes)} ${situationBox(x)} ${trapsBox(x)} ${bridgeBox(x)}
      <p class="fine ml-note">
        Built from a seeded, generated problem -- not a real student response. Open a different seed
        with <code>?seed=N</code>.
      </p>
      ${h.backLink(`Back to ${skill.title}`, h.mh(`skill/${skill.id}`))}`,
  );
}
