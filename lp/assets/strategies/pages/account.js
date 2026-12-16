// /strategies/account/: optional, free teacher sign-in. Keeps an outline of a teacher's weeks so they open on another
// computer, and lets a team share weeks. The server decides who may see what; this page only asks it.
import { copyText } from "../../lib.js";
import { planFromScope, planSync, scopeOf } from "../account-sync.js";
import { loadTitles } from "../plan-titles.js";
import { esc, fail, mount, saveFile, t, today, uiLang } from "../ui.js";
import { teachingWeek } from "../week-model.js";
import { ws } from "../ws.js";
import { read, send, signOut } from "./acct-api.js";
import { teams } from "./acct-team.js";
import { keepFocus } from "./pln-common.js";

const el = mount("account");
const status = document.querySelector("[data-acct-status]");
const CODE = /^[A-Za-z0-9_-]{43}$/;
const CODE_KEY = "lp:team-invite"; // this tab only: the invite survives the trip to Google and back
const ui = {
  phase: "loading",
  config: null,
  saved: null,
  reference: "",
  teams: [],
  titles: null,
  notice: null,
  confirm: null,
  invite: null,
  code: "",
  open: new Set(),
  busy: false,
};

const tab = {
  get() {
    try {
      return sessionStorage.getItem(CODE_KEY) || "";
    } catch {
      return "";
    }
  },
  set(v) {
    try {
      v ? sessionStorage.setItem(CODE_KEY, v) : sessionStorage.removeItem(CODE_KEY);
    } catch {}
  },
};
/** The invite code from a link or typed by hand, or "". */
const codeIn = (text) => {
  const code = String(text).trim().split("#join=").at(-1);
  return CODE.test(code) ? code : "";
};

/* ---------- markup ---------- */

const btn = (act, key, cls = "") =>
  `<button type="button" class="btn ${cls}" data-act="${act}" data-focus="${act}">${esc(t(key))}</button>`;
const card = (id, key, body) =>
  `<section class="card acct-card" aria-labelledby="${id}"><h2 id="${id}" tabindex="-1">${esc(t(key))}</h2>${body}</section>`;
const p = (key, params) => `<p>${esc(t(key, params))}</p>`;

const signedOut = () =>
  card(
    "acct-in-h",
    "ss.acct.in.title",
    `${ui.code ? `<p class="note">${esc(t("ss.acct.in.invited"))}</p>` : ""}${p("ss.acct.in.body")}<form data-form="signin"><label class="check"><input type="checkbox" name="adult" required> <span>${esc(t("ss.acct.in.adults"))}</span></label><p><button type="submit" class="btn">${esc(t("ss.acct.in.google"))}</button></p></form><p class="muted"><a href="/about/privacy/#account">${esc(t("ss.acct.privacy"))}</a></p>`,
  );
const dateOf = (iso) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(uiLang() === "es" ? "es" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
/** What the account holds, newest week first, each with a way to take it out. */
function savedWeeks() {
  const rows = ui.saved.plans.toSorted((a, b) => b.plan.weekOf.localeCompare(a.plan.weekOf));
  if (!rows.length) return "";
  return `<details data-keep="saved"${ui.open.has("saved") ? " open" : ""}><summary>${esc(t("ss.acct.sync.list"))}</summary><p class="muted">${esc(t("ss.acct.sync.listHelp"))}</p><ul class="acct-members">${rows
    .map(
      (r) =>
        `<li>${esc(t("ss.acct.sync.row", { date: dateOf(r.plan.weekOf), n: r.plan.items.length }))} <button type="button" class="btn ghost small" data-act="forget" data-focus="forget-${esc(r.plan.id)}" data-plan="${esc(r.plan.id)}">${esc(t("ss.acct.sync.forget"))}<span class="visually-hidden">: ${esc(dateOf(r.plan.weekOf))}</span></button></li>`,
    )
    .join("")}</ul></details>`;
}
function weeks() {
  const n = ws.state.plans.length;
  return card(
    "acct-sync-h",
    "ss.acct.sync.title",
    `${p("ss.acct.sync.what")}${p("ss.acct.sync.count", { saved: ui.saved.plans.length, here: n })}<div class="btn-row">${btn("sync", "ss.acct.sync.go")}<a class="btn secondary" href="/strategies/week/">${esc(t("ss.acct.week.open"))}</a></div><p class="muted">${esc(t("ss.acct.sync.rule"))}</p>${savedWeeks()}`,
  );
}
const account = () =>
  card(
    "acct-me-h",
    "ss.acct.me.title",
    `${p("ss.acct.me.shared")}<div class="btn-row">${btn("signout", "ss.acct.me.out", "secondary")}${btn("export", "ss.acct.me.export", "secondary")}${btn("erase", "ss.acct.me.delete", "ghost")}</div><p class="muted"><a href="/about/privacy/#account">${esc(t("ss.acct.privacy"))}</a></p>`,
  );
const question = () =>
  `<div class="note amber" role="group" aria-labelledby="acct-sure"><p id="acct-sure">${esc(t(ui.confirm.ask))}</p><div class="btn-row">${btn("confirm-yes", ui.confirm.yes)}${btn("confirm-no", "ss.acct.no", "secondary")}</div></div>`;

function html() {
  if (ui.phase === "off") return `<p class="note">${esc(t("ss.acct.off"))}</p>`;
  if (ui.phase === "error")
    return `<div class="note amber">${p("ss.acct.unavailable")}<p>${btn("retry", "ss.acct.retry", "secondary small")}</p></div>`;
  if (ui.phase === "adults") return `<div class="note amber">${p("ss.acct.adults")}</div>`;
  if (ui.phase === "out") return signedOut();
  if (ui.phase !== "in") return "";
  return [ui.config.sync && weeks(), ui.config.org && teams(ui), account()].filter(Boolean).join("");
}
/** `focus` names the control to land on when the one just used is gone. */
function render(focus) {
  keepFocus(() => {
    const note = ui.notice
      ? `<p class="note${ui.notice.bad ? " amber" : ""}">${esc(t(ui.notice.key, ui.notice.params))}</p>`
      : "";
    el.innerHTML = `${note}${ui.confirm ? question() : ""}${html()}`;
  });
  if (focus) el.querySelector(focus)?.focus();
}

/* ---------- reading ---------- */

async function loadTeams(orgs) {
  const all = await Promise.all(orgs.map((o) => read(`org/detail?id=${encodeURIComponent(o.id)}`)));
  ui.teams = all.filter((x) => x.ok);
  // A link on show goes when its invitation is used, canceled or closed.
  const team = ui.teams.find((x) => x.id === ui.invite?.team);
  if (!team?.invites?.some((i) => i.id === ui.invite.id)) ui.invite = null;
  if (ui.teams.some((x) => x.library?.length)) ui.titles ||= await loadTitles();
}
async function load() {
  const config = await read("config");
  ui.config = config;
  if (!config.ok) ui.phase = "error";
  else if (!config.account) ui.phase = "off";
  else {
    const me = await read("me");
    if (!me.ok) ui.phase = me.error === "adults-only" ? "adults" : "error";
    else if (!me.signedIn) ui.phase = "out";
    else {
      ui.reference = me.reference;
      ui.saved = config.sync ? await read("sync") : null;
      if (config.org) await loadTeams(me.orgs || []);
      ui.phase = ui.saved && !ui.saved.ok ? "error" : "in";
    }
  }
}

/* ---------- doing ---------- */

const ERRORS = {
  invite: "ss.acct.err.invite",
  "seats-full": "ss.acct.err.full",
  "already-member": "ss.acct.err.member",
  "last-owner": "ss.acct.err.lead",
  "has-classes": "ss.acct.err.classes",
  "not-yours": "ss.acct.err.yours",
  limit: "ss.acct.err.limit",
  invalid: "ss.acct.err.invalid",
  conflict: "ss.acct.err.conflict",
  "not-saved": "ss.acct.err.device",
  "sign-in": "ss.acct.err.signin",
  "other-account": "ss.acct.err.other-account",
  "slow-down": "ss.acct.err.later",
  "try-later": "ss.acct.err.later",
};
/** One request at a time. `run` answers {ok, said, params?, focus?} or {ok: false, error}; the page then reads again. */
async function working(run) {
  if (ui.busy) return;
  ui.busy = true;
  ui.notice = null;
  ui.confirm = null;
  // On a shared computer another tab may have signed someone else in. Never act for a person this page does not show.
  const me = ui.phase === "in" ? await read("me") : null;
  const changed = me?.ok && me.reference !== ui.reference;
  const done = changed ? { ok: false, error: "other-account" } : await run();
  // A refusal often means the page is out of date (someone joined, or this session ended), so read again then too.
  if (done.ok || !["unreachable", "slow-down"].includes(done.error)) await load();
  ui.busy = false;
  ui.notice = done.ok
    ? { key: done.said, params: done.params }
    : { key: ERRORS[done.error] || "ss.acct.err.other", bad: true };
  render(done.focus);
  status.textContent = t(ui.notice.key, ui.notice.params);
}
/** Ask first. The question takes focus on its safe answer. */
function ask(q, run) {
  ui.confirm = { ...q, run };
  ui.notice = null;
  render('[data-act="confirm-no"]');
}
const then = (answer, said, focus) => (answer.ok ? { ok: true, said, focus } : answer);

/** Which account this device last synced with, so one teacher's weeks are not saved to another's by accident. */
const SYNCED_AS = "lp:synced-account";
const syncedAs = (set) => {
  try {
    if (set) localStorage.setItem(SYNCED_AS, set);
    return localStorage.getItem(SYNCED_AS) || "";
  } catch {
    return "";
  }
};

async function syncWeeks() {
  const saved = await read("sync");
  if (!saved.ok) return saved;
  const todo = planSync(ws.state.plans, saved.plans);
  // Marked before anything moves, so a sync that stops halfway still leaves the next teacher their question.
  syncedAs(ui.reference);
  // Bring first: a full account must never stop a teacher from getting their weeks.
  if (todo.bring.length) {
    const ids = new Set(todo.bring.map((x) => x.id));
    const kept = ws.update((s) => {
      s.plans = [...s.plans.filter((x) => !ids.has(x.id)), ...todo.bring];
    });
    if (!kept) return { ok: false, error: "not-saved" };
  }
  let up = 0;
  let full = 0;
  for (const body of todo.save.toSorted((a, b) => b.plan.weekOf.localeCompare(a.plan.weekOf))) {
    const answer = await send("sync/plan", body);
    if (answer.ok) up += 1;
    else if (answer.error === "limit") full += 1;
    else return answer;
  }
  return {
    ok: true,
    said: full ? "ss.acct.sync.full" : "ss.acct.sync.done",
    params: { up, down: todo.bring.length, full },
  };
}
const itemOf = (d) =>
  ui.teams.find((x) => x.id === d.team)?.library.find((i) => i.kind === "scope" && i.id === d.item);

function useShared(d) {
  const item = itemOf(d);
  const now = new Date();
  const plan = planFromScope(item.scope, {
    id: `plan-${crypto.randomUUID().slice(0, 13)}`,
    weekOf: teachingWeek(today()),
    title: t("ss.acct.team.planName", { grade: item.grade }),
    updated: now.toISOString(),
  });
  const kept = ws.update((s) => {
    s.plans.unshift(plan);
    s.lastPlan = plan.id;
  });
  return kept ? { ok: true, said: "ss.acct.team.used" } : { ok: false, error: "not-saved" };
}

const ACTIONS = {
  retry: () => working(async () => ({ ok: true, said: "ss.acct.checked" })),
  sync() {
    const before = syncedAs();
    if (before && before !== ui.reference && ws.state.plans.length)
      ask({ ask: "ss.acct.sync.other", yes: "ss.acct.sync.go" }, syncWeeks);
    else working(syncWeeks);
  },
  forget: (d) =>
    working(async () => {
      const row = ui.saved.plans.find((r) => r.plan.id === d.plan);
      return then(
        await send("sync/remove", { id: d.plan, baseRevision: row.revision }),
        "ss.acct.sync.forgotten",
        "#acct-sync-h",
      );
    }),
  uninvite: (d) =>
    working(async () => {
      const answer = await send("org/invite-revoke", { orgId: d.team, inviteId: d.invite });
      return then(answer, "ss.acct.team.uninvited", `#team-${CSS.escape(d.team)}`);
    }),
  export: () =>
    working(async () => {
      const { ok, error, ...file } = await read("sync/export");
      if (!ok) return { ok, error };
      saveFile(
        `my-saved-weeks-${today()}.json`,
        `${JSON.stringify(file, null, 2)}\n`,
        "application/json",
      );
      return { ok, said: "ss.acct.me.exported" };
    }),
  signout: () =>
    working(async () => then(await signOut(), "ss.acct.me.signedOut", "#acct-in-h")),
  erase: () =>
    ask({ ask: "ss.acct.me.sure", yes: "ss.acct.me.yes" }, async () =>
      then(await send("account/delete", { confirm: true, reference: ui.reference }), "ss.acct.me.deleted", "#acct-in-h"),
    ),
  use: (d) => working(async () => useShared(d)),
  unshare: (d) =>
    ask({ ask: "ss.acct.team.unshareSure", yes: "ss.acct.team.unshare" }, async () =>
      then(
        await send("org/library-remove", { orgId: d.team, kind: "scope", id: d.item }),
        "ss.acct.team.unshared",
        `#team-${CSS.escape(d.team)}`,
      ),
    ),
  invite: (d) =>
    working(async () => {
      const made = await send("org/invite", { orgId: d.team, role: "teacher" });
      if (!made.ok) return made;
      ui.invite = {
        team: d.team,
        id: made.id,
        expiresAt: made.expiresAt,
        url: `${location.origin}/strategies/account/#join=${made.code}`,
      };
      return { ok: true, said: "ss.acct.team.invited", focus: "#acct-invite" };
    }),
  async copy() {
    const done = await copyText(ui.invite.url);
    status.textContent = t(done ? "ss.acct.team.copied" : "ss.acct.team.copyFailed");
    if (!done) el.querySelector("#acct-invite").select();
  },
  promote: (d) =>
    ask({ ask: "ss.acct.team.promoteSure", yes: "ss.acct.team.promote" }, async () =>
      then(
        await send("org/role", { orgId: d.team, memberId: d.member, role: "owner" }),
        "ss.acct.team.promoted",
        `#team-${CSS.escape(d.team)}`,
      ),
    ),
  remove: (d) =>
    ask({ ask: "ss.acct.team.removeSure", yes: "ss.acct.team.remove" }, async () =>
      then(
        await send("org/remove", { orgId: d.team, memberId: d.member }),
        "ss.acct.team.removed",
        `#team-${CSS.escape(d.team)}`,
      ),
    ),
  leave: (d) =>
    ask({ ask: "ss.acct.team.leaveSure", yes: "ss.acct.team.leave" }, async () =>
      then(await send("org/remove", { orgId: d.team }), "ss.acct.team.left", "#acct-team-h"),
    ),
  "close-team": (d) =>
    ask({ ask: "ss.acct.team.closeSure", yes: "ss.acct.team.close" }, async () =>
      then(
        await send("org/delete", { orgId: d.team, confirm: true }),
        "ss.acct.team.closed",
        "#acct-team-h",
      ),
    ),
  "confirm-yes": () => working(ui.confirm.run),
  "confirm-no"() {
    ui.confirm = null;
    render("h2");
  },
};

const FORMS = {
  async join(data) {
    const code = codeIn(data.get("code"));
    if (!code) return { ok: false, error: "invite" };
    ui.code = code;
    tab.set(code);
    const answer = await send("org/accept", { code });
    // Kept after a busy server or a lost connection, so the teacher can simply press again.
    if (answer.ok || ["invite", "already-member"].includes(answer.error)) {
      ui.code = "";
      tab.set("");
    }
    return then(answer, "ss.acct.team.joined", "#acct-team-h");
  },
  create: async (data) =>
    then(
      await send("org/create", { name: String(data.get("name")).trim() }),
      "ss.acct.team.created",
      "#acct-team-h",
    ),
  async share(data, d) {
    const plan = ws.state.plans.find((x) => x.id === data.get("plan"));
    const scope = scopeOf(plan);
    const answer = await send("org/library-add", {
      orgId: d.team,
      kind: "scope",
      grade: data.get("grade"),
      scope,
    });
    return then(answer, "ss.acct.team.sharedMsg", `#team-${CSS.escape(d.team)}`);
  },
};

async function start() {
  const invited = codeIn(location.hash);
  if (invited) tab.set(invited);
  const query = new URLSearchParams(location.search);
  if (query.get("auth") === "failed") ui.notice = { key: "ss.acct.in.failed", bad: true };
  query.delete("auth");
  // The code and the sign-in result leave the address bar, so neither is in history or a copied link.
  if (location.hash || location.search)
    history.replaceState(null, "", `${location.pathname}${query.size ? `?${query}` : ""}`);
  ui.code = tab.get();
  el.addEventListener("click", (e) => {
    const button = e.target.closest("[data-act]");
    if (button && !ui.busy) ACTIONS[button.dataset.act]?.(button.dataset);
  });
  el.addEventListener("submit", (e) => {
    e.preventDefault();
    const { form } = e.target.dataset;
    if (form === "signin") {
      location.assign("/api/connect/auth/start?role=teacher");
      return;
    }
    const data = new FormData(e.target);
    const d = { ...e.target.dataset };
    working(() => FORMS[form](data, d));
  });
  el.addEventListener(
    "toggle",
    (e) => {
      const key = e.target.dataset?.keep;
      if (key) e.target.open ? ui.open.add(key) : ui.open.delete(key);
    },
    true,
  );
  document.addEventListener("lp:lang", () => render());
  ws.subscribe(() => !ui.busy && render());
  // Another tab, or the browser's back button, may show a page from before a sign-out.
  addEventListener("pageshow", (e) => e.persisted && load().then(() => render()));
  await load();
  render();
}

start().catch((err) => fail(el, err));
