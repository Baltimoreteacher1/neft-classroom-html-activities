// Flexible groups: the HTML for one working grouping (group cards with reasons, members, move controls and an optional
// strategy), the students not placed, and the rotation table. groups.js owns the state and the actions.
import { domainLevel, isExited, isNewcomer } from "../engine.js";
import { recommend, tierMix } from "../recommend.js";
import { BASE, esc, L, levelText, sourceBadge, t } from "../ui.js";
import { domName } from "./cls-util.js";

/** The translated reason a group was formed. */
export function reasonText(g) {
  const p = { ...(g.params || {}) };
  if (p.domain) p.domain = domName(p.domain);
  return t(g.reasonKey || "ss.cls.g.manual", p);
}

function moveSelect(sid, alias, where, draft, idx) {
  const opts = draft.groups
    .map(
      (g) =>
        `<option value="${esc(g.id)}"${g.id === where ? " selected" : ""}>${esc(g.name)}</option>`,
    )
    .join("");
  return `<label class="visually-hidden" for="cls-g-mv-${idx}">${esc(t("ss.cls.g.moveFor", { name: alias }))}</label><select id="cls-g-mv-${idx}" class="ss-cls-move" data-change="g-move" data-sid="${esc(sid)}"><option value=""${where ? "" : " selected"}>${esc(t("ss.cls.g.notPlaced"))}</option>${opts}</select>`;
}

function member(s, where, ctx, idx) {
  const lv = domainLevel(s, ctx.draft.domain);
  const nc = isNewcomer(s, ctx.today)
    ? ` <span class="chip amber">${esc(t("ss.cls.flag.newcomer"))}</span>`
    : "";
  const level = lv
    ? `<span class="ss-cls-lv">${esc(domName(ctx.draft.domain))} ${esc(levelText(lv))}</span>${sourceBadge(lv)}`
    : `<span class="muted">${esc(t("ss.tier.unscored"))}</span>`;
  return `<li class="ss-cls-member"><span><strong>${esc(s.alias)}</strong> ${level}${nc}</span><span class="no-print">${moveSelect(s.id, s.alias, where, ctx.draft, idx)}</span></li>`;
}

/** Strategy options for one group: similar-need groups use their tier; other groups use the members' tier mix. */
function strategyPicks(g, members, ctx) {
  if (!ctx.index?.length) return [];
  const mix = g.tier ? { [g.tier]: members.length } : tierMix(members, ctx.draft.domain, ctx.today);
  return recommend(ctx.index, { domain: ctx.draft.domain, mix, grade: ctx.grade }, 4).map(
    (r) => r.a,
  );
}

function groupCard(g, gi, ctx, counter) {
  const members = g.studentIds.map((id) => ctx.byId.get(id)).filter(Boolean);
  const picks = strategyPicks(g, members, ctx);
  const chosen = ctx.index?.find((a) => a.slug === g.strategy);
  if (chosen && !picks.some((a) => a.slug === chosen.slug)) picks.unshift(chosen);
  return `<li class="ss-group ss-cls-group">
<h3 class="ss-cls-print-only" data-gname="${esc(g.id)}">${esc(g.name)}</h3>
<div class="field no-print"><label for="cls-g-name-${gi}">${esc(t("ss.cls.g.groupName"))}</label><input id="cls-g-name-${gi}" type="text" maxlength="40" value="${esc(g.name)}" data-change="g-rename" data-gid="${esc(g.id)}"></div>
<p class="ss-why">${esc(reasonText(g))}</p>
${members.length ? `<ul class="ss-cls-members">${members.map((s) => member(s, g.id, ctx, counter.i++)).join("")}</ul>` : `<p class="muted">${esc(t("ss.cls.g.emptyGroup"))}</p>`}
${
  picks.length
    ? `<div class="field no-print"><label for="cls-g-st-${gi}">${esc(t("ss.cls.g.strategy"))}</label><select id="cls-g-st-${gi}" data-change="g-strategy" data-gid="${esc(g.id)}"><option value="">${esc(t("ss.cls.g.strategyNone"))}</option>${picks.map((a) => `<option value="${esc(a.slug)}"${a.slug === g.strategy ? " selected" : ""}>${esc(L(a.title))}</option>`).join("")}</select></div>`
    : ""
}
${chosen ? `<p>${esc(t("ss.cls.g.strategyIs"))} <a href="${BASE}${esc(chosen.slug)}/">${esc(L(chosen.title))}</a></p>` : ""}
<p class="no-print"><button type="button" class="btn ghost" id="cls-g-del-${gi}" data-act="g-remove" data-gid="${esc(g.id)}">${esc(t("ss.cls.g.removeGroup", { name: g.name }))}</button></p>
</li>`;
}

export function draftView(ctx) {
  const { draft } = ctx;
  const counter = { i: 0 };
  const placed = new Set(draft.groups.flatMap((g) => g.studentIds));
  const loose = ctx.students.filter((s) => !placed.has(s.id) && !isExited(s.profile, ctx.today));
  const unscored = loose.filter((s) => draft.unscored.includes(s.id));
  const other = loose.filter((s) => !draft.unscored.includes(s.id));
  const looseList = (list, hKey, pKey) =>
    list.length
      ? `<div class="card ss-cls-loose"><h3>${esc(t(hKey, { n: list.length }))}</h3><p class="muted">${esc(t(pKey, { domain: domName(draft.domain) }))}</p><ul class="ss-cls-members">${list.map((s) => member(s, "", ctx, counter.i++)).join("")}</ul></div>`
      : "";
  return `<section class="ss-cls-draft" aria-labelledby="cls-g-draft-h">
<h2 id="cls-g-draft-h" tabindex="-1">${esc(draft.task ? t("ss.cls.g.draftFor", { task: draft.task }) : t("ss.cls.g.draft"))}</h2>
<p class="muted">${esc(t("ss.cls.g.draftMeta", { domain: domName(draft.domain), mode: t(`ss.cls.g.mode.${draft.mode}`), n: draft.groups.length }))}</p>
<ol class="ss-cls-groups">${draft.groups.map((g, gi) => groupCard(g, gi, ctx, counter)).join("")}</ol>
<p class="btn-row no-print"><button type="button" class="btn secondary" id="cls-g-add" data-act="g-add">${esc(t("ss.cls.g.addGroup"))}</button></p>
${looseList(unscored, "ss.cls.g.unscored", "ss.cls.g.unscored.d")}${looseList(other, "ss.cls.g.loose", "ss.cls.g.loose.d")}
</section>`;
}

export function rotationView(ctx, rounds) {
  const { draft } = ctx;
  const stationInputs = ctx.stations
    .map(
      (s, i) =>
        `<li class="ss-cls-station"><label for="cls-g-stn-${i}">${esc(t("ss.cls.rot.station", { n: i + 1 }))}</label><span class="btn-row"><input id="cls-g-stn-${i}" type="text" maxlength="40" value="${esc(s)}" data-change="rot-station" data-i="${i}">${ctx.stations.length > 1 ? `<button type="button" class="btn ghost" id="cls-g-stn-del-${i}" data-act="rot-del" data-i="${i}">${esc(t("ss.cls.rot.remove"))}<span class="visually-hidden"> ${esc(s)}</span></button>` : ""}</span></li>`,
    )
    .join("");
  return `<section class="ss-cls-rotation" aria-labelledby="cls-rot-h"><h2 id="cls-rot-h">${esc(t("ss.cls.rot.h"))}</h2>
<p class="muted no-print">${esc(t("ss.cls.rot.p"))}</p>
<div class="no-print"><ol class="ss-cls-stations">${stationInputs}</ol>
<p class="btn-row"><button type="button" class="btn ghost" id="cls-rot-add" data-act="rot-add">${esc(t("ss.cls.rot.add"))}</button></p>
<div class="field ss-cls-min"><label for="cls-rot-min">${esc(t("ss.cls.rot.minutes"))}</label><input id="cls-rot-min" type="number" min="5" max="60" step="5" inputmode="numeric" value="${ctx.minutes}" data-change="rot-min"></div></div>
<div id="cls-rot-table">${rotationTable(ctx, rounds)}</div></section>`;
}

/** The rotation table alone, so renaming a group or a station can refresh it without repainting the inputs. */
export function rotationTable(ctx, rounds) {
  const { draft } = ctx;
  return rounds.length
    ? `<div class="ss-table-wrap" id="cls-rot-wrap" tabindex="0" role="region" aria-labelledby="cls-rot-cap"><table class="ss-data"><caption id="cls-rot-cap">${esc(t("ss.cls.rot.cap", { min: ctx.minutes }))}</caption>
<thead><tr><th scope="col">${esc(t("ss.cls.rot.round"))}</th>${draft.groups.map((g) => `<th scope="col">${esc(g.name)}</th>`).join("")}</tr></thead>
<tbody>${rounds.map((r) => `<tr><th scope="row">${esc(t("ss.cls.rot.roundN", { n: r.round, min: r.minutes }))}</th>${r.slots.map((s) => `<td>${esc(s.station)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
    : `<p class="muted">${esc(t("ss.cls.rot.none"))}</p>`;
}
