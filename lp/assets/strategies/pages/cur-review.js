// Step 2 (check each lesson against its source, change it, put it in order, approve it) and the comparison with a
// newer file before anything is updated.
import { lessonsOf, move } from "../curriculum/build-map.js";
import { editFact, FIELDS, gradeNumber, REQUIRED, subjectId, unitId, value } from "../curriculum/facts.js";
import { applyUpdate, diffCurriculum } from "../curriculum/reimport.js";
import { button, c, curriculum, draw, esc, go, gradeOptions, h, heading, pointer, S, SUBJECTS, saveCurriculum, saveState, say, select, subjectName } from "./cur-ui.js";
import { newLesson } from "./cur-start.js";

const flagsOf = (l) => FIELDS.flatMap((f) => (l.facts[f]?.flags || []).map((flag) => ({ f, flag })));
const canApprove = (l) => REQUIRED.every((f) => value(l, f));

function factInput(l, f) {
  const x = l.facts[f];
  const id = `cur-${l.id}-${f}`;
  const data = `data-fact="${f}" data-lesson="${esc(l.id)}"`;
  const label = c(`f.${f}`);
  const grade = f === "grade" ? gradeNumber(x.v) : null;
  let input;
  if (f === "grade" && (!x.v || grade != null))
    input = select(id, label, gradeOptions(), grade === 0 ? "K" : (grade ?? ""), data);
  else if (f === "subject" && (!x.v || subjectId(x.v)))
    input = select(id, label, [["", c("choose")], ...SUBJECTS.map((s) => [s, subjectName(s)])], subjectId(x.v), data);
  else if (f === "objective" || f === "language")
    input = `<div class="field"><label for="${id}">${esc(label)}</label><textarea id="${id}" rows="2" maxlength="600" ${data}>${esc(x.v)}</textarea></div>`;
  else
    input = `<div class="field"><label for="${id}">${esc(label)}</label><input type="text" id="${id}" maxlength="600" value="${esc(x.v)}" ${data}></div>`;
  const from =
    x.by === "teacher"
      ? `${h("from.you")}${x.file?.v ? ` ${h("from.file", { text: x.file.v })}` : ""}`
      : x.src
        ? `${h("from.source")} ${esc(pointer(x.src))}`
        : h(f === "standards" ? "from.noStandards" : "from.none");
  const note = x.flags.length
    ? `<div class="field cur-reason"><label for="${id}-note">${esc(c("flag.reason", { flags: x.flags.map((k) => c(`flag.${k}`)).join(", ") }))}</label><input type="text" id="${id}-note" maxlength="200" value="${esc(x.note)}" data-note="${f}" data-lesson="${esc(l.id)}"></div>`
    : "";
  return `<div class="cur-fact">${input}<p class="muted cur-from">${from}</p>${note}</div>`;
}

function lessonRow(l, i, n) {
  const name = value(l, "title") || c("lesson.untitled");
  const flags = flagsOf(l);
  const open = S.open === l.id;
  const ready = canApprove(l);
  return `<li class="ss-card cur-lesson${l.gone ? " cur-gone" : ""}" id="cur-l-${esc(l.id)}">
<div class="cur-lesson-head"><h4>${esc(name)}</h4>${l.gone ? `<span class="badge">${h("lesson.gone")}</span>` : ""}${flags
    .map(({ f, flag }) => `<span class="cur-flag">${h("flag.on", { field: c(`f.${f}`), flag: c(`flag.${flag}`) })}</span>`)
    .join("")}</div>
${open ? `<div class="cur-fields">${FIELDS.map((f) => factInput(l, f)).join("")}</div>` : `<p>${esc(value(l, "objective") || c("lesson.noObjective"))}</p>`}
<label class="check"><input type="checkbox" id="cur-ok-${esc(l.id)}" data-approve="${esc(l.id)}"${l.approved ? " checked" : ""}${ready ? "" : ` disabled aria-describedby="cur-why-${esc(l.id)}"`}><span>${h("approve", { name })}</span></label>${ready ? "" : `<p class="muted" id="cur-why-${esc(l.id)}">${h("approve.need")}</p>`}
<div class="btn-row"><button type="button" class="btn ghost" data-act="open" data-id="${esc(l.id)}" data-focus="open:${esc(l.id)}" aria-expanded="${open}" aria-label="${h(open ? "lesson.closeName" : "lesson.editName", { name })}">${h(open ? "lesson.close" : "lesson.edit")}</button>${button("up", c("up"), { id: l.id, disabled: i === 0, name: c("upName", { name }) })}${button("down", c("down"), { id: l.id, disabled: i === n - 1, name: c("downName", { name }) })}${button("remove-lesson", c("remove"), { id: l.id, name: c("removeName", { name }) })}</div></li>`;
}

export const review = (id) => ({
  id,
  lost: "#cur-h",
  html() {
    const cur = curriculum(id);
    const all = lessonsOf(cur).map((x) => x.lesson).filter((l) => !l.gone);
    const approved = all.filter((l) => l.approved).length;
    return `<p><a href="#">${h("back.maps")}</a></p>${heading("review.h", { name: cur.title })}<p>${h("review.p")}</p>
<div class="cur-fields"><div class="field"><label for="cur-title">${h("map.title")}</label><input type="text" id="cur-title" maxlength="120" value="${esc(cur.title)}"></div></div>
<p><strong>${h("review.count", { n: approved, total: all.length })}</strong> ${approved < all.length && all.length ? button("approve-all", c("approve.all")) : ""}</p>
${cur.units
  .map(
    (u, i) => `<section class="cur-unit" aria-labelledby="cur-u-${esc(u.id)}"><h3 id="cur-u-${esc(u.id)}">${esc(u.title || c("unit.untitled"))}</h3>
<div class="btn-row"><div class="field"><label for="cur-ut-${esc(u.id)}">${h("unit.name")}</label><input type="text" id="cur-ut-${esc(u.id)}" data-unit="${esc(u.id)}" maxlength="160" value="${esc(u.title)}"></div>${button("unit-up", c("up"), { id: u.id, disabled: i === 0, name: c("upName", { name: u.title }) })}${button("unit-down", c("down"), { id: u.id, disabled: i === cur.units.length - 1, name: c("downName", { name: u.title }) })}</div>
<ol class="cur-list">${u.lessons.map((l, k) => lessonRow(l, k, u.lessons.length)).join("")}</ol><p>${button("add-lesson", c("lesson.add"), { id: u.id, name: c("lesson.addName", { name: u.title || c("unit.untitled") }) })}</p></section>`,
  )
  .join("")}
<p>${button("add-unit", c("unit.add"))}</p>
<div class="cur-next"><a class="btn" href="#map=${esc(id)}">${h("review.next")}</a></div>`;
  },
});

const here = () => S.view.id;
const withLesson = (lessonId, fn) =>
  saveCurriculum(here(), (cur) => {
    for (const u of cur.units) {
      const i = u.lessons.findIndex((l) => l.id === lessonId);
      if (i >= 0) return void fn(u.lessons[i], u, i, cur);
    }
  });
const shift = (id, step) => {
  let moved = false;
  withLesson(id, (_, u) => {
    moved = move(u.lessons, id, step);
  });
  say(c(moved ? "moved" : "notMoved"));
  draw();
};
const shiftUnit = (id, step) => {
  saveCurriculum(here(), (cur) => void move(cur.units, id, step));
  draw();
};

export const reviewActions = {
  open: (id) => {
    S.open = S.open === id ? "" : id;
    draw(S.open ? `[id="cur-${id}-title"]` : `[data-focus="open:${id}"]`);
  },
  up: (id) => shift(id, -1),
  down: (id) => shift(id, 1),
  "unit-up": (id) => shiftUnit(id, -1),
  "unit-down": (id) => shiftUnit(id, 1),
  "approve-all": () => {
    let left = 0;
    saveCurriculum(here(), (cur) => {
      // A flagged lesson needs a look of its own, so it is not swept in.
      for (const { lesson } of lessonsOf(cur)) {
        if (lesson.gone || lesson.approved) continue;
        if (canApprove(lesson) && !flagsOf(lesson).length) lesson.approved = true;
        else left++;
      }
    });
    say(c("approve.left", { n: left }));
    draw("#cur-h");
  },
  "remove-lesson": (id) => {
    withLesson(id, (_, u, i, cur) => {
      u.lessons.splice(i, 1);
      if (!u.lessons.length && cur.units.length > 1) cur.units = cur.units.filter((x) => x !== u);
    });
    say(c("removed"));
    draw("#cur-h");
  },
  "add-lesson": (unit) => {
    let id = "";
    saveCurriculum(here(), (cur) => {
      const l = newLesson(cur);
      id = l.id;
      cur.units.find((u) => u.id === unit)?.lessons.push(l);
    });
    S.open = id;
    draw(`[id="cur-${id}-title"]`);
  },
  "add-unit": () => {
    let id = "";
    saveCurriculum(here(), (cur) => {
      const title = c("unit.new", { n: cur.units.length + 1 });
      id = unitId(`${title} ${Date.now()}`);
      cur.units.push({ id, title, lessons: [] });
    });
    draw(`[id="cur-ut-${id}"]`);
  },
};
export function reviewChange(el) {
  const d = el.dataset;
  if (el.id === "cur-title") saveCurriculum(here(), (cur) => void (cur.title = el.value.trim().slice(0, 120)));
  else if (d.unit) saveCurriculum(here(), (cur) => void (cur.units.find((u) => u.id === d.unit).title = el.value.trim()));
  else if (d.approve) withLesson(d.approve, (l) => void (l.approved = el.checked && canApprove(l)));
  else if (d.fact)
    withLesson(d.lesson, (l) => {
      // The map row was built from the old value: say so instead of quietly keeping it.
      if (editFact(l, d.fact, el.value) && l.map) l.map.stale = true;
    });
  else if (d.note) withLesson(d.lesson, (l) => void editFact(l, d.note, value(l, d.note), el.value));
  else return;
  draw();
}

/* ---------- a newer file ---------- */

const statusText = (l) => [c(`diff.${l.status}`), l.moved && c("diff.moved")].filter(Boolean).join(", ");
export const compare = (id) => ({
  id,
  lost: "#cur-h",
  html() {
    const diff = diffCurriculum(curriculum(id), S.flow.incoming);
    S.flow.diff = diff;
    const n = diff.counts;
    const quiet = !n.added && !n.changed && !n.removed && !n.moved;
    return `<p><a href="#">${h("back.maps")}</a></p>${heading("diff.h", { name: curriculum(id).title })}
<p><strong>${h("diff.counts", n)}</strong></p><p>${h(quiet ? "diff.none" : "diff.p")}</p>
<fieldset><legend>${h("diff.pick")}</legend>${diff.units
      .map((u) => {
        const rows = u.lessons.filter((l) => l.status !== "same" || l.moved);
        return `<section class="panel"><label class="check"><input type="checkbox" data-pick="${esc(u.id)}"${u.status === "same" ? "" : " checked"}><span><strong>${esc(u.title || c("unit.untitled"))}</strong> (${h(`diff.unit.${u.status}`)})</span></label>${
          rows.length
            ? `<ul>${rows
                .map(
                  (l) =>
                    `<li>${esc(l.title)}: <strong>${esc(statusText(l))}</strong>${
                      l.fields.length
                        ? `<ul>${l.fields.map((f) => `<li>${h(f.kept ? "diff.kept" : "diff.field", { field: c(`f.${f.field}`), from: f.from || c("blankValue"), to: f.to || c("blankValue") })}</li>`).join("")}</ul>`
                        : ""
                    }</li>`,
                )
                .join("")}</ul>`
            : ""
        }</section>`;
      })
      .join("")}</fieldset>
<p>${h("diff.removedNote")}</p><div class="cur-next btn-row">${button("apply", c("diff.apply"), { cls: "btn" })}<a class="btn ghost" href="#map=${esc(id)}">${h("cancel")}</a></div>`;
  },
});
export const compareActions = {
  apply: () => {
    const picked = [...S.root.querySelectorAll("[data-pick]:checked")].map((x) => x.dataset.pick);
    if (!picked.length) return say(c("diff.choose"));
    const id = S.view.id;
    const ok = saveState((s) => {
      const i = s.curricula.findIndex((x) => x.id === id);
      const next = applyUpdate(s.curricula[i], S.flow.incoming, picked, S.flow.record, new Date().toISOString());
      next.grade ||= S.flow.incoming.grade;
      next.subject ||= S.flow.incoming.subject;
      s.curricula[i] = next;
    });
    if (!ok) return draw("#cur-message");
    S.flow = null;
    S.message = { kind: "info", text: c("diff.done") };
    go(`#review=${id}`);
  },
};
