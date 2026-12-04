// Teacher Hub "Teacher tools" tab (access-teacher/tools-directory.js): the planning, teaching, data and family tools,
// listed from the one catalog (tools-catalog.js). A tool marked "Opens here" is served on thelanguagepage.com; the rest
// open on eduwonderlab.com because they read class or student records kept there. The tab adds a class strip, task
// starters, and a personal shelf (starred and recent tools).
import { html, toHtml } from "/access-practice-lab/src/util.js";
import { readRoster, activeClass } from "/assets/tt-kit/roster.js";
import { TASK_STARTERS, TEACHER_TOOLS, TOOL_GROUPS, toolHref } from "/access-teacher/tools-catalog.js";
import { favorites, isFavorite, recents, recordOpen, toggleFavorite } from "/access-teacher/tools-shelf.js";

const host = document.getElementById("thTools");
const state = { q: "", filter: "all" };
const FILTERS = [
  { id: "all", label: "All tools" },
  ...TOOL_GROUPS.map((g) => ({ id: g.id, label: g.label })),
  { id: "here", label: "Opens here" },
  { id: "edu", label: "Opens on EduWonderLab" },
];

const bySlug = (slug) => TEACHER_TOOLS.find((t) => t.slug === slug);
const haystack = (t) => `${t.title} ${t.blurb} ${t.keywords} ${t.note}`.toLowerCase();
const matches = (t) => {
  const f = state.filter;
  if (f === "here" && t.home !== "lp") return false;
  if (f === "edu" && t.home !== "edu") return false;
  if (TOOL_GROUPS.some((g) => g.id === f) && t.group !== f) return false;
  return state.q.split(/\s+/).filter(Boolean).every((w) => haystack(t).includes(w));
};

const openAttrs = (t) => (t.home === "lp" ? "" : 'target="_blank" rel="noopener"');
const openLabel = (t) => `Open ${t.title}${t.home === "lp" ? "" : " on EduWonderLab (new tab)"}`;

const card = (t) => {
  const here = t.home === "lp";
  const starred = isFavorite(t.slug);
  return html`<li class="ttd-card">
    <div class="ttd-card-top">
      <h4>${t.title}</h4>
      <button type="button" class="ttd-star" data-tt-star="${t.slug}" aria-pressed="${starred}" aria-label="Pin ${t.title} to your shelf" title="${starred ? "Remove from your shelf" : "Pin to your shelf"}">${starred ? "★" : "☆"}</button>
    </div>
    <p>${t.blurb}</p>
    ${t.note ? html`<p class="ttd-note">${t.note}</p>` : ""}
    <p class="ttd-foot">
      <span class="ttd-badge ${here ? "is-here" : "is-edu"}">${here ? "Opens here" : "Opens on EduWonderLab · sign in"}</span>
      <a class="btn small" data-tt-open="${t.slug}" href="${toolHref(t)}" ${openAttrs(t)} aria-label="${openLabel(t)}">Open</a>
    </p>
  </li>`;
};

const shelfLink = (t) =>
  html`<a class="ttd-shelf-link" data-tt-open="${t.slug}" href="${toolHref(t)}" ${openAttrs(t)}>${t.title}</a>`;

function classStrip() {
  const c = activeClass(readRoster());
  const text = c
    ? `${c.name}: ${c.students.length} student${c.students.length === 1 ? "" : "s"}. Your tools can use this list.`
    : "Add your class list once and every tool on this site can use it. It stays in this browser.";
  return html`<div class="ttd-class no-print">
    <p><strong>${c ? "Your class" : "Start here"}</strong> ${text}</p>
    <div class="ttd-class-actions">
      <button type="button" class="btn small" data-tt-open-kit="class">${c ? "Edit class list" : "Add my class"}</button>
      <button type="button" class="btn small" data-tt-open-kit="backup">Back up &amp; restore</button>
    </div>
  </div>`;
}

function starters() {
  const items = TASK_STARTERS.map((s) => ({ s, t: bySlug(s.slug) })).filter((x) => x.t);
  return html`<section class="ttd-starters no-print" aria-labelledby="tt-starters-h">
    <h3 id="tt-starters-h">What do you need to do?</h3>
    <ul class="ttd-start-grid" role="list">${items.map(
      ({ s, t }) => html`<li><a class="ttd-start" data-tt-open="${t.slug}" href="${toolHref(t)}" ${openAttrs(t)}><strong>${s.label}</strong><span>${t.title}</span></a></li>`,
    )}</ul>
  </section>`;
}

function shelf() {
  const favs = favorites().map(bySlug).filter(Boolean);
  const rec = recents().map(bySlug).filter((t) => t && !favs.includes(t));
  if (!favs.length && !rec.length) return "";
  return html`<section class="ttd-shelf no-print" aria-labelledby="tt-shelf-h">
    <h3 id="tt-shelf-h">Your shelf</h3>
    ${favs.length ? html`<p><span class="fine">Pinned</span> ${favs.map(shelfLink)}</p>` : ""}
    ${rec.length ? html`<p><span class="fine">Recent</span> ${rec.map(shelfLink)}</p>` : ""}
  </section>`;
}

function render() {
  const shown = TEACHER_TOOLS.filter(matches);
  const browsing = !state.q && state.filter === "all";
  const groups = TOOL_GROUPS.map((g) => ({ g, tools: shown.filter((t) => t.group === g.id) })).filter(
    (x) => x.tools.length,
  );
  host.innerHTML = toHtml(html`
    ${classStrip()}
    ${browsing ? starters() : ""}
    ${browsing ? shelf() : ""}
    <form class="ttd-filter no-print" role="search" aria-label="Find a teacher tool">
      <label class="visually-hidden" for="ttSearch">Search teacher tools</label>
      <input id="ttSearch" type="search" value="${state.q}" placeholder="Search by task: groups, timer, sentence frames, family, WIDA…" autocomplete="off" />
      <div class="ttd-chips" role="group" aria-label="Filter teacher tools">
        ${FILTERS.map((f) => html`<button type="button" class="ttd-chip" data-tt-filter="${f.id}" aria-pressed="${state.filter === f.id}">${f.label}</button>`)}
      </div>
    </form>
    <p class="fine" role="status" id="ttStatus">${shown.length} of ${TEACHER_TOOLS.length} tools</p>
    ${groups.map(
      ({ g, tools }) => html`<section class="ttd-group" aria-labelledby="tt-${g.id}">
        <h3 id="tt-${g.id}">${g.label}</h3>
        <p class="fine">${g.lead}</p>
        <ul class="ttd-grid" role="list">${tools.map(card)}</ul>
      </section>`,
    )}
    ${shown.length ? "" : html`<p class="th-ws-empty">No tool matches. Try a broader word such as “groups”, “plan” or “family”.</p>`}
    <p class="fine ttd-privacy">Tools that open here keep what you type in this browser, on this device. Saved work from eduwonderlab.com does not carry over, because each site has its own browser storage. Use Back up &amp; restore to move it.</p>`);
}

host?.addEventListener("input", (e) => {
  if (e.target.id !== "ttSearch") return;
  state.q = e.target.value.toLowerCase().trim();
  const pos = e.target.selectionStart;
  render();
  const box = host.querySelector("#ttSearch");
  box.focus();
  box.setSelectionRange(pos, pos);
});
host?.addEventListener("submit", (e) => e.preventDefault());
host?.addEventListener("click", (e) => {
  const open = e.target.closest("[data-tt-open]");
  if (open) recordOpen(open.dataset.ttOpen);
  const kit = e.target.closest("[data-tt-open-kit]");
  if (kit) {
    import("/assets/tt-kit/shell.js").then((m) => m.open(kit.dataset.ttOpenKit));
    return;
  }
  const star = e.target.closest("[data-tt-star]");
  if (star) {
    toggleFavorite(star.dataset.ttStar);
    render();
    host.querySelector(`[data-tt-star="${star.dataset.ttStar}"]`)?.focus();
    return;
  }
  const chip = e.target.closest("[data-tt-filter]");
  if (!chip) return;
  state.filter = chip.dataset.ttFilter;
  render();
  host.querySelector(`[data-tt-filter="${state.filter}"]`)?.focus();
});
addEventListener("ttkit:roster", render);

render();
