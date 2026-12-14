// Teacher Hub: WIDA Practice Tests command panel (teacher-only surface).
// Three jobs: open any cluster/domain (with its writing format), build one launch link for a class
// (mode, tier, RA, ES), and read the summaries students export — a local class rollup with the
// 3-criterion WIDA scoring workbench. Nothing here uploads data: the rollup lives in this tab, and
// teacher ratings stay in this browser's localStorage.
import { BASE, copyText, esc, html, icon, raw, toHtml } from "/access-practice-lab/src/util.js";
import { launchHref } from "/access-practice-lab/src/wida/launch.js";
import { readSummary } from "/access-practice-lab/src/wida/summary.js";
import { MAX_BYTES, qrSvg } from "/shared/qr/qr-code.mjs";

const CLUSTERS = [
  { id: "K", label: "Kindergarten", note: "One-on-one kit. An adult reads the screen." },
  { id: "1", label: "Grade 1", note: "Full four-domain practice." },
  { id: "2-3", label: "Grades 2–3", note: "Full four-domain practice." },
  { id: "4-5", label: "Grades 4–5", note: "Full four-domain practice." },
  { id: "6-8", label: "Grades 6–8", note: "Full four-domain practice with picture sequence." },
];
const DOMAINS = [
  ["listening", "Listening", 40],
  ["reading", "Reading", 45],
  ["speaking", "Speaking", 35],
  ["writing", "Writing", 60],
];
const CRITERIA = [
  ["lc", "Linguistic Complexity"],
  ["lfc", "Language Forms & Conventions"],
  ["vu", "Vocabulary Usage"],
];
const WRITING_MODE = { paper: "Paper booklet", keyboard: "Keyboard", sequence: "Picture sequence" };
const RATINGS_KEY = "accessPracticeLab:v1:wida:teacher-ratings";

const state = {
  forms: {},
  builder: { cluster: "4-5", target: "listening", mode: "test", tier: "", ra: false, es: false },
  imported: [],
  ratings: readRatings(),
  status: "",
};
let host = null;

function readRatings() {
  try {
    return JSON.parse(localStorage.getItem(RATINGS_KEY) || "{}") || {};
  } catch {
    return {};
  }
}
function writeRatings() {
  try {
    localStorage.setItem(RATINGS_KEY, JSON.stringify(state.ratings));
  } catch {}
}

const levelText = (n) => (n == null ? "—" : Number(n).toFixed(1));
const mean = (list) => {
  const nums = list.filter((n) => typeof n === "number" && Number.isFinite(n));
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
};
const ratingMean = (r) =>
  r ? mean(CRITERIA.map(([k]) => Number(r[k])).filter((n) => Number.isFinite(n) && n > 0)) : null;
const codeOf = (s, i) => s.code || `Student ${i + 1}`;

function linkFor(b = state.builder) {
  if (b.target === "hub") return new URL(`${BASE}/wida-tests?cluster=${b.cluster}`, location.origin).href;
  const path = launchHref(b.cluster, b.target, b);
  return path ? new URL(path, location.origin).href : "";
}

function formOf(cluster) {
  return state.forms[cluster] || null;
}

function clusterCards() {
  return html`<ul class="wp-clusters" role="list">
    ${CLUSTERS.map((c) => {
      const form = formOf(c.id);
      const mode = form?.writingMode ? WRITING_MODE[form.writingMode] || form.writingMode : "";
      const hub = `${BASE}/wida-tests?cluster=${c.id}`;
      return html`<li class="wp-cluster">
        <div class="wp-cluster-head">
          <h3>${c.label}</h3>
          <span class="wp-chip">${form?.title || "Practice form"}</span>
        </div>
        <p class="fine">${c.note}${mode ? html` Writing: ${mode}.` : ""}</p>
        ${
          c.id === "K"
            ? html`<div class="wp-row">
                <a class="btn small btn-primary" href="${BASE}/wida-test/K/kinder">Open K practice ${icon("arrow-right")}</a>
                <a class="btn small" href="${BASE}/wida-test/K/report">Report</a>
              </div>`
            : html`<div class="wp-row">
                <a class="btn small btn-primary" href="${hub}">Open the hub ${icon("arrow-right")}</a>
                <a class="btn small" href="${BASE}/wida-test/${c.id}/report">Report</a>
                ${
                  form?.writingMode === "paper"
                    ? html`<a class="btn small" href="${BASE}/wida-test/${c.id}/booklet">Writing booklet</a>`
                    : ""
                }
                <a class="btn small" href="/access-teacher/wida-proctor/?cluster=${c.id}">Proctor pack ${icon("external")}</a>
              </div>
              <ul class="wp-domains" role="list">
                ${DOMAINS.map(
                  ([d, label, minutes]) => html`<li>
                    <a href="${BASE}/wida-test/${c.id}/${d}"
                      ><strong>${label}</strong><span>${minutes} min</span></a
                    >
                  </li>`,
                )}
              </ul>`
        }
      </li>`;
    })}
  </ul>`;
}

function builderHTML() {
  const b = state.builder;
  const url = linkFor();
  const fitsQr = url && new TextEncoder().encode(url).length <= MAX_BYTES;
  return html`<div class="wp-builder">
    <div class="wp-builder-grid">
      <label class="field"><span>Grade cluster</span>
        <select data-wp-builder="cluster">
          ${CLUSTERS.map((c) => html`<option value="${c.id}" ${raw(b.cluster === c.id ? "selected" : "")}>${c.label}</option>`)}
        </select>
      </label>
      <label class="field"><span>Start at</span>
        <select data-wp-builder="target">
          ${(b.cluster === "K" ? [["kinder", "Kindergarten practice"], ["report", "Report"]] : [["hub", "Test menu (student picks)"], ...DOMAINS.map(([d, label]) => [d, label]), ["report", "Report"], ["booklet", "Writing booklet"]]).map(
            ([v, label]) => html`<option value="${v}" ${raw(b.target === v ? "selected" : "")}>${label}</option>`,
          )}
        </select>
      </label>
      <label class="field"><span>Mode</span>
        <select data-wp-builder="mode">
          ${[["test", "Real Test"], ["coach", "Coach Mode"], ["quick", "Quick Check (10 min)"]].map(
            ([v, label]) => html`<option value="${v}" ${raw(b.mode === v ? "selected" : "")}>${label}</option>`,
          )}
        </select>
      </label>
      <label class="field"><span>Speaking &amp; Writing tier</span>
        <select data-wp-builder="tier">
          ${[["", "Automatic (from results)"], ["preA", "Pre-A"], ["A", "Tier A"], ["BC", "Tier B/C"]].map(
            ([v, label]) => html`<option value="${v}" ${raw(b.tier === v ? "selected" : "")}>${label}</option>`,
          )}
        </select>
      </label>
    </div>
    <fieldset class="wp-flags">
      <legend>Accommodations</legend>
      <label><input type="checkbox" data-wp-builder="ra" ${raw(b.ra ? "checked" : "")} /> RA · Repeat Item Audio (one repeat)</label>
      <label><input type="checkbox" data-wp-builder="es" ${raw(b.es ? "checked" : "")} /> ES · Extended Speaking response time (50% more)</label>
    </fieldset>
    <p class="wp-hint">The link sets the session for the student. No answer, score or name is in the link.</p>
    <div class="wp-link-row">
      <label class="visually-hidden" for="wpLaunchLink">Launch link</label>
      <input id="wpLaunchLink" class="wp-link" type="text" readonly value="${url}" />
      <button type="button" class="btn small btn-primary" data-wp-copy>${icon("copy")} Copy link</button>
      <button type="button" class="btn small" data-wp-open>${icon("external")} Open</button>
    </div>
    ${
      fitsQr
        ? html`<div class="wp-qr">${raw(qrSvg(url, { px: 132, label: "Practice link" }))}<p class="fine">Scan to open on a tablet.</p></div>`
        : html`<p class="fine">This link is too long for a QR code. Use Copy link.</p>`
    }
  </div>`;
}

function summaryRows(s) {
  return DOMAINS.map(([d]) => {
    const row = s.domains?.[d] || {};
    return html`<tr>
      <th scope="row">${d[0].toUpperCase() + d.slice(1)}</th>
      <td>${levelText(row.level)}</td>
      <td>${row.items ? `${row.items.right} / ${row.items.total}` : "—"}</td>
      <td>${row.done ? "Done" : "In progress"}</td>
    </tr>`;
  });
}

function studentCard(s, i) {
  const code = codeOf(s, i);
  const rated = state.ratings[code] || {};
  return html`<article class="wp-student" data-wp-student="${code}">
    <header class="wp-student-head">
      <div>
        <h3>${code}</h3>
        <p class="fine">${s.title || `Cluster ${s.cluster}`} · Tier ${s.tier || "—"} · ${s.exportedAt ? new Date(s.exportedAt).toLocaleDateString() : "no date"}</p>
      </div>
      <span class="wp-chip">Cluster ${s.cluster}</span>
    </header>
    <table class="wp-table">
      <thead><tr><th scope="col">Domain</th><th scope="col">Practice level</th><th scope="col">Items</th><th scope="col">Status</th></tr></thead>
      <tbody>${summaryRows(s)}</tbody>
    </table>
    ${
      s.keyUses?.length
        ? html`<p class="fine">Key Language Use: ${s.keyUses.map((k) => `${k.keyUse} ${k.right}/${k.total}`).join(" · ")}</p>`
        : ""
    }
    <details class="wp-rate-fold">
      <summary>${icon("writing")} Teacher rating · 3 WIDA criteria (0–6)</summary>
      <p class="wp-hint">Judge the student's own answers, not the practice level. Ratings stay in this browser.</p>
      ${["speaking", "writing"].map((domain) => {
        const r = rated[domain] || {};
        const avg = ratingMean(r);
        return html`<fieldset class="wp-rate-set" data-wp-rate-set="${domain}">
          <legend>${domain === "speaking" ? "Speaking" : "Writing"}${avg ? html` · mean ${avg.toFixed(1)}` : ""}</legend>
          <div class="wp-rate-grid">
            ${CRITERIA.map(
              ([k, label]) => html`<label class="field"><span>${label}</span>
                <select data-wp-rate data-wp-code="${code}" data-wp-domain="${domain}" data-wp-criterion="${k}">
                  <option value="">—</option>
                  ${[0, 1, 2, 3, 4, 5, 6].map(
                    (n) => html`<option value="${n}" ${raw(String(r[k] ?? "") === String(n) ? "selected" : "")}>${n}</option>`,
                  )}
                </select>
              </label>`,
            )}
          </div>
          <label class="field"><span>Feedback note</span>
            <input type="text" maxlength="240" value="${r.note || ""}" data-wp-note data-wp-code="${code}" data-wp-domain="${domain}" placeholder="One next step for this student" />
          </label>
        </fieldset>`;
      })}
    </details>
    ${
      s.writing?.some((w) => w.response)
        ? html`<details class="wp-rate-fold">
            <summary>${icon("reading")} Writing responses</summary>
            ${s.writing
              .filter((w) => w.response)
              .map(
                (w) => html`<div class="wp-writing"><h4>${w.title || w.id} <small>${w.words} words</small></h4><p>${w.response}</p></div>`,
              )}
          </details>`
        : ""
    }
  </article>`;
}

function classMatrix() {
  const rows = DOMAINS.map(([d, label]) => {
    const levels = state.imported.map((s) => s.domains?.[d]?.level).filter((n) => typeof n === "number");
    const avg = mean(levels);
    const atOrAbove = levels.filter((n) => n >= 3).length;
    return html`<tr>
      <th scope="row">${label}</th>
      <td>${levels.length}</td>
      <td>${levelText(avg)}</td>
      <td>${atOrAbove} / ${levels.length || 0}</td>
    </tr>`;
  });
  return html`<table class="wp-table">
    <thead><tr><th scope="col">Domain</th><th scope="col">Students with a level</th><th scope="col">Mean</th><th scope="col">At 3.0 or higher</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function nextSteps() {
  const byCluster = new Map();
  for (const s of state.imported) {
    if (!byCluster.has(s.cluster)) byCluster.set(s.cluster, []);
    byCluster.get(s.cluster).push(s);
  }
  const out = [];
  for (const [cluster, list] of byCluster) {
    let low = null;
    for (const [d, label] of DOMAINS) {
      const levels = list.map((s) => s.domains?.[d]?.level).filter((n) => typeof n === "number");
      if (!levels.length) continue;
      const avg = mean(levels);
      if (!low || avg < low.avg) low = { d, label, avg };
    }
    if (low)
      out.push(html`<li>
        <div><strong>Cluster ${cluster}: ${low.label}</strong><span class="fine">Class mean ${levelText(low.avg)}. Run a coach-mode session, then review the writing together.</span></div>
        <a class="btn small" href="${BASE}/wida-test/${cluster}/${low.d}?mode=coach">Open coach mode</a>
      </li>`);
  }
  return out.length ? html`<ul class="wp-next" role="list">${out}</ul>` : html`<p class="fine">Import a student summary to see a next step.</p>`;
}

function rollupHTML() {
  if (!state.imported.length)
    return html`<p class="wp-hint">No summaries yet. A student exports one from the practice report: <em>Export practice summary (.json)</em>. Drop up to 30 files here.</p>`;
  return html`<div class="wp-rollup">
    <div class="wp-row">
      <button type="button" class="btn small" data-wp-print>${icon("print")} Print class summary</button>
      <button type="button" class="btn small btn-ghost" data-wp-clear>Remove all imported summaries</button>
    </div>
    <h4>Class domain matrix</h4>
    ${classMatrix()}
    <h4>Suggested next step by cluster</h4>
    ${nextSteps()}
    <h4>Students (${state.imported.length})</h4>
    ${state.imported.map(studentCard)}
  </div>`;
}

function printBody() {
  const rows = state.imported
    .map(
      (s, i) => `<tr><th>${esc(codeOf(s, i))}</th><td>${esc(s.cluster)}</td><td>${esc(s.tier || "—")}</td>${DOMAINS.map(
        ([d]) => `<td>${esc(levelText(s.domains?.[d]?.level))}</td>`,
      ).join("")}</tr>`,
    )
    .join("");
  const ratings = state.imported
    .map((s, i) => {
      const code = codeOf(s, i);
      const r = state.ratings[code] || {};
      const line = (domain) => {
        const x = r[domain];
        if (!x) return "—";
        const avg = ratingMean(x);
        return `${avg ? avg.toFixed(1) : "—"} (LC ${x.lc ?? "—"}, LFC ${x.lfc ?? "—"}, VU ${x.vu ?? "—"})${x.note ? ` · ${esc(x.note)}` : ""}`;
      };
      return `<tr><th>${esc(code)}</th><td>${line("speaking")}</td><td>${line("writing")}</td></tr>`;
    })
    .join("");
  return `<h1>WIDA practice — class summary</h1>
    <p>Local practice estimates, not ACCESS scores. No student names are stored in this file.</p>
    <table><thead><tr><th>Code</th><th>Cluster</th><th>Tier</th><th>Listening</th><th>Reading</th><th>Speaking</th><th>Writing</th></tr></thead><tbody>${rows}</tbody></table>
    <h2>Teacher ratings (3 criteria)</h2>
    <table><thead><tr><th>Code</th><th>Speaking</th><th>Writing</th></tr></thead><tbody>${ratings}</tbody></table>`;
}

function printDoc() {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.append(frame);
  const doc = frame.contentDocument;
  if (!doc) return;
  doc.open();
  doc.write(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>WIDA practice class summary</title>` +
      `<style>body{font:14px/1.45 system-ui,sans-serif;color:#24323f;padding:18px}table{width:100%;border-collapse:collapse;margin:8px 0 18px}th,td{border:1px solid #c9d3de;padding:6px;text-align:left;vertical-align:top}h1{font-size:20px}h2{font-size:16px;margin-top:18px}p{color:#3b4a63}</style>` +
      `</head><body>${printBody()}</body></html>`,
  );
  doc.close();
  setTimeout(() => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 60000);
  }, 120);
}

function draw() {
  if (!host) return;
  host.innerHTML = toHtml(html`
    <div class="wp-wrap">
      <p class="wp-hint">
        ${icon("lock")} Teacher only. Practice forms follow the ACCESS design; every item is original to The Language Page.
        They give a practice level, never an ACCESS score.
      </p>
      <h3>1. Open a practice test</h3>
      ${clusterCards()}
      <h3>2. Build one launch link</h3>
      ${builderHTML()}
      <h3>3. Class rollup from student summaries</h3>
      <div class="wp-import">
        <label class="btn small" for="wpFiles">${icon("download")} Import student .json summaries</label>
        <input id="wpFiles" type="file" accept="application/json,.json" multiple hidden />
        <p class="fine" role="status">${state.status}</p>
      </div>
      ${rollupHTML()}
    </div>
  `);
}

function readFileList(fileList) {
  const files = [...(fileList || [])].slice(0, 30);
  Promise.all(
    files.map(async (file) => {
      if (file.size > 2_000_000) return null;
      try {
        return readSummary(await file.text());
      } catch {
        return null;
      }
    }),
  ).then((list) => {
    const seen = new Set(state.imported.map((s) => `${s.code}|${s.exportedAt}`));
    let added = 0;
    let skipped = 0;
    for (const s of list) {
      if (!s) {
        skipped += 1;
        continue;
      }
      const key = `${s.code}|${s.exportedAt}`;
      if (seen.has(key)) continue;
      seen.add(key);
      state.imported.push(s);
      added += 1;
    }
    state.status = `${added} summaries imported${skipped ? `, ${skipped} files skipped` : ""}.`;
    draw();
  });
}

function onClick(e) {
  if (e.target.closest("[data-wp-copy]")) {
    copyText(linkFor()).then(() => {
      state.status = "Launch link copied.";
      draw();
    });
    return;
  }
  if (e.target.closest("[data-wp-open]")) {
    window.open(linkFor(), "_blank", "noopener");
    return;
  }
  if (e.target.closest("[data-wp-print]")) return printDoc();
  if (e.target.closest("[data-wp-clear]")) {
    state.imported = [];
    state.status = "Imported summaries removed from this tab.";
    draw();
  }
}

function onChange(e) {
  const b = e.target.closest("[data-wp-builder]");
  if (b) {
    const key = b.dataset.wpBuilder;
    state.builder[key] = b.type === "checkbox" ? b.checked : b.value;
    if (key === "cluster" && state.builder.cluster === "K" && !["kinder", "report"].includes(state.builder.target))
      state.builder.target = "kinder";
    if (key === "cluster" && state.builder.cluster !== "K" && state.builder.target === "kinder")
      state.builder.target = "hub";
    draw();
    return;
  }
  if (e.target.id === "wpFiles") {
    readFileList(e.target.files);
    return;
  }
  const rate = e.target.closest("[data-wp-rate]");
  if (rate) {
    const { wpCode: code, wpDomain: domain, wpCriterion: criterion } = rate.dataset;
    const rec = (state.ratings[code] ||= {});
    const set = (rec[domain] ||= {});
    set[criterion] = rate.value === "" ? undefined : Number(rate.value);
    if (set[criterion] === undefined) delete set[criterion];
    rec.updatedAt = new Date().toISOString();
    writeRatings();
    // Update the mean in place: a full redraw would close the fold the teacher is working in.
    const legend = rate.closest("[data-wp-rate-set]")?.querySelector("legend");
    if (legend) {
      const avg = ratingMean(set);
      legend.textContent = `${domain === "speaking" ? "Speaking" : "Writing"}${avg ? ` · mean ${avg.toFixed(1)}` : ""}`;
    }
    return;
  }
  const note = e.target.closest("[data-wp-note]");
  if (note) {
    const { wpCode: code, wpDomain: domain } = note.dataset;
    const rec = (state.ratings[code] ||= {});
    const set = (rec[domain] ||= {});
    set.note = note.value.trim().slice(0, 240);
    rec.updatedAt = new Date().toISOString();
    writeRatings();
  }
}

export async function mountWidaPracticePanel(root) {
  if (!root) return;
  host = root;
  const forms = await Promise.all(
    CLUSTERS.map(async (c) => {
      if (c.id === "K") return [c.id, null];
      try {
        const r = await fetch(`${BASE}/content/wida/${c.id}/form.json`, { cache: "no-cache" });
        return [c.id, r.ok ? await r.json() : null];
      } catch {
        return [c.id, null];
      }
    }),
  );
  state.forms = Object.fromEntries(forms);
  root.addEventListener("click", onClick);
  root.addEventListener("change", onChange);
  draw();
}
