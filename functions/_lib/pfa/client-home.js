// Family index enhancements. The unit links work without JavaScript, and the date and search
// stay on the device. This module is included in the lite runtime by the PFA bundle builder.

import { bi, h } from "./problem-view.js";
import { pickThisWeek } from "./this-week.js";

const hdoc = document;
const hmHome = hdoc.getElementById("this-week");

function hmData() {
  try {
    return JSON.parse(hdoc.getElementById("pfa-data")?.textContent || "{}");
  } catch {
    return {};
  }
}

function hmLocalIso(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const hmHref = (id, part = "") => `/lessons/${h(id)}/family-guide${part}`;
const hmAction = (cls, icon, key, to, sub) =>
  `<a class="week-act ${cls}" href="${to}"><span class="week-act-ico" aria-hidden="true">${icon}</span><span class="week-act-text"><strong>${bi(key)}</strong><span>${bi(sub)}</span></span></a>`;

function hmRenderThisWeek(d) {
  const pick = pickThisWeek(d.calendar || [], hdoc.documentElement.dataset.today || hmLocalIso());
  const titles = d.titles || {};
  if (pick.mode === "none" || !pick.lesson || !titles[pick.lesson]) {
    hmHome.hidden = true;
    return;
  }
  const id = pick.lesson;
  const kicker =
    pick.mode === "review"
      ? bi("weekReview", "span", { n: pick.unit })
      : pick.mode === "break"
        ? bi("weekBreak")
        : bi("weekThis");
  const also = pick.week.filter((x) => x !== id && titles[x]);
  const ico = (p) =>
    `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${p}"/></svg>`;
  hmHome.innerHTML = `<p class="eyebrow">${kicker}</p>
<p class="week-lesson-id">${bi({ en: `Lesson ${id}`, es: `Lección ${id}` })}</p>
<h2 id="week-h">${bi(titles[id])}</h2>
<div class="week-actions">${hmAction("primary", ico("M12 3a6 6 0 00-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0012 3zM10 21h4"), "actTonight", hmHref(id, "#tonight"), "actTonightSub")}${hmAction("", ico("M8 5l11 7-11 7z"), "actTogether", hmHref(id, "#try"), "actTogetherSub")}${hmAction("", ico("M4 20l4-1 11-11-3-3L5 16z"), "actPractice", `/lessons/${h(id)}/practice`, "actPracticeSub")}</div>
${also.length ? `<p class="tier-note">${bi("alsoThisWeek")} ${also.map((x) => `<a href="${hmHref(x)}">${h(x)}</a>`).join(", ")}</p>` : ""}`;
  hmHome.hidden = false;
  hmHome.setAttribute("aria-labelledby", "week-h");
}

function hmFold(value) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/(\d)\s*[-.‐‑–—]\s*(?=\d)/g, "$1-")
    .replace(/[^\p{L}\p{N}-]+/gu, " ")
    .trim();
}

function hmInitFinder(titles) {
  const host = hdoc.getElementById("family-finder");
  const field = hdoc.getElementById("find-lesson");
  const results = hdoc.getElementById("find-results");
  const status = hdoc.getElementById("find-status");
  const clear = hdoc.getElementById("find-clear");
  const lessons = Object.entries(titles).map(([id, title]) => ({
    id,
    title,
    index: hmFold(`lesson lección ${title.terms}`),
  }));

  function renderMatches() {
    const query = hmFold(field.value);
    const unit = query.match(/(?:^| )(?:unit|unidad) (\d+)(?= |$)/);
    const tokens = (unit ? query.replace(unit[0], "").trim() : query).split(/ +/).filter(Boolean);
    const matches = query
      ? lessons.filter(
          ({ id, title, index }) =>
            (!unit || title.u === Number(unit[1])) &&
            tokens.every((token) =>
              /^\d+-\d+$/.test(token) ? id === token : `${id} ${index}`.includes(token),
            ),
        )
      : [];
    clear.hidden = field.value === "";
    results.hidden = matches.length === 0;
    results.innerHTML = matches
      .map(
        ({ id, title }) =>
          `<li><a class="find-guide" href="${hmHref(id)}"><span class="find-id">${h(id)}</span><strong>${bi(title)}</strong><span class="find-unit">${bi({ en: `Unit ${title.u}`, es: `Unidad ${title.u}` })}</span></a><a class="find-practice" href="/lessons/${h(id)}/practice">${bi("actPractice")}</a></li>`,
      )
      .join("");
    status.innerHTML = !query
      ? ""
      : matches.length
        ? bi("findCount", "span", { n: matches.length })
        : bi("findNoMatch");
  }
  field.addEventListener("input", renderMatches);
  clear.addEventListener("click", () => {
    field.value = "";
    renderMatches();
    field.focus();
  });
  renderMatches();
  host.hidden = false;
  hdoc.getElementById("find-jump").hidden = false;
}

if (hmHome) {
  const d = hmData();
  hmRenderThisWeek(d);
  if (d.titles) hmInitFinder(d.titles);
}
