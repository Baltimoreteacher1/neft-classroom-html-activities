// My Class: bring in Practice Lab estimates with teacher confirmation. The Practice Lab saves progress per DEVICE,
// not per student (keys accessPracticeLab:v1[:g<band>]:<Domain>:<A|B|C>, same shape as access-practice-lab/src/store.js
// allRecords). The teacher chooses which student the practice belongs to and which tier stands for each domain; the
// tier becomes a rough estimate (A 1.5, B 3.5, C 5.5) saved with source "estimate". Never an official result.
import { DOMAINS } from "../engine.js";
import { esc, store, t, today } from "../ui.js";
import { domName } from "./cls-util.js";

const PREFIX = "accessPracticeLab:v1";
const BAND = /^g(K|1|2-3|3-5)$/;
const SKIP = new Set(["test", "prefs", "studentName", "pathway", "ledger", "studio", "missions"]);
export const TIER_ESTIMATE = { A: 1.5, B: 3.5, C: 5.5 };
const st = { student: "", picks: {}, reviewing: false };

const parse = (v) => {
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
};

/** Practice on this device: {band: {domain: {tiers: [A|B|C with saved work], chosen, last}}}. Read only. */
export function practiceOnDevice() {
  const out = {};
  let ls;
  try {
    ls = globalThis.localStorage;
    if (!ls) return out;
  } catch {
    return out;
  }
  const prefs = parse(ls.getItem(`${PREFIX}:prefs`)) || {};
  for (let i = 0; i < ls.length; i++) {
    const key = ls.key(i);
    if (!key?.startsWith(`${PREFIX}:`)) continue;
    const rest = key.slice(PREFIX.length + 1).split(":");
    let band = "6-8";
    const tag = BAND.exec(rest[0]);
    if (tag) {
      band = tag[1];
      rest.shift();
    }
    if (rest.length !== 2 || SKIP.has(rest[0])) continue;
    const [domain, level] = rest;
    if (!DOMAINS.includes(domain) || !TIER_ESTIMATE[level]) continue;
    const r = parse(ls.getItem(key)) || {};
    const results = Object.values(r.results || {}).filter(Boolean);
    const done = (Array.isArray(r.complete) ? r.complete.length : 0) + results.length;
    if (!done) continue;
    const last = results
      .map((x) => String(x.date || "").slice(0, 10))
      .sort()
      .at(-1);
    const b = (out[band] ||= {});
    const d = (b[domain] ||= { tiers: [], chosen: "", last: "" });
    d.tiers = [...new Set([...d.tiers, level])].sort();
    if (last && last > d.last) d.last = last;
    if (band === (prefs.band || "6-8") && TIER_ESTIMATE[prefs.tiers?.[domain]])
      d.chosen = prefs.tiers[domain];
  }
  return out;
}

/** The tier proposed for a domain: the tier chosen in the lab when it has saved work, else the highest worked tier. */
const proposed = (d) => (d.chosen && d.tiers.includes(d.chosen) ? d.chosen : d.tiers.at(-1));

function pickKey(band, domain) {
  return `${band}|${domain}`;
}

export function practiceSection() {
  const data = practiceOnDevice();
  const bands = Object.keys(data);
  const students = store.students(store.state.prefs.section);
  const head = `<section class="card ss-cls-practice" aria-labelledby="cls-pl-h"><h2 id="cls-pl-h">${esc(t("ss.cls.pl.h"))}</h2>
<p>${esc(t("ss.cls.pl.p"))}</p><p class="ss-warn">${esc(t("ss.cls.pl.warn"))}</p>`;
  if (!bands.length)
    return `${head}<p class="empty">${esc(t("ss.cls.pl.none"))} <a href="/access-practice-lab/">${esc(t("ss.cls.pl.open"))}</a></p></section>`;
  if (!students.length)
    return `${head}<p class="empty">${esc(t("ss.cls.pl.noStudents"))}</p></section>`;
  if (!students.some((s) => s.id === st.student)) st.student = "";
  const tables = bands
    .map(
      (
        band,
      ) => `<div class="ss-table-wrap" tabindex="0" role="region" aria-labelledby="cls-pl-cap-${esc(band)}"><table class="ss-data"><caption id="cls-pl-cap-${esc(band)}">${esc(t("ss.cls.pl.band", { band }))}</caption>
<thead><tr><th scope="col">${esc(t("ss.cls.pl.domain"))}</th><th scope="col">${esc(t("ss.cls.pl.worked"))}</th><th scope="col">${esc(t("ss.cls.pl.last"))}</th><th scope="col">${esc(t("ss.cls.pl.use"))}</th></tr></thead>
<tbody>${DOMAINS.filter((d) => data[band][d])
        .map((d) => {
          const info = data[band][d];
          const k = pickKey(band, d);
          if (!(k in st.picks)) st.picks[k] = bands.length === 1 ? proposed(info) : "";
          const id = `cls-pl-${band}-${d}`.replace(/[^a-zA-Z0-9-]/g, "");
          return `<tr><th scope="row">${esc(domName(d))}</th><td>${esc(info.tiers.map((x) => t(`ss.cls.pl.tier.${x}`)).join(", "))}${info.chosen ? ` <span class="muted">(${esc(t("ss.cls.pl.chosen", { tier: t(`ss.cls.pl.tier.${info.chosen}`) }))})</span>` : ""}</td><td>${esc(info.last || "—")}</td>
<td><label class="visually-hidden" for="${id}">${esc(t("ss.cls.pl.useFor", { domain: domName(d), band }))}</label><select id="${id}" data-change="pl-pick" data-k="${esc(k)}"><option value="">${esc(t("ss.cls.pl.skip"))}</option>${info.tiers.map((x) => `<option value="${x}"${st.picks[k] === x ? " selected" : ""}>${esc(t("ss.cls.pl.tierOpt", { tier: t(`ss.cls.pl.tier.${x}`), v: TIER_ESTIMATE[x].toFixed(1) }))}</option>`).join("")}</select></td></tr>`;
        })
        .join("")}</tbody></table></div>`,
    )
    .join("");
  const chosen = chosenEstimates();
  const student = students.find((s) => s.id === st.student);
  const review =
    st.reviewing && student && Object.keys(chosen).length
      ? `<div class="note amber" id="cls-pl-review" tabindex="-1" role="group" aria-labelledby="cls-pl-q"><p id="cls-pl-q"><strong>${esc(t("ss.cls.pl.q", { name: student.alias }))}</strong></p>
<ul>${DOMAINS.filter((d) => chosen[d] != null)
          .map(
            (d) =>
              `<li>${esc(domName(d))}: ${esc(chosen[d].toFixed(1))} <span class="ss-src ss-src-estimate">${esc(t("ss.cls.pl.label"))}</span></li>`,
          )
          .join("")}</ul>
<p>${esc(t("ss.cls.pl.q.d"))}${student.profile.estimates ? ` ${esc(t("ss.cls.pl.replace"))}` : ""}</p>
<p class="btn-row"><button type="button" class="btn" id="cls-pl-yes" data-act="pl-yes">${esc(t("ss.cls.pl.yes"))}</button><button type="button" class="btn secondary" id="cls-pl-no" data-act="pl-no">${esc(t("ss.cls.pl.no"))}</button></p></div>`
      : "";
  return `${head}${tables}
<div class="field"><label for="cls-pl-student">${esc(t("ss.cls.pl.who"))}</label><select id="cls-pl-student" data-change="pl-student"><option value="">${esc(t("ss.cls.pl.whoNone"))}</option>${students.map((s) => `<option value="${esc(s.id)}"${s.id === st.student ? " selected" : ""}>${esc(s.alias)}</option>`).join("")}</select></div>
${review || `<p class="btn-row"><button type="button" class="btn secondary" id="cls-pl-review-btn" data-act="pl-review">${esc(t("ss.cls.pl.review"))}</button></p>`}
<p class="ss-err" id="cls-pl-msg">${st.msg ? esc(t(st.msg)) : ""}</p>
</section>`;
}

/** {domain: estimate} from the teacher's choices. With several bands, a later band's pick for the same domain wins. */
function chosenEstimates() {
  const out = {};
  for (const [k, tier] of Object.entries(st.picks)) {
    if (!tier) continue;
    const domain = k.split("|")[1];
    out[domain] = TIER_ESTIMATE[tier];
  }
  return out;
}

export const practiceActions = {
  "pl-pick"(sel, ctx) {
    st.picks[sel.dataset.k] = sel.value;
    st.reviewing = false;
    ctx.render();
  },
  "pl-student"(sel, ctx) {
    st.student = sel.value;
    st.reviewing = false;
    st.msg = "";
    ctx.render();
  },
  "pl-review"(_b, ctx) {
    st.msg = !st.student
      ? "ss.cls.pl.needStudent"
      : !Object.keys(chosenEstimates()).length
        ? "ss.cls.pl.needTier"
        : "";
    st.reviewing = !st.msg;
    ctx.render(st.reviewing ? "cls-pl-yes" : "cls-pl-review-btn");
    if (st.msg) ctx.say(t(st.msg));
  },
  "pl-no"(_b, ctx) {
    st.reviewing = false;
    ctx.render("cls-pl-review-btn");
  },
  "pl-yes"(_b, ctx) {
    const s = store.students().find((x) => x.id === st.student);
    const est = chosenEstimates();
    if (!s || !Object.keys(est).length) return;
    st.reviewing = false;
    store.setEstimates(s.id, est, today());
    ctx.say(t("ss.cls.pl.done", { name: s.alias }));
    ctx.render("cls-pl-review-btn");
  },
};
