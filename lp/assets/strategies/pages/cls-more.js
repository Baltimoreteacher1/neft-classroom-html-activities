// My Class: how tiers and data sources work, and the two-step "clear data" control. Clearing explains that the
// class list is shared with the Teacher Hub and lets the teacher keep it or delete it too.
import { esc, store, t } from "../ui.js";

const st = { step: 0, scope: "studio" };

export function tiersSection() {
  const li = (k) => `<li>${esc(t(k))}</li>`;
  return `<section class="ss-cls-explain" aria-labelledby="cls-ex-h"><h2 id="cls-ex-h">${esc(t("ss.cls.ex.h"))}</h2>
<details class="accordion"><summary><span>${esc(t("ss.cls.ex.tiers"))}</span></summary>
<p>${esc(t("ss.cls.ex.tiers.p"))}</p>
<ul>${li("ss.cls.ex.high")}${li("ss.cls.ex.moderate")}${li("ss.cls.ex.light")}</ul>
<p>${esc(t("ss.cls.ex.tiers.note"))}</p></details>
<details class="accordion"><summary><span>${esc(t("ss.cls.ex.sources"))}</span></summary>
<dl class="ss-cls-dl">
<dt><span class="ss-src ss-src-official">${esc(t("ss.src.official"))}</span></dt><dd>${esc(t("ss.src.official.d"))}</dd>
<dt><span class="ss-src ss-src-teacher">${esc(t("ss.src.teacher"))}</span></dt><dd>${esc(t("ss.src.teacher.d"))}</dd>
<dt><span class="ss-src ss-src-estimate">${esc(t("ss.src.estimate"))}</span></dt><dd>${esc(t("ss.src.estimate.d"))}</dd>
<dt><span class="ss-src ss-src-mean">${esc(t("ss.src.mean"))}</span></dt><dd>${esc(t("ss.src.mean.d"))}</dd>
</dl>
<p>${esc(t("ss.cls.ex.order"))}</p></details>
<details class="accordion"><summary><span>${esc(t("ss.cls.ex.flags"))}</span></summary>
<ul>${["newcomer", "approaching", "longTerm", "exited", "sife", "refusal"].map((k) => `<li><strong>${esc(t(`ss.cls.flag.${k}`))}:</strong> ${esc(t(`ss.cls.flag.${k}.d`))}</li>`).join("")}</ul></details>
</section>`;
}

export function clearSection() {
  const head = `<section class="card ss-cls-clear no-print" aria-labelledby="cls-clr-h"><h2 id="cls-clr-h">${esc(t("ss.cls.clr.h"))}</h2>`;
  if (store.demo) return `${head}<p>${esc(t("ss.cls.clr.demo"))}</p></section>`;
  if (st.step === 0)
    return `${head}<p>${esc(t("ss.cls.clr.p"))}</p><p class="btn-row"><button type="button" class="btn secondary" id="cls-clr-start" data-act="clr-start">${esc(t("ss.cls.clr.start"))}</button></p></section>`;
  const radio = (v, k) =>
    `<label class="check"><input type="radio" name="cls-clr-scope" value="${v}" data-change="clr-scope"${st.scope === v ? " checked" : ""}${` id="cls-clr-${v}"`}> <span><strong>${esc(t(`ss.cls.clr.${k}`))}</strong><br><span class="muted">${esc(t(`ss.cls.clr.${k}.d`))}</span></span></label>`;
  return `${head}<div class="note amber" role="group" aria-labelledby="cls-clr-q"><p id="cls-clr-q"><strong>${esc(t("ss.cls.clr.q"))}</strong></p>
<p>${esc(t("ss.cls.clr.shared"))}</p>
<fieldset><legend>${esc(t("ss.cls.clr.what"))}</legend>${radio("studio", "studio")}${radio("all", "all")}</fieldset>
<p>${esc(t("ss.cls.clr.backup"))} <a href="/strategies/export/">${esc(t("ss.cls.clr.export"))}</a></p>
<p class="btn-row"><button type="button" class="btn" id="cls-clr-yes" data-act="clr-yes">${esc(t(st.scope === "all" ? "ss.cls.clr.yesAll" : "ss.cls.clr.yes"))}</button><button type="button" class="btn secondary" id="cls-clr-no" data-act="clr-no">${esc(t("ss.cls.clr.no"))}</button></p></div></section>`;
}

export const clearActions = {
  "clr-start"(_b, ctx) {
    st.step = 1;
    st.scope = "studio";
    ctx.render("cls-clr-studio");
  },
  "clr-scope"(input, ctx) {
    st.scope = input.value;
    ctx.render();
  },
  "clr-no"(_b, ctx) {
    st.step = 0;
    ctx.render("cls-clr-start");
  },
  "clr-yes"(_b, ctx) {
    const all = st.scope === "all";
    st.step = 0;
    store.clearAll({ includeRoster: all });
    ctx.render("cls-clr-start");
    ctx.say(t(all ? "ss.cls.clr.doneAll" : "ss.cls.clr.done"));
  },
};
