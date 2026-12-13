// Practice planner: pick a time, then a kind of session. Also keeps the original activity finder
// (skill / time / support filters) so existing /family?skill=…&minutes=… teacher links still work.
import { journeyHTML } from "./journey.js";
import { bandRows } from "../content.js";
import { BASE, copyText, html, icon } from "../util.js";
import { MINUTES, familyPatch, getFamily } from "./state.js";
import { SKILL_GUIDE, fitOf, playlistHref, sessionMinutes, sessionOptions } from "./plan.js";
import { SKILLS, crumbs, skillIcon, skillName, subnavHTML } from "./ui.js";
import * as domainPage from "./domain.js";

const query = () => new URLSearchParams(location.search);

const DEFAULT_LENGTH = 5;

/**
 * A family that picked one skill on the Family Hub (?skill= alone) gets that skill's own page. The finder keeps the
 * filter links it always had: they carry #finder, minutes or level.
 */
export function domainView(search = location.search, hash = location.hash) {
  const q = new URLSearchParams(search);
  if (hash === "#finder" || q.has("minutes") || q.has("level")) return "";
  return domainPage.domainFrom(q.get("skill"));
}
const PAIR_SEP = { en: "; then ", es: "; luego " };

/** "About 6 min", plus an honest note when the set runs past the length the family chose. */
function timeLine(I, plan, minutes) {
  const min = sessionMinutes(plan);
  const fit = fitOf(plan, minutes);
  const note =
    fit === "over"
      ? I.T(`A little over ${minutes} minutes.`, `Un poco más de ${minutes} minutos.`)
      : fit === "long"
        ? I.T(`Longer than ${minutes} minutes. No shorter one is ready.`, `Más de ${minutes} minutos. No hay una más corta.`)
        : "";
  return html`${I.T(`About ${min} min`, `Unos ${min} min`)}${note ? html` · <span class="fam-fit">${note}</span>` : ""}`;
}

/** What the child does across a set, in the order of its skills. */
function childLine(I, plan) {
  const skills = [...new Set(plan.map((r) => r.domain))].filter((d) => SKILL_GUIDE[d]);
  const en = skills.map((d) => SKILL_GUIDE[d].child[0]).join(PAIR_SEP.en);
  const es = skills.map((d) => SKILL_GUIDE[d].child[1]).join(PAIR_SEP.es);
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  return I.T(`${cap(en)}.`, `${cap(es)}.`);
}

/** The one recommended session: the obvious first thing to press on a phone. */
function nextCard(I, plan, band, minutes, basis) {
  if (!plan.length) return html`<div class="fam-session fam-next"><p>${I.L("plan.none")}</p></div>`;
  const g = SKILL_GUIDE[plan[0].domain] || SKILL_GUIDE.Reading;
  const retrieval = plan.some((row) => row.status === "review");
  return html`<div class="fam-session fam-next">
    <h2 id="famNextTitle">${I.T("Start here", "Empiece aquí")}</h2>
    <p class="fam-next-time">${timeLine(I, plan, minutes)} · ${I.T(`${plan.length} ${plan.length === 1 ? "activity" : "activities"}`, `${plan.length} ${plan.length === 1 ? "actividad" : "actividades"}`)}</p>
    <a class="btn btn-primary fam-next-go" href="${playlistHref(plan, I.LS("plan.recommended"), band)}">${I.L("plan.start")}${icon("arrow-right")}</a>
    <ul class="fam-next-roles">
      <li><strong>${I.T("Your child", "Su hijo o hija")}</strong> ${childLine(I, plan)}</li>
      <li><strong>${I.T("You", "Usted")}</strong> ${I.T(...g.grown)}</li>
      <li><strong>${I.T("You can say", "Puede decir")}</strong> “${I.T(...g.say)}”</li>
    </ul>
    ${retrieval ? html`<p class="fine">${I.L("plan.retrieval")}</p>` : ""}
    <p class="fine">${I.L(basis)}. ${I.L("plan.estimate")}</p>
  </div>`;
}

/** One clearly different choice: a single skill, described by what the child does. */
function skillCard(I, d, plan, band, minutes) {
  const title = I.LS(`hub.skill.name.${d}`);
  const body = plan.length
    ? html`<p class="fine">${timeLine(I, plan, minutes)}</p>
        <a class="btn" href="${playlistHref(plan, `${I.LS("plan.oneSkill")}: ${title}`, band)}">${I.L("plan.start")}<span class="visually-hidden"> ${title}</span></a>`
    : html`<p class="fine">${I.L("plan.none")}</p>`;
  return html`<li class="fam-session d-${d.toLowerCase()}"><span class="fam-tile">${skillIcon(d)}</span><div><h3>${I.L(`hub.skill.name.${d}`)}</h3><p>${I.T(`Your child ${SKILL_GUIDE[d].child[0]}.`, `Su hijo o hija ${SKILL_GUIDE[d].child[1]}.`)}</p>${body}</div></li>`;
}

/** Continue, review and all-four sets: listed only when there is something in them. */
function moreCard(I, key, plan, band, minutes) {
  return html`<li class="fam-session"><span class="fam-tile">${icon("star")}</span><div><h3>${I.L(key)}</h3><p class="fine">${timeLine(I, plan, minutes)}</p>
    <a class="btn" href="${playlistHref(plan, I.LS(key), band)}">${I.L("plan.start")}<span class="visually-hidden"> ${I.LS(key)}</span></a></div></li>`;
}

function finder(I, rows, band) {
  const q = query();
  const open = ["skill", "minutes", "level"].some((k) => q.has(k)) || location.hash === "#finder";
  const skill = SKILLS.includes(q.get("skill")) ? q.get("skill") : "All";
  const minutes = [0, 10, 15, 20].includes(Number(q.get("minutes"))) ? Number(q.get("minutes")) : 0;
  const level = ["A", "B", "C"].includes(q.get("level")) ? q.get("level") : "All";
  const matches = rows.filter((r) => (skill === "All" || r.domain === skill) && (!minutes || Number(r.minutes) <= minutes) && (level === "All" || r.level === level));
  const href = (patch) => {
    const next = new URLSearchParams({ grades: band });
    const v = { skill, minutes, level, ...patch };
    if (v.skill !== "All") next.set("skill", v.skill);
    if (v.minutes) next.set("minutes", String(v.minutes));
    if (v.level !== "All") next.set("level", v.level);
    return `${BASE}/family/practice?${next}#finder`;
  };
  const group = (label, items, current, labelOf, key) =>
    html`<div><strong>${label}</strong>${items.map((v) => html`<a href="${href({ [key]: v })}" aria-current="${String(current) === String(v)}">${labelOf(v)}</a>`)}</div>`;
  const shareHref = `${location.origin}${BASE}/family?${new URLSearchParams({ grades: band, ...(skill !== "All" ? { skill } : {}), ...(minutes ? { minutes } : {}), ...(level !== "All" ? { level } : {}) })}`;
  return html`<details class="fam-finder fam-fold" id="finder" ${open ? "open" : ""}>
    <summary>${I.T("Pick activities myself", "Elegir las actividades por mi cuenta")}</summary>
    <div class="fam-finder-head"><h2 id="finderTitle">${I.L("plan.finder.heading")}</h2><span>${I.L("plan.finder.matches", { n: matches.length })}</span></div>
    <div class="fam-filter-groups">
      ${group(I.L("plan.filter.skill"), ["All", ...SKILLS], skill, (v) => (v === "All" ? I.L("plan.filter.any") : skillName(I, v)), "skill")}
      ${group(I.L("plan.filter.time"), [0, 10, 15, 20], minutes, (v) => (v ? I.L("plan.filter.upTo", { n: v }) : I.L("plan.filter.any")), "minutes")}
      ${group(I.L("plan.filter.support"), ["All", "A", "B", "C"], level, (v) => (v === "All" ? I.L("plan.filter.any") : I.L(`plan.support.${v}`)), "level")}
    </div>
    <ul class="fam-activity-cards">
      ${matches.slice(0, 12).map((row) => html`<li><span class="fam-activity-mark">${skillIcon(row.domain)}</span><div><small>${skillName(I, row.domain)} · ${I.L("common.minutes", { n: row.minutes })} · ${I.L(`plan.support.${row.level}`)}</small><strong lang="en">${row.title}</strong></div><a href="${BASE}/${row.domain}/${row.level}/${row.id}?grades=${band}">${I.L("plan.start")} →</a></li>`)}
    </ul>
    <p class="fine"><button type="button" class="ghost small" data-family-copy="${shareHref}">${icon("copy")} ${I.S("Copy this list as a link for a teacher", "Copiar esta lista como enlace para un docente")}</button> <span class="fam-copy-status" role="status" aria-live="polite"></span></p>
  </details>`;
}

export async function render(ctx, I) {
  const domain = domainView();
  if (domain) return domainPage.render(ctx, I, domain);
  const band = ctx.band;
  const family = getFamily(ctx.prefs);
  // An unset length reads as five minutes, the same default as the family quick start.
  const minutes = family.minutes || DEFAULT_LENGTH;
  const rows = await bandRows(band);
  const options = sessionOptions({ rows, band, minutes, tiers: ctx.prefs.tiers });
  const basis = options.history ? "plan.basis.history" : "plan.basis.start";
  const more = [
    options.continue.length ? moreCard(I, "plan.continue", options.continue, band, minutes) : "",
    options.review.length ? moreCard(I, "plan.review", options.review, band, minutes) : "",
    options.allFour.length ? moreCard(I, "plan.allFour", options.allFour, band, minutes) : "",
  ];
  return {
    title: I.LS("plan.title"),
    html: html`${crumbs(I, I.L("plan.title"))}
      ${journeyHTML(I, "choose", band, { compact: true })}
      <section class="fam-plan panel" aria-labelledby="famPlanTitle">
        <h1 id="famPlanTitle" tabindex="-1">${I.L("plan.title")}</h1>
        <div class="fam-plan-time" role="group" aria-labelledby="famTimeLabel">
          <p id="famTimeLabel" class="fam-lang-label">${I.L("plan.time.label")}</p>
          <div class="fam-choice-row">
            ${MINUTES.map((m) => html`<button type="button" class="band-btn" data-fam-minutes-set="${m}" aria-pressed="${minutes === m}">${I.L(`setup.time.${m}`)}</button>`)}
          </div>
        </div>
        ${nextCard(I, options.recommended, band, minutes, basis)}
        <p class="fine fam-plan-grade">${I.T(`Grades ${band.replace("-", "–")}. To change the grade, use the grade menu at the top of the page.`, `Grados ${band.replace("-", "–")}. Para cambiar el grado, use el menú de grado arriba en la página.`)}</p>
      </section>
      <section class="fam-plan-skills" aria-labelledby="famSkillTitle">
        <h2 id="famSkillTitle">${I.T("Or practice one skill", "O practique una destreza")}</h2>
        <ul class="fam-sessions">${SKILLS.map((d) => skillCard(I, d, options.oneSkill[d] || [], band, minutes))}</ul>
        <details class="fam-fold">
          <summary>${I.T("More choices", "Más opciones")}</summary>
          <ul class="fam-sessions">${more}</ul>
        </details>
        ${finder(I, rows, band)}
      </section>
      ${subnavHTML(I, "practice", band)}`,
  };
}

export function onClick(e, ctx) {
  if (domainView() && domainPage.onClick(e, ctx)) return true;
  const m = e.target.closest("[data-fam-minutes-set]");
  if (m) {
    ctx.setPrefs(familyPatch(ctx.prefs, { minutes: Number(m.dataset.famMinutesSet) }));
    ctx.rerender();
    return true;
  }
  const copy = e.target.closest("[data-family-copy]");
  if (!copy) return false;
  const status = copy.parentElement.querySelector(".fam-copy-status");
  copyText(copy.dataset.familyCopy).then((ok) => {
    if (status) status.textContent = ok ? document.documentElement.lang === "es" ? "Enlace copiado." : "Link copied." : document.documentElement.lang === "es" ? "No se pudo copiar." : "Copy was unavailable.";
  });
  return true;
}

export function mount(root, ctx) {
  const panel = root.querySelector("[data-picture-talk]");
  if (panel) import("./picture-talk.js").then(({ mountPicture }) => {
    if (panel.isConnected) mountPicture(panel, ctx);
  });
}
