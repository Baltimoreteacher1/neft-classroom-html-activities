// /strategies/compare/: up to three strategies side by side. Picks come from ?ids=a,b,c (strategy slugs only) or the
// searchable picker; the URL follows every change. Wide screens get one aligned table, narrow screens one card per
// strategy with the same rows in the same order. Print uses the table.
import { applyFilters, FILTER_KEYS } from "../engine.js";
import { printOnly } from "../../lib.js";
import {
  BASE,
  esc,
  fail,
  L,
  live,
  loadActivity,
  loadIndex,
  loadReference,
  mount,
  store,
  t,
} from "../ui.js";
import { announcer, gradeText, lab } from "./ws-shared.js";

const MAX = 3;
const RESULTS = 8;
let index = [];
let tax = null;
let el;
let say = () => {};
let ids = [];
let swap = null; // slot being replaced, or null
let q = "";
const details = new Map();

const bySlug = (slug) => index.find((a) => a.slug === slug);
const listHtml = (items) =>
  items?.length
    ? `<ul>${items.map((x) => `<li>${esc(L(x))}</li>`).join("")}</ul>`
    : `<p class="muted">${esc(t("ss.ws.cmp.none"))}</p>`;
const tipsHtml = (d, k) =>
  `<p class="ss-cmp-levels">${esc(t("ss.tier.levels"))} ${esc(d.scaffolds?.[k]?.levels || "")}</p>${listHtml(d.scaffolds?.[k]?.tips)}`;

/** The rows, in order: [label, html for one strategy's full data]. */
function rows() {
  const labels = (list, idsIn) =>
    (idsIn || []).map((x) => lab(list, x)).join(", ") || t("ss.ws.cmp.none");
  return [
    [t("ss.f.time"), (d) => esc(`${d.minutes.min}–${d.minutes.max} min`)],
    [t("ss.f.format"), (d) => esc(lab(tax.formats, d.format))],
    [
      t("ss.f.domains"),
      (d) =>
        esc(
          d.domains
            .map((x, i) =>
              i === 0
                ? t("ss.ws.cmp.primary", { domain: lab(tax.domains, x) })
                : lab(tax.domains, x),
            )
            .join(", "),
        ),
    ],
    [t("ss.f.grades"), (d) => esc(gradeText([d.gradeBand.min, d.gradeBand.max]))],
    [t("ss.f.klu"), (d) => esc(labels(tax.keyLanguageUses, d.keyLanguageUses))],
    [
      t("ss.f.fit"),
      (d) =>
        esc(
          t("ss.ws.cmp.phase", {
            best: lab(tax.lessonPhases, d.lessonFit.bestUsedAs),
            also: labels(tax.lessonPhases, d.lessonFit.alsoGreatFor),
          }),
        ),
    ],
    [t("ss.f.grouping"), (d) => esc(labels(tax.groupings, d.grouping))],
    [t("ss.ws.cmp.prep"), (d) => esc(t(`ss.prep.${d.prepLevel}`))],
    [
      t("ss.f.practice"),
      (d) =>
        esc(
          `${lab(tax.practices, d.practice)} · ${lab(tax.practices.find((p) => p.id === d.practice)?.subStrands, d.subStrand)}`,
        ),
    ],
    [
      t("ss.f.writing"),
      (d) =>
        esc(d.writingRoutine ? lab(tax.writingRoutines, d.writingRoutine) : t("ss.ws.cmp.none")),
    ],
    [t("ss.u.teacher"), (d) => listHtml(d.teacherModeling)],
    [t("ss.u.students"), (d) => listHtml(d.studentActions)],
    [t("ss.tier.high"), (d) => tipsHtml(d, "high")],
    [t("ss.tier.moderate"), (d) => tipsHtml(d, "moderate")],
    [t("ss.tier.light"), (d) => tipsHtml(d, "light")],
    [t("ss.p.evidence"), (d) => listHtml(d.prepare?.evidenceOfSuccess)],
    [t("ss.s.fading"), (d) => listHtml(d.fading)],
    [t("ss.s.struggle"), (d) => listHtml(d.ifStruggling)],
  ];
}

const headButtons = (slug, i) => {
  const title = esc(L(bySlug(slug).title));
  return `<div class="btn-row no-print"><button type="button" class="btn small secondary" data-swap="${i}" aria-pressed="${swap === i}">${esc(t("ss.ws.cmp.swap"))}<span class="visually-hidden">: ${title}</span></button><button type="button" class="btn small ghost" data-remove="${i}">${esc(t("ss.ws.cmp.remove"))}<span class="visually-hidden">: ${title}</span></button></div>`;
};
const titleLink = (slug) => `<a href="${BASE}${esc(slug)}/">${esc(L(bySlug(slug).title))}</a>`;

function tableHtml(list) {
  const r = rows();
  return `<div class="ss-table-wrap ss-cmp-table-wrap"><table class="ss-data ss-cmp-table">
<caption class="visually-hidden">${esc(t("ss.ws.cmp.caption"))}</caption>
<thead><tr><td></td>${list.map(({ slug }, i) => `<th scope="col">${titleLink(slug)}${headButtons(slug, i)}</th>`).join("")}</tr></thead>
<tbody>${r.map(([label, cell]) => `<tr><th scope="row">${esc(label)}</th>${list.map(({ d }) => `<td>${cell(d)}</td>`).join("")}</tr>`).join("")}</tbody>
</table></div>`;
}
function stackHtml(list) {
  const r = rows();
  return `<div class="ss-cmp-stack">${list
    .map(
      ({ slug, d }, i) =>
        `<section class="card ss-cmp-col" aria-label="${esc(L(bySlug(slug).title))}"><h2 class="ss-cmp-col-h">${titleLink(slug)}</h2>${headButtons(slug, i)}<dl class="ss-cmp-dl">${r.map(([label, cell]) => `<div><dt>${esc(label)}</dt><dd>${cell(d)}</dd></div>`).join("")}</dl></section>`,
    )
    .join("")}</div>`;
}

/* ---------- picker ---------- */

function resultsHtml() {
  if (ids.length >= MAX && swap === null)
    return `<p class="note">${esc(t("ss.ws.cmp.full", { n: MAX }))}</p>`;
  const taken = new Set(ids);
  let list;
  let heading = "";
  if (q.trim()) {
    const empty = Object.fromEntries(FILTER_KEYS.map((k) => [k, []]));
    list = applyFilters(index, { ...empty, q, saved: false }).filter((a) => !taken.has(a.slug));
    if (!list.length) return `<p class="muted">${esc(t("ss.ws.cmp.noMatch"))}</p>`;
  } else {
    list = store.state.saved.map(bySlug).filter((a) => a && !taken.has(a.slug));
    if (!list.length) return `<p class="muted">${esc(t("ss.ws.cmp.hint"))}</p>`;
    heading = `<p><strong>${esc(t("ss.ws.cmp.fromSaved"))}</strong></p>`;
  }
  const verb = swap === null ? t("ss.ws.cmp.add") : t("ss.ws.cmp.useInstead");
  return `${heading}<ul class="ss-cmp-results">${list
    .slice(0, RESULTS)
    .map(
      (a) =>
        `<li><span><strong>${esc(L(a.title))}</strong> <span class="muted">· ${esc(a.domains.map((x) => lab(tax.domains, x)).join(" · "))} · ${esc(`${a.minutes[0]}–${a.minutes[1]} min`)}</span></span><button type="button" class="btn small secondary" data-add="${esc(a.slug)}">${esc(verb)}<span class="visually-hidden">: ${esc(L(a.title))}</span></button></li>`,
    )
    .join("")}</ul>`;
}
function paintResults() {
  const box = el.querySelector("[data-results]");
  if (box) box.innerHTML = resultsHtml();
}

/* ---------- render ---------- */

function syncUrl() {
  const next = `${location.pathname}${ids.length ? `?ids=${ids.join(",")}` : ""}`;
  if (next !== `${location.pathname}${location.search}`) history.replaceState(null, "", next);
}

async function render(focus) {
  syncUrl();
  const missing = ids.filter((s) => !details.has(s));
  if (missing.length) {
    try {
      const got = await Promise.all(missing.map(loadActivity));
      missing.forEach((s, i) => details.set(s, got[i]));
    } catch (err) {
      fail(el, err);
      return;
    }
  }
  const list = ids.map((slug) => ({ slug, d: details.get(slug) }));
  const swapping = swap !== null && ids[swap];
  el.innerHTML = `<section class="ss-cmp-picker no-print" aria-labelledby="cmp-pick-h">
  <h2 id="cmp-pick-h">${esc(swapping ? t("ss.ws.cmp.swapTitle", { title: L(bySlug(ids[swap]).title) }) : t("ss.ws.cmp.pickTitle", { n: ids.length, max: MAX }))}</h2>
  <div class="ss-toolbar">
    <div class="field"><label for="cmp-q">${esc(t("ss.ws.cmp.search"))}</label><input type="search" id="cmp-q" autocomplete="off" value="${esc(q)}"></div>
    ${swapping ? `<button type="button" class="btn small ghost" data-swap-cancel>${esc(t("ss.ws.cmp.swapCancel"))}</button>` : ""}
    ${ids.length ? `<button type="button" class="btn small secondary" data-print>${esc(t("ss.ws.cmp.print"))}</button>` : ""}
  </div>
  <div data-results>${resultsHtml()}</div>
</section>
<div data-cmp-out>${
    list.length
      ? `<h2 class="visually-hidden">${esc(t("ss.ws.cmp.caption"))}</h2>${tableHtml(list)}${stackHtml(list)}${list.length === 1 ? `<p class="muted no-print">${esc(t("ss.ws.cmp.oneMore"))}</p>` : ""}`
      : `<div class="empty"><p>${esc(t("ss.ws.cmp.empty"))}</p><p><a class="btn" href="${BASE}library/">${esc(t("ss.ws.cmp.toLibrary"))}</a></p><p><a href="${BASE}?demo=1">${esc(t("ss.demo.try"))}</a></p></div>`
  }</div>`;
  if (focus) el.querySelector(focus)?.focus();
}

function onClick(e) {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.add) {
    const slug = b.dataset.add;
    if (swap !== null && ids[swap]) {
      ids[swap] = slug;
      swap = null;
    } else if (ids.length < MAX && !ids.includes(slug)) ids.push(slug);
    say(t("ss.ws.cmp.added", { title: L(bySlug(slug).title) }));
    render("#cmp-q");
  } else if (b.dataset.remove !== undefined) {
    const i = Number(b.dataset.remove);
    const title = L(bySlug(ids[i]).title);
    ids.splice(i, 1);
    swap = null;
    say(t("ss.ws.cmp.removed", { title }));
    render("#cmp-q");
  } else if (b.dataset.swap !== undefined) {
    const i = Number(b.dataset.swap);
    swap = swap === i ? null : i;
    if (swap !== null) say(t("ss.ws.cmp.swapSay", { title: L(bySlug(ids[i]).title) }));
    render("#cmp-q");
  } else if (b.matches("[data-swap-cancel]")) {
    swap = null;
    render("#cmp-q");
  } else if (b.matches("[data-print]")) {
    printOnly(el.querySelector("[data-cmp-out]"));
  }
}

async function main() {
  el = mount("compare");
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
  const known = new Set(index.map((a) => a.slug));
  ids = [
    ...new Set(
      (new URLSearchParams(location.search).get("ids") || "")
        .split(",")
        .filter((s) => known.has(s)),
    ),
  ].slice(0, MAX);
  el.addEventListener("click", onClick);
  el.addEventListener("input", (e) => {
    if (e.target.id !== "cmp-q") return;
    q = e.target.value.slice(0, 80);
    paintResults();
  });
  el.addEventListener("keydown", (e) => {
    if (e.target.id === "cmp-q" && e.key === "Enter") {
      e.preventDefault();
      el.querySelector("[data-add]")?.focus();
    }
  });
  await render();
  live(() => render());
}
main();
