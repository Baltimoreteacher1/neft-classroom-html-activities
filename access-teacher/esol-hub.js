// ESOL Teacher Hub Organizer (access-teacher/esol-hub.js):
// Gives ESOL teachers one clean, calm workspace at the top of the Teacher Hub with three clear choices:
//   1. ACCESS Prep — button/tab that opens the 4 WIDA domains (Listening, Reading, Speaking, Writing)
//      plus ACCESS Prep Hub, Practice Tests, Road to ACCESS Weekly, and Printable Packets.
//   2. Classroom Activities — standalone classroom activities, unit finder by grade/subject, search,
//      vocabulary, reading room, games, printables, and newcomer packs without test-prep clutter.
//   3. WIDA Data & Class Tools — WIDA Data Studio, Live Class, Review Queue, Assignment Builder,
//      Sheet & Card Maker, and Today's Lesson Kit.
// Stays in sync with the hub's grade band (`th:band`) and can jump straight to `#activities` filtered by domain.
import { readTeacherRole, roleFromSearch } from "/access-practice-lab/src/audience.js";
import { BAND_INFO, CONTENT_BANDS, isEarlyBand } from "/access-practice-lab/src/bands.js";
import { loadIndex } from "/access-practice-lab/src/content.js";
import { BASE, bandLabel, html, icon, toHtml } from "/access-practice-lab/src/util.js";
import { hubBand } from "/access-teacher/command-center.js";
import { DOMAIN_TEACHING, KEY_LANGUAGE_USES, SUPPORT_LEVELS, domainTeaching } from "/access-teacher/esol-domains-data.js";
import { renderStudio } from "/access-teacher/esol-domains-view.js";

const WORKSPACE_HOSTS = new Set(["thelanguagepage.com", "www.thelanguagepage.com"]);

export { DOMAIN_TEACHING, KEY_LANGUAGE_USES, SUPPORT_LEVELS, domainTeaching };

export const ESOL_PILLARS = Object.freeze([
  {
    id: "access-prep",
    panelId: "thWidaDomains",
    icon: "tests",
    label: "ACCESS Prep",
    blurb: "Listening, Reading, Speaking, Writing & practice tests.",
  },
  {
    id: "activities",
    panelId: "thJustActivities",
    icon: "grid",
    label: "Classroom Activities",
    blurb: "Unit finder, vocab, reading room, games & newcomers.",
  },
  {
    id: "data-tools",
    panelId: "thDataTools",
    icon: "growth",
    label: "Data & Class Tools",
    blurb: "WIDA Data Studio, live class, review & sheet maker.",
  },
]);

export const WIDA_DOMAINS = Object.freeze([
  {
    id: "Listening",
    slug: "listening",
    icon: "listening",
    verb: "Listen",
    blurb: "Audio tasks, spoken directions, and listening scripts.",
    studio: "/wida-access/listening/",
    studioLabel: "Listening Studio",
  },
  {
    id: "Reading",
    slug: "reading",
    icon: "reading",
    verb: "Read",
    blurb: "Academic texts across ELA, math, science, and social studies.",
    studio: "/wida-access/reading/",
    studioLabel: "Reading Studio",
  },
  {
    id: "Speaking",
    slug: "speaking",
    icon: "speaking",
    verb: "Speak",
    blurb: "Prompted recording tasks with three-tier sample models.",
    studio: "/wida-access/speaking/",
    studioLabel: "Speaking Studio",
  },
  {
    id: "Writing",
    slug: "writing",
    icon: "writing",
    verb: "Write",
    blurb: "Constructed responses with scaffolds and mentor models.",
    studio: "/wida-access/writing/",
    studioLabel: "Writing Studio",
  },
]);

const bandOf = (band) => (CONTENT_BANDS.includes(band) ? band : "6-8");

export function widaDomainLinks(band = "6-8") {
  const b = bandOf(band);
  const early = isEarlyBand(b);
  const q = `?grades=${encodeURIComponent(b)}`;
  return WIDA_DOMAINS.map((d) => ({
    ...d,
    practiceHref: `${BASE}/${d.id}${q}`,
    // Context Lab and the Studios exist for Grades 3-5 and 6-8 only.
    contextLabHref: early ? "" : `${BASE}/domain-lab/${d.id}${q}`,
    studioHref: early ? "" : `${d.studio}${q}`,
  }));
}

/** The Four-Domain Quest (Listen → Speak → Read → Write); Grades 3-5 and 6-8 only, "" for early bands. */
export const fourDomainQuestHref = (band = "6-8") =>
  isEarlyBand(bandOf(band)) ? "" : `${BASE}/four-domains?grades=${encodeURIComponent(bandOf(band))}`;

/** The WIDA Data Studio card, shown in the ESOL hub grid and on the Classroom Teacher page (one definition). */
export const DATA_STUDIO_CARD = Object.freeze({
  id: "data-studio",
  icon: "growth",
  label: "WIDA Data Studio",
  blurb: "Import ACCESS scores and see class patterns, growth, and what to teach next.",
  cta: "Open WIDA Data Studio →",
});

export const dataStudioHref = (band = "6-8") =>
  `/access-teacher/predictive/?grades=${encodeURIComponent(CONTENT_BANDS.includes(band) ? band : "6-8")}`;

export function widaEssentials(band = "6-8") {
  const early = isEarlyBand(CONTENT_BANDS.includes(band) ? band : "6-8");
  return [
    ...(!early
      ? [
          {
            id: "weekly",
            label: "Road to ACCESS Weekly",
            note: "One link a week + family prompt",
            href: "#weekly",
            icon: "calendar",
          },
        ]
      : []),
    {
      id: "printables",
      label: "Printable WIDA Packets",
      note: "Student & teacher packets (Word / PDF)",
      href: "#printables",
      icon: "print",
    },
  ];
}

/** Grammar and Vocabulary for one band. Both programs cover K-8; the extra tools start at Grade 2 and Grade 3. */
export function languageLinks(band = "6-8") {
  const b = bandOf(band);
  const q = `?grades=${encodeURIComponent(b)}`;
  return [
    {
      id: "grammar",
      icon: "writing",
      title: "Grammar",
      text: "Eight lessons for each grade. See it, practice it, write with it.",
      href: `${BASE}/grammar${q}`,
      cta: "Open grammar",
      extra: isEarlyBand(b) ? null : { href: `${BASE}/grammar/check-in${q}`, label: "Find a starting point" },
    },
    {
      id: "vocabulary",
      icon: "words",
      title: "Vocabulary",
      text: "Short word lessons with cards, games and review.",
      href: `${BASE}/vocabulary-academy${q}`,
      cta: "Open vocabulary",
      extra: isEarlyBand(b) ? null : { href: `${BASE}/vocab-sets${q}`, label: "Make my own word list" },
    },
  ];
}

export function justActivityLinks(band = "6-8") {
  const b = CONTENT_BANDS.includes(band) ? band : "6-8";
  const q = `?grades=${encodeURIComponent(b)}`;
  return [
    {
      id: "all-activities",
      group: "find",
      label: "All Activities & Answer Keys",
      note: "Browse every activity for this band and build a playlist.",
      href: "#activities",
      icon: "grid",
      filterDomain: "",
    },
    {
      id: "unit-activities",
      group: "find",
      label: "Unit Lessons & Activities",
      note: "Pick grade, subject and unit: 3 ready lessons, answer keys and printables.",
      href: `/access-teacher/classroom/${q}`,
      icon: "classroom",
    },
    {
      id: "resource-finder",
      group: "find",
      label: "Search All Activities",
      note: "Filter every activity, studio, and game by skill and time.",
      href: `${BASE}/search?for=teacher&grades=${encodeURIComponent(b)}`,
      icon: "search",
    },
    {
      id: "printables-act",
      group: "find",
      label: "Printable Activities",
      note: "Ready-to-print worksheets and answer keys.",
      href: "#printables",
      icon: "print",
    },
    {
      id: "vocab",
      group: "stations",
      label: "Vocabulary & Word Study",
      note: "Custom word lists, flashcards, and academic root builders.",
      href: `${BASE}/vocab-sets${q}`,
      icon: "words",
    },
    {
      id: "reading-room",
      group: "stations",
      label: "Reading Room",
      note: "Leveled stories and content passages with audio support.",
      href: `${BASE}/reading-room${q}`,
      icon: "reading",
    },
    {
      id: "games",
      group: "stations",
      label: "Games & Interactive Worlds",
      note: "Skill-building language games with no timers.",
      href: `${BASE}/explore/play${q}`,
      icon: "worlds",
    },
    {
      id: "newcomer",
      group: "stations",
      label: "Newcomer Resource Packs",
      note: "Bilingual survival vocabulary, routines, and speaking cards.",
      href: `${BASE}/packs${q}`,
      icon: "library",
    },
  ];
}

export function dataAndClassToolLinks(band = "6-8") {
  const b = CONTENT_BANDS.includes(band) ? band : "6-8";
  const q = `?grades=${encodeURIComponent(b)}`;
  return [
    {
      id: "data-studio",
      label: "WIDA Data Studio",
      note: "Import ACCESS scores, see class patterns, and plan next steps.",
      href: `/access-teacher/predictive/${q}`,
      icon: "growth",
      accent: "is-primary",
    },
    {
      id: "live-class",
      label: "Live Class & Join Code",
      note: "Start a class session, share a join code, and collect voice notes.",
      href: "#liveClass",
      icon: "classroom",
    },
    {
      id: "review-queue",
      label: "Speaking & Writing Review",
      note: "Listen to student recordings, score writing, and give feedback.",
      href: "#accReview",
      icon: "speaking",
    },
    {
      id: "assign-builder",
      label: "Assignment Builder",
      note: "Combine activities into one link for students or families.",
      href: "#accAssign",
      icon: "road",
    },
    {
      id: "sheet-maker",
      label: "Sheet & Card Maker",
      note: "Build custom printable vocabulary sheets and sentence cards.",
      href: "/access-teacher/maker/",
      icon: "print",
    },
    {
      id: "lesson-kit",
      label: "Today's Lesson Kit",
      note: "Sentence frames, word cards, and student links for any lesson.",
      href: `/access-teacher/classroom/${q}#kitFrames`,
      icon: "writing",
    },
  ];
}

function renderActivityCard(item) {
  return html`<li>
    <a
      class="eh-act-card"
      href="${item.href}"
      ${item.filterDomain !== undefined ? `data-eh-domain-filter="${item.filterDomain}"` : ""}
    >
      <span class="eh-act-ico" aria-hidden="true">${icon(item.icon)}</span>
      <span class="eh-act-text">
        <strong>${item.label}</strong>
        <span>${item.note}</span>
      </span>
    </a>
  </li>`;
}


const DOMAIN_LINE = Object.freeze({
  listening: "Hear it. Choose the answer.",
  reading: "Read a text. Find the evidence.",
  speaking: "Say it. Record yourself.",
  writing: "Plan it. Write it.",
});

function renderSixCard(c) {
  return html`<li class="eh-six-card ${c.cls}" id="${c.id}">
    <span class="eh-six-ico" aria-hidden="true">${icon(c.icon)}</span>
    <h3>${c.title}</h3>
    <p>${c.text}</p>
    <a class="eh-six-go" href="${c.href}">${c.cta}<span class="visually-hidden"> ${c.sr}</span> ${icon("arrow-right")}</a>
  </li>`;
}

export function mountEsolHub(host) {
  if (!host) return;
  let band = hubBand();
  let activePillar = "access-prep";
  let allTests = [];
  const openTeach = new Set();
  // The ESOL teacher door shows the six cards (Joel, 2026-12-15) plus Grammar and Vocabulary (Joel, 2026-12-16).
  let esolOnly = false;
  try {
    esolOnly = (roleFromSearch(location.search) || readTeacherRole()) === "esol";
  } catch {}

  // On the ESOL Teacher view (?role=esol), collapse the secondary planner fold unless a ?task= deep-link is active.
  try {
    const params = new URLSearchParams(location.search);
    const plannerFold = document.getElementById("thPlannerFold");
    if (plannerFold) {
      if (params.get("task")) plannerFold.open = true;
      else if (params.get("role") === "esol") plannerFold.open = false;
    }
    const pillarParam = params.get("section");
    if (ESOL_PILLARS.some((p) => p.id === pillarParam)) activePillar = pillarParam;
  } catch {}

  function setBand(next) {
    if (!CONTENT_BANDS.includes(next) || next === band) return;
    band = next;
    try {
      const url = new URL(location.href);
      url.searchParams.set("grades", band);
      history.replaceState(history.state, "", url);
    } catch {}
    const { CustomEvent: Ev } = document.defaultView || globalThis;
    document.dispatchEvent(new Ev("th:band", { detail: { band, from: "esol-hub" } }));
    render();
  }

  function setPillar(next) {
    if (!ESOL_PILLARS.some((p) => p.id === next) || next === activePillar) return;
    activePillar = next;
    render();
  }

  /** Grammar and Vocabulary: two slim cards under the six, because they serve all four skills. */
  function languageCards() {
    return html`<ul class="eh-lang" role="list" aria-label="Grammar and vocabulary">
      ${languageLinks(band).map(
        (c) => html`<li class="eh-lang-card is-${c.id}" id="ehLang-${c.id}">
          <span class="eh-lang-ico" aria-hidden="true">${icon(c.icon)}</span>
          <div class="eh-lang-text"><h3>${c.title}</h3><p>${c.text}</p></div>
          <div class="eh-lang-links">
            <a class="eh-lang-go" href="${c.href}">${c.cta} ${icon("arrow-right")}</a>
            ${c.extra ? html`<a class="eh-lang-extra" href="${c.extra.href}">${c.extra.label}</a>` : ""}
          </div>
        </li>`,
      )}
    </ul>`;
  }

  /** One quiet row under the cards: the planning pages. Those pages exist on thelanguagepage.com only. */
  function moreTools() {
    if (!WORKSPACE_HOSTS.has(location.hostname)) return "";
    return html`<nav class="eh-more" aria-label="Plan and make">
      <span class="eh-more-label">Plan and make</span>
      <a href="/strategies/start/">My week</a>
      <a href="/strategies/lesson/">Make an interactive lesson</a>
      <a href="/strategies/packs/">Lesson packs</a>
      <a href="/strategies/curriculum/">Bring my curriculum</a>
      <a href="/tools/">Teacher tools</a>
    </nav>`;
  }

  /** ESOL teacher view: grade band, the six cards in Joel's order, then Grammar and Vocabulary. No tabs, search, folds or extra panels. */
  function renderSixOnly() {
    const by = Object.fromEntries(widaDomainLinks(band).map((d) => [d.slug, d]));
    const bandText = bandLabel(band);
    const tests = isEarlyBand(band) ? [] : allTests.filter((t) => t.band === band);
    const domainCard = (slug) =>
      renderSixCard({ id: `ehSix-${slug}`, cls: `is-${slug}`, icon: by[slug].icon, title: by[slug].id, text: DOMAIN_LINE[slug], href: by[slug].practiceHref, cta: "Practice", sr: by[slug].id });
    host.innerHTML = toHtml(html`
      <div class="eh-band-bar">
        <div class="eh-band-meta">
          <span class="eh-band-kicker">Grade band</span>
          <strong class="eh-band-current">${bandText}</strong>
        </div>
        <div class="band-switch" role="group" aria-label="Grade band for WIDA materials and activities">
          ${CONTENT_BANDS.map(
            (b) => html`<button type="button" class="band-btn" data-eh-band="${b}" aria-pressed="${String(b === band)}" aria-label="${bandLabel(b)}">${BAND_INFO[b]?.short || b}</button>`,
          )}
        </div>
        <span class="visually-hidden" role="status" aria-live="polite">Grade band: ${bandText}</span>
      </div>
      <section class="eh-section eh-panel" id="thWidaDomains" aria-label="ESOL teacher cards for ${bandText}">
        <h2 class="visually-hidden">Skills, tests and language lessons</h2>
        <ul class="eh-six" role="list">
          ${["reading", "writing", "speaking", "listening"].map(domainCard)}
          ${renderSixCard({ id: "ehPracticeTests", cls: "is-tests", icon: "tests", title: "ACCESS Tests Practice", text: tests.length ? `${tests.length} ACCESS-style tests, with keys.` : "ACCESS-style tests, with keys.", href: `${BASE}/tests?grades=${encodeURIComponent(band)}`, cta: "Open", sr: "ACCESS tests practice" })}
          ${renderSixCard({ id: "ehDataStudio", cls: "is-data", icon: DATA_STUDIO_CARD.icon, title: "Data Studio", text: "Import scores. See growth and what to teach next.", href: dataStudioHref(band), cta: "Open", sr: "Data Studio" })}
        </ul>
        ${languageCards()}
      </section>
      ${moreTools()}
    `);
  }

  function render() {
    document.body.classList.toggle("th-esol-only", esolOnly);
    if (esolOnly) return renderSixOnly();
    const domains = widaDomainLinks(band);
    const essentials = widaEssentials(band);
    const activities = justActivityLinks(band);
    const findActivities = activities.filter((a) => a.group === "find");
    const stationActivities = activities.filter((a) => a.group === "stations");
    const dataTools = dataAndClassToolLinks(band);
    const bandText = bandLabel(band);
    const tests = isEarlyBand(band) ? [] : allTests.filter((t) => t.band === band);
    const accessPrepHubHref = `${BASE}/access-prep?grades=${encodeURIComponent(band)}`;

    host.innerHTML = toHtml(html`
      <div class="eh-band-bar">
        <div class="eh-band-meta">
          <span class="eh-band-kicker">Grade band</span>
          <strong class="eh-band-current">${bandText}</strong>
          <span class="eh-band-hint">Applies to all resources in this hub.</span>
        </div>
        <div class="band-switch" role="group" aria-label="Grade band for WIDA materials and activities">
          ${CONTENT_BANDS.map(
            (b) => html`<button
              type="button"
              class="band-btn"
              data-eh-band="${b}"
              aria-pressed="${String(b === band)}"
              aria-label="${bandLabel(b)}"
            >
              ${BAND_INFO[b]?.short || b}
            </button>`,
          )}
        </div>
        <span class="visually-hidden" role="status" aria-live="polite">Grade band: ${bandText}</span>
      </div>

      <div class="eh-pillars" role="tablist" aria-label="ESOL teacher workspace areas">
        ${ESOL_PILLARS.map((p) => {
          const on = p.id === activePillar;
          return html`<button
            type="button"
            role="tab"
            id="eh-tab-${p.id}"
            class="eh-pillar-btn${on ? " is-active" : ""}"
            aria-selected="${String(on)}"
            aria-controls="${p.panelId}"
            tabindex="${on ? "0" : "-1"}"
            data-eh-pillar="${p.id}"
          >
            <span class="eh-pillar-top">
              <span class="eh-pillar-ico" aria-hidden="true">${icon(p.icon)}</span>
            </span>
            <strong class="eh-pillar-title">${p.label}</strong>
            <span class="eh-pillar-blurb">${p.blurb}</span>
          </button>`;
        })}
      </div>

      <section
        class="eh-section eh-panel"
        id="thWidaDomains"
        role="tabpanel"
        aria-labelledby="eh-tab-access-prep"
        ${activePillar === "access-prep" ? "" : "hidden"}
      >
        <div class="eh-panel-head">
          <div>
            <h2 id="ehWidaTitle">WIDA domains for ${bandText}</h2>
          </div>
          <a class="btn btn-primary" href="${accessPrepHubHref}" id="thAccessPrepBtn">
            ${icon("tests")} Open ACCESS Prep Hub →
          </a>
        </div>

        <ul class="eh-six" role="list" aria-label="Pick a domain, the practice tests or the Data Studio">
          ${domains.map((d) => renderSixCard({ id: `ehSix-${d.slug}`, cls: `is-${d.slug}`, icon: d.icon, title: d.id, text: DOMAIN_LINE[d.slug], href: d.practiceHref, cta: "Practice", sr: d.id }))}
          ${renderSixCard({ id: "ehPracticeTests", cls: "is-tests", icon: "tests", title: "Practice Tests", text: tests.length ? `${tests.length} ACCESS-style tests, with keys.` : "ACCESS-style tests, with keys.", href: `${BASE}/tests?grades=${encodeURIComponent(band)}`, cta: "Open", sr: "practice tests" })}
          ${renderSixCard({ id: "ehDataStudio", cls: "is-data", icon: DATA_STUDIO_CARD.icon, title: DATA_STUDIO_CARD.label, text: "Import scores. See growth and what to teach next.", href: dataStudioHref(band), cta: "Open", sr: "WIDA Data Studio" })}
        </ul>
        ${languageCards()}
        <p class="eh-order">
          <strong>Best order:</strong> Listening, Speaking, Reading, Writing.
          ${fourDomainQuestHref(band) ? html`<a href="${fourDomainQuestHref(band)}" id="ehQuestStart">Do all four as a Quest →</a>` : ""}
        </p>

        <details class="eh-essentials" id="ehStudios">
          <summary>
            <strong>Teach it, Context Labs &amp; studios</strong>
            <span>Sentence frames, a teacher move and a pairing for each domain</span>
          </summary>
          <div class="eh-fold-body">
            <div class="eh-studios">
              ${domains.map((d, i) => renderStudio(d, band, i, openTeach))}
            </div>
            <p class="visually-hidden" role="status" aria-live="polite" id="ehStudioStatus"></p>
          </div>
        </details>

        <details class="eh-essentials">
          <summary>
            <strong>More ACCESS prep</strong>
            <span>Tests, weekly practice, packets, and data tools</span>
          </summary>
          <ul class="eh-ess-grid" role="list">
            ${essentials.map(
              (item) => html`<li>
                <a class="eh-ess-card" href="${item.href}">
                  <span class="eh-ess-ico" aria-hidden="true">${icon(item.icon)}</span>
                  <span>
                    <strong>${item.label}</strong>
                    <span>${item.note}</span>
                  </span>
                </a>
              </li>`,
            )}
          </ul>
        </details>
      </section>

      <section
        class="eh-section eh-panel"
        id="thJustActivities"
        role="tabpanel"
        aria-labelledby="eh-tab-activities"
        ${activePillar === "activities" ? "" : "hidden"}
      >
        <div class="eh-panel-head">
          <div>
            <h2 id="ehActTitle">Classroom Activities</h2>
            <p>Ready-to-use practice, unit lessons, reading, and games for ${bandText} — no test-prep setup needed.</p>
          </div>
          <a class="btn btn-primary" href="${BASE}/search?for=teacher&grades=${encodeURIComponent(band)}">
            ${icon("search")} Search All Activities
          </a>
        </div>

        <div class="eh-act-group">
          <p class="eh-sub-label">Find &amp; Assign</p>
          <ul class="eh-act-grid" role="list">
            ${findActivities.map(renderActivityCard)}
          </ul>
        </div>

        <div class="eh-act-group">
          <p class="eh-sub-label">Student Stations &amp; Packs</p>
          <ul class="eh-act-grid" role="list">
            ${stationActivities.map(renderActivityCard)}
          </ul>
        </div>
      </section>

      <section
        class="eh-section eh-panel"
        id="thDataTools"
        role="tabpanel"
        aria-labelledby="eh-tab-data-tools"
        ${activePillar === "data-tools" ? "" : "hidden"}
      >
        <div class="eh-panel-head">
          <div>
            <h2 id="ehDataTitle">WIDA Data &amp; Class Tools</h2>
            <p>Analyze ACCESS scores, run live classes, review student work, and build custom printables.</p>
          </div>
          <a class="btn btn-primary" href="${dataStudioHref(band)}">
            ${icon("growth")} ${DATA_STUDIO_CARD.cta}
          </a>
        </div>

        <ul class="eh-act-grid" role="list">
          ${dataTools.map(
            (item) => html`<li>
              <a class="eh-act-card${item.accent ? ` ${item.accent}` : ""}" href="${item.href}">
                <span class="eh-act-ico" aria-hidden="true">${icon(item.icon)}</span>
                <span class="eh-act-text">
                  <strong>${item.label}</strong>
                  <span>${item.note}</span>
                </span>
              </a>
            </li>`,
          )}
        </ul>
      </section>
    `);
  }

  host.addEventListener("click", (e) => {
    const bandBtn = e.target.closest("[data-eh-band]");
    if (bandBtn) {
      setBand(bandBtn.dataset.ehBand);
      host.querySelector(`[data-eh-band="${bandBtn.dataset.ehBand}"]`)?.focus({ preventScroll: true });
      return;
    }
    const pillarBtn = e.target.closest("[data-eh-pillar]");
    if (pillarBtn) {
      setPillar(pillarBtn.dataset.ehPillar);
      host.querySelector(`[data-eh-pillar="${pillarBtn.dataset.ehPillar}"]`)?.focus({ preventScroll: true });
      return;
    }
    const pairBtn = e.target.closest("[data-eh-pair]");
    if (pairBtn) {
      openPartner(pairBtn.dataset.ehPair);
      return;
    }
    const copyBtn = e.target.closest("[data-eh-copy]");
    if (copyBtn) {
      copyFrames(copyBtn.dataset.ehCopy);
      return;
    }
    const domLink = e.target.closest("[data-eh-domain-filter]");
    if (domLink) {
      const domain = domLink.dataset.ehDomainFilter || "";
      const { CustomEvent: Ev } = document.defaultView || globalThis;
      document.dispatchEvent(new Ev("th:filter-domain", { detail: { domain } }));
    }
  });

  host.addEventListener("keydown", (e) => {
    const pillarBtn = e.target.closest("[data-eh-pillar]");
    if (!pillarBtn) return;
    const idx = ESOL_PILLARS.findIndex((p) => p.id === pillarBtn.dataset.ehPillar);
    if (idx < 0) return;
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const nextIdx =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? ESOL_PILLARS.length - 1
          : step
            ? (idx + step + ESOL_PILLARS.length) % ESOL_PILLARS.length
            : -1;
    if (nextIdx < 0) return;
    e.preventDefault();
    const nextId = ESOL_PILLARS[nextIdx].id;
    setPillar(nextId);
    host.querySelector(`[data-eh-pillar="${nextId}"]`)?.focus({ preventScroll: true });
  });

  // Remember which "Teach it" folds are open so a band change or late test index load keeps them open.
  host.addEventListener(
    "toggle",
    (e) => {
      const id = e.target?.dataset?.ehTeach;
      if (!id) return;
      if (e.target.open) openTeach.add(id);
      else openTeach.delete(id);
    },
    true,
  );

  function announce(text) {
    const status = host.querySelector("#ehStudioStatus");
    if (status) status.textContent = text;
  }

  function openPartner(domainId) {
    const studios = host.querySelector("#ehStudios");
    if (studios) studios.open = true;
    const tile = host.querySelector(`#ehStudio-${domainId}`);
    const fold = tile?.querySelector("details.eh-teach");
    if (!fold) return;
    fold.open = true;
    openTeach.add(domainId);
    tile.scrollIntoView({ block: "nearest", behavior: "auto" });
    fold.querySelector("summary")?.focus({ preventScroll: true });
    announce(`${domainId}: Teach it is open.`);
  }

  async function copyFrames(domainId) {
    const t = domainTeaching(domainId, band);
    if (!t) return;
    const text = [
      `${domainId} sentence frames (${bandLabel(band)})`,
      ...t.frames.map((f) => `${f.level}: ${f.frame}`),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      announce(`${domainId} frames copied.`);
    } catch {
      announce("Copy is not available here. Select the frames and copy them instead.");
    }
  }

  document.addEventListener("th:role", (e) => {
    esolOnly = e.detail?.role === "esol";
    render();
  });

  document.addEventListener("th:band", (e) => {
    if (e.detail?.from !== "esol-hub" && CONTENT_BANDS.includes(e.detail?.band)) {
      band = e.detail.band;
      render();
    }
  });

  render();
  loadIndex()
    .then((index) => {
      allTests = index.tests || [];
      render();
    })
    .catch(() => {});
}
