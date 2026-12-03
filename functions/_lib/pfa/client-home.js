// Browser half of the family hub: the "This week" card, the first-visit language choice and the
// "Another lesson" picker. Concatenated after client-premium.js into the lite runtime by
// scripts/pfa/build-pfa-bundle.mjs. Everything here is progressive: without it the hub is the plain
// unit list. The date never leaves the device; nothing is stored except the language choice.

import { runtime } from "./client-runtime.js";
import { bi, h } from "./problem-view.js";
import { pickThisWeek } from "./this-week.js";

const hdoc = document;
const hmHome = hdoc.getElementById("this-week");
const hmChoice = hdoc.getElementById("lang-choice");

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

const hmL = (o) => bi(o);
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
<h2 id="week-h">${bi({ en: `Lesson ${id}`, es: `Lección ${id}` })} · ${hmL(titles[id])}</h2>
<div class="week-actions">${hmAction("primary", ico("M12 3a6 6 0 00-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0012 3zM10 21h4"), "actTonight", hmHref(id, "#tonight"), "actTonightSub")}${hmAction("", ico("M8 5l11 7-11 7z"), "actTogether", hmHref(id, "#try"), "actTogetherSub")}${hmAction("", ico("M4 20l4-1 11-11-3-3L5 16z"), "actPractice", `/lessons/${h(id)}/practice`, "actPracticeSub")}</div>
${also.length ? `<p class="tier-note">${bi("alsoThisWeek")} ${also.map((x) => `<a href="${hmHref(x)}">${h(x)}</a>`).join(", ")}</p>` : ""}`;
  hmHome.hidden = false;
  hmHome.setAttribute("aria-labelledby", "week-h");
}

function hmRenderPicker(d) {
  const host = hdoc.getElementById("another-lesson");
  if (!host || !d.titles) return;
  const byUnit = {};
  for (const [id, t] of Object.entries(d.titles)) (byUnit[t.u] ||= []).push([id, t]);
  const units = Object.keys(byUnit)
    .map(Number)
    .sort((a, b) => a - b);
  const unitSel = `<label for="pick-unit">${bi("pickUnit")}</label><select id="pick-unit"></select>`;
  host.innerHTML = `<div class="picker-row">${unitSel}<label for="pick-lesson">${bi("pickLesson")}</label><select id="pick-lesson"></select><a class="btn primary" id="pick-go" href="#">${bi("pickGo")}</a><a class="btn quiet" id="pick-practice" href="#">${bi("pickPractice")}</a></div>`;
  const uSel = host.querySelector("#pick-unit");
  const lSel = host.querySelector("#pick-lesson");
  const go = host.querySelector("#pick-go");
  const goPractice = host.querySelector("#pick-practice");
  const syncLinks = () => {
    go.href = hmHref(lSel.value);
    goPractice.href = `/lessons/${h(lSel.value)}/practice`;
  };
  const fill = () => {
    const keep = uSel.value || String(units[0]);
    const word = runtime.lang() === "es" ? "Unidad" : "Unit";
    uSel.innerHTML = units.map((u) => `<option value="${u}">${word} ${u}</option>`).join("");
    uSel.value = keep;
    lSel.innerHTML = byUnit[uSel.value]
      .map(
        ([id, t]) => `<option value="${h(id)}">${h(id)} · ${h(t[runtime.lang()] ?? t.en)}</option>`,
      )
      .join("");
    syncLinks();
  };
  uSel.addEventListener("change", fill);
  lSel.addEventListener("change", syncLinks);
  hdoc.addEventListener("click", (e) => e.target.closest("[data-set-lang]") && fill());
  fill();
}

function hmInitLangChoice() {
  if (!hmChoice) return;
  const chosen =
    runtime.storage.get("ewl_pfa_lang_chosen", false) ||
    new URLSearchParams(location.search).has("lang");
  hmChoice.hidden = !!chosen;
  hmChoice.addEventListener("click", (e) => {
    const b = e.target.closest("[data-set-lang]");
    if (!b) return;
    runtime.storage.set("ewl_pfa_lang_chosen", true);
    hmChoice.hidden = true;
    hmHome?.focus?.();
    hdoc.getElementById("main")?.focus?.();
  });
}

if (hmHome) {
  const d = hmData();
  hmRenderThisWeek(d);
  hmRenderPicker(d);
  hmInitLangChoice();
}
