// Planner week view (#week): Monday to Friday of one week, the strategies planned for each day
// (store.state.planner: {id, date, slug, note}) and lessons saved with a date in that week.
import { printOnly } from "../../lib.js";
import { BASE, empty, esc, L, store, t, today, uiLang } from "../ui.js";
import { addDays, longDate, mondayOf, uid } from "./pln-common.js";

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
const NOTE_MAX = 200;
let query = "";

/** ctx: {index, ui, status, printEl} */
export function renderWeek(view, ctx) {
  const { index, ui } = ctx;
  ui.weekStart = mondayOf(ui.weekStart || today());
  const days = Array.from({ length: 5 }, (_, i) => addDays(ui.weekStart, i));
  const lang = uiLang() === "es" ? "es" : "en";
  const bySlug = new Map(index.map((a) => [a.slug, a]));
  const entries = store.state.planner.filter((p) => days.includes(p.date));
  const lessons = store.state.lessons.filter((l) => days.includes(l.inputs?.date));
  const dayOpts = (sel) =>
    days
      .map(
        (d) =>
          `<option value="${d}"${d === sel ? " selected" : ""}>${esc(longDate(d, lang))}</option>`,
      )
      .join("");
  const matches = index
    .filter(
      (a) => !query || norm(`${a.title.en} ${a.title.es} ${a.tags || ""}`).includes(norm(query)),
    )
    .sort((a, b) => L(a.title).localeCompare(L(b.title)));

  const entryHtml = (p) => {
    const a = bySlug.get(p.slug);
    const title = a ? L(a.title) : p.slug;
    return `<li class="pln-entry">
<p>${a ? `<a href="${BASE}${esc(p.slug)}/">${esc(title)}</a>` : esc(title)}</p>
${p.note ? `<p class="muted">${esc(p.note)}</p>` : ""}
<div class="pln-entry-tools no-print">
<label class="visually-hidden" for="pln-mv-${esc(p.id)}">${esc(t("ss.pln.wk.moveTo", { title }))}</label>
<select id="pln-mv-${esc(p.id)}" data-move-sel="${esc(p.id)}">${dayOpts(p.date)}</select>
<button type="button" class="btn small secondary" data-move="${esc(p.id)}" data-focus="mv-${esc(p.id)}" aria-label="${esc(t("ss.pln.wk.move.aria", { title }))}">${esc(t("ss.pln.wk.move"))}</button>
<button type="button" class="btn small ghost" data-remove="${esc(p.id)}" aria-label="${esc(t("ss.pln.wk.remove.aria", { title }))}">${esc(t("ss.pln.wk.remove"))}</button>
</div></li>`;
  };
  const dayHtml = (d) => {
    const es = entries.filter((p) => p.date === d);
    const ls = lessons.filter((l) => l.inputs.date === d);
    return `<li class="ss-day${d === today() ? " pln-today" : ""}"><h3>${esc(longDate(d, lang))}${d === today() ? ` <span class="chip teal">${esc(t("ss.pln.wk.today"))}</span>` : ""}</h3>
${ls.length ? `<ul class="pln-day-list">${ls.map((l) => `<li class="pln-entry"><p><span class="chip amber">${esc(t("ss.pln.wk.lesson"))}</span> <a href="#lesson=${encodeURIComponent(l.id)}">${esc(l.inputs.title)}</a></p></li>`).join("")}</ul>` : ""}
${es.length ? `<ul class="pln-day-list">${es.map(entryHtml).join("")}</ul>` : ls.length ? "" : `<p class="muted">${esc(t("ss.pln.wk.nothing"))}</p>`}
</li>`;
  };

  view.innerHTML = `<div data-wk-root><h2 id="pln-wk-h">${esc(t("ss.pln.wk.title", { date: longDate(ui.weekStart, lang) }))}</h2>
<div class="btn-row no-print"><button type="button" class="btn secondary" data-wk="-7">${esc(t("ss.pln.wk.prev"))}</button>
<button type="button" class="btn ghost" data-wk="0">${esc(t("ss.pln.wk.this"))}</button>
<button type="button" class="btn secondary" data-wk="7">${esc(t("ss.pln.wk.next"))}</button>
<button type="button" class="btn ghost" data-wk-print>${esc(t("ss.pln.wk.print"))}</button></div>
${entries.length || lessons.length ? "" : `<div class="no-print">${empty("ss.pln.wk.empty", `${BASE}library/`, "ss.pln.library")}</div>`}
<div class="pln-week-print" data-pln-week><h2 class="pln-print-only">${esc(t("ss.pln.wk.title", { date: longDate(ui.weekStart, lang) }))}</h2>
<ol class="ss-week">${days.map(dayHtml).join("")}</ol></div>
<form class="card pln-add no-print" data-pln-add novalidate><h3>${esc(t("ss.pln.wk.add"))}</h3>
<div class="ss-grid-2">
<div class="field"><label for="pln-wk-q">${esc(t("ss.pln.wk.search"))}</label><input type="search" id="pln-wk-q" value="${esc(query)}" aria-describedby="pln-wk-count"><span class="hint" id="pln-wk-count">${esc(t("ss.pln.wk.matches", { n: matches.length }))}</span></div>
<div class="field"><label for="pln-wk-slug">${esc(t("ss.pln.wk.strategy"))}</label><select id="pln-wk-slug" required>${
    matches.length
      ? matches.map((a) => `<option value="${esc(a.slug)}">${esc(L(a.title))}</option>`).join("")
      : `<option value="">${esc(t("ss.pln.wk.noMatch"))}</option>`
  }</select></div>
<div class="field"><label for="pln-wk-day">${esc(t("ss.pln.wk.day"))}</label><select id="pln-wk-day">${dayOpts(days.includes(today()) ? today() : days[0])}</select></div>
<div class="field"><label for="pln-wk-note">${esc(t("ss.pln.wk.note"))}</label><input type="text" id="pln-wk-note" maxlength="${NOTE_MAX}"></div>
</div>
<p class="ss-err" data-pln-add-err role="alert"></p>
<button type="submit" class="btn">${esc(t("ss.pln.wk.addBtn"))}</button></form></div>`;

  view.querySelector("#pln-wk-q").addEventListener("input", (e) => {
    query = e.target.value.slice(0, 80);
    renderWeek(view, ctx);
    const q = view.querySelector("#pln-wk-q");
    q.focus();
    q.setSelectionRange(q.value.length, q.value.length);
  });
  view.querySelector("[data-wk-root]").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.wk !== undefined) {
      ui.weekStart =
        b.dataset.wk === "0" ? mondayOf(today()) : addDays(ui.weekStart, Number(b.dataset.wk));
      history.replaceState(null, "", `#week=${ui.weekStart}`);
      renderWeek(view, ctx);
      view.querySelector(`[data-wk="${b.dataset.wk}"]`)?.focus();
      ctx.status(t("ss.pln.wk.title", { date: longDate(ui.weekStart, lang) }));
    } else if (b.hasAttribute("data-wk-print")) printOnly(view.querySelector("[data-pln-week]"));
    else if (b.dataset.remove) {
      store.update((st) => {
        st.planner = st.planner.filter((p) => p.id !== b.dataset.remove);
        return st;
      });
      ctx.status(t("ss.pln.wk.removed"));
      document.getElementById("pln-wk-h")?.setAttribute("tabindex", "-1");
      document.getElementById("pln-wk-h")?.focus();
    } else if (b.dataset.move) {
      const to = view.querySelector(`[data-move-sel="${CSS.escape(b.dataset.move)}"]`)?.value;
      if (!days.includes(to)) return;
      store.update((st) => {
        st.planner = st.planner.map((p) => (p.id === b.dataset.move ? { ...p, date: to } : p));
        return st;
      });
      ctx.status(t("ss.pln.wk.moved", { day: longDate(to, lang) }));
    }
  });
  view.querySelector("[data-pln-add]").addEventListener("submit", (e) => {
    e.preventDefault();
    const slug = view.querySelector("#pln-wk-slug").value;
    const date = view.querySelector("#pln-wk-day").value;
    const note = view.querySelector("#pln-wk-note").value.trim().slice(0, NOTE_MAX);
    const err = view.querySelector("[data-pln-add-err]");
    if (!bySlug.has(slug) || !days.includes(date)) {
      err.textContent = t("ss.pln.wk.addErr");
      view.querySelector("#pln-wk-q").focus();
      return;
    }
    store.update((st) => {
      st.planner = [...st.planner, { id: uid("p"), date, slug, note }];
      return st;
    });
    ctx.status(
      t("ss.pln.wk.added", { title: L(bySlug.get(slug).title), day: longDate(date, lang) }),
    );
    document.getElementById("pln-wk-slug")?.focus();
  });
}
