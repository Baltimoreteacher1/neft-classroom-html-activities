// Launch Mode: pick a page or lesson, open it for the projector, share a link or QR code.
// Favorites and recent pages stay in this browser (localStorage). Nothing is sent anywhere.
import { registerKeys } from "/assets/tt-kit/backup.js";
import { qrSvg } from "/shared/qr/qr-code.mjs";
import {
  filterLessons,
  isFavorite,
  normalizeState,
  presentUrl,
  pushRecent,
  safeLink,
  safeResources,
  STORE_KEY,
  titleFromLink,
  toggleFavorite,
} from "./launch-model.js";

const MANIFEST_URL = "/data/launch-manifest.json";
// Resource buttons in display order. `key` is the field in the lesson manifest.
const RESOURCE_DEFS = [
  { key: "student", icon: "🚀", label: "Open Student Activity", sub: "Project or launch the interactive lesson", primary: true },
  { key: "present", icon: "📽️", label: "Present Mode", sub: "Opens the lesson as slides for the projector (arrow keys to advance)" },
  { key: "notes", icon: "📋", label: "Teacher Notes", sub: "Guided notes with answers and moves" },
  { key: "notesPdf", icon: "📄", label: "Guided Notes (PDF)", sub: "Printable student notes packet" },
  { key: "notesDocx", icon: "📝", label: "Guided Notes (DOCX)", sub: "Editable Word version" },
  { key: "homework", icon: "🏠", label: "Homework", sub: "Take-home practice (DOCX)" },
  { key: "readiness", icon: "🧭", label: "Get Ready / Readiness", sub: "Pre-lesson skills check" },
  { key: "assessment", icon: "✅", label: "Assessment", sub: "Lesson check or quiz" },
];

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const say = (msg) => {
  $("live").textContent = msg;
  window.ttKit?.toast?.(msg);
};

const PAGE = 24;
const state = { lessons: [], unit: "all", query: "", shown: PAGE, selected: null, store: { favs: [], recents: [] } };
registerKeys("nt-launch");

function loadStore() {
  try {
    return normalizeState(JSON.parse(localStorage.getItem(STORE_KEY) || "null"), location.href);
  } catch {
    return normalizeState(null, location.href);
  }
}
function saveStore() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state.store));
  } catch {
    /* blocked storage: favorites and recents last for this visit only */
  }
}

// ── Selection ──────────────────────────────────────────────────────────────
const lessonUrl = (l) => safeResources(l.resources, location.href);
const primaryUrl = (res) => res.student || res.notes || res.homework || res.readiness || res.assessment || null;

function selectLesson(l) {
  const res = lessonUrl(l);
  const url = primaryUrl(res);
  state.selected = { kind: "lesson", lesson: l, res, url, title: `${l.id} · ${l.title}` };
  remember();
  render();
}

function selectLink(url, title) {
  state.selected = { kind: "link", url, title: title || titleFromLink(url) };
  remember();
  render();
}

function selectSaved(item) {
  const lesson = state.lessons.find((l) => primaryUrl(lessonUrl(l)) === item.url);
  if (lesson) selectLesson(lesson);
  else selectLink(item.url, item.title);
}

function remember() {
  const s = state.selected;
  if (!s?.url) return;
  state.store.recents = pushRecent(state.store.recents, { url: s.url, title: s.title });
  saveStore();
}

const absolute = (url) => new URL(url, location.href).href;

// ── Rendering ──────────────────────────────────────────────────────────────
function shelfHtml(items) {
  return items
    .map((it) => `<button type="button" class="tt-chip" data-saved="${esc(it.url)}" data-title="${esc(it.title)}">${esc(it.title)}</button>`)
    .join("");
}

function renderShelves() {
  const { favs, recents } = state.store;
  $("favShelf").hidden = !favs.length;
  $("recentShelf").hidden = !recents.length;
  $("shelfEmpty").hidden = favs.length + recents.length > 0;
  $("favList").innerHTML = shelfHtml(favs);
  $("recentList").innerHTML = shelfHtml(recents);
}

function resourceHtml(def, href) {
  return `<a class="lm-res${def.primary ? " is-primary" : ""}" href="${esc(href)}" target="_blank" rel="noopener" data-open="${esc(href)}">
    <span aria-hidden="true">${def.icon}</span><b>${def.label}</b><span>${def.sub}</span></a>`;
}

function renderDetail() {
  const s = state.selected;
  $("detail").hidden = !s;
  if (!s) return;
  const fav = s.url && isFavorite(state.store.favs, s.url);
  const actions = s.url
    ? `<span class="tt-row"><button type="button" class="tt-btn is-primary" data-act="present">Presenter view</button>
        <button type="button" class="tt-btn" data-act="fav" aria-pressed="${fav}">${fav ? "★ Favorite" : "☆ Add to favorites"}</button>
        <button type="button" class="tt-btn" data-act="copy">Copy link</button></span>`
    : "";
  let sub = "";
  let body = "";
  if (s.kind === "lesson") {
    const l = s.lesson;
    sub = [l.standard, l.contentObjective, l.languageObjective && `Language: ${l.languageObjective}`].filter(Boolean).map(esc).join(" · ");
    const res = { ...s.res };
    if (res.student && !res.present) res.present = presentUrl(res.student);
    const buttons = RESOURCE_DEFS.filter((d) => res[d.key]).map((d) => resourceHtml(d, res[d.key]));
    const print = [res.notesPdf, res.homework].filter(Boolean);
    if (print.length)
      buttons.push(`<button type="button" class="lm-res" data-print><span aria-hidden="true">🖨️</span><b>Print Packet</b><span>Opens notes PDF${res.homework ? " + homework" : ""} in new tabs to print</span></button>`);
    body = buttons.length ? `<div class="lm-resources">${buttons.join("")}</div>` : '<p class="tt-note">This lesson has no linked resources yet.</p>';
  } else {
    sub = absolute(s.url);
    body = `<div class="lm-resources">${resourceHtml({ icon: "🚀", label: "Open full screen", sub: "Opens in a new tab", primary: true }, s.url)}</div>`;
  }
  $("detailBody").innerHTML = `<div class="lm-dhead"><div><h3>${esc(s.title)}</h3><p>${sub}</p></div>${actions}</div>${body}`;
}

function renderLibrary() {
  const units = [...new Set(state.lessons.map((l) => l.unit).filter((u) => u != null))].sort((a, b) => a - b);
  $("unitSelect").innerHTML = `<option value="all">All units</option>${units.map((u) => `<option value="${u}">Unit ${u}</option>`).join("")}`;
  $("unitSelect").value = state.unit;
  const chip = (u, label) => `<button type="button" class="tt-chip" data-unit="${u}" aria-pressed="${String(state.unit) === String(u)}">${label}</button>`;
  $("unitChips").innerHTML = chip("all", "All units") + units.map((u) => chip(u, `Unit ${u}`)).join("");
  renderList();
}

function renderList() {
  const list = filterLessons(state.lessons, { unit: state.unit, query: state.query });
  $("launchCount").textContent = list.length ? `Showing ${list.length} lesson${list.length === 1 ? "" : "s"}.` : "No lessons match your filter or search.";
  const sel = state.selected?.lesson?.id;
  const more = list.length - state.shown;
  $("lessonGrid").innerHTML = list
    .slice(0, state.shown)
    .map((l) => `<button type="button" class="lm-pick" data-pick="${esc(l.id)}" aria-pressed="${l.id === sel}"><b>${esc(l.id)}${l.flagship ? " · Flagship" : ""}</b><span>${esc(l.title)}</span><small>${esc(l.standard || "")}</small></button>`)
    .join("");
  $("showMore").hidden = more <= 0;
  $("showMore").textContent = `Show ${Math.min(more, PAGE)} more (${more} not shown)`;
  const select = $("lessonSelect");
  select.disabled = !list.length;
  select.innerHTML = list.length
    ? `<option value="">${state.unit === "all" && !state.query ? `All lessons (${state.lessons.length})` : "Pick a lesson…"}</option>${list.map((l) => `<option value="${esc(l.id)}">${esc(`${l.id} · ${l.title}`)}</option>`).join("")}`
    : '<option value="">No matching lessons</option>';
  if (sel) select.value = sel;
}

function render() {
  renderShelves();
  renderDetail();
  if (state.lessons.length) renderList();
}

// ── Actions ────────────────────────────────────────────────────────────────
async function copyLink() {
  const s = state.selected;
  if (!s?.url) return;
  const text = absolute(s.url);
  try {
    await navigator.clipboard.writeText(text);
    say("Link copied.");
  } catch {
    say(`Your browser blocked copying. The link is ${text}`);
  }
}

function toggleFav() {
  const s = state.selected;
  if (!s?.url) return;
  state.store.favs = toggleFavorite(state.store.favs, { url: s.url, title: s.title });
  saveStore();
  say(isFavorite(state.store.favs, s.url) ? "Added to favorites." : "Removed from favorites.");
  render();
}

function openPresenter() {
  const s = state.selected;
  if (!s?.url) return;
  const link = absolute(s.url);
  $("presTitle").textContent = s.title;
  $("presLink").textContent = link.replace(/^https?:\/\//, "");
  $("presOpen").href = s.url;
  try {
    $("presQr").innerHTML = qrSvg(link, { px: 400, label: `QR code that opens ${s.title}` });
    $("presNote").textContent = "Students can scan the code with a phone camera.";
  } catch {
    $("presQr").innerHTML = "";
    $("presNote").textContent = "This link is too long for a QR code. Use Copy link and share it another way.";
  }
  if (!$("presenter").open) $("presenter").showModal();
}

function openSelected() {
  const s = state.selected;
  if (s?.url) window.open(s.url, "_blank", "noopener");
}

function openTyped(e) {
  e.preventDefault();
  const link = safeLink($("openUrl").value, location.href);
  $("openError").hidden = link.ok;
  if (!link.ok) {
    $("openError").textContent = link.reason;
    $("openUrl").setAttribute("aria-invalid", "true");
    return;
  }
  $("openUrl").removeAttribute("aria-invalid");
  $("openUrl").value = "";
  selectLink(link.url);
  if (link.external) say("This page is on another site. It opens in a new tab.");
}

// ── Events ─────────────────────────────────────────────────────────────────
$("openForm").addEventListener("submit", openTyped);
$("openUrl").addEventListener("input", () => {
  $("openError").hidden = true;
  $("openUrl").removeAttribute("aria-invalid");
});
$("clearRecents").addEventListener("click", () => {
  state.store.recents = [];
  saveStore();
  renderShelves();
});
$("unitSelect").addEventListener("change", (e) => setUnit(e.target.value));
$("lessonSelect").addEventListener("change", (e) => {
  const l = state.lessons.find((x) => x.id === e.target.value);
  if (l) selectLesson(l);
});
$("showMore").addEventListener("click", () => {
  state.shown += PAGE;
  renderList();
});
$("launchSearch").addEventListener("input", (e) => {
  state.query = e.target.value;
  state.shown = PAGE;
  renderList();
});
$("presClose").addEventListener("click", () => $("presenter").close());
$("presCopy").addEventListener("click", copyLink);
$("presFull").addEventListener("click", () => {
  const d = $("presenter");
  if (document.fullscreenElement) document.exitFullscreen();
  else d.requestFullscreen?.().catch(() => say("Your browser did not allow full screen."));
});

function setUnit(unit) {
  state.unit = unit;
  state.shown = PAGE;
  if (state.selected?.lesson && unit !== "all" && String(state.selected.lesson.unit) !== String(unit)) state.selected = null;
  renderLibrary();
  renderDetail();
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("button, a[data-open]");
  if (!t) return;
  if (t.dataset.pick) selectLesson(state.lessons.find((l) => l.id === t.dataset.pick));
  else if (t.dataset.saved) selectSaved({ url: t.dataset.saved, title: t.dataset.title });
  else if (t.dataset.unit) setUnit(t.dataset.unit);
  else if (t.dataset.act === "present") openPresenter();
  else if (t.dataset.act === "fav") toggleFav();
  else if (t.dataset.act === "copy") copyLink();
  else if ("print" in t.dataset) {
    const res = state.selected?.res || {};
    for (const url of [res.notesPdf, res.homework].filter(Boolean)) window.open(url, "_blank", "noopener");
  } else if (t.dataset.open) {
    state.store.recents = pushRecent(state.store.recents, { url: state.selected.url, title: state.selected.title });
    saveStore();
    renderShelves();
  }
});

$("lessonGrid").addEventListener("keydown", (e) => {
  const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
  if (!dir) return;
  e.preventDefault();
  const items = [...$("lessonGrid").querySelectorAll("button")];
  items[items.indexOf(document.activeElement) + dir]?.focus();
});
$("launchSearch").addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") {
    e.preventDefault();
    $("lessonGrid").querySelector("button")?.focus();
  } else if (e.key === "Escape" && $("launchSearch").value) {
    $("launchSearch").value = "";
    state.query = "";
    renderList();
  }
});

const isField = (el) => el?.matches?.("input, textarea, select, [contenteditable]");
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || isField(e.target) || $("presenter").open) return;
  const k = e.key.toLowerCase();
  if (k === "/") {
    e.preventDefault();
    $("launchSearch").focus();
  } else if (k === "p") openPresenter();
  else if (k === "o") openSelected();
  else if (k === "f") toggleFav();
  else if (k === "c") copyLink();
});

async function init() {
  state.store = loadStore();
  render();
  // The lesson list is the Reveal Math manifest: not offered on The Language Page. Pasting a link still works.
  if (/(^|\.)thelanguagepage\.com$/.test(location.hostname)) {
    document.querySelector('[aria-labelledby="launch-pick-title"]').style.display = "none";
    return;
  }
  try {
    const res = await fetch(MANIFEST_URL, { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const lessons = Array.isArray(data) ? data : data.lessons;
    if (!Array.isArray(lessons) || !lessons.length) throw new Error("empty manifest");
    state.lessons = lessons.filter((l) => l && typeof l.id === "string" && typeof l.title === "string");
  } catch (err) {
    console.warn("Launch Mode: lesson list did not load", err);
    $("launchError").hidden = false;
    $("launchCount").textContent = "";
    $("lessonSelect").innerHTML = '<option value="">Unavailable</option>';
    return;
  }
  renderLibrary();
}
init();
