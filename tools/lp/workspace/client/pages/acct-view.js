// HTML for the account page's sections. Each takes the answer from /api/workspace/me and returns markup or "".
import { esc, t, uiLang } from "../ui.js";

export const day = (ms) =>
  new Date(ms).toLocaleDateString(uiLang() === "es" ? "es" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
const card = (id, title, body, badge = "") =>
  `<section class="card acct-card" aria-labelledby="${id}"><h2 id="${id}" tabindex="-1">${esc(t(title))}${badge}</h2>${body}</section>`;
const p = (text) => `<p>${esc(text)}</p>`;
const button = (action, label, cls) =>
  `<button type="button" class="btn ${cls}" data-act="${action}" data-focus="${action}">${esc(t(label))}</button>`;

/** The account part could not be read. The free workspace above it is unaffected, and says so. */
export const unavailable = () =>
  `<div class="note amber">${p(t("ss.acct.unavailable"))}<p>${button("retry", "ss.acct.retry", "secondary small")}</p></div>`;
export const signedOut = () =>
  card(
    "acct-in-h",
    "ss.acct.in.title",
    `${p(t("ss.acct.in.body"))}<p><a class="btn" href="/connect/">${esc(t("ss.acct.in.link"))}</a></p>`,
  );
export const notAdult = () => `<div class="note amber">${p(t("ss.acct.adults"))}</div>`;

export function access(me) {
  const gives = `<ul>${me.capabilities.map((c) => `<li>${esc(t(`ss.acct.cap.${c}`))}</li>`).join("")}</ul>`;
  if (!me.enforced)
    return card("acct-acc-h", "ss.acct.acc.title", p(t("ss.acct.acc.beta")) + gives);
  if (!me.sources.length) return card("acct-acc-h", "ss.acct.acc.title", p(t("ss.acct.acc.none")));
  const from = me.sources
    .map((s) => {
      const name = t(`ss.acct.src.${s.source}`);
      return `<li>${esc(s.until ? t("ss.acct.acc.until", { name, date: day(s.until) }) : name)}</li>`;
    })
    .join("");
  return card(
    "acct-acc-h",
    "ss.acct.acc.title",
    `${p(t("ss.acct.acc.has"))}${gives}${p(t("ss.acct.acc.from"))}<ul>${from}</ul>`,
  );
}

export function billing({ billing: b }, { back }) {
  if (!b?.testMode) return "";
  const badge = ` <span class="badge">${esc(t("ss.acct.test"))}</span>`;
  const buttons = [
    b.canCheckout ? button("checkout", "ss.acct.bill.start", "") : "",
    b.canManage ? button("portal", "ss.acct.bill.manage", "secondary") : "",
  ].join("");
  return card(
    "acct-bill-h",
    "ss.acct.bill.title",
    `${p(t("ss.acct.bill.body"))}
${back ? `<div class="note">${p(t("ss.acct.bill.back"))}<p>${button("retry", "ss.acct.bill.check", "secondary small")}</p></div>` : ""}
<p><strong>${esc(t("ss.acct.bill.status"))}</strong> ${esc(t(`ss.acct.sub.${b.state}`, { date: b.until ? day(b.until) : "" }))}</p>
<div class="btn-row">${buttons}</div>`,
    badge,
  );
}

export function sync({ sync: s }, { confirm }) {
  if (!s) return "";
  const actions = confirm
    ? `<div class="note amber" role="group" aria-labelledby="acct-sure"><p id="acct-sure">${esc(t("ss.acct.sync.sure"))}</p><div class="btn-row">${button("clear-yes", "ss.acct.sync.yes", "")}${button("clear-no", "ss.acct.sync.no", "secondary")}</div></div>`
    : `<div class="btn-row">${button("export", "ss.acct.sync.export", "secondary")}${button("clear", "ss.acct.sync.delete", "secondary")}</div>`;
  return card(
    "acct-sync-h",
    "ss.acct.sync.title",
    `${p(t("ss.acct.sync.what"))}${p(t("ss.acct.sync.count", { n: s.plans }))}${p(t("ss.acct.sync.lessons", { n: s.lessons ?? 0 }))}${s.canSave ? "" : p(t("ss.acct.sync.closed"))}${actions}`,
  );
}

export function schools({ orgs }) {
  if (!orgs?.length) return "";
  const rows = orgs
    .map(
      (o) =>
        `<li><strong>${esc(o.name)}</strong>: ${esc(t(`ss.acct.org.${o.role}`))}. ${esc(t(o.seat ? "ss.acct.org.seat" : "ss.acct.org.noSeat"))}${o.role === "owner" ? ` <button type="button" class="btn secondary small" data-act="quote" data-org="${esc(o.id)}">${esc(t("ss.acct.org.quote"))}</button>` : ""}</li>`,
    )
    .join("");
  return card("acct-org-h", "ss.acct.org.title", `${p(t("ss.acct.org.body"))}<ul>${rows}</ul>`);
}

export const reference = (me) =>
  card(
    "acct-ref-h",
    "ss.acct.ref.title",
    `${p(t("ss.acct.ref.body"))}<p><code class="acct-ref">${esc(me.reference)}</code></p>`,
  );

/** This month's metered use. Shown only when an allowance applies; one line per allowance, no meter graphics. */
export function usage({ usage: u }) {
  if (!u) return "";
  const lines = Object.entries(u)
    .filter(([, v]) => v.limit > 0)
    .map(([q, v]) =>
      p(t(`ss.acct.use.${q}`, { used: v.used.toLocaleString(), limit: v.limit.toLocaleString() })),
    )
    .join("");
  return lines
    ? card("acct-use-h", "ss.acct.use.title", `${lines}${p(t("ss.acct.use.reset"))}`)
    : "";
}
