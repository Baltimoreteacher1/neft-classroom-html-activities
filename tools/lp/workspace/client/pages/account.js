// /strategies/account/: reads what the server says this teacher has. Nothing here decides access, and coming back from
// a checkout page changes nothing by itself: the page only asks the server again.
import { esc, fail, mount, saveFile, t, today } from "../ui.js";
import { read, send } from "./acct-api.js";
import * as view from "./acct-view.js";
import { keepFocus } from "./pln-common.js";

const el = mount("account");
const status = document.querySelector("[data-acct-status]");
const ui = { phase: "loading", me: null, notice: "", busy: false, confirm: false, back: false };

const say = (key, params) => {
  status.textContent = t(key, params);
};

function html() {
  const { me } = ui;
  if (ui.phase === "loading" || ui.phase === "off") return "";
  if (ui.phase === "error") return view.unavailable();
  if (ui.phase === "adults") return view.notAdult();
  if (!me.signedIn) return view.signedOut();
  return [view.access, view.sync, view.billing, view.schools, view.reference]
    .map((section) => section(me, ui))
    .join("");
}
/** `focus` names the control to land on when the one just used is gone. */
function render(focus) {
  keepFocus(() => {
    el.innerHTML = `${ui.notice ? `<p class="note amber" >${esc(t(ui.notice))}</p>` : ""}${html()}`;
  });
  if (focus) el.querySelector(focus)?.focus();
}

async function load() {
  const config = await read("config");
  // Without the server, or with accounts off, the page is the free statement that is already in its HTML.
  if (!config.ok) ui.phase = config.error === "unreachable" ? "off" : "error";
  else if (!config.account) ui.phase = "off";
  else {
    const me = await read("me");
    ui.me = me;
    ui.phase = me.ok ? "ready" : me.error === "adults-only" ? "adults" : "error";
  }
}

/** One request at a time. A refusal is said in words, next to the buttons and to a screen reader. */
async function working(run, focus) {
  if (ui.busy) return;
  ui.busy = true;
  ui.notice = "";
  const done = await run();
  ui.busy = false;
  ui.notice = done.ok ? "" : ERRORS[done.error] || "ss.acct.err.other";
  render(focus);
  say(done.ok ? done.said : ui.notice);
}
const ERRORS = {
  "already-subscribed": "ss.acct.err.already",
  "sign-in": "ss.acct.err.signin",
  "try-later": "ss.acct.err.later",
};

async function leaveFor(path, body) {
  const answer = await send(path, body);
  if (!answer.ok) return answer;
  location.assign(answer.url);
  return { ok: true, said: "ss.acct.bill.opening" };
}

const ACTIONS = {
  retry: () =>
    working(async () => {
      await load();
      return { ok: true, said: ui.phase === "error" ? "ss.acct.unavailable" : "ss.acct.checked" };
    }, "h2, button"),
  checkout: () => working(() => leaveFor("billing/checkout", { plan: "teacher" })),
  portal: () => working(() => leaveFor("billing/portal")),
  export: () =>
    working(async () => {
      const { ok, error, ...file } = await read("sync/export");
      if (!ok) return { ok, error };
      saveFile(
        `account-plans-${today()}.json`,
        `${JSON.stringify(file, null, 2)}\n`,
        "application/json",
      );
      return { ok, said: "ss.acct.sync.exported" };
    }),
  clear() {
    ui.confirm = true;
    render('[data-act="clear-no"]');
  },
  "clear-no"() {
    ui.confirm = false;
    render('[data-act="clear"]');
  },
  "clear-yes": () =>
    working(async () => {
      const answer = await send("sync/clear", { confirm: true });
      ui.confirm = false;
      if (answer.ok) ui.me.sync.plans = 0;
      return { ...answer, said: "ss.acct.sync.deleted" };
    }, "#acct-sync-h"),
};

async function start() {
  ui.back = new URLSearchParams(location.search).get("checkout") === "return";
  el.addEventListener("click", (e) => ACTIONS[e.target.closest("[data-act]")?.dataset.act]?.());
  document.addEventListener("lp:lang", () => render());
  await load();
  render();
}
start().catch((err) => fail(el, err));
