// /strategies/library/: enhances the static catalog. Filters stay in the URL (shareable, restorable), cards are shown
// or hidden by slug (never re-rendered, so the no-JS page keeps working), and each card gets Save and Compare.
import { applyFilters, FILTER_KEYS, filtersFromQuery, filtersToQuery } from "../engine.js";
import { BASE, esc, fail, L, live, loadIndex, loadReference, store, t } from "../ui.js";
import { announcer } from "./ws-shared.js";

const MAX_COMPARE = 3;
const compare = [];
let index = [];
let allowed = {};
let f = null;
let form;
let say = () => {};

/** Filter state from the form's current inputs. */
function readForm() {
  const fd = new FormData(form);
  const out = { q: String(fd.get("q") || "").slice(0, 80), saved: fd.get("show") === "saved" };
  for (const k of FILTER_KEYS)
    out[k] = fd
      .getAll(k)
      .map(String)
      .filter((v) => allowed[k]?.has(v));
  return out;
}
/** Put a filter state into the form (on load from the URL). */
function writeForm(state) {
  form.elements.q.value = state.q;
  for (const input of form.querySelectorAll("input[type=checkbox]")) {
    if (input.name === "show") input.checked = state.saved;
    else if (FILTER_KEYS.includes(input.name))
      input.checked = state[input.name].includes(input.value);
  }
}
const filtered = (state) =>
  FILTER_KEYS.some((k) => state[k].length) || Boolean(state.q.trim()) || state.saved;

/** Show the matching cards, update the count and the empty state. */
function apply() {
  const hits = applyFilters(index, f, new Set(store.state.saved));
  const show = new Set(hits.map((a) => a.slug));
  for (const li of document.querySelectorAll("li.ss-card[data-slug]"))
    li.hidden = !show.has(li.dataset.slug);
  const count = document.querySelector("[data-ss-count]");
  const text = filtered(f)
    ? t("ss.ws.lib.count", { n: hits.length, total: index.length })
    : t("ss.ws.lib.countAll", { n: index.length });
  if (count && count.textContent !== text) count.textContent = text;
  const empty = document.querySelector("[data-ss-empty]");
  if (empty) {
    empty.hidden = hits.length > 0;
    const savedNone = f.saved && !store.state.saved.length;
    empty.innerHTML = `<p>${esc(t(savedNone ? "ss.ws.lib.noSaved" : "ss.ws.lib.none"))}</p><p class="btn-row"><button type="button" class="btn small secondary" data-ss-reset>${esc(t("ss.ws.lib.reset"))}</button> <a href="${BASE}?demo=1">${esc(t("ss.demo.try"))}</a></p>`;
  }
}

/** Filters to the URL without adding history entries. Only catalog ids and the search text ever go here. */
function syncUrl() {
  const next = `${location.pathname}${filtersToQuery(f)}${location.hash}`;
  if (next !== `${location.pathname}${location.search}${location.hash}`)
    history.replaceState(null, "", next);
}
function update() {
  f = readForm();
  syncUrl();
  apply();
}
function reset() {
  writeForm({ q: "", saved: false, ...Object.fromEntries(FILTER_KEYS.map((k) => [k, []])) });
  update();
  form.elements.q.focus();
}

/* ---------- per-card tools: save toggle + compare checkbox ---------- */

function cardTools(li) {
  const slug = li.dataset.slug;
  const row = index.find((a) => a.slug === slug);
  if (!row) return;
  let box = li.querySelector(".ss-card-tools");
  if (!box) {
    box = document.createElement("div");
    box.className = "ss-card-tools btn-row no-print";
    li.append(box);
  }
  const saved = store.isSaved(slug);
  const title = esc(L(row.title));
  box.innerHTML = `<button type="button" class="btn small secondary" data-ss-save="${esc(slug)}" aria-pressed="${saved}">${esc(t(saved ? "ss.ws.lib.saved" : "ss.ws.lib.save"))}<span class="visually-hidden">: ${title}</span></button>
<label class="check ss-cmp-check"><input type="checkbox" data-ss-cmp="${esc(slug)}"${compare.includes(slug) ? " checked" : ""}> <span>${esc(t("ss.ws.lib.compare"))}<span class="visually-hidden">: ${title}</span></span></label>`;
}
function paintCards() {
  for (const li of document.querySelectorAll("li.ss-card[data-slug]")) cardTools(li);
}

function compareBar() {
  let bar = document.querySelector("[data-ss-cmpbar]");
  if (!bar) {
    bar = document.createElement("div");
    bar.className = "ss-lib-cmpbar no-print";
    bar.setAttribute("data-ss-cmpbar", "");
    document.querySelector("[data-ss-cards]")?.after(bar);
  }
  bar.hidden = compare.length === 0;
  bar.innerHTML = compare.length
    ? `<a class="btn" href="${BASE}compare/?ids=${compare.map(encodeURIComponent).join(",")}">${esc(t("ss.ws.lib.compareGo", { n: compare.length }))}</a>
<button type="button" class="btn small ghost" data-ss-cmp-clear>${esc(t("ss.ws.lib.compareClear"))}</button>
<span class="muted">${esc(t("ss.ws.lib.compareMax", { n: MAX_COMPARE }))}</span>`
    : "";
}

function onChange(e) {
  const box = e.target.closest("[data-ss-cmp]");
  if (box) {
    const slug = box.dataset.ssCmp;
    if (box.checked) {
      if (compare.length >= MAX_COMPARE) {
        box.checked = false;
        say(t("ss.ws.lib.compareFull", { n: MAX_COMPARE }));
        return;
      }
      compare.push(slug);
    } else compare.splice(compare.indexOf(slug), 1);
    compareBar();
    say(t("ss.ws.lib.compareN", { n: compare.length }));
    return;
  }
  if (e.target.form === form) update();
}

function onClick(e) {
  const save = e.target.closest("[data-ss-save]");
  if (save) {
    const on = store.toggleSaved(save.dataset.ssSave);
    say(t(on ? "ss.ws.lib.savedMsg" : "ss.ws.lib.unsavedMsg"));
    return;
  }
  if (e.target.closest("[data-ss-reset]")) return reset();
  if (e.target.closest("[data-ss-cmp-clear]")) {
    compare.length = 0;
    for (const c of document.querySelectorAll("[data-ss-cmp]")) c.checked = false;
    compareBar();
    say(t("ss.ws.lib.compareN", { n: 0 }));
    document.querySelector("[data-ss-cards]")?.querySelector("li:not([hidden]) a")?.focus();
  }
}

/** Re-render everything the script owns (language change or another save). Focus stays on the same control. */
function render() {
  const active = document.activeElement;
  const key = active?.dataset?.ssSave
    ? `[data-ss-save="${CSS.escape(active.dataset.ssSave)}"]`
    : null;
  paintCards();
  compareBar();
  apply();
  if (key) document.querySelector(key)?.focus();
}

async function main() {
  form = document.querySelector("[data-ss-filters]");
  if (!form) return;
  document.querySelector("[data-ss-count]")?.setAttribute("aria-live", "polite");
  say = announcer(form.parentElement);
  let ref;
  try {
    [index, ref] = await Promise.all([loadIndex(), loadReference()]);
  } catch (err) {
    fail(document.querySelector("[data-ss-empty]"), err);
    return;
  }
  const tax = ref.taxonomy;
  const ids = (list) => new Set(list.map((x) => x.id));
  allowed = {
    domain: ids(tax.domains),
    grade: ids(tax.gradeBands),
    practice: ids(tax.practices),
    klu: ids(tax.keyLanguageUses),
    phase: ids(tax.lessonPhases),
    focus: ids(tax.focus),
    format: ids(tax.formats),
  };
  f = filtersFromQuery(location.search, allowed);
  writeForm(f);
  syncUrl();
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    update();
    // Enter in the search box: go straight to the first result.
    document.querySelector("li.ss-card:not([hidden]) a.card-link")?.focus();
  });
  form.addEventListener("input", (e) => {
    if (e.target.name === "q") update();
  });
  form.addEventListener("reset", (e) => {
    e.preventDefault();
    reset();
  });
  document.addEventListener("change", onChange);
  document.addEventListener("click", onClick);
  render();
  live(render);
}
main();
