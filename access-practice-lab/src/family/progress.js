// Family progress: what was practiced, kept apart from how it went. Counts come from saved results;
// nothing is graded here, and completion is never presented as mastery.
import { journeyHTML } from "./journey.js";
import { bandRows, loadEsGuide, loadRoad } from "../content.js";
import { allRecords, getStudentName } from "../store.js";
import { loadLedger } from "../lang/ledger.js";
import { loadLab } from "../lab/store.js";
import { familySnapshotHTML, snapshotFacts } from "../lab/progress-ui.js";
import { BASE, DOMAIN_META, ensureStylesheet, html, icon, todayISO } from "../util.js";
import { nextRecognition, recognition, weeklyChallenge } from "./engage.js";
import { playlistHref, sessionOptions } from "./plan.js";
import { familyNextStep } from "./next-step.js";
import { familyGrowthEvidence } from "./growth.js";
import { summarize, summarizeLanguageEvidence } from "./summary.js";
import { SKILLS, crumbs, longDate, skillArt, skillIcon, skillName, subnavHTML } from "./ui.js";

function practicedLines(I, latest) {
  if (!latest) return html`<p>${I.L("prog.empty")}</p>`;
  return html`<p class="fine">${I.L("prog.practiced.today")}</p>
    <ul class="fam-lines">
      ${latest.items.map((item) => {
        const vars = { date: { en: longDate({ spanish: false }, latest.day), es: longDate({ spanish: true }, latest.day) }, domain: { en: item.domain.toLowerCase(), es: spanishDomain(item.domain) } };
        return html`<li>${item.skillEn
          ? I.L("prog.practiced.line", { ...vars, skill: { en: item.skillEn.toLowerCase(), es: (item.skillEs || `“${item.skillEn}”`).replace(/^./, (c) => c.toLowerCase()) } })
          : I.L("prog.practiced.line.general", vars)}</li>`;
      })}
    </ul>`;
}

const SPANISH_DOMAIN = { Listening: "comprensión auditiva", Reading: "lectura", Speaking: "expresión oral", Writing: "escritura" };
const spanishDomain = (d) => SPANISH_DOMAIN[d] || d;

const FAMILY_CHART_COLORS = Object.freeze({
  Listening: "#17324D",
  Speaking: "#1FA6A2",
  Reading: "#B8490F",
  Writing: "#E0A62E",
});

let activeChart = null;
let lastChartConfig = null;

function buildFamilyChartConfig(I, summary) {
  const rows = SKILLS.map((d) => ({
    domain: d,
    label: I.LS(`hub.skill.name.${d}`),
    count: summary.byDomain[d]?.completed || 0,
    color: FAMILY_CHART_COLORS[d] || "#17324D",
  }));
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  const title = I.S("Practice by language skill", "Práctica por destreza del lenguaje");
  const plainSummary = total
    ? I.S(
        `${total} completed practice activities on this device across four skills. Counts show practice time and effort, not a test score.`,
        `${total} actividades de práctica completadas en este dispositivo en las cuatro destrezas. Los números muestran esfuerzo y práctica, no un puntaje de examen.`,
      )
    : I.S(
        "No completed activities yet on this device. Each bar grows as your child finishes a short activity.",
        "Aún no hay actividades completadas en este dispositivo. Cada barra crece cuando su hijo o hija termina una actividad breve.",
      );

  const option = {
    color: rows.map((r) => r.color),
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    grid: { left: 108, right: 32, top: 12, bottom: 24 },
    xAxis: {
      type: "value",
      minInterval: 1,
      axisLabel: { color: "#24323F" },
      splitLine: { lineStyle: { color: "#D5CFC2" } },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: rows.map((r) => r.label),
      axisLabel: { color: "#17324D", fontWeight: 600 },
    },
    series: [
      {
        name: I.S("Completed activities", "Actividades completadas"),
        type: "bar",
        barMaxWidth: 26,
        label: { show: true, position: "right", color: "#17324D", fontWeight: 700 },
        data: rows.map((r) => ({
          value: r.count,
          itemStyle: { color: r.color, borderRadius: [0, 6, 6, 0] },
        })),
      },
    ],
  };

  return {
    title,
    summary: plainSummary,
    option,
    table: {
      columns: [
        I.S("Language skill", "Destreza del lenguaje"),
        I.S("Completed activities", "Actividades completadas"),
      ],
      rows: rows.map((r) => [r.label, String(r.count)]),
    },
    height: 210,
    toggleLabel: I.S("Show data table", "Mostrar tabla de datos"),
    hideLabel: I.S("Hide data table", "Ocultar tabla de datos"),
  };
}

// Printing opens every folded section so the paper copy keeps all the detail, then folds them back.
let reopened = [];
const openForPrint = () => {
  reopened = [...document.querySelectorAll("#app details.fam-prog-more:not([open])")];
  for (const d of reopened) d.open = true;
};
const foldAfterPrint = () => {
  for (const d of reopened) d.open = false;
  reopened = [];
};
let printWired = false;

export function mount(root) {
  unmount();
  window.addEventListener("beforeprint", openForPrint);
  window.addEventListener("afterprint", foldAfterPrint);
  printWired = true;
  const host = root?.querySelector?.("[data-family-echarts]");
  if (!host || !lastChartConfig) return;
  // A chart drawn inside a closed <details> has no width, so it is drawn the first time the section opens.
  const fold = host.closest("details:not([open])");
  if (fold) {
    const onOpen = () => {
      if (!fold.open) return;
      fold.removeEventListener("toggle", onOpen);
      drawChart(host, lastChartConfig);
    };
    fold.addEventListener("toggle", onOpen);
    return;
  }
  drawChart(host, lastChartConfig);
}

function drawChart(host, config) {
  if (!config) return;
  import("../platform/oss-engines.js")
    .then(({ mountAccessibleChart }) => {
      if (!host.isConnected) return null;
      return mountAccessibleChart(host, config);
    })
    .then((handle) => {
      if (handle) activeChart = handle;
    })
    .catch(() => {
      /* Accessible skill bars remain visible below if ECharts cannot initialize. */
    });
}

export function unmount() {
  if (printWired) {
    window.removeEventListener("beforeprint", openForPrint);
    window.removeEventListener("afterprint", foldAfterPrint);
    printWired = false;
  }
  if (activeChart) {
    activeChart.dispose();
    activeChart = null;
  }
}

function skillBars(I, summary) {
  const max = Math.max(1, ...SKILLS.map((d) => summary.byDomain[d].completed));
  return html`<ul class="fam-skill-bars">
    ${SKILLS.map((d) => {
      const n = summary.byDomain[d].completed;
      return html`<li class="d-${d.toLowerCase()}"><span class="fam-tile">${skillIcon(d)}</span><div><strong>${skillName(I, d)}</strong>
        <div class="bar" role="img" aria-label="${skillName(I, d)}: ${n}"><i style="width:${Math.round((n / max) * 100)}%"></i></div>
        <span class="fine">${n ? I.L("prog.skills.count", { n }) : I.L("prog.skills.none")}</span></div></li>`;
    })}
  </ul>`;
}


const domainVars = (d) => ({ en: d.toLowerCase(), es: spanishDomain(d) });
const recogLine = (I, r) => (r.domain ? I.L(`recog.${r.kind}`, { domain: domainVars(r.domain) }) : I.L(`recog.${r.kind}`));

export function challengeHTML(I, challenge, band) {
  if (!challenge) return html`<p>${I.L("chal.none")}</p>`;
  const finished = challenge.total > 0 && challenge.done >= challenge.total;
  const href = `${BASE}/play?${new URLSearchParams({ ids: challenge.ids.join(","), t: `Road to ACCESS · Week ${challenge.n}`, grades: band })}`;
  return html`<p class="fam-chal-week"><strong>${I.L("chal.week", { n: challenge.n })} · <span lang="en">${challenge.theme}</span></strong></p>
    ${challenge.prompt ? html`<p class="fam-chal-prompt"><span class="fine">${I.L("chal.prompt")}</span><br />${I.TO(challenge.prompt)}</p>` : ""}
    <p class="fine" aria-live="polite">${finished ? I.L("chal.done") : I.L("chal.progress", { done: challenge.done, total: challenge.total })}</p>
    ${challenge.total ? html`<a class="btn ${finished ? "" : "btn-primary"} no-print" href="${href}">${I.L("chal.try")}${icon("arrow-right")}</a>` : ""}
    <p class="fine">${I.L("chal.note")}</p>`;
}

function recognitionHTML(I, summary) {
  const earned = recognition(summary);
  const next = nextRecognition(summary);
  const what = next ? I.pair(`recog.${next.kind}`, next.domain ? { domain: domainVars(next.domain) } : {}) : null;
  return html`${earned.length
      ? html`<ul class="fam-recog">${earned.map((r) => html`<li><span class="fam-tile">${icon(r.domain ? DOMAIN_META[r.domain].icon : "star")}</span><span>${recogLine(I, r)}</span></li>`)}</ul>`
      : html`<p>${I.L("recog.none")}</p>`}
    ${what ? html`<p class="fine">${I.L("recog.next", { what })}</p>` : ""}
    <p class="fine">${I.L("recog.note")}</p>`;
}

const USE_LABELS = {
  Narrate: { en: "tell a sequence", es: "contar una secuencia" },
  Inform: { en: "share information", es: "compartir información" },
  Explain: { en: "explain an idea", es: "explicar una idea" },
  Argue: { en: "support a position", es: "apoyar una postura" },
};

function languageEvidenceHTML(I, evidence) {
  if (!evidence.length) return html`<p>${I.L("prog.evidence.empty")}</p>`;
  const eventKey = {
    independent: "prog.evidence.independent",
    supported: "prog.evidence.supported",
    revision: "prog.evidence.revision",
    transfer: "prog.evidence.transfer",
  };
  return html`<p class="fine">${I.L("prog.evidence.note")}</p>
    <ul class="fam-lines">${evidence.map((item) => {
      const vars = {
        date: { en: longDate({ spanish: false }, item.day), es: longDate({ spanish: true }, item.day) },
        domain: { en: item.domain.toLowerCase(), es: spanishDomain(item.domain) },
        use: USE_LABELS[item.use] || { en: "use language", es: "usar el lenguaje" },
      };
      return html`<li>${I.L(eventKey[item.event], vars)}</li>`;
    })}</ul>`;
}

function growthEvidenceHTML(I, evidence) {
  if (!evidence.length) return "";
  return html`<section class="panel" aria-labelledby="ppLanguageGrowth">
    <h2 id="ppLanguageGrowth">${I.L("prog.growth.heading")}</h2>
    <p class="fine">${I.L("prog.growth.note")}</p>
    <ul class="fam-lines">${evidence.map((item) => html`<li>${I.L(item.transfer ? "prog.growth.transfer" : "prog.growth.independent", {
      domain: domainVars(item.domain),
      use: USE_LABELS[item.use] || { en: "use language", es: "usar el lenguaje" },
      earlier: { en: longDate({ spanish: false }, item.earlierDay), es: longDate({ spanish: true }, item.earlierDay) },
      later: { en: longDate({ spanish: false }, item.laterDay), es: longDate({ spanish: true }, item.laterDay) },
    })}</li>`)}</ul>
  </section>`;
}

const listEn = (items) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items[0] || "");
const listEs = (items) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} y ${items.at(-1)}` : items[0] || "");
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** The plain-words opening: how much practice this week, and which skills. Counts, never a score. */
function glanceLines(I, summary, evidence) {
  const lines = [];
  if (summary.weeklyCount) {
    lines.push(I.T(
      `This week your child practiced ${plural(summary.weeklyCount, "activity", "activities")} on ${plural(summary.weeklyDays, "day", "days")}.`,
      `Esta semana su hijo o hija practicó ${plural(summary.weeklyCount, "actividad", "actividades")} en ${plural(summary.weeklyDays, "día", "días")}.`,
    ));
  } else if (summary.completed) {
    lines.push(I.T(
      `Nothing new this week yet. So far, your child has finished ${plural(summary.completed, "activity", "activities")} on this device.`,
      `Todavía no hay práctica nueva esta semana. Hasta ahora, su hijo o hija ha terminado ${plural(summary.completed, "actividad", "actividades")} en este dispositivo.`,
    ));
  } else {
    lines.push(I.T("Your child has started practicing on this device.", "Su hijo o hija ya empezó a practicar en este dispositivo."));
  }
  const weekly = summary.weeklyDomains.length > 0;
  const domains = weekly
    ? summary.weeklyDomains
    : SKILLS.filter((d) => summary.byDomain[d].tried || summary.byDomain[d].completed || evidence.some((e) => e.domain === d));
  const ordered = SKILLS.filter((d) => domains.includes(d));
  if (ordered.length) {
    lines.push(I.T(
      `${weekly ? "This week they practiced" : "They have practiced"} ${listEn(ordered)}.`,
      `${weekly ? "Esta semana practicó" : "Ha practicado"} ${listEs(ordered.map(spanishDomain))}.`,
    ));
  }
  return lines;
}

function emptyHTML(I, band) {
  return html`<section class="prog-hero fam-hero d-reading is-tint fam-prog-hero" aria-labelledby="famProgTitle">
      <div class="prog-hero-copy">
        <p class="eyebrow">${icon("passport")} ${I.L("hub.eyebrow")}</p>
        <h1 id="famProgTitle" tabindex="-1">${I.L("prog.title")}</h1>
        <p class="lead">${I.L("prog.empty.lead")}</p>
        <div class="fam-cta"><a class="btn btn-primary btn-big" href="${BASE}/family/practice?grades=${band}">${I.L("prog.empty.start")}${icon("arrow-right")}</a></div>
        <p class="fine">${I.L("prog.empty.how")}</p>
        <p class="fine no-print"><a href="${BASE}/family/save?grades=${band}">${I.L("prog.empty.restore")}</a></p>
      </div>
      <div class="prog-hero-art"><img src="${skillArt("Reading")}" alt="" width="420" height="300" /></div>
    </section>`;
}

export async function render(ctx, I) {
  await ensureStylesheet("lab-progress.css");
  const band = ctx.band;
  const [es, road, ...rowLists] = await Promise.all([loadEsGuide(), loadRoad(), ...ctx.bands.map((b) => bandRows(b))]);
  const bandRowsNow = rowLists[ctx.bands.indexOf(band)] || [];
  const bandRecords = allRecords().filter((r) => r.band === band);
  const summary = summarize(bandRecords, new Map(bandRowsNow.map((r) => [r.id, r])), es);
  const ledgerEntries = loadLedger().entries.filter((entry) => entry.band === band);
  const languageEvidence = summarizeLanguageEvidence(ledgerEntries, band);
  const growthEvidence = familyGrowthEvidence(ledgerEntries, band);
  const nextStep = familyNextStep(bandRowsNow, ledgerEntries, band);
  const challenge = weeklyChallenge(road?.[band], bandRecords, todayISO());
  const justFinished = new URLSearchParams(location.search).get("done") === "1" && summary.latest;
  const alias = getStudentName();
  const revisions = summary.revised + loadLedger().entries.filter((entry) => entry.band === band && entry.kind === "revision").length;
  summary.revised = revisions;
  const options = sessionOptions({ rows: bandRowsNow, band, minutes: 10, tiers: ctx.prefs.tiers });
  const next = summary.nextDomain
    ? { domain: summary.nextDomain, plan: options.oneSkill[summary.nextDomain] }
    : null;
  const improved = [
    revisions ? I.L("prog.improved.revised", { n: revisions }) : "",
    summary.help ? I.L("prog.improved.retry", { n: summary.help }) : "",
  ].filter(Boolean);
  const lab = loadLab();
  const hasPractice = summary.hasWork || ledgerEntries.length > 0 || snapshotFacts(lab, { band }).missions > 0;
  if (!hasPractice) {
    lastChartConfig = null;
    return {
      title: I.LS("prog.title"),
      html: html`${crumbs(I, I.L("prog.title"))}
        ${journeyHTML(I, "review", band, { compact: true })}
        ${emptyHTML(I, band)}
        ${subnavHTML(I, "progress", band)}`,
    };
  }
  lastChartConfig = buildFamilyChartConfig(I, summary);
  return {
    title: I.LS("prog.title"),
    html: html`${crumbs(I, I.L("prog.title"))}
      ${journeyHTML(I, "review", band, { compact: true })}
      <section class="prog-hero fam-hero d-reading is-tint fam-prog-hero" aria-labelledby="famProgTitle">
        <div class="prog-hero-copy">
          <p class="eyebrow">${icon("passport")} ${I.L("hub.eyebrow")}</p>
          <h1 id="famProgTitle" tabindex="-1">${I.L("prog.title")}</h1>
          <p class="lead">${I.L("prog.lead")}</p>
          <p class="fine">${I.L("prog.scope", { band: band.replace("-", "–"), alias: alias || I.LS("prog.scope.learner") })}</p>
        </div>
        <div class="prog-hero-art"><img src="${skillArt("Reading")}" alt="" width="420" height="300" /></div>
      </section>
      ${justFinished ? html`<section class="panel fam-done" role="status" aria-labelledby="ppDone"><h2 id="ppDone">${icon("check")} ${I.L("session.done.heading")}</h2><p>${I.L("session.done.text")}</p></section>` : ""}
      <section class="panel fam-glance" aria-labelledby="ppGlance">
        <h2 id="ppGlance">${I.L("prog.glance.heading")}</h2>
        ${glanceLines(I, summary, languageEvidence).map((line) => html`<p>${line}</p>`)}
        <h3 id="pp5">${I.L("prog.next.heading")}</h3>
        ${nextStep
            ? html`<p>${I.L(`prog.next.reason.${nextStep.reason}`, { use: USE_LABELS[nextStep.use] || { en: "use language", es: "usar el lenguaje" } })}</p>
              <p><strong lang="en">${nextStep.task.title}</strong></p>
              <p class="fine">${I.LS(`hub.skill.name.${nextStep.task.domain}`)} · ${I.L("common.minutes", { n: nextStep.task.minutes })}</p>
              <a class="btn btn-primary no-print" href="${playlistHref([nextStep.task], I.LS("prog.next.start"), band)}">${I.L("prog.next.start")}${icon("arrow-right")}</a>
              ${next ? html`<p class="fine">${I.L("prog.next.balance", { domain: { en: next.domain.toLowerCase(), es: spanishDomain(next.domain) } })}</p>` : ""}`
            : next
            ? html`<p>${I.L(summary.nextKind === "try" ? "prog.next.try" : "prog.next.balance", { domain: { en: next.domain.toLowerCase(), es: spanishDomain(next.domain) } })}</p>
              <p>${I.L("prog.next.line", { domain: { en: next.domain.toLowerCase(), es: spanishDomain(next.domain) } })}</p>
              ${next.plan.length ? html`<a class="btn btn-primary no-print" href="${playlistHref(next.plan, `${next.domain} practice`, band)}">${I.L("prog.next.go")}${icon("arrow-right")}</a>` : ""}`
            : html`<p>${I.L("prog.empty")}</p><a class="btn btn-primary no-print" href="${BASE}/family/practice?grades=${band}">${I.L("prog.next.go")}${icon("arrow-right")}</a>`}
      </section>
      <details class="lp-disclosure fam-prog-more">
        <summary>${I.L("prog.more")}</summary>
        <div class="lp-disclosure-body fam-prog-grid">
        ${familySnapshotHTML(I, lab, { band, idp: "fsLab" })}
        <section class="panel" aria-labelledby="pp1"><h2 id="pp1">${I.L("prog.practiced.heading")}</h2>${practicedLines(I, summary.latest)}</section>
        <section class="panel" aria-labelledby="ppLanguageEvidence"><h2 id="ppLanguageEvidence">${I.L("prog.evidence.heading")}</h2>${languageEvidenceHTML(I, languageEvidence)}</section>
        ${growthEvidenceHTML(I, growthEvidence)}
        <section class="panel" aria-labelledby="pp2"><h2 id="pp2">${I.L("prog.completed.heading")}</h2>
          <ul class="fam-mini-stats">
            <li><strong>${summary.completed}</strong><span>${I.L("prog.counts.completed")}</span></li>
            <li><strong>${summary.independent}</strong><span>${I.L("prog.counts.independent")}</span></li>
            <li><strong>${summary.help}</strong><span>${I.L("prog.counts.help")}</span></li>
            <li><strong>${summary.revised}</strong><span>${I.L("prog.counts.revised")}</span></li>
          </ul>
          <p class="fine">${I.L("prog.days")}: ${summary.dayCount}</p>
          <p class="fine">${I.L("prog.week.summary", { days: summary.weeklyDays, skills: summary.weeklyDomains.length ? summary.weeklyDomains.map((d) => I.LS(`hub.skill.name.${d}`)).join(", ") : I.LS("prog.week.none") })}</p></section>
        <section class="panel" aria-labelledby="pp3"><h2 id="pp3">${I.L("prog.skills.heading")}</h2><p class="fine">${lastChartConfig.summary}</p><div class="fam-echarts-box" data-family-echarts></div>${skillBars(I, summary)}<p class="fine">${I.L("prog.skills.caption")}</p></section>
        <section class="panel" aria-labelledby="pp4"><h2 id="pp4">${I.L("prog.improved.heading")}</h2>
          ${improved.length ? html`<ul class="fam-lines">${improved.map((l) => html`<li>${l}</li>`)}</ul>` : html`<p>${I.L("prog.improved.none")}</p>`}</section>
        <section class="panel" aria-labelledby="pp7"><h2 id="pp7">${I.L("chal.heading")}</h2>${challengeHTML(I, challenge, band)}</section>
        <section class="panel" aria-labelledby="pp8"><h2 id="pp8">${I.L("recog.heading")}</h2>${recognitionHTML(I, summary)}</section>
        <section class="panel fam-measures" aria-labelledby="pp6"><h2 id="pp6">${I.L("prog.measures.heading")}</h2>
          <dl>
            ${["completed", "independent", "help", "revised"].map((m) => html`<div><dt>${I.L(`prog.m.${m}`)}</dt><dd>${I.L(`prog.m.${m}.text`)}</dd></div>`)}
          </dl></section>
        </div>
      </details>
      <section class="fam-keep no-print" aria-labelledby="ppKeep">
        <h2 id="ppKeep">${I.L("prog.keep.heading")}</h2>
        <div class="fam-cta">
          <button type="button" class="btn" data-print>${icon("print")} ${I.L("prog.print")}</button>
          <a class="btn" href="${BASE}/family/save?grades=${band}">${icon("save")} ${I.L("prog.save")}</a>
        </div>
        <p class="fine">${I.L("prog.print.note")}</p>
      </section>
      <p class="fine">${I.L("prog.disclaimer")}</p>
      ${subnavHTML(I, "progress", band)}`,
  };
}
