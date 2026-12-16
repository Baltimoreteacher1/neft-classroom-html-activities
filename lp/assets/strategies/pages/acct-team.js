// The team part of /strategies/account/: make or join a team, share a week, use a shared one, and for a lead, invite and
// manage. Teammates are never named: the site does not know anyone's name.
import { esc, t, uiLang } from "../ui.js";
import { ws } from "../ws.js";

export const GRADES = ["K", "1", "2", "3", "4", "5", "6", "7", "8"];
const btn = (act, label, data = "", cls = "secondary small") =>
  `<button type="button" class="btn ${cls}" data-act="${act}" data-focus="${esc(`${act}${data}`)}" ${data}>${esc(label)}</button>`;
const day = (ms) =>
  new Date(ms).toLocaleDateString(uiLang() === "es" ? "es" : "en-US", {
    month: "long",
    day: "numeric",
  });
const opt = (value, label) => `<option value="${esc(value)}">${esc(label)}</option>`;

export const weekName = (p) =>
  p.title ||
  t("ss.acct.week.of", {
    date: new Date(`${p.weekOf}T12:00:00`).toLocaleDateString(uiLang() === "es" ? "es" : "en-US", {
      month: "long",
      day: "numeric",
    }),
  });
/** Weeks with something a team may hold. */
export const weeksToShare = () =>
  ws.state.plans.filter((p) => p.items.some((i) => ["activity", "strategy", "pack"].includes(i.kind)));

function sharedPlan(team, item, find) {
  const names = item.scope.items.map((i) => find?.(i.kind, i.ref)?.t || t("ss.acct.team.gone"));
  const data = `data-team="${esc(team.id)}" data-item="${esc(item.id)}"`;
  return `<li class="acct-shared"><p><strong>${esc(t("ss.acct.team.plan", { grade: item.grade, n: names.length }))}</strong>${item.addedByYou ? ` <span class="chip">${esc(t("ss.acct.team.yours"))}</span>` : ""}</p>
<p class="muted">${names.map((n) => `<span lang="en">${esc(n)}</span>`).join(" · ")}</p>
<div class="btn-row">${btn("use", t("ss.acct.team.use"), data)}${item.addedByYou || team.role === "owner" ? btn("unshare", t("ss.acct.team.unshare"), data, "ghost small") : ""}</div></li>`;
}

function lead(team, ui) {
  if (team.role !== "owner") return "";
  const id = `data-team="${esc(team.id)}"`;
  const invite =
    ui.invite?.team === team.id
      ? `<div class="note"><p>${esc(t("ss.acct.team.inviteReady", { date: day(ui.invite.expiresAt) }))}</p><div class="field"><label for="acct-invite">${esc(t("ss.acct.team.inviteLink"))}</label><input id="acct-invite" type="text" readonly value="${esc(ui.invite.url)}"></div>${btn("copy", t("ss.acct.team.copy"))}</div>`
      : "";
  const members = team.members
    .map((m, n) => {
      const who = m.you ? t("ss.acct.team.you") : t("ss.acct.team.member", { n: n + 1 });
      const data = `${id} data-member="${esc(m.id)}"`;
      const role = m.role === "owner" ? t("ss.acct.team.lead") : t("ss.acct.team.teacher");
      return `<li>${esc(t("ss.acct.team.row", { who, role, date: day(m.joinedAt) }))}${m.you ? "" : ` ${m.role === "owner" ? "" : btn("promote", t("ss.acct.team.promote"), data, "ghost small")}${btn("remove", t("ss.acct.team.remove"), data, "ghost small")}`}</li>`;
    })
    .join("");
  const open = team.invites.length
    ? `<p>${esc(t("ss.acct.team.openInvites", { n: team.invites.length }))}</p><ul class="acct-members">${team.invites
        .map(
          (i, n) =>
            `<li>${esc(t("ss.acct.team.openInvite", { n: n + 1, date: day(i.expiresAt) }))} ${btn("uninvite", t("ss.acct.team.uninvite"), `${id} data-invite="${esc(i.id)}"`, "ghost small")}</li>`,
        )
        .join("")}</ul>`
    : "";
  return `<h4>${esc(t("ss.acct.team.invite"))}</h4><p class="muted">${esc(t("ss.acct.team.inviteHelp"))}</p>${btn("invite", t("ss.acct.team.makeInvite"), id)}${invite}${open}
<details data-keep="members-${esc(team.id)}"${ui.open.has(`members-${team.id}`) ? " open" : ""}><summary>${esc(t("ss.acct.team.members", { n: team.members.length }))}</summary><ul class="acct-members">${members}</ul></details>`;
}

function teamCard(team, ui) {
  const id = `data-team="${esc(team.id)}"`;
  const items = (team.library || []).filter((i) => i.kind === "scope");
  const weeks = weeksToShare();
  const share = weeks.length
    ? `<form class="acct-form" data-form="share" ${id}><div class="field"><label for="sw-${esc(team.id)}">${esc(t("ss.acct.team.week"))}</label><select id="sw-${esc(team.id)}" name="plan">${weeks.map((p) => opt(p.id, weekName(p))).join("")}</select></div><div class="field"><label for="sg-${esc(team.id)}">${esc(t("ss.acct.team.grade"))}</label><select id="sg-${esc(team.id)}" name="grade">${GRADES.map((g) => opt(g, g)).join("")}</select></div><button type="submit" class="btn" data-focus="share-${esc(team.id)}">${esc(t("ss.acct.team.share"))}</button></form><p class="muted">${esc(t("ss.acct.team.shareHelp"))}</p>`
    : `<p>${esc(t("ss.acct.team.noWeeks"))} <a href="/strategies/week/">${esc(t("ss.acct.week.go"))}</a></p>`;
  return `<section class="acct-team" aria-labelledby="team-${esc(team.id)}"><h3 id="team-${esc(team.id)}" tabindex="-1">${esc(team.name)}</h3>
<h4>${esc(t("ss.acct.team.shared"))}</h4>${items.length ? `<ul class="acct-list">${items.map((i) => sharedPlan(team, i, ui.titles)).join("")}</ul>` : `<p>${esc(t("ss.acct.team.empty"))}</p>`}
<h4>${esc(t("ss.acct.team.shareTitle"))}</h4>${share}
${lead(team, ui)}
<div class="btn-row">${btn("leave", t("ss.acct.team.leave"), id, "ghost small")}${team.role === "owner" ? btn("close-team", t("ss.acct.team.close"), id, "ghost small") : ""}</div></section>`;
}

export function teams(ui) {
  const list = ui.teams.map((x) => teamCard(x, ui)).join("");
  const join = `<form class="acct-form" data-form="join"><div class="field"><label for="acct-code">${esc(t("ss.acct.team.code"))}</label><input id="acct-code" name="code" type="text" required maxlength="200" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(ui.code)}"></div><button type="submit" class="btn" data-focus="join">${esc(t("ss.acct.team.join"))}</button></form>`;
  const make = `<form class="acct-form" data-form="create"><div class="field"><label for="acct-team">${esc(t("ss.acct.team.name"))}</label><input id="acct-team" name="name" type="text" required maxlength="60" autocomplete="off" aria-describedby="acct-team-hint"><span class="hint" id="acct-team-hint">${esc(t("ss.acct.team.nameHint"))}</span></div><button type="submit" class="btn secondary" data-focus="create">${esc(t("ss.acct.team.create"))}</button></form>`;
  return `<section class="card acct-card" aria-labelledby="acct-team-h"><h2 id="acct-team-h" tabindex="-1">${esc(t("ss.acct.team.title"))}</h2><p>${esc(t("ss.acct.team.body"))}</p>${list}
<details data-keep="more"${!ui.teams.length || ui.code || ui.open.has("more") ? " open" : ""}><summary>${esc(t("ss.acct.team.more"))}</summary>${join}${make}</details></section>`;
}
