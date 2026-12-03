// Teacher Hub "Teacher tools" tab (access-teacher/tools-directory.js): the planning, teaching, data and publishing
// tools from eduwonderlab.com, listed from the one catalog (tools-catalog.js). A tool marked "Opens here" is served on
// thelanguagepage.com; the rest open on eduwonderlab.com because they read class or student records kept there.
import { html, toHtml } from "/access-practice-lab/src/util.js";
import { TEACHER_TOOLS, TOOL_GROUPS, toolHref } from "/access-teacher/tools-catalog.js";

const host = document.getElementById("thTools");
const state = { q: "", filter: "all" };
const FILTERS = [
  { id: "all", label: "All tools" },
  ...TOOL_GROUPS.map((g) => ({ id: g.id, label: g.label })),
  { id: "here", label: "Opens here" },
  { id: "edu", label: "Opens on EduWonderLab" },
];

const haystack = (t) => `${t.title} ${t.blurb} ${t.keywords} ${t.note}`.toLowerCase();
const matches = (t) => {
  const f = state.filter;
  if (f === "here" && t.home !== "lp") return false;
  if (f === "edu" && t.home !== "edu") return false;
  if (TOOL_GROUPS.some((g) => g.id === f) && t.group !== f) return false;
  return state.q.split(/\s+/).filter(Boolean).every((w) => haystack(t).includes(w));
};

const card = (t) => {
  const here = t.home === "lp";
  return html`<li class="tt-card">
    <h4>${t.title}</h4>
    <p>${t.blurb}</p>
    ${t.note ? html`<p class="tt-note">${t.note}</p>` : ""}
    <p class="tt-foot">
      <span class="tt-badge ${here ? "is-here" : "is-edu"}">${here ? "Opens here" : "Opens on EduWonderLab · sign in"}</span>
      <a class="btn small" href="${toolHref(t)}" ${here ? "" : 'target="_blank" rel="noopener"'} aria-label="Open ${t.title}${here ? "" : " on EduWonderLab (new tab)"}">Open</a>
    </p>
  </li>`;
};

function render() {
  const shown = TEACHER_TOOLS.filter(matches);
  const groups = TOOL_GROUPS.map((g) => ({ g, tools: shown.filter((t) => t.group === g.id) })).filter(
    (x) => x.tools.length,
  );
  host.innerHTML = toHtml(html`
    <form class="tt-filter no-print" role="search" aria-label="Find a teacher tool">
      <label class="visually-hidden" for="ttSearch">Search teacher tools</label>
      <input id="ttSearch" type="search" value="${state.q}" placeholder="Search by task: groups, sub plans, Canvas, WIDA…" autocomplete="off" />
      <div class="tt-chips" role="group" aria-label="Filter teacher tools">
        ${FILTERS.map((f) => html`<button type="button" class="tt-chip" data-tt-filter="${f.id}" aria-pressed="${state.filter === f.id}">${f.label}</button>`)}
      </div>
    </form>
    <p class="fine" role="status" id="ttStatus">${shown.length} of ${TEACHER_TOOLS.length} tools</p>
    ${groups.map(
      ({ g, tools }) => html`<section class="tt-group" aria-labelledby="tt-${g.id}">
        <h3 id="tt-${g.id}">${g.label}</h3>
        <p class="fine">${g.lead}</p>
        <ul class="tt-grid" role="list">${tools.map(card)}</ul>
      </section>`,
    )}
    ${shown.length ? "" : html`<p class="th-ws-empty">No tool matches. Try a broader word such as “groups”, “plan” or “Canvas”.</p>`}
    <p class="fine tt-privacy">Tools that open here keep what you type in this browser, on this device. Saved work from eduwonderlab.com does not carry over, because each site has its own browser storage.</p>`);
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
  const chip = e.target.closest("[data-tt-filter]");
  if (!chip) return;
  state.filter = chip.dataset.ttFilter;
  render();
  host.querySelector(`[data-tt-filter="${state.filter}"]`)?.focus();
});

render();
