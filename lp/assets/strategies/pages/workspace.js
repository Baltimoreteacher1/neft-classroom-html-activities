// /strategies/ workspace: short live answers to the five questions, a first-visit welcome, recommended next steps
// (deterministic rules, each with its reason, dismissible) and three recommended strategies with their reasons.
import {
  DOMAINS,
  dueSoon,
  domainLevel,
  goalStatus,
  isExited,
  isNewcomer,
  overallLevel,
} from "../engine.js";
import { recommend, tierMix } from "../recommend.js";
import {
  BASE,
  esc,
  fail,
  L,
  live,
  loadIndex,
  loadReference,
  mount,
  store,
  t,
  today,
} from "../ui.js";
import { announcer, lab, reasonText } from "./ws-shared.js";

const VISIBLE = 5;
const ui = { more: false, dismissed: false };
let index = [];
let ref = null;
let el;
let say = () => {};

const DAY = 86400000;
const addDays = (iso, n) => new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10);
const weekday = (iso) => new Date(Date.parse(iso)).getUTCDay();
const plural = (base, n, params = {}) =>
  t(`${base}.${n === 1 ? "one" : "other"}`, { n, ...params });

/** Monday-Sunday of the current week, as ISO dates. */
function thisWeek(d) {
  const from = addDays(d, -((weekday(d) + 6) % 7));
  return { from, to: addDays(from, 6) };
}
/** The next school day after `d` (Saturday and Sunday skipped). */
function nextSchoolDay(d) {
  let n = addDays(d, 1);
  while (weekday(n) === 0 || weekday(n) === 6) n = addDays(n, 1);
  return n;
}
const mostCommonGrade = (students) => {
  const m = new Map();
  for (const s of students)
    if (typeof s.profile.grade === "number")
      m.set(s.profile.grade, (m.get(s.profile.grade) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
};
/** The domain where a group has the most students needing high support (ties: fewer light, then domain order). */
function topNeed(group, d) {
  let top = null;
  for (const domain of DOMAINS) {
    const mix = tierMix(group, domain, d);
    if (mix.high + mix.moderate + mix.light === 0) continue;
    if (!top || mix.high > top.mix.high || (mix.high === top.mix.high && mix.light < top.mix.light)) top = { domain, mix };
  }
  return top;
}
const hasLevel = (s) => Boolean(overallLevel(s) || DOMAINS.some((d) => domainLevel(s, d)));

/* ---------- the five answers ---------- */

function answers(d) {
  const st = store.state;
  const students = store.students();
  const sections = store.sections();
  const set = (n, text) => {
    const span = document.querySelector(`[data-ss-a${n}]`);
    if (span) span.textContent = text ? `· ${text}` : "";
  };
  set(
    1,
    students.length || sections.length
      ? `${plural("ss.ws.a.students", students.length)}, ${plural("ss.ws.a.classes", sections.length)}`
      : t("ss.ws.a.noClass"),
  );
  set(2, st.saved.length ? plural("ss.ws.a.saved", st.saved.length) : t("ss.ws.a.savedNone"));
  const wk = thisWeek(d);
  const inWeek = (x) => typeof x?.date === "string" && x.date >= wk.from && x.date <= wk.to;
  const planned = st.planner.filter(inWeek).length + st.lessons.filter(inWeek).length;
  set(3, planned ? plural("ss.ws.a.week", planned) : t("ss.ws.a.weekNone"));
  const open = st.goals.filter((g) => goalStatus(g, d) !== "met");
  const soon = st.goals.filter((g) => dueSoon(g, d)).length;
  const risk = st.goals.filter((g) => goalStatus(g, d) === "at-risk").length;
  if (!st.goals.length) set(4, t("ss.ws.a.goalsNone"));
  else if (!soon && !risk) set(4, plural("ss.ws.a.goalsCalm", open.length));
  else
    set(
      4,
      [
        soon ? t("ss.ws.a.goalsSoon", { n: soon }) : "",
        risk ? t("ss.ws.a.goalsRisk", { n: risk }) : "",
      ]
        .filter(Boolean)
        .join(", "),
    );
  const letters = ref?.letters;
  if (letters)
    set(
      5,
      t("ss.ws.a.letters", {
        n: letters.templates.length,
        langs: letters.languages.map((x) => x.name).join(", "),
      }),
    );
}

/* ---------- recommended next steps ---------- */

/** Every step that applies now, most useful first. Each: {id, text, why, href, action}. */
function buildSteps(d) {
  const st = store.state;
  const tax = ref.taxonomy;
  const students = store.students().filter((s) => !isExited(s.profile, d));
  const steps = [];
  const used = new Set();
  const pick = (ctx) => {
    const r = recommend(index, { ...ctx, exclude: used }, 1)[0];
    if (r) used.add(r.a.slug);
    return r;
  };
  const stratStep = (id, text, r, whyKey, params) =>
    steps.push({
      id,
      text,
      why: [t(whyKey, params), ...r.reasons.map((x) => reasonText(x, tax))].join(" "),
      href: `${BASE}${r.a.slug}/`,
      action: t("ss.ws.nx.open"),
    });

  if (!students.length) {
    steps.push({
      id: "add-students",
      text: t("ss.ws.nx.add"),
      why: t("ss.ws.nx.add.why"),
      href: `${BASE}class/`,
      action: t("ss.ws.nx.add.go"),
      demo: true,
    });
  } else {
    // The class and domain with the most students who need high support.
    let best = null;
    for (const section of store.sections()) {
      const group = students.filter((s) => s.section === section);
      const need = topNeed(group, d);
      if (need?.mix.high && (!best || need.mix.high > best.mix.high)) best = { section, group, ...need };
    }
    if (best) {
      const r = pick({ domain: best.domain, grade: mostCommonGrade(best.group), mix: best.mix });
      if (r)
        stratStep(
          `high:${best.section}:${best.domain}`,
          t("ss.ws.nx.high", {
            n: best.mix.high,
            section: best.section,
            domain: lab(tax.domains, best.domain),
            strategy: L(r.a.title),
          }),
          r,
          "ss.ws.nx.high.why",
          { n: best.mix.high, total: best.group.length, domain: lab(tax.domains, best.domain) },
        );
    }
    const newcomers = students.filter((s) => isNewcomer(s, d));
    if (newcomers.length) {
      const r = pick({ newcomers: newcomers.length, grade: mostCommonGrade(newcomers) });
      if (r)
        stratStep(
          "newcomers",
          plural("ss.ws.nx.new", newcomers.length, { strategy: L(r.a.title) }),
          r,
          "ss.ws.nx.new.why",
          {},
        );
    }
  }
  const alias = new Map(store.students().map((s) => [s.id, s.alias]));
  for (const g of st.goals.filter((x) => goalStatus(x, d) === "at-risk"))
    steps.push({
      id: `risk:${g.id}`,
      text: t("ss.ws.nx.risk", { name: alias.get(g.studentId) || "?" }),
      why: t("ss.ws.nx.risk.why"),
      href: `${BASE}goals/`,
      action: t("ss.ws.nx.risk.go"),
    });
  for (const g of st.goals.filter((x) => dueSoon(x, d) && goalStatus(x, d) !== "at-risk"))
    steps.push({
      id: `due:${g.id}`,
      text: t("ss.ws.nx.due", { name: alias.get(g.studentId) || "?", date: g.due }),
      why: t("ss.ws.nx.due.why"),
      href: `${BASE}goals/`,
      action: t("ss.ws.nx.risk.go"),
    });
  if (!st.goals.length && students.some(hasLevel))
    steps.push({
      id: "no-goals",
      text: t("ss.ws.nx.goals"),
      why: t("ss.ws.nx.goals.why"),
      href: `${BASE}goals/`,
      action: t("ss.ws.nx.goals.go"),
    });
  const hasPlans = st.planner.length || st.lessons.length;
  if (students.length || hasPlans) {
    const next = nextSchoolDay(d);
    if (!st.planner.some((p) => p.date === next) && !st.lessons.some((l) => l.date === next))
      steps.push({
        id: `empty:${next}`,
        text: t("ss.ws.nx.tomorrow", { date: next }),
        why: t("ss.ws.nx.tomorrow.why"),
        href: `${BASE}planner/#week`,
        action: t("ss.ws.nx.tomorrow.go"),
      });
  }
  if (st.saved.length < 3)
    steps.push({
      id: "save-three",
      text: t("ss.ws.nx.save", { n: 3 - st.saved.length }),
      why: t("ss.ws.nx.save.why"),
      href: `${BASE}library/`,
      action: t("ss.ws.nx.save.go"),
    });
  if (!hasPlans)
    steps.push({
      id: "first-lesson",
      text: t("ss.ws.nx.lesson"),
      why: t("ss.ws.nx.lesson.why"),
      href: `${BASE}planner/`,
      action: t("ss.ws.nx.lesson.go"),
    });
  const path = ref.pathways.find((p) => p.id === "new-to-esol");
  if (path && !students.length && !st.modules[path.modules[0]])
    steps.push({
      id: "new-to-esol",
      text: t("ss.ws.nx.esol", { title: L(path.title) }),
      why: t("ss.ws.nx.esol.why", { n: path.modules.length }),
      href: `${BASE}modules/${path.modules[0]}/`,
      action: t("ss.ws.nx.esol.go"),
    });
  return steps;
}

const stepHtml = (s, dismissed) => `<li data-step="${esc(s.id)}">
  <div class="ss-ws-step-text"><p><strong>${esc(s.text)}</strong></p><p class="ss-why"><span class="ss-ws-why-label">${esc(t("ss.ws.nx.why"))}</span> ${esc(s.why)}</p></div>
  <div class="btn-row">
    <a class="btn small" href="${esc(s.href)}">${esc(s.action)}</a>
    ${s.demo ? `<a class="btn small secondary" href="${BASE}?demo=1" data-ss-demo-start>${esc(t("ss.ws.nx.demo"))}</a>` : ""}
    ${
      dismissed
        ? `<button type="button" class="btn small ghost" data-restore="${esc(s.id)}">${esc(t("ss.ws.nx.restore"))}<span class="visually-hidden">: ${esc(s.text)}</span></button>`
        : `<button type="button" class="btn small ghost" data-dismiss="${esc(s.id)}">${esc(t("ss.ws.nx.dismiss"))}<span class="visually-hidden">: ${esc(s.text)}</span></button>`
    }
  </div>
</li>`;

function stepsHtml(d) {
  const all = buildSteps(d);
  const gone = new Set(store.state.prefs.dismissed || []);
  const open = all.filter((s) => !gone.has(s.id));
  const hidden = all.filter((s) => gone.has(s.id));
  const shown = ui.more ? open : open.slice(0, VISIBLE);
  const rest = open.length - shown.length;
  return `<section class="ss-ws-next card" aria-labelledby="ws-next-h">
  <h2 id="ws-next-h" tabindex="-1">${esc(t("ss.ws.nx.title"))}</h2>
  <p class="muted">${esc(t("ss.ws.nx.lede"))}</p>
  ${shown.length ? `<ol class="ss-next">${shown.map((s) => stepHtml(s, false)).join("")}</ol>` : `<p>${esc(t("ss.ws.nx.allDone"))}</p>`}
  <div class="btn-row no-print">
    ${rest > 0 ? `<button type="button" class="btn small secondary" data-more>${esc(plural("ss.ws.nx.more", rest))}</button>` : ""}
    ${ui.more && open.length > VISIBLE ? `<button type="button" class="btn small secondary" data-less>${esc(t("ss.ws.nx.less"))}</button>` : ""}
    ${hidden.length ? `<button type="button" class="btn small ghost" data-show-dismissed aria-expanded="${ui.dismissed}">${esc(t(ui.dismissed ? "ss.ws.nx.hideDismissed" : "ss.ws.nx.showDismissed", { n: hidden.length }))}</button>` : ""}
  </div>
  ${ui.dismissed && hidden.length ? `<h3>${esc(t("ss.ws.nx.dismissedTitle"))}</h3><ul class="ss-next ss-ws-dismissed">${hidden.map((s) => stepHtml(s, true)).join("")}</ul>` : ""}
</section>`;
}

/* ---------- recommended strategies ---------- */

function strategiesHtml(d) {
  const tax = ref.taxonomy;
  const students = store.students().filter((s) => !isExited(s.profile, d));
  const section = store.sections().includes(store.state.prefs.section)
    ? store.state.prefs.section
    : store.sections()[0];
  const group = students.filter((s) => s.section === section);
  let picks;
  let context;
  // With a class: the same need the next steps use (topNeed).
  const ctx = topNeed(group, d);
  if (ctx) {
    picks = recommend(
      index,
      {
        domain: ctx.domain,
        grade: mostCommonGrade(group),
        mix: ctx.mix,
        newcomers: group.filter((s) => isNewcomer(s, d)).length,
      },
      3,
    );
    context = t("ss.ws.rec.forClass", { section, domain: lab(tax.domains, ctx.domain) });
  } else {
    const starters = index.filter(
      (a) => a.prep === "low" && a.format === "routine" && a.g[0] <= 3 && a.g[1] >= 8,
    );
    picks = recommend(starters, { phase: "guided" }, 3).map((r) => ({
      ...r,
      reasons: [{ key: "ss.why.starter", params: {} }, ...r.reasons],
    }));
    context = t("ss.ws.rec.starter");
  }
  const card = (
    r,
  ) => `<li class="card ss-card"><h3><a class="card-link" href="${BASE}${esc(r.a.slug)}/">${esc(L(r.a.title))}</a></h3>
  <p>${esc(L(r.a.objective))}</p>
  <p class="meta"><span class="chip teal">${esc(r.a.domains.map((x) => lab(tax.domains, x)).join(" · "))}</span> <span class="chip">${esc(`${r.a.minutes[0]}–${r.a.minutes[1]} min`)}</span></p>
  <p class="ss-why"><span class="ss-ws-why-label">${esc(t("ss.ws.nx.why"))}</span></p>
  <ul class="ss-ws-reasons">${r.reasons.map((x) => `<li>${esc(reasonText(x, tax))}</li>`).join("")}</ul></li>`;
  return `<section class="ss-ws-rec" aria-labelledby="ws-rec-h">
  <h2 id="ws-rec-h">${esc(t("ss.ws.rec.title"))}</h2>
  <p class="muted">${esc(context)}</p>
  <ul class="ss-cards">${picks.map(card).join("")}</ul>
  <p><a href="${BASE}library/">${esc(t("ss.ws.rec.all"))}</a></p>
</section>`;
}

/* ---------- first-visit welcome ---------- */

function welcomeHtml() {
  if (store.state.prefs.onboarded || store.demo) return "";
  return `<section class="card ss-ws-welcome" aria-labelledby="ws-wel-h">
  <h2 id="ws-wel-h">${esc(t("ss.ws.wel.title"))}</h2>
  <ol class="ss-ws-wel-steps">
    <li><h3>${esc(t("ss.ws.wel.s1"))}</h3><p>${esc(t("ss.ws.wel.s1.d"))}</p></li>
    <li><h3>${esc(t("ss.ws.wel.s2"))}</h3><p>${esc(t("ss.ws.wel.s2.d"))}</p><p class="note amber">${esc(t("ss.ws.wel.names"))}</p></li>
    <li><h3>${esc(t("ss.ws.wel.s3"))}</h3><p>${esc(t("ss.ws.wel.s3.d"))}</p>
      <div class="btn-row"><a class="btn small" href="${BASE}?demo=1" data-ss-demo-start data-onboard>${esc(t("ss.ws.wel.demo"))}</a><a class="btn small secondary" href="${BASE}class/" data-onboard>${esc(t("ss.ws.wel.start"))}</a></div></li>
  </ol>
  <button type="button" class="btn small ghost" data-welcome-close>${esc(t("ss.ws.wel.close"))}</button>
</section>`;
}

/* ---------- render + events ---------- */

function render() {
  if (!ref) return;
  const d = today();
  answers(d);
  el.innerHTML = `${welcomeHtml()}${stepsHtml(d)}${strategiesHtml(d)}`;
}

const setOnboarded = () =>
  store.update((st) => {
    st.prefs.onboarded = true;
    return st;
  });
const setDismissed = (id, on) =>
  store.update((st) => {
    const list = (st.prefs.dismissed || []).filter((x) => x !== id);
    st.prefs.dismissed = on ? [...list, id] : list;
    return st;
  });
const focusHeading = () => el.querySelector("#ws-next-h")?.focus();

function onClick(e) {
  const b = e.target.closest("button, a[data-onboard]");
  if (!b) return;
  if (b.matches("[data-onboard]")) {
    // Saving re-renders the card, which would detach this link before it navigates: navigate ourselves.
    e.preventDefault();
    setOnboarded();
    location.assign(b.href);
    return;
  }
  if (b.matches("[data-welcome-close]")) {
    setOnboarded();
    focusHeading();
    say(t("ss.ws.wel.closed"));
  } else if (b.dataset.dismiss) {
    const li = b.closest("li");
    const nextId = (li.nextElementSibling || li.previousElementSibling)?.dataset.step;
    setDismissed(b.dataset.dismiss, true);
    say(t("ss.ws.nx.dismissed"));
    const target = nextId && el.querySelector(`[data-step="${CSS.escape(nextId)}"] [data-dismiss]`);
    (target || el.querySelector("#ws-next-h"))?.focus();
  } else if (b.dataset.restore) {
    setDismissed(b.dataset.restore, false);
    say(t("ss.ws.nx.restored"));
    (el.querySelector("[data-restore]") || el.querySelector("#ws-next-h"))?.focus();
  } else if (b.matches("[data-more]")) {
    ui.more = true;
    render();
    el.querySelectorAll(".ss-ws-next > .ss-next > li")[VISIBLE]?.querySelector("a")?.focus();
  } else if (b.matches("[data-less]")) {
    ui.more = false;
    render();
    focusHeading();
  } else if (b.matches("[data-show-dismissed]")) {
    ui.dismissed = !ui.dismissed;
    render();
    el.querySelector("[data-show-dismissed]")?.focus();
  }
}

async function main() {
  el = mount("workspace");
  if (!el) return;
  el.removeAttribute("aria-live");
  say = announcer(el.parentElement);
  try {
    [index, ref] = await Promise.all([loadIndex(), loadReference()]);
  } catch (err) {
    fail(el, err);
    return;
  }
  el.addEventListener("click", onClick);
  render();
  live(render);
}
main();
