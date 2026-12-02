// One block: its state per check, every Spanish line beside its English, and the form that records a decision.
// The page sends the hash of the text it showed; the server refuses the decision if the text has changed since.
import { h } from "/bcpss-teachers/studio/core/dom.js";
import { api, explain } from "/bcpss-teachers/studio/views/review/api.js";
import { LP_REVIEW_BLOCKS } from "/shared/lp-review/registry.generated.js";
import { reviewerPayload, say, targetBadge, TARGET_NAME } from "./common.js";

const PAGE = 100;
const LESSON_LINKS = (id) => [
  ["Student lesson", `/access-practice-lab/learn-cycle/${id}`],
  ["Teacher view", `/access-practice-lab/learn-cycle/${id}/teacher`],
  ["Family page", `/access-practice-lab/learn-cycle/${id}/family`],
];

function linesTable(pairs, query, shown) {
  const q = query.trim().toLowerCase();
  const rows = q ? pairs.filter((p) => `${p.en} ${p.es}`.toLowerCase().includes(q)) : pairs;
  const body = rows.slice(0, shown).map((p, i) =>
    h("tr", {}, h("td", { "data-label": "Line" }, String(i + 1)), h("td", { "data-label": "English", lang: "en" }, p.en || "(no English in the source)"), h("td", { "data-label": "Spanish", lang: "es" }, p.es)),
  );
  return { rows, node: h("table", { class: "rv-table" }, h("caption", { class: "visually-hidden" }, "Spanish lines beside their English"), h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Line"), h("th", { scope: "col" }, "English"), h("th", { scope: "col" }, "Spanish"))), h("tbody", {}, body)) };
}

export async function renderDetail({ app, id, back, reload }) {
  const entry = LP_REVIEW_BLOCKS.find((e) => e.id === id);
  const backBtn = h("button", { class: "btn", type: "button", onclick: back }, "Back to the queue");
  if (!entry) return app.replaceChildren(backBtn, h("p", { class: "rv-error", role: "alert" }, "That block is not in the review list."));
  app.replaceChildren(h("p", { role: "status" }, "Loading the text"));
  const [packRes, queueRes] = await Promise.all([
    fetch(entry.pack).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    api(`/api/review/lp/queue?state=all&id=${encodeURIComponent(id)}`),
  ]);
  if (!packRes || packRes.hash !== entry.hash || !queueRes.ok)
    return app.replaceChildren(backBtn, h("p", { class: "rv-error", role: "alert" }, !queueRes.ok ? explain(queueRes) : "The text on this page does not match the review list. Reload the page; if it persists, the site is mid-update."));
  const item = queueRes.data.items[0];
  const state = { query: "", shown: PAGE };
  const tableHost = h("div", {});
  const more = h("button", { class: "btn", type: "button" }, "Show more lines");
  const search = h("input", { id: "rv-search", type: "text", "aria-label": "Search these lines" });
  const draw = () => {
    const t = linesTable(packRes.pairs, state.query, state.shown);
    tableHost.replaceChildren(h("p", { class: "rv-meta", role: "status" }, `${Math.min(state.shown, t.rows.length)} of ${t.rows.length} lines shown`), t.node);
    more.hidden = state.shown >= t.rows.length;
  };
  search.addEventListener("input", () => Object.assign(state, { query: search.value, shown: PAGE }) && draw());
  more.addEventListener("click", () => {
    state.shown += PAGE;
    draw();
  });
  draw();

  const target = h("select", { id: "rv-target" }, item.targets.map((t) => h("option", { value: `${t.dimension}|${t.lang}` }, TARGET_NAME[t.dimension])));
  const comment = h("textarea", { id: "rv-comment", maxlength: "500" });
  const note = h("p", { role: "status", class: "rv-hint" });
  async function decide(state) {
    const [dimension, lang] = target.value.split("|");
    if (state === "needs_changes" && !comment.value.trim()) return say(note.textContent = "Say what needs to change in the comment box.");
    const body = { blockId: id, dimension, state, comment: comment.value.trim(), contentHash: packRes.hash, reviewer: reviewerPayload(), ...(lang ? { lang } : {}) };
    const res = await api("/api/review/lp/decide", { method: "POST", body });
    if (!res.ok) return say((note.textContent = explain(res)));
    say("Decision recorded.");
    reload();
  }
  const button = (text, state, primary) => h("button", { class: `btn${primary ? " btn-primary" : ""}`, type: "button", onclick: () => decide(state) }, text);
  const lessonLinks = id.startsWith("lp:cycle:") && id !== "lp:cycle:demo-journey" ? h("p", {}, "Read the whole lesson: ", LESSON_LINKS(id.slice(9)).flatMap(([t, href], i) => [i ? " · " : "", h("a", { href }, t)])) : null;
  app.replaceChildren(
    backBtn,
    h("h2", {}, item.title),
    h("p", { class: "rv-meta" }, `${item.count} Spanish lines · text fingerprint ${entry.hash.slice(0, 12)}`),
    h("ul", { class: "rv-targets" }, item.targets.map(targetBadge)),
    ...(lessonLinks ? [lessonLinks] : []),
    h("form", { class: "rv-panel", "aria-labelledby": "rv-decide-h" },
      h("h3", { id: "rv-decide-h" }, "Record your decision"),
      h("p", { class: "rv-hint" }, "Choose the check you did. For Spanish, read every line below. Approving records your name and role against this exact text."),
      h("div", { class: "rv-field" }, h("label", { for: "rv-target" }, "Check"), target),
      h("div", { class: "rv-field" }, h("label", { for: "rv-comment" }, "Comment (required for changes)"), comment),
      h("div", { class: "rv-row" }, button("Approve", "reviewed", true), button("Needs changes", "needs_changes", false)),
      note,
    ),
    h("div", { class: "rv-field" }, h("label", { for: "rv-search" }, "Search these lines"), search),
    tableHost,
    more,
  );
}
