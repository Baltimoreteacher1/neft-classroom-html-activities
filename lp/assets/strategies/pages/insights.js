// /strategies/insights/: how strategies were used on this device (views, saves, prints, plans), from the event log in
// the store. It is usage only: never student data, never learning or growth. Sortable, paged, exportable as CSV.
import { atAGlance, DOMAINS, insightRows, paginate, sortRows, toCsv } from "../engine.js";
import {
  BASE,
  esc,
  fail,
  L,
  live,
  loadIndex,
  loadReference,
  mount,
  saveFile,
  store,
  t,
  today,
} from "../ui.js";
import { announcer, lab } from "./ws-shared.js";

const COLS = [
  ["title", "ss.ws.ins.col.title"],
  ["practice", "ss.ws.ins.col.practice"],
  ["domains", "ss.ws.ins.col.domains"],
  ["view", "ss.ws.ins.col.view"],
  ["save", "ss.ws.ins.col.save"],
  ["print", "ss.ws.ins.col.print"],
  ["plan", "ss.ws.ins.col.plan"],
];
const ui = {
  from: "",
  to: "",
  domain: "",
  sort: "view",
  dir: "desc",
  size: 10,
  page: 1,
  confirm: false,
};
let index = [];
let tax = null;
let el;
let say = () => {};

const isoOk = (v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)));
const view = () =>
  sortRows(
    insightRows(store.state.events, index, { from: ui.from, to: ui.to, domain: ui.domain }),
    ui.sort,
    ui.dir,
  );

function glanceHtml(rows) {
  const g = atAGlance(rows);
  const kpi = (label, value, sub) =>
    `<li class="ss-kpi"><span class="ss-kpi-label">${esc(t(label))}</span><span class="ss-kpi-num ss-ins-kpi">${value}</span><span class="muted">${esc(sub)}</span></li>`;
  const none = esc(t("ss.ws.ins.dash"));
  const views = (n) => t("ss.ws.ins.views", { n });
  return `<section aria-labelledby="ins-glance-h"><h2 id="ins-glance-h">${esc(t("ss.ws.ins.glance"))}</h2><ul class="ss-kpis ss-ins-glance">
  ${g.practice?.[1] ? kpi("ss.ws.ins.topPractice", esc(lab(tax.practices, g.practice[0])), views(g.practice[1])) : kpi("ss.ws.ins.topPractice", none, t("ss.ws.ins.noViews"))}
  ${g.domain?.[1] ? kpi("ss.ws.ins.topDomain", esc(lab(tax.domains, g.domain[0])), views(g.domain[1])) : kpi("ss.ws.ins.topDomain", none, t("ss.ws.ins.noViews"))}
  ${g.activity ? kpi("ss.ws.ins.topStrategy", `<a href="${BASE}${esc(g.activity.slug)}/">${esc(L(g.activity.title))}</a>`, views(g.activity.view)) : kpi("ss.ws.ins.topStrategy", none, t("ss.ws.ins.noViews"))}
</ul></section>`;
}

function tableHtml(all) {
  const p = paginate(all, ui.size, ui.page);
  ui.page = p.page;
  const head = COLS.map(([k, label]) => {
    const sorted = ui.sort === k;
    const aria = sorted ? ` aria-sort="${ui.dir === "asc" ? "ascending" : "descending"}"` : "";
    const arrow = sorted ? (ui.dir === "asc" ? " ▲" : " ▼") : "";
    return `<th scope="col"${aria}><button type="button" data-sort="${k}">${esc(t(label))}<span aria-hidden="true">${arrow}</span></button></th>`;
  }).join("");
  const body = p.rows
    .map(
      (r) =>
        `<tr><th scope="row"><a href="${BASE}${esc(r.slug)}/">${esc(L(r.title))}</a></th><td>${esc(lab(tax.practices, r.practice))}</td><td>${esc(r.domains.map((d) => lab(tax.domains, d)).join(", "))}</td><td>${r.view}</td><td>${r.save}</td><td>${r.print}</td><td>${r.plan}</td></tr>`,
    )
    .join("");
  return `<section aria-labelledby="ins-table-h"><h2 id="ins-table-h" tabindex="-1">${esc(t("ss.ws.ins.tableTitle"))}</h2>
<div class="ss-table-wrap"><table class="ss-data ss-ins-table"><caption class="visually-hidden">${esc(t("ss.ws.ins.caption", { n: all.length }))}</caption><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
<nav class="ss-ins-pages btn-row no-print" aria-label="${esc(t("ss.ws.ins.pagesLabel"))}">
  <button type="button" class="btn small secondary" data-page="${p.page - 1}" data-dir="prev"${p.page <= 1 ? " disabled" : ""}>${esc(t("ss.ws.ins.prev"))}</button>
  <span data-page-status>${esc(t("ss.ws.ins.pageOf", { page: p.page, pages: p.pages, n: all.length }))}</span>
  <button type="button" class="btn small secondary" data-page="${p.page + 1}" data-dir="next"${p.page >= p.pages ? " disabled" : ""}>${esc(t("ss.ws.ins.next"))}</button>
</nav></section>`;
}

function controlsHtml() {
  const opt = (v, label, cur) =>
    `<option value="${esc(v)}"${String(cur) === String(v) ? " selected" : ""}>${esc(label)}</option>`;
  return `<form class="ss-toolbar ss-ins-form no-print" data-ins-form aria-label="${esc(t("ss.ws.ins.filters"))}">
  <div class="field"><label for="ins-from">${esc(t("ss.ws.ins.from"))}</label><input type="date" id="ins-from" name="from" value="${esc(ui.from)}" max="${today()}"></div>
  <div class="field"><label for="ins-to">${esc(t("ss.ws.ins.to"))}</label><input type="date" id="ins-to" name="to" value="${esc(ui.to)}" max="${today()}"></div>
  <div class="field"><label for="ins-domain">${esc(t("ss.ws.ins.domain"))}</label><select id="ins-domain" name="domain">${opt("", t("ss.ws.ins.allDomains"), ui.domain)}${DOMAINS.map((d) => opt(d, lab(tax.domains, d), ui.domain)).join("")}</select></div>
  <div class="field"><label for="ins-size">${esc(t("ss.ws.ins.size"))}</label><select id="ins-size" name="size">${[10, 25, 50].map((n) => opt(n, String(n), ui.size)).join("")}</select></div>
</form>`;
}

function render(focus) {
  const events = store.state.events;
  const note = `<p class="note">${esc(t("ss.ws.ins.note"))}</p>`;
  if (!events.length) {
    el.innerHTML = `${note}<div class="empty empty--start"><p>${esc(t("ss.ws.ins.none"))}</p><p class="empty-actions"><a class="btn" href="${BASE}?demo=1">${esc(t("ss.demo.sample"))}</a> <a class="btn secondary" href="${BASE}library/">${esc(t("ss.ws.ins.browse"))}</a></p><p class="empty-note">${esc(t("ss.demo.note"))}</p></div>`;
    if (focus) el.querySelector(".empty a")?.focus();
    return;
  }
  const all = view();
  const badRange = ui.from && ui.to && ui.from > ui.to;
  el.innerHTML = `${note}${controlsHtml()}
${badRange ? `<p class="note amber" role="alert">${esc(t("ss.ws.ins.badRange"))}</p>` : ""}
${glanceHtml(all)}
${all.length ? tableHtml(all) : `<div class="empty"><p>${esc(t("ss.ws.ins.noneInRange"))}</p></div>`}
<div class="btn-row no-print ss-ins-actions">
  ${all.length ? `<button type="button" class="btn small secondary" data-csv>${esc(t("ss.ws.ins.csv"))}</button>` : ""}
  ${
    ui.confirm
      ? `<span class="ss-ins-confirm"><span>${esc(t("ss.ws.ins.confirm", { n: events.length }))}</span> <button type="button" class="btn small" data-clear-yes>${esc(t("ss.ws.ins.clearYes"))}</button> <button type="button" class="btn small ghost" data-clear-no>${esc(t("ss.ws.ins.clearNo"))}</button></span>`
      : `<button type="button" class="btn small ghost" data-clear>${esc(t("ss.ws.ins.clear"))}</button>`
  }
</div>`;
  if (focus) el.querySelector(focus)?.focus();
}

function exportCsv() {
  const rows = view();
  const header = COLS.map(([, k]) => t(k));
  const csv = toCsv(
    header,
    rows.map((r) => [
      L(r.title),
      lab(tax.practices, r.practice),
      r.domains.map((d) => lab(tax.domains, d)).join("; "),
      r.view,
      r.save,
      r.print,
      r.plan,
    ]),
  );
  saveFile(`strategy-usage-${today()}.csv`, csv, "text/csv;charset=utf-8");
  say(t("ss.ws.ins.csvDone", { n: rows.length }));
}

function onClick(e) {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.sort) {
    const k = b.dataset.sort;
    if (ui.sort === k) ui.dir = ui.dir === "asc" ? "desc" : "asc";
    else {
      ui.sort = k;
      ui.dir = ["title", "practice", "domains"].includes(k) ? "asc" : "desc";
    }
    ui.page = 1;
    render(`[data-sort="${k}"]`);
    say(
      t(ui.dir === "asc" ? "ss.ws.ins.sortedAsc" : "ss.ws.ins.sortedDesc", {
        col: b.textContent.replace(/[▲▼]/g, "").trim(),
      }),
    );
  } else if (b.dataset.page) {
    ui.page = Number(b.dataset.page);
    const dir = b.dataset.dir;
    render();
    const btn = el.querySelector(`[data-dir="${dir}"]`);
    (btn && !btn.disabled ? btn : el.querySelector(`[data-dir="${dir === "next" ? "prev" : "next"}"]`))?.focus();
    const status = el.querySelector("[data-page-status]")?.textContent;
    if (status) say(status);
  } else if (b.matches("[data-csv]")) exportCsv();
  else if (b.matches("[data-clear]")) {
    ui.confirm = true;
    render("[data-clear-no]");
  } else if (b.matches("[data-clear-no]")) {
    ui.confirm = false;
    render("[data-clear]");
  } else if (b.matches("[data-clear-yes]")) {
    ui.confirm = false;
    store.update((st) => {
      st.events = [];
      return st;
    });
    say(t("ss.ws.ins.cleared"));
    render(".empty a");
  }
}

function onChange(e) {
  const fld = e.target;
  if (!fld.closest("[data-ins-form]")) return;
  if (fld.name === "from" || fld.name === "to") {
    if (!isoOk(fld.value)) return;
    ui[fld.name] = fld.value;
  } else if (fld.name === "domain") ui.domain = DOMAINS.includes(fld.value) ? fld.value : "";
  else if (fld.name === "size")
    ui.size = [10, 25, 50].includes(Number(fld.value)) ? Number(fld.value) : 10;
  ui.page = 1;
  render(`#${fld.id}`);
  say(t("ss.ws.ins.updated", { n: view().length }));
}

async function main() {
  el = mount("insights");
  if (!el) return;
  el.removeAttribute("aria-live");
  say = announcer(el.parentElement);
  try {
    const [idx, ref] = await Promise.all([loadIndex(), loadReference()]);
    index = idx;
    tax = ref.taxonomy;
  } catch (err) {
    fail(el, err);
    return;
  }
  el.addEventListener("click", onClick);
  el.addEventListener("change", onChange);
  el.addEventListener("submit", (e) => e.preventDefault());
  render();
  live(() => render());
}
main();
