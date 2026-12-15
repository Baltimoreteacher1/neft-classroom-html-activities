// Step 3: the language map. Coverage by unit, building with progress and a stop button, and one unit of lesson rows.
import { buildMap, coverage, findLesson } from "../curriculum/build-map.js";
import { DRAFT_KINDS, makeDraft } from "../curriculum/drafts.js";
import { gradeNumber, subjectId, value } from "../curriculum/facts.js";
import { DOMAIN_IDS, editMap, KLUS } from "../curriculum/language.js";
import { searchCatalog } from "../curriculum/match.js";
import { today } from "../ui.js";
import { button, c, curriculum, draw, esc, go, h, heading, rowTitle, S, saveCurriculum, saveState, say, select, subjectName, ws } from "./cur-ui.js";

const rowId = (cid, lid) => `map=${cid}.${lid}`;
const activity = (id) => S.catalog.find((r) => r.id === id);
const shown = (cur) => cur.units.find((u) => u.id === S.unit) || cur.units[0];

function coverageHtml(cur) {
  const rows = coverage(cur, ws.state.drafts);
  return `<div class="ss-table-wrap" tabindex="0" role="region" aria-label="${h("cov.h")}"><table class="ss-table cur-cov"><caption>${h("cov.h")}</caption><thead><tr><th scope="col">${h("cov.build")}</th>${["unit", "lessons", "mapped", "matched", "gaps", "drafted"].map((k) => `<th scope="col">${h(`cov.${k}`)}</th>`).join("")}</tr></thead><tbody>${rows
    .map(
      (u) =>
        `<tr><td><input type="checkbox" class="cur-pick" id="cur-pick-${esc(u.id)}" data-build="${esc(u.id)}" aria-label="${h("cov.pick", { name: u.title || c("unit.untitled") })}"${S.picked.has(u.id) ? " checked" : ""}></td><th scope="row">${esc(u.title || c("unit.untitled"))}</th><td>${u.lessons}</td><td>${u.mapped}</td><td>${u.matched}</td><td>${u.gaps}</td><td>${u.drafted}</td></tr>`,
    )
    .join("")}</tbody></table></div>`;
}

function reasons(l, row) {
  const r = S.rank?.(l, { limit: Number.MAX_SAFE_INTEGER }).find((x) => x.row.id === row.id);
  if (!r) return `<p class="muted">${h("match.manual")}</p>`;
  const yes = [
    c("match.grade"),
    r.why.words.length && c("match.words", { words: r.why.words.join(", ") }),
    r.why.subject && c("match.subject"),
    r.why.domain && c("match.domain"),
    r.why.klu && c("match.klu"),
  ].filter(Boolean);
  return `<p class="cur-why">${h("match.why")} ${esc(yes.join("; "))}.</p>${r.unknown.length ? `<p class="muted">${h("match.unknown")} ${esc(r.unknown.map((k) => c(`match.un.${k}`)).join("; "))}.</p>` : ""}`;
}

const findLink = (cid, l) => {
  const q = new URLSearchParams();
  const grade = gradeNumber(value(l, "grade"));
  if (grade != null) q.set("grade", grade === 0 ? "K" : String(grade));
  q.set("do", l.map.domain);
  const subject = subjectId(value(l, "subject"));
  if (subject) q.set("subject", subject);
  q.set("lesson", `${cid}.${l.id}`); // ids only: the words of the lesson stay on this device
  return `/strategies/find/?${q}`;
};

function activityHtml(cur, l, name) {
  const { match } = l.map;
  const row = match?.id && activity(match.id);
  const replacing = S.replacing === l.id;
  const search = replacing
    ? `<div class="field"><label for="cur-q">${h("match.search")}</label><input type="search" id="cur-q" data-q="${esc(l.id)}" value="${esc(S.query || "")}"></div><ul class="cur-list" id="cur-results">${resultsHtml(l)}</ul>`
    : "";
  const tools = `${button("replace", c(row ? "match.replace" : "match.find"), { id: l.id, name: c(row ? "match.replaceName" : "match.findName", { name }) })}<a class="btn ghost" href="${esc(findLink(cur.id, l))}">${h("match.more")}</a>`;
  if (row)
    return `<p><strong>${esc(rowTitle(row))}</strong>${match.by === "suggested" ? ` <span class="badge">${h("match.suggested")}</span>` : ""}</p>${reasons(l, row)}
<div class="btn-row"><a class="btn" href="${esc(row.u)}">${h("match.open")}</a>${match.by === "suggested" ? button("accept", c("match.accept"), { id: l.id, name: c("match.acceptName", { name: rowTitle(row) }) }) : ""}${S.week ? button("week", c("match.week"), { id: l.id, name: c("match.weekName", { name: rowTitle(row) }) }) : ""}${tools}${button("unmatch", c("remove"), { id: l.id, name: c("removeName", { name: rowTitle(row) }) })}</div>${search}`;
  const drafts = ws.state.drafts.filter((d) => d.curriculumId === cur.id && d.lessonId === l.id);
  const missing = match?.id ? c("match.lost") : gradeNumber(value(l, "grade")) == null ? c("match.noGrade") : c("match.gap");
  return `<p><span class="cur-flag">${h("match.gapLabel")}</span> ${esc(missing)}</p><div class="btn-row">${tools}</div>${search}
<p>${h("draft.start")}</p><div class="btn-row">${DRAFT_KINDS.map((k) => {
    const have = drafts.find((d) => d.kind === k);
    return have
      ? `<a class="btn ghost" href="#draft=${esc(have.id)}">${h("draft.continue", { kind: c(`draft.${k}`) })}</a>`
      : button("draft", c(`draft.${k}`), { id: `${l.id}|${k}` });
  }).join("")}</div>`;
}
function resultsHtml(l) {
  const hits = searchCatalog(S.catalog, S.query || "", { grade: gradeNumber(value(l, "grade")) });
  if (!hits.length) return `<li class="muted">${h(S.query ? "match.noHits" : "match.type")}</li>`;
  return hits
    .map((r) => `<li>${button("choose", c("match.use"), { id: `${l.id}|${r.id}`, name: c("match.useName", { name: rowTitle(r) }) })} <span>${esc(rowTitle(r))}</span></li>`)
    .join("");
}

function editor(l) {
  const id = (f) => `cur-m-${l.id}-${f}`;
  const data = (f) => `data-map="${f}" data-lesson="${esc(l.id)}"`;
  const area = (f, label, v, rows = 2) =>
    `<div class="field"><label for="${id(f)}">${esc(label)}</label><textarea id="${id(f)}" rows="${rows}" maxlength="800" ${data(f)}>${esc(v)}</textarea></div>`;
  return `<div class="cur-fields">${area("lang", c("m.lang"), l.map.lang)}
${select(id("domain"), c("m.domain"), DOMAIN_IDS.map((d) => [d, c(`domain.${d}`)]), l.map.domain, data("domain"))}
${select(id("klu"), c("m.klu"), KLUS.map((k) => [k, c(`klu.${k}`)]), l.map.klu, data("klu"))}
<div class="field"><label for="${id("words")}">${h("m.wordsEdit")}</label><input type="text" id="${id("words")}" maxlength="400" value="${esc(l.map.words.join(", "))}" ${data("words")}></div>
${["pictures", "frames", "independent"].map((k) => area(`supports.${k}`, c(`support.${k}`), l.map.supports[k])).join("")}
${area("evidence", c("m.evidence"), l.map.evidence)}</div>`;
}

function lessonRow(cur, l) {
  const name = value(l, "title") || c("lesson.untitled");
  const open = S.open === l.id;
  const id = rowId(cur.id, l.id);
  const meta = [value(l, "grade") && c("gradeN", { n: value(l, "grade") }), subjectName(value(l, "subject")), value(l, "dates")].filter(Boolean);
  const head = `<h4 id="${esc(id)}" tabindex="-1">${esc(name)}</h4><p class="muted">${esc(meta.join(" · "))}</p>`;
  const build = `<a class="btn" href="/strategies/lesson/#new=map:${esc(cur.id)}.${esc(l.id)}" aria-label="${h("lesson.buildName", { name })}">${h("lesson.build")}</a>`;
  if (!l.map)
    return `<li class="ss-card cur-lesson">${head}<p>${h(l.approved ? "m.notBuilt" : "m.notApproved")}</p><div class="btn-row">${build}</div></li>`;
  const next = findLesson(cur, l.id)?.next;
  const row = (label, html) => `<dt>${esc(label)}</dt><dd>${html}</dd>`;
  return `<li class="ss-card cur-lesson${l.gone ? " cur-gone" : ""}">${head}${l.gone ? `<p class="note amber">${h("lesson.goneNote")}</p>` : ""}
${l.map.stale ? `<p class="note amber">${h("m.stale")} ${button("rebuild", c("m.rebuild"), { id: l.id, name: c("m.rebuildName", { name }) })}</p>` : ""}
<div class="btn-row">${build}<button type="button" class="btn ghost" data-act="edit-map" data-id="${esc(l.id)}" data-focus="edit-map:${esc(l.id)}" aria-expanded="${open}" aria-label="${h(open ? "lesson.closeName" : "m.editName", { name })}">${h(open ? "lesson.close" : "m.edit")}</button></div>
${
  open
    ? editor(l)
    : `<dl class="cur-dl">${row(c("m.target"), esc(value(l, "objective")))}${row(c("m.lang"), `${esc(l.map.lang)} <span class="muted">${h(`m.langFrom.${l.map.langFrom}`)}</span>`)}${row(c("m.words"), `${esc(l.map.words.join(", ") || c("blankValue"))}${l.map.picked ? ` <span class="muted">${h("m.picked")}</span>` : ""}`)}${row(c("m.use"), esc(`${c(`domain.${l.map.domain}`)}, ${c(`klu.${l.map.klu}`)}`))}${row(c("m.supports"), `<details><summary>${h("m.supportsShow")}</summary><ul>${["pictures", "frames", "independent"].map((k) => `<li><strong>${h(`support.${k}`)}:</strong> ${esc(l.map.supports[k])}</li>`).join("")}</ul></details>`)}${row(c("m.evidence"), esc(l.map.evidence))}${row(c("m.next"), next ? esc(value(next, "title")) : h("m.last"))}</dl>`
}
<section class="cur-activity" aria-label="${h("m.activityFor", { name })}"><h5>${h("m.activity")}</h5>${activityHtml(cur, l, name)}</section></li>`;
}

export const map = (id, lessonId = "") => ({
  id,
  lessonId,
  lost: "#cur-h",
  html() {
    const cur = curriculum(id);
    if (S.pickedFor !== id) {
      S.pickedFor = id;
      const first = coverage(cur).find((u) => u.mapped < u.lessons);
      S.picked = new Set(first ? [first.id] : []); // one unit first, so the teacher sees a finished result early
    }
    if (!cur.units.length)
      return `<p><a href="#">${h("back.maps")}</a></p>${heading("map.h", { name: cur.title })}<p>${h("map.empty")}</p><p><a class="btn" href="#review=${esc(id)}">${h("saved.review")}</a></p>`;
    const unit = shown(cur);
    const busy = S.job?.map;
    return `<p><a href="#">${h("back.maps")}</a> · <a href="#review=${esc(id)}">${h("saved.review")}</a></p>${heading("map.h", { name: cur.title })}<p>${h("map.p")}</p>
${S.catalog.length ? "" : `<p class="note amber">${h("map.noCatalog")}</p>`}
${coverageHtml(cur)}
<div class="btn-row cur-build">${busy ? button("stop", c("build.stop"), { cls: "btn secondary" }) : button("build", c("build.go"), { cls: "btn" })}</div>
<div class="cur-progress"${busy ? "" : " hidden"}><label for="cur-bar">${h("build.label")}</label><progress id="cur-bar" max="${S.progress?.total || 1}" value="${S.progress?.done || 0}"></progress></div>
${select("cur-unit", c("map.show"), cur.units.map((u) => [u.id, u.title || c("unit.untitled")]), unit.id, "data-show")}
<h3>${esc(unit.title || c("unit.untitled"))}</h3><ol class="cur-list">${unit.lessons.map((l) => lessonRow(cur, l)).join("")}</ol>`;
  },
});

const here = () => S.view.id;
const edit = (lessonId, fn) =>
  saveCurriculum(here(), (cur) => {
    const hit = findLesson(cur, lessonId);
    if (hit) fn(hit.lesson, cur);
  });
const setMatch = (id, match) => edit(id, (l) => editMap(l, "match", match, S.rank));

async function build(units, again = false, only = "") {
  const id = here();
  const stop = new AbortController();
  stop.map = true;
  S.job = stop;
  S.progress = { done: 0, total: 1 };
  draw('[data-act="stop"]');
  const cur = curriculum(id);
  const out = await buildMap(only ? { ...cur, units: cur.units.map((u) => ({ ...u, lessons: u.lessons.filter((l) => l.id === only) })) } : cur, units, {
    rank: S.rank,
    again,
    ready: (l) => l.approved,
    signal: stop.signal,
    save: (lid, row) => saveCurriculum(id, (x) => void (findLesson(x, lid).lesson.map = row)),
    onProgress: ({ done, total }) => {
      S.progress = { done, total };
      const bar = S.root.querySelector("#cur-bar");
      if (bar) Object.assign(bar, { max: total || 1, value: done });
    },
  });
  if (S.job === stop) S.job = null;
  S.progress = null;
  const text = [
    c(out.stopped ? "build.stopped" : "build.done", { n: out.done }),
    out.skipped && c("build.skipped", { n: out.skipped }),
    out.waiting && c("build.waiting", { n: out.waiting }),
    out.failed.length && c("build.failed", { n: out.failed.length }),
  ]
    .filter(Boolean)
    .join(" ");
  say(text);
  S.message = { kind: out.failed.length ? "error" : "info", text };
  if (S.view.id === id && S.view.lessonId !== undefined) {
    if (!only && units.length && !units.includes(S.unit)) S.unit = units[0];
    draw(only ? `[id="${rowId(id, only)}"]` : "#cur-message");
  }
  S.message = null; // shown once: the next view starts clean
}

export const mapActions = {
  build: () => {
    if (!S.picked.size) return say(c("build.choose"));
    S.message = null;
    build([...S.picked]);
  },
  stop: () => S.job?.abort(),
  rebuild: (id) => {
    const l = findLesson(curriculum(here()), id).lesson;
    if (!l.approved) {
      S.message = { kind: "error", text: c("m.approveFirst") };
      return draw("#cur-message");
    }
    build(curriculum(here()).units.map((u) => u.id), true, id);
  },
  "edit-map": (id) => {
    S.open = S.open === id ? "" : id;
    draw(S.open ? `[id="cur-m-${id}-lang"]` : `[data-focus="edit-map:${id}"]`);
  },
  accept: (id) => {
    const { match } = findLesson(curriculum(here()), id).lesson.map;
    setMatch(id, { id: match.id, by: "teacher" });
    say(c("match.accepted"));
    draw(`[id="${rowId(here(), id)}"]`);
  },
  unmatch: (id) => {
    setMatch(id, { id: "", by: "teacher" });
    say(c("removed"));
    draw(`[id="${rowId(here(), id)}"]`);
  },
  replace: (id) => {
    S.replacing = S.replacing === id ? "" : id;
    S.query = "";
    draw(S.replacing ? "#cur-q" : `[data-focus="replace:${id}"]`);
  },
  choose: (both) => {
    const [id, row] = both.split("|");
    setMatch(id, { id: row, by: "teacher" });
    S.replacing = "";
    say(c("match.accepted"));
    draw(`[id="${rowId(here(), id)}"]`);
  },
  week: async (id) => {
    const { lesson } = findLesson(curriculum(here()), id);
    let ok = false;
    try {
      ok = await S.week.addActivityToWeek(ws, lesson.map.match.id, {
        today: today(),
        support: "frames",
        from: { curriculumId: here(), lessonIds: [id] },
      });
    } catch (err) {
      console.error(err);
    }
    say(c(ok === false ? "err.save" : "match.weekDone"));
  },
  draft: (both) => {
    const [lessonId, kind] = both.split("|");
    const cur = curriculum(here());
    const d = makeDraft(kind, { curriculum: cur, lesson: findLesson(cur, lessonId).lesson, now: new Date().toISOString() });
    if (saveState((s) => void s.drafts.push(d))) go(`#draft=${d.id}`);
    else draw("#cur-message");
  },
};
export function mapChange(el) {
  const d = el.dataset;
  if (el.id === "cur-unit") {
    S.unit = el.value;
    draw();
  } else if (d.build) {
    if (el.checked) S.picked.add(d.build);
    else S.picked.delete(d.build);
  } else if (d.map) {
    const v = el.value.trim();
    edit(d.lesson, (l) => {
      if (d.map.startsWith("supports.")) editMap(l, "supports", { ...l.map.supports, [d.map.slice(9)]: v }, S.rank);
      else if (d.map === "words") editMap(l, "words", v.split(/[,;]/).map((x) => x.trim()).filter(Boolean).slice(0, 12), S.rank);
      else editMap(l, d.map, v, S.rank);
    });
    draw();
  }
}
export function mapInput(el) {
  if (!el.dataset.q) return;
  S.query = el.value;
  const hit = findLesson(curriculum(here()), el.dataset.q);
  S.root.querySelector("#cur-results").innerHTML = resultsHtml(hit.lesson);
}
