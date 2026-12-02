// Act and assign: for one student or one group, recommendations that link to existing site resources, each with the
// score pattern that triggered it and accept / edit / dismiss; one-click assignment of accepted activities to a class
// code (view-act-assign.js); and Today's lesson kit for a group (act-kit.js, printed through the Document Studio).
import { buildKit } from "./act-kit.js";
import { decide, decisionFor, effective } from "./act-decisions.js";
import { suggestForRecord, suggestForGroup } from "./act-recommend.js";
import { ensureTwrBand, getActSources, loadUnitDetail, loadUnits, preloadActSources } from "./act-sources.js";
import { classFindings } from "./planner.js";
import { bandForGrade } from "./practice.js";
import { h } from "./dom.js";
import { recordsOf } from "./records.js";
import { DOMAINS } from "./rules.js";
import { assignPanel } from "./view-act-assign.js";
import { emptyState, sectionHead, studentPicker, subnav } from "./view-common.js";
import { KLUS } from "./instruction-data.js";

const SUBJECTS = ["ELA", "Math", "Science", "Social Studies"];
const btn = (label, onClick, cls = "btn small", attrs = {}) => h("button", { type: "button", class: cls, ...attrs, on: { click: onClick } }, label);
const median = (xs) => {
  const v = xs.filter(Number.isFinite).sort((a, b) => a - b);
  return v.length ? v[Math.floor((v.length - 1) / 2)] : null;
};
const gradeStr = (g) => (g == null ? "6" : String(g));

const ui = (ws) => (ws.sub.act ||= { scope: "student", domain: "Writing", klu: "", subject: "", unitId: "", due: "", confirm: false, message: "", sent: null, edit: null, units: [] });

function load(ws, u, band, grade) {
  preloadActSources(() => ws.rerender());
  if (!u.loaded?.has(band)) {
    (u.loaded ||= new Set()).add(band);
    ensureTwrBand(band).then(() => ws.rerender());
  }
  if (u.subject && u.unitsFor !== `${grade}|${u.subject}`) {
    u.unitsFor = `${grade}|${u.subject}`;
    loadUnits(grade, u.subject).then((list) => {
      u.units = list;
      ws.rerender();
    });
  }
  if (u.unitId && !(u.unitId in getActSources().details)) loadUnitDetail(u.unitId).then(() => ws.rerender());
}

function controls(ws, u, grade) {
  const sel = (id, label, opts, value, on) =>
    h("label", { class: "pi-field", for: id }, h("span", {}, label), h("select", { id, on: { change: (e) => on(e.target.value) } }, opts.map(([v, t]) => h("option", { value: v, selected: v === value }, t))));
  const set = (k) => (v) => {
    u[k] = v;
    if (k === "subject") u.unitId = "";
    ws.rerender();
  };
  return h(
    "div",
    { class: "pi-row pi-controls" },
    u.scope === "group" ? sel("actDomain", "Language domain", DOMAINS.map((d) => [d, d]), u.domain, set("domain")) : null,
    sel("actKlu", "Key Language Use", [["", "Not chosen (default)"], ...KLUS.map((k) => [k, k])], u.klu, set("klu")),
    sel("actSubject", `BCPSS content area (grade ${grade})`, [["", "No unit"], ...SUBJECTS.map((s) => [s, s])], u.subject, set("subject")),
    u.subject
      ? sel("actUnit", "Unit you are teaching", [["", "Choose a unit"], ...u.units.map((x) => [x.id, `Unit ${x.unit_number}: ${x.unit_title}`])], u.unitId, set("unitId"))
      : null,
  );
}

function card(ws, u, base) {
  const dec = decisionFor(ws.state, base.id);
  const rec = effective(base, dec);
  const it = rec.item;
  const save = (patch, msg) => {
    decide(ws.state, base.id, patch);
    ws.save();
    ws.announce(msg);
    ws.rerender();
    document.getElementById(`act-${base.id}`)?.focus();
  };
  const editing = u.edit === base.id;
  const text = h("textarea", { rows: 2, maxlength: "300", id: `act-text-${base.id}` });
  text.value = rec.summary;
  const target = h("select", { id: `act-target-${base.id}` }, [base.item, ...base.alternatives].map((x) => h("option", { value: x.key, selected: x.key === it.key }, x.title)));
  const dismissed = rec.status === "dismissed";
  return h(
    "article",
    { class: `pi-finding pi-fcard${dismissed ? " is-set-aside" : ""}`, id: `act-${base.id}`, tabindex: "-1", "data-rec": base.kind, "data-status": rec.status || "" },
    h("h4", {}, it.title, rec.status ? h("span", { class: "pi-chip is-new" }, rec.status === "accepted" ? "Accepted" : "Dismissed") : null, rec.edited ? h("span", { class: "pi-chip" }, "Edited") : null),
    h("p", {}, rec.summary),
    it.detail.length ? h("ul", { class: "pi-actlist" }, it.detail.slice(0, 4).map((d) => h("li", {}, d))) : null,
    h("p", { class: "fine", "data-why": "" }, h("strong", {}, "Why this was suggested: "), rec.why),
    h("p", {}, h("a", { href: it.href, class: "pi-res", "data-rec-link": it.key }, "Open on the site"), it.assign ? h("span", { class: "fine" }, " · can be assigned to a class") : null),
    editing
      ? h(
          "div",
          { class: "pi-more" },
          h("label", { class: "pi-field", for: text.id }, h("span", {}, "Your wording"), text),
          base.alternatives.length ? h("label", { class: "pi-field", for: target.id }, h("span", {}, "Link to"), target) : null,
          h("div", { class: "pi-row" }, btn("Save edit", () => {
            u.edit = null;
            save({ text: text.value === base.summary ? "" : text.value, targetKey: target.value === base.item.key ? null : target.value }, "Edit saved.");
          }, "btn small", { "data-rec-save": "" }), btn("Cancel", () => {
            u.edit = null;
            ws.rerender();
            document.getElementById(`act-${base.id}`)?.focus();
          }, "btn small ghost")),
        )
      : h(
          "div",
          { class: "pi-row" },
          dismissed
            ? btn("Bring back", () => save({ status: null }, "Recommendation brought back."), "btn small ghost", { "data-rec-restore": "" })
            : [
                rec.status === "accepted"
                  ? btn("Remove from accepted", () => save({ status: null }, "Removed from accepted."), "btn small ghost")
                  : btn("Accept", () => save({ status: "accepted" }, "Accepted."), "btn small", { "data-rec-accept": "", "aria-label": `Accept: ${it.title}` }),
                btn("Edit", () => {
                  u.edit = base.id;
                  ws.rerender();
                  document.getElementById(`act-text-${base.id}`)?.focus();
                }, "btn small ghost", { "data-rec-edit": "", "aria-label": `Edit: ${it.title}` }),
                btn("Dismiss", () => save({ status: "dismissed" }, "Dismissed."), "btn small ghost", { "data-rec-dismiss": "", "aria-label": `Dismiss: ${it.title}` }),
              ],
        ),
  );
}

function list(ws, u, recs) {
  const eff = recs.map((r) => effective(r, decisionFor(ws.state, r.id)));
  const by = (d) => recs.filter((r) => r.domain === d);
  const body = DOMAINS.filter((d) => by(d).length).map((d) => h("section", { "aria-label": `${d} recommendations` }, h("h3", { class: "pi-h" }, d), h("div", { class: "pi-fcards" }, by(d).map((r) => card(ws, u, r)))));
  const accepted = eff.filter((r) => r.status === "accepted").map((r) => r.item);
  return { body: body.length ? body : [h("p", { class: "pi-note" }, "No reported levels yet, so there is nothing to recommend.")], accepted };
}

function kitPanel(ws, kit, groupName) {
  const links = (ls) => ls.map((l) => h("a", { href: l.href, class: "pi-res" }, l.title));
  return h(
    "section",
    { class: "pi-card", "aria-labelledby": "actKitT", "data-lesson-kit": "" },
    h("h3", { id: "actKitT" }, kit.title),
    h("p", {}, h("strong", {}, "Focus: "), kit.focus, ` (${kit.domain}${kit.level != null ? `, around level ${kit.level.toFixed(1)}` : ""})`),
    h("p", {}, kit.objective),
    h("h4", {}, "Say it with these frames"),
    h("ul", {}, kit.frames.map((f) => h("li", {}, f))),
    h("h4", {}, "Sequence"),
    h("ol", {}, [...kit.sequence, { phase: "Exit check", minutes: kit.exitCheck.minutes, what: kit.exitCheck.text, links: kit.exitCheck.links }].map((s) => h("li", {}, h("strong", {}, `${s.phase} (${s.minutes} min): `), s.what, " ", links(s.links)))),
    h("h4", {}, "How to run it"),
    h("ul", {}, kit.moves.map((m) => h("li", {}, m))),
    kit.thin.length ? h("p", { class: "pi-note", role: "note" }, h("strong", {}, "Thin content: "), kit.thin.join(" ")) : null,
    btn("Print or save as Word in the Document studio", async () => {
      const { newState } = await import("./view-documents.js");
      ws.sub.docs = { ...newState(), who: "group", source: "pick", picked: ws.sub.actPicked || [], family: "instructional", template: "inst-lesson-kit", domain: kit.domain };
      ws.go("documents");
    }, "btn small", { "data-kit-open-docs": "" }),
    h("p", { class: "fine" }, `Group: ${groupName}. Frames, prompts and activities are existing authored content; the kit adds no new teaching text.`),
  );
}

/** Groups to choose from: saved flexible-group plans, and "students whose lower domains include X". */
function groupOptions(ws, domain) {
  const opts = [];
  for (const p of Object.values(ws.state.groupPlans || {}))
    for (const [gid, ids] of Object.entries(p.membership || {}))
      opts.push({ key: `${p.id}:${gid}`, label: `Flexible groups: ${p.goal.domain}, ${gid.replace("g", "Group ")} (${ids.length})`, domain: p.goal.domain, ids });
  const cf = classFindings(ws.students).find((c) => c.domain === domain);
  if (cf) opts.push({ key: `lower:${domain}`, label: `Students with ${domain} as a lower domain (${cf.items.length})`, domain, ids: cf.items.map((i) => i.student.id) });
  return opts;
}

function studentScope(ws, u) {
  const st = ws.student();
  const rec = recordsOf(st).at(-1);
  if (!rec) return { grade: null, band: "6-8", content: [studentPicker(ws), h("p", { class: "pi-note" }, "No results on file yet.")] };
  const grade = gradeStr(rec.grade);
  const band = bandForGrade(rec.grade);
  load(ws, u, band, grade);
  const unit = u.unitId ? { id: u.unitId } : null;
  const recs = suggestForRecord(rec, { sources: getActSources(), klu: u.klu || null, unit });
  const { body, accepted } = list(ws, u, recs);
  return { grade, band, content: [studentPicker(ws), controls(ws, u, grade), ...body, assignPanel(ws, u, accepted)] };
}

function groupScope(ws, u) {
  const opts = groupOptions(ws, u.domain);
  const chosen = opts.find((o) => o.key === u.groupKey) || opts[0];
  const pickEl = h("label", { class: "pi-field", for: "actGroup" }, h("span", {}, "Group"), h("select", { id: "actGroup", on: { change: (e) => ((u.groupKey = e.target.value), ws.rerender()) } }, opts.map((o) => h("option", { value: o.key, selected: o.key === chosen?.key }, o.label))));
  if (!chosen) return [h("p", { class: "pi-note" }, "No group yet. Propose groups in Flexible groups, or choose a domain with results on file."), controls(ws, u, "6")];
  const members = ws.students.filter((s) => chosen.ids.includes(s.id));
  const recs0 = members.map((s) => recordsOf(s).at(-1)).filter(Boolean);
  const domain = chosen.domain;
  const level = median(recs0.map((r) => r.domains[domain]?.level));
  const grade = recs0.find((r) => r.grade != null)?.grade ?? null;
  const band = bandForGrade(grade);
  ws.sub.actPicked = members.map((s) => s.id);
  load(ws, u, band, gradeStr(grade));
  const unit = u.unitId ? { id: u.unitId } : null;
  const gid = chosen.key.replace(/[^a-z0-9]+/gi, "-");
  const recs = suggestForGroup({ groupId: gid, domain, level, grade, klu: u.klu || null, unit, sources: getActSources() });
  const { body, accepted } = list(ws, u, recs);
  const kit = buildKit({ domain, level, grade, klu: u.klu || null, unit, sources: getActSources(), groupName: chosen.label });
  return [h("p", { class: "fine" }, `Group of ${members.length}, ${domain} median ${level != null ? level.toFixed(1) : "not available"}, grade band ${band}.`), pickEl, controls(ws, u, gradeStr(grade)), kitPanel(ws, kit, chosen.label), ...body, assignPanel(ws, u, accepted)];
}

export function renderAct(ws) {
  if (!ws.students.length) return emptyState(ws);
  const u = ui(ws);
  const scope = ws.sub.actScope === "group" ? "group" : "student";
  if (u.scope !== scope) u.confirm = false;
  u.scope = scope;
  const kids = scope === "group" ? groupScope(ws, u) : studentScope(ws, u).content;
  return h(
    "div",
    { class: "pi-stack", "data-view": "act" },
    sectionHead("Act and assign", "Recommendations that link to resources already on the site, with the reason for each. Accept, edit or dismiss each one, then assign the accepted activities to a class."),
    subnav(ws, "actScope", [["student", "One student"], ["group", "A group"]], scope),
    ...kids,
  );
}
