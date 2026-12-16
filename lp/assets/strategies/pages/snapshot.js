// Class snapshot (/strategies/class/snapshot/): program counts as filter tiles, levels by domain, home languages,
// and strategy suggestions with the reason for each. Charts are inline SVG with a data table; nothing is predicted.
import {
  DOMAINS,
  languageBreakdown,
  levelDistribution,
  snapshot,
  TILE_FILTERS,
} from "../engine.js";
import { printOnly } from "../../lib.js";
import { recommend, tierMix } from "../recommend.js";
import {
  BASE,
  esc,
  fail,
  L,
  live,
  loadIndex,
  mount,
  sectionPicker,
  store,
  t,
  today,
} from "../ui.js";
import { barChart, LEVEL_KEYS, levelLegend, stackedChart } from "./cls-charts.js";
import {
  commonGrade,
  domName,
  flagChips,
  gradeName,
  overallCell,
  paint,
  quietMount,
  statusLine,
} from "./cls-util.js";

const el = mount("snapshot");
const TILES = [
  "active",
  "newcomers",
  "interrupted",
  "approachingLongTerm",
  "longTerm",
  "recentlyExited",
  "refusals",
];
const ui = { tile: "active", withoutTop: false, open: new Set() };
let index = null;
let say = () => {};

function tiles(counts) {
  return `<ul class="ss-kpis" aria-label="${esc(t("ss.cls.sn.tiles"))}">${TILES.map(
    (
      k,
    ) => `<li class="ss-kpi"${ui.tile === k ? ' aria-current="true"' : ""}><button type="button" id="cls-tile-${k}" data-act="tile" data-k="${k}" aria-pressed="${ui.tile === k}">
<span class="ss-kpi-num">${counts[k]}</span><span class="ss-kpi-label"><strong>${esc(t(`ss.cls.sn.${k}`))}</strong></span><span class="ss-cls-def" id="cls-tile-${k}-d">${esc(t(`ss.cls.sn.${k}.d`))}</span></button></li>`,
  ).join("")}</ul>`;
}

function studentList(students, now) {
  const f = TILE_FILTERS[ui.tile];
  const list = students.filter((s) => f(s, now));
  return `<section aria-labelledby="cls-sl-h" class="ss-cls-list"><h2 id="cls-sl-h" tabindex="-1">${esc(t("ss.cls.sn.list", { tile: t(`ss.cls.sn.${ui.tile}`), n: list.length }))}</h2>
${
  list.length
    ? `<div class="ss-table-wrap" tabindex="0" role="region" aria-labelledby="cls-sl-h"><table class="ss-data"><thead><tr><th scope="col">${esc(t("ss.cls.col.nickname"))}</th><th scope="col">${esc(t("ss.cls.col.grade"))}</th><th scope="col">${esc(t("ss.cls.col.overall"))}</th><th scope="col">${esc(t("ss.cls.col.home_language"))}</th><th scope="col">${esc(t("ss.cls.col.flags"))}</th></tr></thead>
<tbody>${list.map((s) => `<tr><th scope="row">${esc(s.alias)}</th><td>${esc(gradeName(s.profile.grade))}</td><td>${overallCell(s)}</td><td>${esc(s.profile.homeLanguage || "—")}</td><td>${flagChips(s, now)}</td></tr>`).join("")}</tbody></table></div>`
    : `<p class="muted">${esc(t("ss.cls.sn.listNone"))}</p>`
}
</section>`;
}

/** A visible "show the data table" toggle and the table itself (hidden until asked for, always printed). */
function tableToggle(id, head, rows) {
  const open = ui.open.has(id);
  return `<p class="no-print"><button type="button" class="btn ghost" id="${id}-btn" data-act="table" data-k="${id}" aria-expanded="${open}" aria-controls="${id}">${esc(t(open ? "ss.cls.ch.hide" : "ss.cls.ch.show"))}</button></p>
<div class="ss-table-wrap ss-cls-chart-table" id="${id}"${open ? "" : " hidden"}><table class="ss-data"><thead><tr>${head.map((h, i) => `<th scope="col"${i ? ' class="ss-cls-num"' : ""}>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td class="ss-cls-num">${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function charts(students, now) {
  const dist = DOMAINS.map((d) => ({
    label: domName(d),
    counts: levelDistribution(students, d, now),
  }));
  const pct = (n, tot) => (tot ? `${n} (${Math.round((n / tot) * 100)}%)` : "0");
  const levelRows = dist.map((r) => {
    const tot = LEVEL_KEYS.reduce((s, k) => s + r.counts[k], 0);
    return [r.label, ...LEVEL_KEYS.map((k) => pct(r.counts[k], tot)), String(tot)];
  });
  const langs = languageBreakdown(students, { withoutTop: ui.withoutTop });
  const allLangs = languageBreakdown(students);
  return `<section class="ss-cls-charts" aria-labelledby="cls-ch-h"><h2 id="cls-ch-h">${esc(t("ss.cls.ch.h"))}</h2>
<div class="ss-cls-figs">
<figure class="card ss-cls-fig"><figcaption><h3>${esc(t("ss.cls.ch.levels"))}</h3><p class="muted">${esc(t("ss.cls.ch.levels.d"))}</p></figcaption>
<div data-chart="levels"></div><div data-legend="levels"></div>
${tableToggle("cls-tbl-levels", [t("ss.cls.ch.domain"), ...LEVEL_KEYS.map((k) => (k === "none" ? t("ss.cls.ch.none") : t("ss.cls.ch.level", { n: k }))), t("ss.cls.ch.total")], levelRows)}
</figure>
<figure class="card ss-cls-fig"><figcaption><h3>${esc(t("ss.cls.ch.lang"))}</h3><p class="muted">${esc(t("ss.cls.ch.lang.d"))}</p></figcaption>
${allLangs.length > 1 ? `<p class="no-print"><button type="button" class="btn secondary" id="cls-lang-top" data-act="lang-top" aria-pressed="${ui.withoutTop}">${esc(t("ss.cls.ch.withoutTop", { lang: allLangs[0][0] }))}</button></p>` : ""}
${
  langs.length
    ? `<div data-chart="lang"></div>${tableToggle(
        "cls-tbl-lang",
        [t("ss.cls.ch.language"), t("ss.cls.ch.students")],
        langs.map(([l, n]) => [l, String(n)]),
      )}`
    : `<p class="muted">${esc(t("ss.cls.ch.langNone"))}</p>`
}
</figure>
</div></section>`;
}

/** Suggestions: each rule fires on a count in this class and states that count as its reason. */
function suggestions(students, counts, now) {
  if (!index)
    return `<section aria-labelledby="cls-sg-h"><h2 id="cls-sg-h">${esc(t("ss.cls.sg.h"))}</h2><p class="muted">${esc(t("ss.loading"))}</p></section>`;
  const grade = commonGrade(students);
  const rules = [];
  if (counts.newcomers)
    rules.push({
      key: "newcomer",
      params: { n: counts.newcomers },
      ctx: {
        focus: "newcomer",
        newcomers: counts.newcomers,
        mix: tierMix(students, "Speaking", now),
      },
    });
  const high = DOMAINS.map((d) => ({ d, mix: tierMix(students, d, now) })).sort(
    (a, b) => b.mix.high - a.mix.high,
  )[0];
  if (high?.mix.high)
    rules.push({
      key: "domain",
      params: { n: high.mix.high, domain: domName(high.d) },
      ctx: { domain: high.d, mix: high.mix },
    });
  const lt = counts.longTerm + counts.approachingLongTerm;
  if (lt)
    rules.push({
      key: "lt",
      params: { n: lt },
      ctx: { domain: "Writing", focus: "extended-writing" },
    });
  if (counts.interrupted)
    rules.push({
      key: "sife",
      params: { n: counts.interrupted },
      ctx: { focus: "foundational-literacy" },
    });
  const top = languageBreakdown(students)[0];
  if (top && top[1] >= 2)
    rules.push({
      key: "lang",
      params: { n: top[1], lang: top[0] },
      ctx: { focus: "multilingual-literacy" },
    });
  const used = new Set();
  const items = rules
    .map((r) => {
      const picks = recommend(index, { ...r.ctx, grade, exclude: used }, 30)
        .filter((x) => !r.ctx.focus || x.a.focus.includes(r.ctx.focus))
        .slice(0, 3);
      for (const p of picks) used.add(p.a.slug);
      if (!picks.length) return "";
      return `<li class="card"><p><strong>${esc(t(`ss.cls.sg.${r.key}`, r.params))}</strong></p><ul>${picks.map((p) => `<li><a href="${BASE}${esc(p.a.slug)}/">${esc(L(p.a.title))}</a> <span class="muted">· ${esc(p.a.domains.map(domName).join(", "))}</span></li>`).join("")}</ul></li>`;
    })
    .filter(Boolean);
  return `<section aria-labelledby="cls-sg-h" class="ss-cls-suggest"><h2 id="cls-sg-h">${esc(t("ss.cls.sg.h"))}</h2>
<p class="muted">${esc(t("ss.cls.sg.p"))}</p>
${items.length ? `<ul class="ss-cls-sg-list">${items.join("")}</ul>` : `<p>${esc(t("ss.cls.sg.none"))} <a href="${BASE}library/">${esc(t("ss.cls.sg.library"))}</a></p>`}
</section>`;
}

function render(focusId) {
  const now = today();
  if (!store.roster().length) {
    paint(
      el,
      `<div class="empty empty--start"><p>${esc(t("ss.cls.sn.empty"))}</p><p class="empty-actions"><a class="btn" href="?demo=1">${esc(t("ss.demo.sample"))}</a> <a class="btn secondary" href="${BASE}class/">${esc(t("ss.cls.sn.empty.add"))}</a></p><p class="empty-note">${esc(t("ss.demo.note"))}</p></div>`,
    );
    return;
  }
  const sections = store.sections();
  const section = sections.includes(store.state.prefs.section)
    ? store.state.prefs.section
    : sections[0];
  const students = store.students(section);
  const counts = snapshot(students, now);
  const body = students.length
    ? `${tiles(counts)}${studentList(students, now)}${charts(students, now)}${suggestions(students, counts, now)}`
    : `<p class="empty">${esc(t("ss.cls.roster.none"))} <a href="${BASE}class/">${esc(t("ss.cls.sn.empty.add"))}</a></p>`;
  paint(
    el,
    `<div class="ss-cls ss-cls-snap" data-cls-print>
<div class="ss-toolbar no-print"><div data-cls-pick></div><button type="button" class="btn secondary" data-act="print">${esc(t("ss.cls.print"))}</button></div>
<p class="ss-cls-print-head">${esc(t("ss.cls.sn.printHead", { section, date: now }))}</p>
${body}</div>`,
    () => {
      sectionPicker(el.querySelector("[data-cls-pick]"));
      const lv = el.querySelector('[data-chart="levels"]');
      if (lv) {
        const dist = DOMAINS.map((d) => ({
          label: domName(d),
          counts: levelDistribution(students, d, now),
        }));
        lv.append(stackedChart(dist, "cls-lv", t("ss.cls.ch.levels"), t("ss.cls.ch.levels.aria"), lv.clientWidth));
        el.querySelector('[data-legend="levels"]').append(levelLegend("cls-lv"));
      }
      const lg = el.querySelector('[data-chart="lang"]');
      if (lg) {
        const langs = languageBreakdown(students, { withoutTop: ui.withoutTop });
        lg.append(
          barChart(
            langs,
            "cls-lang",
            t("ss.cls.ch.lang"),
            langs.map(([l, n]) => `${l}: ${n}`).join("; "),
            lg.clientWidth,
          ),
        );
      }
    },
    focusId,
  );
}

const actions = {
  tile(b) {
    ui.tile = ui.tile === b.dataset.k && b.dataset.k !== "active" ? "active" : b.dataset.k;
    render(`cls-tile-${b.dataset.k}`);
    say(el.querySelector("#cls-sl-h")?.textContent || "");
  },
  table(b) {
    const k = b.dataset.k;
    if (ui.open.has(k)) ui.open.delete(k);
    else ui.open.add(k);
    render(`${k}-btn`);
  },
  "lang-top"() {
    ui.withoutTop = !ui.withoutTop;
    render("cls-lang-top");
  },
  print() {
    printOnly(el.querySelector("[data-cls-print]"));
  },
};

if (el) {
  try {
    quietMount(el);
    say = statusLine(el);
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (b && el.contains(b) && actions[b.dataset.act]) actions[b.dataset.act](b);
    });
    render();
    live(() => render());
    // Charts are drawn at the width they get, so redraw when that width changes (rotation, window resize).
    let lastW = innerWidth;
    let timer;
    addEventListener("resize", () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (Math.abs(innerWidth - lastW) < 40) return;
        lastW = innerWidth;
        render();
      }, 200);
    });
    loadIndex()
      .then((ix) => {
        index = ix;
        render();
      })
      .catch((err) => {
        console.error(err);
        index = [];
        render();
      });
  } catch (err) {
    fail(el, err);
  }
}
