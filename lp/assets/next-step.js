// "Your next step" on a cluster page (/practice/grades-6-8/). Without this script the panel recommends the mission and
// links to the skill list. With it, the main action becomes, in order: the next unfinished item on a teacher's playlist,
// then unfinished work on this device, then the recommended mission. Reads only this device's existing keys
// (lp:playlist, lp:pos:<id>, lp:done:<id>, lp:mission:<id>); writes nothing. Contract: docs/language-page/language-missions.md.
import { $, escapeHtml as esc, readJson, store, uiLang } from "./lib.js";

const panel = $("[data-next-step]");
const data = readJson("next-step-data");
const index = readJson("sets-index") || [];
if (panel && data) {
  draw();
  document.addEventListener("lp:lang", draw);
  window.addEventListener("pageshow", draw);
}

/** Started and not finished, by the same rule the playlist uses (pos > 0, no done). A mission also needs a real record. */
export function unfinished(s) {
  if (store.get(`done:${s.id}`)) return false;
  const pos = Number(store.get(`pos:${s.id}`));
  if (!Number.isInteger(pos) || pos <= 0) return false;
  if (s.d !== "mission") return true;
  const rec = store.get(`mission:${s.id}`);
  return Boolean(rec && rec.v === 1 && !rec.doneAt && rec.teammate);
}

function pick() {
  const pl = store.get("playlist");
  if (pl?.code && Array.isArray(pl.items) && pl.items.length) {
    const left = pl.items.filter(
      (x) => x?.id && typeof x.u === "string" && x.u.startsWith("/") && !store.get(`done:${x.id}`),
    );
    if (left.length)
      return { kind: "assigned", item: left[0], left: left.length, total: pl.items.length };
  }
  const open = index.filter(unfinished);
  const item = open.find((s) => s.id === data.mission.id) || open[0];
  if (item) return { kind: "resume", item, pos: Number(store.get(`pos:${item.id}`)) };
  return { kind: "mission" };
}

function draw() {
  const es = uiLang() === "es";
  const L = (o) => (es ? o.es || o.en : o.en);
  const U = (k, v = {}) =>
    L(data.ui[k]).replace(/\{(\w+)\}/g, (_, x) => (x in v ? String(v[x]) : ""));
  const m = data.mission;
  const p = pick();
  const set = (sel, text) => {
    const el = $(sel, panel);
    if (el) el.textContent = text;
  };
  set("[data-ns-title]", U("title"));
  const primary = $("[data-ns-primary]", panel);
  const explore = $("[data-ns-explore]", panel);
  explore.textContent = U("explore");
  let extra = $("[data-ns-alt]", panel);
  if (!extra) {
    extra = document.createElement("a");
    extra.className = "btn ghost";
    extra.dataset.nsAlt = "";
    explore.before(extra);
  }
  extra.hidden = p.kind === "mission" || (p.kind === "resume" && p.item.id === m.id);
  extra.href = m.href;
  extra.textContent = U("orMission", { t: L(m.title) });
  const skill = $("[data-ns-skill]", panel);
  if (p.kind === "assigned") {
    set("[data-ns-kicker]", U("assigned"));
    set("[data-ns-name]", p.item.t);
    set("[data-ns-text]", U("assignedText", { left: p.left, total: p.total }));
    skill.hidden = true;
    primary.href = p.item.u;
    primary.textContent = U("openAssigned", { t: p.item.t });
  } else if (p.kind === "resume") {
    const isMission = p.item.d === "mission";
    set("[data-ns-kicker]", U("resume"));
    set("[data-ns-name]", isMission ? L(m.title) : p.item.t);
    set(
      "[data-ns-text]",
      `${U("resumeText")} ${U(isMission ? "resumeStep" : "resumeQuestion", { n: Math.min(p.pos + 1, p.item.n), total: p.item.n })}`,
    );
    skill.hidden = true;
    primary.href = p.item.u;
    primary.textContent = U("resumeGo", { t: isMission ? L(m.title) : p.item.t });
  } else {
    set("[data-ns-kicker]", U("kicker", { n: m.minutes }));
    set("[data-ns-name]", L(m.title));
    set("[data-ns-text]", L(m.card));
    skill.hidden = false;
    skill.innerHTML = `<strong>${esc(U("skill"))}</strong> ${esc(L(m.skill))}`;
    primary.href = m.href;
    primary.textContent = U("start");
  }
  let note = $("[data-ns-es]", panel);
  if (es && !note) {
    note = document.createElement("p");
    note.className = "next-step-es";
    note.dataset.nsEs = "";
    note.lang = "es";
    panel.append(note);
  }
  if (note) {
    note.hidden = !es;
    note.textContent = U("esDraft");
  }
  panel.dataset.nsKind = p.kind;
}
