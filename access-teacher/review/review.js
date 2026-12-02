// The LP review queue page: sign in (same teacher key and reviewer entry as the BCPSS queue), list the blocks that
// still need a person, open one to read it side by side, or work offline with a CSV sheet (sheet.js).
// Teacher gate: the site teacher key on /api/review/lp/* (functions/_lib/review/endpoint.js). No decision is
// made here that the server does not check again.
import { h } from "/bcpss-teachers/studio/core/dom.js";
import { api, explain, getKey, getReviewer, setKey, setReviewer } from "/bcpss-teachers/studio/views/review/api.js";
import { GROUP_LABEL } from "/shared/lp-review/targets.mjs";
import { signedIn, TARGET_NAME, targetBadge } from "./common.js";
import { renderDetail } from "./detail.js";
import { sheetPanel } from "./sheet.js";

const ROLES = [
  ["language", "Language (bilingual reader)"],
  ["pedagogy", "Pedagogy"],
  ["accessibility", "Accessibility"],
  ["author", "Author"],
  ["admin", "Admin"],
];
const app = document.getElementById("rvApp");
const field = (id, label, control) => h("div", { class: "rv-field" }, h("label", { for: id }, label), control);
const options = (list, value) => list.map(([v, t]) => h("option", { value: v, selected: v === value }, t));

function signIn(onDone) {
  const who = getReviewer();
  const key = h("input", { id: "rv-key", type: "password", autocomplete: "off", value: getKey(), required: true });
  const name = h("input", { id: "rv-name", type: "text", autocomplete: "name", maxlength: "80", value: who.name, required: true });
  const role = h("select", { id: "rv-role" }, options(ROLES, who.role));
  const human = h("input", { id: "rv-human", type: "checkbox", required: true });
  const form = h(
    "form",
    { class: "rv-panel", "aria-labelledby": "rv-signin-h" },
    h("h2", { id: "rv-signin-h" }, "Reviewer sign-in"),
    h("p", { class: "rv-hint" }, "Decisions are recorded under your own name and role. Only a person can approve; the site refuses any other kind of reviewer."),
    field("rv-key", "Site teacher key", key),
    field("rv-name", "Your name", name),
    field("rv-role", "Your role", role),
    h("div", { class: "rv-check" }, human, h("label", { for: "rv-human" }, "I am the person reviewing this content, and I read it myself.")),
    h("button", { class: "btn btn-primary", type: "submit" }, "Open the review queue"),
  );
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    setKey(key.value.trim());
    setReviewer({ name: name.value.trim(), role: role.value });
    onDone();
  });
  return form;
}

const st = { group: "", dimension: "translation", state: "pending", offset: 0 };
const picked = new Set();

function filters(reload) {
  const sel = (id, label, list, value) => field(id, label, h("select", { id }, options(list, value)));
  const form = h(
    "form",
    { class: "rv-panel rv-row", "aria-label": "Queue filters" },
    sel("rv-f-group", "Content", [["", "All content"], ...Object.entries(GROUP_LABEL)], st.group),
    sel("rv-f-dim", "Check", [["", "Any check"], ...Object.entries(TARGET_NAME)], st.dimension),
    sel("rv-f-state", "Show", [["pending", "Still needs a person"], ["reviewed", "Reviewed"], ["all", "Everything"]], st.state),
    h("button", { class: "btn btn-primary", type: "submit" }, "Show"),
  );
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    Object.assign(st, { group: form.querySelector("#rv-f-group").value, dimension: form.querySelector("#rv-f-dim").value, state: form.querySelector("#rv-f-state").value, offset: 0 });
    reload();
  });
  return form;
}

function item(i) {
  const box = h("input", { type: "checkbox", class: "rv-pick", id: `rv-pick-${i.id}` });
  box.checked = picked.has(i.id);
  box.addEventListener("change", () => (box.checked ? picked.add(i.id) : picked.delete(i.id)));
  return h(
    "li",
    { class: "rv-item" },
    h("label", { class: "rv-hit", for: box.id }, h("span", { class: "visually-hidden" }, `Select ${i.title}`), box),
    h(
      "div",
      {},
      h("h3", {}, h("a", { href: `#/block/${encodeURIComponent(i.id)}` }, i.title)),
      h("p", { class: "rv-meta" }, `${GROUP_LABEL[i.group] || i.group} · ${i.count} Spanish lines`),
      h("ul", { class: "rv-targets" }, i.targets.map(targetBadge)),
    ),
  );
}

async function showQueue() {
  if (!signedIn()) return app.replaceChildren(signIn(route));
  app.replaceChildren(h("p", { role: "status" }, "Loading the queue"));
  const q = new URLSearchParams({ limit: "50", offset: String(st.offset), state: st.state });
  for (const k of ["group", "dimension"]) if (st[k]) q.set(k, st[k]);
  const res = await api(`/api/review/lp/queue?${q}`);
  if (res.status === 401) {
    setKey("");
    return app.replaceChildren(h("div", { class: "rv-error", role: "alert" }, explain(res)), signIn(route));
  }
  if (!res.ok) return app.replaceChildren(h("div", { class: "rv-error", role: "alert" }, explain(res), " ", h("button", { class: "btn", type: "button", onclick: showQueue }, "Try again")));
  const { items, total, counts, limit } = res.data;
  const pager = h("p", { class: "rv-row" });
  const go = (offset) => () => {
    st.offset = offset;
    showQueue();
  };
  if (st.offset > 0) pager.append(h("button", { class: "btn", type: "button", onclick: go(Math.max(0, st.offset - limit)) }, "Previous"));
  if (st.offset + limit < total) pager.append(h("button", { class: "btn", type: "button", onclick: go(st.offset + limit) }, "Next"));
  app.replaceChildren(
    h("p", { role: "status" }, `${counts.reviewed} of ${counts.targets} checks are reviewed by a person; ${counts.pending} are pending. ${total} block${total === 1 ? "" : "s"} match the filters.`),
    filters(showQueue),
    sheetPanel({ picked, items, reload: showQueue }),
    items.length ? h("ul", { class: "rv-list" }, items.map(item)) : h("p", {}, "Nothing matches these filters."),
    pager,
  );
}

function route() {
  const m = /^#\/block\/(.+)$/.exec(location.hash);
  if (m && signedIn()) return renderDetail({ app, id: decodeURIComponent(m[1]), back: () => (location.hash = ""), reload: route });
  return showQueue();
}
addEventListener("hashchange", route);
route();
